import type { Metadata } from "next";
import { Suspense } from "react";
import { InvoicesScreen } from "@/components/features/invoices/InvoicesScreen";

export const metadata: Metadata = {
  title: "Invoices",
};

export default function InvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="border-2 border-ink bg-surface p-6 font-mono text-sm text-soft shadow-brutal-sm">
          Loading invoices…
        </div>
      }
    >
      <InvoicesScreen />
    </Suspense>
  );
}
