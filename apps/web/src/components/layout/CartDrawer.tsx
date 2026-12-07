"use client";

import Link from "next/link";
import { ShoppingBag, Trash2, X } from "lucide-react";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { formatUsd, getFinalPrice } from "@/core/utils/format";

export function CartDrawer() {
  const { cartDrawerOpen, setCartDrawerOpen, cartItems, removeFromCart } =
    useAppStore();

  if (!cartDrawerOpen) return null;

  const snap = mockRepository.getSnapshot();
  const detailedItems = cartItems
    .map((ci) => {
      const asset = snap.assets.find((a) => a.assetId === ci.assetId);
      return asset ? { cartItem: ci, asset } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailedItems.reduce(
    (sum, item) => sum + getFinalPrice(item.asset),
    0,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng"
    >
      <div
        className="flex-1"
        onClick={() => setCartDrawerOpen(false)}
        aria-hidden="true"
      />
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-[var(--shadow-popover)]">
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-base font-semibold">
              Giỏ hàng ({detailedItems.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Đóng giỏ hàng"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {detailedItems.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                Giỏ hàng đang trống
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Khám phá 3D models, 2D sprites, VFX và Audio để thêm vào giỏ.
              </p>
              <Link
                href="/assets"
                onClick={() => setCartDrawerOpen(false)}
                className="mt-4 inline-flex h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-sm font-medium text-[var(--ink-on-accent)] hover:bg-[var(--accent-hover)]"
              >
                Khám phá Assets
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {detailedItems.map(({ asset }) => {
                const finalPrice = getFinalPrice(asset);
                return (
                  <li key={asset.assetId} className="flex gap-3 py-3.5">
                    <Link
                      href={`/assets/${asset.slug}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="h-14 w-20 shrink-0 overflow-hidden rounded-[var(--radius-xs)] bg-[var(--bg-inset)]"
                    >
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.title}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/assets/${asset.slug}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="line-clamp-1 text-sm font-medium text-[var(--ink-primary)] hover:text-[var(--accent)]"
                      >
                        {asset.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        {asset.fileFormat}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="font-mono-num text-sm font-semibold">
                          {formatUsd(finalPrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(asset.assetId)}
                          aria-label={`Xóa ${asset.title}`}
                          className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs text-[var(--ink-muted)] hover:bg-[var(--sale-tint)] hover:text-[var(--sale)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Xóa
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {detailedItems.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--ink-secondary)]">Tạm tính</span>
              <span className="font-mono-num text-base font-bold text-[var(--ink-primary)]">
                {formatUsd(subtotal)}
              </span>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <Link
                href="/checkout"
                onClick={() => setCartDrawerOpen(false)}
                className="flex h-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-sm font-semibold text-[var(--ink-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
              >
                Tiến hành thanh toán
              </Link>
              <Link
                href="/cart"
                onClick={() => setCartDrawerOpen(false)}
                className="flex h-10 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-inset)]"
              >
                Xem chi tiết giỏ hàng & Buylist
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
