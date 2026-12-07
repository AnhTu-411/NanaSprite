"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  User as UserIcon,
  X,
} from "lucide-react";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { formatUsd, getFinalPrice } from "@/core/utils/format";
import { BrandMark } from "./BrandMark";

const NAV_CATEGORIES = [
  { slug: "3d-models", label: "3D" },
  { slug: "2d-sprites", label: "2D" },
  { slug: "vfx-shaders", label: "VFX & Shaders" },
  { slug: "audio-sfx", label: "Audio" },
  { slug: "ui-kits", label: "UI Kits" },
  { slug: "templates-tools", label: "Tools" },
] as const;

export function SiteHeader() {
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    role,
    currentUser,
    cartItems,
    wishlistAssetIds,
    setCartDrawerOpen,
  } = useAppStore();

  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const snapshot = mockRepository.getSnapshot();
  const approvedAssets = useMemo(
    () =>
      snapshot.assets.filter(
        (a) => a.approvalStatus === "Approved" && a.saleStatus === "OnSale",
      ),
    [snapshot.assets],
  );

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return [];
    return approvedAssets
      .filter(
        (a) =>
          a.title.toLowerCase().includes(trimmed) ||
          a.fileFormat.toLowerCase().includes(trimmed),
      )
      .slice(0, 5);
  }, [query, approvedAssets]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchFocused(false);
    const q = query.trim();
    router.push(q ? `/assets?q=${encodeURIComponent(q)}` : "/assets");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-header)] backdrop-blur-md">
      <div className="ns-wrap flex h-16 items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-[var(--ink-primary)]"
          >
            <BrandMark className="h-7 w-7" />
            <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">
              NanaSprite
            </span>
          </Link>

          {/* Primary Nav — Unity Asset Store style concise bar */}
          <nav
            aria-label="Danh mục chính"
            className="hidden items-center gap-1 lg:flex"
          >
            <div
              className="relative"
              onMouseEnter={() => setCatsOpen(true)}
              onMouseLeave={() => setCatsOpen(false)}
            >
              <Link
                href="/assets"
                className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-sm)] px-2.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                Assets
                <ChevronDown className="h-3.5 w-3.5" />
              </Link>

              {catsOpen && (
                <div className="absolute left-0 top-full pt-1.5">
                  <div className="w-[460px] rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 shadow-[var(--shadow-popover)]">
                    <div className="grid grid-cols-2 gap-1.5">
                      {snapshot.categories
                        .filter((c) => c.parentId === null)
                        .map((cat) => {
                          const count = approvedAssets.filter(
                            (a) => a.categoryId === cat.categoryId,
                          ).length;
                          return (
                            <Link
                              key={cat.categoryId}
                              href={`/assets?category=${cat.slug}`}
                              onClick={() => setCatsOpen(false)}
                              className="flex flex-col rounded-[var(--radius-sm)] p-2.5 transition-colors hover:bg-[var(--bg-subtle)]"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-semibold text-[var(--ink-primary)]">
                                  {cat.name}
                                </span>
                                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                                  {count}
                                </span>
                              </div>
                              <span className="mt-0.5 line-clamp-1 text-xs text-[var(--ink-muted)]">
                                {cat.description}
                              </span>
                            </Link>
                          );
                        })}
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-xs">
                      <div className="flex gap-3">
                        <Link
                          href="/assets?onSale=1"
                          onClick={() => setCatsOpen(false)}
                          className="font-medium text-[var(--sale)] hover:underline"
                        >
                          Đang giảm giá
                        </Link>
                        <Link
                          href="/assets?free=1"
                          onClick={() => setCatsOpen(false)}
                          className="font-medium text-[var(--success)] hover:underline"
                        >
                          Miễn phí (CC0)
                        </Link>
                      </div>
                      <Link
                        href="/assets"
                        onClick={() => setCatsOpen(false)}
                        className="font-medium text-[var(--accent)] hover:underline"
                      >
                        Xem tất cả →
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {NAV_CATEGORIES.slice(0, 4).map((item) => (
              <Link
                key={item.slug}
                href={`/assets?category=${item.slug}`}
                className="inline-flex h-9 items-center rounded-[var(--radius-sm)] px-2.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
              >
                {item.label}
              </Link>
            ))}

            <Link
              href="/commissions"
              className="inline-flex h-9 items-center rounded-[var(--radius-sm)] px-2.5 text-sm font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent-tint)]"
            >
              Commissions
            </Link>
          </nav>
        </div>

        {/* Global Search Bar */}
        <div
          ref={searchWrapRef}
          className="relative hidden max-w-md flex-1 md:block"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm 3D, 2D sprite, VFX, SFX, Unity/Godot..."
              aria-label="Tìm kiếm tài nguyên game"
              className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--border-focus)] focus:bg-[var(--bg-canvas)] focus:outline-none"
            />
          </form>

          {searchFocused && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-[var(--shadow-popover)]">
              <div className="divide-y divide-[var(--border-subtle)]">
                {suggestions.map((asset) => {
                  const finalPrice = getFinalPrice(asset);
                  return (
                    <Link
                      key={asset.assetId}
                      href={`/assets/${asset.slug}`}
                      onClick={() => setSearchFocused(false)}
                      className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-[var(--bg-subtle)]"
                    >
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.title}
                        className="h-10 w-14 shrink-0 rounded-[4px] bg-[var(--bg-inset)] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
                          {asset.title}
                        </p>
                        <p className="truncate text-xs text-[var(--ink-muted)]">
                          {asset.fileFormat}
                        </p>
                      </div>
                      <span className="font-mono-num shrink-0 text-xs font-semibold text-[var(--ink-primary)]">
                        {formatUsd(finalPrice)}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleSearchSubmit}
                className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-left text-xs font-medium text-[var(--accent)] hover:underline"
              >
                Xem toàn bộ kết quả cho &ldquo;{query.trim()}&rdquo; →
              </button>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "light" ? "Chuyển sang Dark mode" : "Chuyển sang Light mode"
            }
            title={theme === "light" ? "Dark Pro Studio" : "Light Studio"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <Link
            href="/assets?sort=rating"
            aria-label={`Wishlist (${wishlistAssetIds.length})`}
            title="Wishlist"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <Heart className="h-4 w-4" />
            {wishlistAssetIds.length > 0 && (
              <span className="font-mono-num absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ink-primary)] px-1 text-[10px] font-semibold text-[var(--bg-canvas)]">
                {wishlistAssetIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Mở giỏ hàng (${cartItems.length} sản phẩm)`}
            className="relative inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartItems.length > 0 && (
              <span className="font-mono-num flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-semibold text-[var(--ink-on-accent)]">
                {cartItems.length}
              </span>
            )}
          </button>

          {currentUser ? (
            <Link
              href="/auth"
              className="hidden h-9 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)] sm:inline-flex"
            >
              <UserIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="max-w-[110px] truncate">{currentUser.fullName}</span>
              <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                {role}
              </span>
            </Link>
          ) : (
            <Link
              href="/auth"
              className="inline-flex h-9 items-center rounded-[var(--radius-sm)] bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--ink-on-accent)] transition-colors hover:bg-[var(--accent-hover)]"
            >
              Đăng nhập
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm kiếm 3D, 2D, VFX, Audio..."
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/assets"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] px-3 text-sm font-medium"
            >
              Tất cả Assets
            </Link>
            <Link
              href="/commissions"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center rounded-[var(--radius-sm)] bg-[var(--accent-tint)] px-3 text-sm font-semibold text-[var(--accent)]"
            >
              Commissions
            </Link>
            {NAV_CATEGORIES.map((item) => (
              <Link
                key={item.slug}
                href={`/assets?category=${item.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3 text-sm text-[var(--ink-secondary)]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-[var(--border-subtle)] pt-3">
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] text-sm font-medium"
            >
              Giỏ hàng ({cartItems.length})
            </Link>
            <Link
              href="/auth"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 flex-1 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-sm font-medium text-[var(--ink-on-accent)]"
            >
              {currentUser ? `${role}` : "Đăng nhập"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
