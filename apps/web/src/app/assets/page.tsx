import { Suspense } from "react";
import { BrowseAssetsClient } from "@/modules/discovery-library/components/BrowseAssetsClient";

export default function AssetsPage() {
  return (
    <Suspense
      fallback={
        <div className="ns-wrap py-12 text-sm text-[var(--ink-muted)]">
          Đang tải danh mục tài nguyên...
        </div>
      }
    >
      <BrowseAssetsClient />
    </Suspense>
  );
}
