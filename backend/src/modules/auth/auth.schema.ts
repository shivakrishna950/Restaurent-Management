import { z } from "zod";
import { emailSchema, newAccountSchema } from "../../lib/schemas.js";

export const registerSchema = newAccountSchema;
export const loginSchema = z.object({ email: emailSchema, password: z.string() });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
