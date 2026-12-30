import type { Metadata } from "next";
import { ModerationAdminView } from "@/components/admin/ModerationAdminView";

export const metadata: Metadata = {
  title: "Denuncias y soporte",
  robots: { index: false },
};

export default function Page() {
  return <ModerationAdminView />;
}
