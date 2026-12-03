
import mongoose from "mongoose";
import { z } from "zod";
import { Employee, Pod } from "../models/index.js";

const employeeSchema = z.object({
  code: z.string().trim().min(2, "Employee code is required"),
  name: z.string().trim().min(2, "Employee name is required"),
  pod: z.string().refine(
    (value) => mongoose.isValidObjectId(value),
    "Invalid pod ID"
  ),
  preferredWeeklyOff: z.number().int().min(0).max(6).nullable().optional(),
});

const updateEmployeeSchema = employeeSchema.partial();

const handleError = (error, next, res) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "An employee with this code already exists",
    });
  }

  next(error);
};

export const createEmployee = async (req, res, next) => {
  try {
    const validation = employeeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const podExists = await Pod.exists({ _id: validation.data.pod });

    if (!podExists) {
      return res.status(404).json({
        success: false,
        message: "Selected pod does not exist",
      });
    }

    const employee = await Employee.create(validation.data);
    await employee.populate("pod");

    return res.status(201).json({
      success: true,
      message: "Employee created successfully",
      data: employee,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};

export const updateEmployee = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    const validation = updateEmployeeSchema.safeParse(req.body);

    if (!validation.success || Object.keys(req.body).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide valid employee fields to update",
        errors: validation.success
          ? undefined
          : validation.error.flatten(),
      });
    }

    const employeeExists = await Employee.exists({ _id: req.params.id });

    if (!employeeExists) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    if (validation.data.pod) {
      const podExists = await Pod.exists({
        _id: validation.data.pod,
      });

      if (!podExists) {
        return res.status(404).json({
          success: false,
          message: "Selected pod does not exist",
        });
      }
    }

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      validation.data,
      { new: true, runValidators: true }
    ).populate("pod");

    return res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      data: employee,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};

export const deactivateEmployee = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      { active: false },
      { new: true }
    ).populate("pod");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Employee deactivated successfully",
      data: employee,
    });
  } catch (error) {
    next(error);
  }
};
