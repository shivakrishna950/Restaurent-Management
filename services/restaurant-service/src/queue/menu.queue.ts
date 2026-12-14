
import { Queue } from "bullmq";

export const menuQueue = new Queue("menu-jobs", {
  connection: {
    host: "127.0.0.1",
    port: 6379,
  },
});
