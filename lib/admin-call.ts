export type AdminCall = <T>(
  path: string,
  init?: { method?: string; body?: unknown },
) => Promise<{ ok: boolean; status: number; data: T | null }>;

export function adminCall(base: string): AdminCall {
  return async (path, init) => {
    try {
      const res = await fetch(`${base}${path}`, {
        method: init?.method ?? "GET",
        ...(init?.body !== undefined
          ? {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(init.body),
            }
          : {}),
      });
      const data = await res.json().catch(() => null);
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: null };
    }
  };
}
