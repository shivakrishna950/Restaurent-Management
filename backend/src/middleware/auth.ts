import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/client.js";
import { forbidden } from "../lib/errors.js";
import { param } from "../lib/http.js";
import { userFromToken, type AuthUser } from "../modules/auth/auth.service.js";
import { canAccessRestaurant } from "../modules/restaurants/restaurant.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  req.user = await userFromToken(scheme === "Bearer" ? token : undefined);
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!roles.includes(req.user!.role)) {
      throw forbidden(`Only ${roles.join(" or ").toLowerCase()} can do this`);
    }
    next();
  };

// Guards every /restaurants/:restaurantId/... route.
export async function restaurantAccess(req: Request, _res: Response, next: NextFunction) {
  await canAccessRestaurant(req.user!, param(req, "restaurantId"));
  next();
}
