import type { Request, Response } from "express";
import { param } from "../../lib/http.js";
import { restaurantSchema } from "./restaurant.schema.js";
import * as restaurants from "./restaurant.service.js";

export async function list(req: Request, res: Response) {
  res.json(await restaurants.listFor(req.user!));
}

export async function create(req: Request, res: Response) {
  res.status(201).json(await restaurants.create(req.user!.id, restaurantSchema.parse(req.body)));
}

export async function update(req: Request, res: Response) {
  res.json(await restaurants.update(param(req, "restaurantId"), restaurantSchema.parse(req.body)));
}
