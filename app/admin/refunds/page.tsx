import type { Metadata } from "next";
import { RefundsAdminView } from "@/components/admin/RefundsAdminView";

export const metadata: Metadata = {
  title: "Reembolsos",
  robots: { index: false },
};

export default function Page() {
  return <RefundsAdminView />;
}
