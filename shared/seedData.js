// Pure seed-data builder (no DB, no framework). seed.js writes this into MongoDB.
//
// Shape of the sample org (all values are fictional and editable in the UI):
//   5 pods, 20 brands, 36 employees
//   16 brands (80%) -> ONE dedicated employee handles every process
//    4 brands (20%) -> THREE employees, different + overlapping processes,
//                      some processes need 2+ people on a day
//    5 pod leads act as BACKUP cover for their pod's brands
//    3 floaters are BACKUP cover across brands (multi-brand assignments)
//   3 single-resource brands are deliberately "tight" (7-day coverage with
//   one person) so the system must flag a gap and suggest backup.

export const DEMO_MONTH = '2027-01';

const ALL = 'ALL_365';
const EXH = 'ALL_EXCEPT_HOLIDAYS';
const NSNH = 'NO_SUNDAY_NO_HOLIDAYS';

const SHIFTS = {
  GENERAL: { name: 'GENERAL', start: '09:00', end: '18:00' },
  MORNING: { name: 'MORNING', start: '06:00', end: '15:00' },
  EVENING: { name: 'EVENING', start: '14:00', end: '23:00' },
  NIGHT: { name: 'NIGHT', start: '22:00', end: '07:00' },
};

// weekday numbers: 0 = Sunday ... 6 = Saturday. pref = preferred weekly off (soft).
const PODS = [
  { key: 'alpha', name: 'Pod Alpha', lead: { name: 'Priya Nair', pref: 0 } },
  { key: 'beta', name: 'Pod Beta', lead: { name: 'Amit Deshmukh', pref: 0 } },
  { key: 'gamma', name: 'Pod Gamma', lead: { name: 'Sneha Kulkarni', pref: 6 } },
  { key: 'delta', name: 'Pod Delta', lead: { name: 'Vikram Joshi', pref: 0 } },
  { key: 'epsilon', name: 'Pod Epsilon', lead: { name: 'Anjali Rao', pref: 0 } },
];

// Single-resource brands: one employee handles ALL processes.
// processes: [name, calendarType, minStaff, shift?]
const SINGLE_BRANDS = [
  // Alpha
  { brand: 'Zenmart', pod: 'alpha', name: 'Rohan Mehta', pref: null, processes: [['CS', ALL, 1]] }, // TIGHT: 365 days, one person
  { brand: 'Urbanloom', pod: 'alpha', name: 'Kavya Iyer', pref: 0, processes: [['CS', NSNH, 1], ['RET', NSNH, 1]] },
  { brand: 'GlowKart', pod: 'alpha', name: 'Arjun Patil', pref: 3, processes: [['CS', NSNH, 1], ['ACC', NSNH, 1], ['NDR', NSNH, 1]] },
  // Beta
  { brand: 'NutriNest', pod: 'beta', name: 'Neha Sharma', pref: null, processes: [['CS', EXH, 1], ['ACC', NSNH, 1]] }, // TIGHT: 7 days minus holidays
  { brand: 'Pawsome', pod: 'beta', name: 'Karan Singh', pref: 0, processes: [['CS', NSNH, 1], ['NDR', NSNH, 1]] },
  { brand: 'Bloomora', pod: 'beta', name: 'Divya Menon', pref: 2, processes: [['CS', NSNH, 1], ['ACC', NSNH, 1], ['RET', NSNH, 1]] },
  // Gamma
  { brand: 'TechTonic', pod: 'gamma', name: 'Rahul Verma', pref: null, processes: [['CS', ALL, 1], ['NDR', NSNH, 1]] }, // TIGHT: 365 days, one person
  { brand: 'StyleSutra', pod: 'gamma', name: 'Pooja Shetty', pref: 0, processes: [['CS', NSNH, 1], ['ACC', NSNH, 1]] },
  { brand: 'AromaCraft', pod: 'gamma', name: 'Siddharth Jain', pref: 4, processes: [['CS', NSNH, 1]] },
  // Delta
  { brand: 'Wanderly', pod: 'delta', name: 'Meera Pillai', pref: 0, processes: [['CS', NSNH, 1], ['RET', NSNH, 1]] },
  { brand: 'Homecrest', pod: 'delta', name: 'Aditya Naik', pref: 1, processes: [['CS', NSNH, 1], ['ACC', NSNH, 1]] },
  { brand: 'BabyBuds', pod: 'delta', name: 'Riya Kapoor', pref: 0, processes: [['CS', NSNH, 1], ['NDR', NSNH, 1]] },
  // Epsilon
  { brand: 'Chaiwala Co', pod: 'epsilon', name: 'Nikhil More', pref: 0, processes: [['CS', NSNH, 1], ['ACC', NSNH, 1]] },
  { brand: 'GreenLeaf', pod: 'epsilon', name: 'Shruti Bhat', pref: null, processes: [['CS', NSNH, 1], ['RET', NSNH, 1], ['NDR', NSNH, 1]] },
  { brand: 'LuxeLocks', pod: 'epsilon', name: 'Tanvi Gupta', pref: 5, processes: [['CS', NSNH, 1]] },
  { brand: 'Mocha Beans', pod: 'epsilon', name: 'Varun Reddy', pref: 0, processes: [['CS', NSNH, 1], ['ACC', NSNH, 1]] },
];

// Multi-employee brands: team of 3, `staff` = indexes into team (overlapping on purpose).
const MULTI_BRANDS = [
  {
    brand: 'FitFuel',
    pod: 'alpha',
    team: [{ name: 'Sanjay Yadav', pref: 3 }, { name: 'Isha Thakur', pref: null }, { name: 'Harsh Pandey', pref: 0 }],
    processes: [
      { name: 'CS', cal: ALL, min: 2, staff: [0, 1, 2] }, // all three share CS, 2 needed daily
      { name: 'ACC', cal: EXH, min: 1, staff: [1, 2] },
      { name: 'NDR', cal: NSNH, min: 1, staff: [0, 2] },
    ],
  },
  {
    brand: 'Kraftly',
    pod: 'beta',
    team: [{ name: 'Ananya Bose', pref: 0 }, { name: 'Mohit Agarwal', pref: null }, { name: 'Ritu Saxena', pref: 6 }],
    processes: [
      {
        name: 'CS', cal: EXH, min: 2, staff: [0, 1, 2],
        overrides: [{ date: '2027-01-20', minStaff: 3 }], // sale day: everyone in
      },
      { name: 'RET', cal: NSNH, min: 1, staff: [1] },
      { name: 'NDR', cal: NSNH, min: 1, staff: [2] },
    ],
  },
  {
    brand: 'SnackShaq',
    pod: 'gamma',
    team: [{ name: 'Kunal Chavan', pref: 0 }, { name: 'Simran Kaur', pref: 0 }, { name: 'Yash Malhotra', pref: null }],
    processes: [
      { name: 'CS', cal: NSNH, min: 2, staff: [0, 1] },
      { name: 'ACC', cal: NSNH, min: 1, staff: [2] },
      { name: 'RET', cal: EXH, min: 1, staff: [1, 2], shift: 'EVENING' },
    ],
  },
  {
    brand: 'Vitalis',
    pod: 'delta',
    team: [{ name: 'Pallavi Desai', pref: null }, { name: 'Gaurav Sinha', pref: 2 }, { name: 'Nisha Fernandes', pref: 0 }],
    processes: [
      {
        name: 'CS', cal: ALL, min: 2, staff: [0, 1, 2],
        weekday: [{ weekday: 1, minStaff: 3 }], // Mondays are heavy: all three work
      },
      { name: 'NDR', cal: NSNH, min: 1, staff: [2] },
    ],
  },
];

// Floaters: not primary on any brand; BACKUP across brands (incl. other pods).
const FLOATERS = [
  { name: 'Farhan Qureshi', pod: 'alpha', pref: null, backupBrands: ['Zenmart', 'Urbanloom', 'NutriNest', 'Pawsome'] },
  { name: 'Lakshmi Narayan', pod: 'gamma', pref: 0, backupBrands: ['TechTonic', 'StyleSutra', 'AromaCraft', 'Wanderly'] },
  { name: 'Dev Choudhary', pod: 'epsilon', pref: null, backupBrands: ['Chaiwala Co', 'GreenLeaf', 'LuxeLocks', 'Mocha Beans', 'BabyBuds'] },
];

const HOLIDAYS = [
  { date: '2027-01-01', name: "New Year's Day" },
  { date: '2027-01-14', name: 'Makar Sankranti' },
  { date: '2027-01-26', name: 'Republic Day' },
];

// Approved leaves already in the system for the demo month.
// Kavya Iyer is the only person on Urbanloom, so her leave creates a real gap.
const LEAVES = [
  { name: 'Kavya Iyer', date: '2027-01-12', type: 'PLANNED', reason: 'Family function' },
  { name: 'Isha Thakur', date: '2027-01-07', type: 'PLANNED', reason: 'Personal' },
  { name: 'Isha Thakur', date: '2027-01-08', type: 'PLANNED', reason: 'Personal' },
  { name: 'Mohit Agarwal', date: '2027-01-18', type: 'COMP_OFF', reason: 'Worked on 2026-12-27' },
  { name: 'Yash Malhotra', date: '2027-01-21', type: 'PLANNED', reason: 'Travel' },
  { name: 'Lakshmi Narayan', date: '2027-01-13', type: 'PLANNED', reason: 'Personal' },
];

export function buildSeed() {
  const employees = [];
  const brands = [];
  const processes = [];
  const assignments = [];
  const codeByName = {};
  let n = 0;

  const addEmployee = (name, pod, pref, isPodLead = false) => {
    const code = `EMP${String(++n).padStart(3, '0')}`;
    employees.push({ code, name, pod, isPodLead, preferredWeeklyOff: pref ?? null });
    codeByName[name] = code;
    return code;
  };

  const addProcess = (brand, name, calendarType, minStaff, shift = 'GENERAL', extra = {}) => {
    processes.push({
      brand,
      name,
      calendarType,
      minStaff,
      shift: SHIFTS[shift],
      minStaffOverrides: extra.overrides ?? [],
      weekdayOverrides: extra.weekday ?? [],
    });
  };

  const assign = (employee, brand, process, role = 'PRIMARY') =>
    assignments.push({ employee, brand, process, role });

  // 1) Pod leads
  const leadCode = {};
  for (const p of PODS) leadCode[p.key] = addEmployee(p.lead.name, p.key, p.lead.pref, true);

  // 2) Single-resource brands
  for (const s of SINGLE_BRANDS) {
    brands.push({ name: s.brand, pod: s.pod });
    const code = addEmployee(s.name, s.pod, s.pref);
    for (const [pname, cal, min, shift] of s.processes) {
      addProcess(s.brand, pname, cal, min, shift);
      assign(code, s.brand, pname);
    }
  }

  // 3) Multi-employee brands
  for (const m of MULTI_BRANDS) {
    brands.push({ name: m.brand, pod: m.pod });
    const codes = m.team.map((t) => addEmployee(t.name, m.pod, t.pref));
    for (const p of m.processes) {
      addProcess(m.brand, p.name, p.cal, p.min, p.shift, p);
      for (const i of p.staff) assign(codes[i], m.brand, p.name);
    }
  }

  // 4) Floaters
  for (const f of FLOATERS) addEmployee(f.name, f.pod, f.pref);

  // 5) BACKUP assignments: pod leads cover their pod's brands, floaters cover listed brands
  const brandPod = Object.fromEntries(brands.map((b) => [b.name, b.pod]));
  for (const p of PODS) {
    for (const proc of processes.filter((x) => brandPod[x.brand] === p.key)) {
      assign(leadCode[p.key], proc.brand, proc.name, 'BACKUP');
    }
  }
  for (const f of FLOATERS) {
    for (const proc of processes.filter((x) => f.backupBrands.includes(x.brand))) {
      assign(codeByName[f.name], proc.brand, proc.name, 'BACKUP');
    }
  }

  return {
    demoMonth: DEMO_MONTH,
    pods: PODS.map((p) => ({ key: p.key, name: p.name, leadCode: leadCode[p.key] })),
    employees,
    brands,
    processes,
    assignments,
    holidays: HOLIDAYS,
    leaves: LEAVES.map((l) => ({ employee: codeByName[l.name], date: l.date, type: l.type, reason: l.reason })),
  };
}
