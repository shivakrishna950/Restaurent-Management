import type { Request } from "express";
import { z } from "zod";

const id = z.coerce.number().int().positive();

// Reads a numeric URL parameter such as /orders/:orderId
export const param = (req: Request, name: string) => id.parse(req.params[name]);
