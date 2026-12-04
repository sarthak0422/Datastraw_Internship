
import { Process, Holiday } from "../models/index.js";
import {
  datesInMonth,
  weekday,
  isOperating,
  requiredStaff,
} from "../../../shared/calendar/Calendar.js";

export const getMonthlyStaffingRequirements = async (month) => {
  // Validates month and generates all dates in that month.
  const dates = datesInMonth(month);

  const [processes, holidayRecords] = await Promise.all([
    Process.find()
      .populate({ path: "brand", select: "name" })
      .sort({ name: 1 })
      .lean(),

    Holiday.find({
      date: {
        $gte: dates[0],
        $lte: dates[dates.length - 1],
      },
    })
      .sort({ date: 1 })
      .lean(),
  ]);

  const holidayDates = new Set(
    holidayRecords.map((holiday) => holiday.date)
  );

  let totalRequiredStaffSlots = 0;
  let operatingProcessDays = 0;
  let closedProcessDays = 0;

  const dailyRequirements = dates.map((date) => {
    const dailyProcesses = processes.map((process) => {
      const operating = isOperating(process, date, holidayDates);

      const staffRequired = requiredStaff(
        process,
        date,
        holidayDates
      );

      if (operating) {
        operatingProcessDays += 1;
        totalRequiredStaffSlots += staffRequired;
      } else {
        closedProcessDays += 1;
      }

      return {
        processId: process._id,
        processName: process.name,
        brandId: process.brand?._id ?? null,
        brandName: process.brand?.name ?? "Unknown brand",
        calendarType: process.calendarType,
        operating,
        requiredStaff: staffRequired,
        shift: process.shift,
      };
    });

    return {
      date,
      weekday: weekday(date),
      isHoliday: holidayDates.has(date),
      processes: dailyProcesses,
    };
  });

  return {
    month,
    totalDays: dates.length,
    totalProcesses: processes.length,
    holidays: holidayRecords.map((holiday) => ({
      date: holiday.date,
      name: holiday.name,
    })),
    summary: {
      operatingProcessDays,
      closedProcessDays,
      totalRequiredStaffSlots,
    },
    dailyRequirements,
  };
};
