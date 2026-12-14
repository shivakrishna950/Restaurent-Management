import "dotenv/config"; 
import express from "express";
import restaurantRoutes from "./routes/restaurant.routes";
import menuItemRoutes from "./routes/menuItem.routes";

const app = express();

app.use(express.json());
app.use("/restaurants", restaurantRoutes);
app.use("/menu-items", menuItemRoutes);

app.get("/", (req, res) => {
  res.json({ message: "Restaurant service is running" });
});

const PORT = 3002;

app.listen(PORT, () => {
  console.log(`Restaurant service running on port ${PORT}`);
});