/**
 * Backend NestJS Module Boundary: Cart & Orders (UC-15..UC-16)
 * Mounted under REST API v1: /api/v1/cart/items, /api/v1/orders
 * Full NestJS @Module(), Controller, Service, Prisma Repository implemented in Phase 4.
 */
export const CART_ORDERS_MANIFEST = {
  name: "cart-orders",
  label: "Cart & Orders",
  useCases: "UC-15..UC-16",
  restPrefix: "/api/v1/cart/items, /api/v1/orders",
} as const;
