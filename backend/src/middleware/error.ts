import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../lib/errors.js";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof z.ZodError) {
    const first = error.issues[0];
    return res.status(400).json({
      message: first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input",
    });
  }
  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return res.status(409).json({ message: "That already exists" });
  }
  // Errors raised by Express itself (bad JSON, body too large).
  const status = (error as { status?: number }).status;
  if (status && status < 500) {
    return res.status(status).json({ message: "Invalid request" });
  }
  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
}
