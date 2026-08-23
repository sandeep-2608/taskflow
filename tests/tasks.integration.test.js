// Test file for task integration

import request from "supertest";
import app from "../src/app.js";

async function createOrgAndLogin() {
  const regRes = await request(app)
    .post("/api/v1/auth/register")
    .send({
      email: "int@example.com",
      password: "secret123",
      name: "Integrator",
      organizationName: "Int Org",
    })
    .expect(201);

  const loginRes = await request(app)
    .post("/api/v1/auth/login")
    .send({
      email: "int@example.com",
      password: "secret123",
    })
    .expect(200);

  return {
    accessToken: loginRes.body.tokens.accessToken,
    orgId: regRes.body.organization.id,
  };
}

describe("Integration: login + task CRUD", () => {
  test("full flow: login, create project, create/update/delete task", async () => {
    const { accessToken, orgId } = await createOrgAndLogin();

    const projRes = await request(app)
      .post("/api/v1/projects")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .send({ name: "Integration Project" })
      .expect(201);

    const projectId = projRes.body.id;

    const createTaskRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .send({
        title: "Integration Task",
        projectId,
      })
      .expect(201);

    const taskId = createTaskRes.body.id;

    const getTaskRes = await request(app)
      .get(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .expect(200);

    expect(getTaskRes.body.title).toBe("Integration Task");

    const updateRes = await request(app)
      .put(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .send({ status: "done" })
      .expect(200);

    expect(updateRes.body.status).toBe("done");

    await request(app)
      .delete(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .expect(204);

    await request(app)
      .get(`/api/v1/tasks/${taskId}`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .expect(404);
  });
});
