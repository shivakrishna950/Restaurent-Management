
import { Worker } from "bullmq";

const worker = new Worker(
  "menu-jobs",
  async (job) => {
    console.log(`Processing job ${job.id}`);
    console.log("Job name:", job.name);
    console.log("Job data:", job.data);

    // Simulate sending a restaurant notification.
    console.log(
      `Notification: ${job.data.menuItemName} was added to restaurant ${job.data.restaurantId}`
    );

    return { notificationSent: true };
  },
  {
    connection: {
      host: "127.0.0.1",
      port: 6379,
    },
  }
);

worker.on("completed", (job, result) => {
  console.log(`Job ${job.id} completed`);
  console.log("Result:", result);
});

worker.on("failed", (job, error) => {
  console.log(`Job ${job?.id} failed:`, error.message);
});

console.log("Menu notification worker started");
