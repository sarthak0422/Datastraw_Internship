
import {
  getMonthlyRoster,
  validateMonthlyRoster,
} from "../services/rosterRead.service.js";

export const getRosterByMonth = async (req, res) => {
  try {
    const data = await getMonthlyRoster(req.params.month);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};

export const validateRosterByMonth = async (req, res) => {
  try {
    const data = await validateMonthlyRoster(req.params.month);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
    });
  }
};
