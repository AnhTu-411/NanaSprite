"use client";

import Link from "next/link";
import { Box, Check, Heart, ShoppingCart, Star, Volume2 } from "lucide-react";
import type { Asset } from "@nanasprite/shared";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { formatUsd, getFinalPrice } from "@/core/utils/format";

interface AssetCardProps {
  asset: Asset;
}

export function AssetCard({ asset }: AssetCardProps) {
  const {
    cartItems,
    wishlistAssetIds,
    libraryAssetIds,
    addToCart,
    toggleWishlist,
    setCartDrawerOpen,
  } = useAppStore();

  const snap = mockRepository.getSnapshot();
  const artistProfile = snap.artistProfiles.find(
    (p) => p.artistId === asset.artistId,
  );
  const studioName = artistProfile?.studioName ?? "Verified Studio";

  const finalPrice = getFinalPrice(asset);
  const isWishlisted = wishlistAssetIds.includes(asset.assetId);
  const isOwned = libraryAssetIds.includes(asset.assetId);
  const isInCart = cartItems.some((c) => c.assetId === asset.assetId);

  return (
    <article className="ns-card ns-card-interactive group flex flex-col overflow-hidden">
      {/* 16:10 Media Frame — no caption beneath image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-inset)]">
        <Link href={`/assets/${asset.slug}`} className="block h-full w-full">
          <img
            src={asset.thumbnailUrl}
            alt={asset.title}
            loading="lazy"
            className="ns-thumb-zoom h-full w-full object-cover"
          />
        </Link>

        {/* Functional top-left indicators (only when genuinely present) */}
        <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5">
          {asset.price > 0 && asset.discountPercent > 0 && (
            <span className="font-mono-num rounded-[4px] bg-[var(--sale)] px-1.5 py-0.5 text-[11px] font-bold text-white">
              -{asset.discountPercent}%
            </span>
          )}
          {asset.previewMediaType === "glb" && (
            <span className="inline-flex items-center gap-1 rounded-[4px] bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Box className="h-3 w-3" />
              3D
            </span>
          )}
          {asset.previewMediaType === "audio" && (
            <span className="inline-flex items-center gap-1 rounded-[4px] bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Volume2 className="h-3 w-3" />
              Audio
            </span>
          )}
        </div>

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={() => void toggleWishlist(asset.assetId)}
          aria-label={
            isWishlisted
              ? `Bỏ lưu ${asset.title} khỏi Wishlist`
              : `Lưu ${asset.title} vào Wishlist`
          }
          className={`absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
            isWishlisted
              ? "border-transparent bg-[var(--sale)] text-white"
              : "border-white/20 bg-black/55 text-white opacity-90 hover:bg-black/80"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isWishlisted ? "fill-current" : ""}`} />
        </button>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-3.5">
        <p className="truncate text-xs font-medium text-[var(--ink-muted)]">
          {studioName}
        </p>

        <Link
          href={`/assets/${asset.slug}`}
          className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent)]"
        >
          {asset.title}
        </Link>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
          <Star className="h-3.5 w-3.5 fill-[var(--star)] text-[var(--star)]" />
          <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
            {asset.ratingAvg.toFixed(1)}
          </span>
          <span className="font-mono-num text-[var(--ink-muted)]">
            ({asset.ratingCount})
          </span>
          <span className="text-[var(--border-strong)]">·</span>
          <span className="truncate text-[var(--ink-muted)]">
            {asset.engineCompatibility[0]}
          </span>
        </div>

        {/* Footer Price + Action */}
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`font-mono-num text-base font-bold ${
                finalPrice === 0
                  ? "text-[var(--success)]"
                  : "text-[var(--ink-primary)]"
              }`}
            >
              {formatUsd(finalPrice)}
            </span>
            {asset.price > 0 && asset.discountPercent > 0 && (
              <span className="font-mono-num text-xs text-[var(--ink-muted)] line-through">
                ${asset.price.toFixed(2)}
              </span>
            )}
          </div>

          {isOwned ? (
            <Link
              href={`/assets/${asset.slug}`}
              className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-xs)] bg-[var(--success-tint)] px-2.5 text-xs font-semibold text-[var(--success)]"
            >
              <Check className="h-3.5 w-3.5" />
              Đã sở hữu
            </Link>
          ) : isInCart ? (
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--accent)] bg-[var(--accent-tint)] px-2.5 text-xs font-semibold text-[var(--accent)]"
            >
              <Check className="h-3.5 w-3.5" />
              Trong giỏ
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void addToCart(asset.assetId)}
              aria-label={`Thêm ${asset.title} vào giỏ hàng`}
              className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Thêm
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
