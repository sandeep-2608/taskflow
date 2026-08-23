import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { orgScopeMiddleware } from "../middleware/orgScope.js";
import {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject,
  projectDashboard,
} from "../controllers/projects.controller.js";

// Router object
export const router = Router();

// All project routes require auth + org scoping
router.use(authMiddleware, orgScopeMiddleware);

router.get("/", listProjects);
router.post("/", createProject);
router.get("/:id", getProject);
router.put("/:id", updateProject);

// Only org_admin can delete projects
router.delete("/:id", requireRole("org_admin"), deleteProject);
router.get("/:id/dashboard", projectDashboard);
