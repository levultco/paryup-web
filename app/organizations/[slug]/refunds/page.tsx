import type { Metadata } from "next";
import { RefundsView } from "@/components/organizations/RefundsView";

export const instant = false;

export const metadata: Metadata = { title: "Reembolsos" };

export default function Page() {
  return <RefundsView />;
}
