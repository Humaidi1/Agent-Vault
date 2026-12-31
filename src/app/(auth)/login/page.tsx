import type { Metadata } from "next";
import { LoginScreen } from "@/components/features/auth/LoginScreen";

export const metadata: Metadata = {
  title: "Sign in · AgentVault",
  description: "Sign in to the Northbeam AI Studio demo workspace (simulated, no real authentication).",
};

export default function LoginPage() {
  return <LoginScreen />;
}
