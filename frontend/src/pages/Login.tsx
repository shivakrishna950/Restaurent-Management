import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Logo } from "../components/Logo";
import { api, tokenStore } from "../lib/api";
import type { User } from "../lib/types";

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const signUp = useLocation().pathname === "/signup";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    api<{ token: string; user: User }>(`/auth/${signUp ? "register" : "login"}`, "POST", form)
      .then((res) => {
        tokenStore.set(res.token);
        onLogin(res.user);
      })
      .catch((e: Error) => {
        setError(e.message);
        setBusy(false);
      });
  };

  return (
    <main className="mx-auto flex max-w-sm flex-col items-center gap-6 px-4 py-16">
      <Logo />
      <form key={String(signUp)} onSubmit={submit} className="card flex w-full flex-col gap-3">
        <h1 className="heading-6">{signUp ? "Create a manager account" : "Sign in"}</h1>
        {signUp && (
          <input className="input" name="name" placeholder="Your name" aria-label="Your name" required />
        )}
        <input className="input" name="email" type="email" placeholder="Email" aria-label="Email" required />
        <input
          className="input"
          name="password"
          type="password"
          placeholder={signUp ? "Password, 8 characters or more" : "Password"}
          aria-label="Password"
          minLength={signUp ? 8 : 1}
          required
        />
        {error && (
          <p role="alert" className="body-6 text-red-700">
            {error}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {busy ? "Please wait…" : signUp ? "Create account" : "Sign in"}
        </button>
        <Link
          to={signUp ? "/login" : "/signup"}
          className="link body-6 text-center"
          onClick={() => setError("")}
        >
          {signUp ? "I already have an account" : "New restaurant? Create a manager account"}
        </Link>
        {!signUp && (
          <p className="caption-2 text-stone-600">Waiters and chefs: your manager creates your login.</p>
        )}
      </form>
    </main>
  );
}
