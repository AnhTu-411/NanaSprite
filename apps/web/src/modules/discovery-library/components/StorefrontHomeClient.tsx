"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  Clock,
  Copy,
  Layers,
  LayoutGrid,
  Palette,
  Sparkles,
  Tag,
  Volume2,
  Wrench,
} from "lucide-react";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { AssetCard } from "@/modules/assets-catalog/components/AssetCard";

const CATEGORY_ICON_MAP = {
  box: Box,
  layers: Layers,
  sparkles: Sparkles,
  "volume-2": Volume2,
  "layout-grid": LayoutGrid,
  wrench: Wrench,
} as const;

export function StorefrontHomeClient() {
  const pushToast = useAppStore((s) => s.pushToast);
  const [copiedCode, setCopiedCode] = useState(false);

  const snap = mockRepository.getSnapshot();

  const approvedAssets = useMemo(
    () =>
      snap.assets.filter(
        (a) => a.approvalStatus === "Approved" && a.saleStatus === "OnSale",
      ),
    [snap.assets],
  );

  const rootCategories = useMemo(
    () => snap.categories.filter((c) => c.parentId === null),
    [snap.categories],
  );

  const trendingAssets = useMemo(
    () =>
      [...approvedAssets]
        .sort((a, b) => b.salesCount - a.salesCount)
        .slice(0, 8),
    [approvedAssets],
  );

  const onSaleAssets = useMemo(
    () =>
      approvedAssets
        .filter((a) => a.price > 0 && a.discountPercent > 0)
        .sort((a, b) => b.discountPercent - a.discountPercent)
        .slice(0, 4),
    [approvedAssets],
  );

  const interactivePicks = useMemo(() => {
    const glb = approvedAssets
      .filter((a) => a.previewMediaType === "glb")
      .slice(0, 2);
    const audio = approvedAssets
      .filter((a) => a.previewMediaType === "audio")
      .slice(0, 2);
    return [...glb, ...audio];
  }, [approvedAssets]);

  const freeAssets = useMemo(
    () =>
      approvedAssets
        .filter((a) => a.price === 0)
        .sort((a, b) => b.ratingAvg - a.ratingAvg)
        .slice(0, 4),
    [approvedAssets],
  );

  const heroAssets = useMemo(() => {
    const glbHero = approvedAssets.find((a) => a.previewMediaType === "glb");
    const rest = approvedAssets
      .filter((a) => a.assetId !== glbHero?.assetId)
      .slice(0, 2);
    return glbHero ? [glbHero, ...rest] : approvedAssets.slice(0, 3);
  }, [approvedAssets]);

  const commissionArtists = useMemo(
    () =>
      snap.artistProfiles
        .filter(
          (p) => p.verificationStatus === "Approved" && p.isAcceptingCommissions,
        )
        .slice(0, 4),
    [snap.artistProfiles],
  );

  async function handleCopyVoucher() {
    try {
      await navigator.clipboard.writeText("NANA20");
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
    setCopiedCode(true);
    pushToast({
      tone: "success",
      title: "Đã sao chép mã NANA20",
      detail: "Giảm 20% cho đơn hàng từ $15 trở lên tại bước thanh toán.",
    });
    window.setTimeout(() => setCopiedCode(false), 2200);
  }

  return (
    <main>
      {/* 1. Compact Merchandising Hero (Unity Asset Store clarity) */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
        <div className="ns-wrap py-10 lg:py-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono-num text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {approvedAssets.length} Assets đã kiểm duyệt · Unity · Unreal · Godot
              </p>
              <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold leading-[1.15] tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[42px]">
                Kho Game Assets kiểm duyệt và thuê Artist thiết kế riêng
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
                Tìm kiếm mô hình 3D xem trước trực tiếp bằng WebGL, 2D sprite, hiệu ứng
                VFX, âm thanh 48kHz có bản nghe thử và đặt đơn Commission giữ quỹ trung
                gian minh bạch.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/assets"
                  className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--ink-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
                >
                  Khám phá Assets
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/commissions"
                  className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-inset)]"
                >
                  Thuê Artist Commission
                </Link>
              </div>

              <dl className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-[var(--border-subtle)] pt-5">
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Tài nguyên mở bán</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-bold text-[var(--ink-primary)]">
                    {approvedAssets.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Phiên bản Snapshot</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-bold text-[var(--ink-primary)]">
                    {snap.assetVersions.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Artist nhận đơn</dt>
                  <dd className="font-mono-num mt-0.5 text-lg font-bold text-[var(--ink-primary)]">
                    {commissionArtists.length} Studio
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right: 2x2 Real Crawled Asset Showcase Grid */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              {heroAssets.map((asset, idx) => (
                <Link
                  key={asset.assetId}
                  href={`/assets/${asset.slug}`}
                  className={`group relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ${
                    idx === 0 ? "col-span-2 aspect-[21/9]" : "aspect-[16/10]"
                  }`}
                >
                  <img
                    src={asset.thumbnailUrl}
                    alt={asset.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
                    <div className="min-w-0">
                      {idx === 0 && asset.previewMediaType === "glb" && (
                        <span className="mb-1 inline-flex items-center gap-1 rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                          <Box className="h-3 w-3" />
                          3D Interactive Preview
                        </span>
                      )}
                      <p className="truncate text-sm font-semibold">{asset.title}</p>
                    </div>
                    <span className="font-mono-num shrink-0 rounded bg-black/65 px-2 py-0.5 text-xs font-semibold">
                      {asset.price === 0 ? "FREE" : `$${asset.price.toFixed(2)}`}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Category Quick Strip */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="ns-wrap py-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {rootCategories.map((cat) => {
              const Icon =
                CATEGORY_ICON_MAP[
                  (cat.icon as keyof typeof CATEGORY_ICON_MAP) ?? "box"
                ] ?? Box;
              const count = approvedAssets.filter(
                (a) => a.categoryId === cat.categoryId,
              ).length;
              return (
                <Link
                  key={cat.categoryId}
                  href={`/assets?category=${cat.slug}`}
                  className="flex items-center gap-2.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-elevated)]"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {cat.name}
                    </p>
                    <p className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                      {count} gói
                    </p>
                  </div>
                </Link>
              );
            })}

            <Link
              href="/commissions"
              className="flex items-center gap-2.5 rounded-[var(--radius-sm)] border border-[var(--accent)]/40 bg-[var(--accent-tint)] px-3 py-2.5 transition-colors hover:border-[var(--accent)]"
            >
              <Palette className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--accent)]">
                  Commissions
                </p>
                <p className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
                  {commissionArtists.length} Artist
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Trending & Best Sellers */}
      <section className="ns-wrap pt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
              Tài nguyên nổi bật
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Được tải và mua nhiều nhất bởi cộng đồng làm game tuần này.
            </p>
          </div>
          <Link
            href="/assets?sort=popular"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Xem tất cả
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trendingAssets.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 4. Flash Deals & Promo Voucher Strip */}
      <section className="ns-wrap pt-14">
        <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--sale-tint)] text-[var(--sale)]">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
                Ưu đãi giảm đến 50% &amp; mã giảm thêm 20% toàn sàn
              </h2>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Áp dụng mã{" "}
                <strong className="font-mono-num text-[var(--ink-primary)]">
                  NANA20
                </strong>{" "}
                cho đơn hàng từ $15 trở lên khi thanh toán qua Stripe hoặc PayPal.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyVoucher()}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {copiedCode ? (
              <>
                <Check className="h-4 w-4 text-[var(--success)]" />
                Đã sao chép NANA20
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Sao chép NANA20
              </>
            )}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {onSaleAssets.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 5. Interactive 3D & Audio Preview Picks */}
      <section className="ns-wrap pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
              Xem trước 3D trực tiếp &amp; Nghe thử Audio
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Kiểm tra lưới đa giác 3D (.GLB) bằng Three.js và nghe thử trực tiếp các
              bản âm thanh 48kHz ngay trên trình duyệt trước khi mua.
            </p>
          </div>
          <Link
            href="/assets?preview=3d"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Lọc bản xem 3D
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {interactivePicks.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 6. Free Assets */}
      <section className="ns-wrap pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
              Tài nguyên miễn phí (CC0 &amp; Starter)
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Tải ngay để dựng prototype nhanh với giấy phép thương mại rõ ràng.
            </p>
          </div>
          <Link
            href="/assets?free=1"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Xem tất cả miễn phí
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {freeAssets.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 7. Verified Artists Accepting Commissions (SRS Subsystem 4) */}
      <section className="ns-wrap pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
              Artist đã xác minh nhận Commission
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Đặt thiết kế tài nguyên độc quyền theo yêu cầu: chốt điều khoản, đặt cọc
              giữ quỹ trung gian, duyệt bản Demo và nghiệm thu bàn giao.
            </p>
          </div>
          <Link
            href="/commissions"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            Danh sách Artist
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {commissionArtists.map((profile) => {
            const user = snap.users.find((u) => u.userId === profile.artistId);
            const assetCount = approvedAssets.filter(
              (a) => a.artistId === profile.artistId,
            ).length;
            return (
              <div
                key={profile.artistId}
                className="ns-card flex flex-col justify-between p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded bg-[var(--success-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      Đang mở nhận đơn
                    </span>
                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                      {assetCount} Assets
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[var(--ink-primary)]">
                    {profile.studioName}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                    {user?.fullName} · @{user?.username}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-[var(--ink-secondary)]">
                    {profile.specialty}
                  </p>
                </div>

                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
                    <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                      Từ ${profile.commissionBasePrice ?? 100}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      ~{profile.turnaroundDays ?? 7} ngày
                    </span>
                  </div>
                  <Link
                    href={`/commissions?artist=${profile.artistId}`}
                    className="mt-3 flex h-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                  >
                    Đặt Commission
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
