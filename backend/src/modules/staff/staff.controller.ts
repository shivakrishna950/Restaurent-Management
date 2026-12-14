import type { Request, Response } from "express";
import { param } from "../../lib/http.js";
import { newStaffSchema, staffStatusSchema } from "./staff.schema.js";
import * as staff from "./staff.service.js";

export async function list(req: Request, res: Response) {
  res.json(await staff.list(param(req, "restaurantId")));
}

export async function add(req: Request, res: Response) {
  res.status(201).json(await staff.add(param(req, "restaurantId"), newStaffSchema.parse(req.body)));
}

export async function setActive(req: Request, res: Response) {
  const { active } = staffStatusSchema.parse(req.body);
  res.json(await staff.setActive(param(req, "restaurantId"), param(req, "staffId"), active));
}
