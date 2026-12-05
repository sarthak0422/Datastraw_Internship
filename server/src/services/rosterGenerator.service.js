
import mongoose from "mongoose";
import {
  Roster,
  RosterAssignment,
} from "../models/index.js";

import { getMonthlyStaffingRequirements } from "./staffing.service.js";
import { getMonthlyEmployeeAvailability } from "./availability.service.js";
import { getProcessEligibility } from "./eligibility.service.js";

import { allocateRoster } from "../../../shared/scheduler/Allocation.js";
import { datesInMonth } from "../../../shared/calendar/Calendar.js";

export const generateMonthlyRoster = async (month) => {
  // Validate the month before querying or creating anything.
  datesInMonth(month);

  // Gather all inputs required by the deterministic scheduler.
  const [requirements, availability, eligibility] = await Promise.all([
    getMonthlyStaffingRequirements(month),
    getMonthlyEmployeeAvailability(month),
    getProcessEligibility(),
  ]);

  const result = allocateRoster({
    dailyRequirements: requirements.dailyRequirements,
    dailyAvailability: availability.dailyAvailability,
    processEligibility: eligibility.processEligibility,
  });

  const session = await mongoose.startSession();

  try {
    let response;

    await session.withTransaction(async () => {
      let roster = await Roster.findOne({ month }).session(session);

      if (roster?.state === "PUBLISHED") {
        const error = new Error(
          "This roster is published and cannot be regenerated."
        );
        error.statusCode = 409;
        throw error;
      }

      if (!roster) {
        [roster] = await Roster.create(
          [{ month, state: "DRAFT", entries: [] }],
          { session }
        );
      }

      // Never silently destroy manually created assignments.
      const manualCount = await RosterAssignment.countDocuments({
        roster: roster._id,
        source: "MANUAL",
      }).session(session);

      if (manualCount > 0) {
        const error = new Error(
          "This roster contains manual assignments. Remove or handle them before regenerating."
        );
        error.statusCode = 409;
        throw error;
      }

      // Replace only previously generated assignments.
      await RosterAssignment.deleteMany({
        roster: roster._id,
        source: "GENERATED",
      }).session(session);

      const documents = result.allocations.map((item) => ({
        roster: roster._id,
        employee: item.employeeId,
        process: item.processId,
        date: item.date,
        shift: item.shift,
        assignmentType: item.assignmentType,
        source: "GENERATED",
      }));

      if (documents.length > 0) {
        await RosterAssignment.insertMany(documents, { session });
      }

      roster.generatedAt = new Date();
      await roster.save({ session });

      response = {
        rosterId: roster._id,
        month: roster.month,
        state: roster.state,
        generatedAt: roster.generatedAt,
        summary: result.summary,
        savedAssignments: documents.length,
        gaps: result.gaps,
      };
    });

    return response;
  } finally {
    await session.endSession();
  }
};
