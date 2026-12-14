import type { FormEvent } from "react";
import { api } from "../lib/api";
import { useAction, useData } from "../lib/hooks";
import type { Staff } from "../lib/types";

export function StaffManager({ restaurantId }: { restaurantId: number }) {
  const base = `/restaurants/${restaurantId}/staff`;
  const { data: staff, reload } = useData<Staff[]>(base);
  const { busy, run } = useAction();

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const ok = await run(async () => {
      await api(base, "POST", Object.fromEntries(new FormData(form)));
      await reload();
    });
    if (ok) form.reset();
  };

  return (
    <div className="grid items-start gap-4 md:grid-cols-[20rem_1fr]">
      <form onSubmit={add} className="card flex flex-col gap-2">
        <h2 className="font-semibold">Add staff</h2>
        <input className="input" name="name" placeholder="Name" required />
        <input className="input" name="email" type="email" placeholder="Email" required />
        <input
          className="input"
          name="password"
          type="password"
          placeholder="Temporary password (8+ characters)"
          minLength={8}
          required
          autoComplete="new-password"
        />
        <select className="input" name="role">
          <option value="WAITER">Waiter</option>
          <option value="CHEF">Chef</option>
        </select>
        <button className="btn" disabled={busy}>
          Add
        </button>
      </form>

      <div className="card">
        {staff && !staff.length && <p className="text-stone-500">No staff yet.</p>}
        {staff?.map((member) => (
          <div key={member.id} className="flex items-center gap-2 border-b border-stone-100 py-2">
            <div className="flex-1">
              <p className="font-medium">
                {member.name} <span className="text-xs text-stone-500">{member.role.toLowerCase()}</span>
              </p>
              <p className="text-sm text-stone-500">{member.email}</p>
            </div>
            <button
              className="btn-light"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api(`${base}/${member.id}`, "PATCH", { active: !member.active });
                  await reload();
                })
              }
            >
              {member.active ? "Deactivate" : "Activate"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
