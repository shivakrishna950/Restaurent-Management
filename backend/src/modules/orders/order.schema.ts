import { z } from "zod";

const quantity = z.number().int().min(1).max(100);
const note = z.string().trim().max(200);

const items = z
  .array(z.object({ menuItemId: z.number().int().positive(), quantity, note: note.optional() }))
  .min(1, "Add at least one item")
  .max(50);

export const newOrderSchema = z.object({ tableNumber: z.number().int().min(1).max(1000), items });
export const addItemsSchema = z.object({ items });
export const editItemSchema = z.object({ quantity: quantity.optional(), note: note.optional() });
export const itemStatusSchema = z.object({ status: z.enum(["PREPARING", "READY", "SERVED", "CANCELLED"]) });
export const orderFilterSchema = z.enum(["OPEN", "BILLED", "CANCELLED"]).default("OPEN");

export type NewItem = z.infer<typeof items>[number];
