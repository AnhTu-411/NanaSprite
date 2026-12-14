"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, LogIn, UserPlus } from "lucide-react";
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
          "Password must be at least 8 characters with uppercase, lowercase, and a number.",
        );
        return;
      }
      if (username.trim().length < 3 || fullName.trim().length < 2) {
        setError(
          "Please enter your full name and a username (at least 3 characters).",
        );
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
        detail: `Check ${email} — verification code expires in 15 minutes.`,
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
      title: `Signed in as ${targetRole === "SuperAdmin" ? "Super Admin" : targetRole}`,
    });
    router.push("/");
  }

  async function oauthSignIn(target: Exclude<UserRole, "Guest">) {
    await switchDemoRole(target);
    pushToast({
      tone: "success",
      title: `Signed in as ${target}`,
    });
    router.push("/");
  }

  return (
    <main className="ns-wrap py-14">
      <div className="mx-auto max-w-lg">
        <section className="ns-card p-6 sm:p-8">
          <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4">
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

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="mt-5 space-y-4"
          >
            {mode === "register" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">
                    Full name
                  </label>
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
                  <label className="block text-xs font-semibold">
                    Username
                  </label>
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
              <label className="block text-xs font-semibold">
                Email address
              </label>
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
                    Minimum 8 characters including uppercase, lowercase, and a
                    number.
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
                  onClick={() => void oauthSignIn("Buyer")}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Google OAuth
                </button>
                <button
                  type="button"
                  onClick={() => void oauthSignIn("Artist")}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                >
                  Discord OAuth
                </button>
              </div>
            </div>
          )}

          {currentUser && (
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <span className="truncate text-[var(--ink-secondary)]">
                Signed in as{" "}
                <strong className="text-[var(--ink-primary)]">
                  {currentUser.fullName}
                </strong>{" "}
                ({role === "SuperAdmin" ? "Super Admin" : role})
              </span>
              <button
                type="button"
                onClick={() => void switchDemoRole("Guest")}
                className="shrink-0 font-semibold text-[var(--sale)] hover:underline"
              >
                Sign Out
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
