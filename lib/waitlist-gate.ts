import { PANEL_DIR, isBackstageHost } from "@/lib/backstage-host";

// Textos legales: siempre públicos (los enlaza la app y las tiendas), incluso en modo lista de espera.
const PUBLIC_PATHS = [
  "/terms",
  "/privacy",
  "/legal",
  "/cookies",
  "/community-guidelines",
  // Vuelta de la pasarela de Fourvenues (FV-F5): Fourvenues redirige aquí aunque la web esté en
  // lista de espera; la página no muestra datos y su API solo da un estado mínimo con token.
  "/checkout/fourvenues/return",
  "/checkout/fourvenues/error",
  "/api/external/fourvenues/return-status",
  // Clientes de Backstage: la lista de espera es para asistentes y no puede bloquear a una sala que
  // activa su cuenta o entra a su panel. El registro solo se abre desde un enlace de activación.
  "/backstage/activar",
  "/api/backstage-activation",
  "/api/organizations",
  "/login",
  "/login/reset",
  "/signup/continue",
];

/** Enlace de activación al que se vuelve tras entrar o registrarse. */
export const ACTIVATION_RETURN = "/backstage/activar?";

// Enlace personal «añádeme en ParyUp»: lo abre quien aún no tiene la app.
const FRIEND_LINK = /^\/u\/[\w-]{8,32}$/;

const under = (pathname: string, dir: string) =>
  pathname === dir || pathname.startsWith(`${dir}/`);

/** Rutas que se sirven aunque la web esté en lista de espera. */
export function openDuringWaitlist(
  host: string,
  pathname: string,
  search: URLSearchParams,
): boolean {
  // El panel tiene su propio control de acceso (ver proxy.ts).
  if (isBackstageHost(host)) return true;
  return (
    pathname === "/waitlist" ||
    pathname.startsWith("/api/waitlist") ||
    PUBLIC_PATHS.includes(pathname) ||
    under(pathname, "/api/session") ||
    // En la web principal estas rutas solo redirigen al subdominio del panel.
    under(pathname, PANEL_DIR) ||
    (pathname === "/signup" && !!search.get("next")?.startsWith(ACTIVATION_RETURN)) ||
    FRIEND_LINK.test(pathname)
  );
}
