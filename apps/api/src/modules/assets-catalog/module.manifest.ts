/**
 * Backend NestJS Module Boundary: Assets Catalog & Snapshots (UC-05..UC-08)
 * Mounted under REST API v1: /api/v1/assets, /api/v1/studio/assets
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const ASSETS_CATALOG_MANIFEST = {
  name: "assets-catalog",
  label: "Assets Catalog & Snapshots",
  useCases: "UC-05..UC-08",
  restPrefix: "/api/v1/assets, /api/v1/studio/assets",
} as const;
