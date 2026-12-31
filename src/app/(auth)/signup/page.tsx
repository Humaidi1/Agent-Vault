import type { Metadata } from "next";
import { SignupScreen } from "@/components/features/auth/SignupScreen";

export const metadata: Metadata = {
  title: "Create workspace · AgentVault",
  description: "Explore the AgentVault signup form. Demo only — no account is created.",
};

export default function SignupPage() {
  return <SignupScreen />;
}
