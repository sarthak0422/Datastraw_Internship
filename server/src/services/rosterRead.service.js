
import {
  Roster,
  RosterAssignment,
} from "../models/index.js";

import { getMonthlyStaffingRequirements } from "./staffing.service.js";
import { getMonthlyEmployeeAvailability } from "./availability.service.js";

import { datesInMonth, weekday } from "../../../shared/calendar/Calendar.js";

const toId = (value) => String(value?._id ?? value);

const getInterval = (date, shift) => {
  if (
    !shift?.start ||
    !shift?.end ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(shift.start) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(shift.end)
  ) {
    return null;
  }

  const [year, month, day] = date.split("-").map(Number);
  const base = Date.UTC(year, month - 1, day) / 60000;

  const [startHour, startMinute] = shift.start.split(":").map(Number);
  const [endHour, endMinute] = shift.end.split(":").map(Number);

  const start = base + startHour * 60 + startMinute;
  let end = base + endHour * 60 + endMinute;

  if (end <= start) end += 1440;

  return { start, end };
};

const overlaps = (a, b) => a.start < b.end && b.start < a.end;

export const getMonthlyRoster = async (month) => {
  datesInMonth(month);

  const roster = await Roster.findOne({ month }).lean();

  if (!roster) {
    const error = new Error(`No roster found for ${month}.`);
    error.statusCode = 404;
    throw error;
  }

  const assignments = await RosterAssignment.find({
    roster: roster._id,
  })
    .populate({
      path: "employee",
      select: "code name active preferredWeeklyOff pod",
      populate: { path: "pod", select: "name" },
    })
    .populate({
      path: "process",
      select: "name brand",
      populate: { path: "brand", select: "name" },
    })
    .sort({ date: 1 })
    .lean();

  return {
    roster,
    summary: {
      assignmentCount: assignments.length,
      primaryCount: assignments.filter(
        (item) => item.assignmentType === "PRIMARY"
      ).length,
      backupCount: assignments.filter(
        (item) => item.assignmentType === "BACKUP"
      ).length,
    },
    assignments,
  };
};

export const validateMonthlyRoster = async (month) => {
  datesInMonth(month);

  const roster = await Roster.findOne({ month }).lean();

  if (!roster) {
    const error = new Error(`No roster found for ${month}.`);
    error.statusCode = 404;
    throw error;
  }

  const [assignments, requirements, availability] = await Promise.all([
    RosterAssignment.find({ roster: roster._id })
      .populate({
        path: "employee",
        select: "code name active preferredWeeklyOff",
      })
      .populate({
        path: "process",
        select: "name",
      })
      .sort({ date: 1 })
      .lean(),

    getMonthlyStaffingRequirements(month),
    getMonthlyEmployeeAvailability(month),
  ]);

  const availabilityByDate = new Map(
    availability.dailyAvailability.map((day) => [
      day.date,
      new Map(day.employees.map((employee) => [
        toId(employee.employeeId),
        employee,
      ])),
    ])
  );

  const requirementByKey = new Map();

  for (const day of requirements.dailyRequirements) {
    for (const process of day.processes) {
      requirementByKey.set(
        `${day.date}_${toId(process.processId)}`,
        process
      );
    }
  }

  const assignedCountByKey = new Map();
  const conflicts = [];
  const intervalsByEmployee = new Map();
  const weeklyOffOverrides = [];

  for (const assignment of assignments) {
    const employee = assignment.employee;
    const process = assignment.process;
    const employeeId = toId(employee);
    const processId = toId(process);

    const key = `${assignment.date}_${processId}`;
    assignedCountByKey.set(
      key,
      (assignedCountByKey.get(key) ?? 0) + 1
    );

    const dailyAvailability = availabilityByDate
      .get(assignment.date)
      ?.get(employeeId);

    if (!employee) {
      conflicts.push({
        type: "MISSING_EMPLOYEE",
        date: assignment.date,
        assignmentId: assignment._id,
        message: "Assignment references a missing employee.",
      });
      continue;
    }

    if (!process) {
      conflicts.push({
        type: "MISSING_PROCESS",
        date: assignment.date,
        assignmentId: assignment._id,
        message: "Assignment references a missing process.",
      });
      continue;
    }

    if (!employee.active) {
      conflicts.push({
        type: "INACTIVE_EMPLOYEE",
        date: assignment.date,
        employeeId,
        employeeName: employee.name,
        processName: process.name,
        message: "Inactive employee is assigned to this process.",
      });
    }

    if (dailyAvailability && !dailyAvailability.available) {
      conflicts.push({
        type: "EMPLOYEE_UNAVAILABLE",
        date: assignment.date,
        employeeId,
        employeeName: employee.name,
        processName: process.name,
        reason: dailyAvailability.reason,
        message: "Employee is unavailable on this date.",
      });
    }

    const dayNumber = weekday(assignment.date);

    if (employee.preferredWeeklyOff === dayNumber) {
      weeklyOffOverrides.push({
        date: assignment.date,
        employeeId,
        employeeName: employee.name,
        processName: process.name,
        message: "Employee is working on their preferred weekly off.",
      });
    }

    const interval = getInterval(assignment.date, assignment.shift);

    if (!interval) {
      conflicts.push({
        type: "INVALID_SHIFT",
        date: assignment.date,
        employeeId,
        employeeName: employee.name,
        processName: process.name,
        message: "Assignment has an invalid shift start or end time.",
      });
      continue;
    }

    if (!intervalsByEmployee.has(employeeId)) {
      intervalsByEmployee.set(employeeId, []);
    }

    const existing = intervalsByEmployee.get(employeeId);

    for (const previous of existing) {
      if (overlaps(interval, previous.interval)) {
        conflicts.push({
          type: "OVERLAPPING_SHIFTS",
          date: assignment.date,
          employeeId,
          employeeName: employee.name,
          processName: process.name,
          conflictingProcessName: previous.processName,
          message: "Employee has overlapping shift assignments.",
        });
      }
    }

    existing.push({
      interval,
      processName: process.name,
      date: assignment.date,
    });
  }

  const gaps = [];

  for (const day of requirements.dailyRequirements) {
    for (const process of day.processes) {
      if (process.requiredStaff <= 0) continue;

      const key = `${day.date}_${toId(process.processId)}`;
      const assignedStaff = assignedCountByKey.get(key) ?? 0;

      if (assignedStaff < process.requiredStaff) {
        gaps.push({
          date: day.date,
          processId: process.processId,
          processName: process.processName,
          requiredStaff: process.requiredStaff,
          assignedStaff,
          unfilledSlots: process.requiredStaff - assignedStaff,
        });
      }
    }
  }

  return {
    month,
    rosterId: roster._id,
    rosterState: roster.state,
    summary: {
      totalAssignments: assignments.length,
      totalGaps: gaps.length,
      totalUnfilledSlots: gaps.reduce(
        (sum, gap) => sum + gap.unfilledSlots,
        0
      ),
      totalConflicts: conflicts.length,
      weeklyOffOverrides: weeklyOffOverrides.length,
      isValid: gaps.length === 0 && conflicts.length === 0,
    },
    gaps,
    conflicts,
    weeklyOffOverrides,
  };
};
