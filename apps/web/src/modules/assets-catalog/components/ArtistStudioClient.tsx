"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Box,
  Download,
  Edit3,
  Flag,
  GitBranch,
  MessageSquare,
  Palette,
  Pin,
  Plus,
  Star,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import type {
  Asset,
  AssetApprovalStatus,
  AssetSaleStatus,
  EngineCompatibility,
} from "@nanasprite/shared";
import { StatusBadge } from "@/components/workspace/StatusBadge";
import {
  WorkspaceShell,
  type WorkspaceTabItem,
} from "@/components/workspace/WorkspaceShell";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { downloadCsv } from "@/core/utils/csv";
import {
  formatBytes,
  formatCurrency,
  formatDate,
  formatUsd,
  getFinalPrice,
} from "@/core/utils/format";

type StudioTab = "assets" | "snapshots" | "commissions" | "reviews" | "revenue";

export function ArtistStudioClient() {
  const { currentUser, revision, bumpRevision, pushToast } = useAppStore();
  const [activeTab, setActiveTab] = useState<StudioTab>("assets");
  const [statusFilter, setStatusFilter] = useState<"All" | AssetApprovalStatus>(
    "All",
  );

  // Upload Asset Modal (UC-05)
  const [uploadOpen, setUploadOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("cat_3d");
  const [newPrice, setNewPrice] = useState("19.99");
  const [newFormat, setNewFormat] = useState("GLB / FBX / PNG");
  const [newEngine, setNewEngine] = useState<EngineCompatibility>("Unity URP");
  const [newSummary, setNewSummary] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newUsageGuide, setNewUsageGuide] = useState("");

  // Edit Asset Modal (UC-06)
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("0");
  const [editDiscount, setEditDiscount] = useState("0");
  const [editSaleStatus, setEditSaleStatus] =
    useState<AssetSaleStatus>("OnSale");

  // Snapshot Manager state (UC-07)
  const [selectedAssetId, setSelectedAssetId] = useState<string>("");
  const [snapVersion, setSnapVersion] = useState("2.0.0");
  const [snapChangelog, setSnapChangelog] = useState("");
  const [snapSizeMb, setSnapSizeMb] = useState("24");

  // Commission Desk state (UC-13)
  const [termsDraft, setTermsDraft] = useState<Record<string, string>>({});
  const [rejectDraft, setRejectDraft] = useState<Record<string, string>>({});
  const [demoNoteDraft, setDemoNoteDraft] = useState<Record<string, string>>({});

  // Review Reply state (UC-27)
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  // Withdrawal form state (UC-18)
  const [withdrawAmount, setWithdrawAmount] = useState("100");
  const [withdrawDest, setWithdrawDest] = useState("");

  void revision;
  const snap = mockRepository.getSnapshot();
  const artistId = currentUser?.userId ?? "";

  const myProfile = useMemo(
    () => snap.artistProfiles.find((p) => p.artistId === artistId) ?? null,
    [snap.artistProfiles, artistId],
  );

  const myAssets = useMemo(
    () => snap.assets.filter((a) => a.artistId === artistId),
    [snap.assets, artistId],
  );

  const filteredAssets = useMemo(
    () =>
      statusFilter === "All"
        ? myAssets
        : myAssets.filter((a) => a.approvalStatus === statusFilter),
    [myAssets, statusFilter],
  );

  const activeSnapshotAsset = useMemo(
    () =>
      myAssets.find((a) => a.assetId === selectedAssetId) ?? myAssets[0] ?? null,
    [myAssets, selectedAssetId],
  );

  const assetVersions = useMemo(
    () =>
      activeSnapshotAsset
        ? snap.assetVersions
            .filter((v) => v.assetId === activeSnapshotAsset.assetId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [snap.assetVersions, activeSnapshotAsset],
  );

  const studioCommissions = useMemo(
    () => snap.commissions.filter((c) => c.artistId === artistId),
    [snap.commissions, artistId],
  );

  const myAssetIds = useMemo(
    () => new Set(myAssets.map((a) => a.assetId)),
    [myAssets],
  );

  const studioReviews = useMemo(
    () => snap.reviews.filter((r) => myAssetIds.has(r.assetId)),
    [snap.reviews, myAssetIds],
  );

  const ratingChartData = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => ({
        label: `${stars}★`,
        count: studioReviews.filter((r) => r.rating === stars).length,
      })),
    [studioReviews],
  );

  const myWithdrawals = useMemo(
    () => snap.withdrawalRequests.filter((w) => w.artistId === artistId),
    [snap.withdrawalRequests, artistId],
  );

  const feePct = Number(
    snap.systemConfigs.find((c) => c.configKey === "platform_fee_percent")
      ?.configValue ?? "12",
  );
  const minWithdrawal = Number(
    snap.systemConfigs.find((c) => c.configKey === "min_withdrawal_usd")
      ?.configValue ?? "50",
  );

  const revenueChartData = useMemo(() => {
    const grossByCat = new Map<string, number>();
    for (const a of myAssets) {
      const catName =
        snap.categories.find((c) => c.categoryId === a.categoryId)?.name ??
        "Other";
      const gross = getFinalPrice(a) * Math.max(1, Math.min(a.salesCount, 25));
      grossByCat.set(catName, (grossByCat.get(catName) ?? 0) + gross);
    }
    return [...grossByCat.entries()].map(([name, gross]) => {
      const fee = Number(((gross * feePct) / 100).toFixed(2));
      const net = Number((gross - fee).toFixed(2));
      return { name, Gross: Number(gross.toFixed(2)), Net: net };
    });
  }, [myAssets, snap.categories, feePct]);

  const tabs: WorkspaceTabItem<StudioTab>[] = [
    {
      id: "assets",
      label: "My Assets",
      count: myAssets.length,
      icon: <Box className="h-4 w-4" />,
    },
    {
      id: "snapshots",
      label: "Snapshots",
      icon: <GitBranch className="h-4 w-4" />,
    },
    {
      id: "commissions",
      label: "Commission Desk",
      count: studioCommissions.length,
      icon: <Palette className="h-4 w-4" />,
    },
    {
      id: "reviews",
      label: "Reviews & Ratings",
      count: studioReviews.length,
      icon: <MessageSquare className="h-4 w-4" />,
    },
    {
      id: "revenue",
      label: "Revenue & Payouts",
      icon: <Wallet className="h-4 w-4" />,
    },
  ];

  async function handleCreateAsset(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await mockRepository.createAsset(artistId, {
        title: newTitle,
        categoryId: newCategoryId,
        shortSummary:
          newSummary.trim() ||
          "Production-ready game asset pack with organized prefabs and clean topology.",
        description:
          newDescription.trim() ||
          "Curated pack built for indie and AA production pipelines with consistent scale and clear material setup.",
        usageGuide:
          newUsageGuide.trim() ||
          "1. Import the archive into your project.\n2. Assign included PBR textures.\n3. Drop prefabs directly into your scene.",
        price: Math.max(0, Number(newPrice) || 0),
        discountPercent: 0,
        thumbnailUrl: "/seed/thumbs/ast_001.webp",
        previewUrl: null,
        fileFormat: newFormat.trim() || "GLB / FBX",
        engineCompatibility: [newEngine],
        tagIds: ["tag_game_ready"],
        submitForReview: true,
      });
      setUploadOpen(false);
      setNewTitle("");
      setNewSummary("");
      setNewDescription("");
      setNewUsageGuide("");
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Submitted "${created.title}" for review`,
        detail: "Status set to Pending moderation (BR05-2).",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Upload failed",
        detail: (err as Error).message,
      });
    }
  }

  function openEditModal(asset: Asset) {
    setEditingAsset(asset);
    setEditTitle(asset.title);
    setEditPrice(String(asset.price));
    setEditDiscount(String(asset.discountPercent));
    setEditSaleStatus(asset.saleStatus);
  }

  async function handleSaveAssetEdit(
    e: React.FormEvent,
    resubmitForReview = false,
  ) {
    e.preventDefault();
    if (!editingAsset) return;
    try {
      await mockRepository.updateAsset(editingAsset.assetId, artistId, {
        title: editTitle,
        price: Number(editPrice) || 0,
        discountPercent: Number(editDiscount) || 0,
        saleStatus:
          editingAsset.approvalStatus === "Approved"
            ? editSaleStatus
            : undefined,
        resubmitForReview,
      });
      setEditingAsset(null);
      bumpRevision();
      pushToast({
        tone: "success",
        title: resubmitForReview
          ? "Asset resubmitted for moderation"
          : "Asset listing updated",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Update failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handlePublishSnapshot(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSnapshotAsset) return;
    try {
      const ver = await mockRepository.publishAssetVersion(
        activeSnapshotAsset.assetId,
        artistId,
        {
          versionNumber: snapVersion,
          changelog: snapChangelog,
          fileSizeBytes: Math.round((Number(snapSizeMb) || 15) * 1024 * 1024),
        },
      );
      setSnapChangelog("");
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Published snapshot v${ver.versionNumber}`,
        detail: `Set as default release for ${activeSnapshotAsset.title}.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Snapshot rejected",
        detail: (err as Error).message,
      });
    }
  }

  async function handleDeleteSnapshot(versionId: string) {
    if (!activeSnapshotAsset) return;
    try {
      await mockRepository.deleteAssetVersion(
        activeSnapshotAsset.assetId,
        versionId,
        artistId,
      );
      bumpRevision();
      pushToast({ tone: "success", title: "Snapshot deleted" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Deletion blocked",
        detail: (err as Error).message,
      });
    }
  }

  async function handleCommissionRespond(
    commissionId: string,
    decision: "Accept" | "Reject",
  ) {
    try {
      await mockRepository.artistRespondCommission(
        commissionId,
        artistId,
        decision,
        {
          agreedTerms: termsDraft[commissionId],
          rejectReason: rejectDraft[commissionId],
        },
      );
      bumpRevision();
      pushToast({
        tone: "success",
        title:
          decision === "Accept"
            ? "Brief accepted — awaiting buyer 40% deposit"
            : "Commission brief declined",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Action failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleUploadDemo(commissionId: string) {
    try {
      await mockRepository.artistUploadCommissionDemo(commissionId, artistId, {
        demoUrl: "/seed/thumbs/ast_003.webp",
        note:
          demoNoteDraft[commissionId] ||
          "Uploaded latest milestone WIP demo preview for buyer feedback.",
      });
      setDemoNoteDraft((prev) => ({ ...prev, [commissionId]: "" }));
      bumpRevision();
      pushToast({ tone: "success", title: "WIP demo uploaded to timeline" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Upload blocked",
        detail: (err as Error).message,
      });
    }
  }

  async function handleDeliverCommission(commissionId: string) {
    try {
      await mockRepository.artistDeliverCommission(commissionId, artistId, {
        deliverableUrl: `/api/v1/commissions/${commissionId}/final-source.zip`,
        note:
          demoNoteDraft[commissionId] ||
          "Final source files packaged with engine-ready prefabs.",
      });
      bumpRevision();
      pushToast({
        tone: "success",
        title: "Final deliverable submitted",
        detail: "Buyer can now review and complete final balance payment.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Delivery failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleReplyReview(reviewId: string) {
    const text = replyDraft[reviewId] ?? "";
    try {
      await mockRepository.replyToReview(reviewId, artistId, text);
      setReplyDraft((prev) => ({ ...prev, [reviewId]: "" }));
      bumpRevision();
      pushToast({ tone: "success", title: "Reply published" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Reply failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleTogglePin(reviewId: string) {
    try {
      await mockRepository.togglePinReviewReply(reviewId, artistId);
      bumpRevision();
      pushToast({ tone: "info", title: "Updated reply pin status" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Unable to pin reply",
        detail: (err as Error).message,
      });
    }
  }

  async function handleReportReview(reviewId: string) {
    try {
      await mockRepository.createReport(artistId, {
        targetType: "Review",
        targetId: reviewId,
        title: "Abusive or off-topic buyer review",
        reason:
          "Studio flagged this review for moderation under community guidelines (UC-28).",
        evidenceUrl: null,
        priority: "Medium",
      });
      bumpRevision();
      pushToast({
        tone: "info",
        title: "Review reported to Admin moderation",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Report failed",
        detail: (err as Error).message,
      });
    }
  }

  async function handleRequestWithdrawal(e: React.FormEvent) {
    e.preventDefault();
    try {
      const req = await mockRepository.createWithdrawalRequest(artistId, {
        amount: Number(withdrawAmount) || 0,
        payoutDestination: withdrawDest || myProfile?.payoutInfo || "Stripe Express",
      });
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Withdrawal request ($${req.amount.toFixed(2)}) created`,
        detail: "Pending Admin finance verification (UC-18 / UC-19).",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Withdrawal blocked",
        detail: (err as Error).message,
      });
    }
  }

  function handleExportRevenueCsv() {
    downloadCsv(
      `nanasprite-studio-revenue-${artistId}.csv`,
      ["Asset ID", "Title", "Price", "Discount %", "Sales", "Status"],
      myAssets.map((a) => [
        a.assetId,
        a.title,
        a.price,
        a.discountPercent,
        a.salesCount,
        a.saleStatus,
      ]),
    );
    pushToast({ tone: "success", title: "Exported studio revenue CSV" });
  }

  return (
    <WorkspaceShell
      title={myProfile?.studioName ?? "Artist Studio"}
      subtitle="Publish game assets, manage immutable version snapshots, fulfill commissions, and withdraw earnings."
      badgeLabel="Artist Studio"
      allowedRoles={["Artist"]}
      recommendedRole="Artist"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="ns-btn-primary inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          Upload New Asset
        </button>
      }
    >
      {/* TAB 1: MY ASSETS (UC-05 / UC-06) */}
      {activeTab === "assets" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(["All", "Approved", "Pending", "Rejected", "Draft"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-[var(--radius-xs)] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      statusFilter === st
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    {st}
                  </button>
                ),
              )}
            </div>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              {filteredAssets.length} listing(s)
            </span>
          </div>

          <div className="ns-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Asset</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Approval</th>
                  <th className="px-4 py-3 font-semibold">Sale Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Sales</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredAssets.map((a) => (
                  <tr key={a.assetId}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={a.thumbnailUrl}
                          alt={a.title}
                          decoding="async"
                          className="h-10 w-16 shrink-0 rounded bg-[var(--bg-inset)] object-cover"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/assets/${a.slug}`}
                            className="font-bold text-[var(--ink-primary)] hover:text-[var(--accent-text)]"
                          >
                            {a.title}
                          </Link>
                          <p className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                            v{a.latestVersion} · {a.fileFormat}
                          </p>
                          {a.rejectionReason && (
                            <p className="mt-0.5 text-[11px] text-[var(--sale)]">
                              Reason: {a.rejectionReason}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-3 font-semibold">
                      {formatUsd(getFinalPrice(a))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.approvalStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.saleStatus} />
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right">
                      {a.salesCount}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(a)}
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)] hover:underline"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SNAPSHOT VERSION MANAGER (UC-07) */}
      {activeTab === "snapshots" && (
        <div className="space-y-5">
          <div className="ns-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">Publish New Snapshot</h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Version numbers must be strictly ascending; downloaded snapshots
                  remain immutable for buyers (BR07-1 / BR07-2).
                </p>
              </div>
              <select
                aria-label="Select asset for snapshot management"
                value={activeSnapshotAsset?.assetId ?? ""}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold"
              >
                {myAssets.map((a) => (
                  <option key={a.assetId} value={a.assetId}>
                    {a.title} (v{a.latestVersion})
                  </option>
                ))}
              </select>
            </div>

            {activeSnapshotAsset && (
              <form
                onSubmit={(e) => void handlePublishSnapshot(e)}
                className="mt-4 grid gap-3 sm:grid-cols-4"
              >
                <div>
                  <label className="block text-xs font-semibold">
                    Version (e.g. 2.0.0)
                  </label>
                  <input
                    type="text"
                    required
                    value={snapVersion}
                    onChange={(e) => setSnapVersion(e.target.value)}
                    className="font-mono-num mt-1 h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Size (MB)</label>
                  <input
                    type="number"
                    min={1}
                    value={snapSizeMb}
                    onChange={(e) => setSnapSizeMb(e.target.value)}
                    className="font-mono-num mt-1 h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold">Changelog</label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      required
                      value={snapChangelog}
                      onChange={(e) => setSnapChangelog(e.target.value)}
                      placeholder="Added Unity 6 URP materials & LOD2 prefabs"
                      className="h-9 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="ns-btn-primary h-9 shrink-0 rounded-[var(--radius-xs)] px-3.5 text-xs font-semibold"
                    >
                      Publish
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-2.5">
            {assetVersions.map((v) => (
              <div
                key={v.versionId}
                className="ns-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num rounded bg-[var(--accent-tint)] px-2 py-0.5 text-xs font-bold text-[var(--accent-text)]">
                      v{v.versionNumber}
                    </span>
                    {v.isDefault && <StatusBadge status="Active" />}
                    <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                      {formatBytes(v.fileSizeBytes)} · {formatDate(v.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                    {v.changelog}
                  </p>
                  <p className="font-mono-num mt-1 text-[11px] text-[var(--ink-muted)]">
                    {v.fileChecksum}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleDeleteSnapshot(v.versionId)}
                  className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] px-2.5 text-xs text-[var(--ink-muted)] hover:border-[var(--sale)] hover:text-[var(--sale)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: STUDIO COMMISSION DESK (UC-13) */}
      {activeTab === "commissions" && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold">Incoming &amp; Active Commissions</h2>
          {studioCommissions.length === 0 ? (
            <div className="ns-card p-8 text-center text-sm text-[var(--ink-secondary)]">
              No commission briefs assigned to your studio yet.
            </div>
          ) : (
            studioCommissions.map((com) => {
              const buyer = snap.users.find((u) => u.userId === com.buyerId);
              return (
                <article key={com.commissionId} className="ns-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold">{com.title}</h3>
                        <StatusBadge status={com.progressStatus} />
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        Client: {buyer?.fullName ?? com.buyerId} · Deadline:{" "}
                        <span className="font-mono-num">{com.deadline}</span>
                      </p>
                    </div>
                    <p className="font-mono-num text-base font-bold">
                      ${com.budget.toFixed(2)}
                    </p>
                  </div>

                  <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                    {com.requirements}
                  </p>

                  <ol className="mt-3 space-y-1.5 border-l-2 border-[var(--border-strong)] pl-3.5 text-xs">
                    {com.events.map((ev) => (
                      <li key={ev.eventId}>
                        <strong className="text-[var(--ink-primary)]">
                          {ev.eventType}
                        </strong>{" "}
                        · {ev.note}
                      </li>
                    ))}
                  </ol>

                  {com.progressStatus === "Requested" && (
                    <div className="mt-4 grid gap-3 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={termsDraft[com.commissionId] ?? ""}
                          onChange={(e) =>
                            setTermsDraft((prev) => ({
                              ...prev,
                              [com.commissionId]: e.target.value,
                            }))
                          }
                          placeholder="Agreed terms (40% deposit, 2 revisions)..."
                          className="h-9 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCommissionRespond(
                              com.commissionId,
                              "Accept",
                            )
                          }
                          className="ns-btn-primary h-9 shrink-0 rounded-[var(--radius-xs)] px-3 text-xs font-semibold"
                        >
                          Accept &amp; Propose
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={rejectDraft[com.commissionId] ?? ""}
                          onChange={(e) =>
                            setRejectDraft((prev) => ({
                              ...prev,
                              [com.commissionId]: e.target.value,
                            }))
                          }
                          placeholder="Decline reason (required)..."
                          className="h-9 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCommissionRespond(
                              com.commissionId,
                              "Reject",
                            )
                          }
                          className="h-9 shrink-0 rounded-[var(--radius-xs)] border border-[var(--sale)]/40 px-3 text-xs font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  )}

                  {(com.progressStatus === "InProgress" ||
                    com.progressStatus === "DemoSubmitted") && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
                      <input
                        type="text"
                        value={demoNoteDraft[com.commissionId] ?? ""}
                        onChange={(e) =>
                          setDemoNoteDraft((prev) => ({
                            ...prev,
                            [com.commissionId]: e.target.value,
                          }))
                        }
                        placeholder="Milestone note for WIP demo or final source delivery..."
                        className="h-9 min-w-[220px] flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleUploadDemo(com.commissionId)}
                        className="h-9 rounded-[var(--radius-xs)] border border-[var(--border-strong)] px-3.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                      >
                        Upload WIP Demo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDeliverCommission(com.commissionId)
                        }
                        className="ns-btn-primary h-9 rounded-[var(--radius-xs)] px-4 text-xs font-semibold"
                      >
                        Deliver Final Files
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: REVIEWS & RATING ANALYTICS (UC-27 / UC-28) */}
      {activeTab === "reviews" && (
        <div className="space-y-6">
          <div className="ns-card p-5">
            <h2 className="text-base font-bold">Rating Distribution</h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Verified buyer ratings across all {myAssets.length} studio assets.
            </p>
            <div className="mt-4 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ratingChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: "var(--ink-secondary)" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: "var(--ink-secondary)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-strong)",
                      color: "var(--ink-primary)",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="count" fill="#F19B55" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-3">
            {studioReviews.map((rev) => {
              const asset = myAssets.find((a) => a.assetId === rev.assetId);
              const buyer = snap.users.find((u) => u.userId === rev.buyerId);
              return (
                <article key={rev.reviewId} className="ns-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">
                        {asset?.title ?? rev.assetId}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                        <span className="font-semibold text-[var(--ink-primary)]">
                          {buyer?.fullName ?? "Verified Buyer"}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono-num text-[var(--ink-primary)]">
                          <Star className="h-3 w-3 fill-[var(--star)] text-[var(--star)]" />
                          {rev.rating}/5
                        </span>
                        <StatusBadge status={rev.status} />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleReportReview(rev.reviewId)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--sale)]"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                  </div>

                  <p className="mt-2.5 text-sm text-[var(--ink-secondary)]">
                    {rev.comment}
                  </p>

                  {rev.reply && (
                    <div className="mt-3 flex items-start justify-between gap-3 rounded-[var(--radius-xs)] border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)] p-3 text-xs">
                      <div>
                        <p className="font-semibold text-[var(--ink-primary)]">
                          Your Studio Reply{" "}
                          {rev.reply.isPinned ? "· Pinned" : ""}
                        </p>
                        <p className="mt-1 text-[var(--ink-secondary)]">
                          {rev.reply.content}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleTogglePin(rev.reviewId)}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-[var(--border-strong)] px-2 py-1 text-[11px] font-semibold hover:bg-[var(--bg-elevated)]"
                      >
                        <Pin className="h-3 w-3" />
                        {rev.reply.isPinned ? "Unpin" : "Pin"}
                      </button>
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={replyDraft[rev.reviewId] ?? ""}
                      onChange={(e) =>
                        setReplyDraft((prev) => ({
                          ...prev,
                          [rev.reviewId]: e.target.value,
                        }))
                      }
                      placeholder={
                        rev.reply
                          ? "Update your studio reply..."
                          : "Write an official reply to this buyer..."
                      }
                      className="h-9 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleReplyReview(rev.reviewId)}
                      className="ns-btn-primary h-9 shrink-0 rounded-[var(--radius-xs)] px-3.5 text-xs font-semibold"
                    >
                      {rev.reply ? "Update Reply" : "Reply"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: REVENUE & WITHDRAWALS (UC-18) */}
      {activeTab === "revenue" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">Available Balance</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--success)]">
                {formatCurrency(myProfile?.revenue ?? 0)}
              </p>
            </div>
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">Pending Payouts</p>
              <p className="font-mono-num mt-1 text-2xl font-bold">
                {formatCurrency(myProfile?.pendingRevenue ?? 0)}
              </p>
            </div>
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">
                Platform Fee / Min Payout
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold">
                {feePct}% · ${minWithdrawal}
              </p>
            </div>
          </div>

          <div className="ns-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">
                  Gross vs. Net Revenue by Category
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Net payout reflects the active {feePct}% platform commission rate
                  (BR18-1).
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportRevenueCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] px-3 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            </div>

            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "var(--ink-secondary)" }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: "var(--ink-secondary)" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-strong)",
                      color: "var(--ink-primary)",
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Gross" fill="var(--ink-primary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Net" fill="#F19B55" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <form
            onSubmit={(e) => void handleRequestWithdrawal(e)}
            className="ns-card p-5"
          >
            <h3 className="text-base font-bold">Request Payout Withdrawal</h3>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Minimum withdrawal threshold: ${minWithdrawal} (BR18-2).
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold">Amount (USD)</label>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  Payout Destination
                </label>
                <input
                  type="text"
                  value={withdrawDest}
                  onChange={(e) => setWithdrawDest(e.target.value)}
                  placeholder={myProfile?.payoutInfo ?? "Stripe Express •••• 4242"}
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="ns-btn-primary h-10 w-full rounded-[var(--radius-sm)] text-xs font-semibold"
                >
                  Submit Withdrawal
                </button>
              </div>
            </div>
          </form>

          <div className="ns-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 font-semibold">Requested</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {myWithdrawals.map((w) => (
                  <tr key={w.withdrawalId}>
                    <td className="font-mono-num px-4 py-3">{w.withdrawalId}</td>
                    <td className="px-4 py-3">{w.payoutDestination}</td>
                    <td className="font-mono-num px-4 py-3 text-[var(--ink-muted)]">
                      {formatDate(w.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={w.status} />
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-bold">
                      ${w.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* UPLOAD NEW ASSET MODAL (UC-05) */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242039]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Upload new asset"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 shadow-[var(--shadow-popover)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold">Upload New Game Asset</h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => void handleCreateAsset(e)}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold">Asset title</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Retro Dungeon Tileset & Props Pack"
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Category</label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                  >
                    {snap.categories
                      .filter((c) => c.parentId === null)
                      .map((c) => (
                        <option key={c.categoryId} value={c.categoryId}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">
                    Price (USD, 0 for Free)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">File formats</label>
                  <input
                    type="text"
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Primary Engine</label>
                  <select
                    value={newEngine}
                    onChange={(e) =>
                      setNewEngine(e.target.value as EngineCompatibility)
                    }
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                  >
                    <option value="Unity URP">Unity URP</option>
                    <option value="Unity HDRP">Unity HDRP</option>
                    <option value="Unreal Engine 5">Unreal Engine 5</option>
                    <option value="Godot 4">Godot 4</option>
                    <option value="Engine-Agnostic">Engine-Agnostic</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold">Short summary</label>
                <input
                  type="text"
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Concise 1-line summary for browse cards"
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Description</label>
                <textarea
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Usage Guide</label>
                <textarea
                  rows={2}
                  value={newUsageGuide}
                  onChange={(e) => setNewUsageGuide(e.target.value)}
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-4 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ns-btn-primary h-9 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                >
                  Submit for Moderation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ASSET MODAL (UC-06) */}
      {editingAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242039]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit asset"
        >
          <div className="w-full max-w-md rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 shadow-[var(--shadow-popover)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold">Edit Asset Listing</h2>
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => void handleSaveAssetEdit(e, false)}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Price ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Discount (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>
              {editingAsset.approvalStatus === "Approved" && (
                <div>
                  <label className="block text-xs font-semibold">
                    Sale Visibility (BR06-2 keeps buyer downloads active)
                  </label>
                  <select
                    value={editSaleStatus}
                    onChange={(e) =>
                      setEditSaleStatus(e.target.value as AssetSaleStatus)
                    }
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                  >
                    <option value="OnSale">OnSale (Public Storefront)</option>
                    <option value="Hidden">Hidden (Draft / Unlisted)</option>
                    <option value="Discontinued">
                      Discontinued (Library-only)
                    </option>
                  </select>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {(editingAsset.approvalStatus === "Rejected" ||
                  editingAsset.approvalStatus === "Draft") && (
                  <button
                    type="button"
                    onClick={(e) => void handleSaveAssetEdit(e, true)}
                    className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-strong)] px-3.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
                  >
                    Save &amp; Resubmit
                  </button>
                )}
                <button
                  type="submit"
                  className="ns-btn-primary h-9 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
