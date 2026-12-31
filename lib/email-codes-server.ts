import { backendFetch } from "@/lib/backend";
import {
  type CodeError,
  codeErrorFrom,
  visitorIpHeaders,
} from "@/lib/email-codes";

export type CodeCall =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; code: CodeError; status: number };

/** Llamada sin sesión a las rutas de códigos por correo (`/auth/…`). */
export async function callEmailCodes(
  request: Request,
  path: string,
  payload: Record<string, string>,
): Promise<CodeCall> {
  try {
    const res = await backendFetch(path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...visitorIpHeaders(request),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data };
    return {
      ok: false,
      code: codeErrorFrom(res.status, data),
      status: res.status === 429 || res.status === 400 ? res.status : 502,
    };
  } catch {
    return { ok: false, code: "connect", status: 502 };
  }
}
