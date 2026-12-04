
import { Employee, Leave } from "../models/index.js";
import { datesInMonth, weekday } from "../../../shared/calendar/Calendar.js";

export const getMonthlyEmployeeAvailability = async (month) => {
  const dates = datesInMonth(month);

  const [employees, approvedLeaves] = await Promise.all([
    Employee.find()
      .populate({ path: "pod", select: "name" })
      .sort({ name: 1 })
      .lean(),

    Leave.find({
      date: {
        $gte: dates[0],
        $lte: dates[dates.length - 1],
      },
      status: "APPROVED",
    }).lean(),
  ]);

  // One approved leave/comp-off record per employee and date
  // is guaranteed by the Leave collection's unique index.
  const leaveByEmployeeDate = new Map();

  for (const leave of approvedLeaves) {
    leaveByEmployeeDate.set(
      `${leave.employee.toString()}_${leave.date}`,
      leave
    );
  }

  let availableSlots = 0;
  let unavailableSlots = 0;
  let preferredOffSlots = 0;

  const dailyAvailability = dates.map((date) => {
    const day = weekday(date);

    const employeeAvailability = employees.map((employee) => {
      const employeeId = employee._id.toString();
      const leave = leaveByEmployeeDate.get(`${employeeId}_${date}`);

      let available = true;
      let reason = "AVAILABLE";

      if (!employee.active) {
        available = false;
        reason = "INACTIVE_EMPLOYEE";
      } else if (leave) {
        available = false;
        reason = leave.type === "COMP_OFF"
          ? "APPROVED_COMP_OFF"
          : "APPROVED_PLANNED_LEAVE";
      }

      const preferredWeeklyOff =
        employee.preferredWeeklyOff === day;

      if (available) {
        availableSlots += 1;
      } else {
        unavailableSlots += 1;
      }

      if (available && preferredWeeklyOff) {
        preferredOffSlots += 1;
      }

      return {
        employeeId: employee._id,
        employeeCode: employee.code,
        employeeName: employee.name,
        podId: employee.pod?._id ?? null,
        podName: employee.pod?.name ?? null,
        active: employee.active,
        available,
        reason,
        preferredWeeklyOff,
        preferredWeeklyOffDay: employee.preferredWeeklyOff ?? null,
        leave: leave
          ? {
              id: leave._id,
              type: leave.type,
              status: leave.status,
              reason: leave.reason,
            }
          : null,
      };
    });

    return {
      date,
      weekday: day,
      employees: employeeAvailability,
    };
  });

  return {
    month,
    totalDays: dates.length,
    totalEmployees: employees.length,
    totalApprovedLeaveRecords: approvedLeaves.length,
    summary: {
      availableSlots,
      unavailableSlots,
      preferredOffSlots,
    },
    dailyAvailability,
  };
};
