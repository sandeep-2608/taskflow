import rateLimit from "express-rate-limit";

// Auth endpoints limited to 10 req/min/IP
export const authRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
