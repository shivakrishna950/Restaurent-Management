import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { rupees } from "../lib/api";
import type { Menu } from "../lib/types";

export type CartLine = { menuItemId: number; quantity: number; note?: string };

// The menu with +/− buttons. Used for new orders and for adding to an order.
export function ItemPicker({
  menu,
  label,
  busy,
  onSubmit,
}: {
  menu: Menu;
  label: string;
  busy: boolean;
  onSubmit: (lines: CartLine[]) => Promise<boolean>;
}) {
  const [cart, setCart] = useState<Record<number, { quantity: number; note: string }>>({});

  const change = (id: number, delta: number) =>
    setCart((current) => {
      const quantity = Math.min(100, Math.max(0, (current[id]?.quantity ?? 0) + delta));
      return { ...current, [id]: { note: current[id]?.note ?? "", quantity } };
    });

  // Items that became unavailable while picking are left out.
  const lines = menu.items
    .filter((i) => i.available && cart[i.id]?.quantity)
    .map((i) => ({ menuItemId: i.id, quantity: cart[i.id]!.quantity, note: cart[i.id]!.note || undefined }));
  const total = lines.reduce(
    (sum, l) => sum + l.quantity * Number(menu.items.find((i) => i.id === l.menuItemId)!.price),
    0,
  );

  const groups = [...menu.categories, { id: null, name: "Other" }]
    .map((c) => ({ ...c, items: menu.items.filter((i) => i.categoryId === c.id) }))
    .filter((c) => c.items.length);

  return (
    <div className="flex flex-col gap-3">
      {groups.map((group) => (
        <div key={group.name}>
          <h4 className="title-4 mb-2 text-stone-500">{group.name}</h4>
          {group.items.map((item) => (
            <div key={item.id} className="row mb-2">
              <div className="flex items-center gap-2">
                <span className={`flex-1 ${item.available ? "" : "text-stone-400 line-through"}`}>
                  {item.name}
                </span>
                <span className="text-sm">{rupees(item.price)}</span>
                <button
                  className="btn-light"
                  aria-label={`Remove ${item.name}`}
                  disabled={!cart[item.id]?.quantity}
                  onClick={() => change(item.id, -1)}
                >
                  <MinusIcon aria-hidden />
                </button>
                <span className="w-6 text-center text-sm">{cart[item.id]?.quantity ?? 0}</span>
                <button
                  className="btn-light"
                  aria-label={`Add ${item.name}`}
                  disabled={!item.available}
                  onClick={() => change(item.id, 1)}
                >
                  <PlusIcon aria-hidden />
                </button>
              </div>
              {!!cart[item.id]?.quantity && (
                <input
                  className="input mt-2"
                  placeholder="Note for the chef (optional)"
                  maxLength={200}
                  value={cart[item.id]!.note}
                  onChange={(e) =>
                    setCart({ ...cart, [item.id]: { ...cart[item.id]!, note: e.target.value } })
                  }
                />
              )}
            </div>
          ))}
        </div>
      ))}
      {!menu.items.length && (
        <p className="text-sm text-stone-500">The manager hasn't added any menu items yet.</p>
      )}
      <button
        className="btn"
        disabled={busy || !lines.length}
        onClick={async () => (await onSubmit(lines)) && setCart({})}
      >
        {label}
        {lines.length > 0 && ` · ${rupees(total)}`}
      </button>
    </div>
  );
}
