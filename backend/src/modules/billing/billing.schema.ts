import { z } from "zod";
import { emailSchema } from "../../lib/schemas.js";

export const billSchema = z.object({
  customerEmail: emailSchema,
  customerName: z.string().trim().max(100).optional(),
});

export type BillInput = z.infer<typeof billSchema>;
