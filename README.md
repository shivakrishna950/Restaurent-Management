# Restaurant Management System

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
    modules/         auth, restaurants, staff, menu, orders, billing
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

`render.yaml` describes the whole setup.

1. Sign in at https://dashboard.render.com with GitHub.
2. **New → Blueprint**, pick this repository and the `feature/complete-app` branch.
3. Fill in the four email values (or leave placeholders: PDF download works, email will fail).
4. **Apply**, wait for the build, then open the service's `onrender.com` URL.
5. Create a manager account, a restaurant, then waiter and chef logins.

Free-tier limits: the app sleeps after 15 idle minutes, the database expires after 30 days,
and Redis is not saved across restarts. Demo accounts are never seeded in production.

## Tests

With Docker running:

```bash
cd backend
npm test
```

Tests use a separate `restaurant_test` database and Redis database 15, and wipe both.

## Not built yet

Online payments, table management, reports, and password reset.
