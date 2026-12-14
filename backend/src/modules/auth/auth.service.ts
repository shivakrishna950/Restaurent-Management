import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import type { Role, User } from "../../generated/prisma/client.js";
import { AppError, conflict } from "../../lib/errors.js";
import { hashPassword, passwordMatches } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  restaurantId: number | null;
};

// Strips the password hash and other internal fields.
const toAuthUser = ({ id, name, email, role, restaurantId }: User): AuthUser => ({
  id,
  name,
  email,
  role,
  restaurantId,
});

const session = (user: User) => ({
  token: jwt.sign({ userId: user.id }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN_SECONDS }),
  user: toAuthUser(user),
});

// Public sign-up creates a manager. Waiters and chefs are added by their manager.
export async function register({ name, email, password }: RegisterInput) {
  if (await prisma.user.findUnique({ where: { email } })) throw conflict("Email already registered");
  const user = await prisma.user.create({
    data: { name, email, role: "MANAGER", passwordHash: await hashPassword(password) },
  });
  return session(user);
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.active || !(await passwordMatches(password, user.passwordHash))) {
    throw new AppError(401, "Invalid email or password");
  }
  return session(user);
}

// The role is read from the database on every request, not from the token,
// so deactivating a staff member takes effect immediately.
export async function userFromToken(token: string | undefined) {
  let userId: number;
  try {
    ({ userId } = jwt.verify(token ?? "", env.JWT_SECRET) as { userId: number });
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.active) throw new AppError(401, "This account is not active");
  return toAuthUser(user);
}
