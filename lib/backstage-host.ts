// El panel de organizaciones vive en un subdominio propio:
//   backstage.paryup.com           -> listado de organizaciones (app/organizations)
//   backstage.paryup.com/{slug}/…  -> panel de la organización (app/organizations/[slug]/…)
// En local funciona igual con backstage.localhost:3001 (el navegador lo resuelve a localhost).

export const PANEL_DIR = "/organizations";

/** Administración de ParyUp: vive en la web principal, fuera de Backstage (no exige organización). */
export const ADMIN_DIR = "/admin";

export function isAdminPath(pathname: string): boolean {
  return pathname === ADMIN_DIR || pathname.startsWith(`${ADMIN_DIR}/`);
}

/** Rutas compartidas con la web principal que no son una organización. */
const SHARED_PATHS = [
  "/api",
  "/assets",
  "/.well-known",
  "/terms",
  "/privacy",
  "/legal",
  "/cookies",
  "/community-guidelines",
];

export function isBackstageHost(host: string): boolean {
  return /^backstage[.-]/i.test(host);
}

/**
 * `paryup.com` / `www.paryup.com` / `localhost:3001` -> `backstage.…`
 * Un subdominio (`web-dev.paryup.com`) usa guion: el certificado `*.paryup.com` cubre un solo nivel.
 */
export function backstageHostFor(host: string): string {
  const main = host.replace(/^www\./i, "");
  return `backstage${/^[^.]+\.[^.]+\.[a-z]{2,}$/i.test(main) ? "-" : "."}${main}`;
}

/** `backstage.paryup.com` / `backstage.localhost:3001` -> `paryup.com` / `localhost:3001` */
export function mainHostFor(host: string): string {
  return host.replace(/^backstage[.-]/i, "");
}

/** Solo rutas internas del propio host: nunca URLs absolutas ni `//host`. */
export function safeNextPath(value: string | null | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

/**
 * Página de la web principal a la que se vuelve tras entrar o registrarse: la landing de Backstage
 * o un enlace de activación. Cualquier otro destino va al inicio.
 */
export function mainReturnPath(value: string | null | undefined): string {
  return value && /^\/backstage(\/activar)?($|\?)/.test(value) ? value : "/";
}

export function isSharedPath(pathname: string): boolean {
  return SHARED_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Ruta interna que sirve una URL limpia del subdominio. */
export function panelRewrite(pathname: string): string {
  return pathname === "/" ? PANEL_DIR : `${PANEL_DIR}${pathname}`;
}

/** URL limpia del subdominio para una ruta interna `/organizations/…`. */
export function panelCleanPath(pathname: string): string {
  const rest = pathname.slice(PANEL_DIR.length);
  return rest === "" ? "/" : rest;
}
