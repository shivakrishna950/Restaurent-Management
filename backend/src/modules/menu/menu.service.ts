import { prisma } from "../../lib/prisma.js";
import { cache } from "../../lib/redis.js";
import { emitToRestaurant } from "../../realtime/io.js";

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
export async function menuChanged(restaurantId: number) {
  await cache.del(key(restaurantId)).catch(() => {});
  emitToRestaurant(restaurantId, "menu:changed", {});
}
