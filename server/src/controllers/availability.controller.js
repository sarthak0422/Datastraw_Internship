
import { getMonthlyEmployeeAvailability } from "../services/availability.service.js";

export const getEmployeeAvailability = async (req, res, next) => {
  try {
    const { month } = req.query;

    if (!month) {
      return res.status(400).json({
        success: false,
        message: "Month is required. Use YYYY-MM format.",
      });
    }

    const data = await getMonthlyEmployeeAvailability(month);

    return res.status(200).json({
      success: true,
      message: "Monthly employee availability calculated successfully",
      data,
    });
  } catch (error) {
    if (error.message?.startsWith("Invalid month:")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  }
};
