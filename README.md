# Restaurant Management System

![CI](https://github.com/shivakrishna950/Restaurent-Management/actions/workflows/ci.yml/badge.svg)

A real-time restaurant operations platform **being developed** to cover the order lifecycle:
ordering, kitchen preparation, serving, billing and emailed PDF invoices.

## Roles

| Role | Can do |
| --- | --- |
| Manager | Manage restaurants, menu, categories, prices, availability and staff; view orders and invoices |
| Waiter | Create and change orders, serve items, bill, resend invoices |
| Chef | See new items live and move them Pending → Preparing → Ready |

## Stack

- **Backend:** Node.js, Express, TypeScript, PostgreSQL, Prisma, JWT, bcrypt, Zod, Socket.IO, Redis, BullMQ, PDFKit, Nodemailer
- **Frontend:** React, Vite, TypeScript, Tailwind CSS

## Structure

```
backend/
  prisma/            schema, migrations, demo data
  src/
    config/          environment variables
    lib/             database, Redis, errors, money
    middleware/      login, roles, error handling
    modules/         auth, restaurants, staff, menu, orders, billing (layers below)
    realtime/        Socket.IO
    jobs/            outbox, queue, invoice email
    server.ts        API process
    worker.ts        background process
  tests/
frontend/
  src/
    pages/           one file per screen
    components/      order card, item picker, etc.
    lib/             API client, live-update hooks
docs/HOW_IT_WORKS.md
```

## Code layers

Each feature in `backend/src/modules/` is split by responsibility:

| File | Only does |
| --- | --- |
| `*.routes.ts` | URLs and which roles may call them |
| `*.controller.ts` | Read the request, validate it, send the response |
| `*.service.ts` | Business rules and database work |
| `*.schema.ts` | Zod input rules and their types |

This applies the single responsibility principle. Services use Prisma directly: there is no
separate repository layer or dependency injection.

## CI/CD

GitHub Actions (`.github/workflows/ci.yml`) checks formatting, lint, types, tests,
schema/migration match and the builds on every push. Render deploys `main` only after they pass.

## Run it locally

Needs Node.js 22+ and Docker Desktop. Commands work in PowerShell.

```bash
docker compose up -d
```

**Terminal 1: API**

```bash
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp
# Put a random JWT_SECRET in .env (the file shows how to generate one)
npm run db:migrate
npm run db:seed             # optional demo data
npm run dev
```

**Terminal 2: worker (sends invoice emails)**

```bash
cd backend
npm run worker
```

**Terminal 3: frontend**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Invoice emails appear at http://localhost:8025.

Demo logins (password `password123`): `manager@demo.com`, `waiter@demo.com`, `chef@demo.com`.
Each browser tab keeps its own login, so you can open all three side by side.

> **Upgrading from the earlier version of this repo?** The tables changed.
> Run `docker compose down -v` first. This **deletes your local database**.

## Deploy (Render, free tier)

`render.yaml` creates the web service and Redis. Postgres comes from [Neon](https://neon.com).

1. Create a Neon project (Singapore region). Under **Connect**, turn **Connection pooling** off
   and copy the connection string.
2. Sign in at https://dashboard.render.com with GitHub.
3. **New → Blueprint**, pick this repository and the `main` branch.
4. Set `DATABASE_URL` to the Neon string, and fill in the email values
   (placeholders are fine: PDF download works, email will fail).
5. **Apply**, wait for the build, then open the service's `onrender.com` URL.
6. Create a manager account, a restaurant, then waiter and chef logins.

Free-tier limits: the app sleeps after 15 idle minutes and Redis is not saved across restarts.
Demo accounts are never seeded in production.

## Tests

With Docker running:

```bash
cd backend
npm test
```

Tests use a separate `restaurant_test` database and Redis database 15, and wipe both.

## Not built yet

Online payments, table management, reports, and password reset.
