import { Router } from "express";
import {
  register,
  login,
  refreshToken,
  logout,
} from "../controllers/auth.controller.js";
import { authRateLimiter } from "../middleware/rateLimit.js";

// Router object
export const router = Router();

// Auth endpoints limited to 10 req/min/IP
router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/refresh", authRateLimiter, refreshToken);
router.post("/logout", authRateLimiter, logout);
