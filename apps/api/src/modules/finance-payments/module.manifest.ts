/**
 * Backend NestJS Module Boundary: Finance, Payments & Withdrawals (UC-17..UC-19)
 * Mounted under REST API v1: /api/v1/transactions, /api/v1/studio/withdrawals
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const FINANCE_PAYMENTS_MANIFEST = {
  name: "finance-payments",
  label: "Finance, Payments & Withdrawals",
  useCases: "UC-17..UC-19",
  restPrefix: "/api/v1/transactions, /api/v1/studio/withdrawals",
} as const;
