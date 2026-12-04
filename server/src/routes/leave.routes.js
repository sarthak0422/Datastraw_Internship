import express from "express";
import {
  createLeave,
  updateLeave,
  updateLeaveStatus,
  deleteLeave,
} from "../controllers/leave.controller.js";

const router = express.Router();

router.post("/", createLeave);
router.put("/:id", updateLeave);
router.patch("/:id/status", updateLeaveStatus);
router.delete("/:id", deleteLeave);

export default router;