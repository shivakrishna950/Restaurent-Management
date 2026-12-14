import { z } from "zod";

// Input rules shared by more than one module.
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const newAccountSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});
