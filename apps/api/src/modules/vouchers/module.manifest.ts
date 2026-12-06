/**
 * Backend NestJS Module Boundary: Vouchers & Promotions (UC-20..UC-21)
 * Mounted under REST API v1: /api/v1/vouchers
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const VOUCHERS_MANIFEST = {
  name: "vouchers",
  label: "Vouchers & Promotions",
  useCases: "UC-20..UC-21",
  restPrefix: "/api/v1/vouchers",
} as const;
