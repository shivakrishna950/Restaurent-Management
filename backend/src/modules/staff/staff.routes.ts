import bcrypt from "bcrypt";
import { Router } from "express";
import { z } from "zod";
import { conflict, notFound } from "../../lib/errors.js";
import { param } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";
import { requireRole } from "../../middleware/auth.js";
import { disconnectUser } from "../../realtime/io.js";
import { newAccountSchema } from "../auth/auth.routes.js";

const publicFields = { id: true, name: true, email: true, role: true, active: true } as const;

// Mounted at /restaurants/:restaurantId/staff
export const staffRouter = Router({ mergeParams: true });
staffRouter.use(requireRole("MANAGER"));

staffRouter.get("/", async (req, res) => {
  res.json(
    await prisma.user.findMany({
      where: { restaurantId: param(req, "restaurantId") },
      select: publicFields,
      orderBy: { name: "asc" },
    }),
  );
});

staffRouter.post("/", async (req, res) => {
  const { name, email, password, role } = newAccountSchema
    .extend({ role: z.enum(["WAITER", "CHEF"]) })
    .parse(req.body);
  if (await prisma.user.findUnique({ where: { email } })) throw conflict("Email already registered");

  const user = await prisma.user.create({
    data: {
      name,
      email,
      role,
      restaurantId: param(req, "restaurantId"),
      passwordHash: await bcrypt.hash(password, 10),
    },
    select: publicFields,
  });
  res.status(201).json(user);
});

staffRouter.patch("/:staffId", async (req, res) => {
  const { active } = z.object({ active: z.boolean() }).parse(req.body);
  const id = param(req, "staffId");
  const { count } = await prisma.user.updateMany({
    where: { id, restaurantId: param(req, "restaurantId") },
    data: { active },
  });
  if (!count) throw notFound("Staff member");
  if (!active) disconnectUser(id);
  res.json(await prisma.user.findUnique({ where: { id }, select: publicFields }));
});
