import { NextResponse } from "next/server";
import { callEmailCodes } from "@/lib/email-codes-server";
import { cleanEmail, EMAIL_PATTERN } from "@/lib/email-codes";

/** Primer paso del registro: envía el código. La cuenta se crea en `/register`, con el código. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = cleanEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!EMAIL_PATTERN.test(email))
    return NextResponse.json({ code: "email" }, { status: 400 });
  if (password.length < 8 || password.length > 128)
    return NextResponse.json({ code: "weak" }, { status: 400 });

  const res = await callEmailCodes(request, "/auth/send-email-verification", {
    email,
  });
  if (!res.ok)
    return NextResponse.json({ code: res.code }, { status: res.status });
  if (res.data.alreadyVerified)
    return NextResponse.json({ code: "exists" }, { status: 409 });
  return NextResponse.json({ sent: true });
}
