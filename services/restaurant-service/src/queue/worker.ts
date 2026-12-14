
import redis from "./redis";

async function main() {
  await redis.connect();

  console.log("Restaurant worker started. Waiting for jobs...");

  while (true) {
    const result = await redis.brPop("restaurant-jobs", 0);

    if (!result) {
      continue;
    }

    const job = JSON.parse(result.element);

    console.log("Job received:", job);

    if (job.type === "MENU_ITEM_CREATED") {
      console.log(
        `New menu item "${job.menuItemName}" created for restaurant ${job.restaurantId}`
      );
    }
  }
}

main().catch((error) => {
  console.error("Worker failed:", error);
  process.exitCode = 1;
});
