/**
 * Backend NestJS Module Boundary: Artist Commissions & Escrow (UC-12..UC-14)
 * Mounted under REST API v1: /api/v1/commissions
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const COMMISSIONS_MANIFEST = {
  name: "commissions",
  label: "Artist Commissions & Escrow",
  useCases: "UC-12..UC-14",
  restPrefix: "/api/v1/commissions",
} as const;
