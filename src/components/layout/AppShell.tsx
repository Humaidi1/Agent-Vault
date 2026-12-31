"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { MobileNav } from "@/components/layout/MobileNav";
import { CommandPalette } from "@/components/layout/CommandPalette";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const openNav = useCallback(() => {
    setCommandOpen(false);
    setMobileOpen(true);
  }, []);

  const openCommand = useCallback(() => {
    setMobileOpen(false);
    setCommandOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setMobileOpen(false);
        setCommandOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen w-full">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border-2 focus:border-ink focus:bg-accent focus:px-4 focus:py-3 focus:font-mono focus:text-sm focus:font-bold focus:text-accent-ink focus:shadow-brutal-sm"
      >
        Skip to content
      </a>
      <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed((collapsed) => !collapsed)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenNav={openNav} onOpenSearch={openCommand} />
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 xl:px-8">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 sm:gap-8">{children}</div>
        </main>
      </div>
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} />
      {commandOpen ? <CommandPalette open onClose={() => setCommandOpen(false)} /> : null}
    </div>
  );
}
