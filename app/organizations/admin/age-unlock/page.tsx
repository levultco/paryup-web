import type { Metadata } from "next";
import { AgeUnlockView } from "@/components/admin/AgeUnlockView";

export const metadata: Metadata = {
  title: "Desbloqueo por edad",
  robots: { index: false },
};

export default function Page() {
  return <AgeUnlockView />;
}
