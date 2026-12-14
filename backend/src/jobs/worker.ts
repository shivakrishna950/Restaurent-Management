import { Worker } from "bullmq";
import { prisma } from "../lib/prisma.js";
import { queueConnection } from "../lib/redis.js";
import { SEND_INVOICE } from "../modules/billing/billing.routes.js";
import { sendInvoiceEmail } from "./invoice.job.js";
import { QUEUE_NAME } from "./queue.js";

export function startWorker() {
  const worker = new Worker(
    QUEUE_NAME,
    async (job) => {
      if (job.name !== SEND_INVOICE) throw new Error(`Unknown job: ${job.name}`);
      await sendInvoiceEmail(job.data.invoiceId);
    },
    { connection: queueConnection },
  );

  worker.on("failed", async (job, error) => {
    console.error(`Job ${job?.id} failed (attempt ${job?.attemptsMade}):`, error.message);
    // Mark as failed only after the last retry.
    if (job && job.attemptsMade >= (job.opts.attempts ?? 1)) {
      await prisma.invoice
        .updateMany({
          where: { id: job.data.invoiceId, emailStatus: "PENDING" },
          data: { emailStatus: "FAILED", lastError: error.message.slice(0, 500) },
        })
        .catch((e) => console.error("Could not record the failure:", e));
    }
  });
  worker.on("error", (error) => console.error("Worker error:", error.message));
  return worker;
}
