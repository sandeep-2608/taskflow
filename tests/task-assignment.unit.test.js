// tests/task-assignment.unit.test.js
import request from "supertest";
import app from "../src/app.js";

async function createOrgAdmin(email, organizationName) {
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({
      email,
      password: "secret123",
      name: email.split("@")[0],
      organizationName,
    })
    .expect(201);

  return {
    userId: res.body.user.id,
    orgId: res.body.organization.id,
    accessToken: res.body.tokens.accessToken,
  };
}

describe("Task assignment validation (unit-ish)", () => {
  test("cannot assign user from another organization", async () => {
    // Org A admin + project
    const orgA = await createOrgAdmin("orga-admin@example.com", "Org A");
    const projectResA = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${orgA.accessToken}`)
      .set("x-org-id", orgA.orgId)
      .send({ name: "Project A" })
      .expect(201);

    const projectIdA = projectResA.body.id;

    const taskRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${orgA.accessToken}`)
      .set("x-org-id", orgA.orgId)
      .send({
        title: "Task in Org A",
        projectId: projectIdA,
      })
      .expect(201);

    const taskId = taskRes.body.id;

    // Org B admin (not a member of Org A)
    const orgB = await createOrgAdmin("orgb-admin@example.com", "Org B");

    // Try to assign Org B admin to Org A task → should fail
    const assignRes = await request(app)
      .post(`/api/v1/tasks/${taskId}/assign`)
      .set("Authorization", `Bearer ${orgA.accessToken}`)
      .set("x-org-id", orgA.orgId)
      .send({ userId: orgB.userId })
      .expect(400);

    expect(assignRes.body.code).toBe("ASSIGNEE_INVALID");
  });
});
