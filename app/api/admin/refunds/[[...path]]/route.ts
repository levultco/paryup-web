import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import { sessionToken } from "@/lib/organizations-server";
import { resolveAdminRefundPath } from "@/lib/refunds";

async function handle(
  request: Request,
  { params }: { params: Promise<{ path?: string[] }> },
) {
  const method = request.method;
  const target = resolveAdminRefundPath(
    method,
    ((await params).path ?? []).join("/"),
  );
  if (!target)
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  const token = await sessionToken();
  if (!token)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = method === "POST" ? (await request.text()) || "{}" : undefined;
  try {
    const res = await backendFetch(
      `${target}${new URL(request.url).search}`,
      {
        method,
        token,
        ...(body
          ? { headers: { "Content-Type": "application/json" }, body }
          : {}),
      },
    );
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "connect" }, { status: 502 });
  }
}

export { handle as GET, handle as POST };
