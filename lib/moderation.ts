export type ReportStatus = "PENDING" | "IN_REVIEW" | "RESOLVED" | "DISMISSED";

export type ReportSummary = {
  id: string;
  targetType: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
  reviewedAt: string | null;
};

export type ReportPerson = {
  id: string;
  name: string | null;
  nickname: string | null;
  image: string | null;
};

export type ReportPhoto = {
  kind: "MESSAGE" | "AVATAR" | "BANNER" | "CONNECTION" | "GROUP";
  id: string | null;
  url: string | null;
};

export type ReportAccount = {
  id: string;
  admin: boolean;
  suspendedAt: string | null;
  upcomingTickets: number;
  organizations: number;
};

export type SuspendedAccount = ReportPerson & {
  suspendedAt: string;
  reason: string | null;
};

export type ReportDetail = ReportSummary & {
  photos: ReportPhoto[];
  account: ReportAccount | null;
  messageRemoved: boolean;
  description: string | null;
  label: string | null;
  message: {
    type: string | null;
    content: string | null;
    sentAt: string | null;
    mediaUrl: string | null;
  } | null;
  eventId: string | null;
  reporter: ReportPerson | null;
  reportedUser: ReportPerson | null;
  reportsAgainst: number;
};

export type SupportMessage = {
  id: string;
  category: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  appVersion: string | null;
  platform: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    email: string;
  };
};

export type Page<T> = { items: T[]; nextCursor: string | null };

export const MIN_ACCESS_REASON = 10;

export const REPORT_TARGET: Record<string, string> = {
  USER: "Persona",
  MESSAGE: "Mensaje",
  CONVERSATION: "Conversación",
  EVENT: "Evento",
};

export const REPORT_REASON: Record<string, string> = {
  SPAM: "Spam",
  HARASSMENT: "Acoso",
  INAPPROPRIATE_CONTENT: "Contenido inapropiado",
  IMPERSONATION: "Suplantación de identidad",
  SCAM: "Estafa",
  OTHER: "Otro",
  EVENT_FAKE: "Evento falso",
  EVENT_MISLEADING: "Información engañosa",
  EVENT_SAFETY: "Riesgo para la seguridad",
};

export const REPORT_STATUS: Record<ReportStatus, string> = {
  PENDING: "Pendiente",
  IN_REVIEW: "En revisión",
  RESOLVED: "Resuelta",
  DISMISSED: "Desestimada",
};

export const SUPPORT_CATEGORY: Record<string, string> = {
  TICKETS: "Entradas",
  PAYMENTS: "Pagos y reembolsos",
  EVENT: "Evento",
  ACCOUNT: "Cuenta",
  BUG: "Fallo en la app",
  OTHER: "Otro",
};

export const PHOTO_KIND: Record<ReportPhoto["kind"], string> = {
  MESSAGE: "Foto del mensaje",
  AVATAR: "Foto de perfil",
  BANNER: "Portada del perfil",
  CONNECTION: "Foto de Conexiones",
  GROUP: "Foto del grupo",
};

/** Las fotos de chat son privadas: pasan por nuestra ruta, que exige administrador. */
export const reportPhotoUrl = (reportId: string, photo: ReportPhoto) =>
  photo.url ?? `/api/admin/moderation-photo/${reportId}/${photo.id}`;

/** Lo que conviene saber antes de dejar a alguien fuera. */
export function suspensionWarnings(account: ReportAccount) {
  const { upcomingTickets: tickets, organizations } = account;
  return [
    tickets
      ? `Tiene ${tickets === 1 ? "1 entrada" : `${tickets} entradas`} para próximos eventos y no podrá abrirlas en la app.`
      : null,
    organizations
      ? `Es dueño de ${organizations === 1 ? "1 organización" : `${organizations} organizaciones`} y no podrá gestionarla${organizations === 1 ? "" : "s"}.`
      : null,
  ].filter((text): text is string => text !== null);
}

const MESSAGE_TYPE: Record<string, string> = {
  VIDEO: "Vídeo. No se puede ver desde aquí.",
  GIF: "GIF",
  STICKER: "Sticker",
  QUICK_REACTION: "Reacción rápida",
  LOCATION: "Ubicación compartida",
  LIVE_LOCATION: "Ubicación en directo",
};

export const messageTypeNote = (type: string | null) =>
  type ? (MESSAGE_TYPE[type] ?? null) : null;

export const personLabel = (person: ReportPerson | null) =>
  person
    ? person.nickname
      ? `@${person.nickname}`
      : (person.name ?? "Sin nombre")
    : "Cuenta borrada";

const ROUTES: { method: string; pattern: RegExp; to: string }[] = [
  { method: "GET", pattern: /^reports$/, to: "/admin/reports" },
  {
    method: "POST",
    pattern:
      /^reports\/([\w-]+\/(?:open|status|suspend|remove-message|remove-photo))$/,
    to: "/admin/reports/",
  },
  {
    method: "GET",
    pattern: /^(suspended)$/,
    to: "/admin/reports/",
  },
  {
    method: "POST",
    pattern: /^reports\/(suspended\/[\w-]+\/restore)$/,
    to: "/admin/reports/",
  },
  { method: "GET", pattern: /^messages$/, to: "/admin/support/messages" },
  {
    method: "POST",
    pattern: /^messages\/([\w-]+\/status)$/,
    to: "/admin/support/messages/",
  },
];

export function resolveModerationPath(method: string, path: string) {
  for (const route of ROUTES) {
    const match = route.method === method ? route.pattern.exec(path) : null;
    if (match) return `${route.to}${match[1] ?? ""}`;
  }
  return null;
}
