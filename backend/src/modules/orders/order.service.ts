import type { ItemStatus, Role } from "../../generated/prisma/client.js";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { prisma, type Tx } from "../../lib/prisma.js";
import { emitToRestaurant } from "../../realtime/io.js";

export const orderInclude = {
  items: { orderBy: { id: "asc" } },
  waiter: { select: { id: true, name: true } },
  invoice: true,
} as const;

export type NewItem = { menuItemId: number; quantity: number; note?: string | undefined };

export const listOrders = (restaurantId: number, status: "OPEN" | "BILLED" | "CANCELLED") =>
  prisma.order.findMany({
    where: { restaurantId, status },
    include: orderInclude,
    // Oldest first for open orders (kitchen queue); newest first for history.
    orderBy: { createdAt: status === "OPEN" ? "asc" : "desc" },
    take: 100,
  });

export async function getOrder(restaurantId: number, orderId: number, db: Tx = prisma) {
  const order = await db.order.findFirst({ where: { id: orderId, restaurantId }, include: orderInclude });
  if (!order) throw notFound("Order");
  return order;
}

// Turns requested items into rows, using the menu's current name and price.
async function buildItems(tx: Tx, restaurantId: number, items: NewItem[]) {
  const menu = await tx.menuItem.findMany({
    where: { id: { in: items.map((i) => i.menuItemId) }, restaurantId, archived: false },
  });
  return items.map((item) => {
    const found = menu.find((m) => m.id === item.menuItemId);
    if (!found) throw badRequest(`Menu item ${item.menuItemId} is not on this menu`);
    if (!found.available) throw conflict(`${found.name} is not available right now`);
    return {
      menuItemId: found.id,
      name: found.name,
      unitPrice: found.price,
      quantity: item.quantity,
      note: item.note || null,
    };
  });
}

export async function createOrder(restaurantId: number, waiterId: number, tableNumber: number, items: NewItem[]) {
  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        restaurantId,
        waiterId,
        tableNumber,
        items: { create: await buildItems(tx, restaurantId, items) },
      },
    });
    return getOrder(restaurantId, created.id, tx);
  });
  emitToRestaurant(restaurantId, "order:changed", order);
  emitToRestaurant(restaurantId, "kitchen:new-items", { orderId: order.id, tableNumber });
  return order;
}

/**
 * Every change to an existing order goes through here.
 *
 * `SELECT ... FOR UPDATE` locks the order row until the transaction ends, so two
 * requests for the same order (waiter adding items while the chef updates one,
 * or two people pressing "bill") run one after the other, never interleaved.
 */
export async function changeOrder<T>(
  restaurantId: number,
  orderId: number,
  work: (tx: Tx, order: Awaited<ReturnType<typeof getOrder>>) => Promise<T>,
) {
  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
    const order = await getOrder(restaurantId, orderId, tx);
    if (order.status !== "OPEN") throw conflict(`This order is already ${order.status.toLowerCase()}`);

    const output = await work(tx, order);
    await tx.order.update({ where: { id: orderId }, data: { version: { increment: 1 } } });
    return { output, order: await getOrder(restaurantId, orderId, tx) };
  });
  // Emit only after the commit, so screens never see data that was rolled back.
  emitToRestaurant(restaurantId, "order:changed", result.order);
  return result;
}

export async function addItems(restaurantId: number, orderId: number, items: NewItem[]) {
  const { order } = await changeOrder(restaurantId, orderId, async (tx) => {
    const rows = await buildItems(tx, restaurantId, items);
    await tx.orderItem.createMany({ data: rows.map((row) => ({ ...row, orderId })) });
  });
  emitToRestaurant(restaurantId, "kitchen:new-items", { orderId, tableNumber: order.tableNumber });
  return order;
}

function findItem(items: { id: number; status: ItemStatus; name: string }[], itemId: number) {
  const item = items.find((i) => i.id === itemId);
  if (!item) throw notFound("Order item");
  return item;
}

// Quantity and note can change only before the chef starts cooking.
export async function editItem(
  restaurantId: number,
  orderId: number,
  itemId: number,
  data: { quantity?: number | undefined; note?: string | undefined },
) {
  const { order } = await changeOrder(restaurantId, orderId, async (tx, current) => {
    const item = findItem(current.items, itemId);
    if (item.status !== "PENDING") throw conflict(`${item.name} is already ${item.status.toLowerCase()}`);
    await tx.orderItem.update({
      where: { id: itemId },
      data: {
        ...(data.quantity !== undefined && { quantity: data.quantity }),
        ...(data.note !== undefined && { note: data.note || null }),
      },
    });
  });
  return order;
}

// The only allowed status moves, and who may make them.
const transitions: Record<Exclude<ItemStatus, "PENDING">, { from: ItemStatus; by: Role }> = {
  PREPARING: { from: "PENDING", by: "CHEF" },
  READY: { from: "PREPARING", by: "CHEF" },
  SERVED: { from: "READY", by: "WAITER" },
  CANCELLED: { from: "PENDING", by: "WAITER" },
};

export async function setItemStatus(
  restaurantId: number,
  orderId: number,
  itemId: number,
  status: Exclude<ItemStatus, "PENDING">,
  role: Role,
) {
  const rule = transitions[status];
  if (role !== rule.by) throw forbidden(`Only a ${rule.by.toLowerCase()} can mark items ${status.toLowerCase()}`);

  const { order, output: name } = await changeOrder(restaurantId, orderId, async (tx, current) => {
    const item = findItem(current.items, itemId);
    if (item.status !== rule.from) {
      throw conflict(`${item.name} is ${item.status.toLowerCase()}, so it can't be marked ${status.toLowerCase()}`);
    }
    await tx.orderItem.update({ where: { id: itemId }, data: { status } });
    return item.name;
  });
  if (status === "READY") {
    emitToRestaurant(restaurantId, "kitchen:item-ready", { orderId, tableNumber: order.tableNumber, name });
  }
  return order;
}

export async function cancelOrder(restaurantId: number, orderId: number) {
  const { order } = await changeOrder(restaurantId, orderId, async (tx, current) => {
    if (current.items.some((i) => i.status !== "PENDING" && i.status !== "CANCELLED")) {
      throw conflict("The kitchen has already started this order");
    }
    await tx.orderItem.updateMany({ where: { orderId }, data: { status: "CANCELLED" } });
    await tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
  });
  return order;
}
