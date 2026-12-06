/**
 * Backend NestJS Module Boundary: Discovery, Wishlist & Library (UC-09..UC-11)
 * Mounted under REST API v1: /api/v1/wishlist, /api/v1/library
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const DISCOVERY_LIBRARY_MANIFEST = {
  name: "discovery-library",
  label: "Discovery, Wishlist & Library",
  useCases: "UC-09..UC-11",
  restPrefix: "/api/v1/wishlist, /api/v1/library",
} as const;
