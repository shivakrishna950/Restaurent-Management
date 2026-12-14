# How it works

Each section gives the idea first, then where to read the code. Paths are under `backend/src/`.

## 1. A request

`route → checks → controller → service → database`

Checks run in order: **who are you** (`authenticate`), **may you touch this restaurant**
(`restaurantAccess`), **is your role allowed** (`requireRole`), **is the input valid** (Zod).
Errors are thrown anywhere and turned into a response in one place (`middleware/error.ts`).

Every restaurant's data lives under `/api/restaurants/:restaurantId/...`. A new route mounted
there with `guard` (see `app.ts`) is protected from other restaurants' users.

## 2. Order states

```
item:   PENDING → PREPARING → READY → SERVED
           └──→ CANCELLED
order:  OPEN → BILLED  or  CANCELLED
```

Status is per item, so a waiter can add a dessert while the pizza is cooking.
The allowed moves are one small table, `transitions` in `modules/orders/order.service.ts`.

## 3. Concurrent updates

Problem: two requests read the same order, both decide it is fine, both write.
Example: two "bill" clicks make two invoices.

Fix: `changeOrder()` starts a transaction and runs `SELECT ... FOR UPDATE` on the order row.
The second request waits, then sees the new state and gets a `409`. All changes to an existing
order go through this one function.

## 4. Live updates

After a transaction commits, the server emits to the room `restaurant:<id>`.
The screen then reloads its data. It also reloads after reconnecting, so a dropped
connection loses nothing. See `realtime/io.ts` and `frontend/src/lib/hooks.ts`.

## 5. Invoices and the outbox

Problem: if the order is saved as billed and Redis is down, the email job is lost.

Fix: billing saves the invoice **and** an `OutboxEvent` row in one transaction. The worker
moves unpublished rows into BullMQ, which sends the email with up to 5 attempts and growing delays.
Statuses: `PENDING → SENT` or `FAILED` (then use **Resend**).

Limit: if the worker crashes after the mail server accepts the email but before the status is
saved, the retry sends it again.

## 6. Smaller decisions

- **Prices are copied** onto each order item, so menu changes don't alter old bills.
- **Removed menu items are archived**, so old orders still point at something.
- **Money** is calculated in paise (integers) to avoid `0.1 + 0.2` errors.
- **Menu cache:** Redis, 60 s, cleared on every change; if Redis fails, the database is used.
- **Login token** is in `sessionStorage`. Simple, but script injected into the page could read it.
  Consider an `httpOnly` cookie before real use.

## Try it yourself

Small changes to learn the code, easiest first:

1. Show the item description in `frontend/src/components/ItemPicker.tsx`.
2. Add a `phone` field to restaurants (schema, migration, Zod, form, PDF).
3. Let a manager reset a staff member's password, with a test in `backend/tests/flow.test.ts`.
