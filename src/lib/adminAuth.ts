/**
 * The browser's side of the admin sign-in. It only asks: the server decides,
 * and the session lives in a cookie that scripts can't read.
 */
const call = (method: string, body?: object) =>
  fetch("/api/admin/session", {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body && JSON.stringify(body),
  });

/** Null when signed in, otherwise what went wrong. */
export async function signIn(name: string, password: string, code: string): Promise<string | null> {
  try {
    const res = await call("POST", { name, password, code });
    if (res.ok) return null;
    const { error } = (await res.json()) as { error?: string };
    return error ?? "Sign-in didn't work. Try again.";
  } catch {
    return "Couldn't reach the server. Try again.";
  }
}

/**
 * Is the session still going? `active` also keeps it going.
 * A lost connection doesn't count as signed out.
 */
export async function stillSignedIn(active: boolean): Promise<boolean> {
  try {
    const res = await call(active ? "PUT" : "GET");
    if (res.status === 401) return false;
    return res.ok ? ((await res.json()) as { unlocked: boolean }).unlocked : true;
  } catch {
    return true;
  }
}

export async function signOut(): Promise<boolean> {
  try {
    return (await call("DELETE")).ok;
  } catch {
    return false;
  }
}
