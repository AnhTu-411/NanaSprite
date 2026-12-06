/**
 * Backend NestJS Module Boundary: Identity & Access (UC-01..UC-04)
 * Mounted under REST API v1: /api/v1/auth, /api/v1/users/me, /api/v1/artists/apply
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const IDENTITY_ACCESS_MANIFEST = {
  name: "identity-access",
  label: "Identity & Access",
  useCases: "UC-01..UC-04",
  restPrefix: "/api/v1/auth, /api/v1/users/me, /api/v1/artists/apply",
} as const;
