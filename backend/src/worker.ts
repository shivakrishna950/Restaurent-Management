// Background process: publishes outbox events and sends invoice emails.
// Run it alongside the API, so slow email never slows down a request.
import { publishOutbox } from "./jobs/outbox.publisher.js";
import { jobQueue } from "./jobs/queue.js";
import { startWorker } from "./jobs/worker.js";
import { prisma } from "./lib/prisma.js";

const worker = startWorker();
let stopping = false;
let timer: NodeJS.Timeout | undefined;

async function poll() {
  try {
    await publishOutbox();
  } catch (error) {
    console.error("Outbox polling failed:", error);
  }
  if (!stopping) timer = setTimeout(poll, 2_000);
}

async function shutdown() {
  stopping = true;
  clearTimeout(timer);
  await worker.close();
  await jobQueue.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

poll();
console.log("Worker started");
