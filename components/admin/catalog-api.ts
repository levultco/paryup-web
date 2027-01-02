import { notify } from "@/lib/toast";

/** Llama a la API de organizaciones y recintos; si falla, avisa con el motivo y devuelve null. */
export async function catalogFetch<T>(
  path: string,
  init?: { method: "PATCH" | "POST"; body: unknown },
): Promise<T | null> {
  const res = await fetch(`/api/admin/catalog/${path}`, {
    ...(init
      ? {
          method: init.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(init.body),
        }
      : {}),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (res?.ok) return data as T;
  if (init)
    notify(
      "error",
      typeof data?.code === "string" && typeof data?.message === "string"
        ? data.message
        : "No se pudo guardar",
    );
  return null;
}
