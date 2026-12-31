import type { Metadata } from "next";
import { DesignSystemScreen } from "@/components/features/design-system/DesignSystemScreen";

export const metadata: Metadata = {
  title: "Design System · AgentVault",
  description: "Live Neo-Brutalist component specimens, tokens and copyable TSX snippets.",
};

export default function DesignSystemPage() {
  return <DesignSystemScreen />;
}
