import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const currentDir = path.dirname(currentFile);

dotenv.config({
  path: path.resolve(currentDir, '../../.env')
}); 

import { buildSeed } from '../../../shared/seedData.js';
import { Pod, Employee, Brand, Process, Assignment, Holiday, Leave, Roster, RosterAssignment } from '../models/index.js';

const seed = buildSeed();

if (!process.env.MONGO_URI) {
  throw new Error('MONGO_URI is missing from server/.env');
}

await mongoose.connect(process.env.MONGO_URI);
console.log("Connected database:", mongoose.connection.name);
console.log("Connected host:", mongoose.connection.host);

console.log('Connected. Clearing existing data...');
await Promise.all([Pod, Employee, Brand, Process, Assignment, Holiday, Leave, Roster, RosterAssignment].map((m) => m.deleteMany({})));

// Pods first (leads are linked after employees exist).
const pods = await Pod.insertMany(seed.pods.map((p) => ({ name: p.name })));
const podId = Object.fromEntries(seed.pods.map((p, i) => [p.key, pods[i]._id]));

const employees = await Employee.insertMany(
  seed.employees.map((e) => ({
    code: e.code,
    name: e.name,
    pod: podId[e.pod],
    isPodLead: e.isPodLead,
    preferredWeeklyOff: e.preferredWeeklyOff,
  }))
);
const empId = Object.fromEntries(employees.map((e) => [e.code, e._id]));

for (const p of seed.pods) await Pod.updateOne({ _id: podId[p.key] }, { lead: empId[p.leadCode] });

const brands = await Brand.insertMany(seed.brands.map((b) => ({ name: b.name, homePod: podId[b.pod] })));
const brandId = Object.fromEntries(brands.map((b) => [b.name, b._id]));

const procs = await Process.insertMany(
  seed.processes.map((p) => ({
    brand: brandId[p.brand],
    name: p.name,
    calendarType: p.calendarType,
    minStaff: p.minStaff,
    shift: p.shift,
    minStaffOverrides: p.minStaffOverrides,
    weekdayOverrides: p.weekdayOverrides,
  }))
);
const procId = Object.fromEntries(procs.map((p, i) => [`${seed.processes[i].brand}|${seed.processes[i].name}`, p._id]));

await Assignment.insertMany(
  seed.assignments.map((a) => ({
    employee: empId[a.employee],
    process: procId[`${a.brand}|${a.process}`],
    role: a.role,
  }))
);

await Holiday.insertMany(seed.holidays);
await Leave.insertMany(seed.leaves.map((l) => ({ ...l, employee: empId[l.employee] })));

console.log(
  `Seeded: ${pods.length} pods, ${employees.length} employees, ${brands.length} brands, ` +
    `${procs.length} processes, ${seed.assignments.length} assignments, ` +
    `${seed.holidays.length} holidays, ${seed.leaves.length} leaves. Demo month: ${seed.demoMonth}`
);
await mongoose.disconnect();
