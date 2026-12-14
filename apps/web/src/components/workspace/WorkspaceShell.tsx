"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import type { UserRole } from "@nanasprite/shared";
import { useAppStore } from "@/core/store/app-store";

export interface WorkspaceTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon: ReactNode;
}

interface WorkspaceShellProps<T extends string> {
  title: string;
  subtitle: string;
  badgeLabel: string;
  allowedRoles: UserRole[];
  recommendedRole: Exclude<UserRole, "Guest">;
  tabs: WorkspaceTabItem<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function WorkspaceShell<T extends string>({
  title,
  subtitle,
  badgeLabel,
  allowedRoles,
  recommendedRole,
  tabs,
  activeTab,
  onTabChange,
  headerAction,
  children,
}: WorkspaceShellProps<T>) {
  const { role, currentUser, switchDemoRole } = useAppStore();

  const hasAccess = allowedRoles.includes(role);
  const fmtRole = (r: UserRole) => (r === "SuperAdmin" ? "Super Admin" : r);

  if (!hasAccess) {
    return (
      <main className="ns-wrap py-16">
        <div className="mx-auto max-w-lg rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-7 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-tint)] text-[var(--accent-text)]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            This workspace requires{" "}
            <strong className="text-[var(--ink-primary)]">
              {allowedRoles.map(fmtRole).join(" or ")}
            </strong>{" "}
            access. You are currently signed in as{" "}
            <strong className="text-[var(--ink-primary)]">
              {currentUser
                ? `${currentUser.fullName} (${fmtRole(role)})`
                : "Guest"}
            </strong>
            .
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void switchDemoRole(recommendedRole)}
              className="ns-btn-primary inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] px-4 text-sm font-semibold"
            >
              <ShieldCheck className="h-4 w-4" />
              Switch to {fmtRole(recommendedRole)}
            </button>
            <Link
              href="/auth"
              className="inline-flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Sign In Page
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="ns-wrap py-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono-num rounded-[4px] bg-[#242039] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#FFC86A]">
              {badgeLabel}
            </span>
            {currentUser && (
              <span className="text-xs text-[var(--ink-muted)]">
                {currentUser.fullName} · @{currentUser.username}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">{subtitle}</p>
        </div>

        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {/* Mobile Tab Strip */}
      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-2 lg:hidden">
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="font-mono-num text-[11px] opacity-80">
                  ({tab.count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop 2-Column Workbench */}
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="sticky top-24 hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 lg:block">
          <nav aria-label={`${title} sections`} className="space-y-1">
            {tabs.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-3 py-2.5 text-left text-sm transition-colors ${
                    active
                      ? "bg-[var(--accent-tint)] font-semibold text-[var(--accent-text)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0">{tab.icon}</span>
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.count !== undefined && (
                    <span className="font-mono-num shrink-0 text-xs opacity-80">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0 space-y-6">{children}</section>
      </div>
    </main>
  );
}
