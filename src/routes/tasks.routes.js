import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { orgScopeMiddleware } from "../middleware/orgScope.js";
import {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask,
  assignUser,
  unassignUser,
} from "../controllers/tasks.controller.js";

// Router object
export const router = Router();

// All task routes require auth + org scoping
router.use(authMiddleware, orgScopeMiddleware);

// All task endpoints
router.get("/", listTasks);
router.post("/", createTask);
router.get("/:id", getTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

// Assignment endpoints require org_admin
router.post("/:id/assign", requireRole("org_admin"), assignUser);
router.post("/:id/unassign", requireRole("org_admin"), unassignUser);
