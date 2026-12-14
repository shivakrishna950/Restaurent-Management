import type { Request, Response } from "express";
import { loginSchema, registerSchema } from "./auth.schema.js";
import * as auth from "./auth.service.js";

export async function register(req: Request, res: Response) {
  res.status(201).json(await auth.register(registerSchema.parse(req.body)));
}

export async function login(req: Request, res: Response) {
  res.json(await auth.login(loginSchema.parse(req.body)));
}

export function me(req: Request, res: Response) {
  res.json({ user: req.user });
}
