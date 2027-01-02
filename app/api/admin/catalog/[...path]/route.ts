import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend";
import { sessionToken } from "@/lib/organizations-server";

// Organizaciones y recintos (solo administradores; el backend vuelve a exigir el rol).
const ALLOWED: { method: string; pattern: RegExp }[] = [
  { method: "GET", pattern: /^organizations$/ },
  { method: "PATCH", pattern: /^organizations\/[\w-]+\/type$/ },
  { method: "GET", pattern: /^venues(\/duplicates)?$/ },
  { method: "PATCH", pattern: /^venues\/[\w-]+$/ },
  { method: "POST", pattern: /^venues\/[\w-]+\/merge$/ },
];

async function handle(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const relative = (await params).path.join("/");
  const { method } = request;
  if (!ALLOWED.some((a) => a.method === method && a.pattern.test(relative)))
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  const token = await sessionToken();
  if (!token)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    const res = await backendFetch(
      `/admin/${relative}${new URL(request.url).search}`,
      {
        method,
        token,
        ...(method === "GET"
          ? {}
          : {
              headers: { "Content-Type": "application/json" },
              body: (await request.text()) || "{}",
            }),
      },
    );
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "connect" }, { status: 502 });
  }
}

export { handle as GET, handle as PATCH, handle as POST };
