import { z } from "zod";

export const categorySchema = z.object({ name: z.string().trim().min(1).max(50) });

export const itemSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullish(),
  price: z.number().positive().max(1_000_000).multipleOf(0.01),
  categoryId: z.number().int().positive().nullish(),
  available: z.boolean().optional(),
});

export const itemChangesSchema = itemSchema.partial();

export type ItemInput = z.infer<typeof itemSchema>;
export type ItemChanges = z.infer<typeof itemChangesSchema>;
