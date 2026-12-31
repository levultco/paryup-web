import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import { sessionToken } from "@/lib/organizations-server";

const ID = /^[\w-]{1,64}$/;

/** Foto privada de una denuncia. El backend exige ser administrador y haber abierto esa denuncia. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ report: string; photo: string }> },
) {
  const { report, photo } = await params;
  if (!ID.test(report) || !ID.test(photo))
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  const token = await sessionToken();
  if (!token)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const res = await backendFetch(
      `/admin/reports/${report}/photos/${photo}`,
      { token },
    );
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/"))
      return NextResponse.json(
        { error: "not_found" },
        { status: res.ok ? 502 : res.status },
      );
    return new Response(res.body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "connect" }, { status: 502 });
  }
}
