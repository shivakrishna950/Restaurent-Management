
import redis from "./redis";

async function main() {
  await redis.connect();

  const job = {
    type: "MENU_ITEM_CREATED",
    restaurantId: 1,
    menuItemName: "Chicken Biryani",
  };

  await redis.lPush("restaurant-jobs", JSON.stringify(job));

  console.log("Job added to Redis queue:", job);

  await redis.quit();
}

main().catch((error) => {
  console.error("Producer failed:", error);
  process.exitCode = 1;
});
