import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, NavLink, Route, Routes } from "react-router-dom";
import { Toaster, notify } from "./components/Toaster";
import { api, tokenStore } from "./lib/api";
import type { Restaurant, User } from "./lib/types";
import { Kitchen } from "./pages/Kitchen";
import { Login } from "./pages/Login";
import { MenuManager } from "./pages/MenuManager";
import { Orders } from "./pages/Orders";
import { RestaurantForm } from "./pages/RestaurantForm";
import { StaffManager } from "./pages/StaffManager";

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(!!tokenStore.get());

  useEffect(() => {
    if (!tokenStore.get()) return;
    api<{ user: User }>("/auth/me")
      .then((res) => setUser(res.user))
      .catch((error) => notify(error.message))
      .finally(() => setChecking(false));
  }, []);

  return (
    <BrowserRouter>
      {checking ? (
        <p className="p-6">Loading…</p>
      ) : user ? (
        <Workspace user={user} />
      ) : (
        <Login onLogin={setUser} />
      )}
      <Toaster />
    </BrowserRouter>
  );
}

// Which screens each role gets. The server enforces the same rules.
const pages = {
  MANAGER: [
    ["menu", "Menu"],
    ["staff", "Staff"],
    ["orders", "Orders"],
    ["settings", "Settings"],
  ],
  WAITER: [["orders", "Orders"]],
  CHEF: [["kitchen", "Kitchen"]],
} as const;

function Workspace({ user }: { user: User }) {
  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api<Restaurant[]>("/restaurants")
      .then(setRestaurants)
      .catch((e) => notify(e.message));
  }, []);

  const logout = () => {
    tokenStore.clear();
    location.assign("/");
  };
  const saved = (restaurant: Restaurant) => {
    setRestaurants((list) =>
      [...(list ?? []).filter((r) => r.id !== restaurant.id), restaurant].sort((a, b) => a.id - b.id),
    );
    setSelected(restaurant.id);
    setAdding(false);
  };

  const current = restaurants?.find((r) => r.id === selected) ?? restaurants?.[0];
  const links = pages[user.role];

  return (
    <div className="mx-auto max-w-6xl p-4">
      <header className="mb-4 flex flex-wrap items-center gap-3 border-b border-stone-300 pb-3">
        {user.role === "MANAGER" && restaurants && restaurants.length > 1 ? (
          <select
            className="input w-auto font-semibold"
            value={current?.id}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        ) : (
          <strong className="text-lg">{current?.name ?? "Restaurant Management"}</strong>
        )}
        <nav className="flex gap-1">
          {current &&
            links.map(([path, label]) => (
              <NavLink
                key={path}
                to={`/${path}`}
                className={({ isActive }) => (isActive ? "btn" : "btn-light")}
              >
                {label}
              </NavLink>
            ))}
        </nav>
        <span className="ml-auto text-sm text-stone-600">
          {user.name} · {user.role.toLowerCase()}
        </span>
        {user.role === "MANAGER" && current && (
          <button className="btn-light" onClick={() => setAdding(!adding)}>
            {adding ? "Close" : "Add restaurant"}
          </button>
        )}
        <button className="btn-light" onClick={logout}>
          Log out
        </button>
      </header>

      {!restaurants ? (
        <p>Loading…</p>
      ) : !current ? (
        user.role === "MANAGER" ? (
          <RestaurantForm onSaved={saved} />
        ) : (
          <p>You aren't assigned to a restaurant.</p>
        )
      ) : adding ? (
        <RestaurantForm onSaved={saved} />
      ) : (
        // key: start each screen fresh when the manager switches restaurant
        <Routes key={current.id}>
          {user.role === "MANAGER" && (
            <>
              <Route path="/menu" element={<MenuManager restaurantId={current.id} />} />
              <Route path="/staff" element={<StaffManager restaurantId={current.id} />} />
              <Route path="/settings" element={<RestaurantForm restaurant={current} onSaved={saved} />} />
            </>
          )}
          {user.role !== "CHEF" && (
            <Route path="/orders" element={<Orders restaurantId={current.id} role={user.role} />} />
          )}
          {user.role === "CHEF" && <Route path="/kitchen" element={<Kitchen restaurantId={current.id} />} />}
          <Route path="*" element={<Navigate to={`/${links[0][0]}`} replace />} />
        </Routes>
      )}
    </div>
  );
}
