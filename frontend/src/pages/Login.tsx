import { useState, type FormEvent } from "react";
import { api, tokenStore } from "../lib/api";
import { useAction } from "../lib/hooks";
import type { User } from "../lib/types";

export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [signUp, setSignUp] = useState(false);
  const { busy, run } = useAction();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      const res = await api<{ token: string; user: User }>(
        `/auth/${signUp ? "register" : "login"}`,
        "POST",
        form,
      );
      tokenStore.set(res.token);
      onLogin(res.user);
    });
  };

  return (
    <main className="mx-auto mt-20 max-w-sm px-4">
      <form onSubmit={submit} className="card flex flex-col gap-3">
        <h1 className="text-xl font-semibold">{signUp ? "Create a manager account" : "Sign in"}</h1>
        {signUp && <input className="input" name="name" placeholder="Your name" required />}
        <input className="input" name="email" type="email" placeholder="Email" required />
        <input
          className="input"
          name="password"
          type="password"
          placeholder="Password"
          minLength={signUp ? 8 : 1}
          required
        />
        <button className="btn" disabled={busy}>
          {signUp ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          className="cursor-pointer text-sm text-amber-800 underline"
          onClick={() => setSignUp(!signUp)}
        >
          {signUp ? "I already have an account" : "New restaurant? Create a manager account"}
        </button>
        {!signUp && (
          <p className="text-xs text-stone-500">Waiters and chefs: your manager creates your login.</p>
        )}
      </form>
    </main>
  );
}
