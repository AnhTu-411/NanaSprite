/**
 * Backend NestJS Module Boundary: Reviews, Replies & Analytics (UC-26..UC-28)
 * Mounted under REST API v1: /api/v1/assets/:id/reviews
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const REVIEWS_MANIFEST = {
  name: "reviews",
  label: "Reviews, Replies & Analytics",
  useCases: "UC-26..UC-28",
  restPrefix: "/api/v1/assets/:id/reviews",
} as const;
