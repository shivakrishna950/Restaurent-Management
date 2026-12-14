import { Router } from "express";
import { z } from "zod";
import { param } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";
import { authenticate, requireRole, restaurantAccess } from "../../middleware/auth.js";

const restaurantSchema = z.object({
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().min(1).max(300),
  taxRatePercent: z.number().min(0).max(100).multipleOf(0.01).optional(),
});

export const restaurantRouter = Router();
restaurantRouter.use(authenticate);

// Managers see the restaurants they own; staff see the one they work at.
restaurantRouter.get("/", async (req, res) => {
  const user = req.user!;
  const restaurants = await prisma.restaurant.findMany({
    where: user.role === "MANAGER" ? { ownerId: user.id } : { id: user.restaurantId ?? -1 },
    orderBy: { id: "asc" },
  });
  res.json(restaurants);
});

restaurantRouter.post("/", requireRole("MANAGER"), async (req, res) => {
  const data = restaurantSchema.parse(req.body);
  const restaurant = await prisma.restaurant.create({
    data: {
      name: data.name,
      address: data.address,
      ...(data.taxRatePercent !== undefined && { taxRatePercent: data.taxRatePercent }),
      ownerId: req.user!.id,
    },
  });
  res.status(201).json(restaurant);
});

restaurantRouter.put("/:restaurantId", requireRole("MANAGER"), restaurantAccess, async (req, res) => {
  const data = restaurantSchema.parse(req.body);
  const restaurant = await prisma.restaurant.update({
    where: { id: param(req, "restaurantId") },
    data: {
      name: data.name,
      address: data.address,
      ...(data.taxRatePercent !== undefined && { taxRatePercent: data.taxRatePercent }),
    },
  });
  res.json(restaurant);
});
