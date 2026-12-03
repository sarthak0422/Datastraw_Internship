
import express from "express";

import {
  getPods,
  getEmployees,
  getBrands,
  getProcesses,
  getAssignments,
  getHolidays,
  getLeaves,
} from "../controllers/data.controller.js";

const router = express.Router();

router.get("/pods", getPods);
router.get("/employees", getEmployees);
router.get("/brands", getBrands);
router.get("/processes", getProcesses);
router.get("/assignments", getAssignments);
router.get("/holidays", getHolidays);
router.get("/leaves", getLeaves);

export default router;
