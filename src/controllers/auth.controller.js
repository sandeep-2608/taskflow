import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../config/db.js";
import env from "../config/env.js";

// Helper function to issue access and refresh tokens
function generateTokens(userId) {
  const accessToken = jwt.sign({ sub: userId }, env.jwt.accessSecret, {
    expiresIn: `${env.jwt.accessTtlMinutes}m`,
  });
  const refreshToken = jwt.sign({ sub: userId }, env.jwt.refreshSecret, {
    expiresIn: `${env.jwt.refreshTtlDays}d`,
  });
  return { accessToken, refreshToken };
}

// Registration now supports two flows:
// 1) Creating a brand new organization (org_admin) when organizationName is provided.
// 2) Joining an existing organization as a basic member when organizationId is provided.
// Exactly one of organizationName or organizationId must be present.

// @desc: Register a new user
export async function register(req, res, next) {
  try {
    const { email, password, name, organizationName, organizationId } =
      req.body;

    if (!email || !password || !name) {
      return res.status(400).json({
        error: "Missing fields",
        code: "VALIDATION_ERROR",
        details: {},
      });
    }

    // Ensure the caller is explicit about whether they are creating an org or
    // joining an existing one. This prevents every user from becoming org_admin
    // and models the distinction between admins and members more accurately.
    if (!!organizationName === !!organizationId) {
      return res.status(400).json({
        error:
          "Provide exactly one of organizationName (to create) or organizationId (to join)",
        code: "VALIDATION_ERROR",
        details: {},
      });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({
        error: "Email already in use",
        code: "EMAIL_TAKEN",
        details: {},
      });
    }

    const hashed = await bcrypt.hash(password, 12); // cost factor >= 12 as required

    if (organizationName) {
      // FLOW 1: create a new organization and make this user its org_admin
      const result = await prisma.$transaction(async (tx) => {
        const org = await tx.organization.create({
          data: {
            name: organizationName,
          },
        });

        const user = await tx.user.create({
          data: {
            email,
            name,
            passwordHash: hashed,
          },
        });

        await tx.orgMember.create({
          data: {
            userId: user.id,
            organizationId: org.id,
            role: "org_admin",
          },
        });

        return { user, org, role: "org_admin" };
      });

      const tokens = await prisma.$transaction(async (tx) => {
        const { accessToken, refreshToken } = generateTokens(result.user.id);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + env.jwt.refreshTtlDays);

        await tx.refreshToken.create({
          data: {
            token: refreshToken,
            userId: result.user.id,
            expiresAt,
          },
        });

        return { accessToken, refreshToken };
      });

      res.status(201).json({
        user: {
          id: result.user.id,
          email: result.user.email,
          name: result.user.name,
        },
        organization: { id: result.org.id, name: result.org.name },
        role: result.role,
        tokens,
      });
      return;
    }

    // FLOW 2: join an existing organization as a basic member
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
    });
    if (!org) {
      return res.status(404).json({
        error: "Organization not found",
        code: "ORG_NOT_FOUND",
        details: {},
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          name,
          passwordHash: hashed,
        },
      });

      await tx.orgMember.create({
        data: {
          userId: user.id,
          organizationId: org.id,
          role: "member",
        },
      });

      return { user, org, role: "member" };
    });

    const tokens = await prisma.$transaction(async (tx) => {
      const { accessToken, refreshToken } = generateTokens(result.user.id);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + env.jwt.refreshTtlDays);

      await tx.refreshToken.create({
        data: {
          token: refreshToken,
          userId: result.user.id,
          expiresAt,
        },
      });

      return { accessToken, refreshToken };
    });

    res.status(201).json({
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
      organization: { id: result.org.id, name: result.org.name },
      role: result.role,
      tokens,
    });
  } catch (err) {
    next(err);
  }
}

// @desc: Login a user
export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Missing fields",
        code: "VALIDATION_ERROR",
        details: {},
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({
        error: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
        details: {},
      });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({
        error: "Invalid credentials",
        code: "INVALID_CREDENTIALS",
        details: {},
      });
    }

    const { accessToken, refreshToken } = generateTokens(user.id);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.jwt.refreshTtlDays);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt,
      },
    });

    res.json({
      user: { id: user.id, email: user.email, name: user.name },
      tokens: { accessToken, refreshToken },
    });
  } catch (err) {
    next(err);
  }
}

// @desc: Refresh a token
export async function refreshToken(req, res, next) {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      return res.status(400).json({
        error: "Missing refresh token",
        code: "VALIDATION_ERROR",
        details: {},
      });
    }

    const stored = await prisma.refreshToken.findUnique({ where: { token } });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      return res.status(401).json({
        error: "Invalid refresh token",
        code: "INVALID_REFRESH",
        details: {},
      });
    }

    const decoded = jwt.verify(token, env.jwt.refreshSecret);

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(
      decoded.sub,
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.jwt.refreshTtlDays);

    // Rotation: revoke old token and create new one
    await prisma.$transaction([
      prisma.refreshToken.update({ where: { token }, data: { revoked: true } }),
      prisma.refreshToken.create({
        data: { token: newRefreshToken, userId: decoded.sub, expiresAt },
      }),
    ]);

    res.json({ tokens: { accessToken, refreshToken: newRefreshToken } });
  } catch (err) {
    next(err);
  }
}

// @desc: Logout a user from all devices
export async function logout(req, res, next) {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      return res.status(400).json({
        error: "Missing refresh token",
        code: "VALIDATION_ERROR",
        details: {},
      });
    }

    // Marks the specific refresh token as revoked
    await prisma.refreshToken.updateMany({
      where: { token },
      data: { revoked: true },
    });

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
