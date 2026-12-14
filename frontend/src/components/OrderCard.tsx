import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { api, download, rupees } from "../lib/api";
import { useAction } from "../lib/hooks";
import type { Menu, Order, OrderItem, Role } from "../lib/types";
import { ItemPicker } from "./ItemPicker";
import { StatusBadge } from "./StatusBadge";

export function OrderCard({
  order,
  base,
  role,
  menu,
  reload,
}: {
  order: Order;
  base: string;
  role: Role;
  menu: Menu | null;
  reload: () => Promise<void>;
}) {
  const [panel, setPanel] = useState<"add" | "bill" | null>(null);
  const { busy, run } = useAction();
  const url = `${base}/${order.id}`;
  const waiter = role === "WAITER";
  const open = order.status === "OPEN";

  const call = (path: string, method: string, body?: unknown) =>
    run(async () => {
      try {
        await api(`${url}${path}`, method, body);
      } finally {
        await reload(); // also refresh after an error: someone else may have changed it
      }
    });

  const billable = order.items.filter((i) => i.status !== "CANCELLED");
  const subtotal = billable.reduce((sum, i) => sum + i.quantity * Number(i.unitPrice), 0);
  const canBill = billable.length > 0 && billable.every((i) => i.status === "SERVED");
  const canCancel = order.items.every((i) => i.status === "PENDING" || i.status === "CANCELLED");

  const itemActions = (item: OrderItem) => (
    <>
      {item.status === "PENDING" && (
        <>
          <button
            className="btn-light"
            aria-label={`Less ${item.name}`}
            disabled={busy || item.quantity <= 1}
            onClick={() => call(`/items/${item.id}`, "PATCH", { quantity: item.quantity - 1 })}
          >
            <MinusIcon aria-hidden />
          </button>
          <button
            className="btn-light"
            aria-label={`More ${item.name}`}
            disabled={busy || item.quantity >= 100}
            onClick={() => call(`/items/${item.id}`, "PATCH", { quantity: item.quantity + 1 })}
          >
            <PlusIcon aria-hidden />
          </button>
          <button
            className="btn-light"
            disabled={busy}
            onClick={() => call(`/items/${item.id}/status`, "PATCH", { status: "CANCELLED" })}
          >
            Cancel
          </button>
        </>
      )}
      {item.status === "READY" && (
        <button
          className="btn"
          disabled={busy}
          onClick={() => call(`/items/${item.id}/status`, "PATCH", { status: "SERVED" })}
        >
          Serve
        </button>
      )}
    </>
  );

  const bill = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    call("/bill", "POST", form);
  };

  return (
    <article className="card flex flex-col gap-2">
      <header className="flex items-baseline justify-between gap-2">
        <h3 className="title-2">Table {order.tableNumber}</h3>
        <span className="caption-4 text-stone-500">
          #{order.id} · {order.waiter.name} ·{" "}
          {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
        </span>
      </header>

      <ul className="flex flex-col gap-2">
        {order.items.map((item) => (
          <li key={item.id} className="row flex flex-wrap items-center gap-2">
            <span className={`flex-1 ${item.status === "CANCELLED" ? "text-stone-400 line-through" : ""}`}>
              {item.quantity} × {item.name}
              {item.note && <span className="caption-4 block text-stone-500">{item.note}</span>}
            </span>
            <StatusBadge status={item.status} />
            {waiter && open && itemActions(item)}
          </li>
        ))}
      </ul>

      <p className="body-6">
        {order.invoice ? (
          <>
            Total with GST: <b>{rupees(order.invoice.total)}</b>
          </>
        ) : (
          <>
            Subtotal: <b>{rupees(subtotal)}</b>
          </>
        )}
      </p>

      {waiter && open && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-light" onClick={() => setPanel(panel === "add" ? null : "add")}>
            Add items
          </button>
          <button
            className="btn"
            disabled={!canBill}
            title={canBill ? "" : "Serve every item first"}
            onClick={() => setPanel(panel === "bill" ? null : "bill")}
          >
            Bill
          </button>
          {canCancel && (
            <button
              className="btn-light"
              disabled={busy}
              onClick={() =>
                confirm(`Cancel the order for table ${order.tableNumber}?`) && call("/cancel", "POST")
              }
            >
              Cancel order
            </button>
          )}
        </div>
      )}

      {open && panel === "add" && menu && (
        <ItemPicker
          menu={menu}
          label="Send to kitchen"
          busy={busy}
          onSubmit={async (items) => {
            const ok = await call("/items", "POST", { items });
            if (ok) setPanel(null);
            return ok;
          }}
        />
      )}

      {open && panel === "bill" && canBill && (
        <form onSubmit={bill} className="flex flex-col gap-2">
          <input
            className="input"
            name="customerName"
            placeholder="Customer name (optional)"
            maxLength={100}
          />
          <input className="input" name="customerEmail" type="email" placeholder="Customer email" required />
          <button className="btn" disabled={busy}>
            Finalize and email invoice
          </button>
        </form>
      )}

      {order.invoice && (
        <div className="flex flex-wrap items-center gap-2 body-6">
          <span>Email to {order.invoice.customerEmail}</span>
          <StatusBadge status={order.invoice.emailStatus} />
          <button
            className="btn-light"
            disabled={busy}
            onClick={() => run(() => download(`${url}/invoice.pdf`, `invoice-order-${order.id}.pdf`))}
          >
            Download PDF
          </button>
          {order.invoice.emailStatus !== "PENDING" && (
            <button className="btn-light" disabled={busy} onClick={() => call("/invoice/resend", "POST")}>
              Resend
            </button>
          )}
        </div>
      )}
    </article>
  );
}
