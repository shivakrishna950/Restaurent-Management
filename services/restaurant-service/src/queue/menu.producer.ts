
import { menuQueue } from "./menu.queue";

async function main() {
  const job = await menuQueue.add(
    "menu-item-created",
    {
      restaurantId: 1,
      menuItemName: "Chicken Biryani",
    },
    {
      attempts: 4,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    }
  );

  console.log("Job added successfully");
  console.log("Job ID:", job.id);

  await menuQueue.close();
}

main().catch((error) => {
  console.error("Producer failed:", error);
  process.exitCode = 1;
});
