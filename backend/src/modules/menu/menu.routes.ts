import { Router } from "express";
import { z } from "zod";
import { badRequest, notFound } from "../../lib/errors.js";
import { param } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";
import { requireRole } from "../../middleware/auth.js";
import { getMenu, menuChanged } from "./menu.service.js";

const itemSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullish(),
  price: z.number().positive().max(1_000_000).multipleOf(0.01),
  categoryId: z.number().int().positive().nullish(),
  available: z.boolean().optional(),
});

async function checkCategory(restaurantId: number, categoryId: number | null | undefined) {
  if (!categoryId) return;
  if (!(await prisma.category.findFirst({ where: { id: categoryId, restaurantId } }))) {
    throw badRequest("Category does not belong to this restaurant");
  }
}

// Mounted at /restaurants/:restaurantId/menu. Everyone reads; only managers write.
export const menuRouter = Router({ mergeParams: true });

menuRouter.get("/", async (req, res) => {
  res.json(await getMenu(param(req, "restaurantId")));
});

menuRouter.post("/categories", requireRole("MANAGER"), async (req, res) => {
  const restaurantId = param(req, "restaurantId");
  const { name } = z.object({ name: z.string().trim().min(1).max(50) }).parse(req.body);
  const category = await prisma.category.create({ data: { restaurantId, name } });
  await menuChanged(restaurantId);
  res.status(201).json(category);
});

menuRouter.delete("/categories/:categoryId", requireRole("MANAGER"), async (req, res) => {
  const restaurantId = param(req, "restaurantId");
  const { count } = await prisma.category.deleteMany({
    where: { id: param(req, "categoryId"), restaurantId },
  });
  if (!count) throw notFound("Category");
  await menuChanged(restaurantId);
  res.status(204).end();
});

menuRouter.post("/items", requireRole("MANAGER"), async (req, res) => {
  const restaurantId = param(req, "restaurantId");
  const data = itemSchema.parse(req.body);
  await checkCategory(restaurantId, data.categoryId);
  const item = await prisma.menuItem.create({
    data: {
      restaurantId,
      name: data.name,
      price: data.price,
      description: data.description ?? null,
      categoryId: data.categoryId ?? null,
      available: data.available ?? true,
    },
  });
  await menuChanged(restaurantId);
  res.status(201).json(item);
});

// PATCH: only the fields sent are changed.
menuRouter.patch("/items/:itemId", requireRole("MANAGER"), async (req, res) => {
  const restaurantId = param(req, "restaurantId");
  const id = param(req, "itemId");
  const data = itemSchema.partial().parse(req.body);
  await checkCategory(restaurantId, data.categoryId);
  const { count } = await prisma.menuItem.updateMany({
    where: { id, restaurantId, archived: false },
    data: JSON.parse(JSON.stringify(data)), // drops undefined fields
  });
  if (!count) throw notFound("Menu item");
  await menuChanged(restaurantId);
  res.json(await prisma.menuItem.findUnique({ where: { id } }));
});

menuRouter.delete("/items/:itemId", requireRole("MANAGER"), async (req, res) => {
  const restaurantId = param(req, "restaurantId");
  const { count } = await prisma.menuItem.updateMany({
    where: { id: param(req, "itemId"), restaurantId, archived: false },
    data: { archived: true },
  });
  if (!count) throw notFound("Menu item");
  await menuChanged(restaurantId);
  res.status(204).end();
});
