"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Palette,
  ShieldCheck,
  X,
} from "lucide-react";
import type { ArtistProfile } from "@nanasprite/shared";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";

export function CommissionsDirectoryClient() {
  const searchParams = useSearchParams();
  const preselectedArtistId = searchParams.get("artist");
  const { currentUser, pushToast } = useAppStore();

  const snap = mockRepository.getSnapshot();
  const artists = snap.artistProfiles.filter(
    (p) => p.verificationStatus === "Approved" && p.isAcceptingCommissions,
  );

  const initialArtist =
    artists.find((a) => a.artistId === preselectedArtistId) ?? null;

  const [selectedArtist, setSelectedArtist] = useState<ArtistProfile | null>(
    initialArtist,
  );
  const [title, setTitle] = useState("");
  const [requirements, setRequirements] = useState("");
  const [budget, setBudget] = useState("200");
  const [deadline, setDeadline] = useState("2027-01-15");
  const [submittedCount, setSubmittedCount] = useState(0);

  async function handleSubmitCommission(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedArtist) return;
    if (!currentUser) {
      pushToast({
        tone: "info",
        title: "Cần đăng nhập để gửi yêu cầu Commission",
        detail: "Chuyển sang vai trò Buyer hoặc đăng nhập tại /auth.",
      });
      return;
    }
    try {
      await mockRepository.createCommission(currentUser.userId, {
        artistId: selectedArtist.artistId,
        title: title.trim(),
        requirements: requirements.trim(),
        budget: Number(budget) || 150,
        deadline,
        referenceUrls: [],
      });
      setSelectedArtist(null);
      setTitle("");
      setRequirements("");
      setSubmittedCount((c) => c + 1);
      pushToast({
        tone: "success",
        title: "Đã gửi yêu cầu Commission (UC-12)",
        detail: `Đơn đang ở trạng thái Chờ Artist phản hồi. Tiền cọc 40% chỉ thanh toán sau khi hai bên chốt điều khoản.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Không thể khởi tạo Commission",
        detail: (err as Error).message,
      });
    }
  }

  return (
    <main className="ns-wrap py-8">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
          Phân hệ 4 · Dịch vụ thiết kế theo yêu cầu (UC-12 → UC-14)
        </p>
        <h1 className="mt-1.5 font-[family-name:var(--font-display)] text-2xl font-bold sm:text-3xl">
          Thuê Artist thiết kế Game Asset độc quyền
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--ink-secondary)]">
          Quy trình giữ quỹ trung gian minh bạch: gửi yêu cầu kỹ thuật → chốt điều khoản
          &amp; ngân sách → đặt cọc 40% → duyệt bản Demo theo mốc → nghiệm thu bàn giao
          tệp gốc.
        </p>

        {/* 4-Step Process Strip */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: "01", label: "Gửi mô tả & ngân sách", desc: "Đính kèm style, định dạng & deadline." },
            { step: "02", label: "Chốt điều khoản & đặt cọc", desc: "Tiền cọc giữ trung gian bảo vệ 2 bên." },
            { step: "03", label: "Theo dõi tiến độ & Demo", desc: "Góp ý trực tiếp qua từng bản Demo." },
            { step: "04", label: "Nghiệm thu & nhận file gốc", desc: "Tất toán và mở khóa tải tệp gốc." },
          ].map((s) => (
            <div
              key={s.step}
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5"
            >
              <span className="font-mono-num text-xs font-bold text-[var(--accent)]">
                BƯỚC {s.step}
              </span>
              <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                {s.label}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Verified Artists Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {artists.map((profile) => {
          const user = snap.users.find((u) => u.userId === profile.artistId);
          const samples = snap.assets
            .filter(
              (a) =>
                a.artistId === profile.artistId && a.approvalStatus === "Approved",
            )
            .slice(0, 3);
          return (
            <article key={profile.artistId} className="ns-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">{profile.studioName}</h2>
                    <span className="inline-flex items-center gap-1 rounded bg-[var(--success-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {user?.fullName} · @{user?.username}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                    Từ ${profile.commissionBasePrice ?? 100}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                    <Clock className="h-3 w-3" />~{profile.turnaroundDays ?? 7} ngày
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                {profile.specialty}
              </p>

              {samples.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {samples.map((a) => (
                    <Link
                      key={a.assetId}
                      href={`/assets/${a.slug}`}
                      className="aspect-[16/10] overflow-hidden rounded-[var(--radius-xs)] bg-[var(--bg-inset)]"
                    >
                      <img
                        src={a.thumbnailUrl}
                        alt={a.title}
                        className="h-full w-full object-cover transition-transform hover:scale-105"
                      />
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Đang mở nhận đơn mới
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArtist(profile);
                    setBudget(String(profile.commissionBasePrice ?? 150));
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  <Palette className="h-3.5 w-3.5" />
                  Đặt Commission
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Live preview of existing / newly created commissions count */}
      {submittedCount > 0 && (
        <div className="mt-6 rounded-[var(--radius-sm)] border border-[var(--success)]/40 bg-[var(--success-tint)] p-4 text-sm text-[var(--success)]">
          Bạn vừa tạo {submittedCount} yêu cầu Commission mới. Bảng quản lý tiến độ và
          duyệt Demo đầy đủ cho Buyer &amp; Artist sẽ mở ở Phase 3 (`/account` &amp;
          `/studio`).
        </div>
      )}

      {/* Commission Request Modal (UC-12) */}
      {selectedArtist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Đặt Commission với ${selectedArtist.studioName}`}
        >
          <div className="w-full max-w-lg rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 shadow-[var(--shadow-popover)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-bold">
                  Gửi yêu cầu Commission — {selectedArtist.studioName}
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Tiền cọc mặc định 40% giữ trung gian sau khi Artist xác nhận (BR13-1).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArtist(null)}
                aria-label="Đóng"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitCommission(e)}
              className="mt-4 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-semibold">Tiêu đề dự án</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Bộ nhân vật 3D Low-Poly + 5 animation cho Unity URP"
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">
                    Ngân sách đề xuất (USD)
                  </label>
                  <input
                    type="number"
                    required
                    min={20}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Hạn bàn giao</label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Yêu cầu kỹ thuật, định dạng tệp &amp; quyền sử dụng
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={20}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Mô tả phong cách, số lượng poly/kích thước sprite, định dạng (.glb/.fbx/.png), game engine..."
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedArtist(null)}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-4 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-[var(--radius-sm)] bg-[var(--accent)] px-5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  Gửi yêu cầu thiết kế
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
