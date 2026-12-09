import type { Asset } from "@nanasprite/shared";

export function getFinalPrice(
  asset: Pick<Asset, "price" | "discountPercent">,
): number {
  if (asset.price <= 0) return 0;
  return Number((asset.price * (1 - asset.discountPercent / 100)).toFixed(2));
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `$${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatUsd(amount: number): string {
  if (amount <= 0) return "FREE";
  return formatCurrency(amount);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
