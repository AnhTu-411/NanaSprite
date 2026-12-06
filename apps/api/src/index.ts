import { REST_API_PREFIX, REST_ENDPOINTS } from "@nanasprite/shared";

export const API_BOOTSTRAP_INFO = {
  service: "nanasprite-api",
  architecture: "NestJS Modular Monolith (12 modules)",
  apiPrefix: REST_API_PREFIX,
  endpointCount: Object.keys(REST_ENDPOINTS).length,
} as const;

export * from "./modules/identity-access/module.manifest.js";
export * from "./modules/assets-catalog/module.manifest.js";
export * from "./modules/discovery-library/module.manifest.js";
export * from "./modules/commissions/module.manifest.js";
export * from "./modules/cart-orders/module.manifest.js";
export * from "./modules/finance-payments/module.manifest.js";
export * from "./modules/vouchers/module.manifest.js";
export * from "./modules/invoices/module.manifest.js";
export * from "./modules/reviews/module.manifest.js";
export * from "./modules/support-reports/module.manifest.js";
export * from "./modules/users-staff/module.manifest.js";
export * from "./modules/system-admin/module.manifest.js";
