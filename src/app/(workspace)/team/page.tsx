import type { Metadata } from "next";
import { Suspense } from "react";
import { TeamScreen } from "@/components/features/team/TeamScreen";

export const metadata: Metadata = {
  title: "Team",
};

export default function TeamPage() {
  return (
    <Suspense
      fallback={
        <div className="border-2 border-ink bg-surface p-6 font-mono text-sm text-soft shadow-brutal-sm">
          Loading team…
        </div>
      }
    >
      <TeamScreen />
    </Suspense>
  );
}
