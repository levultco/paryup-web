import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FriendInvite } from "@/components/friends/FriendInvite";
import { API_URL } from "@/lib/backend";

// Enlace personal de la app. Quien ya la tiene nunca llega aquí: el sistema la abre directamente.
export const metadata: Metadata = {
  title: "Te invitan a ParyUp",
  description: "Abre el enlace en ParyUp para ver su perfil.",
  robots: { index: false, follow: false },
};

type Inviter = { id: string; name: string; image: string | null };

async function getInviter(code: string): Promise<Inviter | null> {
  if (!/^[\w-]{8,32}$/.test(code)) return null;
  try {
    const res = await fetch(`${API_URL}/friend-finder/link/${code}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return ((await res.json()) as { user: Inviter }).user;
  } catch {
    return null;
  }
}

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ invite?: string | string[] }>;
};

async function Invite({ params, searchParams }: Props) {
  const [{ code }, { invite }] = await Promise.all([params, searchParams]);
  const inviter = await getInviter(code);
  if (!inviter) notFound();
  return (
    <FriendInvite
      code={code}
      id={inviter.id}
      // Solo el nombre de pila: el enlace puede acabar en manos de cualquiera.
      name={inviter.name.trim().split(/\s+/)[0] || "ParyUp"}
      image={inviter.image}
      inviteCode={
        typeof invite === "string" && /^[A-Za-z0-9]{8}$/.test(invite)
          ? invite.toUpperCase()
          : null
      }
      waitlist={process.env.WAITLIST_MODE === "true"}
    />
  );
}

export default function FriendLinkPage(props: Props) {
  return (
    <Suspense fallback={<main className="min-h-dvh" />}>
      <Invite {...props} />
    </Suspense>
  );
}
