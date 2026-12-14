import { Router } from "express";

import {
  create,
  getMyRestaurants,
  getOne,
  update,
  remove,
} from "../controllers/restaurant.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", authenticate, create);

router.get("/", authenticate, getMyRestaurants);

router.get("/:id", authenticate, getOne);

router.put("/:id", authenticate, update);

router.delete("/:id", authenticate, remove);

export default router;