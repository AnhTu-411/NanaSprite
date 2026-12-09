"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Brush,
  CheckCircle2,
  Download,
  FileText,
  Flag,
  Heart,
  Library,
  Palette,
  Search,
  ShoppingCart,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import type { Invoice, InvoiceType, ReportTargetType } from "@nanasprite/shared";
import { StatusBadge } from "@/components/workspace/StatusBadge";
import {
  WorkspaceShell,
  type WorkspaceTabItem,
} from "@/components/workspace/WorkspaceShell";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import {
  formatBytes,
  formatDate,
  formatUsd,
  getFinalPrice,
} from "@/core/utils/format";
import { InvoicePreviewModal } from "@/modules/invoices/components/InvoicePreviewModal";

type BuyerTab =
  | "library"
  | "wishlist"
  | "commissions"
  | "invoices"
  | "apply-artist"
  | "reports"
  | "profile";

export function BuyerWorkspaceClient() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as BuyerTab) || "library";

  const {
    currentUser,
    role,
    revision,
    addToCart,
    toggleWishlist,
    refreshUserData,
    bumpRevision,
    pushToast,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<BuyerTab>(initialTab);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as BuyerTab | null;
    if (
      tabParam &&
      [
        "library",
        "wishlist",
        "commissions",
        "invoices",
        "apply-artist",
        "reports",
        "profile",
      ].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [selectedVersions, setSelectedVersions] = useState<Record<string, string>>(
    {},
  );
  const [wishlistQuery, setWishlistQuery] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState<"All" | InvoiceType>("All");
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Commission feedback & dispute state
  const [revisionNote, setRevisionNote] = useState<Record<string, string>>({});
  const [disputeNote, setDisputeNote] = useState<Record<string, string>>({});

  // Apply Artist form state (UC-04)
  const [studioName, setStudioName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [payoutInfo, setPayoutInfo] = useState("");
  const [taxInfo, setTaxInfo] = useState("");
  const [acceptCommissions, setAcceptCommissions] = useState(true);
  const [basePrice, setBasePrice] = useState("120");
  const [turnaroundDays, setTurnaroundDays] = useState("7");

  // New Report form state (UC-29)
  const [reportTargetType, setReportTargetType] =
    useState<ReportTargetType>("System");
  const [reportTargetId, setReportTargetId] = useState("platform_general");
  const [reportTitle, setReportTitle] = useState("");
  const [reportReason, setReportReason] = useState("");

  // Profile & Security state (UC-03)
  const [profileName, setProfileName] = useState(currentUser?.fullName ?? "");
  const [profileUsername, setProfileUsername] = useState(
    currentUser?.username ?? "",
  );
  const [profileBio, setProfileBio] = useState(currentUser?.bio ?? "");
  const [curPassword, setCurPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  void revision;
  const snap = mockRepository.getSnapshot();
  const userId = currentUser?.userId ?? "";

  const ownedLibrary = useMemo(() => {
    const q = libraryQuery.trim().toLowerCase();
    return snap.libraryAssets
      .filter((l) => l.userId === userId)
      .map((l) => {
        const asset = snap.assets.find((a) => a.assetId === l.assetId);
        const versions = snap.assetVersions
          .filter((v) => v.assetId === l.assetId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return asset ? { entry: l, asset, versions } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .filter(
        (x) =>
          !q ||
          x.asset.title.toLowerCase().includes(q) ||
          x.asset.fileFormat.toLowerCase().includes(q),
      );
  }, [snap.libraryAssets, snap.assets, snap.assetVersions, userId, libraryQuery]);

  const wishlistRows = useMemo(() => {
    const q = wishlistQuery.trim().toLowerCase();
    return snap.wishlistItems
      .filter((w) => w.userId === userId)
      .map((w) => {
        const asset = snap.assets.find((a) => a.assetId === w.assetId);
        return asset ? { item: w, asset } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .filter((x) => !q || x.asset.title.toLowerCase().includes(q));
  }, [snap.wishlistItems, snap.assets, userId, wishlistQuery]);

  const myCommissions = useMemo(
    () => snap.commissions.filter((c) => c.buyerId === userId),
    [snap.commissions, userId],
  );

  const myInvoices = useMemo(
    () =>
      snap.invoices
        .filter((i) => i.buyerId === userId)
        .filter(
          (i) => invoiceFilter === "All" || i.invoiceType === invoiceFilter,
        ),
    [snap.invoices, userId, invoiceFilter],
  );

  const myArtistProfile = useMemo(
    () => snap.artistProfiles.find((p) => p.artistId === userId) ?? null,
    [snap.artistProfiles, userId],
  );

  const myReports = useMemo(
    () => snap.reports.filter((r) => r.reporterId === userId),
    [snap.reports, userId],
  );

  const tabs: WorkspaceTabItem<BuyerTab>[] = [
    {
      id: "library",
      label: "Owned Library",
      count: ownedLibrary.length,
      icon: <Library className="h-4 w-4" />,
    },
    {
      id: "wishlist",
      label: "Wishlist",
      count: wishlistRows.length,
      icon: <Heart className="h-4 w-4" />,
    },
    {
      id: "commissions",
      label: "My Commissions",
      count: myCommissions.length,
      icon: <Palette className="h-4 w-4" />,
    },
    {
      id: "invoices",
      label: "Invoices",
      count: snap.invoices.filter((i) => i.buyerId === userId).length,
      icon: <FileText className="h-4 w-4" />,
    },
    {
      id: "apply-artist",
      label: "Apply Artist",
      icon: <Brush className="h-4 w-4" />,
    },
    {
      id: "reports",
      label: "My Reports",
      count: myReports.length,
      icon: <Flag className="h-4 w-4" />,
    },
    {
      id: "profile",
      label: "Profile & Security",
      icon: <UserIcon className="h-4 w-4" />,
    },
  ];

  async function handleDownload(assetId: string, versionNumber: string, title: string) {
    try {
      const res = await mockRepository.recordLibraryDownload(
        userId,
        assetId,
        versionNumber,
      );
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Presigned download ready (v${versionNumber})`,
        detail: `${title} · Total downloads: ${res.libraryItem.downloadCount} (NFR09-1).`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Download blocked",
        detail: (err as Error).message,
      });
    }
  }

  async function handlePayDeposit(commissionId: string) {
    try {
      const res = await mockRepository.buyerPayCommissionDeposit(
        commissionId,
        userId,
        "Stripe",
      );
      bumpRevision();
      pushToast({
        tone: "success",
        title: "40% escrow deposit paid",
        detail: `Invoice ${res.invoice.invoiceNumber} issued automatically.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Deposit failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleRequestRevision(commissionId: string) {
    const note = revisionNote[commissionId] ?? "";
    try {
      await mockRepository.buyerRequestCommissionRevision(
        commissionId,
        userId,
        note,
      );
      setRevisionNote((prev) => ({ ...prev, [commissionId]: "" }));
      bumpRevision();
      pushToast({
        tone: "info",
        title: "Revision feedback sent to studio",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Cannot request revision",
        detail: (err as Error).message,
      });
    }
  }

  async function handleApproveFinal(commissionId: string) {
    try {
      const res = await mockRepository.buyerApproveAndCompleteCommission(
        commissionId,
        userId,
        "Stripe",
      );
      bumpRevision();
      pushToast({
        tone: "success",
        title: "Commission accepted & completed",
        detail: `Final invoice ${res.invoice.invoiceNumber} issued; source files unlocked.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Acceptance failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleOpenDispute(commissionId: string) {
    const reason = disputeNote[commissionId] ?? "";
    try {
      await mockRepository.openCommissionDispute(commissionId, userId, reason);
      setDisputeNote((prev) => ({ ...prev, [commissionId]: "" }));
      bumpRevision();
      pushToast({
        tone: "info",
        title: "Dispute ticket opened",
        detail: "Escrow funds paused pending Admin review.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Unable to open dispute",
        detail: (err as Error).message,
      });
    }
  }

  async function handleApplyArtist(e: React.FormEvent) {
    e.preventDefault();
    try {
      await mockRepository.applyForArtist(userId, {
        studioName,
        specialty,
        portfolioUrl,
        payoutInfo,
        taxInfo: taxInfo || null,
        isAcceptingCommissions: acceptCommissions,
        commissionBasePrice: Number(basePrice) || 120,
        turnaroundDays: Number(turnaroundDays) || 7,
      });
      bumpRevision();
      pushToast({
        tone: "success",
        title: "Artist application submitted",
        detail: "Queued for Admin verification (UC-04 / UC-31).",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Application rejected",
        detail: (err as Error).message,
      });
    }
  }

  async function handleCreateReport(e: React.FormEvent) {
    e.preventDefault();
    try {
      await mockRepository.createReport(userId, {
        targetType: reportTargetType,
        targetId: reportTargetId.trim() || "platform_general",
        title: reportTitle.trim(),
        reason: reportReason.trim(),
        evidenceUrl: null,
        priority: "Medium",
      });
      setReportTitle("");
      setReportReason("");
      bumpRevision();
      pushToast({
        tone: "success",
        title: "Support ticket submitted",
        detail: "Track Admin updates directly in this tab.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Failed to create ticket",
        detail: (err as Error).message,
      });
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      await mockRepository.updateProfile(userId, {
        fullName: profileName,
        username: profileUsername,
        bio: profileBio,
      });
      await refreshUserData();
      pushToast({
        tone: "success",
        title: "Profile updated",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Profile update failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    try {
      await mockRepository.changePassword(userId, curPassword, newPassword);
      setCurPassword("");
      setNewPassword("");
      pushToast({
        tone: "success",
        title: "Password changed successfully",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Password validation failed",
        detail: (err as Error).message,
      });
    }
  }

  return (
    <WorkspaceShell
      title="Buyer Account Workspace"
      subtitle="Download owned asset snapshots, track custom commissions, print invoices, and manage your profile."
      badgeLabel={`${role} Account`}
      allowedRoles={["Buyer", "Artist", "Admin", "SuperAdmin"]}
      recommendedRole="Buyer"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <Link
          href="/assets"
          className="ns-btn-primary inline-flex h-10 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
        >
          Browse More Assets
        </Link>
      }
    >
      {/* TAB 1: OWNED LIBRARY (UC-09) */}
      {activeTab === "library" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Owned Asset Library</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Permanent access to every purchased version snapshot — even if a
                listing is later hidden or discontinued (BR06-2).
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={libraryQuery}
                onChange={(e) => setLibraryQuery(e.target.value)}
                placeholder="Filter owned assets..."
                className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {ownedLibrary.length === 0 ? (
            <div className="ns-card p-10 text-center">
              <p className="text-sm font-semibold">No assets in your library yet</p>
              <Link
                href="/assets"
                className="ns-btn-primary mt-4 inline-flex h-9 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
              >
                Explore Storefront
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {ownedLibrary.map(({ entry, asset, versions }) => {
                const chosenVer =
                  selectedVersions[asset.assetId] ?? asset.latestVersion;
                const verMeta = versions.find(
                  (v) => v.versionNumber === chosenVer,
                );
                return (
                  <div
                    key={entry.libraryId}
                    className="ns-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Link
                        href={`/assets/${asset.slug}`}
                        className="h-16 w-24 shrink-0 overflow-hidden rounded-[var(--radius-xs)] bg-[var(--bg-inset)]"
                      >
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.title}
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/assets/${asset.slug}`}
                            className="truncate text-sm font-bold hover:text-[var(--accent-text)]"
                          >
                            {asset.title}
                          </Link>
                          <StatusBadge status={asset.saleStatus} />
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                          {asset.fileFormat} · Purchased{" "}
                          {formatDate(entry.purchasedAt)}
                        </p>
                        <p className="font-mono-num mt-1 text-[11px] text-[var(--ink-secondary)]">
                          Downloads: {entry.downloadCount}
                          {entry.lastDownloadedVersion
                            ? ` · Last: v${entry.lastDownloadedVersion}`
                            : ""}
                          {verMeta
                            ? ` · ${formatBytes(verMeta.fileSizeBytes)}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        aria-label={`Select snapshot version for ${asset.title}`}
                        value={chosenVer}
                        onChange={(e) =>
                          setSelectedVersions((prev) => ({
                            ...prev,
                            [asset.assetId]: e.target.value,
                          }))
                        }
                        className="font-mono-num h-9 rounded-[var(--radius-xs)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 text-xs"
                      >
                        {versions.map((v) => (
                          <option key={v.versionId} value={v.versionNumber}>
                            v{v.versionNumber}
                            {v.isDefault ? " (Latest)" : ""}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          void handleDownload(asset.assetId, chosenVer, asset.title)
                        }
                        className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-xs)] px-3.5 text-xs font-semibold"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WISHLIST (UC-10) */}
      {activeTab === "wishlist" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold">Saved Wishlist</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Track favorite packs and move them to your cart in one click.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={wishlistQuery}
                onChange={(e) => setWishlistQuery(e.target.value)}
                placeholder="Search wishlist..."
                className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {wishlistRows.length === 0 ? (
            <div className="ns-card p-10 text-center">
              <p className="text-sm font-semibold">No saved assets in your wishlist</p>
            </div>
          ) : (
            <div className="space-y-3">
              {wishlistRows.map(({ item, asset }) => (
                <div
                  key={item.wishlistId}
                  className="ns-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Link
                      href={`/assets/${asset.slug}`}
                      className="h-14 w-22 shrink-0 overflow-hidden rounded-[var(--radius-xs)] bg-[var(--bg-inset)]"
                    >
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.title}
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        href={`/assets/${asset.slug}`}
                        className="truncate text-sm font-bold hover:text-[var(--accent-text)]"
                      >
                        {asset.title}
                      </Link>
                      <p className="font-mono-num mt-0.5 text-xs font-semibold text-[var(--ink-primary)]">
                        {formatUsd(getFinalPrice(asset))}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void addToCart(asset.assetId)}
                      className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-xs font-semibold"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Move to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleWishlist(asset.assetId)}
                      aria-label={`Remove ${asset.title} from wishlist`}
                      className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--ink-muted)] hover:border-[var(--sale)] hover:text-[var(--sale)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MY COMMISSIONS (UC-12 / UC-14) */}
      {activeTab === "commissions" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">My Commission Orders</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Review studio terms, fund 40% escrow deposits, inspect WIP demos,
                and accept final deliverables.
              </p>
            </div>
            <Link
              href="/commissions"
              className="ns-btn-primary inline-flex h-9 items-center rounded-[var(--radius-sm)] px-3.5 text-xs font-semibold"
            >
              + New Commission Brief
            </Link>
          </div>

          {myCommissions.length === 0 ? (
            <div className="ns-card p-10 text-center text-sm text-[var(--ink-secondary)]">
              You have not requested any custom commissions yet.
            </div>
          ) : (
            <div className="space-y-5">
              {myCommissions.map((com) => {
                const studio = snap.artistProfiles.find(
                  (p) => p.artistId === com.artistId,
                );
                const revisionsUsed = com.events.filter(
                  (e) => e.eventType === "RevisionRequested",
                ).length;

                return (
                  <article key={com.commissionId} className="ns-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold">{com.title}</h3>
                          <StatusBadge status={com.progressStatus} />
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          Studio: {studio?.studioName ?? com.artistId} · Deadline:{" "}
                          <span className="font-mono-num">{com.deadline}</span> ·
                          Revisions used:{" "}
                          <span className="font-mono-num">
                            {revisionsUsed}/{com.revisionLimit}
                          </span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono-num text-base font-bold">
                          ${com.budget.toFixed(2)}
                        </p>
                        <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                          40% Deposit: ${com.depositAmount.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                      {com.requirements}
                    </p>
                    {com.agreedTerms && (
                      <p className="mt-2 rounded-[var(--radius-xs)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-primary)]">
                        <strong>Agreed Terms:</strong> {com.agreedTerms}
                      </p>
                    )}

                    {/* Immutable Milestone Log (NFR13-1) */}
                    <div className="mt-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        Escrow &amp; Milestone Timeline
                      </p>
                      <ol className="mt-2 space-y-2 border-l-2 border-[var(--border-strong)] pl-3.5">
                        {com.events.map((ev) => (
                          <li key={ev.eventId} className="text-xs">
                            <span className="font-semibold text-[var(--ink-primary)]">
                              {ev.eventType}
                            </span>{" "}
                            <span className="font-mono-num text-[var(--ink-muted)]">
                              · {formatDate(ev.createdAt)}
                            </span>
                            <p className="text-[var(--ink-secondary)]">{ev.note}</p>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Contextual Buyer Actions */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
                      {com.progressStatus === "AwaitingDeposit" && (
                        <button
                          type="button"
                          onClick={() => void handlePayDeposit(com.commissionId)}
                          className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Pay 40% Escrow Deposit (${com.depositAmount.toFixed(2)})
                        </button>
                      )}

                      {(com.progressStatus === "DemoSubmitted" ||
                        com.progressStatus === "Delivered") && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleApproveFinal(com.commissionId)
                            }
                            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--success)] px-4 text-xs font-semibold text-[#FFFBF2] hover:opacity-95"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accept &amp; Pay Final Balance ($
                            {(com.budget - com.depositAmount).toFixed(2)})
                          </button>

                          <div className="flex flex-1 min-w-[220px] gap-1.5">
                            <input
                              type="text"
                              value={revisionNote[com.commissionId] ?? ""}
                              onChange={(e) =>
                                setRevisionNote((prev) => ({
                                  ...prev,
                                  [com.commissionId]: e.target.value,
                                }))
                              }
                              placeholder="Revision notes for the studio..."
                              className="h-9 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void handleRequestRevision(com.commissionId)
                              }
                              className="h-9 shrink-0 rounded-[var(--radius-xs)] border border-[var(--border-strong)] px-3 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                            >
                              Request Revision
                            </button>
                          </div>
                        </>
                      )}

                      {com.progressStatus !== "Completed" &&
                        com.progressStatus !== "Rejected" &&
                        com.progressStatus !== "Disputed" && (
                          <div className="flex w-full items-center gap-1.5 pt-1">
                            <input
                              type="text"
                              value={disputeNote[com.commissionId] ?? ""}
                              onChange={(e) =>
                                setDisputeNote((prev) => ({
                                  ...prev,
                                  [com.commissionId]: e.target.value,
                                }))
                              }
                              placeholder="Need help? Enter dispute reason (10+ chars) to escalate to Admin..."
                              className="h-8 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenDispute(com.commissionId)
                              }
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--sale)]/40 px-2.5 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Open Dispute
                            </button>
                          </div>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: INVOICES (UC-24 / UC-25) */}
      {activeTab === "invoices" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Invoices &amp; Receipts</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Immutable electronic receipts covering asset orders and
                commission escrow payments.
              </p>
            </div>
            <select
              aria-label="Filter invoices by type"
              value={invoiceFilter}
              onChange={(e) =>
                setInvoiceFilter(e.target.value as "All" | InvoiceType)
              }
              className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium"
            >
              <option value="All">All types</option>
              <option value="AssetOrder">Asset Orders</option>
              <option value="CommissionDeposit">Commission Deposits</option>
              <option value="CommissionFinal">Commission Final Payments</option>
            </select>
          </div>

          <div className="ns-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Invoice #</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Issued</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {myInvoices.map((inv) => (
                  <tr key={inv.invoiceId}>
                    <td className="font-mono-num px-4 py-3 font-bold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3 text-[var(--ink-secondary)]">
                      {inv.invoiceType}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-[var(--ink-muted)]">
                      {formatDate(inv.issuedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-bold">
                      {formatUsd(inv.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewInvoice(inv)}
                        className="font-semibold text-[var(--accent-text)] hover:underline"
                      >
                        View / PDF
                      </button>
                    </td>
                  </tr>
                ))}
                {myInvoices.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[var(--ink-muted)]"
                    >
                      No invoices found for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: APPLY ARTIST (UC-04) */}
      {activeTab === "apply-artist" && (
        <div className="ns-card p-6">
          <h2 className="text-lg font-bold">Apply to Become a Verified Artist</h2>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Sell curated 3D/2D/Audio assets and accept milestone-escrow custom
            commissions (BR04-1).
          </p>

          {myArtistProfile && (
            <div className="mt-4 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold">{myArtistProfile.studioName}</p>
                <StatusBadge status={myArtistProfile.verificationStatus} />
              </div>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                Portfolio: {myArtistProfile.portfolioUrl} · Payout:{" "}
                {myArtistProfile.payoutInfo}
              </p>
              {myArtistProfile.rejectedReason && (
                <p className="mt-2 text-xs text-[var(--sale)]">
                  Rejection feedback: {myArtistProfile.rejectedReason}
                </p>
              )}
              {myArtistProfile.verificationStatus === "Approved" && (
                <Link
                  href="/studio"
                  className="ns-btn-primary mt-3 inline-flex h-9 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                >
                  Open Artist Studio →
                </Link>
              )}
            </div>
          )}

          {(!myArtistProfile ||
            myArtistProfile.verificationStatus === "Rejected") && (
            <form onSubmit={(e) => void handleApplyArtist(e)} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">Studio name</label>
                  <input
                    type="text"
                    required
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="e.g. Sunforge Pixel Works"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Primary specialty</label>
                  <input
                    type="text"
                    required
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="e.g. Stylized Low-Poly 3D & UI Kits"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">
                    Portfolio URL (ArtStation / Itch / Website)
                  </label>
                  <input
                    type="url"
                    required
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://portfolio.example/studio"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Payout destination (Stripe Connect / PayPal)
                  </label>
                  <input
                    type="text"
                    required
                    value={payoutInfo}
                    onChange={(e) => setPayoutInfo(e.target.value)}
                    placeholder="Stripe Connect •••• 1234"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold">
                    Tax ID (optional)
                  </label>
                  <input
                    type="text"
                    value={taxInfo}
                    onChange={(e) => setTaxInfo(e.target.value)}
                    placeholder="W-8BEN / Tax ID"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Commission starting rate ($)
                  </label>
                  <input
                    type="number"
                    min={20}
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Est. turnaround (days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={turnaroundDays}
                    onChange={(e) => setTurnaroundDays(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                <input
                  type="checkbox"
                  checked={acceptCommissions}
                  onChange={(e) => setAcceptCommissions(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                Open for custom commissions once verified
              </label>

              <button
                type="submit"
                className="ns-btn-primary inline-flex h-10 items-center rounded-[var(--radius-sm)] px-5 text-xs font-semibold"
              >
                Submit Artist Application
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 6: MY REPORTS (UC-29) */}
      {activeTab === "reports" && (
        <div className="space-y-5">
          <div className="ns-card p-5">
            <h2 className="text-base font-bold">Submit Support or Violation Ticket</h2>
            <form
              onSubmit={(e) => void handleCreateReport(e)}
              className="mt-4 space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold">Target type</label>
                  <select
                    value={reportTargetType}
                    onChange={(e) =>
                      setReportTargetType(e.target.value as ReportTargetType)
                    }
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                  >
                    <option value="Asset">Asset</option>
                    <option value="Artist">Artist</option>
                    <option value="Transaction">Transaction / Refund</option>
                    <option value="Commission">Commission</option>
                    <option value="Review">Review</option>
                    <option value="System">Platform / System</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Reference ID (Order / Asset / Commission)
                  </label>
                  <input
                    type="text"
                    value={reportTargetId}
                    onChange={(e) => setReportTargetId(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold">Subject</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Details</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Provide details and evidence for our support team..."
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                className="ns-btn-primary inline-flex h-9 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
              >
                Submit Ticket
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {myReports.map((r) => (
              <div key={r.reportId} className="ns-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                      {r.targetType} · {r.targetId}
                    </span>
                    <StatusBadge status={r.priority} />
                    <StatusBadge status={r.status} />
                  </div>
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    {formatDate(r.createdAt)}
                  </span>
                </div>
                <p className="mt-2 text-sm font-bold">{r.title}</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  {r.reason}
                </p>
                {r.resolutionNote && (
                  <p className="mt-2 rounded-[var(--radius-xs)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-primary)]">
                    <strong>Admin Resolution:</strong> {r.resolutionNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: PROFILE & SECURITY (UC-03) */}
      {activeTab === "profile" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={(e) => void handleSaveProfile(e)} className="ns-card space-y-4 p-5">
            <h2 className="text-base font-bold">Public Profile</h2>
            <div>
              <label className="block text-xs font-semibold">Full name</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Username</label>
              <input
                type="text"
                required
                minLength={3}
                value={profileUsername}
                onChange={(e) => setProfileUsername(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">Bio</label>
              <textarea
                rows={3}
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="ns-btn-primary inline-flex h-9 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
            >
              Save Changes
            </button>
          </form>

          <form
            onSubmit={(e) => void handleChangePassword(e)}
            className="ns-card space-y-4 p-5"
          >
            <h2 className="text-base font-bold">Change Password</h2>
            <div>
              <label className="block text-xs font-semibold">Current password</label>
              <input
                type="password"
                required
                value={curPassword}
                onChange={(e) => setCurPassword(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold">New password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
              />
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                BR01-1: At least 8 characters with uppercase, lowercase, and a
                number.
              </p>
            </div>
            <button
              type="submit"
              className="ns-btn-primary inline-flex h-9 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
            >
              Update Password
            </button>
          </form>
        </div>
      )}

      {previewInvoice && (
        <InvoicePreviewModal
          invoice={previewInvoice}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
    </WorkspaceShell>
  );
}
