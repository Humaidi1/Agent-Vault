import type { Metadata } from "next";
import { Suspense } from "react";
import { ProjectsScreen } from "@/components/features/projects/ProjectsScreen";

export const metadata: Metadata = {
  title: "Projects",
};

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="border-2 border-ink bg-surface p-6 font-mono text-sm text-soft shadow-brutal-sm">
          Loading projects…
        </div>
      }
    >
      <ProjectsScreen />
    </Suspense>
  );
}
