import bcrypt from "bcrypt";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AppError, conflict } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, signToken } from "../../middleware/auth.js";

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
export const newAccountSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const authRouter = Router();

// Slows down password guessing.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => env.NODE_ENV === "test",
  message: { message: "Too many attempts, try again later" },
});

// Public sign-up creates a manager. Waiters and chefs are added by their manager.
authRouter.post("/register", limiter, async (req, res) => {
  const { name, email, password } = newAccountSchema.parse(req.body);
  if (await prisma.user.findUnique({ where: { email } })) throw conflict("Email already registered");

  const user = await prisma.user.create({
    data: { name, email, role: "MANAGER", passwordHash: await bcrypt.hash(password, 10) },
  });
  res.status(201).json({
    token: signToken(user.id),
    user: { id: user.id, name, email, role: user.role, restaurantId: null },
  });
});

authRouter.post("/login", limiter, async (req, res) => {
  const { email, password } = z.object({ email: emailSchema, password: z.string() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "Invalid email or password");
  }
  const { id, name, role, restaurantId } = user;
  res.json({ token: signToken(id), user: { id, name, email, role, restaurantId } });
});

authRouter.get("/me", authenticate, (req, res) => {
  res.json({ user: req.user });
});
