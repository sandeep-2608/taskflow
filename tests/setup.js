// Runs before each test
import { jest } from "@jest/globals";
import { prisma } from "../src/config/db.js";
import { emailQueue, deadLetterQueue } from "../src/queue/emailQueue.js";
import { redis } from "../src/config/redis.js";

// Increase default Jest timeout (5s is too low for remote Neon + cleanup)
jest.setTimeout(60000); // 60 seconds

beforeEach(async () => {
  // Order matters due to foreign keys
  await prisma.taskAssignment.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.orgMember.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  // Queue cleanup – assumes Redis is running.
  // If you don't have Redis for tests, comment this block out.
  try {
    await emailQueue.drain();
    await emailQueue.clean(0, 1000, "completed");
    await emailQueue.clean(0, 1000, "failed");
    await deadLetterQueue.drain();
    await deadLetterQueue.clean(0, 1000, "completed");
    await deadLetterQueue.clean(0, 1000, "failed");
  } catch (err) {
    // Helps if Redis isn't reachable
    console.warn("Queue cleanup failed (Redis not running?)", err.message);
  }
});

afterAll(async () => {
  await prisma.$disconnect();
  try {
    // Close Redis connections so Jest can exit cleanly
    await redis.quit();
  } catch (err) {
    console.warn("Redis quit failed", err.message);
  }
});
