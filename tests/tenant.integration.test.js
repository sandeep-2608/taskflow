// Tests file to validate multi-tenant isolation

import request from "supertest";
import app from "../src/app.js";

async function createOrg(email, orgName) {
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({
      email,
      password: "secret123",
      name: email.split("@")[0],
      organizationName: orgName,
    })
    .expect(201);

  return {
    accessToken: res.body.tokens.accessToken,
    orgId: res.body.organization.id,
  };
}

describe("Integration: multi-tenant isolation and validation errors", () => {
  test("cross-tenant access attempt returns 403", async () => {
    const orgA = await createOrg("orga@example.com", "Org A");
    const orgB = await createOrg("orgb@example.com", "Org B");

    const projResA = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${orgA.accessToken}`)
      .set("x-org-id", orgA.orgId)
      .send({ name: "Org A Project" })
      .expect(201);

    const projectIdA = projResA.body.id;

    // User from Org B tries to use Org A project via Org B context (x-org-id=OrgB)
    await request(app)
      .get(`/api/v1/projects/${projectIdA}`)
      .set("Authorization", `Bearer ${orgB.accessToken}`)
      .set("x-org-id", orgB.orgId)
      .expect(404); // project not visible in this org

    // Cross-tenant access blocked earlier if x-org-id doesn't match membership
    await request(app)
      .get("/api/v1/projects")
      .set("Authorization", `Bearer ${orgB.accessToken}`)
      .set("x-org-id", "some-other-org-id")
      .expect(403);
  });

  test("validation error: creating task without required fields", async () => {
    const org = await createOrg("val@example.com", "Val Org");

    const projRes = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${org.accessToken}`)
      .set("x-org-id", org.orgId)
      .send({ name: "Val Project" })
      .expect(201);

    // Missing title should yield validation error
    const badTaskRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${org.accessToken}`)
      .set("x-org-id", org.orgId)
      .send({ projectId: projRes.body.id })
      .expect(400);

    expect(badTaskRes.body.code).toBe("VALIDATION_ERROR");
  });
});
