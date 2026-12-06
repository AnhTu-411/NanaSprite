/**
 * Backend NestJS Module Boundary: System Taxonomy, Config & Analytics (UC-33..UC-35)
 * Mounted under REST API v1: /api/v1/categories, /api/v1/system/config
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const SYSTEM_ADMIN_MANIFEST = {
  name: "system-admin",
  label: "System Taxonomy, Config & Analytics",
  useCases: "UC-33..UC-35",
  restPrefix: "/api/v1/categories, /api/v1/system/config",
} as const;
