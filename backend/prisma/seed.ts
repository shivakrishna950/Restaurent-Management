// Demo data: one restaurant, a manager, a waiter, a chef and a small menu.
import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../src/lib/prisma.js";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Do not seed demo accounts in production");
  if (await prisma.user.findUnique({ where: { email: "manager@demo.com" } })) {
    console.log("Demo data already exists");
    return;
  }
  const passwordHash = await bcrypt.hash("password123", 10);
  const manager = await prisma.user.create({
    data: { name: "Demo Manager", email: "manager@demo.com", role: "MANAGER", passwordHash },
  });
  const restaurant = await prisma.restaurant.create({
    data: { name: "Demo Diner", address: "Hyderabad", ownerId: manager.id },
  });
  for (const role of ["WAITER", "CHEF"] as const) {
    await prisma.user.create({
      data: {
        name: `Demo ${role === "WAITER" ? "Waiter" : "Chef"}`,
        email: `${role.toLowerCase()}@demo.com`,
        role,
        passwordHash,
        restaurantId: restaurant.id,
      },
    });
  }
  const menu = { Mains: { Pizza: 299, Burger: 179 }, Drinks: { Coke: 60, "Masala Chai": 40 } };
  for (const [name, items] of Object.entries(menu)) {
    const category = await prisma.category.create({ data: { restaurantId: restaurant.id, name } });
    await prisma.menuItem.createMany({
      data: Object.entries(items).map(([itemName, price]) => ({
        restaurantId: restaurant.id,
        categoryId: category.id,
        name: itemName,
        price,
      })),
    });
  }
  console.log("Seeded. Log in as manager@demo.com, waiter@demo.com or chef@demo.com (password123)");
}

main().finally(() => prisma.$disconnect());
