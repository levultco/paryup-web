import type { Metadata } from "next";
import { Suspense } from "react";
import { BackstageFrame } from "@/components/organizations/BackstageFrame";
import { NewOrganizationView } from "@/components/organizations/NewOrganizationView";

export const metadata: Metadata = { title: "Nueva organización" };

export default function Page() {
  return (
    <BackstageFrame>
      <Suspense fallback={null}>
        <NewOrganizationView />
      </Suspense>
    </BackstageFrame>
  );
}
