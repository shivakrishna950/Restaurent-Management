import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { z } from "zod";
import { env } from "../config/env.js";
import { userFromToken, type AuthUser } from "../modules/auth/auth.service.js";
import { canAccessRestaurant } from "../modules/restaurants/restaurant.service.js";

let io: Server | null = null;
const room = (restaurantId: number) => `restaurant:${restaurantId}`;

export function initRealtime(server: HttpServer) {
  io = new Server(server, { cors: { origin: env.CORS_ORIGIN.split(",") } });

  // Same token as the REST API, checked before the socket connects.
  io.use(async (socket, next) => {
    try {
      socket.data.user = await userFromToken(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as AuthUser;
    socket.join(`user:${user.id}`);

    // A client only receives events for restaurants it is allowed to see.
    socket.on("join", async (restaurantId: unknown, ack?: (ok: boolean) => void) => {
      try {
        const id = z.number().int().positive().parse(restaurantId);
        await canAccessRestaurant(user, id);
        await socket.join(room(id));
        ack?.(true);
      } catch {
        ack?.(false);
      }
    });
  });
  return io;
}

export function emitToRestaurant(restaurantId: number, event: string, data: unknown) {
  io?.to(room(restaurantId)).emit(event, data);
}

export function disconnectUser(userId: number) {
  io?.in(`user:${userId}`).disconnectSockets(true);
}
