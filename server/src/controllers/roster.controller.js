
import { generateMonthlyRoster } from "../services/rosterGenerator.service.js";

export const generateRoster = async (req, res) => {
  try {
    const { month } = req.body;

    if (!month || typeof month !== "string") {
      return res.status(400).json({
        success: false,
        message: "month is required in YYYY-MM format.",
      });
    }

    const data = await generateMonthlyRoster(month);

    return res.status(201).json({
      success: true,
      message: "Monthly roster generated successfully.",
      data,
    });
  } catch (error) {
    const statusCode = error.statusCode || 400;

    console.error("Roster generation error:", error);

    return res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to generate roster.",
    });
  }
};
