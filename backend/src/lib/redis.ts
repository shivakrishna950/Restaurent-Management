import { Redis } from "ioredis";
import { env } from "../config/env.js";

// Used for the menu cache. A cache outage must never break a request,
// so commands fail fast instead of queueing while Redis is down.
export const cache = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  lazyConnect: true,
});
cache.on("error", (error) => console.error("Redis cache error:", error.message));
cache.connect().catch(() => {});

const url = new URL(env.REDIS_URL);

// Connection options for BullMQ (it manages its own connections).
export const queueConnection = {
  host: url.hostname,
  port: Number(url.port || 6379),
  db: Number(url.pathname.slice(1) || 0),
  ...(url.username && { username: decodeURIComponent(url.username) }),
  ...(url.password && { password: decodeURIComponent(url.password) }),
  ...(url.protocol === "rediss:" && { tls: {} }),
};
