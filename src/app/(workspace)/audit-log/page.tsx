import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditLogScreen } from "@/components/features/audit-log/AuditLogScreen";

export const metadata: Metadata = {
  title: "Audit Log",
};

export default function AuditLogPage() {
  return (
    <Suspense
      fallback={
        <div className="border-2 border-ink bg-surface p-6 font-mono text-sm text-soft shadow-brutal-sm">
          Loading audit log…
        </div>
      }
    >
      <AuditLogScreen />
    </Suspense>
  );
}
