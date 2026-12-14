import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { api, tokenStore } from "./api";
import { notify } from "../components/Toaster";

// Loads data and can reload it. A slow, older response never overwrites a newer one.
export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const result = await api<T>(path);
      if (request === latest.current) setData(result);
    } catch (error) {
      notify((error as Error).message);
    }
  }, [path]);

  useEffect(() => {
    setData(null);
    reload();
  }, [reload]);
  return { data, reload };
}

// What the server sends with each event that screens react to.
type LiveEvents = {
  "kitchen:new-items": { orderId: number; tableNumber: number };
  "kitchen:item-ready": { orderId: number; tableNumber: number; name: string };
};
type Handlers = { [E in keyof LiveEvents]?: (payload: LiveEvents[E]) => void };

// Subscribes to a restaurant's live events. `refresh` also runs after every
// (re)connect, to pick up anything missed while the connection was down.
export function useLive(restaurantId: number, refresh: () => void, handlers: Handlers = {}) {
  const ref = useRef({ refresh, handlers });
  useEffect(() => {
    ref.current = { refresh, handlers };
  });
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const socket = io({ auth: { token: tokenStore.get() } });
    socket.on("connect", () => {
      socket.emit("join", restaurantId, (ok: boolean) => {
        setOnline(ok);
        ref.current.refresh();
      });
    });
    socket.on("disconnect", () => setOnline(false));
    socket.onAny((event: string, payload: unknown) => {
      if (event === "order:changed" || event === "menu:changed") ref.current.refresh();
      const handler = ref.current.handlers[event as keyof LiveEvents] as ((p: unknown) => void) | undefined;
      handler?.(payload);
    });
    return () => {
      socket.close();
    };
  }, [restaurantId]);

  return online;
}

// Runs an action, shows any error, and blocks double clicks while it runs.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const run = async (action: () => Promise<unknown>) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try {
      await action();
      return true;
    } catch (error) {
      notify((error as Error).message);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };
  return { busy, run };
}
