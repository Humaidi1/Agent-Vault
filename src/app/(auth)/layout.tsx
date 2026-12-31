import type { ReactNode } from "react";
import { AuthShell } from "@/components/features/auth/AuthShell";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
