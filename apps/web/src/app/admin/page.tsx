import type { Metadata } from "next";
import { AdminConsoleClient } from "@/modules/users-staff/components/AdminConsoleClient";

export const metadata: Metadata = {
  title: "Admin Console",
  description:
    "Moderate submitted game assets, verify artist studios, manage promotional vouchers, control payouts and refunds, and resolve support disputes.",
};

export default function AdminConsolePage() {
  return <AdminConsoleClient />;
}
