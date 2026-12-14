import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { authenticate, restaurantAccess } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { billingRouter } from "./modules/billing/billing.routes.js";
import { menuRouter } from "./modules/menu/menu.routes.js";
import { orderRouter } from "./modules/orders/order.routes.js";
import { restaurantRouter } from "./modules/restaurants/restaurant.routes.js";
import { staffRouter } from "./modules/staff/staff.routes.js";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN.split(",") }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/auth", authRouter);
app.use("/api/restaurants", restaurantRouter);

// Everything below needs a login AND access to that particular restaurant.
const guard = [authenticate, restaurantAccess];
app.use("/api/restaurants/:restaurantId/staff", guard, staffRouter);
app.use("/api/restaurants/:restaurantId/menu", guard, menuRouter);
app.use("/api/restaurants/:restaurantId/orders", guard, orderRouter);
app.use("/api/restaurants/:restaurantId/orders/:orderId", guard, billingRouter);

// If the frontend has been built, serve it from here, so one URL runs the whole app.
const frontend = fileURLToPath(new URL("../../frontend/dist", import.meta.url));
if (existsSync(frontend)) {
  app.use(express.static(frontend));
  // Page addresses such as /orders are handled by React.
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile("index.html", { root: frontend });
  });
}

app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});
app.use(errorHandler);
