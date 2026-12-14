import { useEffect, useState } from "react";

export const notify = (message: string) =>
  window.dispatchEvent(new CustomEvent("toast", { detail: message }));

export function Toaster() {
  const [toasts, setToasts] = useState<{ id: number; message: string }[]>([]);
  useEffect(() => {
    let next = 0;
    const add = (event: Event) => {
      const toast = { id: ++next, message: (event as CustomEvent<string>).detail };
      setToasts((list) => [...list, toast]);
      setTimeout(() => setToasts((list) => list.filter((t) => t.id !== toast.id)), 4000);
    };
    window.addEventListener("toast", add);
    return () => window.removeEventListener("toast", add);
  }, []);

  return (
    <div role="status" className="fixed right-4 bottom-4 z-50 flex max-w-xs flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="rounded-lg bg-stone-900 px-4 py-3 text-sm text-white shadow-lg">
          {t.message}
        </div>
      ))}
    </div>
  );
}
