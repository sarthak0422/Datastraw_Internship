import mongoose from "mongoose";
import { z } from "zod";
import { Assignment, Employee, Process, RosterAssignment } from "../models/index.js";

const objectIdSchema = z.string().refine(
  (value) => mongoose.isValidObjectId(value),
  "Invalid ID"
);

const createAssignmentSchema = z.object({
  employee: objectIdSchema,
  process: objectIdSchema,
  role: z.enum(["PRIMARY", "BACKUP"]).default("PRIMARY"),
});

const updateAssignmentSchema = z.object({
  role: z.enum(["PRIMARY", "BACKUP"]),
});

const isDuplicateError = (error) => error?.code === 11000;

export const createAssignment = async (req, res, next) => {
  try {
    const parsed = createAssignmentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const [employee, process] = await Promise.all([
      Employee.findById(parsed.data.employee),
      Process.findById(parsed.data.process),
    ]);

    if (!employee || !employee.active) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found",
      });
    }

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found",
      });
    }

    const assignment = await Assignment.create(parsed.data);
    await assignment.populate(["employee", "process"]);

    return res.status(201).json({
      success: true,
      message: "Assignment created successfully",
      data: assignment,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "This employee is already assigned to this process",
      });
    }

    next(error);
  }
};

export const updateAssignment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID",
      });
    }

    const parsed = updateAssignmentSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const assignment = await Assignment.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).populate(["employee", "process"]);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Assignment updated successfully",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAssignment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID",
      });
    }

    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found",
      });
    }

    const usedInRoster = await RosterAssignment.exists({
      employee: assignment.employee,
      process: assignment.process,
    });

    if (usedInRoster) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete this assignment because it is referenced by roster assignments",
      });
    }

    await Assignment.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Assignment deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};