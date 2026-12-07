import { Suspense } from "react";
import { CommissionsDirectoryClient } from "@/modules/commissions/components/CommissionsDirectoryClient";

export default function CommissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="ns-wrap py-12 text-sm text-[var(--ink-muted)]">
          Đang tải danh sách Artist Commissions...
        </div>
      }
    >
      <CommissionsDirectoryClient />
    </Suspense>
  );
}
