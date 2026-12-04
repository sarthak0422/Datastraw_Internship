import mongoose from "mongoose";
import { z } from "zod";
import { Employee, Leave } from "../models/index.js";

const objectIdSchema = z.string().refine(
  (value) => mongoose.isValidObjectId(value),
  "Invalid employee ID"
);

const dateSchema = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  "Date must use YYYY-MM-DD format"
);

const createLeaveSchema = z.object({
  employee: objectIdSchema,
  date: dateSchema,
  type: z.enum(["PLANNED", "COMP_OFF"]),
  reason: z.string().trim().max(500).optional().default(""),
});

const updateLeaveSchema = z.object({
  date: dateSchema.optional(),
  type: z.enum(["PLANNED", "COMP_OFF"]).optional(),
  reason: z.string().trim().max(500).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "At least one field must be provided"
);

const leaveStatusSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

const isDuplicateError = (error) => error?.code === 11000;

export const createLeave = async (req, res, next) => {
  try {
    const parsed = createLeaveSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const employee = await Employee.findById(parsed.data.employee);

    if (!employee || !employee.active) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found",
      });
    }

    const leave = await Leave.create({
      ...parsed.data,
      status: "PENDING",
    });

    await leave.populate("employee");

    return res.status(201).json({
      success: true,
      message: "Leave request submitted and is pending approval",
      data: leave,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "A leave or comp-off record already exists for this employee on this date",
      });
    }

    next(error);
  }
};

export const updateLeave = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID",
      });
    }

    const parsed = updateLeaveSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });
    }

    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    ).populate("employee");

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Leave request updated successfully",
      data: leave,
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "A leave or comp-off record already exists for this employee on this date",
      });
    }

    next(error);
  }
};

export const updateLeaveStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID",
      });
    }

    const parsed = leaveStatusSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Status must be APPROVED, REJECTED, or PENDING",
      });
    }

    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { $set: { status: parsed.data.status } },
      { new: true, runValidators: true }
    ).populate("employee");

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: `Leave request status changed to ${leave.status}`,
      data: leave,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteLeave = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID",
      });
    }

    const leave = await Leave.findByIdAndDelete(req.params.id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Leave request deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};