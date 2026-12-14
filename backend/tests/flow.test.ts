import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { SMTPServer } from "smtp-server";
import { io as connect, type Socket } from "socket.io-client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { publishOutbox } from "../src/jobs/outbox.publisher.js";
import { jobQueue } from "../src/jobs/queue.js";
import { startWorker } from "../src/jobs/worker.js";
import { calculateBill } from "../src/lib/money.js";
import { prisma } from "../src/lib/prisma.js";
import { cache } from "../src/lib/redis.js";
import { initRealtime } from "../src/realtime/io.js";

let server: Server;
let smtp: SMTPServer;
let worker: ReturnType<typeof startWorker>;
const mails: string[] = [];
const sockets: Socket[] = [];

type Account = { token: string; id: number };
let manager: Account, waiter: Account, chef: Account, outsider: Account;
let base = "";
let pizza = 0;
let coke = 0;

const api = () => request(server);
const as = (account: Account) => ({ Authorization: `Bearer ${account.token}` });

async function register(email: string): Promise<Account> {
  const res = await api().post("/api/auth/register").send({ name: email, email, password: "password123" });
  return { token: res.body.token, id: res.body.user.id };
}

async function staff(role: "WAITER" | "CHEF", email: string): Promise<Account> {
  const res = await api()
    .post(`${base}/staff`)
    .set(as(manager))
    .send({ name: role, email, password: "password123", role });
  const login = await api().post("/api/auth/login").send({ email, password: "password123" });
  return { token: login.body.token, id: res.body.id };
}

const order = (items: { menuItemId: number; quantity: number }[], tableNumber = 1) =>
  api().post(`${base}/orders`).set(as(waiter)).send({ tableNumber, items });

const setStatus = (who: Account, orderId: number, itemId: number, status: string) =>
  api().patch(`${base}/orders/${orderId}/items/${itemId}/status`).set(as(who)).send({ status });

beforeAll(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "OutboxEvent","Invoice","OrderItem","Order","MenuItem","Category","User","Restaurant" RESTART IDENTITY CASCADE',
  );
  if (cache.status !== "ready") await new Promise((resolve) => cache.once("ready", resolve));
  await cache.flushdb();

  smtp = new SMTPServer({
    disabledCommands: ["STARTTLS", "AUTH"],
    onData(stream, _session, done) {
      let data = "";
      stream.on("data", (chunk) => (data += chunk));
      stream.on("end", () => {
        mails.push(data);
        done();
      });
    },
  });
  await new Promise<void>((resolve) => smtp.listen(2525, resolve));

  server = createServer(app);
  initRealtime(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  worker = startWorker();

  manager = await register("manager@test.com");
  const restaurant = await api()
    .post("/api/restaurants")
    .set(as(manager))
    .send({ name: "Test Diner", address: "Hyd" });
  base = `/api/restaurants/${restaurant.body.id}`;
  waiter = await staff("WAITER", "waiter@test.com");
  chef = await staff("CHEF", "chef@test.com");
  outsider = await register("other@test.com");

  const item = async (name: string, price: number) =>
    (await api().post(`${base}/menu/items`).set(as(manager)).send({ name, price })).body.id as number;
  pizza = await item("Pizza", 299.5);
  coke = await item("Coke", 60);
});

afterAll(async () => {
  sockets.forEach((s) => s.close());
  await worker.close();
  await jobQueue.obliterate({ force: true });
  await jobQueue.close();
  server.close();
  smtp.close();
  cache.disconnect();
  await prisma.$disconnect();
});

describe("money", () => {
  it("adds and rounds in paise", () => {
    expect(calculateBill([{ unitPrice: 0.1, quantity: 3 }], 5)).toEqual({
      subtotal: 0.3,
      tax: 0.02,
      total: 0.32,
    });
  });
});

describe("access control", () => {
  it("requires a login", async () => {
    expect((await api().get(`${base}/menu`)).status).toBe(401);
  });

  it("blocks another manager from the whole restaurant", async () => {
    for (const path of ["menu", "orders", "staff"]) {
      expect((await api().get(`${base}/${path}`).set(as(outsider))).status).toBe(403);
    }
    const edit = await api().patch(`${base}/menu/items/${pizza}`).set(as(outsider)).send({ price: 1 });
    expect(edit.status).toBe(403);
  });

  it("enforces roles", async () => {
    const byWaiter = await api().post(`${base}/menu/items`).set(as(waiter)).send({ name: "X", price: 1 });
    expect(byWaiter.status).toBe(403);
    const byChef = await api()
      .post(`${base}/orders`)
      .set(as(chef))
      .send({ tableNumber: 1, items: [{ menuItemId: coke, quantity: 1 }] });
    expect(byChef.status).toBe(403);
  });

  it("rejects bad input", async () => {
    expect((await order([])).status).toBe(400);
    expect((await order([{ menuItemId: 99999, quantity: 1 }])).status).toBe(400);
    expect((await api().get("/api/restaurants/abc/menu").set(as(manager))).status).toBe(400);
  });
});

describe("menu", () => {
  it("shows changes immediately despite the cache", async () => {
    await api().get(`${base}/menu`).set(as(waiter));
    await api().patch(`${base}/menu/items/${coke}`).set(as(manager)).send({ available: false });
    const menu = await api().get(`${base}/menu`).set(as(waiter));
    expect(menu.body.items.find((i: { id: number }) => i.id === coke).available).toBe(false);
    expect((await order([{ menuItemId: coke, quantity: 1 }])).status).toBe(409);
    await api().patch(`${base}/menu/items/${coke}`).set(as(manager)).send({ available: true });
  });
});

describe("order lifecycle", () => {
  it("runs from order to emailed invoice, with live updates", async () => {
    const socket = connect(`http://localhost:${(server.address() as AddressInfo).port}`, {
      auth: { token: chef.token },
    });
    sockets.push(socket);
    await new Promise<void>((resolve) => socket.on("connect", resolve));
    expect(await socket.emitWithAck("join", Number(base.split("/").pop()))).toBe(true);
    const notified = new Promise((resolve) => socket.once("kitchen:new-items", resolve));

    const created = await order([{ menuItemId: pizza, quantity: 2 }], 4);
    expect(created.status).toBe(201);
    expect(await notified).toMatchObject({ tableNumber: 4 });
    const id = created.body.id;
    const first = created.body.items[0].id;

    expect((await setStatus(chef, id, first, "PREPARING")).status).toBe(200);
    // Add an item while another is cooking.
    const added = await api()
      .post(`${base}/orders/${id}/items`)
      .set(as(waiter))
      .send({ items: [{ menuItemId: coke, quantity: 1 }] });
    expect(added.body.items.map((i: { status: string }) => i.status)).toEqual(["PREPARING", "PENDING"]);
    const second = added.body.items[1].id;

    // A started item can't be edited; status steps can't be skipped or done by the wrong role.
    expect(
      (await api().patch(`${base}/orders/${id}/items/${first}`).set(as(waiter)).send({ quantity: 5 })).status,
    ).toBe(409);
    expect((await setStatus(chef, id, second, "READY")).status).toBe(409);
    expect((await setStatus(waiter, id, second, "PREPARING")).status).toBe(403);

    const bill = () =>
      api().post(`${base}/orders/${id}/bill`).set(as(waiter)).send({ customerEmail: "guest@example.com" });
    expect((await bill()).status).toBe(409); // not served yet

    for (const itemId of [first, second]) {
      if (itemId === second) await setStatus(chef, id, itemId, "PREPARING");
      await setStatus(chef, id, itemId, "READY");
      await setStatus(waiter, id, itemId, "SERVED");
    }

    // A later price change must not alter this bill.
    await api().patch(`${base}/menu/items/${pizza}`).set(as(manager)).send({ price: 999 });

    // Two bill requests at once: exactly one wins.
    const both = await Promise.all([bill(), bill()]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    const billed = both.find((r) => r.status === 201)!.body;
    expect(billed.invoice).toMatchObject({
      subtotal: "659",
      tax: "32.95",
      total: "691.95",
      emailStatus: "PENDING",
    });
    expect(await prisma.invoice.count({ where: { orderId: id } })).toBe(1);

    await publishOutbox();
    await expect.poll(() => mails.length, { timeout: 10_000 }).toBe(1);
    expect(mails[0]).toContain("guest@example.com");
    expect(mails[0]).toContain("application/pdf");
    await expect
      .poll(async () => (await prisma.invoice.findUnique({ where: { orderId: id } }))!.emailStatus)
      .toBe("SENT");

    const pdf = await api()
      .get(`${base}/orders/${id}/invoice.pdf`)
      .set(as(manager))
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => done(null, Buffer.concat(chunks)));
      });
    expect((pdf.body as Buffer).subarray(0, 4).toString()).toBe("%PDF");

    const late = await api()
      .post(`${base}/orders/${id}/items`)
      .set(as(waiter))
      .send({ items: [{ menuItemId: coke, quantity: 1 }] });
    expect(late.status).toBe(409);
  });

  it("keeps every item when additions arrive at the same time", async () => {
    const created = await order([{ menuItemId: coke, quantity: 1 }]);
    const add = () =>
      api()
        .post(`${base}/orders/${created.body.id}/items`)
        .set(as(waiter))
        .send({ items: [{ menuItemId: coke, quantity: 1 }] });
    await Promise.all([add(), add(), add(), add(), add()]);
    const final = await api().get(`${base}/orders/${created.body.id}`).set(as(waiter));
    expect(final.body.items).toHaveLength(6);
    expect(final.body.version).toBe(6);
  });

  it("cancels only before the kitchen starts", async () => {
    const a = (await order([{ menuItemId: coke, quantity: 1 }])).body;
    expect((await api().post(`${base}/orders/${a.id}/cancel`).set(as(waiter))).body.status).toBe("CANCELLED");
    const b = (await order([{ menuItemId: coke, quantity: 1 }])).body;
    await setStatus(chef, b.id, b.items[0].id, "PREPARING");
    expect((await api().post(`${base}/orders/${b.id}/cancel`).set(as(waiter))).status).toBe(409);
  });

  it("edits an item only while it is pending", async () => {
    const created = (await order([{ menuItemId: coke, quantity: 1 }])).body;
    const res = await api()
      .patch(`${base}/orders/${created.id}/items/${created.items[0].id}`)
      .set(as(waiter))
      .send({ quantity: 3, note: "No ice" });
    expect(res.body.items[0]).toMatchObject({ quantity: 3, note: "No ice" });
  });

  it("locks out deactivated staff at once", async () => {
    await api().patch(`${base}/staff/${chef.id}`).set(as(manager)).send({ active: false });
    expect((await api().get(`${base}/orders`).set(as(chef))).status).toBe(401);
  });
});

describe("accounts and settings", () => {
  it("signs in only with the right password, once per email", async () => {
    const login = (password: string) =>
      api().post("/api/auth/login").send({ email: "manager@test.com", password });
    expect((await login("wrong-password")).status).toBe(401);
    expect((await login("password123")).body.user).not.toHaveProperty("passwordHash");
    const again = await api()
      .post("/api/auth/register")
      .send({ name: "Again", email: "manager@test.com", password: "password123" });
    expect(again.status).toBe(409);
  });

  it("lists and updates only the manager's own restaurant", async () => {
    const mine = await api().get("/api/restaurants").set(as(manager));
    expect(mine.body).toHaveLength(1);
    const updated = await api()
      .put(base)
      .set(as(manager))
      .send({ name: "Renamed", address: "Hyd", taxRatePercent: 12 });
    expect(updated.body).toMatchObject({ name: "Renamed", taxRatePercent: "12" });
    expect((await api().put(base).set(as(outsider)).send({ name: "X", address: "Y" })).status).toBe(403);
  });

  it("removes categories and menu items", async () => {
    const category = await api().post(`${base}/menu/categories`).set(as(manager)).send({ name: "Temp" });
    const item = await api()
      .post(`${base}/menu/items`)
      .set(as(manager))
      .send({ name: "Temp item", price: 10, categoryId: category.body.id });
    const removeCategory = await api().delete(`${base}/menu/categories/${category.body.id}`).set(as(manager));
    expect(removeCategory.status).toBe(204);
    expect((await api().delete(`${base}/menu/items/${item.body.id}`).set(as(manager))).status).toBe(204);
    const menu = await api().get(`${base}/menu`).set(as(manager));
    expect(menu.body.items.map((i: { name: string }) => i.name)).not.toContain("Temp item");
  });

  it("queues a resend only once", async () => {
    const billed = await api().get(`${base}/orders?status=BILLED`).set(as(manager));
    const resend = () => api().post(`${base}/orders/${billed.body[0].id}/invoice/resend`).set(as(manager));
    expect((await resend()).status).toBe(202);
    expect((await resend()).status).toBe(409);
  });
});
