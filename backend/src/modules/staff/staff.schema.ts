import { z } from "zod";
import { newAccountSchema } from "../../lib/schemas.js";

export const newStaffSchema = newAccountSchema.extend({ role: z.enum(["WAITER", "CHEF"]) });
export const staffStatusSchema = z.object({ active: z.boolean() });

export type NewStaffInput = z.infer<typeof newStaffSchema>;
