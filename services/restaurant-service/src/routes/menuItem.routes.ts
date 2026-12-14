import { Router } from "express";
import {
  createMenuItemController,
  getMenuItemsController,
  getMenuItemController,
  updateMenuItemController,
  deleteMenuItemController,
} from "../controllers/menuItem.controller";

import { authMiddleware } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  createMenuItemSchema,
  updateMenuItemSchema,
} from "../validators/menuItem.validator";

const router = Router();

router.post("/", authMiddleware,validate(createMenuItemSchema), createMenuItemController);
router.get("/restaurant/:restaurantId", authMiddleware,  getMenuItemsController);
router.get("/:id", authMiddleware, getMenuItemController);
router.put("/:id", authMiddleware, validate(updateMenuItemSchema), updateMenuItemController);
router.delete("/:id", authMiddleware, deleteMenuItemController);

export default router;