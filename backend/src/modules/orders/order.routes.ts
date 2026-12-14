import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import * as controller from "./order.controller.js";

// Mounted at /restaurants/:restaurantId/orders
export const orderRouter = Router({ mergeParams: true });
const waiter = requireRole("WAITER");

orderRouter.get("/", controller.list);
orderRouter.get("/:orderId", controller.get);
orderRouter.post("/", waiter, controller.create);
orderRouter.post("/:orderId/items", waiter, controller.addItems);
orderRouter.patch("/:orderId/items/:itemId", waiter, controller.editItem);
orderRouter.patch("/:orderId/items/:itemId/status", requireRole("WAITER", "CHEF"), controller.setItemStatus);
orderRouter.post("/:orderId/cancel", waiter, controller.cancel);
