import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import { resolveMembership, sessionToken } from "@/lib/organizations-server";
import { resolveRefundPath } from "@/lib/refunds";
import { stripEmails } from "@/lib/reserved";

async function handle(
  request: Request,
  { params }: { params: Promise<{ slug: string; path?: string[] }> },
) {
  const { slug, path } = await params;
  const method = request.method;
  const target = resolveRefundPath(method, (path ?? []).join("/"));
  if (!target)
    return NextResponse.json({ error: "not_found" }, { status: 404 });

  const token = await sessionToken();
  if (!token)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const resolved = await resolveMembership(token, slug);
  if (resolved.status !== 200) {
    return NextResponse.json({ error: "failed" }, { status: resolved.status });
  }

  const body = method === "POST" ? (await request.text()) || "{}" : undefined;
  try {
    const res = await backendFetch(`${target}${new URL(request.url).search}`, {
      method,
      token,
      headers: {
        "X-Org-Context": resolved.membership.organizationId,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body } : {}),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(stripEmails(data), { status: res.status });
  } catch {
    return NextResponse.json({ error: "connect" }, { status: 502 });
  }
}

export { handle as GET, handle as POST };
