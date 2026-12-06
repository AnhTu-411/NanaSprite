/**
 * Backend NestJS Module Boundary: Users, Staff RBAC & Audit Logs (UC-31..UC-32)
 * Mounted under REST API v1: /api/v1/admin/users, /api/v1/super-admin/staff
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const USERS_STAFF_MANIFEST = {
  name: "users-staff",
  label: "Users, Staff RBAC & Audit Logs",
  useCases: "UC-31..UC-32",
  restPrefix: "/api/v1/admin/users, /api/v1/super-admin/staff",
} as const;
