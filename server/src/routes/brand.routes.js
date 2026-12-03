
import express from "express";

import {
  createBrand,
  updateBrand,
} from "../controllers/brand.controller.js";

const router = express.Router();

router.post("/", createBrand);
router.put("/:id", updateBrand);

export default router;
