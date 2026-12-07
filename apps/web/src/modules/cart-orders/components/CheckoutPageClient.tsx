"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  Tag,
  Wallet,
} from "lucide-react";
import type { Invoice, Order, PaymentMethod } from "@nanasprite/shared";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { formatDateVi, formatUsd, getFinalPrice } from "@/core/utils/format";

export function CheckoutPageClient() {
  const { currentUser, cartItems, refreshUserData, pushToast } = useAppStore();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Stripe");
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<{
    order: Order;
    invoice: Invoice;
  } | null>(null);

  const snap = mockRepository.getSnapshot();
  const buylist = cartItems
    .filter((c) => c.selectedForBuylist)
    .map((ci) => snap.assets.find((a) => a.assetId === ci.assetId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const publicVouchers = snap.vouchers.filter((v) => v.isActive);
  const subtotal = Number(
    buylist.reduce((s, a) => s + getFinalPrice(a), 0).toFixed(2),
  );
  const discount = appliedVoucher?.discountAmount ?? 0;
  const total = Math.max(0, Number((subtotal - discount).toFixed(2)));

  async function applyVoucher(
    codeInput?: string,
    overridePaymentMethod?: PaymentMethod,
  ) {
    const code = (codeInput ?? voucherCode).trim().toUpperCase();
    const activePayment = overridePaymentMethod ?? paymentMethod;
    setVoucherCode(code);
    setVoucherError(null);
    if (!code) {
      setAppliedVoucher(null);
      return;
    }
    const res = await mockRepository.validateVoucher({
      code,
      subtotal,
      categoryIds: buylist.map((a) => a.categoryId),
      paymentMethod: activePayment,
    });
    if (!res.valid || !res.voucher) {
      setAppliedVoucher(null);
      setVoucherError(res.reason ?? "Mã Voucher không hợp lệ.");
      return;
    }
    setAppliedVoucher({
      code: res.voucher.code,
      discountAmount: res.discountAmount,
    });
    if (!overridePaymentMethod) {
      pushToast({
        tone: "success",
        title: `Đã áp dụng mã ${res.voucher.code}`,
        detail: `Giảm $${res.discountAmount.toFixed(2)} vào đơn hàng.`,
      });
    }
  }

  async function handlePaymentMethodChange(nextMethod: PaymentMethod) {
    setPaymentMethod(nextMethod);
    if (appliedVoucher) {
      await applyVoucher(appliedVoucher.code, nextMethod);
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || buylist.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const idempotencyKey = `idem_${currentUser.userId}_${Date.now()}`;
      const result = await mockRepository.createOrder(currentUser.userId, {
        assetIds: buylist.map((a) => a.assetId),
        voucherCode: appliedVoucher?.code,
        paymentMethod: total === 0 ? "Free" : paymentMethod,
        idempotencyKey,
      });
      await refreshUserData();
      setCompleted(result);
      pushToast({
        tone: "success",
        title: "Thanh toán thành công (UC-17)",
        detail: `Hóa đơn ${result.invoice.invoiceNumber} đã được phát hành tự động.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Thanh toán thất bại",
        detail: (err as Error).message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (completed) {
    return (
      <main className="ns-wrap py-12">
        <div className="mx-auto max-w-2xl rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 sm:p-8">
          <div className="flex items-center gap-3 text-[var(--success)]">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--ink-primary)]">
                Thanh toán hoàn tất
              </h1>
              <p className="text-sm text-[var(--ink-secondary)]">
                Toàn bộ Asset đã được mở khóa quyền tải xuống vĩnh viễn trong Thư viện.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
              <FileText className="h-4 w-4 text-[var(--accent)]" />
              Hóa đơn điện tử tự động (UC-22)
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <dt className="text-[var(--ink-muted)]">Mã hóa đơn</dt>
                <dd className="font-mono-num font-bold">
                  {completed.invoice.invoiceNumber}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Ngày phát hành</dt>
                <dd className="font-mono-num font-medium">
                  {formatDateVi(completed.invoice.issuedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Cổng thanh toán</dt>
                <dd className="font-medium">{completed.order.paymentMethod}</dd>
              </div>
              <div>
                <dt className="text-[var(--ink-muted)]">Tổng thực trả</dt>
                <dd className="font-mono-num font-bold text-[var(--accent)]">
                  {formatUsd(completed.order.totalAmount)}
                </dd>
              </div>
            </dl>
          </div>

          <ul className="mt-5 divide-y divide-[var(--border-subtle)]">
            {completed.order.items.map((item) => (
              <li
                key={item.orderItemId}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-semibold">{item.assetTitleSnapshot}</p>
                  <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                    Snapshot v{item.versionNumberSnapshot}
                  </p>
                </div>
                <Link
                  href={`/assets/${item.assetId}`}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Tải ngay →
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/assets"
              className="inline-flex h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              Tiếp tục khám phá Assets
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] px-4 text-sm font-semibold"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!currentUser || buylist.length === 0) {
    return (
      <main className="ns-wrap py-16 text-center">
        <h1 className="text-2xl font-bold">Thanh toán đơn hàng (UC-16)</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          {!currentUser
            ? "Vui lòng đăng nhập tài khoản Buyer hoặc Artist để thanh toán."
            : "Chưa có Asset nào được chọn trong Buylist."}
        </p>
        <Link
          href={currentUser ? "/assets" : "/auth"}
          className="mt-5 inline-flex h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-sm font-semibold text-white"
        >
          {currentUser ? "Chọn thêm Assets" : "Đăng nhập ngay"}
        </Link>
      </main>
    );
  }

  return (
    <main className="ns-wrap py-8">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold sm:text-3xl">
          Kiểm tra đơn hàng &amp; Thanh toán
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Hỗ trợ mã giảm giá Voucher (BR16-1), khóa chống gửi trùng Idempotency-Key và
          xuất hóa đơn tự động.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleCheckout(e)}
        className="mt-6 grid items-start gap-8 lg:grid-cols-12"
      >
        {/* Left 7 cols: Items + Payment Method */}
        <div className="space-y-6 lg:col-span-7">
          <section className="ns-card p-5">
            <h2 className="text-base font-bold">
              Danh sách Asset trong đơn ({buylist.length})
            </h2>
            <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
              {buylist.map((asset) => (
                <li
                  key={asset.assetId}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={asset.thumbnailUrl}
                      alt={asset.title}
                      className="h-12 w-18 shrink-0 rounded bg-[var(--bg-inset)] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {asset.title}
                      </p>
                      <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                        {asset.fileFormat} · v{asset.latestVersion}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-sm font-bold">
                    {formatUsd(getFinalPrice(asset))}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="ns-card p-5">
            <h2 className="text-base font-bold">Phương thức thanh toán (ACT-06)</h2>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Hệ thống không lưu số thẻ đầy đủ hay mã CVV — giao dịch xử lý qua cổng
              trung gian (BR17-2).
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void handlePaymentMethodChange("Stripe")}
                className={`flex items-center gap-3 rounded-[var(--radius-sm)] border p-3.5 text-left transition-colors ${
                  paymentMethod === "Stripe"
                    ? "border-[var(--accent)] bg-[var(--accent-tint)]"
                    : "border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <CreditCard className="h-5 w-5 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-bold">Stripe (Thẻ quốc tế)</p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Visa / Mastercard · 3D Secure
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => void handlePaymentMethodChange("PayPal")}
                className={`flex items-center gap-3 rounded-[var(--radius-sm)] border p-3.5 text-left transition-colors ${
                  paymentMethod === "PayPal"
                    ? "border-[var(--accent)] bg-[var(--accent-tint)]"
                    : "border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <Wallet className="h-5 w-5 text-[var(--accent)]" />
                <div>
                  <p className="text-sm font-bold">PayPal Express</p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Xác thực trực tiếp qua ví PayPal
                  </p>
                </div>
              </button>
            </div>
          </section>
        </div>

        {/* Right 5 cols: Voucher + Total */}
        <aside className="ns-card p-5 lg:sticky lg:top-24 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Tag className="h-4 w-4 text-[var(--accent)]" />
            Mã giảm giá Voucher (UC-21)
          </h2>

          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
              placeholder="Nhập mã (VD: NANA20)"
              className="font-mono-num h-10 flex-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm uppercase"
            />
            <button
              type="button"
              onClick={() => void applyVoucher()}
              className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-xs font-semibold hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Áp dụng
            </button>
          </div>

          {voucherError && (
            <p className="mt-2 text-xs font-medium text-[var(--sale)]">
              {voucherError}
            </p>
          )}

          {/* Available Public Vouchers Quick Pick */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {publicVouchers.map((v) => (
              <button
                key={v.voucherId}
                type="button"
                onClick={() => void applyVoucher(v.code)}
                className="font-mono-num rounded-[4px] border border-dashed border-[var(--accent)]/60 bg-[var(--accent-tint)] px-2 py-1 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
              >
                {v.code}
              </button>
            ))}
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Tạm tính</dt>
              <dd className="font-mono-num font-medium">{formatUsd(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">
                Giảm giá {appliedVoucher ? `(${appliedVoucher.code})` : ""}
              </dt>
              <dd className="font-mono-num font-semibold text-[var(--success)]">
                -${discount.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base">
              <dt className="font-bold">Tổng thanh toán</dt>
              <dd className="font-mono-num text-xl font-bold text-[var(--ink-primary)]">
                {formatUsd(total)}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--accent)] text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Đang xác thực giao dịch..."
              : `Xác nhận thanh toán ${formatUsd(total)}`}
          </button>
        </aside>
      </form>
    </main>
  );
}
