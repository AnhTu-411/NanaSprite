"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import type { UserRole } from "@nanasprite/shared";
import { useAppStore } from "@/core/store/app-store";

type AuthMode = "login" | "register" | "forgot";

const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export function AuthPageClient() {
  const router = useRouter();
  const { currentUser, role, switchDemoRole, pushToast } = useAppStore();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("buyer@nanasprite.example");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("NanaSprite2026");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "register") {
      if (!PASSWORD_RULE.test(password)) {
        setError(
          "BR01-1: Password must be at least 8 characters with uppercase, lowercase, and a number.",
        );
        return;
      }
      if (username.trim().length < 3 || fullName.trim().length < 2) {
        setError("Please enter your full name and a username (at least 3 characters).");
        return;
      }
      await switchDemoRole("Buyer");
      pushToast({
        tone: "success",
        title: "Account created & verified",
        detail: `Welcome ${fullName.trim()} — signed in as Buyer.`,
      });
      router.push("/");
      return;
    }

    if (mode === "forgot") {
      pushToast({
        tone: "info",
        title: "Password reset OTP sent",
        detail: `Check ${email} — code expires in 15 minutes (BR01-2).`,
      });
      setMode("login");
      return;
    }

    const lower = email.toLowerCase();
    const targetRole: UserRole = lower.includes("superadmin")
      ? "SuperAdmin"
      : lower.includes("admin")
        ? "Admin"
        : lower.includes("artist")
          ? "Artist"
          : "Buyer";

    await switchDemoRole(targetRole);
    pushToast({
      tone: "success",
      title: `Signed in as ${targetRole}`,
    });
    router.push("/");
  }

  async function quickDemoLogin(target: Exclude<UserRole, "Guest">) {
    await switchDemoRole(target);
    pushToast({
      tone: "success",
      title: `Switched demo session to ${target}`,
    });
    router.push("/");
  }

  return (
    <main className="ns-wrap py-12">
      <div className="mx-auto grid max-w-4xl gap-8 lg:grid-cols-12">
        {/* Left Form Card */}
        <section className="ns-card p-6 sm:p-8 lg:col-span-7">
          <div className="flex gap-2 border-b border-[var(--border-subtle)] pb-4">
            {(
              [
                { id: "login", label: "Sign In", icon: LogIn },
                { id: "register", label: "Create Account", icon: UserPlus },
                { id: "forgot", label: "Reset Password", icon: KeyRound },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError(null);
                  }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--accent)] text-[var(--ink-on-accent)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <h1 className="mt-5 text-2xl font-bold">
            {mode === "login"
              ? "Sign in to NanaSprite"
              : mode === "register"
                ? "Create your NanaSprite account"
                : "Recover your password"}
          </h1>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            {mode === "register" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">Full name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Username</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="alexmercer_dev"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <label className="block text-xs font-semibold">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
                {mode === "register" && (
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    BR01-1: Minimum 8 characters including uppercase, lowercase,
                    and a number.
                  </p>
                )}
              </div>
            )}

            {error && (
              <p className="rounded-[var(--radius-xs)] bg-[var(--sale-tint)] px-3 py-2 text-xs font-medium text-[var(--sale)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="ns-btn-primary flex h-11 w-full items-center justify-center rounded-[var(--radius-sm)] text-sm font-semibold"
            >
              {mode === "login"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account & Verify Email"
                  : "Send Recovery Code"}
            </button>
          </form>

          {mode !== "forgot" && (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              <p className="text-center text-xs text-[var(--ink-muted)]">
                Or continue with third-party OAuth
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void quickDemoLogin("Buyer")}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Google OAuth
                </button>
                <button
                  type="button"
                  onClick={() => void quickDemoLogin("Artist")}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Discord OAuth
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Quick Demo Role Switcher Card */}
        <aside className="ns-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-[var(--accent-text)]">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Role-Based Demo Access
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold">Instant Role Accounts</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Active session:{" "}
              <strong className="text-[var(--ink-primary)]">
                {currentUser ? `${currentUser.fullName} (${role})` : "Guest (ACT-01)"}
              </strong>
            </p>

            <div className="mt-4 space-y-2">
              {(
                [
                  {
                    role: "Buyer",
                    name: "Alex Mercer",
                    desc: "ACT-02 · Buy assets, manage library, wishlist & commissions",
                  },
                  {
                    role: "Artist",
                    name: "Chloe Lin (RedFox)",
                    desc: "ACT-03 · Publish assets, snapshots, commissions & payouts",
                  },
                  {
                    role: "Admin",
                    name: "Marcus Hale",
                    desc: "ACT-04 · Moderate assets, approve artists, vouchers & disputes",
                  },
                  {
                    role: "SuperAdmin",
                    name: "Elena Sato",
                    desc: "ACT-05 · Manage staff, categories, platform config & revenue",
                  },
                ] as const
              ).map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => void quickDemoLogin(acc.role)}
                  className="flex w-full flex-col rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left transition-colors hover:border-[var(--border-focus)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--ink-primary)]">
                      {acc.name}
                    </span>
                    <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-text)]">
                      {acc.role}
                    </span>
                  </div>
                  <span className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {acc.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {currentUser && (
            <button
              type="button"
              onClick={() => void switchDemoRole("Guest")}
              className="mt-5 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
            >
              Sign Out to Guest Mode (ACT-01)
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}
