import type { Locale } from "@/lib/i18n";

export type ExternalListEntry = {
  id: string;
  state: "SENDING" | "CONFIRMED" | "FAILED" | "UNKNOWN";
  partySize: number;
  qrCode: string | null;
  entered: boolean;
  createdAt: string;
  event: { id: string; name: string; date: string } | null;
};

export type ExternalBooking = {
  id: string;
  outcome:
    | "SENDING"
    | "UNCONFIRMED"
    | "FAILED"
    | "PENDING"
    | "ACCEPTED"
    | "REJECTED"
    | "CANCELLED"
    | "CLOSED"
    /** Reserva con depósito creada en Fourvenues: falta pagar en su pasarela. */
    | "AWAITING_PAYMENT";
  quantity: number;
  qrCode: string | null;
  createdAt: string;
  event: { id: string; name: string; date: string } | null;
};

/** Entrada comprada en un evento Fourvenues (proveedor FOURVENUES, aparte de las nativas). */
export type FourvenuesTicket = {
  id: string;
  provider: "FOURVENUES";
  status: "PENDING_PAYMENT" | "PAYMENT_EXPIRED" | "ACTIVE" | "USED" | "REFUNDED" | "VOIDED" | "UNKNOWN";
  holderName: string | null;
  currency: string;
  totalPriceMinor: number | null;
  attendance: "CHECKED_IN" | "NOT_RECORDED";
  entryTime: string | null;
  eventEnded: boolean;
  createdAt: string;
  event: { id: string; name: string; date: string } | null;
  /** Solo en el detalle (/api/external/fourvenues/tickets/:id), al titular y con la entrada activa. */
  qrCode?: string | null;
};

const COPY = {
  es: {
    title: "Fourvenues",
    hint: "Entradas, listas y reservas de eventos gestionados en Fourvenues",
    ticket: "Entrada",
    showQr: "Mostrar QR",
    qrError: "No se pudo cargar el QR. Inténtalo de nuevo.",
    ticketHelp: {
      ACTIVE: "Muestra este QR en la puerta. Es el QR oficial de Fourvenues.",
      PENDING_PAYMENT: "El pago todavía no está confirmado. La entrada solo será válida cuando Fourvenues lo confirme.",
      PAYMENT_EXPIRED: "El pago no se completó a tiempo. Esta entrada no es válida.",
      USED: "Fourvenues registró tu entrada.",
      REFUNDED: "Esta entrada ya no es válida. Para dudas sobre reembolsos, contacta con el local.",
      VOIDED: "Esta entrada ya no es válida. Para dudas, contacta con el local.",
      UNKNOWN: "Estamos comprobando el estado con Fourvenues.",
    },
    ticketState: {
      PENDING_PAYMENT: "Pago pendiente",
      PAYMENT_EXPIRED: "Pago no completado",
      ACTIVE: "Entrada activa",
      USED: "Utilizada",
      REFUNDED: "Reembolsada",
      VOIDED: "Anulada",
      UNKNOWN: "Estado por confirmar",
    },
    list: "Lista",
    booking: "Reserva",
    people: "{n} personas",
    qr: "QR de Fourvenues",
    qrPending: "Fourvenues todavía no ha devuelto el QR.",
    listState: {
      CONFIRMED: "Inscripción confirmada",
      UNKNOWN: "Pendiente de confirmar con Fourvenues",
      FAILED: "No se pudo completar",
      SENDING: "Enviando…",
      ENTERED: "Ya has entrado",
    },
    bookingState: {
      PENDING: "Pendiente: el local la revisará en Fourvenues",
      ACCEPTED: "Aceptada por el local",
      REJECTED: "Rechazada por el local",
      CANCELLED: "Cancelada",
      CLOSED: "Cerrada",
      UNCONFIRMED: "Pendiente de confirmar con Fourvenues",
      FAILED: "No se pudo enviar",
      SENDING: "Enviando…",
      AWAITING_PAYMENT: "Falta pagar para confirmar la reserva",
    },
  },
  en: {
    title: "Fourvenues",
    hint: "Tickets, guest lists and bookings for events managed on Fourvenues",
    ticket: "Ticket",
    showQr: "Show QR",
    qrError: "Couldn't load the QR. Try again.",
    ticketHelp: {
      ACTIVE: "Show this QR at the door. It's the official Fourvenues QR.",
      PENDING_PAYMENT: "Payment isn't confirmed yet. The ticket is only valid once Fourvenues confirms it.",
      PAYMENT_EXPIRED: "Payment wasn't completed in time. This ticket isn't valid.",
      USED: "Fourvenues recorded your entry.",
      REFUNDED: "This ticket is no longer valid. For refund questions, contact the venue.",
      VOIDED: "This ticket is no longer valid. For questions, contact the venue.",
      UNKNOWN: "We're checking the status with Fourvenues.",
    },
    ticketState: {
      PENDING_PAYMENT: "Payment pending",
      PAYMENT_EXPIRED: "Payment not completed",
      ACTIVE: "Active ticket",
      USED: "Used",
      REFUNDED: "Refunded",
      VOIDED: "Voided",
      UNKNOWN: "Status to be confirmed",
    },
    list: "Guest list",
    booking: "Booking",
    people: "{n} people",
    qr: "Fourvenues QR",
    qrPending: "Fourvenues hasn't returned the QR yet.",
    listState: {
      CONFIRMED: "Sign-up confirmed",
      UNKNOWN: "Awaiting confirmation from Fourvenues",
      FAILED: "Couldn't be completed",
      SENDING: "Sending…",
      ENTERED: "You've checked in",
    },
    bookingState: {
      PENDING: "Pending: the venue will review it on Fourvenues",
      ACCEPTED: "Accepted by the venue",
      REJECTED: "Declined by the venue",
      CANCELLED: "Cancelled",
      CLOSED: "Closed",
      UNCONFIRMED: "Awaiting confirmation from Fourvenues",
      FAILED: "Couldn't be sent",
      SENDING: "Sending…",
      AWAITING_PAYMENT: "Payment needed to confirm the booking",
    },
  },
} as const;

export const registrationCopy = (locale: Locale) => COPY[locale] ?? COPY.es;

export function listStateLabel(entry: Pick<ExternalListEntry, "state" | "entered">, locale: Locale) {
  const c = registrationCopy(locale).listState;
  return entry.state === "CONFIRMED" && entry.entered ? c.ENTERED : c[entry.state];
}

export const bookingStateLabel = (outcome: ExternalBooking["outcome"], locale: Locale) =>
  registrationCopy(locale).bookingState[outcome];

/** Solo se enseña el QR de una lista confirmada (lo devuelve Fourvenues) o de una reserva ya aceptada. */
export const visibleListQr = (entry: ExternalListEntry) =>
  entry.state === "CONFIRMED" ? entry.qrCode : null;
export const visibleBookingQr = (booking: ExternalBooking) =>
  booking.outcome === "ACCEPTED" ? booking.qrCode : null;

export const ticketStateLabel = (status: FourvenuesTicket["status"], locale: Locale) =>
  registrationCopy(locale).ticketState[status];

export function formatMinor(amount: number | null, currency: string, locale: string) {
  if (amount === null) return null;
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency}`;
  }
}
