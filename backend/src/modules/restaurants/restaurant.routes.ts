import { Router } from "express";
import { authenticate, requireRole, restaurantAccess } from "../../middleware/auth.js";
import * as controller from "./restaurant.controller.js";

export const restaurantRouter = Router();
restaurantRouter.use(authenticate);

restaurantRouter.get("/", controller.list);
restaurantRouter.post("/", requireRole("MANAGER"), controller.create);
restaurantRouter.put("/:restaurantId", requireRole("MANAGER"), restaurantAccess, controller.update);
