import { prisma } from "../lib/prisma.js";
import { jobQueue } from "./queue.js";

// Moves saved events from PostgreSQL into BullMQ. If Redis is down they stay
// unpublished and are retried on the next poll, so nothing is lost.
export async function publishOutbox(batchSize = 20) {
  const events = await prisma.outboxEvent.findMany({
    where: { publishedAt: null },
    orderBy: { createdAt: "asc" },
    take: batchSize,
  });

  for (const event of events) {
    try {
      await jobQueue.add(event.type, event.payload, {
        jobId: `outbox-${event.id}`, // stops the same event being queued twice
        attempts: 5,
        backoff: { type: "exponential", delay: 2_000 },
        removeOnComplete: 1000,
        removeOnFail: 1000,
      });
      await prisma.outboxEvent.update({ where: { id: event.id }, data: { publishedAt: new Date() } });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Could not publish event ${event.id}: ${message}`);
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: { attempts: { increment: 1 }, lastError: message.slice(0, 1000) },
      });
    }
  }
}
