import mongoose from "mongoose";

const { Schema, model } = mongoose;
const ref = (name, extra = {}) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  ...extra,
});
const dateStr = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ };

// ---- Pod: a team managed by a pod lead ------------------------------------
export const Pod = model(
  "Pod",
  new Schema(
    {
      name: { type: String, required: true, unique: true },
      lead: ref("Employee", { default: null }),
    },
    { timestamps: true },
  ),
);

// ---- Employee --------------------------------------------------------------
// preferredWeeklyOff is a SOFT constraint (0 = Sunday ... 6 = Saturday).
export const Employee = model(
  "Employee",
  new Schema(
    {
      code: { type: String, required: true, unique: true },
      name: { type: String, required: true },
      pod: ref("Pod", { required: true }),
      isPodLead: { type: Boolean, default: false },
      preferredWeeklyOff: { type: Number, min: 0, max: 6, default: null },
      active: { type: Boolean, default: true },
    },
    { timestamps: true },
  ),
);

// ---- Brand -------------------------------------------------------------------
// homePod is used to prefer same-pod backups when suggesting cover.
export const Brand = model(
  "Brand",
  new Schema(
    {
      name: { type: String, required: true, unique: true },
      homePod: ref("Pod", { default: null }),
      notes: String,
    },
    { timestamps: true },
  ),
);

// ---- Process (CS, ACC, RET, NDR ...) belongs to a brand ----------------------
// calendarType = WHEN COVERAGE IS NEEDED (operating calendar).
// It is deliberately separate from any employee's personal schedule.
const shiftSchema = new Schema(
  {
    name: {
      type: String,
      enum: ["GENERAL", "MORNING", "EVENING", "NIGHT"],
      default: "GENERAL",
    },
    start: { type: String, default: "09:00" },
    end: { type: String, default: "18:00" },
  },
  { _id: false },
);

const processSchema = new Schema(
  {
    brand: ref("Brand", { required: true }),
    name: { type: String, required: true },
    calendarType: {
      type: String,
      enum: ["ALL_365", "ALL_EXCEPT_HOLIDAYS", "NO_SUNDAY_NO_HOLIDAYS"],
      required: true,
    },
    minStaff: { type: Number, default: 1, min: 0 },
    // Specific-day requirements. Precedence: date override > weekday override > minStaff.
    minStaffOverrides: [
      new Schema(
        { date: dateStr, minStaff: { type: Number, min: 0 } },
        { _id: false },
      ),
    ],
    weekdayOverrides: [
      new Schema(
        {
          weekday: { type: Number, min: 0, max: 6 },
          minStaff: { type: Number, min: 0 },
        },
        { _id: false },
      ),
    ],
    shift: { type: shiftSchema, default: () => ({}) },
  },
  { timestamps: true },
);
processSchema.index({ brand: 1, name: 1 }, { unique: true });
export const Process = model("Process", processSchema);

// ---- Assignment: employee <-> process (many-to-many) -------------------------
// PRIMARY counts toward coverage. BACKUP is eligible to cover a gap when
// suggested, but is not counted until the manager assigns them on a date.
const assignmentSchema = new Schema(
  {
    employee: ref("Employee", { required: true }),
    process: ref("Process", { required: true }),
    role: { type: String, enum: ["PRIMARY", "BACKUP"], default: "PRIMARY" },
  },
  { timestamps: true },
);
assignmentSchema.index({ employee: 1, process: 1 }, { unique: true });
export const Assignment = model("Assignment", assignmentSchema);

// ---- Holiday -----------------------------------------------------------------
export const Holiday = model(
  "Holiday",
  new Schema({
    date: { ...dateStr, unique: true },
    name: { type: String, required: true },
  }),
);

// ---- Leave (planned leave or comp-off) -----------------------------------------
const leaveSchema = new Schema(
  {
    employee: ref("Employee", { required: true }),
    date: dateStr,
    type: { type: String, enum: ["PLANNED", "COMP_OFF"], default: "PLANNED" },
    status: {
      type: String, enum: ["PENDING", "APPROVED", "REJECTED"],default: "PENDING",},
    reason: String,
  },
  { timestamps: true },
);
leaveSchema.index({ employee: 1, date: 1 }, { unique: true });
export const Leave = model("Leave", leaveSchema);

// ---- Roster: one document per month ----------------------------------------------
export const ROSTER_STATUSES = [
  "WORK",
  "WEEKLY_OFF",
  "HOLIDAY",
  "LEAVE",
  "COMP_OFF",
];

export const Roster = model(
  "Roster",
  new Schema(
    {
      month: {
        type: String,
        required: true,
        unique: true,
        match: /^\d{4}-\d{2}$/,
      },
      state: { type: String, enum: ["DRAFT", "PUBLISHED"], default: "DRAFT" },
      entries: [
        new Schema(
          {
            employee: ref("Employee", { required: true }),
            date: dateStr,
            status: { type: String, enum: ROSTER_STATUSES },
          },
          { _id: false },
        ),
      ],
      generatedAt: Date,
    },
    { timestamps: true },
  ),
);

// ---- RosterAssignment: daily process allocation ----------------------------

const rosterAssignmentSchema = new Schema(
  {
    roster: ref("Roster", { required: true }),
    employee: ref("Employee", { required: true }),
    process: ref("Process", { required: true }),

    date: dateStr,

    shift: {
      name: {
        type: String,
        enum: ["GENERAL", "MORNING", "EVENING", "NIGHT"],
        default: "GENERAL",
      },
      start: { type: String, default: "09:00" },
      end: { type: String, default: "18:00" },
    },

    assignmentType: {
      type: String,
      enum: ["PRIMARY", "BACKUP"],
      default: "PRIMARY",
    },

    source: {
      type: String,
      enum: ["GENERATED", "MANUAL"],
      default: "GENERATED",
    },
  },
  { timestamps: true },
);

rosterAssignmentSchema.index(
  { roster: 1, employee: 1, process: 1, date: 1 },
  { unique: true },
);

export const RosterAssignment = model(
  "RosterAssignment",
  rosterAssignmentSchema,
);
