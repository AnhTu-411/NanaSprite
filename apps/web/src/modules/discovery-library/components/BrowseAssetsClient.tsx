"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Star,
  Volume2,
  X,
} from "lucide-react";
import type { AssetSort, EngineCompatibility } from "@nanasprite/shared";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { getFinalPrice } from "@/core/utils/format";
import { AssetCard } from "@/modules/assets-catalog/components/AssetCard";

const ENGINES: EngineCompatibility[] = [
  "Unity URP",
  "Unity HDRP",
  "Unity Built-in",
  "Unreal Engine 5",
  "Godot 4",
  "Blender",
  "Engine-Agnostic",
];

const SORT_OPTIONS: Array<{ value: AssetSort; label: string }> = [
  { value: "popular", label: "Phổ biến nhất" },
  { value: "newest", label: "Mới phát hành" },
  { value: "rating", label: "Đánh giá cao nhất" },
  { value: "price_asc", label: "Giá: Thấp → Cao" },
  { value: "price_desc", label: "Giá: Cao → Thấp" },
  { value: "discount", label: "Giảm giá nhiều nhất" },
];

const PAGE_SIZE = 18;

export function BrowseAssetsClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const engine = (searchParams.get("engine") ?? "") as EngineCompatibility | "";
  const freeOnly = searchParams.get("free") === "1";
  const onSaleOnly = searchParams.get("onSale") === "1";
  const previewFilter = searchParams.get("preview") ?? "";
  const minRating = Number(searchParams.get("minRating") ?? "0") || 0;
  const maxPrice = Number(searchParams.get("priceMax") ?? "0") || 0;
  const sort = (searchParams.get("sort") as AssetSort) || "popular";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const snap = mockRepository.getSnapshot();
  const rootCategories = useMemo(
    () => snap.categories.filter((c) => c.parentId === null),
    [snap.categories],
  );

  const approvedAssets = useMemo(
    () =>
      snap.assets.filter(
        (a) => a.approvalStatus === "Approved" && a.saleStatus === "OnSale",
      ),
    [snap.assets],
  );

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    if (!("page" in patch)) {
      next.delete("page");
    }
    const qs = next.toString();
    router.push(qs ? `/assets?${qs}` : "/assets", { scroll: false });
  }

  function clearAllFilters() {
    router.push("/assets", { scroll: false });
  }

  const filtered = useMemo(() => {
    let list = [...approvedAssets];
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(needle) ||
          a.shortSummary.toLowerCase().includes(needle) ||
          a.fileFormat.toLowerCase().includes(needle),
      );
    }
    if (category) {
      const target = snap.categories.find(
        (c) => c.slug === category || c.categoryId === category,
      );
      if (target) {
        const children = snap.categories
          .filter((c) => c.parentId === target.categoryId)
          .map((c) => c.categoryId);
        const allowed = new Set([target.categoryId, ...children]);
        list = list.filter((a) => allowed.has(a.categoryId));
      }
    }
    if (engine) {
      list = list.filter((a) => a.engineCompatibility.includes(engine));
    }
    if (freeOnly) {
      list = list.filter((a) => getFinalPrice(a) === 0);
    }
    if (onSaleOnly) {
      list = list.filter((a) => a.price > 0 && a.discountPercent > 0);
    }
    if (previewFilter === "3d") {
      list = list.filter((a) => a.previewMediaType === "glb");
    } else if (previewFilter === "audio") {
      list = list.filter((a) => a.previewMediaType === "audio");
    }
    if (minRating > 0) {
      list = list.filter((a) => a.ratingAvg >= minRating);
    }
    if (maxPrice > 0) {
      list = list.filter((a) => getFinalPrice(a) <= maxPrice);
    }

    list.sort((a, b) => {
      switch (sort) {
        case "newest":
          return b.createdAt.localeCompare(a.createdAt);
        case "rating":
          return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
        case "price_asc":
          return getFinalPrice(a) - getFinalPrice(b);
        case "price_desc":
          return getFinalPrice(b) - getFinalPrice(a);
        case "discount":
          return b.discountPercent - a.discountPercent;
        case "popular":
        default:
          return b.salesCount - a.salesCount || b.viewsCount - a.viewsCount;
      }
    });

    return list;
  }, [
    approvedAssets,
    snap.categories,
    q,
    category,
    engine,
    freeOnly,
    onSaleOnly,
    previewFilter,
    minRating,
    maxPrice,
    sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const activeChips: Array<{ label: string; clear: () => void }> = [];
  if (q) activeChips.push({ label: `Từ khóa: "${q}"`, clear: () => updateParams({ q: null }) });
  if (category) {
    const catName =
      snap.categories.find((c) => c.slug === category)?.name ?? category;
    activeChips.push({
      label: `Danh mục: ${catName}`,
      clear: () => updateParams({ category: null }),
    });
  }
  if (engine) activeChips.push({ label: engine, clear: () => updateParams({ engine: null }) });
  if (freeOnly) activeChips.push({ label: "Miễn phí", clear: () => updateParams({ free: null }) });
  if (onSaleOnly) activeChips.push({ label: "Đang giảm giá", clear: () => updateParams({ onSale: null }) });
  if (previewFilter === "3d")
    activeChips.push({ label: "Có xem trước 3D .GLB", clear: () => updateParams({ preview: null }) });
  if (previewFilter === "audio")
    activeChips.push({ label: "Có nghe thử Audio", clear: () => updateParams({ preview: null }) });
  if (minRating > 0)
    activeChips.push({ label: `Từ ${minRating}★`, clear: () => updateParams({ minRating: null }) });
  if (maxPrice > 0)
    activeChips.push({ label: `Tối đa $${maxPrice}`, clear: () => updateParams({ priceMax: null }) });

  const filterSidebar = (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Danh mục
        </h3>
        <ul className="mt-2.5 space-y-1">
          <li>
            <button
              type="button"
              onClick={() => updateParams({ category: null })}
              className={`flex w-full items-center justify-between rounded-[var(--radius-xs)] px-2.5 py-1.5 text-sm transition-colors ${
                !category
                  ? "bg-[var(--accent-tint)] font-semibold text-[var(--accent)]"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <span>Tất cả danh mục</span>
              <span className="font-mono-num text-xs">{approvedAssets.length}</span>
            </button>
          </li>
          {rootCategories.map((cat) => {
            const count = approvedAssets.filter(
              (a) => a.categoryId === cat.categoryId,
            ).length;
            const active = category === cat.slug;
            return (
              <li key={cat.categoryId}>
                <button
                  type="button"
                  onClick={() =>
                    updateParams({ category: active ? null : cat.slug })
                  }
                  className={`flex w-full items-center justify-between rounded-[var(--radius-xs)] px-2.5 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-[var(--accent-tint)] font-semibold text-[var(--accent)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="font-mono-num text-xs">{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Pricing */}
      <div className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Mức giá &amp; Ưu đãi
        </h3>
        <div className="mt-2.5 space-y-2 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) =>
                updateParams({ free: e.target.checked ? "1" : null })
              }
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            Chỉ tài nguyên miễn phí ($0)
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-[var(--ink-secondary)]">
            <input
              type="checkbox"
              checked={onSaleOnly}
              onChange={(e) =>
                updateParams({ onSale: e.target.checked ? "1" : null })
              }
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            Đang giảm giá
          </label>
          <div className="pt-1">
            <label
              htmlFor="max-price-select"
              className="block text-xs text-[var(--ink-muted)]"
            >
              Ngân sách tối đa
            </label>
            <select
              id="max-price-select"
              value={maxPrice || ""}
              onChange={(e) => updateParams({ priceMax: e.target.value || null })}
              className="mt-1 h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-sm text-[var(--ink-primary)]"
            >
              <option value="">Không giới hạn</option>
              <option value="10">Dưới $10</option>
              <option value="20">Dưới $20</option>
              <option value="30">Dưới $30</option>
            </select>
          </div>
        </div>
      </div>

      {/* Interactive Previews */}
      <div className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Trình xem tương tác
        </h3>
        <div className="mt-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() =>
              updateParams({ preview: previewFilter === "3d" ? null : "3d" })
            }
            className={`flex items-center gap-2 rounded-[var(--radius-xs)] border px-2.5 py-2 text-xs font-medium transition-colors ${
              previewFilter === "3d"
                ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            Có xem trước 3D (.GLB)
          </button>
          <button
            type="button"
            onClick={() =>
              updateParams({
                preview: previewFilter === "audio" ? null : "audio",
              })
            }
            className={`flex items-center gap-2 rounded-[var(--radius-xs)] border px-2.5 py-2 text-xs font-medium transition-colors ${
              previewFilter === "audio"
                ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                : "border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Có nghe thử Audio
          </button>
        </div>
      </div>

      {/* Engine Compatibility */}
      <div className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Tương thích Engine
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {ENGINES.map((eng) => {
            const active = engine === eng;
            return (
              <button
                key={eng}
                type="button"
                onClick={() => updateParams({ engine: active ? null : eng })}
                className={`rounded-[var(--radius-xs)] border px-2 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {eng}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rating */}
      <div className="border-t border-[var(--border-subtle)] pt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Đánh giá tối thiểu
        </h3>
        <div className="mt-2.5 space-y-1">
          {[4.5, 4.0].map((r) => {
            const active = minRating === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() =>
                  updateParams({ minRating: active ? null : String(r) })
                }
                className={`flex w-full items-center gap-1.5 rounded-[var(--radius-xs)] px-2.5 py-1.5 text-sm ${
                  active
                    ? "bg-[var(--accent-tint)] font-semibold text-[var(--accent)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <Star className="h-3.5 w-3.5 fill-[var(--star)] text-[var(--star)]" />
                <span>Từ {r.toFixed(1)} sao trở lên</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <main className="ns-wrap py-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight sm:text-3xl">
            Khám phá Game Assets
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Hiển thị{" "}
            <strong className="font-mono-num text-[var(--ink-primary)]">
              {filtered.length}
            </strong>{" "}
            tài nguyên đã qua kiểm duyệt
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm font-medium lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Bộ lọc
          </button>

          <label htmlFor="sort-select" className="sr-only">
            Sắp xếp theo
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-sm font-medium text-[var(--ink-primary)]"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--sale)] hover:text-[var(--sale)]"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Xóa tất cả bộ lọc
          </button>
        </div>
      )}

      {/* 2-Column Unity Workbench Layout */}
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Desktop Sticky Sidebar */}
        <aside className="sticky top-24 hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 lg:block">
          {filterSidebar}
        </aside>

        {/* Results Grid */}
        <div>
          {pageItems.length === 0 ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-6 py-16 text-center">
              <p className="text-base font-semibold text-[var(--ink-primary)]">
                Không tìm thấy tài nguyên khớp với bộ lọc
              </p>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Thử nới lỏng tiêu chí giá, định dạng Engine hoặc xóa từ khóa tìm kiếm.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 inline-flex h-10 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {pageItems.map((asset) => (
                  <AssetCard key={asset.assetId} asset={asset} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <nav
                  aria-label="Phân trang"
                  className="mt-8 flex items-center justify-between border-t border-[var(--border-subtle)] pt-5"
                >
                  <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                    Trang {safePage} / {totalPages}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() =>
                        updateParams({ page: String(safePage - 1) })
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 text-xs font-medium disabled:opacity-40 hover:bg-[var(--bg-subtle)]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Trước
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => updateParams({ page: String(p) })}
                          className={`font-mono-num inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-xs font-semibold ${
                            p === safePage
                              ? "bg-[var(--accent)] text-white"
                              : "border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          {p}
                        </button>
                      ),
                    )}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        updateParams({ page: String(safePage + 1) })
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 text-xs font-medium disabled:opacity-40 hover:bg-[var(--bg-subtle)]"
                    >
                      Sau
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc tài nguyên"
        >
          <aside className="h-full w-80 max-w-[85vw] overflow-y-auto bg-[var(--bg-canvas)] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold">Bộ lọc tìm kiếm</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Đóng bộ lọc"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {filterSidebar}
          </aside>
          <div
            className="flex-1"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}
    </main>
  );
}
