import { createServer } from "node:http";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { initRealtime } from "./realtime/io.js";

const server = createServer(app);
initRealtime(server);

server.listen(env.PORT, () => {
  console.log(`API running on http://localhost:${env.PORT}`);
});
