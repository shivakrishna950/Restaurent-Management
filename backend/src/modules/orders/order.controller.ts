import type { Request, Response } from "express";
import { param } from "../../lib/http.js";
import {
  addItemsSchema,
  editItemSchema,
  itemStatusSchema,
  newOrderSchema,
  orderFilterSchema,
} from "./order.schema.js";
import * as orders from "./order.service.js";

const ids = (req: Request) => [param(req, "restaurantId"), param(req, "orderId")] as const;

export async function list(req: Request, res: Response) {
  const status = orderFilterSchema.parse(req.query.status);
  res.json(await orders.listOrders(param(req, "restaurantId"), status));
}

export async function get(req: Request, res: Response) {
  res.json(await orders.getOrder(...ids(req)));
}

export async function create(req: Request, res: Response) {
  const { tableNumber, items } = newOrderSchema.parse(req.body);
  const restaurantId = param(req, "restaurantId");
  res.status(201).json(await orders.createOrder(restaurantId, req.user!.id, tableNumber, items));
}

export async function addItems(req: Request, res: Response) {
  const { items } = addItemsSchema.parse(req.body);
  res.status(201).json(await orders.addItems(...ids(req), items));
}

export async function editItem(req: Request, res: Response) {
  const changes = editItemSchema.parse(req.body);
  res.json(await orders.editItem(...ids(req), param(req, "itemId"), changes));
}

export async function setItemStatus(req: Request, res: Response) {
  const { status } = itemStatusSchema.parse(req.body);
  res.json(await orders.setItemStatus(...ids(req), param(req, "itemId"), status, req.user!.role));
}

export async function cancel(req: Request, res: Response) {
  res.json(await orders.cancelOrder(...ids(req)));
}
