import { NextResponse } from "next/server";
import { callEmailCodes } from "@/lib/email-codes-server";
import { cleanEmail, CODE_PATTERN, EMAIL_PATTERN } from "@/lib/email-codes";

/** Recuperar contraseña. Nunca dice si el correo tiene cuenta: el backend responde igual. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = cleanEmail(body?.email);
  if (!EMAIL_PATTERN.test(email))
    return NextResponse.json({ code: "email" }, { status: 400 });

  if (body?.action !== "check" && body?.action !== "confirm") {
    const res = await callEmailCodes(request, "/auth/password-reset/request", {
      email,
    });
    return res.ok
      ? NextResponse.json({ sent: true })
      : NextResponse.json({ code: res.code }, { status: res.status });
  }

  const code = typeof body?.code === "string" ? body.code.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!CODE_PATTERN.test(code))
    return NextResponse.json({ code: "invalid" }, { status: 400 });
  if (body.action === "check") {
    const res = await callEmailCodes(request, "/auth/password-reset/check", {
      email,
      code,
    });
    return res.ok
      ? NextResponse.json({ valid: true })
      : NextResponse.json({ code: res.code }, { status: res.status });
  }
  if (password.length < 8 || password.length > 128)
    return NextResponse.json({ code: "weak" }, { status: 400 });
  const res = await callEmailCodes(request, "/auth/password-reset/confirm", {
    email,
    code,
    password,
  });
  return res.ok
    ? NextResponse.json({ reset: true })
    : NextResponse.json({ code: res.code }, { status: res.status });
}
