import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../../config/env.js";
import { authenticate } from "../../middleware/auth.js";
import * as controller from "./auth.controller.js";

// Slows down password guessing.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => env.NODE_ENV === "test",
  message: { message: "Too many attempts, try again later" },
});

export const authRouter = Router();

authRouter.post("/register", limiter, controller.register);
authRouter.post("/login", limiter, controller.login);
authRouter.get("/me", authenticate, controller.me);
