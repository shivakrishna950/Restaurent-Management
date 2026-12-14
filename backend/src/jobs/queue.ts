import { Queue } from "bullmq";
import { queueConnection } from "../lib/redis.js";

export const QUEUE_NAME = "restaurant-jobs";

export const jobQueue = new Queue(QUEUE_NAME, { connection: queueConnection });
