import type { Metadata } from "next";
import { VenuesAdminView } from "@/components/admin/VenuesAdminView";

export const metadata: Metadata = {
  title: "Recintos",
  robots: { index: false },
};

export default function Page() {
  return <VenuesAdminView />;
}
