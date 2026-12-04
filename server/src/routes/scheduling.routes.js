
import express from "express";
import {
  getStaffingRequirements,
} from "../controllers/scheduling.controller.js";

const router = express.Router();

router.get("/requirements", getStaffingRequirements);

export default router;
