import { Router } from "express";
import { authMiddleware, requireRole } from "../middleware/auth.js";
import { orgScopeMiddleware } from "../middleware/orgScope.js";
import {
  listMembers,
  createMember,
  removeMember,
} from "../controllers/org.controller.js";

// Router object
export const router = Router();

// All organization member management endpoints require auth + org scope
router.use(authMiddleware, orgScopeMiddleware);

// Only org_admin can manage members
router.get("/members", requireRole("org_admin"), listMembers);
router.post("/members", requireRole("org_admin"), createMember);
router.delete("/members/:memberId", requireRole("org_admin"), removeMember);
