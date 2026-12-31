import type { Metadata } from "next";
import { Suspense } from "react";
import { ApprovalsScreen } from "@/components/features/approvals/ApprovalsScreen";

export const metadata: Metadata = {
  title: "Approvals",
};

export default function ApprovalsPage() {
  return (
    <Suspense
      fallback={
        <div className="border-2 border-ink bg-surface p-6 font-mono text-sm text-soft shadow-brutal-sm">
          Loading approval queue…
        </div>
      }
    >
      <ApprovalsScreen />
    </Suspense>
  );
}
