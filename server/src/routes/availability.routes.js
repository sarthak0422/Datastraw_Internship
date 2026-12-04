
import express from "express";
import {
  getEmployeeAvailability,
} from "../controllers/availability.controller.js";

const router = express.Router();

router.get("/", getEmployeeAvailability);

export default router;
