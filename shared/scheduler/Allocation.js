const toId = (value) => String(value?._id ?? value);

const parseTime = (time) => {
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error(`Invalid shift time: ${time}`);
  }

  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const getShiftInterval = (date, shift) => {
  if (!shift?.start || !shift?.end) {
    throw new Error(`Missing shift start/end for ${date}`);
  }

  const [year, month, day] = date.split("-").map(Number);
  const dayStart = Date.UTC(year, month - 1, day) / 60000;

  const start = dayStart + parseTime(shift.start);
  let end = dayStart + parseTime(shift.end);

  // An end time at or before the start time means the shift crosses midnight.
  if (end <= start) end += 1440;

  return { start, end };
};

const overlaps = (a, b) => a.start < b.end && b.start < a.end;

const compareCandidates = (a, b, workedDays, weekday) => {
  const aOffPenalty = a.preferredWeeklyOff === weekday ? 1 : 0;
  const bOffPenalty = b.preferredWeeklyOff === weekday ? 1 : 0;

  if (aOffPenalty !== bOffPenalty) return aOffPenalty - bOffPenalty;

  const aDays = workedDays.get(toId(a.employeeId))?.size ?? 0;
  const bDays = workedDays.get(toId(b.employeeId))?.size ?? 0;

  if (aDays !== bDays) return aDays - bDays;

  return String(a.employeeCode).localeCompare(String(b.employeeCode));
};

const hasConflict = (employeeId, interval, intervalsByEmployee) => {
  const existing = intervalsByEmployee.get(employeeId) ?? [];
  return existing.some((item) => overlaps(item, interval));
};

const addWorkedDate = (employeeId, date, workedDays) => {
  if (!workedDays.has(employeeId)) workedDays.set(employeeId, new Set());
  workedDays.get(employeeId).add(date);
};

const sortProcesses = (
  processes,
  eligibilityByProcess,
  availabilityByEmployee,
  preferredOffDay,
) => {
  return [...processes].sort((a, b) => {
    const aEligibility = eligibilityByProcess.get(toId(a.processId));
    const bEligibility = eligibilityByProcess.get(toId(b.processId));

    const countAvailable = (process, eligibility) => {
      if (!eligibility) return 0;

      return eligibility.primaryEmployees.filter((employee) => {
        const availability = availabilityByEmployee.get(
          toId(employee.employeeId),
        );
        return availability?.available === true;
      }).length;
    };

    const aPool = countAvailable(a, aEligibility);
    const bPool = countAvailable(b, bEligibility);

    if (aPool !== bPool) return aPool - bPool;
    if (a.requiredStaff !== b.requiredStaff)
      return b.requiredStaff - a.requiredStaff;

    return String(a.processName).localeCompare(String(b.processName));
  });
};

/**
 * Deterministically allocates employees to daily process requirements.
 *
 * Inputs are the data returned by:
 * - getMonthlyStaffingRequirements()
 * - getMonthlyEmployeeAvailability()
 * - getProcessEligibility()
 */
export const allocateRoster = ({
  dailyRequirements,
  dailyAvailability,
  processEligibility,
}) => {
  if (
    !Array.isArray(dailyRequirements) ||
    !Array.isArray(dailyAvailability) ||
    !Array.isArray(processEligibility)
  ) {
    throw new Error("Invalid allocation input: expected arrays");
  }

  const availabilityByDate = new Map(
    dailyAvailability.map((day) => [
      day.date,
      new Map(
        day.employees.map((employee) => [toId(employee.employeeId), employee]),
      ),
    ]),
  );

  const eligibilityByProcess = new Map(
    processEligibility.map((process) => [toId(process.processId), process]),
  );

  // Track actual shift intervals across the whole month.
  const intervalsByEmployee = new Map();
  const workedDays = new Map();
  const allocations = [];
  const gaps = [];

  for (const day of dailyRequirements) {
    const date = day.date;
    const dayAvailability = availabilityByDate.get(date) ?? new Map();

    const processes = sortProcesses(
      day.processes.filter((process) => process.requiredStaff > 0),
      eligibilityByProcess,
      dayAvailability,
      day.weekday,
    );

    const remainingByProcess = new Map(
      processes.map((process) => [
        toId(process.processId),
        process.requiredStaff,
      ]),
    );

    const allocatedByProcess = new Map(
      processes.map((process) => [toId(process.processId), []]),
    );

    const allocateRole = (role) => {
      for (const process of processes) {
        const processId = toId(process.processId);
        const remaining = remainingByProcess.get(processId);

        if (remaining <= 0) continue;

        const eligibility = eligibilityByProcess.get(processId);
        if (!eligibility) continue;

        const candidates =
          role === "PRIMARY"
            ? eligibility.primaryEmployees
            : eligibility.backupEmployees;

        const interval = getShiftInterval(date, process.shift);

        const eligibleCandidates = candidates
          .filter((candidate) => {
            const employeeId = toId(candidate.employeeId);
            const availability = dayAvailability.get(employeeId);

            if (availability?.available !== true) return false;
            if (hasConflict(employeeId, interval, intervalsByEmployee))
              return false;

            // Prevent assigning the same employee to the same process twice on a date.
            const alreadyAssigned = allocatedByProcess
              .get(processId)
              .some((item) => toId(item.employeeId) === employeeId);

            return !alreadyAssigned;
          })
          .sort((a, b) => compareCandidates(a, b, workedDays, day.weekday));

        for (const candidate of eligibleCandidates) {
          if (remainingByProcess.get(processId) <= 0) break;

          const employeeId = toId(candidate.employeeId);
          const availability = dayAvailability.get(employeeId);
          const weeklyOffOverridden =
            candidate.preferredWeeklyOff === day.weekday;

          const allocation = {
            date,
            processId: process.processId,
            processName: process.processName,
            employeeId: candidate.employeeId,
            employeeCode: candidate.employeeCode,
            employeeName: candidate.employeeName,
            assignmentType: role,
            shift: process.shift,
            weeklyOffOverridden,
            overrideReason: weeklyOffOverridden
              ? "STAFFING_REQUIREMENT_ON_PREFERRED_WEEKLY_OFF"
              : null,
          };

          allocations.push(allocation);
          allocatedByProcess.get(processId).push(allocation);

          if (!intervalsByEmployee.has(employeeId)) {
            intervalsByEmployee.set(employeeId, []);
          }
          intervalsByEmployee.get(employeeId).push(interval);

          addWorkedDate(employeeId, date, workedDays);
          remainingByProcess.set(
            processId,
            remainingByProcess.get(processId) - 1,
          );
        }
      }
    };

    // Global primary pass first, then backup pass.
    allocateRole("PRIMARY");
    allocateRole("BACKUP");

    for (const process of processes) {
      const processId = toId(process.processId);
      const unfilledSlots = remainingByProcess.get(processId);

      if (unfilledSlots > 0) {
        const eligibility = eligibilityByProcess.get(processId);
        const hasAnyCandidates = Boolean(
          eligibility?.primaryEmployees.length ||
          eligibility?.backupEmployees.length,
        );

        gaps.push({
          date,
          processId: process.processId,
          processName: process.processName,
          requiredStaff: process.requiredStaff,
          assignedStaff: allocatedByProcess.get(processId).length,
          unfilledSlots,
          reason: hasAnyCandidates
            ? "NO_AVAILABLE_EMPLOYEE_OR_SHIFT_CONFLICT"
            : "NO_PRIMARY_OR_BACKUP_ASSIGNMENTS",
        });
      }
    }
  }

  const totalRequiredSlots = dailyRequirements.reduce(
    (total, day) =>
      total +
      day.processes.reduce(
        (sum, process) => sum + Math.max(0, process.requiredStaff),
        0,
      ),
    0,
  );

  const filledSlots = allocations.length;
  const unfilledSlots = gaps.reduce((sum, gap) => sum + gap.unfilledSlots, 0);

  return {
    summary: {
      totalRequiredSlots,
      filledSlots,
      unfilledSlots,
      coveragePercentage:
        totalRequiredSlots === 0
          ? 100
          : Number(((filledSlots / totalRequiredSlots) * 100).toFixed(2)),
      totalAllocations: allocations.length,
      totalGaps: gaps.length,
      weeklyOffOverrides: allocations.filter((item) => item.weeklyOffOverridden)
        .length,
    },
    allocations,
    gaps,
  };
};
