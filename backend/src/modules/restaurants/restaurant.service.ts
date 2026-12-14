import { forbidden, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import type { AuthUser } from "../auth/auth.service.js";
import type { RestaurantInput } from "./restaurant.schema.js";

const toData = ({ name, address, taxRatePercent }: RestaurantInput) => ({
  name,
  address,
  ...(taxRatePercent !== undefined && { taxRatePercent }),
});

// Managers see the restaurants they own; staff see the one they work at.
export const listFor = (user: AuthUser) =>
  prisma.restaurant.findMany({
    where: user.role === "MANAGER" ? { ownerId: user.id } : { id: user.restaurantId ?? -1 },
    orderBy: { id: "asc" },
  });

export const create = (ownerId: number, input: RestaurantInput) =>
  prisma.restaurant.create({ data: { ...toData(input), ownerId } });

export const update = (id: number, input: RestaurantInput) =>
  prisma.restaurant.update({ where: { id }, data: toData(input) });

export async function canAccessRestaurant(user: AuthUser, restaurantId: number) {
  const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
  if (!restaurant) throw notFound("Restaurant");
  const allowed =
    user.role === "MANAGER" ? restaurant.ownerId === user.id : user.restaurantId === restaurantId;
  if (!allowed) throw forbidden();
  return restaurant;
}
