import { prisma } from "../config/db.js";

// Middleware to enforce organization scope
export async function orgScopeMiddleware(req, res, next) {
  const orgId = req.headers["x-org-id"];
  if (!orgId) {
    return res.status(400).json({
      error: "Organization context required",
      code: "ORG_REQUIRED",
      details: {},
    });
  }

  try {
    const membership = await prisma.orgMember.findFirst({
      where: {
        userId: req.user.id,
        organizationId: orgId,
      },
    });

    if (!membership) {
      // Cross-tenant access blocked here
      return res
        .status(403)
        .json({ error: "Forbidden", code: "FORBIDDEN", details: {} });
    }

    req.organizationId = orgId;
    req.orgMembership = membership;
    next();
  } catch (err) {
    console.error("org scope error", err);
    next(err);
  }
}
