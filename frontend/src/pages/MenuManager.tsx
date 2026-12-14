import { useState, type FormEvent } from "react";
import { api, rupees } from "../lib/api";
import { useAction, useData } from "../lib/hooks";
import type { Menu, MenuItem } from "../lib/types";

export function MenuManager({ restaurantId }: { restaurantId: number }) {
  const base = `/restaurants/${restaurantId}/menu`;
  const { data: menu, reload } = useData<Menu>(base);
  const { busy, run } = useAction();
  const [editing, setEditing] = useState<MenuItem | null>(null);

  const change = (path: string, method: string, body?: unknown) =>
    run(async () => {
      await api(`${base}${path}`, method, body);
      await reload();
    });

  const addCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (await change("/categories", "POST", Object.fromEntries(new FormData(form)))) form.reset();
  };

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = {
      name: fields.get("name"),
      price: Number(fields.get("price")),
      description: fields.get("description") || null,
      categoryId: Number(fields.get("categoryId")) || null,
    };
    const ok = editing
      ? await change(`/items/${editing.id}`, "PATCH", body)
      : await change("/items", "POST", body);
    if (ok) {
      setEditing(null);
      form.reset();
    }
  };

  if (!menu) return <div className="skeleton h-48" role="status" aria-label="Loading menu" />;
  const categoryName = (id: number | null) => menu.categories.find((c) => c.id === id)?.name ?? "Other";

  return (
    <div className="grid items-start gap-4 md:grid-cols-[20rem_1fr]">
      <div className="flex flex-col gap-4">
        {/* key resets the fields when switching which item is edited */}
        <form key={editing?.id ?? "new"} onSubmit={saveItem} className="card flex flex-col gap-2">
          <h2 className="title-2">{editing ? `Edit ${editing.name}` : "Add a menu item"}</h2>
          <input
            className="input"
            name="name"
            placeholder="Name"
            defaultValue={editing?.name}
            required
            maxLength={100}
          />
          <input
            className="input"
            name="price"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Price (₹)"
            defaultValue={editing?.price}
            required
          />
          <select className="input" name="categoryId" defaultValue={editing?.categoryId ?? ""}>
            <option value="">No category</option>
            {menu.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            className="input"
            name="description"
            placeholder="Description (optional)"
            defaultValue={editing?.description ?? ""}
            maxLength={500}
          />
          <button className="btn" disabled={busy}>
            {editing ? "Save changes" : "Add item"}
          </button>
          {editing && (
            <button type="button" className="btn-light" onClick={() => setEditing(null)}>
              Stop editing
            </button>
          )}
        </form>

        <div className="card flex flex-col gap-2">
          <h2 className="title-2">Categories</h2>
          {menu.categories.map((c) => (
            <div key={c.id} className="flex items-center justify-between">
              <span>{c.name}</span>
              <button
                className="btn-light"
                disabled={busy}
                onClick={() =>
                  confirm(`Delete category ${c.name}? Its items are kept.`) &&
                  change(`/categories/${c.id}`, "DELETE")
                }
              >
                Delete
              </button>
            </div>
          ))}
          <form onSubmit={addCategory} className="flex gap-2">
            <input className="input" name="name" placeholder="New category" required maxLength={50} />
            <button className="btn" disabled={busy}>
              Add
            </button>
          </form>
        </div>
      </div>

      <div className="card flex flex-col gap-2">
        {!menu.items.length && <p className="text-stone-500">No items yet.</p>}
        {menu.items.map((item) => (
          <div key={item.id} className="row flex flex-wrap items-center gap-2">
            <div className="flex-1">
              <p className="title-3">{item.name}</p>
              <p className="caption-4 text-stone-500">
                {categoryName(item.categoryId)}
                {item.description && ` · ${item.description}`}
              </p>
            </div>
            <span>{rupees(item.price)}</span>
            <label className="flex items-center body-6 gap-2">
              <input
                type="checkbox"
                checked={item.available}
                disabled={busy}
                onChange={(e) => change(`/items/${item.id}`, "PATCH", { available: e.target.checked })}
              />
              Available
            </label>
            <button className="btn-light" onClick={() => setEditing(item)}>
              Edit
            </button>
            <button
              className="btn-light"
              disabled={busy}
              onClick={() =>
                confirm(`Remove ${item.name} from the menu?`) && change(`/items/${item.id}`, "DELETE")
              }
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
