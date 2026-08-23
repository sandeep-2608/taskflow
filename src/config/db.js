import { PrismaClient } from "@prisma/client";
import env from "./env.js";

// Single Prisma client instance reused across app and worker
export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: env.db.url,
    },
  },
});
