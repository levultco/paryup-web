import type { Metadata } from "next";
import { OrganizationsAdminView } from "@/components/admin/OrganizationsAdminView";

export const metadata: Metadata = {
  title: "Organizaciones",
  robots: { index: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  return <OrganizationsAdminView initialQuery={typeof q === "string" ? q : ""} />;
}
