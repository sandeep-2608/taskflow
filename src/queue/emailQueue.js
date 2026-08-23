import { createQueue, createQueueEvents } from "../config/bullmq.js";

export const EMAIL_QUEUE_NAME = "email-notifications";
export const DEAD_LETTER_QUEUE_NAME = "email-dead-letter";

// Primary email queue for "task assigned" notifications
export const emailQueue = createQueue(EMAIL_QUEUE_NAME);
export const emailQueueEvents = createQueueEvents(EMAIL_QUEUE_NAME);

// Dead-letter queue for jobs that exhaust all retry attempts
export const deadLetterQueue = createQueue(DEAD_LETTER_QUEUE_NAME);
