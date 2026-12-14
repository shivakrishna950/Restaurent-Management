// sessionStorage keeps a separate login per tab, so you can open the manager,
// waiter and chef screens side by side while testing.
export const tokenStore = {
  get: () => sessionStorage.getItem("token"),
  set: (token: string) => sessionStorage.setItem("token", token),
  clear: () => sessionStorage.removeItem("token"),
};

async function send(path: string, method: string, body?: unknown) {
  const token = tokenStore.get();
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.ok) return res;

  // An expired or revoked session sends the user back to the login screen.
  if (res.status === 401 && token && path !== "/auth/login") {
    tokenStore.clear();
    location.assign("/login");
  }
  const data = await res.json().catch(() => null);
  throw new Error(data?.message ?? "Could not reach the server");
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await send(path, method, body);
  return res.status === 204 ? (undefined as T) : res.json();
}

export async function download(path: string, filename: string) {
  const blob = await (await send(path, "GET")).blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export const rupees = (value: string | number) => `₹${Number(value).toFixed(2)}`;
