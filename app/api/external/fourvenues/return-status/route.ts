import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";

const ID = /^[\w-]{1,64}$/;
const TOKEN = /^[\w-]{16,100}$/;

// Estado mínimo de una compra Fourvenues para la página de vuelta (sin sesión). El token va en el
// cuerpo (no en la URL de esta ruta) y el backend solo guarda su hash. Nunca se cachea.
export async function POST(req: Request) {
  let body: { o?: unknown; t?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const o = typeof body.o === "string" && ID.test(body.o) ? body.o : null;
  const t = typeof body.t === "string" && TOKEN.test(body.t) ? body.t : null;
  if (!o || !t) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  try {
    const res = await backendFetch(
      `/fourvenues/checkout/return-status/${encodeURIComponent(o)}?t=${encodeURIComponent(t)}`,
    );
    if (!res.ok) return NextResponse.json({ error: "not_found" }, { status: res.status === 404 ? 404 : 502 });
    const data = (await res.json()) as { status?: string };
    return NextResponse.json({ status: data.status ?? "PROCESSING" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "backend" }, { status: 502 });
  }
}
