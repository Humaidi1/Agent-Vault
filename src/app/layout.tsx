import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "./globals.css";
import { ToastProvider } from "@/providers/ToastProvider";
import { AppStateProvider } from "@/providers/AppStateProvider";

export const metadata: Metadata = {
  title: {
    default: "AgentVault — AI Agency Client Portal",
    template: "%s · AgentVault",
  },
  description:
    "Neo-Brutalist client portal for AI agencies: projects, approvals, token usage, invoices, prompt vault, audit log and mock integrations. Demo workspace runs fully in the browser.",
};

/**
 * Reads the persisted appearance before first paint so the stored theme/accent
 * is applied without a flash. Wrapped in try/catch; only sets data attributes.
 */
const APPEARANCE_INIT = `(function(){try{var raw=window.localStorage.getItem("agentvault:v1:appearance");if(!raw)return;var parsed=JSON.parse(raw);var root=document.documentElement;if(parsed&&(parsed.theme==="light"||parsed.theme==="dark")){root.setAttribute("data-theme",parsed.theme);}if(parsed&&(parsed.accent==="lime"||parsed.accent==="cyan"||parsed.accent==="amber")){root.setAttribute("data-accent",parsed.accent);}}catch(error){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" data-accent="lime" suppressHydrationWarning>
      <head>
        <Script id="agentvault-appearance-init" strategy="beforeInteractive">
          {APPEARANCE_INIT}
        </Script>
      </head>
      <body className="av-grid-bg min-h-screen antialiased">
        <ToastProvider>
          <AppStateProvider>{children}</AppStateProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
