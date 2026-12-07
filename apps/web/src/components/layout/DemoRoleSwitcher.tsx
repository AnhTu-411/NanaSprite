"use client";

import { useState } from "react";
import { RotateCcw, Shield, SlidersHorizontal, X } from "lucide-react";
import type { UserRole } from "@nanasprite/shared";
import { useAppStore } from "@/core/store/app-store";

const DEMO_ROLES: Array<{ role: UserRole; label: string; hint: string }> = [
  { role: "Guest", label: "Guest", hint: "Khách vãng lai (ACT-01)" },
  { role: "Buyer", label: "Buyer", hint: "Nguyễn Minh Quân (ACT-02)" },
  { role: "Artist", label: "Artist", hint: "Trần Linh Chi — RedFox (ACT-03)" },
  { role: "Admin", label: "Admin", hint: "Phạm Hoàng Nam (ACT-04)" },
  { role: "SuperAdmin", label: "Super Admin", hint: "Lê Thảo Vy (ACT-05)" },
];

export function DemoRoleSwitcher() {
  const { role, switchDemoRole, resetDemo } = useAppStore();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open ? (
        <div className="w-72 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 shadow-[var(--shadow-popover)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--accent)]" />
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-primary)]">
                BTL Demo Role Switcher
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Thu gọn Role Switcher"
              className="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-2.5 flex flex-col gap-1">
            {DEMO_ROLES.map((item) => {
              const active = role === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => switchDemoRole(item.role)}
                  className={`flex items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-xs transition-colors ${
                    active
                      ? "bg-[var(--accent)] font-semibold text-[var(--ink-on-accent)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`truncate pl-2 text-[11px] ${
                      active ? "text-white/85" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {item.hint}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => resetDemo()}
            className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại dữ liệu Demo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở thanh chuyển đổi vai trò Demo"
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] shadow-[var(--shadow-popover)] transition-transform hover:-translate-y-0.5"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Role: {role}</span>
        </button>
      )}
    </div>
  );
}
