
import redis from "./redis";

async function main() {
  await redis.connect();

  console.log("Connected to Redis!");

  const pong = await redis.ping();
  console.log("Redis response:", pong);

  await redis.quit();
}

main().catch((error) => {
  console.error("Connection test failed:", error);
  process.exitCode = 1;
});
