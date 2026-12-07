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
          "BR01-1: Mật khẩu tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.",
        );
        return;
      }
      if (username.trim().length < 3 || fullName.trim().length < 2) {
        setError("Vui lòng nhập đầy đủ tên hiển thị và tên đăng nhập (>= 3 ký tự).");
        return;
      }
      await switchDemoRole("Buyer");
      pushToast({
        tone: "success",
        title: "Đăng ký & xác thực email thành công (UC-01)",
        detail: `Chào mừng ${fullName.trim()} gia nhập NanaSprite với vai trò Buyer.`,
      });
      router.push("/");
      return;
    }

    if (mode === "forgot") {
      pushToast({
        tone: "info",
        title: "Đã gửi mã OTP khôi phục mật khẩu (UC-02)",
        detail: `Kiểm tra hộp thư ${email} (hiệu lực 15 phút theo BR01-2).`,
      });
      setMode("login");
      return;
    }

    // Login: map demo email to role or default Buyer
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
      title: `Đăng nhập thành công (${targetRole})`,
    });
    router.push("/");
  }

  async function quickDemoLogin(target: Exclude<UserRole, "Guest">) {
    await switchDemoRole(target);
    pushToast({
      tone: "success",
      title: `Đã đăng nhập phiên Demo: ${target}`,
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
                { id: "login", label: "Đăng nhập", icon: LogIn },
                { id: "register", label: "Đăng ký", icon: UserPlus },
                { id: "forgot", label: "Quên mật khẩu", icon: KeyRound },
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
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <h1 className="mt-5 font-[family-name:var(--font-display)] text-2xl font-bold">
            {mode === "login"
              ? "Đăng nhập NanaSprite"
              : mode === "register"
                ? "Tạo tài khoản mới (UC-01)"
                : "Khôi phục mật khẩu (UC-02)"}
          </h1>

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
            {mode === "register" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">Tên hiển thị</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Minh Quân"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Tên đăng nhập</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="minhquan_dev"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold">Email</label>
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
                <label className="block text-xs font-semibold">Mật khẩu</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
                {mode === "register" && (
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    BR01-1: Tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.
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
              className="flex h-11 w-full items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              {mode === "login"
                ? "Đăng nhập"
                : mode === "register"
                  ? "Đăng ký & Gửi email xác nhận"
                  : "Gửi mã OTP khôi phục"}
            </button>
          </form>

          {mode !== "forgot" && (
            <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
              <p className="text-center text-xs text-[var(--ink-muted)]">
                Hoặc tiếp tục nhanh qua OAuth bên thứ ba (UC-01 / UC-02)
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

        {/* Right: Quick BTL 5-Role Switcher Card */}
        <aside className="ns-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-[var(--accent)]">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Phân quyền 5 Actor (RBAC)
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold">
              Đăng nhập nhanh tài khoản Demo BTL
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Phiên hiện tại:{" "}
              <strong className="text-[var(--ink-primary)]">
                {currentUser ? `${currentUser.fullName} (${role})` : "Guest (ACT-01)"}
              </strong>
            </p>

            <div className="mt-4 space-y-2">
              {(
                [
                  {
                    role: "Buyer",
                    name: "Nguyễn Minh Quân",
                    desc: "ACT-02 · Mua Asset, Wishlist, Library, Đặt Commission",
                  },
                  {
                    role: "Artist",
                    name: "Trần Linh Chi (RedFox)",
                    desc: "ACT-03 · Đăng Asset, Snapshots, Nhận Commission, Rút tiền",
                  },
                  {
                    role: "Admin",
                    name: "Phạm Hoàng Nam",
                    desc: "ACT-04 · Kiểm duyệt Asset, Duyệt Artist, Voucher, Khiếu nại",
                  },
                  {
                    role: "SuperAdmin",
                    name: "Lê Thảo Vy",
                    desc: "ACT-05 · Quản lý Admin, Danh mục, Tham số & Doanh thu sàn",
                  },
                ] as const
              ).map((acc) => (
                <button
                  key={acc.role}
                  type="button"
                  onClick={() => void quickDemoLogin(acc.role)}
                  className="flex w-full flex-col rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left transition-colors hover:border-[var(--accent)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[var(--ink-primary)]">
                      {acc.name}
                    </span>
                    <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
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
              Đăng xuất về trạng thái Guest (ACT-01)
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}
