import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, NavLink, Route, Routes } from "react-router-dom";
import { Logo } from "./components/Logo";
import { Toaster, notify } from "./components/Toaster";
import { api, tokenStore } from "./lib/api";
import type { Restaurant, User } from "./lib/types";
import { Landing } from "./pages/Landing";
import { Legal } from "./pages/Legal";
import { Kitchen } from "./pages/Kitchen";
import { Login } from "./pages/Login";
import { MenuManager } from "./pages/MenuManager";
import { NotFound } from "./pages/NotFound";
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
      <Routes>
        <Route path="/privacy" element={<Legal type="privacy" />} />
        <Route path="/terms" element={<Legal type="terms" />} />
        <Route
          path="*"
          element={checking ? <Loading /> : user ? <Workspace user={user} /> : <Visitor onLogin={setUser} />}
        />
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

function Loading() {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 p-4 md:grid-cols-3" role="status" aria-label="Loading">
      <div className="skeleton h-48" />
      <div className="skeleton h-48" />
      <div className="skeleton h-48" />
    </div>
  );
}

// Screens for someone who is not signed in.
function Visitor({ onLogin }: { onLogin: (user: User) => void }) {
  const login = <Login onLogin={onLogin} />;
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={login} />
      <Route path="/signup" element={login} />
      {appPaths.map((path) => (
        <Route key={path} path={path} element={<Navigate to="/login" replace />} />
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const appPaths = ["/menu", "/staff", "/orders", "/settings", "/kitchen"];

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
      <header className="card sticky top-3 z-40 mb-6 flex flex-wrap items-center gap-3 bg-white/80 py-3 backdrop-blur-md">
        {user.role === "MANAGER" && restaurants && restaurants.length > 1 ? (
          <select
            className="input title-3 w-auto"
            aria-label="Restaurant"
            value={current?.id}
            onChange={(e) => setSelected(Number(e.target.value))}
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        ) : current ? (
          <strong className="title-2">{current.name}</strong>
        ) : (
          <Logo />
        )}
        <nav className="flex flex-wrap gap-2">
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
        <span className="caption-2 ml-auto text-stone-600">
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
        <Loading />
      ) : !current ? (
        user.role === "MANAGER" ? (
          <RestaurantForm onSaved={saved} />
        ) : (
          <p>You aren’t assigned to a restaurant.</p>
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
          {["/", "/login", "/signup", ...appPaths].map((path) => (
            <Route key={path} path={path} element={<Navigate to={`/${links[0][0]}`} replace />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      )}
    </div>
  );
}
