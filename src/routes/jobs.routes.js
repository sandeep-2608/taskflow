import { Router } from "express";
import { getJobStatus } from "../controllers/jobs.controller.js";

// Router object
export const router = Router();

// Job endpoints
router.get("/:id", getJobStatus);
