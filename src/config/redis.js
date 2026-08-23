import env from "./env.js";
import IORedis from "ioredis";

// Shared Redis connection for BullMQ and other features
export const redis = new IORedis({
  host: env.redis.host,
  port: env.redis.port,
  db: env.redis.db,
  maxRetriesPerRequest: null,
});

redis.on("error", (err) => {
  // Log Redis errors but avoid crashing the process
  console.error("Redis error", err);
});
