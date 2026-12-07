"use client";

import { useEffect } from "react";
import { useAppStore } from "@/core/store/app-store";
import { CartDrawer } from "./CartDrawer";
import { DemoRoleSwitcher } from "./DemoRoleSwitcher";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { ToastContainer } from "./ToastContainer";

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrate = useAppStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-[var(--accent)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--ink-on-accent)]"
      >
        Skip to main content
      </a>
      <SiteHeader />
      <div id="main-content" className="flex-1">
        {children}
      </div>
      <SiteFooter />
      <CartDrawer />
      <ToastContainer />
      <DemoRoleSwitcher />
    </div>
  );
}
