
import express from "express";
import { generateRoster } from "../controllers/roster.controller.js";
import { getRosterByMonth, validateRosterByMonth } from "../controllers/rosterRead.controller.js";

const router = express.Router();

router.post("/generate", generateRoster);
router.get("/:month", getRosterByMonth);
router.get("/:month/validation", validateRosterByMonth);
export default router;
