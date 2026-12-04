
import mongoose from "mongoose";
import { z } from "zod";

import {
  Process,
  Brand,
  Assignment,
  RosterAssignment,
} from "../models/index.js";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const shiftSchema = z.object({
  name: z.enum(["GENERAL", "MORNING", "EVENING", "NIGHT"]),
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

const dateOverrideSchema = z.object({
  date: z.string().regex(datePattern, "Date must use YYYY-MM-DD"),
  minStaff: z.number().int().min(0),
});

const weekdayOverrideSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  minStaff: z.number().int().min(0),
});

const createProcessSchema = z.object({
  brand: z.string().refine(mongoose.isValidObjectId, "Invalid brand ID"),
  name: z.string().trim().min(2, "Process name is required"),
  calendarType: z.enum([
    "ALL_365",
    "ALL_EXCEPT_HOLIDAYS",
    "NO_SUNDAY_NO_HOLIDAYS",
  ]),
  minStaff: z.number().int().min(0).optional(),
  minStaffOverrides: z.array(dateOverrideSchema).optional(),
  weekdayOverrides: z.array(weekdayOverrideSchema).optional(),
  shift: shiftSchema.optional(),
});

const updateProcessSchema = createProcessSchema
  .omit({ brand: true })
  .extend({
    brand: z.string().refine(mongoose.isValidObjectId, "Invalid brand ID").optional(),
  })
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "Provide at least one field to update"
  );

const handleError = (error, next, res) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A process with this name already exists for this brand",
    });
  }

  return next(error);
};

// POST /api/processes
export const createProcess = async (req, res, next) => {
  try {
    const validation = createProcessSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const brandExists = await Brand.exists({
      _id: validation.data.brand,
    });

    if (!brandExists) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    const process = await Process.create(validation.data);
    await process.populate("brand");

    return res.status(201).json({
      success: true,
      message: "Process created successfully",
      data: process,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};

// PUT /api/processes/:id
export const updateProcess = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid process ID",
      });
    }

    const validation = updateProcessSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const existing = await Process.findById(id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Process not found",
      });
    }

    if (validation.data.brand) {
      const brandExists = await Brand.exists({
        _id: validation.data.brand,
      });

      if (!brandExists) {
        return res.status(404).json({
          success: false,
          message: "Selected brand not found",
        });
      }
    }

    const process = await Process.findByIdAndUpdate(
      id,
      validation.data,
      { new: true, runValidators: true }
    ).populate("brand");

    return res.status(200).json({
      success: true,
      message: "Process updated successfully",
      data: process,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};

// DELETE /api/processes/:id
export const deleteProcess = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid process ID",
      });
    }

    const process = await Process.findById(id);

    if (!process) {
      return res.status(404).json({
        success: false,
        message: "Process not found",
      });
    }

    const [assignmentExists, rosterAssignmentExists] = await Promise.all([
      Assignment.exists({ process: id }),
      RosterAssignment.exists({ process: id }),
    ]);

    if (assignmentExists || rosterAssignmentExists) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete this process because it is referenced by assignments or roster records",
      });
    }

    await Process.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Process deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
