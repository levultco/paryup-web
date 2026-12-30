import type { Metadata } from "next";
import { FourvenuesAdminView } from "@/components/admin/FourvenuesAdminView";

export const metadata: Metadata = {
  title: "Vinculaciones Fourvenues",
  robots: { index: false },
};

export default function Page() {
  return <FourvenuesAdminView />;
}
