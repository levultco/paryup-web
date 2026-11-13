import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, backendFetch } from "@/lib/backend";

// Detalle de una entrada Fourvenues del usuario. El backend solo devuelve el QR a su titular y con
// la entrada activa; aquí no se guarda ni se cachea.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const res = await backendFetch(`/external/fourvenues/tickets/${encodeURIComponent(id)}`, { token });
    if (!res.ok) return NextResponse.json({ error: "backend" }, { status: res.status === 404 ? 404 : 502 });
    return NextResponse.json(await res.json(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "backend" }, { status: 502 });
  }
}
