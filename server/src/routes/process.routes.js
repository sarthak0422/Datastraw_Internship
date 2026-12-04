
import express from "express";

import {
  createProcess,
  updateProcess,
  deleteProcess,
} from "../controllers/process.controller.js";

const router = express.Router();

router.post("/", createProcess);
router.put("/:id", updateProcess);
router.delete("/:id", deleteProcess);

export default router;
