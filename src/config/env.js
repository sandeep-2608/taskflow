import dotenv from "dotenv";

const envFile = process.env.NODE_ENV === "test" ? ".env.test" : ".env";
dotenv.config({ path: envFile });

const env = {
  port: parseInt(process.env.PORT || "4000", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  db: {
    url: process.env.DATABASE_URL,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessTtlMinutes: parseInt(process.env.JWT_ACCESS_TTL_MINUTES || "15", 10),
    refreshTtlDays: parseInt(process.env.JWT_REFRESH_TTL_DAYS || "7", 10),
  },
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    db: parseInt(process.env.REDIS_DB || "0", 10),
  },
  bullmq: {
    prefix: process.env.BULLMQ_PREFIX || "taskflow",
  },
};

if (!env.db.url) {
  // Fail fast if DATABASE_URL is not configured
  throw new Error("DATABASE_URL is required");
}

export default env;
