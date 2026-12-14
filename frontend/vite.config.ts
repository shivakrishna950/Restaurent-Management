import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development the API and Socket.IO are proxied, so the app uses one origin.
const proxy = {
  "/api": "http://localhost:4000",
  "/socket.io": { target: "http://localhost:4000", ws: true },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy },
  preview: { port: 5173, proxy },
});
