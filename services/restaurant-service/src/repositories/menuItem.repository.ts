
import { PrismaClient } from "../generated/prisma/client";
import redis, { connectRedis} from "../queue/redis";

export const prisma = new PrismaClient();

const MENU_CACHE_TTL_SECONDS = 60;

const getMenuCacheKey = (restaurantId: number) =>
  `menu:restaurant:${restaurantId}`;

// Invalidate cached menu data after a change.
const invalidateMenuCache = async (restaurantId: number) => {
  try {
    await connectRedis();
    await redis.del(getMenuCacheKey(restaurantId));
  } catch (error) {
    console.error("Redis cache invalidation failed:", error);
  }
};

export const createMenuItem = async (
  name: string,
  description: string | null,
  price: number,
  restaurantId: number
) => {
  const menuItem = await prisma.menuItems.create({
    data: {
      name,
      description,
      price,
      restaurantId,
    },
  });

  await invalidateMenuCache(restaurantId);
  return menuItem;
};

export const getMenuItemsByRestaurant = async (
  restaurantId: number
) => {
  const cacheKey = getMenuCacheKey(restaurantId);

  // Try Redis first. If it fails, continue to PostgreSQL.
  try {
    await connectRedis();

    const cachedMenu = await redis.get(cacheKey);

    if (cachedMenu !== null) {
      console.log("Menu cache HIT:", cacheKey);
      return JSON.parse(cachedMenu);
    }

    console.log("Menu cache MISS:", cacheKey);
  } catch (error) {
    console.error("Redis cache read failed:", error);
  }

  // Cache miss or Redis unavailable: query PostgreSQL.
  const menuItems = await prisma.menuItems.findMany({
    where: {
      restaurantId,
    },
  });

  // Store the result in Redis for 60 seconds.
  try {
    await connectRedis();

    await redis.set(cacheKey, JSON.stringify(menuItems), {
      EX: MENU_CACHE_TTL_SECONDS,
    });

    console.log("Menu cached:", cacheKey);
  } catch (error) {
    console.error("Redis cache write failed:", error);
  }

  return menuItems;
};

export const getMenuItemById = async (id: number) => {
  return prisma.menuItems.findUnique({
    where: {
      id,
    },
  });
};

export const updateMenuItem = async (
  id: number,
  name: string,
  description: string | null,
  price: number,
  available: boolean
) => {
  const menuItem = await prisma.menuItems.update({
    where: {
      id,
    },
    data: {
      name,
      description,
      price,
      available,
    },
  });

  await invalidateMenuCache(menuItem.restaurantId);
  return menuItem;
};

export const deleteMenuItem = async (id: number) => {
  // Fetch the item first so we know which restaurant cache to invalidate.
  const existingItem = await prisma.menuItems.findUnique({
    where: { id },
    select: { restaurantId: true },
  });

  if (!existingItem) {
    throw new Error(`Menu item ${id} not found`);
  }

  const deletedItem = await prisma.menuItems.delete({
    where: { id },
  });

  await invalidateMenuCache(existingItem.restaurantId);
  return deletedItem;
};
