import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../generated/prisma/client.js";
import { AppError, forbidden, notFound } from "../lib/errors.js";
import { param } from "../lib/http.js";
import { prisma } from "../lib/prisma.js";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  restaurantId: number | null;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const signToken = (userId: number) =>
  jwt.sign({ userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN_SECONDS });

// The role is read from the database on every request, not from the token,
// so deactivating a staff member takes effect immediately.
export async function userFromToken(token: string | undefined): Promise<AuthUser> {
  let userId: number;
  try {
    ({ userId } = jwt.verify(token ?? "", env.JWT_SECRET) as { userId: number });
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) throw new AppError(401, "This account is not active");
  const { id, name, email, role, restaurantId } = user;
  return { id, name, email, role, restaurantId };
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  req.user = await userFromToken(scheme === "Bearer" ? token : undefined);
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!roles.includes(req.user!.role)) throw forbidden(`Only ${roles.join(" or ").toLowerCase()} can do this`);
    next();
  };

export async function canAccessRestaurant(user: AuthUser, restaurantId: number) {
  const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
  if (!restaurant) throw notFound("Restaurant");
  const allowed =
    user.role === "MANAGER" ? restaurant.ownerId === user.id : user.restaurantId === restaurantId;
  if (!allowed) throw forbidden();
  return restaurant;
}

// Guards every /restaurants/:restaurantId/... route.
export async function restaurantAccess(req: Request, _res: Response, next: NextFunction) {
  await canAccessRestaurant(req.user!, param(req, "restaurantId"));
  next();
}
