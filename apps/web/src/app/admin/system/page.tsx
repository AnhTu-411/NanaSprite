import type { Metadata } from "next";
import { SuperAdminConsoleClient } from "@/modules/system-admin/components/SuperAdminConsoleClient";

export const metadata: Metadata = {
  title: "Super Admin System Console",
  description:
    "Manage admin staff roles, inspect immutable audit logs, maintain category and tag taxonomies, tune platform configuration, and analyze global revenue.",
};

export default function SuperAdminSystemPage() {
  return <SuperAdminConsoleClient />;
}
