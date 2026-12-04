
// Pure date + calendar-rule helpers.
// Shared by the Express server and React client.
//
// Dates use YYYY-MM-DD and are handled in UTC.
// Weekdays: 0 = Sunday ... 6 = Saturday.

export const CALENDAR_TYPES = Object.freeze({
  ALL_365: "ALL_365",
  ALL_EXCEPT_HOLIDAYS: "ALL_EXCEPT_HOLIDAYS",
  NO_SUNDAY_NO_HOLIDAYS: "NO_SUNDAY_NO_HOLIDAYS",
});

const pad = (n) => String(n).padStart(2, "0");

function validateDate(dateStr) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error(`Invalid date format: ${dateStr}. Expected YYYY-MM-DD`);
  }

  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));

  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    throw new Error(`Invalid calendar date: ${dateStr}`);
  }

  return date;
}

function validateMonth(month) {
  if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new Error(`Invalid month: ${month}. Expected YYYY-MM`);
  }

  return month;
}

function toUTC(dateStr) {
  return validateDate(dateStr);
}

/** Weekday: 0 Sunday ... 6 Saturday. */
export function weekday(dateStr) {
  return toUTC(dateStr).getUTCDay();
}

/** All dates in a month as YYYY-MM-DD strings. */
export function datesInMonth(month) {
  validateMonth(month);

  const [y, m] = month.split("-").map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();

  return Array.from(
    { length: days },
    (_, i) => `${month}-${pad(i + 1)}`
  );
}

/**
 * Monday-to-Sunday calendar weeks, clipped to the month.
 * Partial first and last weeks are retained.
 */
export function weeksInMonth(month) {
  const weeks = [];
  let current = [];

  for (const date of datesInMonth(month)) {
    if (weekday(date) === 1 && current.length) {
      weeks.push(current);
      current = [];
    }

    current.push(date);
  }

  if (current.length) weeks.push(current);

  return weeks;
}

/**
 * Does this process need coverage on this date?
 */
export function isOperating(proc, date, holidays) {
  validateDate(date);

  if (!proc || !Object.values(CALENDAR_TYPES).includes(proc.calendarType)) {
    throw new Error(`Unknown calendarType: ${proc?.calendarType}`);
  }

  if (!(holidays instanceof Set)) {
    throw new Error("holidays must be a Set of YYYY-MM-DD strings");
  }

  switch (proc.calendarType) {
    case CALENDAR_TYPES.ALL_365:
      return true;

    case CALENDAR_TYPES.ALL_EXCEPT_HOLIDAYS:
      return !holidays.has(date);

    case CALENDAR_TYPES.NO_SUNDAY_NO_HOLIDAYS:
      return weekday(date) !== 0 && !holidays.has(date);

    default:
      throw new Error(`Unknown calendarType: ${proc.calendarType}`);
  }
}

/**
 * Minimum staff required on a date.
 *
 * Precedence:
 * 1. Non-operating day -> 0
 * 2. Date override
 * 3. Weekday override
 * 4. Process default
 */
export function requiredStaff(proc, date, holidays) {
  if (!isOperating(proc, date, holidays)) return 0;

  const byDate = proc.minStaffOverrides?.find(
    (override) => override.date === date
  );

  if (byDate) return byDate.minStaff;

  const day = weekday(date);

  const byWeekday = proc.weekdayOverrides?.find(
    (override) => override.weekday === day
  );

  if (byWeekday) return byWeekday.minStaff;

  return proc.minStaff ?? 1;
}
