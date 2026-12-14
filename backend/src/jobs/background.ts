import { publishOutbox } from "./outbox.publisher.js";
import { jobQueue } from "./queue.js";
import { startWorker } from "./worker.js";

// Publishes outbox events and processes jobs. Returns a function that stops both.
export function startBackground() {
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

  poll();
  console.log("Worker started");

  return async () => {
    stopping = true;
    clearTimeout(timer);
    await worker.close();
    await jobQueue.close();
  };
}
