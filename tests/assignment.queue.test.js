// Test file for task assignment

import request from "supertest";
import app from "../src/app.js";
import { emailQueue } from "../src/queue/emailQueue.js";

async function createOrgAndProject() {
  const regRes = await request(app)
    .post("/api/v1/auth/register")
    .send({
      email: "queueadmin@example.com",
      password: "secret123",
      name: "Queue Admin",
      organizationName: "Queue Org",
    })
    .expect(201);

  const accessToken = regRes.body.tokens.accessToken;
  const orgId = regRes.body.organization.id;

  const projRes = await request(app)
    .post("/api/v1/projects")
    .set("Authorization", `Bearer ${accessToken}`)
    .set("x-org-id", orgId)
    .send({ name: "Queue Project" })
    .expect(201);

  return { accessToken, orgId, projectId: projRes.body.id };
}

describe("Task assignment creates a queue job (Bonus)", () => {
  test("assigning a user enqueues email notification job", async () => {
    const { accessToken, orgId, projectId } = await createOrgAndProject();

    // Create an additional member in the same org via org_admin endpoint
    const memberRes = await request(app)
      .post("/api/v1/org/members")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .send({
        email: "queue-member@example.com",
        password: "secret123",
        name: "Queue Member",
      })
      .expect(201);

    const assigneeId = memberRes.body.user.id;

    const taskRes = await request(app)
      .post("/api/v1/tasks")
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .send({
        title: "Queued Task",
        projectId,
      })
      .expect(201);

    const taskId = taskRes.body.id;

    const assignRes = await request(app)
      .post(`/api/v1/tasks/${taskId}/assign`)
      .set("Authorization", `Bearer ${accessToken}`)
      .set("x-org-id", orgId)
      .send({ userId: assigneeId })
      .expect(201);

    expect(assignRes.body.assignment).toBeDefined();
    expect(assignRes.body.jobId).toBeDefined();

    // Optional: verify job exists in queue (requires Redis running)
    const job = await emailQueue.getJob(assignRes.body.jobId);
    expect(job).not.toBeNull();
    expect(job.data.taskId).toBe(taskId);
  });
});
