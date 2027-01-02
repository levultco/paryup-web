import { backendFetch } from "@/lib/backend";
import { COMPANY } from "@/lib/legal/company";
import { sendAccessRequest, type AccessRequest } from "@/lib/mailer";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TYPES = ["CLUB", "PROMOTER"] as const;
const SYSTEMS = ["none", "fourvenues", "other"] as const;

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  // Campo trampa: un humano no lo ve ni lo rellena.
  if (typeof body.website === "string" && body.website.length > 0) {
    return Response.json({ ok: true });
  }

  const data: AccessRequest = {
    name: text(body.name, 80),
    email: text(body.email, 254).toLowerCase(),
    venue: text(body.venue, 100),
    city: text(body.city, 60),
    system: SYSTEMS.includes(body.system as AccessRequest["system"])
      ? (body.system as AccessRequest["system"])
      : "none",
    type: body.type === "PROMOTER" ? "PROMOTER" : "CLUB",
    wantsFourvenues:
      body.system === "fourvenues" && body.wantsFourvenues === true,
    phone: text(body.phone, 30),
    message: text(body.message, 1000),
  };

  const invalid: string[] = [];
  if (!data.name) invalid.push("name");
  if (!EMAIL_RE.test(data.email)) invalid.push("email");
  if (!TYPES.includes(body.type as AccessRequest["type"]))
    invalid.push("type");
  if (!data.venue) invalid.push("venue");
  if (!data.city) invalid.push("city");
  if (!SYSTEMS.includes(body.system as AccessRequest["system"]))
    invalid.push("system");
  if (invalid.length > 0) {
    return Response.json(
      { error: "invalid", fields: invalid },
      { status: 400 },
    );
  }

  // 1) Se guarda en el backend (embudo de altas, visible en administración).
  let stored = false;
  try {
    const res = await backendFetch("/backstage-leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        venue: data.venue,
        city: data.city,
        system: data.system.toUpperCase(),
        organizationType: data.type,
        wantsFourvenues: data.wantsFourvenues,
        ...(data.phone ? { phone: data.phone } : {}),
        ...(data.message ? { message: data.message } : {}),
      }),
    });
    if (res.status === 429) {
      return Response.json({ error: "rate_limited" }, { status: 429 });
    }
    stored = res.ok;
    if (!res.ok) console.error("Backstage: no se guardó la solicitud", res.status);
  } catch (error) {
    console.error("Backstage: error al guardar la solicitud", error);
  }

  // 2) Aviso al equipo por correo. Si ya se guardó, un fallo del correo no pierde la solicitud.
  try {
    const sent = await sendAccessRequest(data, COMPANY.email);
    if (!sent && !stored)
      return Response.json({ error: "server_misconfigured" }, { status: 500 });
  } catch (error) {
    console.error("Backstage: error al enviar la solicitud", error);
    if (!stored) return Response.json({ error: "send_failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}
