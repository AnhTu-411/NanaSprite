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
        <h1 className="text-2xl font-bold">Giỏ hàng (UC-15)</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          Vui lòng đăng nhập bằng tài khoản Buyer hoặc Artist để quản lý giỏ hàng.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-flex h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-sm font-semibold text-white"
        >
          Đăng nhập ngay
        </Link>
      </main>
    );
  }

  return (
    <main className="ns-wrap py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold sm:text-3xl">
            Giỏ hàng &amp; Danh sách mua (Buylist)
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Tích chọn các Asset muốn đưa vào đơn thanh toán tiếp theo (UC-15).
          </p>
        </div>

        {detailed.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa toàn bộ giỏ hàng
          </button>
        )}
      </div>

      {detailed.length === 0 ? (
        <div className="mt-8 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-16 text-center">
          <ShoppingBag className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
          <p className="mt-3 text-base font-semibold">Giỏ hàng chưa có Asset nào</p>
          <Link
            href="/assets"
            className="mt-4 inline-flex h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Khám phá kho Assets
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
                    aria-label={`Chọn ${asset.title} vào Buylist`}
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
                      className="line-clamp-1 text-sm font-bold text-[var(--ink-primary)] hover:text-[var(--accent)]"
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
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="ns-card p-5 lg:sticky lg:top-24 lg:col-span-4">
            <h2 className="text-base font-bold">Tóm tắt Buylist</h2>
            <dl className="mt-4 space-y-2.5 border-b border-[var(--border-subtle)] pb-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--ink-secondary)]">Số Asset đã chọn</dt>
                <dd className="font-mono-num font-semibold">
                  {selectedItems.length} / {detailed.length}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--ink-secondary)]">Tạm tính</dt>
                <dd className="font-mono-num text-lg font-bold text-[var(--ink-primary)]">
                  {formatUsd(subtotal)}
                </dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              aria-disabled={selectedItems.length === 0}
              className={`mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] text-sm font-semibold text-white transition-colors ${
                selectedItems.length === 0
                  ? "pointer-events-none bg-[var(--border-strong)]"
                  : "bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
              }`}
            >
              Chuyển sang Thanh toán
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-2.5 text-center text-xs text-[var(--ink-muted)]">
              Áp dụng mã Voucher (NANA20, INDIE5, STRIPE15) ở bước tiếp theo.
            </p>
          </aside>
        </div>
      )}
    </main>
  );
}
