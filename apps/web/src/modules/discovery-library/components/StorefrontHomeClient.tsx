"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  Clock,
  Copy,
  Palette,
} from "lucide-react";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { AssetCard } from "@/modules/assets-catalog/components/AssetCard";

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
      title: "Copied code NANA20",
      detail: "20% off orders of $15+ at checkout via Stripe or PayPal.",
    });
    window.setTimeout(() => setCopiedCode(false), 2200);
  }

  return (
    <main>
      {/* 1. Full-Bleed Honey Ink Merchandising Hero (Unity Asset Store clarity, zero SaaS KPI clutter) */}
      <section className="border-b border-[#3a3359] bg-[#242039] text-[#FFF0CB]">
        <div className="ns-wrap py-11 lg:py-14">
          <div className="grid items-center gap-9 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-[#FFF0CB] sm:text-4xl lg:text-[44px]">
                Curated game assets and custom studio commissions.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#D7CAB1]">
                Inspect 3D meshes live in WebGL, audition 48kHz audio packs, or
                commission verified indie artists under milestone escrow — built
                for Unity, Unreal Engine, and Godot.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/assets"
                  className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] bg-[#F19B55] px-5 text-sm font-semibold text-[#242039] transition-colors hover:bg-[#FFC86A]"
                >
                  Browse {approvedAssets.length} Assets
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/commissions"
                  className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-sm)] border border-[#FFF0CB]/30 bg-[#2f2a4a] px-5 text-sm font-semibold text-[#FFF0CB] transition-colors hover:border-[#FFC86A] hover:text-[#FFC86A]"
                >
                  Hire an Artist
                </Link>
              </div>
            </div>

            {/* Right: Balanced 3-Tile Showcase Grid */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-6">
              {heroAssets.map((asset, idx) => (
                <Link
                  key={asset.assetId}
                  href={`/assets/${asset.slug}`}
                  className={`group relative overflow-hidden rounded-[var(--radius-md)] border border-[#FFF0CB]/15 bg-[#2f2a4a] ${
                    idx === 0 ? "col-span-2 aspect-[21/9]" : "aspect-[16/10]"
                  }`}
                >
                  <img
                    src={asset.thumbnailUrl}
                    alt={asset.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a172b]/90 via-[#1a172b]/20 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      {idx === 0 && asset.previewMediaType === "glb" && (
                        <span className="mb-1.5 inline-flex items-center gap-1 rounded-[4px] bg-[#FFC86A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#242039]">
                          <Box className="h-3 w-3" />
                          Interactive 3D Preview
                        </span>
                      )}
                      <p className="truncate text-sm font-semibold text-[#FFF0CB]">
                        {asset.title}
                      </p>
                    </div>
                    <span className="font-mono-num shrink-0 rounded-[4px] bg-[#242039]/85 px-2 py-0.5 text-xs font-semibold text-[#FFC86A]">
                      {asset.price === 0 ? "FREE" : `$${asset.price.toFixed(2)}`}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sleek Unity-Style Horizontal Category Bar (no repetitive icon-box cards) */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
        <div className="ns-wrap flex items-center gap-1.5 overflow-x-auto py-3">
          {rootCategories.map((cat) => {
            const count = approvedAssets.filter(
              (a) => a.categoryId === cat.categoryId,
            ).length;
            return (
              <Link
                key={cat.categoryId}
                href={`/assets?category=${cat.slug}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--accent-tint)] hover:text-[var(--ink-primary)]"
              >
                <span>{cat.name}</span>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                  {count}
                </span>
              </Link>
            );
          })}

          <div className="mx-1 hidden h-5 w-px shrink-0 bg-[var(--border-subtle)] sm:block" />

          <Link
            href="/commissions"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-tint)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-text)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--ink-on-accent)]"
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Commissions</span>
            <span className="font-mono-num text-xs opacity-80">
              ({commissionArtists.length})
            </span>
          </Link>
        </div>
      </section>

      {/* 3. Trending & Best Sellers */}
      <section className="ns-wrap pt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Trending Now</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Most downloaded and purchased packs across Unity, Unreal, and Godot
              teams this week.
            </p>
          </div>
          <Link
            href="/assets?sort=popular"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-text)] hover:underline"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trendingAssets.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 4. Full-Bleed Warm Parchment Deals Band (integrated voucher copy — no gray alert box) */}
      <section className="mt-16 border-y border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-12">
        <div className="ns-wrap">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Flash Deals — Up to 50% Off
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Stack code{" "}
                <strong className="font-mono-num text-[var(--ink-primary)]">
                  NANA20
                </strong>{" "}
                for an extra 20% off orders over $15 at checkout.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleCopyVoucher()}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-focus)] hover:bg-[var(--accent-tint)]"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                    Copied NANA20
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                    Copy NANA20
                  </>
                )}
              </button>
              <Link
                href="/assets?onSale=1"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-text)] hover:underline"
              >
                All deals
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {onSaleAssets.map((asset) => (
              <AssetCard key={asset.assetId} asset={asset} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Interactive 3D & Audio Preview Picks */}
      <section className="ns-wrap pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Interactive 3D &amp; Audio Previews
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Inspect topology and wireframes in Three.js or audition 48kHz audio
              tracks directly in your browser.
            </p>
          </div>
          <Link
            href="/assets?preview=3d"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-text)] hover:underline"
          >
            Filter 3D packs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {interactivePicks.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 6. Free Starter & CC0 Packs */}
      <section className="ns-wrap pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Free Starter Packs (CC0)
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Download immediately for rapid prototyping with clear commercial
              licensing.
            </p>
          </div>
          <Link
            href="/assets?free=1"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-text)] hover:underline"
          >
            All free assets
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {freeAssets.map((asset) => (
            <AssetCard key={asset.assetId} asset={asset} />
          ))}
        </div>
      </section>

      {/* 7. Verified Studios Open for Commissions (real artwork strips, no repeated green badge spam) */}
      <section className="ns-wrap pt-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Verified Studios for Custom Work
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Commission exclusive characters, tilesets, UI, or SFX with 40%
              escrow deposits and milestone demo sign-offs.
            </p>
          </div>
          <Link
            href="/commissions"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[var(--accent-text)] hover:underline"
          >
            All studios
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {commissionArtists.map((profile) => {
            const user = snap.users.find((u) => u.userId === profile.artistId);
            const studioAssets = approvedAssets.filter(
              (a) => a.artistId === profile.artistId,
            );
            const previews = studioAssets.slice(0, 2);
            return (
              <div
                key={profile.artistId}
                className="ns-card ns-card-interactive flex flex-col justify-between overflow-hidden"
              >
                {previews.length > 0 && (
                  <div className="grid grid-cols-2 gap-0.5 bg-[var(--border-subtle)]">
                    {previews.map((sample) => (
                      <div
                        key={sample.assetId}
                        className="aspect-[16/10] overflow-hidden bg-[var(--bg-inset)]"
                      >
                        <img
                          src={sample.thumbnailUrl}
                          alt={sample.title}
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate text-base font-bold text-[var(--ink-primary)]">
                        {profile.studioName}
                      </h3>
                      <span className="font-mono-num shrink-0 text-xs text-[var(--ink-muted)]">
                        {studioAssets.length} packs
                      </span>
                    </div>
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
                        From ${profile.commissionBasePrice ?? 100}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />~
                        {profile.turnaroundDays ?? 7} days
                      </span>
                    </div>
                    <Link
                      href={`/commissions?artist=${profile.artistId}`}
                      className="mt-3 flex h-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--ink-on-accent)]"
                    >
                      Request Commission
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
