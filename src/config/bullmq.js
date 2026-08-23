import { Queue, QueueEvents } from "bullmq";
import { redis as connection } from "./redis.js";
import env from "./env.js";

export { connection };

// Helper to create a Queue with consistent prefix
export function createQueue(name) {
  return new Queue(name, {
    connection,
    prefix: env.bullmq.prefix,
  });
}

export function createQueueEvents(name) {
  return new QueueEvents(name, {
    connection,
    prefix: env.bullmq.prefix,
  });
}
