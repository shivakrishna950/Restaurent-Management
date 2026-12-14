import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import * as controller from "./menu.controller.js";

// Mounted at /restaurants/:restaurantId/menu. Everyone reads; only managers write.
export const menuRouter = Router({ mergeParams: true });
const manager = requireRole("MANAGER");

menuRouter.get("/", controller.get);
menuRouter.post("/categories", manager, controller.addCategory);
menuRouter.delete("/categories/:categoryId", manager, controller.removeCategory);
menuRouter.post("/items", manager, controller.addItem);
menuRouter.patch("/items/:itemId", manager, controller.updateItem);
menuRouter.delete("/items/:itemId", manager, controller.removeItem);
