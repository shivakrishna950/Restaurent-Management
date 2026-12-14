import type { Request, Response } from "express";
import { param } from "../../lib/http.js";
import { categorySchema, itemChangesSchema, itemSchema } from "./menu.schema.js";
import * as menu from "./menu.service.js";

export async function get(req: Request, res: Response) {
  res.json(await menu.getMenu(param(req, "restaurantId")));
}

export async function addCategory(req: Request, res: Response) {
  const { name } = categorySchema.parse(req.body);
  res.status(201).json(await menu.addCategory(param(req, "restaurantId"), name));
}

export async function removeCategory(req: Request, res: Response) {
  await menu.removeCategory(param(req, "restaurantId"), param(req, "categoryId"));
  res.status(204).end();
}

export async function addItem(req: Request, res: Response) {
  res.status(201).json(await menu.addItem(param(req, "restaurantId"), itemSchema.parse(req.body)));
}

export async function updateItem(req: Request, res: Response) {
  const changes = itemChangesSchema.parse(req.body);
  res.json(await menu.updateItem(param(req, "restaurantId"), param(req, "itemId"), changes));
}

export async function removeItem(req: Request, res: Response) {
  await menu.removeItem(param(req, "restaurantId"), param(req, "itemId"));
  res.status(204).end();
}
