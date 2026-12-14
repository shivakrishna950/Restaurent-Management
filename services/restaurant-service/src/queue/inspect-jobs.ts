

import { menuQueue } from "./menu.queue";

async function main() {
  const counts = await menuQueue.getJobCounts(
    "waiting",
    "active",
    "delayed",
    "completed",
    "failed"
  );

  console.log("Job counts:", counts);

  const failedJobs = await menuQueue.getFailed(0, 10);

  for (const job of failedJobs) {
    console.log({
      id: job.id,
      name: job.name,
      attemptsMade: job.attemptsMade,
      failedReason: job.failedReason,
    });
  }

  await menuQueue.close();
}

main().catch((error) => {
  console.error("Inspection failed:", error);
  process.exitCode = 1;
});
