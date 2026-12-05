
import { Assignment, Employee, Process } from "../models/index.js";

export const getProcessEligibility = async () => {
  const [processes, assignments] = await Promise.all([
    Process.find()
      .populate({ path: "brand", select: "name" })
      .sort({ name: 1 })
      .lean(),

    Assignment.find()
      .populate({
        path: "employee",
        select: "code name pod active preferredWeeklyOff",
        populate: {
          path: "pod",
          select: "name",
        },
      })
      .populate({
        path: "process",
        select: "name brand",
      })
      .lean(),
  ]);

  const assignmentsByProcess = new Map();

  for (const assignment of assignments) {
    const processId = assignment.process?._id?.toString();

    if (!processId) continue;

    if (!assignmentsByProcess.has(processId)) {
      assignmentsByProcess.set(processId, {
        primary: [],
        backup: [],
        inactiveAssignments: 0,
      });
    }

    const group = assignmentsByProcess.get(processId);
    const employee = assignment.employee;

    if (!employee || !employee.active) {
      group.inactiveAssignments += 1;
      continue;
    }

    const employeeData = {
      employeeId: employee._id,
      employeeCode: employee.code,
      employeeName: employee.name,
      podId: employee.pod?._id ?? null,
      podName: employee.pod?.name ?? null,
      preferredWeeklyOff: employee.preferredWeeklyOff ?? null,
    };

    if (assignment.role === "PRIMARY") {
      group.primary.push(employeeData);
    } else if (assignment.role === "BACKUP") {
      group.backup.push(employeeData);
    }
  }

  const processEligibility = processes.map((process) => {
    const processId = process._id.toString();

    const group = assignmentsByProcess.get(processId) ?? {
      primary: [],
      backup: [],
      inactiveAssignments: 0,
    };

    return {
      processId: process._id,
      processName: process.name,
      brandId: process.brand?._id ?? null,
      brandName: process.brand?.name ?? "Unknown brand",
      calendarType: process.calendarType,
      minStaff: process.minStaff,
      shift: process.shift,
      primaryEmployees: group.primary,
      backupEmployees: group.backup,
      primaryCount: group.primary.length,
      backupCount: group.backup.length,
      inactiveAssignments: group.inactiveAssignments,
    };
  });

  return {
    totalProcesses: processes.length,
    totalAssignments: assignments.length,
    processesWithoutPrimary: processEligibility.filter(
      (item) => item.primaryCount === 0
    ).length,
    processesWithoutBackup: processEligibility.filter(
      (item) => item.backupCount === 0
    ).length,
    processEligibility,
  };
};
