"use client";

import { Moon, Sun } from "lucide-react";
import { useAppState } from "@/providers/AppStateProvider";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useAppState();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Theme: ${theme}. Switch to ${next} theme.`;

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={label}
      title={label}
      className={
        "inline-flex h-11 items-center gap-2 border-2 border-ink bg-surface px-2.5 font-mono text-xs font-bold uppercase tracking-wide text-fg shadow-brutal-sm active:translate-x-[3px] active:translate-y-[3px] active:shadow-none " +
        (className ?? "")
      }
    >
      {theme === "dark" ? (
        <Moon size={16} strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <Sun size={16} strokeWidth={2.5} aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{theme === "dark" ? "Dark" : "Light"}</span>
    </button>
  );
}
