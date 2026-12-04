import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CALENDAR_TYPES,
  datesInMonth,
  weeksInMonth,
  weekday,
  isOperating,
  requiredStaff,
} from './Calendar.js';

const holidays = new Set(['2027-01-01', '2027-01-14', '2027-01-26']);
const base = { minStaff: 1, minStaffOverrides: [], weekdayOverrides: [] };

test('Jan 2027 has 31 dates and starts on a Friday', () => {
  assert.equal(datesInMonth('2027-01').length, 31);
  assert.equal(weekday('2027-01-01'), 5);
});

test('weeksInMonth splits Mon-Sun, partial first week', () => {
  const lengths = weeksInMonth('2027-01').map((w) => w.length);
  assert.deepEqual(lengths, [3, 7, 7, 7, 7]);
});

test('ALL_365 operates on Sundays and holidays', () => {
  const p = { ...base, calendarType: CALENDAR_TYPES.ALL_365 };
  assert.equal(isOperating(p, '2027-01-03', holidays), true); // Sunday
  assert.equal(isOperating(p, '2027-01-26', holidays), true); // holiday
});

test('ALL_EXCEPT_HOLIDAYS operates on Sundays, not on holidays', () => {
  const p = { ...base, calendarType: CALENDAR_TYPES.ALL_EXCEPT_HOLIDAYS };
  assert.equal(isOperating(p, '2027-01-03', holidays), true);
  assert.equal(isOperating(p, '2027-01-26', holidays), false);
});

test('NO_SUNDAY_NO_HOLIDAYS is off on Sundays and holidays', () => {
  const p = { ...base, calendarType: CALENDAR_TYPES.NO_SUNDAY_NO_HOLIDAYS };
  assert.equal(isOperating(p, '2027-01-03', holidays), false); // Sunday
  assert.equal(isOperating(p, '2027-01-14', holidays), false); // holiday (Thu)
  assert.equal(isOperating(p, '2027-01-04', holidays), true); // Monday
});

test('requiredStaff: default, weekday override, date override, closed day', () => {
  const p = {
    calendarType: CALENDAR_TYPES.ALL_365,
    minStaff: 2,
    weekdayOverrides: [{ weekday: 1, minStaff: 3 }], // Mondays
    minStaffOverrides: [{ date: '2027-01-20', minStaff: 4 }],
  };
  assert.equal(requiredStaff(p, '2027-01-05', holidays), 2);
  assert.equal(requiredStaff(p, '2027-01-04', holidays), 3); // Monday
  assert.equal(requiredStaff(p, '2027-01-20', holidays), 4); // date override
  const closed = { ...p, calendarType: CALENDAR_TYPES.NO_SUNDAY_NO_HOLIDAYS };
  assert.equal(requiredStaff(closed, '2027-01-03', holidays), 0); // Sunday
});



test("weekday rejects malformed dates", () => {
  assert.throws(() => weekday("2027-1-01"), /Invalid date format/);
});

test("weekday rejects impossible dates", () => {
  assert.throws(() => weekday("2027-02-30"), /Invalid calendar date/);
});

test("datesInMonth rejects invalid months", () => {
  assert.throws(() => datesInMonth("2027-13"), /Invalid month/);
  assert.throws(() => datesInMonth("January-2027"), /Invalid month/);
});

test("datesInMonth handles leap years correctly", () => {
  assert.equal(datesInMonth("2028-02").length, 29);
  assert.equal(datesInMonth("2027-02").length, 28);
});

test("isOperating rejects unknown calendar types", () => {
  const process = { calendarType: "UNKNOWN" };

  assert.throws(
    () => isOperating(process, "2027-01-01", holidays),
    /Unknown calendarType/
  );
});

test("isOperating requires holidays to be a Set", () => {
  const process = { calendarType: CALENDAR_TYPES.ALL_365 };

  assert.throws(
    () => isOperating(process, "2027-01-01", []),
    /holidays must be a Set/
  );
});

test("date override does not open a non-operating day", () => {
  const process = {
    calendarType: CALENDAR_TYPES.NO_SUNDAY_NO_HOLIDAYS,
    minStaff: 2,
    minStaffOverrides: [
      { date: "2027-01-03", minStaff: 5 },
    ],
    weekdayOverrides: [],
  };

  assert.equal(requiredStaff(process, "2027-01-03", holidays), 0);
});

test("requiredStaff returns zero on public holidays for closed calendars", () => {
  const process = {
    calendarType: CALENDAR_TYPES.ALL_EXCEPT_HOLIDAYS,
    minStaff: 2,
    minStaffOverrides: [],
    weekdayOverrides: [],
  };

  assert.equal(requiredStaff(process, "2027-01-26", holidays), 0);
});
