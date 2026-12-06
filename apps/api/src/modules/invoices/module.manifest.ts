/**
 * Backend NestJS Module Boundary: Invoices & PDF Export (UC-22..UC-25)
 * Mounted under REST API v1: /api/v1/invoices
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const INVOICES_MANIFEST = {
  name: "invoices",
  label: "Invoices & PDF Export",
  useCases: "UC-22..UC-25",
  restPrefix: "/api/v1/invoices",
} as const;
