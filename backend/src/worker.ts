// Background process: publishes outbox events and sends invoice emails.
// Run it alongside the API, so slow email never slows down a request.
import { startBackground } from "./jobs/background.js";
import { prisma } from "./lib/prisma.js";

const stop = startBackground();

async function shutdown() {
  await stop();
  await prisma.$disconnect();
  process.exit(0);
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
