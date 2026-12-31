import type { Metadata } from "next";
import { PasswordResetScreen } from "@/screens/password-reset";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default function PasswordResetPage() {
  return <PasswordResetScreen />;
}
