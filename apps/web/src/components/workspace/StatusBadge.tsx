const POSITIVE = new Set([
  "Approved",
  "Active",
  "OnSale",
  "Paid",
  "Succeeded",
  "Completed",
  "Disbursed",
  "Resolved",
  "Visible",
  "Accepted",
]);

const WARNING = new Set([
  "Pending",
  "PendingPayment",
  "PendingRefund",
  "Requested",
  "Negotiating",
  "AwaitingDeposit",
  "InProgress",
  "DemoSubmitted",
  "Delivered",
  "Investigating",
  "NeedsInfo",
  "High",
  "Medium",
  "Suspended",
]);

const NEGATIVE = new Set([
  "Rejected",
  "Banned",
  "Locked",
  "Frozen",
  "Failed",
  "Refunded",
  "Cancelled",
  "Disputed",
  "Critical",
  "Deleted",
]);

export function StatusBadge({ status }: { status: string }) {
  let cls =
    "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]";

  if (POSITIVE.has(status)) {
    cls =
      "border-[var(--success)]/25 bg-[var(--success-tint)] text-[var(--success)]";
  } else if (NEGATIVE.has(status)) {
    cls = "border-[var(--sale)]/25 bg-[var(--sale-tint)] text-[var(--sale)]";
  } else if (WARNING.has(status)) {
    cls =
      "border-[var(--border-strong)] bg-[var(--accent-tint)] text-[var(--accent-text)]";
  }

  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      {status}
    </span>
  );
}
