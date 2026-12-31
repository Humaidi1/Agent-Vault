import type { Metadata } from "next";
import { VaultScreen } from "@/components/features/vault/VaultScreen";

export const metadata: Metadata = {
  title: "Vault",
};

export default function VaultPage() {
  return <VaultScreen />;
}
