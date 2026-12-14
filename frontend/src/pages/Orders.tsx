import { useEffect, useState } from "react";
import { ItemPicker } from "../components/ItemPicker";
import { OrderCard } from "../components/OrderCard";
import { notify } from "../components/Toaster";
import { api } from "../lib/api";
import { useAction, useData, useLive } from "../lib/hooks";
import type { Menu, Order, OrderStatus, Role } from "../lib/types";

export function Orders({ restaurantId, role }: { restaurantId: number; role: Role }) {
  const [status, setStatus] = useState<OrderStatus>("OPEN");
  const [creating, setCreating] = useState(false);
  const [table, setTable] = useState("");
  const base = `/restaurants/${restaurantId}/orders`;
  const orders = useData<Order[]>(`${base}?status=${status}`);
  const menu = useData<Menu>(`/restaurants/${restaurantId}/menu`);
  const { busy, run } = useAction();

  const online = useLive(
    restaurantId,
    () => {
      orders.reload();
      menu.reload();
    },
    {
      "kitchen:item-ready": (e) =>
        role === "WAITER" && notify(`${e.name} is ready for table ${e.tableNumber}`),
    },
  );

  // The email worker is a separate process, so poll while any email is pending.
  const pending = orders.data?.some((o) => o.invoice?.emailStatus === "PENDING");
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(orders.reload, 3000);
    return () => clearInterval(timer);
  }, [pending, orders.reload]);

  return (
    <>
      {!online && <p className="body-6 mb-3 text-red-700">Reconnecting to live updates…</p>}
      <div className="mb-4 flex flex-wrap gap-2">
        {(["OPEN", "BILLED", "CANCELLED"] as const).map((s) => (
          <button key={s} className={status === s ? "btn" : "btn-light"} onClick={() => setStatus(s)}>
            {s === "OPEN" ? "Open" : s === "BILLED" ? "Billed" : "Cancelled"}
          </button>
        ))}
        {role === "WAITER" && (
          <button className="btn ml-auto" onClick={() => setCreating(!creating)}>
            {creating ? "Close" : "New order"}
          </button>
        )}
      </div>

      {creating && menu.data && (
        <div className="card mb-4 max-w-xl">
          <input
            className="input mb-3"
            type="number"
            min={1}
            max={1000}
            placeholder="Table number"
            value={table}
            onChange={(e) => setTable(e.target.value)}
          />
          <ItemPicker
            menu={menu.data}
            label="Send to kitchen"
            busy={busy}
            onSubmit={(items) =>
              run(async () => {
                if (!table) throw new Error("Enter the table number");
                await api(base, "POST", { tableNumber: Number(table), items });
                setCreating(false);
                setTable("");
                setStatus("OPEN");
                await orders.reload();
              })
            }
          />
        </div>
      )}

      {!orders.data && <div className="skeleton h-48" role="status" aria-label="Loading orders" />}
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {orders.data?.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            base={base}
            role={role}
            menu={menu.data}
            reload={orders.reload}
          />
        ))}
      </div>
      {orders.data && !orders.data.length && (
        <p className="text-stone-500">No {status.toLowerCase()} orders.</p>
      )}
    </>
  );
}
