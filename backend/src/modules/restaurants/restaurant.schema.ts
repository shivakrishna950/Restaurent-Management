import { z } from "zod";

export const restaurantSchema = z.object({
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().min(1).max(300),
  taxRatePercent: z.number().min(0).max(100).multipleOf(0.01).optional(),
});

export type RestaurantInput = z.infer<typeof restaurantSchema>;
