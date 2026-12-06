import { z } from "zod";
import {
  EngineCompatibilitySchema,
  PaymentMethodSchema,
  ReportPrioritySchema,
  ReportTargetTypeSchema,
  VoucherDiscountTypeSchema,
  VoucherScopeTypeSchema,
} from "./enums.js";

// ============================================================================
// REST API v1 Standard Contracts (RFC 7807 + Pagination + OpenAPI Ready)
// ============================================================================

export const REST_API_PREFIX = "/api/v1" as const;

export const REST_ENDPOINTS = {
  // 1. Identity & Access
  authRegister: `${REST_API_PREFIX}/auth/register`,
  authLogin: `${REST_API_PREFIX}/auth/login`,
  authLogout: `${REST_API_PREFIX}/auth/logout`,
  meProfile: `${REST_API_PREFIX}/users/me`,
  applyArtist: `${REST_API_PREFIX}/artists/apply`,

  // 2. Assets Catalog & Snapshots
  assets: `${REST_API_PREFIX}/assets`,
  assetBySlug: (slug: string) => `${REST_API_PREFIX}/assets/${slug}`,
  assetVersions: (assetId: string) => `${REST_API_PREFIX}/assets/${assetId}/versions`,
  studioAssets: `${REST_API_PREFIX}/studio/assets`,
  adminAssetReview: (assetId: string) =>
    `${REST_API_PREFIX}/admin/assets/${assetId}/review`,

  // 3. Discovery, Wishlist & Library
  wishlist: `${REST_API_PREFIX}/wishlist`,
  library: `${REST_API_PREFIX}/library`,
  libraryDownload: (assetId: string) =>
    `${REST_API_PREFIX}/library/${assetId}/download`,

  // 4. Commissions
  commissions: `${REST_API_PREFIX}/commissions`,
  commissionById: (id: string) => `${REST_API_PREFIX}/commissions/${id}`,
  commissionDemo: (id: string) => `${REST_API_PREFIX}/commissions/${id}/demos`,
  commissionPay: (id: string) => `${REST_API_PREFIX}/commissions/${id}/payments`,

  // 5. Cart & Orders
  cart: `${REST_API_PREFIX}/cart/items`,
  orders: `${REST_API_PREFIX}/orders`,

  // 6. Finance & Withdrawals
  transactions: `${REST_API_PREFIX}/transactions`,
  studioRevenue: `${REST_API_PREFIX}/studio/revenue`,
  studioWithdrawals: `${REST_API_PREFIX}/studio/withdrawals`,
  adminWithdrawals: `${REST_API_PREFIX}/admin/withdrawals`,

  // 7. Vouchers
  vouchers: `${REST_API_PREFIX}/vouchers`,
  validateVoucher: `${REST_API_PREFIX}/vouchers/validate`,
  adminVouchers: `${REST_API_PREFIX}/admin/vouchers`,

  // 8. Invoices
  invoices: `${REST_API_PREFIX}/invoices`,
  invoicePdf: (id: string) => `${REST_API_PREFIX}/invoices/${id}/pdf`,

  // 9. Reviews
  assetReviews: (assetId: string) => `${REST_API_PREFIX}/assets/${assetId}/reviews`,
  reviewReply: (reviewId: string) => `${REST_API_PREFIX}/reviews/${reviewId}/reply`,
  reviewAnalytics: `${REST_API_PREFIX}/studio/reviews/analytics`,

  // 10. Support & Reports
  reports: `${REST_API_PREFIX}/reports`,
  adminReports: `${REST_API_PREFIX}/admin/reports`,

  // 11. Users & Staff
  adminUsers: `${REST_API_PREFIX}/admin/users`,
  adminArtistApplications: `${REST_API_PREFIX}/admin/artist-applications`,
  superAdminStaff: `${REST_API_PREFIX}/super-admin/staff`,
  adminLogs: `${REST_API_PREFIX}/super-admin/audit-logs`,

  // 12. System Admin
  categories: `${REST_API_PREFIX}/categories`,
  tags: `${REST_API_PREFIX}/tags`,
  systemConfig: `${REST_API_PREFIX}/system/config`,
  systemAnalytics: `${REST_API_PREFIX}/system/analytics`,

  // Webhooks & Realtime SSE
  stripeWebhook: `${REST_API_PREFIX}/webhooks/stripe`,
  paypalWebhook: `${REST_API_PREFIX}/webhooks/paypal`,
  notificationsStream: `${REST_API_PREFIX}/notifications/stream`,
} as const;

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const AssetSortSchema = z.enum([
  "popular",
  "newest",
  "rating",
  "price_asc",
  "price_desc",
  "discount",
]);
export type AssetSort = z.infer<typeof AssetSortSchema>;

export const AssetQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(), // slug or categoryId
  tags: z.array(z.string()).optional(),
  format: z.string().optional(),
  engine: EngineCompatibilitySchema.optional(),
  priceMin: z.number().nonnegative().optional(),
  priceMax: z.number().nonnegative().optional(),
  freeOnly: z.boolean().optional(),
  onSaleOnly: z.boolean().optional(),
  minRating: z.number().min(1).max(5).optional(),
  artistId: z.string().optional(),
  sort: AssetSortSchema.default("popular"),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(60).default(20),
});
export type AssetQuery = z.infer<typeof AssetQuerySchema>;

export const CreateOrderDtoSchema = z.object({
  assetIds: z.array(z.string()).min(1),
  voucherCode: z.string().optional(),
  paymentMethod: PaymentMethodSchema,
  idempotencyKey: z.string().min(8),
});
export type CreateOrderDto = z.infer<typeof CreateOrderDtoSchema>;

export const ValidateVoucherDtoSchema = z.object({
  code: z.string().min(1),
  subtotal: z.number().nonnegative(),
  categoryIds: z.array(z.string()).default([]),
  paymentMethod: PaymentMethodSchema.optional(),
});
export type ValidateVoucherDto = z.infer<typeof ValidateVoucherDtoSchema>;

export const CreateCommissionDtoSchema = z.object({
  artistId: z.string(),
  title: z.string().min(4),
  requirements: z.string().min(20),
  budget: z.number().positive(),
  deadline: z.string(),
  referenceUrls: z.array(z.string()).default([]),
});
export type CreateCommissionDto = z.infer<typeof CreateCommissionDtoSchema>;

export const CreateAssetDtoSchema = z.object({
  title: z.string().min(3),
  categoryId: z.string(),
  shortSummary: z.string().min(10),
  description: z.string().min(20),
  usageGuide: z.string().min(10),
  price: z.number().nonnegative(),
  discountPercent: z.number().min(0).max(100).default(0),
  fileFormat: z.string().min(2),
  engineCompatibility: z.array(EngineCompatibilitySchema).min(1),
  tagIds: z.array(z.string()).min(1),
  thumbnailUrl: z.string(),
  previewUrl: z.string().nullable().default(null),
  submitForReview: z.boolean().default(true),
});
export type CreateAssetDto = z.infer<typeof CreateAssetDtoSchema>;

export const CreateVoucherDtoSchema = z.object({
  code: z.string().min(3).max(32),
  description: z.string().default(""),
  discountType: VoucherDiscountTypeSchema,
  discountValue: z.number().positive(),
  minOrderValue: z.number().nonnegative().default(0),
  maxUses: z.number().int().positive(),
  scopeType: VoucherScopeTypeSchema.default("All"),
  scopeTargets: z.array(z.string()).default([]),
  validFrom: z.string(),
  validTo: z.string(),
});
export type CreateVoucherDto = z.infer<typeof CreateVoucherDtoSchema>;

export const CreateReportDtoSchema = z.object({
  targetType: ReportTargetTypeSchema,
  targetId: z.string(),
  title: z.string().min(4),
  reason: z.string().min(10),
  evidenceUrl: z.string().nullable().default(null),
  priority: ReportPrioritySchema.default("Medium"),
});
export type CreateReportDto = z.infer<typeof CreateReportDtoSchema>;

export interface SseNotificationEvent {
  id: string;
  eventType:
    | "asset.reviewed"
    | "commission.updated"
    | "order.paid"
    | "withdrawal.reviewed"
    | "report.resolved";
  title: string;
  message: string;
  targetUrl?: string;
  createdAt: string;
}
