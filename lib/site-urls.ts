import { backstageHostFor, mainHostFor } from "@/lib/backstage-host";

// URLs entre la web principal y backstage (solo cliente): backstage.<host> <-> <host>.
export function mainSiteUrl(path: string): string {
  const { protocol, host } = window.location;
  return `${protocol}//${mainHostFor(host)}${path}`;
}

export function backstageUrl(path: string): string {
  const { protocol, host } = window.location;
  return `${protocol}//${backstageHostFor(mainHostFor(host))}${path}`;
}
