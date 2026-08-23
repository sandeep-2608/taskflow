// Tests auth logic
import request from "supertest";
import app from "../src/app.js";
import { prisma } from "../src/config/db.js";

describe("Authentication logic", () => {
  test("registering with organizationName creates org_admin membership", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "admin@example.com",
        password: "secret123",
        name: "Admin",
        organizationName: "Acme Inc",
      })
      .expect(201);

    expect(res.body.user.email).toBe("admin@example.com");
    expect(res.body.organization.name).toBe("Acme Inc");
    expect(res.body.role).toBe("org_admin");

    const memberships = await prisma.orgMember.findMany();
    expect(memberships).toHaveLength(1);
    expect(memberships[0].role).toBe("org_admin");
  });

  test("registering with organizationId creates member membership", async () => {
    // First, create an org via the admin registration flow
    const orgRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "owner@example.com",
        password: "secret123",
        name: "Owner",
        organizationName: "Owner Org",
      })
      .expect(201);

    const orgId = orgRes.body.organization.id;

    // Now register a member joining that org
    const memberRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "member@example.com",
        password: "secret123",
        name: "Member",
        organizationId: orgId,
      })
      .expect(201);

    expect(memberRes.body.role).toBe("member");

    const memberUser = await prisma.user.findUnique({
      where: { email: "member@example.com" },
      include: { orgMemberships: true },
    });

    expect(memberUser.orgMemberships).toHaveLength(1);
    expect(memberUser.orgMemberships[0].organizationId).toBe(orgId);
    expect(memberUser.orgMemberships[0].role).toBe("member");
  });

  test("login returns access and refresh tokens", async () => {
    await request(app)
      .post("/api/v1/auth/register")
      .send({
        email: "loginuser@example.com",
        password: "secret123",
        name: "Login User",
        organizationName: "Login Org",
      })
      .expect(201);

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "loginuser@example.com",
        password: "secret123",
      })
      .expect(200);

    expect(loginRes.body.tokens.accessToken).toBeDefined();
    expect(loginRes.body.tokens.refreshToken).toBeDefined();
  });
});
