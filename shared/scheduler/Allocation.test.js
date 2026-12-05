
import test from "node:test";
import assert from "node:assert/strict";
import { allocateRoster } from "./Allocation.js";

const makeInputs = ({
  requiredStaff = 1,
  shift = { name: "GENERAL", start: "09:00", end: "18:00" },
  primaryEmployees = [],
  backupEmployees = [],
  availableEmployees = [],
  weekday = 1,
  processes = null,
}) => {
  const process = {
    processId: "process-1",
    processName: "Test Process",
    requiredStaff,
    shift,
  };

  return {
    dailyRequirements: [{
      date: "2027-01-04",
      weekday,
      processes: processes ?? [process],
    }],
    dailyAvailability: [{
      date: "2027-01-04",
      weekday,
      employees: availableEmployees.map((employee) => ({
        employeeId: employee.employeeId,
        available: employee.available ?? true,
        preferredWeeklyOff: employee.preferredWeeklyOff === weekday,
      })),
    }],
    processEligibility: [{
      processId: "process-1",
      primaryEmployees,
      backupEmployees,
    }],
  };
};

const employee = (employeeId, preferredWeeklyOff = null) => ({
  employeeId,
  employeeCode: employeeId.toUpperCase(),
  employeeName: employeeId,
  preferredWeeklyOff,
});

test("allocates primary employees before backup employees", () => {
  const primary = employee("primary-1");
  const backup = employee("backup-1");

  const result = allocateRoster(makeInputs({
    requiredStaff: 1,
    primaryEmployees: [primary],
    backupEmployees: [backup],
    availableEmployees: [primary, backup],
  }));

  assert.equal(result.allocations.length, 1);
  assert.equal(result.allocations[0].assignmentType, "PRIMARY");
  assert.equal(result.summary.unfilledSlots, 0);
});

test("uses backup employees when primary staffing is insufficient", () => {
  const primary = employee("primary-1");
  const backup = employee("backup-1");

  const result = allocateRoster(makeInputs({
    requiredStaff: 2,
    primaryEmployees: [primary],
    backupEmployees: [backup],
    availableEmployees: [primary, backup],
  }));

  assert.equal(result.allocations.length, 2);
  assert.deepEqual(
    result.allocations.map((item) => item.assignmentType).sort(),
    ["BACKUP", "PRIMARY"]
  );
  assert.equal(result.summary.unfilledSlots, 0);
});

test("does not assign an employee to overlapping shifts", () => {
  const shared = employee("shared");
  const second = employee("second");

  const inputs = makeInputs({
    availableEmployees: [shared, second],
    primaryEmployees: [shared, second],
    processes: [
      {
        processId: "process-1",
        processName: "Morning Process",
        requiredStaff: 1,
        shift: { name: "MORNING", start: "06:00", end: "15:00" },
      },
      {
        processId: "process-2",
        processName: "General Process",
        requiredStaff: 1,
        shift: { name: "GENERAL", start: "09:00", end: "18:00" },
      },
    ],
  });

  inputs.processEligibility.push({
    processId: "process-2",
    primaryEmployees: [shared, second],
    backupEmployees: [],
  });

  const result = allocateRoster(inputs);

  const sharedAssignments = result.allocations.filter(
    (item) => item.employeeId === "shared"
  );

  assert.equal(sharedAssignments.length, 1);
  assert.equal(result.summary.filledSlots, 2);
});

test("reports unfilled staffing slots instead of inventing employees", () => {
  const result = allocateRoster(makeInputs({
    requiredStaff: 2,
    primaryEmployees: [],
    backupEmployees: [],
    availableEmployees: [],
  }));

  assert.equal(result.summary.filledSlots, 0);
  assert.equal(result.summary.unfilledSlots, 2);
  assert.equal(result.gaps.length, 1);
  assert.equal(result.gaps[0].reason, "NO_PRIMARY_OR_BACKUP_ASSIGNMENTS");
});

test("prefers employees who are not on their preferred weekly off", () => {
  const preferredOff = employee("off-day-employee", 1);
  const regular = employee("regular-employee", 3);

  const result = allocateRoster(makeInputs({
    weekday: 1,
    primaryEmployees: [preferredOff, regular],
    availableEmployees: [preferredOff, regular],
  }));

  assert.equal(result.allocations[0].employeeId, "regular-employee");
  assert.equal(result.summary.weeklyOffOverrides, 0);
});

test("records a weekly-off override when the only candidate is on preferred off", () => {
  const employeeOnOff = employee("only-employee", 1);

  const result = allocateRoster(makeInputs({
    weekday: 1,
    primaryEmployees: [employeeOnOff],
    availableEmployees: [employeeOnOff],
  }));

  assert.equal(result.allocations.length, 1);
  assert.equal(result.allocations[0].weeklyOffOverridden, true);
  assert.equal(result.summary.weeklyOffOverrides, 1);
});

test("blocks next-day shifts that overlap a previous overnight shift", () => {
  const nightEmployee = employee("night-employee");
  const dayEmployee = employee("day-employee");

  const inputs = {
    dailyRequirements: [
      {
        date: "2027-01-04",
        weekday: 1,
        processes: [{
          processId: "night-process",
          processName: "Night Process",
          requiredStaff: 1,
          shift: { name: "NIGHT", start: "22:00", end: "07:00" },
        }],
      },
      {
        date: "2027-01-05",
        weekday: 2,
        processes: [{
          processId: "morning-process",
          processName: "Morning Process",
          requiredStaff: 1,
          shift: { name: "MORNING", start: "06:00", end: "15:00" },
        }],
      },
    ],
    dailyAvailability: [
      {
        date: "2027-01-04",
        employees: [
          { employeeId: "night-employee", available: true },
          { employeeId: "day-employee", available: true },
        ],
      },
      {
        date: "2027-01-05",
        employees: [
          { employeeId: "night-employee", available: true },
          { employeeId: "day-employee", available: true },
        ],
      },
    ],
    processEligibility: [
      {
        processId: "night-process",
        primaryEmployees: [nightEmployee],
        backupEmployees: [],
      },
      {
        processId: "morning-process",
        primaryEmployees: [nightEmployee, dayEmployee],
        backupEmployees: [],
      },
    ],
  };

  const result = allocateRoster(inputs);
  const morningAllocation = result.allocations.find(
    (item) => item.processId === "morning-process"
  );

  assert.equal(morningAllocation.employeeId, "day-employee");
});
