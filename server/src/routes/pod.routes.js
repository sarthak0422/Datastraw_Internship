
import express from "express";

import {
  createPod,
  updatePod,
} from "../controllers/pod.controller.js";

const router = express.Router();

router.post("/", createPod);
router.put("/:id", updatePod);

export default router;
