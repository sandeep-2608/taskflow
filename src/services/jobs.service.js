import { emailQueue } from "../queue/emailQueue.js";

// Map BullMQ state to assignment spec states
function mapState(state) {
  if (state === "waiting" || state === "delayed" || state === "paused")
    return "pending";
  if (state === "active") return "active";
  if (state === "completed") return "completed";
  if (state === "failed") return "failed";
  return state;
}

// Get status of an email job
export async function getEmailJobStatus(jobId) {
  const job = await emailQueue.getJob(jobId);
  if (!job) {
    return null;
  }

  const internalState = await job.getState();
  const status = mapState(internalState);

  return {
    id: job.id,
    name: job.name,
    status, // pending | active | completed | failed
    attemptsMade: job.attemptsMade,
    failedReason: job.failedReason,
    data: job.data,
  };
}
