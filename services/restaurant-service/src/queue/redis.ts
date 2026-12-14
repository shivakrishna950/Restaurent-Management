
import  { createClient } from "redis";

const redis = createClient({
  url: "redis://127.0.0.1:6379",

  // Retry connection attempts with increasing delays.
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error("Redis: too many reconnection attempts");
        return new Error("Redis reconnection limit reached");
      }

      return Math.min(retries * 500, 5000);
    },
  },
});

redis.on("error", (error) => {
  console.error("Redis error:", error.message);
});

redis.on("connect", () => {
  console.log("Connecting to Redis...");
});

redis.on("ready", () => {
  console.log("Redis is ready");
});

redis.on("reconnecting", () => {
  console.log("Redis reconnecting...");
});

redis.on("end", () => {
  console.log("Redis connection closed");
});

export async function connectRedis(): Promise<void> {
  if (redis.isReady) {
    return;
  }

  // Avoid calling connect() more than once on the same client.
  if (redis.isOpen) {
    throw new Error("Redis connection is opening or reconnecting");
  }

  await redis.connect();
}

export default redis;
