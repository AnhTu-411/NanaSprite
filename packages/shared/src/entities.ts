import { z } from "zod";
import {
  AccountStatusSchema,
  ArtistVerificationStatusSchema,
  AssetApprovalStatusSchema,
  AssetSaleStatusSchema,
  AuthProviderSchema,
  CommissionProgressStatusSchema,
  EngineCompatibilitySchema,
  InvoiceStatusSchema,
  InvoiceTypeSchema,
  OrderStatusSchema,
  PaymentMethodSchema,
  PreviewMediaTypeSchema,
  ReportPrioritySchema,
  ReportStatusSchema,
  ReportTargetTypeSchema,
  ReviewStatusSchema,
  TransactionStatusSchema,
  TransactionTypeSchema,
  UserRoleSchema,
  VoucherDiscountTypeSchema,
  VoucherScopeTypeSchema,
  WithdrawalStatusSchema,
} from "./enums.js";

// ============================================================================
// 1. IDENTITY & ACCESS (UC-01 -> UC-04)
// ============================================================================

export const SocialLinksSchema = z.object({
  website: z.string().optional(),
  artstation: z.string().optional(),
  x: z.string().optional(),
  github: z.string().optional(),
  discord: z.string().optional(),
});
export type SocialLinks = z.infer<typeof SocialLinksSchema>;

export const UserSchema = z.object({
  userId: z.string(),
  email: z.string().email(),
  username: z.string().min(3),
  fullName: z.string().min(1),
  role: UserRoleSchema,
  avatarUrl: z.string().nullable(),
  bannerUrl: z.string().nullable(),
  bio: z.string().default(""),
  socialLinks: SocialLinksSchema.default({}),
  authProvider: AuthProviderSchema,
  accountStatus: AccountStatusSchema,
  createdAt: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const ArtistProfileSchema = z.object({
  artistId: z.string(), // PK + FK -> User.userId
  studioName: z.string(),
  specialty: z.string(),
  portfolioUrl: z.string(),
  payoutInfo: z.string(), // Masked display / encrypted on backend
  legalInfo: z.string().nullable(),
  taxInfo: z.string().nullable(),
  verificationStatus: ArtistVerificationStatusSchema,
  revenue: z.number().nonnegative(),
  pendingRevenue: z.number().nonnegative().default(0),
  approvedAt: z.string().nullable(),
  rejectedReason: z.string().nullable().default(null),
  // ERD Enhancement #3: Commission readiness (BR12-1)
  isAcceptingCommissions: z.boolean().default(false),
  commissionBasePrice: z.number().nonnegative().nullable().default(null),
  turnaroundDays: z.number().int().positive().nullable().default(null),
});
export type ArtistProfile = z.infer<typeof ArtistProfileSchema>;

// ============================================================================
// 2. SYSTEM TAXONOMY: CATEGORY & TAG (UC-33)
// ============================================================================

export const CategorySchema = z.object({
  categoryId: z.string(),
  name: z.string(),
  slug: z.string(),
  parentId: z.string().nullable(),
  description: z.string().default(""),
  icon: z.string().optional(),
});
export type Category = z.infer<typeof CategorySchema>;

export const TagSchema = z.object({
  tagId: z.string(),
  name: z.string(),
  slug: z.string(),
});
export type Tag = z.infer<typeof TagSchema>;

// ============================================================================
// 3. ASSETS CATALOG & SNAPSHOTS (UC-05 -> UC-08)
// ============================================================================

export const AssetMediaItemSchema = z.object({
  id: z.string(),
  type: PreviewMediaTypeSchema,
  url: z.string(),
  posterUrl: z.string().optional(),
  label: z.string().optional(),
  durationSec: z.number().optional(),
});
export type AssetMediaItem = z.infer<typeof AssetMediaItemSchema>;

export const AssetVersionSchema = z.object({
  versionId: z.string(),
  assetId: z.string(),
  versionNumber: z.string(),
  fileUrl: z.string(),
  fileChecksum: z.string(),
  fileSizeBytes: z.number().int().nonnegative(),
  changelog: z.string(),
  isDefault: z.boolean().default(false),
  createdAt: z.string(),
});
export type AssetVersion = z.infer<typeof AssetVersionSchema>;

export const AssetSchema = z.object({
  assetId: z.string(),
  artistId: z.string(),
  categoryId: z.string(),
  title: z.string(),
  slug: z.string(),
  shortSummary: z.string(),
  description: z.string(),
  // ERD Enhancement #2: Marketplace & UC-05/08/11 metadata
  usageGuide: z.string(),
  price: z.number().nonnegative(),
  discountPercent: z.number().min(0).max(100).default(0),
  thumbnailUrl: z.string(),
  previewUrl: z.string().nullable(),
  previewMediaType: PreviewMediaTypeSchema.default("image"),
  gallery: z.array(AssetMediaItemSchema).default([]),
  fileFormat: z.string(),
  fileSizeBytes: z.number().int().nonnegative(),
  engineCompatibility: z.array(EngineCompatibilitySchema).default(["Engine-Agnostic"]),
  license: z.string().default("Standard Commercial License"),
  sourceAttribution: z.string().optional(),
  sourceUrl: z.string().optional(),
  approvalStatus: AssetApprovalStatusSchema,
  rejectionReason: z.string().nullable().default(null),
  saleStatus: AssetSaleStatusSchema,
  tagIds: z.array(z.string()).default([]),
  ratingAvg: z.number().min(0).max(5).default(0),
  ratingCount: z.number().int().nonnegative().default(0),
  viewsCount: z.number().int().nonnegative().default(0),
  salesCount: z.number().int().nonnegative().default(0),
  latestVersion: z.string().default("1.0.0"),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Asset = z.infer<typeof AssetSchema>;

// ============================================================================
// 4. DISCOVERY, WISHLIST & OWNED LIBRARY (UC-09 -> UC-11)
// ============================================================================

export const WishlistItemSchema = z.object({
  wishlistId: z.string(),
  userId: z.string(),
  assetId: z.string(),
  addedAt: z.string(),
});
export type WishlistItem = z.infer<typeof WishlistItemSchema>;

export const LibraryAssetSchema = z.object({
  libraryId: z.string(),
  userId: z.string(),
  assetId: z.string(),
  orderId: z.string(),
  purchasedAt: z.string(),
  downloadCount: z.number().int().nonnegative().default(0),
  lastDownloadedVersion: z.string().nullable().default(null),
});
export type LibraryAsset = z.infer<typeof LibraryAssetSchema>;

// ============================================================================
// 5. CART, VOUCHERS & ORDERS (UC-15, UC-16, UC-20, UC-21)
// ============================================================================

export const CartItemSchema = z.object({
  cartItemId: z.string(),
  userId: z.string(),
  assetId: z.string(),
  quantity: z.number().int().positive().default(1),
  selectedForBuylist: z.boolean().default(true),
  addedAt: z.string(),
});
export type CartItem = z.infer<typeof CartItemSchema>;

export const VoucherSchema = z.object({
  voucherId: z.string(),
  code: z.string(),
  description: z.string().default(""),
  discountType: VoucherDiscountTypeSchema,
  discountValue: z.number().positive(),
  minOrderValue: z.number().nonnegative().default(0),
  maxUses: z.number().int().positive(),
  // ERD Enhancement #4: Usage tracking & scoping (UC-20, UC-21)
  usedCount: z.number().int().nonnegative().default(0),
  scopeType: VoucherScopeTypeSchema.default("All"),
  scopeTargets: z.array(z.string()).default([]),
  validFrom: z.string(),
  validTo: z.string(),
  isActive: z.boolean().default(true),
});
export type Voucher = z.infer<typeof VoucherSchema>;

export const OrderItemSchema = z.object({
  orderItemId: z.string(),
  orderId: z.string(),
  assetId: z.string(),
  assetTitleSnapshot: z.string(),
  versionNumberSnapshot: z.string(),
  unitPrice: z.number().nonnegative(),
  quantity: z.number().int().positive().default(1),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderSchema = z.object({
  orderId: z.string(),
  buyerId: z.string(),
  voucherId: z.string().nullable(),
  voucherCodeSnapshot: z.string().nullable().default(null),
  subtotalAmount: z.number().nonnegative(),
  discountAmount: z.number().nonnegative(),
  totalAmount: z.number().nonnegative(),
  paymentMethod: PaymentMethodSchema,
  status: OrderStatusSchema,
  items: z.array(OrderItemSchema).default([]),
  createdAt: z.string(),
});
export type Order = z.infer<typeof OrderSchema>;

// ============================================================================
// 6. COMMISSIONS & ESCROW WORKFLOW (UC-12 -> UC-14)
// ============================================================================

// ERD Enhancement #5: Immutable milestone/demo event history (NFR13-1)
export const CommissionEventSchema = z.object({
  eventId: z.string(),
  commissionId: z.string(),
  actorId: z.string(),
  eventType: z.enum([
    "Created",
    "TermsProposed",
    "Accepted",
    "Rejected",
    "DepositPaid",
    "ProgressUpdated",
    "DemoUploaded",
    "RevisionRequested",
    "Delivered",
    "Approved",
    "FinalPaid",
    "Disputed",
    "Refunded",
  ]),
  note: z.string(),
  attachmentUrl: z.string().nullable().default(null),
  createdAt: z.string(),
});
export type CommissionEvent = z.infer<typeof CommissionEventSchema>;

export const CommissionSchema = z.object({
  commissionId: z.string(),
  buyerId: z.string(),
  artistId: z.string(),
  title: z.string(),
  requirements: z.string(),
  agreedTerms: z.string().nullable(),
  budget: z.number().positive(),
  depositAmount: z.number().nonnegative(),
  progressStatus: CommissionProgressStatusSchema,
  deadline: z.string(),
  revisionLimit: z.number().int().nonnegative().default(2),
  referenceUrls: z.array(z.string()).default([]),
  demoUrl: z.string().nullable(),
  deliverableUrl: z.string().nullable(),
  rejectReason: z.string().nullable().default(null),
  acceptedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  events: z.array(CommissionEventSchema).default([]),
});
export type Commission = z.infer<typeof CommissionSchema>;

// ============================================================================
// 7. FINANCE, TRANSACTIONS, WITHDRAWALS & INVOICES (UC-17 -> UC-19, UC-22 -> UC-25)
// ============================================================================

export const TransactionSchema = z.object({
  transactionId: z.string(),
  userId: z.string(),
  orderId: z.string().nullable(),
  commissionId: z.string().nullable(),
  type: TransactionTypeSchema,
  amount: z.number().nonnegative(),
  platformFee: z.number().nonnegative(),
  paymentGateway: PaymentMethodSchema,
  gatewayRef: z.string(),
  status: TransactionStatusSchema,
  isSuspicious: z.boolean().default(false),
  flagReason: z.string().nullable().default(null),
  createdAt: z.string(),
});
export type Transaction = z.infer<typeof TransactionSchema>;

export const WithdrawalRequestSchema = z.object({
  withdrawalId: z.string(),
  artistId: z.string(),
  amount: z.number().positive(),
  payoutDestination: z.string(),
  status: WithdrawalStatusSchema,
  reviewedBy: z.string().nullable(),
  reviewNote: z.string().nullable().default(null),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
});
export type WithdrawalRequest = z.infer<typeof WithdrawalRequestSchema>;

// ERD Enhancement #1: Invoice supports both Asset Orders & Commissions (UC-22)
export const InvoiceSchema = z.object({
  invoiceId: z.string(),
  invoiceNumber: z.string(),
  invoiceType: InvoiceTypeSchema,
  buyerId: z.string(),
  orderId: z.string().nullable(),
  commissionId: z.string().nullable(),
  transactionId: z.string(),
  subtotalAmount: z.number().nonnegative(),
  discountAmount: z.number().nonnegative(),
  totalAmount: z.number().nonnegative(),
  issuedAt: z.string(),
  pdfUrl: z.string().nullable(),
  status: InvoiceStatusSchema,
  statusReason: z.string().nullable().default(null),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

// ============================================================================
// 8. REVIEWS & ARTIST REPLIES (UC-26 -> UC-28)
// ============================================================================

export const ReviewReplySchema = z.object({
  replyId: z.string(),
  reviewId: z.string(),
  artistId: z.string(),
  content: z.string(),
  isPinned: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ReviewReply = z.infer<typeof ReviewReplySchema>;

export const ReviewSchema = z.object({
  reviewId: z.string(),
  assetId: z.string(),
  buyerId: z.string(),
  versionId: z.string().nullable(),
  versionNumber: z.string().nullable().default(null),
  rating: z.number().int().min(1).max(5),
  comment: z.string(),
  mediaUrl: z.string().nullable(),
  status: ReviewStatusSchema,
  isEdited: z.boolean().default(false),
  reply: ReviewReplySchema.nullable().default(null),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Review = z.infer<typeof ReviewSchema>;

// ============================================================================
// 9. SUPPORT REPORTS, AUDIT LOGS & SYSTEM CONFIG (UC-29 -> UC-35)
// ============================================================================

export const ReportSchema = z.object({
  reportId: z.string(),
  reporterId: z.string(),
  targetType: ReportTargetTypeSchema,
  targetId: z.string(),
  title: z.string(),
  reason: z.string(),
  evidenceUrl: z.string().nullable(),
  priority: ReportPrioritySchema,
  status: ReportStatusSchema,
  handledBy: z.string().nullable(),
  resolutionNote: z.string().nullable().default(null),
  createdAt: z.string(),
  resolvedAt: z.string().nullable().default(null),
});
export type Report = z.infer<typeof ReportSchema>;

export const AdminLogSchema = z.object({
  logId: z.string(),
  actorId: z.string(),
  actionType: z.string(),
  targetTable: z.string(),
  targetId: z.string(),
  details: z.string(),
  createdAt: z.string(),
});
export type AdminLog = z.infer<typeof AdminLogSchema>;

export const SystemConfigSchema = z.object({
  configKey: z.string(),
  configValue: z.string(),
  description: z.string(),
  updatedBy: z.string(),
  updatedAt: z.string(),
});
export type SystemConfig = z.infer<typeof SystemConfigSchema>;
