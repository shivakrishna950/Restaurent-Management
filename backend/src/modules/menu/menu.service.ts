import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { cache } from "../../lib/redis.js";
import { emitToRestaurant } from "../../realtime/io.js";
import type { ItemChanges, ItemInput } from "./menu.schema.js";

const TTL_SECONDS = 60;
const key = (restaurantId: number) => `menu:restaurant:${restaurantId}`;

export async function getMenu(restaurantId: number) {
  try {
    const cached = await cache.get(key(restaurantId));
    if (cached) return JSON.parse(cached);
  } catch {
    // Redis unavailable: fall through to the database.
  }

  const [categories, items] = await Promise.all([
    prisma.category.findMany({ where: { restaurantId }, orderBy: { name: "asc" } }),
    prisma.menuItem.findMany({ where: { restaurantId, archived: false }, orderBy: { name: "asc" } }),
  ]);
  const menu = { categories, items };
  cache.set(key(restaurantId), JSON.stringify(menu), "EX", TTL_SECONDS).catch(() => {});
  return menu;
}

// Call after any menu change: drop the cache, then tell open screens to reload.
async function menuChanged(restaurantId: number) {
  await cache.del(key(restaurantId)).catch(() => {});
  emitToRestaurant(restaurantId, "menu:changed", {});
}

async function checkCategory(restaurantId: number, categoryId: number | null | undefined) {
  if (!categoryId) return;
  if (!(await prisma.category.findFirst({ where: { id: categoryId, restaurantId } }))) {
    throw badRequest("Category does not belong to this restaurant");
  }
}

export async function addCategory(restaurantId: number, name: string) {
  const category = await prisma.category.create({ data: { restaurantId, name } });
  await menuChanged(restaurantId);
  return category;
}

export async function removeCategory(restaurantId: number, id: number) {
  const { count } = await prisma.category.deleteMany({ where: { id, restaurantId } });
  if (!count) throw notFound("Category");
  await menuChanged(restaurantId);
}

export async function addItem(restaurantId: number, input: ItemInput) {
  await checkCategory(restaurantId, input.categoryId);
  const item = await prisma.menuItem.create({
    data: {
      restaurantId,
      name: input.name,
      price: input.price,
      description: input.description ?? null,
      categoryId: input.categoryId ?? null,
      available: input.available ?? true,
    },
  });
  await menuChanged(restaurantId);
  return item;
}

// Only the fields that were sent are changed.
export async function updateItem(restaurantId: number, id: number, changes: ItemChanges) {
  await checkCategory(restaurantId, changes.categoryId);
  const { count } = await prisma.menuItem.updateMany({
    where: { id, restaurantId, archived: false },
    data: JSON.parse(JSON.stringify(changes)), // drops undefined fields
  });
  if (!count) throw notFound("Menu item");
  await menuChanged(restaurantId);
  return prisma.menuItem.findUnique({ where: { id } });
}

export async function removeItem(restaurantId: number, id: number) {
  const { count } = await prisma.menuItem.updateMany({
    where: { id, restaurantId, archived: false },
    data: { archived: true },
  });
  if (!count) throw notFound("Menu item");
  await menuChanged(restaurantId);
}
