
import { getProcessEligibility } from "../services/eligibility.service.js";

export const getEligibility = async (_req, res, next) => {
  try {
    const data = await getProcessEligibility();

    return res.status(200).json({
      success: true,
      message: "Process eligibility retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};
