
import { createClient } from "redis";

export const redisClient = createClient({
  url: "redis://127.0.0.1:6379",
});

redisClient.on("error", (error) => {
  console.error("Redis cache error:", error.message);
});

let connectPromise: Promise<void> | null = null;

export async function connectRedis() {
  if (redisClient.isOpen) {
    return;
  }

  if (!connectPromise) {
    connectPromise = redisClient
      .connect()
      .then(() => {
        console.log("Redis cache connected");
      })
      .catch((error) => {
        connectPromise = null;
        throw error;
      });
  }

  await connectPromise;
}
