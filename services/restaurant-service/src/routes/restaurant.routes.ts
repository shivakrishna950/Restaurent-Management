import { Router } from "express";

import {
  createRestaurantController,
  getMyRestaurantsController,
  getRestaurantController,
  updateRestaurantController,
  deleteRestaurantController,
} from "../controllers/restaurant.controller";

import { authMiddleware } from "../middleware/auth.middleware";

const router = Router();

router.post("/", authMiddleware, createRestaurantController);

router.get("/", authMiddleware, getMyRestaurantsController);

router.get("/:id", authMiddleware, getRestaurantController);

router.put("/:id", authMiddleware, updateRestaurantController);

router.delete("/:id", authMiddleware, deleteRestaurantController);

export default router;