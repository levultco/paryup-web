import type { Metadata } from "next";
import { BackstageLeadsView } from "@/components/admin/BackstageLeadsView";

export const metadata: Metadata = {
  title: "Solicitudes de Backstage",
  robots: { index: false },
};

export default function Page() {
  return <BackstageLeadsView />;
}
