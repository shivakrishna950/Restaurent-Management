import { conflict, notFound } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { disconnectUser } from "../../realtime/io.js";
import type { NewStaffInput } from "./staff.schema.js";

const publicFields = { id: true, name: true, email: true, role: true, active: true } as const;

export const list = (restaurantId: number) =>
  prisma.user.findMany({ where: { restaurantId }, select: publicFields, orderBy: { name: "asc" } });

export async function add(restaurantId: number, { name, email, password, role }: NewStaffInput) {
  if (await prisma.user.findUnique({ where: { email } })) throw conflict("Email already registered");
  return prisma.user.create({
    data: { name, email, role, restaurantId, passwordHash: await hashPassword(password) },
    select: publicFields,
  });
}

export async function setActive(restaurantId: number, id: number, active: boolean) {
  const { count } = await prisma.user.updateMany({ where: { id, restaurantId }, data: { active } });
  if (!count) throw notFound("Staff member");
  if (!active) disconnectUser(id);
  return prisma.user.findUnique({ where: { id }, select: publicFields });
}
