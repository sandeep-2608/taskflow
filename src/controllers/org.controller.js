import bcrypt from "bcrypt";
import { prisma } from "../config/db.js";

// List all members of the current organization (admin-only endpoint)
export async function listMembers(req, res, next) {
  try {
    const members = await prisma.orgMember.findMany({
      where: { organizationId: req.organizationId },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    });

    const data = members.map((m) => ({
      id: m.id,
      role: m.role,
      user: {
        id: m.user.id,
        email: m.user.email,
        name: m.user.name,
      },
    }));

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// Admins can create new members in their organization. This is the primary
// way to create "member" role users so not everyone is org_admin.
export async function createMember(req, res, next) {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({
        error: "Missing fields",
        code: "VALIDATION_ERROR",
        details: {},
      });
    }

    // Either attach an existing user to this org as a member, or create a new user.
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      const hashed = await bcrypt.hash(password, 12);
      user = await prisma.user.create({
        data: {
          email,
          name,
          passwordHash: hashed,
        },
      });
    }

    // Check if membership already exists
    const existingMembership = await prisma.orgMember.findFirst({
      where: {
        userId: user.id,
        organizationId: req.organizationId,
      },
    });

    if (existingMembership) {
      return res.status(409).json({
        error: "User is already a member of this organization",
        code: "MEMBERSHIP_EXISTS",
        details: {},
      });
    }

    const membership = await prisma.orgMember.create({
      data: {
        userId: user.id,
        organizationId: req.organizationId,
        role: "member",
      },
    });

    res.status(201).json({
      id: membership.id,
      role: membership.role,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Admins can remove members from their organization
export async function removeMember(req, res, next) {
  try {
    const { memberId } = req.params;

    // Load membership in this org
    const membership = await prisma.orgMember.findFirst({
      where: {
        id: memberId,
        organizationId: req.organizationId,
      },
    });

    if (!membership) {
      return res.status(404).json({
        error: "Member not found in this organization",
        code: "MEMBER_NOT_FOUND",
        details: {},
      });
    }

    // Optional safety: prevent last admin from removing themselves
    // or prevent removing org_admins.

    await prisma.orgMember.delete({ where: { id: membership.id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
