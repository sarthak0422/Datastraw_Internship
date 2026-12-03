
import mongoose from "mongoose";
import { z } from "zod";
import { Pod, Employee } from "../models/index.js";

const createPodSchema = z.object({
  name: z.string().trim().min(2, "Pod name must contain at least 2 characters"),
});

const updatePodSchema = z.object({
  name: z.string().trim().min(2).optional(),
  lead: z.string().nullable().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field to update"
);

const handleError = (error, next, res) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A pod with this name already exists",
    });
  }

  return next(error);
};

// POST /api/pods
export const createPod = async (req, res, next) => {
  try {
    const validation = createPodSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const pod = await Pod.create(validation.data);

    return res.status(201).json({
      success: true,
      message: "Pod created successfully",
      data: pod,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};

// PUT /api/pods/:id
export const updatePod = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid pod ID",
      });
    }

    const validation = updatePodSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const updateData = validation.data;

    // If a lead is supplied, verify that the employee exists
    // and belongs to this same pod.
    if (updateData.lead) {
      if (!mongoose.isValidObjectId(updateData.lead)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID for pod lead",
        });
      }

      const employee = await Employee.findOne({
        _id: updateData.lead,
        pod: id,
        active: true,
      });

      if (!employee) {
        return res.status(400).json({
          success: false,
          message: "Pod lead must be an active employee of this pod",
        });
      }
    }

    const pod = await Pod.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate("lead");

    if (!pod) {
      return res.status(404).json({
        success: false,
        message: "Pod not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Pod updated successfully",
      data: pod,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};
