import { notify } from "../components/Toaster";
import { api } from "../lib/api";
import { useAction, useData, useLive } from "../lib/hooks";
import type { ItemStatus, Order } from "../lib/types";

const columns: { status: ItemStatus; title: string; action?: { label: string; to: ItemStatus } }[] = [
  { status: "PENDING", title: "Pending", action: { label: "Start preparing", to: "PREPARING" } },
  { status: "PREPARING", title: "Preparing", action: { label: "Mark ready", to: "READY" } },
  { status: "READY", title: "Ready to serve" },
];

export function Kitchen({ restaurantId }: { restaurantId: number }) {
  const base = `/restaurants/${restaurantId}/orders`;
  const { data: orders, reload } = useData<Order[]>(base);
  const { busy, run } = useAction();
  const online = useLive(restaurantId, reload, {
    "kitchen:new-items": (e) => notify(`New items for table ${e.tableNumber}`),
  });

  const tickets = (orders ?? []).flatMap((order) => order.items.map((item) => ({ order, item })));

  return (
    <>
      {!online && <p className="mb-3 text-sm text-red-700">Reconnecting to live updates…</p>}
      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((column) => {
          const list = tickets.filter((t) => t.item.status === column.status);
          return (
            <section key={column.status}>
              <h2 className="mb-2 font-semibold">
                {column.title} ({list.length})
              </h2>
              <div className="flex flex-col gap-2">
                {list.map(({ order, item }) => (
                  <article key={item.id} className="card">
                    <p className="text-xs text-stone-500">
                      Table {order.tableNumber} · order #{order.id}
                    </p>
                    <p className="font-medium">
                      {item.quantity} × {item.name}
                    </p>
                    {item.note && <p className="text-sm text-amber-800">Note: {item.note}</p>}
                    {column.action && (
                      <button
                        className="btn mt-2 w-full"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            await api(`${base}/${order.id}/items/${item.id}/status`, "PATCH", {
                              status: column.action!.to,
                            });
                            await reload();
                          })
                        }
                      >
                        {column.action.label}
                      </button>
                    )}
                  </article>
                ))}
                {orders && !list.length && <p className="text-sm text-stone-400">Nothing here</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
