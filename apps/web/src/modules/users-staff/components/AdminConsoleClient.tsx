"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Landmark,
  LifeBuoy,
  MessageSquareWarning,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldAlert,
  Star,
  Ticket,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import type {
  AccountStatus,
  AssetApprovalStatus,
  Invoice,
  ReportPriority,
  ReportStatus,
  ReviewStatus,
  VoucherDiscountType,
  VoucherScopeType,
} from "@nanasprite/shared";
import { StatusBadge } from "@/components/workspace/StatusBadge";
import {
  WorkspaceShell,
  type WorkspaceTabItem,
} from "@/components/workspace/WorkspaceShell";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import {
  formatBytes,
  formatCurrency,
  formatDate,
  formatUsd,
} from "@/core/utils/format";
import { InvoicePreviewModal } from "@/modules/invoices/components/InvoicePreviewModal";

type AdminTab = "assets" | "users" | "vouchers" | "finance" | "support";

export function AdminConsoleClient() {
  const { currentUser, role, revision, bumpRevision, pushToast } = useAppStore();
  const [activeTab, setActiveTab] = useState<AdminTab>("assets");

  // Asset Queue state (UC-08)
  const [assetFilter, setAssetFilter] = useState<"All" | AssetApprovalStatus>(
    "Pending",
  );
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>(
    {},
  );

  // Artist Apps & User Moderation state (UC-31)
  const [artistRejectMap, setArtistRejectMap] = useState<Record<string, string>>(
    {},
  );
  const [userSearch, setUserSearch] = useState("");

  // Voucher CRUD state (UC-20)
  const [vCode, setVCode] = useState("");
  const [vDesc, setVDesc] = useState("");
  const [vDiscountType, setVDiscountType] =
    useState<VoucherDiscountType>("Percentage");
  const [vDiscountValue, setVDiscountValue] = useState("15");
  const [vMinOrder, setVMinOrder] = useState("10");
  const [vMaxUses, setVMaxUses] = useState("100");
  const [vScopeType, setVScopeType] = useState<VoucherScopeType>("All");
  const [vScopeTargets, setVScopeTargets] = useState<string[]>([]);
  const [vValidTo, setVValidTo] = useState("2027-06-30");

  // Finance & Refunds state (UC-19, UC-23)
  const [withdrawalNoteMap, setWithdrawalNoteMap] = useState<
    Record<string, string>
  >({});
  const [txnFilter, setTxnFilter] = useState<
    "All" | "Suspicious" | "Purchase" | "Refund" | "Withdrawal"
  >("All");
  const [refundReasonMap, setRefundReasonMap] = useState<Record<string, string>>(
    {},
  );
  const [flagReasonMap, setFlagReasonMap] = useState<Record<string, string>>({});
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Support & Review Moderation state (UC-28, UC-30)
  const [priorityFilter, setPriorityFilter] = useState<"All" | ReportPriority>(
    "All",
  );
  const [resolutionMap, setResolutionMap] = useState<Record<string, string>>({});

  void revision;
  const snap = mockRepository.getSnapshot();
  const adminId = currentUser?.userId ?? "";

  const pendingAssetsCount = useMemo(
    () => snap.assets.filter((a) => a.approvalStatus === "Pending").length,
    [snap.assets],
  );

  const filteredAssets = useMemo(() => {
    const base =
      assetFilter === "All"
        ? snap.assets
        : snap.assets.filter((a) => a.approvalStatus === assetFilter);
    return base.slice(0, 40);
  }, [snap.assets, assetFilter]);

  const pendingArtists = useMemo(
    () => snap.artistProfiles.filter((p) => p.verificationStatus === "Pending"),
    [snap.artistProfiles],
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return snap.users;
    return snap.users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [snap.users, userSearch]);

  const pendingWithdrawalsCount = useMemo(
    () => snap.withdrawalRequests.filter((w) => w.status === "Pending").length,
    [snap.withdrawalRequests],
  );

  const suspiciousCount = useMemo(
    () =>
      snap.transactions.filter((t) => t.isSuspicious || t.status === "Frozen")
        .length,
    [snap.transactions],
  );

  const filteredTransactions = useMemo(() => {
    return snap.transactions.filter((t) => {
      if (txnFilter === "All") return true;
      if (txnFilter === "Suspicious") return t.isSuspicious || t.status === "Frozen";
      return t.type === txnFilter;
    });
  }, [snap.transactions, txnFilter]);

  const openReportsCount = useMemo(
    () =>
      snap.reports.filter(
        (r) =>
          r.status === "Open" ||
          r.status === "Investigating" ||
          r.status === "NeedsInfo",
      ).length,
    [snap.reports],
  );

  const filteredReports = useMemo(
    () =>
      priorityFilter === "All"
        ? snap.reports
        : snap.reports.filter((r) => r.priority === priorityFilter),
    [snap.reports, priorityFilter],
  );

  const rootCategories = useMemo(
    () => snap.categories.filter((c) => c.parentId === null),
    [snap.categories],
  );

  const tabs: WorkspaceTabItem<AdminTab>[] = [
    {
      id: "assets",
      label: "Asset Queue",
      count: pendingAssetsCount,
      icon: <PackageCheck className="h-4 w-4" />,
    },
    {
      id: "users",
      label: "Users & Artists",
      count: pendingArtists.length,
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: "vouchers",
      label: "Vouchers",
      count: snap.vouchers.length,
      icon: <Ticket className="h-4 w-4" />,
    },
    {
      id: "finance",
      label: "Finance & Refunds",
      count: pendingWithdrawalsCount + suspiciousCount,
      icon: <Landmark className="h-4 w-4" />,
    },
    {
      id: "support",
      label: "Support & Reviews",
      count: openReportsCount,
      icon: <LifeBuoy className="h-4 w-4" />,
    },
  ];

  // Handlers
  async function handleReviewAsset(
    assetId: string,
    decision: "Approved" | "Rejected",
  ) {
    try {
      await mockRepository.reviewAssetModeration(
        assetId,
        adminId,
        decision,
        decision === "Rejected" ? rejectReasonMap[assetId] ?? "" : undefined,
      );
      setRejectReasonMap((prev) => ({ ...prev, [assetId]: "" }));
      bumpRevision();
      pushToast({
        tone: "success",
        title:
          decision === "Approved"
            ? "Asset approved and published"
            : "Asset rejected",
        detail: "Recorded immutable entry in Admin Audit Log.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Moderation failed",
        detail: err instanceof Error ? err.message : "Could not update asset.",
      });
    }
  }

  async function handleReviewArtist(
    artistId: string,
    decision: "Approved" | "Rejected",
  ) {
    try {
      await mockRepository.reviewArtistApplication(
        artistId,
        adminId,
        decision,
        decision === "Rejected" ? artistRejectMap[artistId] ?? "" : undefined,
      );
      setArtistRejectMap((prev) => ({ ...prev, [artistId]: "" }));
      bumpRevision();
      pushToast({
        tone: "success",
        title:
          decision === "Approved"
            ? "Artist studio verified"
            : "Application rejected",
        detail:
          decision === "Approved"
            ? "Account upgraded to Artist role and Studio unlocked."
            : "Applicant notified with rejection reason.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Review failed",
        detail: err instanceof Error ? err.message : "Could not process application.",
      });
    }
  }

  async function handleChangeUserStatus(
    targetUserId: string,
    nextStatus: AccountStatus,
  ) {
    try {
      await mockRepository.updateUserAccountStatus(
        targetUserId,
        adminId,
        nextStatus,
        `Updated via Admin Console by ${currentUser?.username ?? "admin"}`,
      );
      bumpRevision();
      pushToast({
        tone: "success",
        title: `User status set to ${nextStatus}`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Action blocked",
        detail: err instanceof Error ? err.message : "Could not change status.",
      });
    }
  }

  async function handleCreateVoucher(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await mockRepository.createVoucher(adminId, {
        code: vCode.trim().toUpperCase(),
        description: vDesc.trim() || "Promotional marketplace discount.",
        discountType: vDiscountType,
        discountValue: Number(vDiscountValue) || 10,
        minOrderValue: Number(vMinOrder) || 0,
        maxUses: Math.max(1, Math.floor(Number(vMaxUses) || 50)),
        scopeType: vScopeType,
        scopeTargets: vScopeType === "All" ? [] : vScopeTargets,
        validFrom: new Date().toISOString(),
        validTo: new Date(`${vValidTo}T23:59:59Z`).toISOString(),
      });
      setVCode("");
      setVDesc("");
      setVScopeTargets([]);
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Voucher ${created.code} created`,
        detail: "Immediately usable at checkout.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Voucher creation failed",
        detail: err instanceof Error ? err.message : "Check voucher inputs.",
      });
    }
  }

  async function handleToggleVoucher(voucherId: string, nextActive: boolean) {
    try {
      await mockRepository.toggleVoucherActive(voucherId, adminId, nextActive);
      bumpRevision();
      pushToast({
        tone: "info",
        title: nextActive ? "Voucher enabled" : "Voucher disabled",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Update failed",
        detail: err instanceof Error ? err.message : "Could not toggle voucher.",
      });
    }
  }

  async function handleDeleteVoucher(voucherId: string) {
    try {
      await mockRepository.deleteVoucher(voucherId, adminId);
      bumpRevision();
      pushToast({ tone: "success", title: "Unused voucher deleted" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Cannot delete voucher",
        detail: err instanceof Error ? err.message : "Could not delete voucher.",
      });
    }
  }

  async function handleReviewWithdrawal(
    withdrawalId: string,
    decision: "Disbursed" | "Rejected",
  ) {
    try {
      await mockRepository.reviewWithdrawalRequest(
        withdrawalId,
        adminId,
        decision,
        withdrawalNoteMap[withdrawalId] ?? "",
      );
      setWithdrawalNoteMap((prev) => ({ ...prev, [withdrawalId]: "" }));
      bumpRevision();
      pushToast({
        tone: "success",
        title:
          decision === "Disbursed"
            ? "Payout disbursed"
            : "Withdrawal rejected & balance restored",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Payout action blocked",
        detail: err instanceof Error ? err.message : "Could not review payout.",
      });
    }
  }

  async function handleToggleSuspicious(
    txnId: string,
    nextSuspicious: boolean,
  ) {
    try {
      await mockRepository.toggleTransactionSuspicious(
        txnId,
        adminId,
        nextSuspicious,
        nextSuspicious ? flagReasonMap[txnId] ?? "" : undefined,
      );
      setFlagReasonMap((prev) => ({ ...prev, [txnId]: "" }));
      bumpRevision();
      pushToast({
        tone: nextSuspicious ? "info" : "success",
        title: nextSuspicious
          ? "Transaction flagged & frozen"
          : "Suspicious flag cleared",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Flag update failed",
        detail: err instanceof Error ? err.message : "Could not update flag.",
      });
    }
  }

  async function handleRefundTxn(txnId: string) {
    try {
      const reason = refundReasonMap[txnId] ?? "";
      const { updatedInvoice } = await mockRepository.refundTransaction(
        txnId,
        adminId,
        reason,
      );
      setRefundReasonMap((prev) => ({ ...prev, [txnId]: "" }));
      bumpRevision();
      pushToast({
        tone: "success",
        title: "Refund processed",
        detail: updatedInvoice
          ? `Linked invoice ${updatedInvoice.invoiceNumber} synced to Refunded (line items preserved).`
          : "Refund transaction posted to ledger.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Refund failed",
        detail: err instanceof Error ? err.message : "Provide a refund reason.",
      });
    }
  }

  async function handleResolveReport(
    reportId: string,
    nextStatus: Exclude<ReportStatus, "Open">,
  ) {
    try {
      await mockRepository.resolveReport(
        reportId,
        adminId,
        nextStatus,
        resolutionMap[reportId] ?? "",
      );
      setResolutionMap((prev) => ({ ...prev, [reportId]: "" }));
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Ticket marked ${nextStatus}`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Could not update ticket",
        detail: err instanceof Error ? err.message : "Add a resolution note (5+ chars).",
      });
    }
  }

  async function handleModerateReview(reviewId: string, status: ReviewStatus) {
    try {
      await mockRepository.moderateReviewStatus(
        reviewId,
        adminId,
        status,
        `Moderated via Admin Console -> ${status}`,
      );
      bumpRevision();
      pushToast({ tone: "success", title: `Review status set to ${status}` });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Review moderation failed",
        detail: err instanceof Error ? err.message : "Could not update review.",
      });
    }
  }

  function toggleScopeTarget(val: string) {
    setVScopeTargets((prev) =>
      prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val],
    );
  }

  return (
    <WorkspaceShell
      title="Admin Operations Console"
      subtitle="Moderate incoming assets, verify studios, control vouchers, oversee payouts and refunds, and arbitrate disputes."
      badgeLabel={role === "SuperAdmin" ? "Super Admin" : "Admin"}
      allowedRoles={["Admin", "SuperAdmin"]}
      recommendedRole="Admin"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        role === "SuperAdmin" ? (
          <Link
            href="/admin/system"
            className="ns-btn-primary inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
          >
            Open System Console →
          </Link>
        ) : undefined
      }
    >
      {/* TAB 1: ASSET MODERATION QUEUE (UC-08) */}
      {activeTab === "assets" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(["Pending", "Rejected", "Approved", "All"] as const).map((st) => {
                const count =
                  st === "All"
                    ? snap.assets.length
                    : snap.assets.filter((a) => a.approvalStatus === st).length;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAssetFilter(st)}
                    className={`h-8 rounded-[var(--radius-sm)] border px-3 text-xs font-semibold transition-colors ${
                      assetFilter === st
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              Showing up to 40 items · A clear reason is required when rejecting
              an asset
            </p>
          </div>

          {filteredAssets.length === 0 ? (
            <div className="ns-card p-8 text-center">
              <p className="text-sm font-semibold">Queue is clear</p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                No assets match the selected moderation status.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAssets.map((asset) => {
                const studio = snap.artistProfiles.find(
                  (p) => p.artistId === asset.artistId,
                );
                const cat = snap.categories.find(
                  (c) => c.categoryId === asset.categoryId,
                );
                return (
                  <article key={asset.assetId} className="ns-card p-4">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.title}
                        decoding="async"
                        className="h-24 w-40 shrink-0 rounded-[var(--radius-xs)] bg-[var(--bg-inset)] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/assets/${asset.slug}`}
                            className="text-sm font-bold text-[var(--ink-primary)] hover:underline"
                          >
                            {asset.title}
                          </Link>
                          <StatusBadge status={asset.approvalStatus} />
                          <StatusBadge status={asset.saleStatus} />
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                          {asset.shortSummary}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ink-muted)]">
                          <span>Studio: {studio?.studioName ?? asset.artistId}</span>
                          <span>Category: {cat?.name ?? asset.categoryId}</span>
                          <span className="font-mono-num">
                            {formatUsd(asset.price)} · {asset.fileFormat} ·{" "}
                            {formatBytes(asset.fileSizeBytes)}
                          </span>
                          <span>v{asset.latestVersion}</span>
                        </div>
                        {asset.rejectionReason && (
                          <p className="mt-2 rounded-[var(--radius-xs)] bg-[var(--sale-tint)] px-2.5 py-1.5 text-xs text-[var(--sale)]">
                            Previous rejection: {asset.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          void handleReviewAsset(asset.assetId, "Approved")
                        }
                        disabled={asset.approvalStatus === "Approved"}
                        className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-xs)] px-3.5 text-xs font-semibold disabled:opacity-45"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve &amp; Publish
                      </button>

                      <input
                        type="text"
                        value={rejectReasonMap[asset.assetId] ?? ""}
                        onChange={(e) =>
                          setRejectReasonMap((prev) => ({
                            ...prev,
                            [asset.assetId]: e.target.value,
                          }))
                        }
                        placeholder="Rejection reason (required, e.g. missing UV map or license conflict)..."
                        className="h-9 min-w-[220px] flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleReviewAsset(asset.assetId, "Rejected")
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--sale)]/40 px-3 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: USERS & ARTIST APPLICATIONS (UC-31) */}
      {activeTab === "users" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                Pending Artist Verification Queue ({pendingArtists.length})
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Approving upgrades user role to Artist
              </span>
            </div>

            {pendingArtists.length === 0 ? (
              <div className="ns-card p-5 text-sm text-[var(--ink-secondary)]">
                No pending studio verification applications.
              </div>
            ) : (
              pendingArtists.map((app) => {
                const applicant = snap.users.find(
                  (u) => u.userId === app.artistId,
                );
                return (
                  <article key={app.artistId} className="ns-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold">{app.studioName}</h3>
                          <StatusBadge status={app.verificationStatus} />
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                          Applicant: <strong>{applicant?.fullName}</strong> (
                          {applicant?.email}) · Specialty: {app.specialty}
                        </p>
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          Portfolio:{" "}
                          <span className="font-mono-num text-[var(--accent-text)]">
                            {app.portfolioUrl}
                          </span>{" "}
                          · Payout: {app.payoutInfo}
                        </p>
                      </div>
                      {app.isAcceptingCommissions && (
                        <span className="font-mono-num rounded-[4px] bg-[var(--accent-tint)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-text)]">
                          Commissions from ${app.commissionBasePrice ?? 80} ·{" "}
                          {app.turnaroundDays ?? 7}d
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          void handleReviewArtist(app.artistId, "Approved")
                        }
                        className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-xs)] px-4 text-xs font-semibold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve Studio
                      </button>
                      <input
                        type="text"
                        value={artistRejectMap[app.artistId] ?? ""}
                        onChange={(e) =>
                          setArtistRejectMap((prev) => ({
                            ...prev,
                            [app.artistId]: e.target.value,
                          }))
                        }
                        placeholder="Rejection reason if portfolio fails quality bar..."
                        className="h-9 min-w-[220px] flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleReviewArtist(app.artistId, "Rejected")
                        }
                        className="h-9 rounded-[var(--radius-xs)] border border-[var(--sale)]/40 px-3 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          <div className="ns-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold">
                  User Directory &amp; Status Control ({filteredUsers.length})
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Standard Admins cannot suspend or ban Admin or Super Admin
                  accounts.
                </p>
              </div>
              <input
                type="search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Filter by name, email, role..."
                className="h-9 w-60 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">User</th>
                    <th className="px-4 py-2.5 font-semibold">Role</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Joined</th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Account Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredUsers.map((u) => (
                    <tr key={u.userId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          {u.fullName}
                        </p>
                        <p className="text-[var(--ink-muted)]">
                          @{u.username} · {u.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {u.role === "SuperAdmin" ? "Super Admin" : u.role}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.accountStatus} />
                      </td>
                      <td className="font-mono-num px-4 py-3 text-[var(--ink-muted)]">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          {(["Active", "Suspended", "Banned"] as const).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                disabled={u.accountStatus === st}
                                onClick={() =>
                                  void handleChangeUserStatus(u.userId, st)
                                }
                                className={`h-7 rounded border px-2 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
                                  st === "Banned"
                                    ? "border-[var(--sale)]/35 text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                                    : "border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                                }`}
                              >
                                {st}
                              </button>
                            ),
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VOUCHER MANAGEMENT (UC-20) */}
      {activeTab === "vouchers" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateVoucher} className="ns-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Create Promotional Voucher</h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Unique code · Live immediately at Checkout
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Code</label>
                <input
                  type="text"
                  required
                  value={vCode}
                  onChange={(e) => setVCode(e.target.value.toUpperCase())}
                  placeholder="SPRING25"
                  className="font-mono-num h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs uppercase"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Type</label>
                <select
                  value={vDiscountType}
                  onChange={(e) =>
                    setVDiscountType(e.target.value as VoucherDiscountType)
                  }
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                >
                  <option value="Percentage">Percentage (%)</option>
                  <option value="FixedAmount">Fixed Amount ($)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Discount Value
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={vDiscountValue}
                  onChange={(e) => setVDiscountValue(e.target.value)}
                  className="font-mono-num h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Min Order ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={vMinOrder}
                  onChange={(e) => setVMinOrder(e.target.value)}
                  className="font-mono-num h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Max Redemptions
                </label>
                <input
                  type="number"
                  min={1}
                  value={vMaxUses}
                  onChange={(e) => setVMaxUses(e.target.value)}
                  className="font-mono-num h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Scope</label>
                <select
                  value={vScopeType}
                  onChange={(e) => {
                    setVScopeType(e.target.value as VoucherScopeType);
                    setVScopeTargets([]);
                  }}
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                >
                  <option value="All">All Assets</option>
                  <option value="Category">Specific Categories</option>
                  <option value="PaymentMethod">Payment Gateway</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Expires On
                </label>
                <input
                  type="date"
                  value={vValidTo}
                  onChange={(e) => setVValidTo(e.target.value)}
                  className="font-mono-num h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Description
                </label>
                <input
                  type="text"
                  value={vDesc}
                  onChange={(e) => setVDesc(e.target.value)}
                  placeholder="Indie festival promo..."
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
            </div>

            {vScopeType === "Category" && (
              <div className="mt-3 flex flex-wrap gap-2">
                {rootCategories.map((c) => {
                  const checked = vScopeTargets.includes(c.categoryId);
                  return (
                    <button
                      key={c.categoryId}
                      type="button"
                      onClick={() => toggleScopeTarget(c.categoryId)}
                      className={`h-8 rounded border px-2.5 text-xs font-medium ${
                        checked
                          ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-text)]"
                          : "border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            )}

            {vScopeType === "PaymentMethod" && (
              <div className="mt-3 flex gap-2">
                {(["Stripe", "PayPal"] as const).map((gw) => {
                  const checked = vScopeTargets.includes(gw);
                  return (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => toggleScopeTarget(gw)}
                      className={`h-8 rounded border px-3 text-xs font-medium ${
                        checked
                          ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-text)]"
                          : "border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {gw}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Voucher
              </button>
            </div>
          </form>

          <div className="ns-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Benefit</th>
                  <th className="px-4 py-3 font-semibold">Scope</th>
                  <th className="px-4 py-3 font-semibold">Redemptions</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {snap.vouchers.map((v) => {
                  const expired = Date.now() > Date.parse(v.validTo);
                  return (
                    <tr key={v.voucherId}>
                      <td className="px-4 py-3">
                        <p className="font-mono-num font-bold text-[var(--ink-primary)]">
                          {v.code}
                        </p>
                        <p className="text-[var(--ink-muted)]">{v.description}</p>
                      </td>
                      <td className="font-mono-num px-4 py-3 font-semibold">
                        {v.discountType === "Percentage"
                          ? `${v.discountValue}% off`
                          : `$${v.discountValue.toFixed(2)} off`}
                        <span className="block text-[11px] font-normal text-[var(--ink-muted)]">
                          Min ${v.minOrderValue.toFixed(0)} · Ends{" "}
                          {formatDate(v.validTo)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--ink-secondary)]">
                        {v.scopeType}
                        {v.scopeTargets.length > 0
                          ? ` (${v.scopeTargets.join(", ")})`
                          : ""}
                      </td>
                      <td className="font-mono-num px-4 py-3">
                        {v.usedCount} / {v.maxUses}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={
                            expired
                              ? "Cancelled"
                              : v.isActive
                                ? "Active"
                                : "Suspended"
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleVoucher(v.voucherId, !v.isActive)
                            }
                            className="h-7 rounded border border-[var(--border-strong)] px-2.5 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                          >
                            {v.isActive ? "Disable" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteVoucher(v.voucherId)}
                            title={
                              v.usedCount > 0
                                ? "Redeemed vouchers cannot be deleted — disable instead"
                                : "Delete unused voucher"
                            }
                            className="inline-flex h-7 items-center gap-1 rounded border border-[var(--sale)]/35 px-2 text-[11px] font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                          >
                            <Trash2 className="h-3 w-3" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FINANCE, WITHDRAWALS & REFUNDS (UC-19, UC-23) */}
      {activeTab === "finance" && (
        <div className="space-y-6">
          {/* Withdrawal Requests Queue */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                Artist Payout Requests ({snap.withdrawalRequests.length})
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Disbursement is paused while an artist has flagged or frozen
                transactions
              </span>
            </div>

            {snap.withdrawalRequests.map((wd) => {
              const studio = snap.artistProfiles.find(
                (p) => p.artistId === wd.artistId,
              );
              const artistHasFlag = snap.transactions.some(
                (t) =>
                  t.userId === wd.artistId &&
                  (t.isSuspicious || t.status === "Frozen"),
              );
              return (
                <article key={wd.withdrawalId} className="ns-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold">
                          {studio?.studioName ?? wd.artistId}
                        </p>
                        <StatusBadge status={wd.status} />
                        {artistHasFlag && (
                          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--sale-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sale)]">
                            <ShieldAlert className="h-3 w-3" />
                            Risk Flagged
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                        Destination: {wd.payoutDestination} · Requested{" "}
                        {formatDate(wd.createdAt)}
                      </p>
                      {wd.reviewNote && (
                        <p className="mt-1 text-xs text-[var(--ink-muted)]">
                          Note: {wd.reviewNote}
                        </p>
                      )}
                    </div>
                    <p className="font-mono-num text-lg font-bold text-[var(--ink-primary)]">
                      {formatUsd(wd.amount)}
                    </p>
                  </div>

                  {wd.status === "Pending" && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <input
                        type="text"
                        value={withdrawalNoteMap[wd.withdrawalId] ?? ""}
                        onChange={(e) =>
                          setWithdrawalNoteMap((prev) => ({
                            ...prev,
                            [wd.withdrawalId]: e.target.value,
                          }))
                        }
                        placeholder="Payout transfer note or rejection reason..."
                        className="h-9 min-w-[200px] flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          void handleReviewWithdrawal(
                            wd.withdrawalId,
                            "Disbursed",
                          )
                        }
                        className="ns-btn-primary h-9 rounded-[var(--radius-xs)] px-3.5 text-xs font-semibold"
                      >
                        Approve &amp; Disburse
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleReviewWithdrawal(
                            wd.withdrawalId,
                            "Rejected",
                          )
                        }
                        className="h-9 rounded-[var(--radius-xs)] border border-[var(--sale)]/40 px-3 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Transactions & Refund Sync Table */}
          <div className="ns-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold">
                  Transaction Ledger &amp; Refund Controls
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Refunding automatically syncs the linked Electronic Tax Invoice
                  to Refunded while preserving original line items.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    "All",
                    "Suspicious",
                    "Purchase",
                    "Refund",
                    "Withdrawal",
                  ] as const
                ).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTxnFilter(f)}
                    className={`h-8 rounded border px-2.5 text-xs font-semibold ${
                      txnFilter === f
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredTransactions.map((txn) => {
                const actor = snap.users.find((u) => u.userId === txn.userId);
                const linkedInvoice = snap.invoices.find(
                  (i) =>
                    i.transactionId === txn.transactionId ||
                    (txn.orderId && i.orderId === txn.orderId),
                );
                const canRefund =
                  txn.type !== "Refund" &&
                  txn.type !== "Withdrawal" &&
                  linkedInvoice?.status !== "Refunded";

                return (
                  <div key={txn.transactionId} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num text-xs font-bold">
                            {txn.transactionId}
                          </span>
                          <StatusBadge status={txn.status} />
                          <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                            {txn.type}
                          </span>
                          {txn.isSuspicious && (
                            <span className="inline-flex items-center gap-1 rounded bg-[var(--sale-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--sale)]">
                              <AlertTriangle className="h-3 w-3" />
                              Suspicious
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                          {actor?.fullName ?? txn.userId} · Gateway:{" "}
                          {txn.paymentGateway} ({txn.gatewayRef}) ·{" "}
                          {formatDate(txn.createdAt)}
                        </p>
                        {txn.flagReason && (
                          <p className="mt-1 text-xs text-[var(--sale)]">
                            Risk note: {txn.flagReason}
                          </p>
                        )}
                      </div>

                      <div className="text-right">
                        <p className="font-mono-num text-base font-bold">
                          {formatCurrency(txn.amount)}
                        </p>
                        <p className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                          Fee: {formatCurrency(txn.platformFee)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {linkedInvoice && (
                        <button
                          type="button"
                          onClick={() => setPreviewInvoice(linkedInvoice)}
                          className="inline-flex h-8 items-center gap-1.5 rounded border border-[var(--border-strong)] px-2.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {linkedInvoice.invoiceNumber} ({linkedInvoice.status})
                        </button>
                      )}

                      {txn.isSuspicious ? (
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleSuspicious(txn.transactionId, false)
                          }
                          className="h-8 rounded border border-[var(--success)]/40 px-2.5 text-xs font-semibold text-[var(--success)] hover:bg-[var(--success-tint)]"
                        >
                          Clear Risk Flag
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={flagReasonMap[txn.transactionId] ?? ""}
                            onChange={(e) =>
                              setFlagReasonMap((prev) => ({
                                ...prev,
                                [txn.transactionId]: e.target.value,
                              }))
                            }
                            placeholder="Risk note..."
                            className="h-8 w-36 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleSuspicious(
                                txn.transactionId,
                                true,
                              )
                            }
                            className="h-8 rounded border border-[var(--border-strong)] px-2.5 text-xs font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                          >
                            Flag &amp; Freeze
                          </button>
                        </div>
                      )}

                      {canRefund && (
                        <div className="flex flex-1 items-center gap-1.5">
                          <input
                            type="text"
                            value={refundReasonMap[txn.transactionId] ?? ""}
                            onChange={(e) =>
                              setRefundReasonMap((prev) => ({
                                ...prev,
                                [txn.transactionId]: e.target.value,
                              }))
                            }
                            placeholder="Refund reason (required)..."
                            className="h-8 min-w-[160px] flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void handleRefundTxn(txn.transactionId)
                            }
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded border border-[var(--sale)]/45 px-2.5 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Issue Refund
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SUPPORT DISPUTES & REVIEW MODERATION (UC-28, UC-30) */}
      {activeTab === "support" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold">
                Support &amp; Dispute Tickets ({filteredReports.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["All", "Critical", "High", "Medium", "Low"] as const).map(
                  (p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriorityFilter(p)}
                      className={`h-8 rounded border px-2.5 text-xs font-semibold ${
                        priorityFilter === p
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
              </div>
            </div>

            {filteredReports.map((rpt) => {
              const reporter = snap.users.find(
                (u) => u.userId === rpt.reporterId,
              );
              return (
                <article key={rpt.reportId} className="ns-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold">{rpt.title}</h3>
                        <StatusBadge status={rpt.priority} />
                        <StatusBadge status={rpt.status} />
                      </div>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        Reporter: {reporter?.fullName ?? rpt.reporterId} ·
                        Target: {rpt.targetType} ({rpt.targetId}) ·{" "}
                        {formatDate(rpt.createdAt)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm text-[var(--ink-secondary)]">
                    {rpt.reason}
                  </p>

                  {rpt.resolutionNote && (
                    <div className="mt-3 rounded-[var(--radius-xs)] border-l-2 border-[var(--success)] bg-[var(--bg-subtle)] p-2.5 text-xs text-[var(--ink-secondary)]">
                      <strong>Resolution note:</strong> {rpt.resolutionNote}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                    <input
                      type="text"
                      value={resolutionMap[rpt.reportId] ?? ""}
                      onChange={(e) =>
                        setResolutionMap((prev) => ({
                          ...prev,
                          [rpt.reportId]: e.target.value,
                        }))
                      }
                      placeholder="Write verdict or follow-up note (5+ characters)..."
                      className="h-9 min-w-[220px] flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                    />
                    {(
                      [
                        "Investigating",
                        "NeedsInfo",
                        "Resolved",
                        "Dismissed",
                      ] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          void handleResolveReport(rpt.reportId, st)
                        }
                        className={`h-9 rounded-[var(--radius-xs)] px-3 text-xs font-semibold ${
                          st === "Resolved"
                            ? "ns-btn-primary"
                            : "border border-[var(--border-strong)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Review Moderation Table (UC-28) */}
          <div className="ns-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div className="flex items-center gap-2">
                <MessageSquareWarning className="h-4 w-4 text-[var(--accent-text)]" />
                <h2 className="text-base font-bold">
                  Review Moderation ({snap.reviews.length})
                </h2>
              </div>
              <span className="text-xs text-[var(--ink-muted)]">
                Hide or remove policy-violating reviews
              </span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {snap.reviews.slice(0, 20).map((rev) => {
                const asset = snap.assets.find((a) => a.assetId === rev.assetId);
                const buyer = snap.users.find((u) => u.userId === rev.buyerId);
                return (
                  <div
                    key={rev.reviewId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[var(--ink-primary)]">
                          {asset?.title ?? rev.assetId}
                        </span>
                        <span className="text-[var(--ink-muted)]">
                          by {buyer?.fullName ?? rev.buyerId}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-mono-num">
                          <Star className="h-3 w-3 fill-[var(--star)] text-[var(--star)]" />
                          {rev.rating}/5
                        </span>
                        <StatusBadge status={rev.status} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-secondary)]">
                        {rev.comment}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      {(["Visible", "Hidden", "Deleted"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={rev.status === st}
                          onClick={() =>
                            void handleModerateReview(rev.reviewId, st)
                          }
                          className={`h-7 rounded border px-2.5 text-[11px] font-semibold disabled:opacity-40 ${
                            st === "Deleted"
                              ? "border-[var(--sale)]/35 text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                              : "border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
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
