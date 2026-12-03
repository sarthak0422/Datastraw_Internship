
import mongoose from "mongoose";
import { z } from "zod";
import { Brand, Pod } from "../models/index.js";

const createBrandSchema = z.object({
  name: z.string().trim().min(2, "Brand name is required"),
  homePod: z.string().nullable().optional(),
  notes: z.string().trim().optional(),
});

const updateBrandSchema = z.object({
  name: z.string().trim().min(2).optional(),
  homePod: z.string().nullable().optional(),
  notes: z.string().trim().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  "Provide at least one field to update"
);

const handleError = (error, next, res) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A brand with this name already exists",
    });
  }

  return next(error);
};

const validateHomePod = async (homePod) => {
  if (homePod === undefined || homePod === null) {
    return true;
  }

  if (!mongoose.isValidObjectId(homePod)) {
    return false;
  }

  return Boolean(await Pod.exists({ _id: homePod }));
};

// POST /api/brands
export const createBrand = async (req, res, next) => {
  try {
    const validation = createBrandSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const { homePod } = validation.data;

    if (!(await validateHomePod(homePod))) {
      return res.status(400).json({
        success: false,
        message: "Selected home pod does not exist or has an invalid ID",
      });
    }

    const brand = await Brand.create(validation.data);
    await brand.populate("homePod");

    return res.status(201).json({
      success: true,
      message: "Brand created successfully",
      data: brand,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};

// PUT /api/brands/:id
export const updateBrand = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid brand ID",
      });
    }

    const validation = updateBrandSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten(),
      });
    }

    const exists = await Brand.exists({ _id: id });

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    const { homePod } = validation.data;

    if (
      homePod !== undefined &&
      !(await validateHomePod(homePod))
    ) {
      return res.status(400).json({
        success: false,
        message: "Selected home pod does not exist or has an invalid ID",
      });
    }

    const brand = await Brand.findByIdAndUpdate(
      id,
      validation.data,
      { new: true, runValidators: true }
    ).populate("homePod");

    return res.status(200).json({
      success: true,
      message: "Brand updated successfully",
      data: brand,
    });
  } catch (error) {
    handleError(error, next, res);
  }
};
