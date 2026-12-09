import { Suspense } from "react";
import { BuyerWorkspaceClient } from "@/modules/identity-access/components/BuyerWorkspaceClient";

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="ns-wrap py-12 text-sm text-[var(--ink-muted)]">
          Loading account workspace...
        </div>
      }
    >
      <BuyerWorkspaceClient />
    </Suspense>
  );
}
