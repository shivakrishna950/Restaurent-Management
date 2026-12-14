import { Router } from "express";
import { requireRole } from "../../middleware/auth.js";
import * as controller from "./billing.controller.js";

// Mounted at /restaurants/:restaurantId/orders/:orderId
export const billingRouter = Router({ mergeParams: true });
billingRouter.use(requireRole("WAITER", "MANAGER"));

billingRouter.post("/bill", requireRole("WAITER"), controller.bill);
billingRouter.get("/invoice.pdf", controller.downloadPdf);
billingRouter.post("/invoice/resend", controller.resend);
