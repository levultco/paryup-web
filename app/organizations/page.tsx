import type { Metadata } from "next";
import { Suspense } from "react";
import { BackstageFrame } from "@/components/organizations/BackstageFrame";
import { OrganizationsHub } from "@/components/organizations/OrganizationsHub";

export const metadata: Metadata = { title: "Organizaciones" };

export default function Page() {
  return (
    <BackstageFrame>
      <Suspense fallback={null}>
        <OrganizationsHub />
      </Suspense>
    </BackstageFrame>
  );
}
