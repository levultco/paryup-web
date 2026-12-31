export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const CODE_PATTERN = /^\d{6}$/;

export const cleanEmail = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

export type CodeError =
  "wait" | "expired" | "attempts" | "invalid" | "generic" | "connect";

/** El backend limita los códigos por IP: sin esto contaría la de este servidor para todo el mundo. */
export function visitorIpHeaders(request: Request): Record<string, string> {
  const ip = request.headers.get("cf-connecting-ip")?.trim();
  return ip ? { "X-Forwarded-For": ip } : {};
}

/** Traduce la respuesta del backend a los códigos que sabe explicar la web. */
export function codeErrorFrom(status: number, body: unknown): CodeError {
  if (status === 429) return "wait";
  if (status !== 400) return "generic";
  const text = JSON.stringify(body ?? {}).toLowerCase();
  if (text.includes("expirado")) return "expired";
  if (text.includes("intentos")) return "attempts";
  return "invalid";
}
