
import express from "express";

import {
  createEmployee,
  updateEmployee,
  deactivateEmployee,
} from "../controllers/employee.controller.js";

const router = express.Router();

router.post("/", createEmployee);
router.put("/:id", updateEmployee);
router.patch("/:id/deactivate", deactivateEmployee);

export default router;
