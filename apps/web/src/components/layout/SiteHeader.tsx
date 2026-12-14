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
import { BrandLogo } from "./BrandMark";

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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const primaryWorkspace = useMemo(() => {
    switch (role) {
      case "Artist":
        return { href: "/studio", label: "Artist Studio" };
      case "Admin":
        return { href: "/admin", label: "Admin Console" };
      case "SuperAdmin":
        return { href: "/admin/system", label: "System Console" };
      case "Buyer":
        return { href: "/account", label: "My Account" };
      default:
        return { href: "/auth", label: "Sign In" };
    }
  }, [role]);

  const roleWorkspaceLinks = useMemo(() => {
    const links: Array<{ href: string; label: string; hint: string }> = [];
    if (role !== "Guest") {
      links.push({
        href: "/account",
        label: "Buyer Account & Library",
        hint: "Owned assets, wishlist, invoices",
      });
    }
    if (role === "Artist" || role === "Admin" || role === "SuperAdmin") {
      links.push({
        href: "/studio",
        label: "Artist Studio",
        hint: "Uploads, snapshots, payouts",
      });
    }
    if (role === "Admin" || role === "SuperAdmin") {
      links.push({
        href: "/admin",
        label: "Admin Operations",
        hint: "Moderation, vouchers, refunds",
      });
    }
    if (role === "SuperAdmin") {
      links.push({
        href: "/admin/system",
        label: "Super Admin System",
        hint: "Staff, audit logs, config",
      });
    }
    return links;
  }, [role]);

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
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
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
    <header className="sticky top-0 z-40 border-b border-[var(--header-border)] bg-[var(--bg-header)] text-[var(--header-ink)] backdrop-blur-md">
      <div className="ns-wrap flex h-16 items-center justify-between gap-4">
        {/* Brand + Primary Navigation */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            aria-label="NanaSprite Home"
            className="flex shrink-0 items-center"
          >
            <BrandLogo inverted />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            <div
              className="relative"
              onMouseEnter={() => setCatsOpen(true)}
              onMouseLeave={() => setCatsOpen(false)}
            >
              <Link
                href="/assets"
                className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-sm)] px-2.5 text-sm font-medium text-[var(--header-ink-muted)] transition-colors hover:bg-[var(--header-surface)] hover:text-[var(--header-ink)]"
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
                          className="font-semibold text-[var(--sale)] hover:underline"
                        >
                          On Sale
                        </Link>
                        <Link
                          href="/assets?free=1"
                          onClick={() => setCatsOpen(false)}
                          className="font-semibold text-[var(--success)] hover:underline"
                        >
                          Free (CC0)
                        </Link>
                      </div>
                      <Link
                        href="/assets"
                        onClick={() => setCatsOpen(false)}
                        className="font-semibold text-[var(--accent-text)] hover:underline"
                      >
                        Browse all →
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
                className="inline-flex h-9 items-center rounded-[var(--radius-sm)] px-2.5 text-sm font-medium text-[var(--header-ink-muted)] transition-colors hover:bg-[var(--header-surface)] hover:text-[var(--header-ink)]"
              >
                {item.label}
              </Link>
            ))}

            <Link
              href="/commissions"
              className="inline-flex h-9 items-center rounded-[var(--radius-sm)] px-2.5 text-sm font-semibold text-[var(--header-accent)] transition-colors hover:bg-[#FFC86A]/15"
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
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A198B8]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for assets"
              aria-label="Search game assets"
              className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--header-border)] bg-[#1A172B]/80 pl-9 pr-3 text-sm text-[var(--header-ink)] placeholder:text-[#A198B8] transition-colors focus:border-[var(--brand-honey)] focus:bg-[#1A172B] focus:outline-none"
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
                className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-left text-xs font-semibold text-[var(--accent-text)] hover:underline"
              >
                View all results for &ldquo;{query.trim()}&rdquo; →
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
              theme === "light" ? "Switch to Dark mode" : "Switch to Light mode"
            }
            title={theme === "light" ? "Dark Arcade mode" : "Honey Light mode"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--header-ink-muted)] transition-colors hover:bg-[var(--header-surface)] hover:text-[var(--header-ink)]"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <Link
            href={currentUser ? "/account?tab=wishlist" : "/auth"}
            aria-label={`Wishlist (${wishlistAssetIds.length})`}
            title="Wishlist"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--header-ink-muted)] transition-colors hover:bg-[var(--header-surface)] hover:text-[var(--header-ink)]"
          >
            <Heart className="h-4 w-4" />
            {wishlistAssetIds.length > 0 && (
              <span className="font-mono-num absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-cream)] px-1 text-[10px] font-bold text-[var(--brand-ink)]">
                {wishlistAssetIds.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={`Open cart (${cartItems.length} items)`}
            className="relative inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-sm font-medium text-[var(--header-ink-muted)] transition-colors hover:bg-[var(--header-surface)] hover:text-[var(--header-ink)]"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartItems.length > 0 && (
              <span className="font-mono-num flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand-amber)] px-1.5 text-[11px] font-bold text-[var(--brand-ink)]">
                {cartItems.length}
              </span>
            )}
          </button>

          {currentUser ? (
            <div ref={userMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-label="Open workspace menu"
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--header-border)] bg-[var(--header-surface)] px-3 text-xs font-medium text-[var(--header-ink)] transition-colors hover:border-[#FFC86A]/55"
              >
                <UserIcon className="h-3.5 w-3.5 text-[var(--header-accent)]" />
                <span className="max-w-[110px] truncate">
                  {currentUser.fullName}
                </span>
                <span className="rounded bg-[#242039] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--header-accent)]">
                  {role === "SuperAdmin" ? "Super Admin" : role}
                </span>
                <ChevronDown className="h-3 w-3 text-[var(--header-ink-muted)]" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-2 shadow-[var(--shadow-popover)]">
                  <div className="border-b border-[var(--border-subtle)] px-2.5 pb-2 pt-1">
                    <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                      {currentUser.fullName}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-muted)]">
                      {currentUser.email}
                    </p>
                  </div>
                  <div className="mt-1.5 space-y-0.5">
                    {roleWorkspaceLinks.map((ws) => (
                      <Link
                        key={ws.href}
                        href={ws.href}
                        onClick={() => setUserMenuOpen(false)}
                        className="block rounded-[var(--radius-xs)] px-2.5 py-2 transition-colors hover:bg-[var(--bg-subtle)]"
                      >
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">
                          {ws.label}
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          {ws.hint}
                        </p>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-1.5 border-t border-[var(--border-subtle)] pt-1.5">
                    <Link
                      href="/auth"
                      onClick={() => setUserMenuOpen(false)}
                      className="block rounded-[var(--radius-xs)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      Switch Account / Sign Out
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth"
              className="ns-btn-primary inline-flex h-9 items-center rounded-[var(--radius-sm)] px-3.5 text-sm font-semibold"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] text-[var(--header-ink-muted)] hover:bg-[var(--header-surface)] hover:text-[var(--header-ink)] lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-4 text-[var(--ink-primary)] lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for assets"
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/assets"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] px-3 text-sm font-medium"
            >
              All Assets
            </Link>
            <Link
              href="/commissions"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-11 items-center rounded-[var(--radius-sm)] bg-[var(--accent-tint)] px-3 text-sm font-semibold text-[var(--accent-text)]"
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
              Cart ({cartItems.length})
            </Link>
            <Link
              href={primaryWorkspace.href}
              onClick={() => setMobileMenuOpen(false)}
              className="ns-btn-primary flex h-11 flex-1 items-center justify-center rounded-[var(--radius-sm)] text-sm font-semibold"
            >
              {primaryWorkspace.label}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
