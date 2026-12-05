
import express from "express";
import { getEligibility } from "../controllers/eligibility.controller.js";

const router = express.Router();

router.get("/", getEligibility);

export default router;
