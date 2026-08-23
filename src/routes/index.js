import { Router } from "express";
import { router as authRouter } from "./auth.routes.js";
import { router as tasksRouter } from "./tasks.routes.js";
import { router as projectsRouter } from "./projects.routes.js";
import { router as organisationRouter } from "./org.routes.js";
import { router as jobsRouter } from "./jobs.routes.js";

export const router = Router();

// All Routes
router.use("/auth", authRouter);
router.use("/tasks", tasksRouter);
router.use("/projects", projectsRouter);
router.use("/org", organisationRouter);
router.use("/jobs", jobsRouter);
