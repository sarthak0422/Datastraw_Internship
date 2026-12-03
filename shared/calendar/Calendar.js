// Pure date + calendar-rule helpers. No framework dependencies, so the Express
// server (generation) and the React client (live re-validation) share this file.
//
// Dates are 'YYYY-MM-DD' strings and are always handled in UTC to avoid
// timezone bugs. Weekdays follow JS: 0 = Sunday ... 6 = Saturday.
//
// KEY IDEA: this file answers "does the BRAND/PROCESS need coverage today?"
// (the operating calendar). It says nothing about when an EMPLOYEE works.
// That separation is the heart of the assignment.

export const CALENDAR_TYPES = Object.freeze({
  ALL_365: 'ALL_365', // every day, including Sundays and public holidays
  ALL_EXCEPT_HOLIDAYS: 'ALL_EXCEPT_HOLIDAYS', // every day except public holidays
  NO_SUNDAY_NO_HOLIDAYS: 'NO_SUNDAY_NO_HOLIDAYS', // Sundays and public holidays off
});

const pad = (n) => String(n).padStart(2, '0');

function toUTC(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function weekday(dateStr) {
  return toUTC(dateStr).getUTCDay();
}

/** All dates of a 'YYYY-MM' month as 'YYYY-MM-DD' strings. */
export function datesInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`);
}

/**
 * Monday-to-Sunday calendar weeks, clipped to the month.
 * The first and last week can be partial (Jan 2027 -> [3,7,7,7,7] days).
 * The generator decides how to treat partial weeks (assumption to document).
 */
export function weeksInMonth(month) {
  const weeks = [];
  let current = [];
  for (const d of datesInMonth(month)) {
    if (weekday(d) === 1 && current.length) {
      weeks.push(current);
      current = [];
    }
    current.push(d);
  }
  if (current.length) weeks.push(current);
  return weeks;
}

/**
 * Does this process need coverage on this date?
 * @param {{calendarType: string}} proc
 * @param {string} date 'YYYY-MM-DD'
 * @param {Set<string>} holidays set of 'YYYY-MM-DD'
 */
export function isOperating(proc, date, holidays) {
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
 * Minimum staff required on a date. 0 when the process is not operating.
 * Precedence: not operating -> 0, then date override, then weekday override,
 * then the process default (minStaff).
 */
export function requiredStaff(proc, date, holidays) {
  if (!isOperating(proc, date, holidays)) return 0;
  const byDate = proc.minStaffOverrides?.find((o) => o.date === date);
  if (byDate) return byDate.minStaff;
  const wd = weekday(date);
  const byWeekday = proc.weekdayOverrides?.find((o) => o.weekday === wd);
  if (byWeekday) return byWeekday.minStaff;
  return proc.minStaff ?? 1;
}