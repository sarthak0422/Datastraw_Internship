
import {
  Pod,
  Employee,
  Brand,
  Process,
  Assignment,
  Holiday,
  Leave,
} from "../models/index.js";

const createListController = (Model, populate = []) => {
  return async (req, res, next) => {
    try {
      let query = Model.find();

      for (const field of populate) {
        query = query.populate(field);
      }

      const data = await query.lean();

      res.status(200).json({
        success: true,
        count: data.length,
        data,
      });
    } catch (error) {
      next(error);
    }
  };
};

export const getPods = createListController(Pod, ["lead"]);

export const getEmployees = createListController(Employee, ["pod"]);

export const getBrands = createListController(Brand, ["homePod"]);

export const getProcesses = createListController(Process, ["brand"]);

export const getAssignments = createListController(
  Assignment,
  ["employee", "process"]
);

export const getHolidays = createListController(Holiday);

export const getLeaves = createListController(Leave, ["employee"]);
