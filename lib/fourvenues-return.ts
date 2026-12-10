import type { Locale } from "@/lib/i18n";

/** Estados que devuelve el backend a la página de vuelta (nunca «pagado» sin confirmarlo con la API). */
export type ReturnStatus = "CONFIRMED" | "PROCESSING" | "ACTION_REQUIRED" | "EXPIRED" | "FAILED";

/** Vuelta a la app SIN el token (solo el id del pedido; la app consulta con la sesión del usuario). */
export function appReturnUrl(orderId: string | null) {
  return orderId && /^[\w-]{1,64}$/.test(orderId)
    ? `paryup://checkout/fourvenues/return?o=${encodeURIComponent(orderId)}`
    : "paryup://checkout/fourvenues/return";
}

/** Mientras no haya resultado se sigue preguntando (el backend limita las consultas a Fourvenues). */
export const keepPolling = (status: ReturnStatus | null) => status === null || status === "PROCESSING";

const COPY = {
  es: {
    title: {
      CONFIRMED: "¡Pago confirmado!",
      PROCESSING: "Pago en proceso",
      ACTION_REQUIRED: "Falta un paso",
      EXPIRED: "Compra no completada",
      FAILED: "Compra no completada",
    },
    body: {
      CONFIRMED: "Fourvenues ha confirmado el pago. Tus entradas aparecerán en «Mis entradas» con su QR oficial.",
      PROCESSING: "Estamos esperando la confirmación de Fourvenues. Volver aquí no confirma el pago: lo comprobamos con Fourvenues.",
      ACTION_REQUIRED: "El precio ha cambiado. Ábrelo en la app para confirmarlo antes de pagar.",
      EXPIRED: "El pago no se completó. Si se te hubiera cobrado, lo detectaremos y aparecerá tu entrada.",
      FAILED: "Fourvenues no aceptó la compra. No se te ha cobrado nada.",
    },
    fromError: "La pasarela indicó un problema con el pago. Lo estamos comprobando.",
    unknown: "No encontramos esta compra. Ábrela desde «Mis entradas» en la app.",
    openApp: "Abrir ParyUp",
    tickets: "Ver mis entradas",
  },
  en: {
    title: {
      CONFIRMED: "Payment confirmed!",
      PROCESSING: "Payment in progress",
      ACTION_REQUIRED: "One more step",
      EXPIRED: "Purchase not completed",
      FAILED: "Purchase not completed",
    },
    body: {
      CONFIRMED: "Fourvenues confirmed the payment. Your tickets will show in «My tickets» with their official QR.",
      PROCESSING: "We're waiting for Fourvenues to confirm. Coming back here doesn't confirm the payment: we check it with Fourvenues.",
      ACTION_REQUIRED: "The price changed. Open it in the app to confirm before paying.",
      EXPIRED: "The payment wasn't completed. If you were charged, we'll detect it and your ticket will appear.",
      FAILED: "Fourvenues didn't accept the purchase. You haven't been charged.",
    },
    fromError: "The gateway reported a payment problem. We're checking it.",
    unknown: "We couldn't find this purchase. Open it from «My tickets» in the app.",
    openApp: "Open ParyUp",
    tickets: "See my tickets",
  },
} as const;

/** Reserva con depósito (`o=b_<id>`): no es una compra de entradas ni promete cobros o entradas. */
const BOOKING_COPY = {
  es: {
    title: {
      CONFIRMED: "¡Reserva confirmada!",
      PROCESSING: "Pago en proceso",
      ACTION_REQUIRED: "Falta un paso",
      EXPIRED: "Reserva no completada",
      FAILED: "Reserva no completada",
    },
    body: {
      CONFIRMED: "Fourvenues ha confirmado tu reserva. La tienes en la app con su QR oficial.",
      PROCESSING: "Estamos esperando la confirmación de Fourvenues. Volver aquí no confirma el pago: lo comprobamos con Fourvenues.",
      ACTION_REQUIRED: "Abre la reserva en la app para continuar.",
      EXPIRED: "Fourvenues ha cerrado la reserva sin confirmarla. Revisa su estado en la app.",
      FAILED: "Fourvenues no ha confirmado la reserva. Si ves un cargo, contacta con el local.",
    },
    unknown: "No encontramos esta reserva. Ábrela desde la app.",
  },
  en: {
    title: {
      CONFIRMED: "Booking confirmed!",
      PROCESSING: "Payment in progress",
      ACTION_REQUIRED: "One more step",
      EXPIRED: "Booking not completed",
      FAILED: "Booking not completed",
    },
    body: {
      CONFIRMED: "Fourvenues confirmed your booking. It's in the app with its official QR.",
      PROCESSING: "We're waiting for Fourvenues to confirm. Coming back here doesn't confirm the payment: we check it with Fourvenues.",
      ACTION_REQUIRED: "Open the booking in the app to continue.",
      EXPIRED: "Fourvenues closed the booking without confirming it. Check its status in the app.",
      FAILED: "Fourvenues didn't confirm the booking. If you see a charge, contact the venue.",
    },
    unknown: "We couldn't find this booking. Open it from the app.",
  },
} as const;

export const isBookingReturn = (orderId: string | null) => !!orderId?.startsWith("b_");

export const returnCopy = (locale: Locale, orderId: string | null = null) => {
  const base = COPY[locale] ?? COPY.es;
  return isBookingReturn(orderId) ? { ...base, ...(BOOKING_COPY[locale] ?? BOOKING_COPY.es) } : base;
};
