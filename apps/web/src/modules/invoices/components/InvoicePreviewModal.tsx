"use client";

import { Printer, X } from "lucide-react";
import type { Invoice } from "@nanasprite/shared";
import { BrandLogo } from "@/components/layout/BrandMark";
import { StatusBadge } from "@/components/workspace/StatusBadge";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { formatDate, formatUsd } from "@/core/utils/format";

export function InvoicePreviewModal({
  invoice,
  onClose,
}: {
  invoice: Invoice;
  onClose: () => void;
}) {
  const snap = mockRepository.getSnapshot();
  const buyer = snap.users.find((u) => u.userId === invoice.buyerId);
  const order = invoice.orderId
    ? snap.orders.find((o) => o.orderId === invoice.orderId)
    : null;
  const commission = invoice.commissionId
    ? snap.commissions.find((c) => c.commissionId === invoice.commissionId)
    : null;
  const txn = snap.transactions.find(
    (t) => t.transactionId === invoice.transactionId,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#242039]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice ${invoice.invoiceNumber}`}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-[var(--shadow-popover)]">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-3.5 print:hidden">
          <p className="font-mono-num text-xs font-semibold text-[var(--ink-secondary)]">
            Electronic Tax Invoice · {invoice.invoiceNumber}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="ns-btn-primary inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-xs font-semibold"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-inset)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
            <div>
              <BrandLogo showTagline />
              <p className="mt-3 text-xs text-[var(--ink-muted)]">
                NanaSprite Digital Goods Platform · billing@nanasprite.example
              </p>
            </div>
            <div className="text-left sm:text-right">
              <StatusBadge status={invoice.status} />
              <p className="font-mono-num mt-2 text-lg font-bold text-[var(--ink-primary)]">
                {invoice.invoiceNumber}
              </p>
              <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                Issued {formatDate(invoice.issuedAt)}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Billed To
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
                {buyer?.fullName ?? "Verified Customer"}
              </p>
              <p className="text-[var(--ink-secondary)]">{buyer?.email}</p>
            </div>
            <div className="sm:text-right">
              <p className="font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Payment Reference
              </p>
              <p className="mt-1 font-medium text-[var(--ink-primary)]">
                {invoice.invoiceType} · {txn?.paymentGateway ?? "Stripe"}
              </p>
              <p className="font-mono-num text-[var(--ink-muted)]">
                {txn?.gatewayRef ?? invoice.transactionId}
              </p>
            </div>
          </div>

          {/* Immutable Line Items (BR23-1) */}
          <div className="mt-6 overflow-x-auto rounded-[var(--radius-sm)] border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Item</th>
                  <th className="px-4 py-2.5 font-semibold">Snapshot</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {order ? (
                  order.items.map((it) => (
                    <tr key={it.orderItemId}>
                      <td className="px-4 py-3 font-medium text-[var(--ink-primary)]">
                        {it.assetTitleSnapshot}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-[var(--ink-muted)]">
                        v{it.versionNumberSnapshot}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-right font-semibold">
                        {formatUsd(it.unitPrice)}
                      </td>
                    </tr>
                  ))
                ) : commission ? (
                  <tr>
                    <td className="px-4 py-3 font-medium text-[var(--ink-primary)]">
                      {commission.title} (
                      {invoice.invoiceType === "CommissionDeposit"
                        ? "40% Escrow Deposit"
                        : "Final Balance Settlement"}
                      )
                    </td>
                    <td className="font-mono-num px-4 py-3 text-[var(--ink-muted)]">
                      {commission.commissionId}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-semibold">
                      {formatUsd(invoice.subtotalAmount)}
                    </td>
                  </tr>
                ) : (
                  <tr>
                    <td className="px-4 py-3 font-medium">Digital Asset Purchase</td>
                    <td className="px-4 py-3">—</td>
                    <td className="font-mono-num px-4 py-3 text-right font-semibold">
                      {formatUsd(invoice.subtotalAmount)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <dl className="ml-auto mt-5 max-w-xs space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Subtotal</dt>
              <dd className="font-mono-num font-medium">
                {formatUsd(invoice.subtotalAmount)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">
                Discount{" "}
                {order?.voucherCodeSnapshot
                  ? `(${order.voucherCodeSnapshot})`
                  : ""}
              </dt>
              <dd className="font-mono-num font-semibold text-[var(--success)]">
                -${invoice.discountAmount.toFixed(2)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2.5 text-sm">
              <dt className="font-bold text-[var(--ink-primary)]">Total Paid</dt>
              <dd className="font-mono-num font-bold text-[var(--ink-primary)]">
                {formatUsd(invoice.totalAmount)}
              </dd>
            </div>
          </dl>

          {invoice.statusReason && (
            <div className="mt-5 rounded-[var(--radius-xs)] border border-[var(--sale)]/30 bg-[var(--sale-tint)] px-3.5 py-2.5 text-xs text-[var(--sale)]">
              <strong>Status note:</strong> {invoice.statusReason}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
