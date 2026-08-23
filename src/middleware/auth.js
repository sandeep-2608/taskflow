import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { prisma } from "../config/db.js";

// Verifies JWT access tokens and loads the user + memberships
export async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ error: "Unauthorized", code: "UNAUTHORIZED", details: {} });
  }

  const token = authHeader.slice("Bearer ".length);

  try {
    const payload = jwt.verify(token, env.jwt.accessSecret);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        orgMemberships: true,
      },
    });

    if (!user) {
      return res
        .status(401)
        .json({ error: "Unauthorized", code: "UNAUTHORIZED", details: {} });
    }

    req.user = user;
    req.tokenPayload = payload;
    next();
  } catch (err) {
    console.error("auth error", err);
    return res
      .status(401)
      .json({ error: "Unauthorized", code: "UNAUTHORIZED", details: {} });
  }
}

// Simple RBAC helper for org_admin-only actions
export function requireRole(requiredRole) {
  return (req, res, next) => {
    const membership = req.orgMembership;
    if (!membership || membership.role !== requiredRole) {
      return res
        .status(403)
        .json({ error: "Forbidden", code: "FORBIDDEN", details: {} });
    }
    next();
  };
}
