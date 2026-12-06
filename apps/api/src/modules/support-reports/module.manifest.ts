/**
 * Backend NestJS Module Boundary: Support Reports & Disputes (UC-29..UC-30)
 * Mounted under REST API v1: /api/v1/reports
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const SUPPORT_REPORTS_MANIFEST = {
  name: "support-reports",
  label: "Support Reports & Disputes",
  useCases: "UC-29..UC-30",
  restPrefix: "/api/v1/reports",
} as const;
