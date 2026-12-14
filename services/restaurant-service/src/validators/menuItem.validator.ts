import { z } from "zod";

export const createMenuItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().optional(),
  price: z.number().positive("Price must be greater than 0"),
  restaurantId: z.number().int().positive("Invalid restaurant ID"),
});

export const updateMenuItemSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().nullable().optional(),
  price: z.number().positive("Price must be greater than 0"),
  available: z.boolean(),
});