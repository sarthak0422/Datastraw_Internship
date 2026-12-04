import mongoose from "mongoose";
import { z } from "zod";
import { Holiday } from "../models/index.js";

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must use YYYY-MM-DD format"
);

const createHolidaySchema = z.object({
  date: dateSchema,
  name: z.string().trim().min(2).max(100),
});

const updateHolidaySchema = z.object({
  date: dateSchema.optional(),
  name: z.string().trim().min(2).max(100).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

const isDuplicateError = (error) => error?.code === 11000;

export const createHoliday = async (req, res, next) => {
  try {
    const parsed = createHolidaySchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const holiday = await Holiday.create(parsed.data);

    return res.status(201).json({
      success: true,
      message: "Holiday created successfully",
      data: holiday,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "A holiday already exists on this date",
      });
    }

    next(error);
  }
};

export const updateHoliday = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday ID",
      });
    }

    const parsed = updateHolidaySchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const holiday = await Holiday.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    );

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: "Holiday not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Holiday updated successfully",
      data: holiday,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "A holiday already exists on this date",
      });
    }

    next(error);
  }
};

export const deleteHoliday = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid holiday ID",
      });
    }

    const holiday = await Holiday.findByIdAndDelete(req.params.id);

    if (!holiday) {
      return res.status(404).json({
        success: false,
        message: "Holiday not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Holiday deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};