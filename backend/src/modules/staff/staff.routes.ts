import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import * as controller from "./staff.controller.js";

// Mounted at /restaurants/:restaurantId/staff
export const staffRouter = Router({ mergeParams: true });
staffRouter.use(requireRole("MANAGER"));

staffRouter.get("/", controller.list);
staffRouter.post("/", controller.add);
staffRouter.patch("/:staffId", controller.setActive);
