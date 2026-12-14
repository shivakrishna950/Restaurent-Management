import { Router } from "express";
import { z } from "zod";
import { param } from "../../lib/http.js";
import { requireRole } from "../../middleware/auth.js";
import * as orders from "./order.service.js";

const itemsSchema = z
  .array(
    z.object({
      menuItemId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(100),
      note: z.string().trim().max(200).optional(),
    }),
  )
  .min(1, "Add at least one item")
  .max(50);

const ids = (req: Parameters<typeof param>[0]) =>
  [param(req, "restaurantId"), param(req, "orderId")] as const;

// Mounted at /restaurants/:restaurantId/orders
export const orderRouter = Router({ mergeParams: true });

orderRouter.get("/", async (req, res) => {
  const status = z.enum(["OPEN", "BILLED", "CANCELLED"]).default("OPEN").parse(req.query.status);
  res.json(await orders.listOrders(param(req, "restaurantId"), status));
});

orderRouter.get("/:orderId", async (req, res) => {
  res.json(await orders.getOrder(...ids(req)));
});

orderRouter.post("/", requireRole("WAITER"), async (req, res) => {
  const body = z.object({ tableNumber: z.number().int().min(1).max(1000), items: itemsSchema }).parse(req.body);
  res.status(201).json(
    await orders.createOrder(param(req, "restaurantId"), req.user!.id, body.tableNumber, body.items),
  );
});

orderRouter.post("/:orderId/items", requireRole("WAITER"), async (req, res) => {
  const { items } = z.object({ items: itemsSchema }).parse(req.body);
  res.status(201).json(await orders.addItems(...ids(req), items));
});

orderRouter.patch("/:orderId/items/:itemId", requireRole("WAITER"), async (req, res) => {
  const data = z
    .object({ quantity: z.number().int().min(1).max(100).optional(), note: z.string().trim().max(200).optional() })
    .parse(req.body);
  res.json(await orders.editItem(...ids(req), param(req, "itemId"), data));
});

orderRouter.patch("/:orderId/items/:itemId/status", requireRole("WAITER", "CHEF"), async (req, res) => {
  const { status } = z.object({ status: z.enum(["PREPARING", "READY", "SERVED", "CANCELLED"]) }).parse(req.body);
  res.json(await orders.setItemStatus(...ids(req), param(req, "itemId"), status, req.user!.role));
});

orderRouter.post("/:orderId/cancel", requireRole("WAITER"), async (req, res) => {
  res.json(await orders.cancelOrder(...ids(req)));
});
