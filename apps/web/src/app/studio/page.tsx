import { Suspense } from "react";
import { ArtistStudioClient } from "@/modules/assets-catalog/components/ArtistStudioClient";

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="ns-wrap py-12 text-sm text-[var(--ink-muted)]">
          Loading Artist Studio...
        </div>
      }
    >
      <ArtistStudioClient />
    </Suspense>
  );
}
