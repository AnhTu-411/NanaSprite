import { z } from "zod";

export const UserRoleSchema = z.enum([
  "Guest",
  "Buyer",
  "Artist",
  "Admin",
  "SuperAdmin",
]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AccountStatusSchema = z.enum([
  "Pending",
  "Active",
  "Suspended",
  "Banned",
]);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const AuthProviderSchema = z.enum(["Local", "Google", "Discord"]);
export type AuthProvider = z.infer<typeof AuthProviderSchema>;

export const ArtistVerificationStatusSchema = z.enum([
  "Pending",
  "Approved",
  "Rejected",
]);
export type ArtistVerificationStatus = z.infer<
  typeof ArtistVerificationStatusSchema
>;

export const AssetApprovalStatusSchema = z.enum([
  "Draft",
  "Pending",
  "Approved",
  "Rejected",
]);
export type AssetApprovalStatus = z.infer<typeof AssetApprovalStatusSchema>;

export const AssetSaleStatusSchema = z.enum([
  "OnSale",
  "Hidden",
  "Discontinued",
  "Locked",
]);
export type AssetSaleStatus = z.infer<typeof AssetSaleStatusSchema>;

export const EngineCompatibilitySchema = z.enum([
  "Unity URP",
  "Unity HDRP",
  "Unity Built-in",
  "Unreal Engine 5",
  "Godot 4",
  "Blender",
  "Engine-Agnostic",
]);
export type EngineCompatibility = z.infer<typeof EngineCompatibilitySchema>;

export const PreviewMediaTypeSchema = z.enum(["image", "video", "glb", "audio"]);
export type PreviewMediaType = z.infer<typeof PreviewMediaTypeSchema>;

export const CommissionProgressStatusSchema = z.enum([
  "Requested",
  "Negotiating",
  "AwaitingDeposit",
  "InProgress",
  "DemoSubmitted",
  "Delivered",
  "Accepted",
  "Completed",
  "Rejected",
  "Disputed",
  "Refunded",
  "Cancelled",
]);
export type CommissionProgressStatus = z.infer<
  typeof CommissionProgressStatusSchema
>;

export const VoucherDiscountTypeSchema = z.enum(["Percentage", "FixedAmount"]);
export type VoucherDiscountType = z.infer<typeof VoucherDiscountTypeSchema>;

export const VoucherScopeTypeSchema = z.enum([
  "All",
  "Category",
  "AssetGroup",
  "PaymentMethod",
]);
export type VoucherScopeType = z.infer<typeof VoucherScopeTypeSchema>;

export const PaymentMethodSchema = z.enum(["Stripe", "PayPal", "Free"]);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const OrderStatusSchema = z.enum([
  "PendingPayment",
  "Paid",
  "Cancelled",
  "Refunded",
]);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const InvoiceTypeSchema = z.enum([
  "AssetOrder",
  "CommissionDeposit",
  "CommissionFinal",
]);
export type InvoiceType = z.infer<typeof InvoiceTypeSchema>;

export const InvoiceStatusSchema = z.enum([
  "Paid",
  "PendingRefund",
  "Refunded",
  "Cancelled",
]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const TransactionTypeSchema = z.enum([
  "Purchase",
  "Deposit",
  "FinalPayment",
  "Withdrawal",
  "Refund",
]);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

export const TransactionStatusSchema = z.enum([
  "Pending",
  "Succeeded",
  "Failed",
  "Frozen",
]);
export type TransactionStatus = z.infer<typeof TransactionStatusSchema>;

export const WithdrawalStatusSchema = z.enum([
  "Pending",
  "Approved",
  "Rejected",
  "Disbursed",
]);
export type WithdrawalStatus = z.infer<typeof WithdrawalStatusSchema>;

export const ReviewStatusSchema = z.enum(["Visible", "Hidden", "Deleted"]);
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>;

export const ReportTargetTypeSchema = z.enum([
  "Asset",
  "Artist",
  "Review",
  "Transaction",
  "Commission",
  "System",
]);
export type ReportTargetType = z.infer<typeof ReportTargetTypeSchema>;

export const ReportPrioritySchema = z.enum(["Low", "Medium", "High", "Critical"]);
export type ReportPriority = z.infer<typeof ReportPrioritySchema>;

export const ReportStatusSchema = z.enum([
  "Open",
  "Investigating",
  "NeedsInfo",
  "Resolved",
  "Dismissed",
]);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;
