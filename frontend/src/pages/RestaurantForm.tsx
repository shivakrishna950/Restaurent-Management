import type { FormEvent } from "react";
import { notify } from "../components/Toaster";
import { api } from "../lib/api";
import { useAction } from "../lib/hooks";
import type { Restaurant } from "../lib/types";

// Creates a restaurant, or edits the one passed in.
export function RestaurantForm({
  restaurant,
  onSaved,
}: {
  restaurant?: Restaurant;
  onSaved: (saved: Restaurant) => void;
}) {
  const { busy, run } = useAction();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const body = {
      name: fields.get("name"),
      address: fields.get("address"),
      taxRatePercent: Number(fields.get("taxRatePercent")),
    };
    run(async () => {
      const saved = await api<Restaurant>(
        restaurant ? `/restaurants/${restaurant.id}` : "/restaurants",
        restaurant ? "PUT" : "POST",
        body,
      );
      notify("Saved");
      onSaved(saved);
    });
  };

  return (
    <form onSubmit={submit} className="card flex max-w-md flex-col gap-2">
      <h2 className="font-semibold">{restaurant ? "Restaurant settings" : "Create your restaurant"}</h2>
      <input
        className="input"
        name="name"
        placeholder="Restaurant name"
        defaultValue={restaurant?.name}
        required
      />
      <input
        className="input"
        name="address"
        placeholder="Address"
        defaultValue={restaurant?.address}
        required
      />
      <label className="text-sm">
        GST %
        <input
          className="input"
          name="taxRatePercent"
          type="number"
          min={0}
          max={100}
          step="0.01"
          defaultValue={restaurant ? Number(restaurant.taxRatePercent) : 5}
          required
        />
      </label>
      <button className="btn" disabled={busy}>
        Save
      </button>
    </form>
  );
}
