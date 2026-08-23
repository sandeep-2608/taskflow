// Worker process for email jobs. Runs as a separate container from the API.
import { Worker } from "bullmq";
import { EMAIL_QUEUE_NAME, deadLetterQueue } from "./emailQueue.js";
import { connection } from "../config/bullmq.js";

// Mock email sending: just logs payload
const processor = async (job) => {
  const { assigneeEmail, taskTitle } = job.data;
  console.log(`Sending email to ${assigneeEmail} about task "${taskTitle}"`);
  return { delivered: true };
};

const worker = new Worker(EMAIL_QUEUE_NAME, processor, {
  connection,
  // Retry/backoff configured per job when enqueuing
});

console.log("Email worker started");

worker.on("ready", () => {
  console.log("Email worker connected to Redis");
});

worker.on("error", (err) => {
  console.error("Email worker error:", err);
});

worker.on("completed", (job) => {
  console.log("Email job completed", job.id);
});

worker.on("failed", async (job, err) => {
  console.error("Email job failed", job?.id, err);
  if (!job) return;

  const maxAttempts = job.opts.attempts || 1;
  if (job.attemptsMade >= maxAttempts) {
    // After final failure, move job to dead-letter queue
    await deadLetterQueue.add("email-dead-letter", {
      originalJobId: job.id,
      data: job.data,
      failedReason: err?.message || "unknown",
    });
  }
});
