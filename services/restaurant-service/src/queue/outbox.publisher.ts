
import { prisma } from "../repositories/menuItem.repository";
import { menuQueue } from "./menu.queue";

const POLL_INTERVAL_MS = 2_000;
const BATCH_SIZE = 10;

let stopping = false;

async function publishOutboxEvents() {
  const events = await prisma.outboxEvent.findMany({
    where: { publishedAt: null },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
  });

  for (const event of events) {
    if (stopping) break;

    try {
      // Stable ID helps prevent duplicate enqueueing
      // while this BullMQ job ID remains registered.
      const job = await menuQueue.add(
        event.eventType,
        event.payload as Record<string, unknown>,
        {
          jobId: `outbox-${event.id}`,
          attempts: 4,
          backoff: {
            type: "exponential",
            delay: 1_000,
          },
        }
      );

      // Mark published only after BullMQ accepts the job.
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: { publishedAt: new Date() },
      });

      console.log(
        `Published outbox event ${event.id} as job ${job.id}`
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : String(error);

      console.error(
        `Could not publish event ${event.id}: ${message}`
      );

      // If Redis is down, leave publishedAt null.
      // The next polling cycle will retry this event.
      try {
        await prisma.outboxEvent.update({
          where: { id: event.id },
          data: {
            attempts: { increment: 1 },
            lastError: message.slice(0, 1_000),
          },
        });
      } catch (dbError) {
        console.error(
          "Could not record the publishing error:",
          dbError
        );
      }
    }
  }
}

async function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log("Continuous outbox publisher started");

  while (!stopping) {
    try {
      await publishOutboxEvents();
    } catch (error) {
      console.error("Outbox polling failed:", error);
    }

    if (!stopping) {
      await sleep(POLL_INTERVAL_MS);
    }
  }
}

process.once("SIGINT", () => {
  stopping = true;
  console.log("Stopping outbox publisher...");
});

process.once("SIGTERM", () => {
  stopping = true;
  console.log("Stopping outbox publisher...");
});

main()
  .catch((error) => {
    console.error("Outbox publisher stopped unexpectedly:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await menuQueue.close();
    await prisma.$disconnect();
    console.log("Outbox publisher stopped");
  });
