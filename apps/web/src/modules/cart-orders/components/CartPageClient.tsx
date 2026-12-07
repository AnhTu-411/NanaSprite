"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { formatUsd, getFinalPrice } from "@/core/utils/format";

export function CartPageClient() {
  const {
    currentUser,
    cartItems,
    removeFromCart,
    toggleCartSelection,
    clearCart,
  } = useAppStore();

  const snap = mockRepository.getSnapshot();
  const detailed = cartItems
    .map((ci) => {
      const asset = snap.assets.find((a) => a.assetId === ci.assetId);
      return asset ? { cartItem: ci, asset } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const selectedItems = detailed.filter((d) => d.cartItem.selectedForBuylist);
  const subtotal = selectedItems.reduce(
    (sum, item) => sum + getFinalPrice(item.asset),
    0,
  );

  if (!currentUser) {
    return (
      <main className="ns-wrap py-16 text-center">
        <h1 className="text-2xl font-bold">Shopping Cart</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Sign in with a Buyer or Artist account to manage your cart and buylist.
        </p>
        <Link
          href="/auth"
          className="ns-btn-primary mt-5 inline-flex h-10 items-center rounded-[var(--radius-sm)] px-4 text-sm font-semibold"
        >
          Sign In
        </Link>
      </main>
    );
  }

  return (
    <main className="ns-wrap py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Cart &amp; Buylist</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Select the assets you want to include in your next checkout order.
          </p>
        </div>

        {detailed.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Cart
          </button>
        )}
      </div>

      {detailed.length === 0 ? (
        <div className="mt-8 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-16 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
          <p className="mt-3 text-base font-semibold">Your cart is empty</p>
          <Link
            href="/assets"
            className="ns-btn-primary mt-4 inline-flex h-10 items-center rounded-[var(--radius-sm)] px-5 text-sm font-semibold"
          >
            Browse Assets
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {detailed.map(({ cartItem, asset }) => {
              const finalPrice = getFinalPrice(asset);
              return (
                <div
                  key={asset.assetId}
                  className="ns-card flex items-center gap-4 p-4"
                >
                  <input
                    type="checkbox"
                    checked={cartItem.selectedForBuylist}
                    onChange={() => toggleCartSelection(asset.assetId)}
                    aria-label={`Include ${asset.title} in buylist`}
                    className="h-4 w-4 shrink-0 rounded accent-[var(--accent)]"
                  />
                  <Link
                    href={`/assets/${asset.slug}`}
                    className="h-16 w-24 shrink-0 overflow-hidden rounded-[var(--radius-xs)] bg-[var(--bg-inset)]"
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
                      className="line-clamp-1 text-sm font-bold text-[var(--ink-primary)] hover:text-[var(--accent-text)]"
                    >
                      {asset.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {asset.fileFormat} · v{asset.latestVersion}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono-num text-base font-bold">
                      {formatUsd(finalPrice)}
                    </p>
                    <button
                      type="button"
                      onClick={() => void removeFromCart(asset.assetId)}
                      className="mt-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--sale)]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="ns-card p-5 lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="text-base font-bold">Buylist Summary</h2>
            <dl className="mt-4 space-y-2.5 border-b border-[var(--border-subtle)] pb-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--ink-secondary)]">Selected assets</dt>
                <dd className="font-mono-num font-semibold">
                  {selectedItems.length} / {detailed.length}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--ink-secondary)]">Subtotal</dt>
                <dd className="font-mono-num text-lg font-bold text-[var(--ink-primary)]">
                  {formatUsd(subtotal)}
                </dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              aria-disabled={selectedItems.length === 0}
              className={`mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] text-sm font-semibold transition-colors ${
                selectedItems.length === 0
                  ? "pointer-events-none bg-[var(--border-strong)] text-[var(--ink-muted)]"
                  : "ns-btn-primary"
              }`}
            >
              Proceed to Checkout
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-2.5 text-center text-xs text-[var(--ink-muted)]">
              Apply voucher codes (NANA20, INDIE5, STRIPE15) at the next step.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
