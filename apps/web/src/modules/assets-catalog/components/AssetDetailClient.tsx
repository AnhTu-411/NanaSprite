"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Box,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  Flag,
  Heart,
  Image as ImageIcon,
  Palette,
  Pin,
  ShieldCheck,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import {
  formatBytes,
  formatDate,
  formatUsd,
  getFinalPrice,
} from "@/core/utils/format";
import { AssetCard } from "./AssetCard";
import { AudioWaveformPlayer } from "./AudioWaveformPlayer";
import { ThreeGlbViewer } from "./ThreeGlbViewer";

type DetailTab = "overview" | "guide" | "snapshots" | "reviews";

export function AssetDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const {
    currentUser,
    cartItems,
    wishlistAssetIds,
    libraryAssetIds,
    addToCart,
    toggleWishlist,
    setCartDrawerOpen,
    pushToast,
    revision,
  } = useAppStore();

  const snap = mockRepository.getSnapshot();
  const asset = snap.assets.find((a) => a.slug === slug || a.assetId === slug);

  const glbItem = asset?.gallery.find((g) => g.type === "glb");
  const audioItem = asset?.gallery.find((g) => g.type === "audio");

  const [mediaMode, setMediaMode] = useState<"3d" | "image">(
    glbItem ? "3d" : "image",
  );
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTitle, setReportTitle] = useState("");
  const [reportReason, setReportReason] = useState("");

  // Review state (UC-26)
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewTick, setReviewTick] = useState(0);

  const relatedAssets = useMemo(() => {
    if (!asset) return [];
    return snap.assets
      .filter(
        (a) =>
          a.assetId !== asset.assetId &&
          a.categoryId === asset.categoryId &&
          a.approvalStatus === "Approved" &&
          a.saleStatus === "OnSale",
      )
      .slice(0, 4);
  }, [asset, snap.assets]);

  if (!asset) {
    return (
      <main className="ns-wrap py-16 text-center">
        <h1 className="text-2xl font-bold">Asset Not Found</h1>
        <p className="mt-2 text-sm text-[var(--ink-secondary)]">
          This listing does not exist, is currently hidden, or has been
          discontinued.
        </p>
        <Link
          href="/assets"
          className="ns-btn-primary mt-5 inline-flex h-10 items-center rounded-[var(--radius-sm)] px-4 text-sm font-semibold"
        >
          Back to Browse
        </Link>
      </main>
    );
  }

  const category = snap.categories.find((c) => c.categoryId === asset.categoryId);
  const artistUser = snap.users.find((u) => u.userId === asset.artistId);
  const artistProfile = snap.artistProfiles.find(
    (p) => p.artistId === asset.artistId,
  );
  const versions = snap.assetVersions
    .filter((v) => v.assetId === asset.assetId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  void revision;
  void reviewTick;
  const reviews = snap.reviews
    .filter((r) => r.assetId === asset.assetId && r.status === "Visible")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const finalPrice = getFinalPrice(asset);
  const isOwned = libraryAssetIds.includes(asset.assetId);
  const isWishlisted = wishlistAssetIds.includes(asset.assetId);
  const isInCart = cartItems.some((c) => c.assetId === asset.assetId);
  const assetTags = snap.tags.filter((t) => asset.tagIds.includes(t.tagId));

  async function handleBuyNow() {
    if (!currentUser) {
      pushToast({
        tone: "info",
        title: "Sign in required",
        detail: "Redirecting to sign in before checkout (BR11-1).",
      });
      router.push("/auth");
      return;
    }
    if (!isOwned && !isInCart) {
      await addToCart(asset!.assetId);
    }
    setCartDrawerOpen(false);
    router.push("/checkout");
  }

  function handleDownloadVersion(versionNumber: string) {
    pushToast({
      tone: "success",
      title: `Generating Presigned URL (v${versionNumber})`,
      detail: `Simulated download for "${asset!.title}" v${versionNumber} (NFR09-1).`,
    });
  }

  function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser || !isOwned) return;
    if (reviewComment.trim().length < 8) {
      pushToast({
        tone: "error",
        title: "Review is too short",
        detail: "Please write at least 8 characters describing your experience.",
      });
      return;
    }
    const alreadyReviewed = snap.reviews.some(
      (r) => r.assetId === asset!.assetId && r.buyerId === currentUser.userId,
    );
    if (alreadyReviewed) {
      pushToast({
        tone: "info",
        title: "Already reviewed",
        detail: "Each account may post one public review per asset (BR26-1).",
      });
      return;
    }
    const now = new Date().toISOString();
    snap.reviews.unshift({
      reviewId: `rev_${Date.now().toString(36)}`,
      assetId: asset!.assetId,
      buyerId: currentUser.userId,
      versionId: versions[0]?.versionId ?? null,
      versionNumber: asset!.latestVersion,
      rating: reviewRating,
      comment: reviewComment.trim(),
      mediaUrl: null,
      status: "Visible",
      isEdited: false,
      reply: null,
      createdAt: now,
      updatedAt: now,
    });
    setReviewComment("");
    setReviewTick((x) => x + 1);
    pushToast({
      tone: "success",
      title: "Review published",
      detail: "Your verified owner rating and comment are now live.",
    });
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      pushToast({ tone: "info", title: "Sign in to submit a violation report" });
      return;
    }
    if (reportTitle.trim().length < 4 || reportReason.trim().length < 10) {
      pushToast({
        tone: "error",
        title: "Missing report details",
        detail: "Provide a summary (4+ chars) and clear details (10+ chars).",
      });
      return;
    }
    await mockRepository.createReport(currentUser.userId, {
      targetType: "Asset",
      targetId: asset!.assetId,
      title: reportTitle.trim(),
      reason: reportReason.trim(),
      evidenceUrl: null,
      priority: "Medium",
    });
    setReportOpen(false);
    setReportTitle("");
    setReportReason("");
    pushToast({
      tone: "success",
      title: "Report submitted",
      detail: "Your ticket has been queued for Admin moderation review.",
    });
  }

  return (
    <main className="ns-wrap py-7">
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--ink-muted)]"
      >
        <Link href="/" className="hover:text-[var(--ink-primary)]">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/assets" className="hover:text-[var(--ink-primary)]">
          Assets
        </Link>
        {category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              href={`/assets?category=${category.slug}`}
              className="hover:text-[var(--ink-primary)]"
            >
              {category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-[var(--ink-primary)]">
          {asset.title}
        </span>
      </nav>

      {/* Main 12-Col Layout */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* LEFT 8 COLS: Media Stage + Audio Player + Tabs */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)]">
            <div className="aspect-[16/10] w-full">
              {glbItem && mediaMode === "3d" ? (
                <ThreeGlbViewer
                  modelUrl={glbItem.url}
                  posterUrl={asset.thumbnailUrl}
                  title={asset.title}
                />
              ) : (
                <img
                  src={asset.thumbnailUrl}
                  alt={asset.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {glbItem && (
              <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => setMediaMode("3d")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-xs font-semibold transition-colors ${
                    mediaMode === "3d"
                      ? "bg-[var(--accent)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  3D Inspector (.GLB)
                </button>
                <button
                  type="button"
                  onClick={() => setMediaMode("image")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-xs font-semibold transition-colors ${
                    mediaMode === "image"
                      ? "bg-[var(--accent)] text-[var(--ink-on-accent)]"
                      : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Cover Image
                </button>
              </div>
            )}
          </div>

          {audioItem && (
            <div className="mt-4">
              <AudioWaveformPlayer
                src={audioItem.url}
                title={asset.title}
                formatLabel={asset.fileFormat}
                fallbackDurationSec={audioItem.durationSec}
              />
            </div>
          )}

          {/* Content Tabs */}
          <div className="mt-8">
            <div
              role="tablist"
              aria-label="Asset information tabs"
              className="flex gap-1 overflow-x-auto border-b border-[var(--border-subtle)]"
            >
              {(
                [
                  { id: "overview", label: "Overview" },
                  { id: "guide", label: "Usage Guide & Specs" },
                  {
                    id: "snapshots",
                    label: `Snapshots (${versions.length})`,
                  },
                  { id: "reviews", label: `Reviews (${reviews.length})` },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                      active
                        ? "border-[var(--border-focus)] text-[var(--accent-text)]"
                        : "border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="py-6">
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold">Description</h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {asset.description}
                    </p>
                  </div>

                  {assetTags.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        Tags
                      </h3>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {assetTags.map((t) => (
                          <Link
                            key={t.tagId}
                            href={`/assets?q=${encodeURIComponent(t.name)}`}
                            className="rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-focus)] hover:text-[var(--accent-text)]"
                          >
                            #{t.slug}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "guide" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold">Integration &amp; Usage Guide</h2>
                    <div className="mt-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--ink-primary)]">
                        {asset.usageGuide}
                      </pre>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold">Engine Compatibility</h3>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {asset.engineCompatibility.map((eng) => (
                        <span
                          key={eng}
                          className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                          {eng}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "snapshots" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">Version Snapshots</h2>
                    <span className="text-xs text-[var(--ink-muted)]">
                      Previous releases remain archived per BR07-1
                    </span>
                  </div>

                  {versions.map((ver) => (
                    <div
                      key={ver.versionId}
                      className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num rounded bg-[var(--accent-tint)] px-2 py-0.5 text-xs font-bold text-[var(--accent-text)]">
                            v{ver.versionNumber}
                          </span>
                          {ver.isDefault && (
                            <span className="rounded bg-[var(--success-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                              Latest default
                            </span>
                          )}
                          <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                            {formatBytes(ver.fileSizeBytes)} ·{" "}
                            {formatDate(ver.createdAt)}
                          </span>
                        </div>

                        {isOwned && (
                          <button
                            type="button"
                            onClick={() => handleDownloadVersion(ver.versionNumber)}
                            className="ns-btn-primary inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-xs)] px-3 text-xs font-semibold"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Download v{ver.versionNumber}
                          </button>
                        )}
                      </div>
                      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                        {ver.changelog}
                      </p>
                      <p className="font-mono-num mt-2 text-[11px] text-[var(--ink-muted)]">
                        Checksum: {ver.fileChecksum}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "reviews" && (
                <div className="space-y-6">
                  {isOwned ? (
                    <form
                      onSubmit={handleSubmitReview}
                      className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
                    >
                      <h3 className="text-sm font-bold">Write a Verified Review</h3>
                      <div className="mt-3 flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`Rate ${star} out of 5 stars`}
                            className="p-0.5"
                          >
                            <Star
                              className={`h-5 w-5 ${
                                star <= reviewRating
                                  ? "fill-[var(--star)] text-[var(--star)]"
                                  : "text-[var(--border-strong)]"
                              }`}
                            />
                          </button>
                        ))}
                        <span className="font-mono-num ml-2 text-xs font-semibold">
                          {reviewRating}/5 stars
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share how this pack performed in Unity, Unreal, or Godot..."
                        className="mt-3 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-sm"
                      />
                      <div className="mt-2.5 flex justify-end">
                        <button
                          type="submit"
                          className="ns-btn-primary inline-flex h-9 items-center rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                        >
                          Post Review
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
                      Only verified owners of this asset can post a review (BR26-1).
                    </p>
                  )}

                  {reviews.length === 0 ? (
                    <p className="text-sm text-[var(--ink-muted)]">
                      No written reviews yet for the current release.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((rev) => {
                        const reviewer = snap.users.find(
                          (u) => u.userId === rev.buyerId,
                        );
                        return (
                          <article
                            key={rev.reviewId}
                            className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold">
                                  {reviewer?.fullName ?? "Verified Buyer"}
                                </p>
                                <div className="mt-0.5 flex items-center gap-1">
                                  {Array.from({ length: 5 }, (_, idx) => (
                                    <Star
                                      key={idx}
                                      className={`h-3.5 w-3.5 ${
                                        idx < rev.rating
                                          ? "fill-[var(--star)] text-[var(--star)]"
                                          : "text-[var(--border-strong)]"
                                      }`}
                                    />
                                  ))}
                                  {rev.versionNumber && (
                                    <span className="font-mono-num ml-2 text-[11px] text-[var(--ink-muted)]">
                                      v{rev.versionNumber}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                                {formatDate(rev.createdAt)}
                              </span>
                            </div>

                            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                              {rev.comment}
                            </p>

                            {rev.reply && (
                              <div className="mt-3 rounded-[var(--radius-sm)] border-l-2 border-[var(--accent)] bg-[var(--bg-subtle)] p-3">
                                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                                  <span>
                                    Reply from{" "}
                                    {artistProfile?.studioName ?? "Creator"}
                                  </span>
                                  {rev.reply.isPinned && (
                                    <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-tint)] px-1.5 py-0.5 text-[10px] text-[var(--accent-text)]">
                                      <Pin className="h-3 w-3" />
                                      Pinned
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                                  {rev.reply.content}
                                </p>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLS: Sticky Purchase Box + Specs + Artist Card */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="ns-card p-5">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {category?.name ?? "Game Asset"}
            </p>
            <h1 className="mt-1 text-2xl font-bold leading-snug tracking-tight text-[var(--ink-primary)]">
              {asset.title}
            </h1>

            <div className="mt-2.5 flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-[var(--star)] text-[var(--star)]" />
                <span className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                  {asset.ratingAvg.toFixed(1)}
                </span>
              </div>
              <span className="font-mono-num">({asset.ratingCount} ratings)</span>
              <span>·</span>
              <span className="font-mono-num">{asset.salesCount} sales</span>
            </div>

            {/* Price Block */}
            <div className="mt-5 flex items-baseline gap-2.5 border-y border-[var(--border-subtle)] py-4">
              <span
                className={`font-mono-num text-3xl font-bold ${
                  finalPrice === 0
                    ? "text-[var(--success)]"
                    : "text-[var(--ink-primary)]"
                }`}
              >
                {formatUsd(finalPrice)}
              </span>
              {asset.price > 0 && asset.discountPercent > 0 && (
                <>
                  <span className="font-mono-num text-base text-[var(--ink-muted)] line-through">
                    ${asset.price.toFixed(2)}
                  </span>
                  <span className="font-mono-num rounded bg-[var(--sale)] px-2 py-0.5 text-xs font-bold text-[#FFFBF2]">
                    -{asset.discountPercent}%
                  </span>
                </>
              )}
            </div>

            {/* Actions */}
            <div className="mt-5 flex flex-col gap-2.5">
              {isOwned ? (
                <button
                  type="button"
                  onClick={() => handleDownloadVersion(asset.latestVersion)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--success)] text-sm font-semibold text-[#FFFBF2] hover:opacity-95"
                >
                  <Download className="h-4 w-4" />
                  Download Now (v{asset.latestVersion})
                </button>
              ) : (
                <>
                  {isInCart ? (
                    <button
                      type="button"
                      onClick={() => setCartDrawerOpen(true)}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-focus)] bg-[var(--accent-tint)] text-sm font-semibold text-[var(--accent-text)]"
                    >
                      <Check className="h-4 w-4" />
                      In Your Cart
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void addToCart(asset.assetId)}
                      className="ns-btn-primary flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] text-sm font-semibold"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      Add to Cart
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleBuyNow()}
                    className="flex h-11 w-full items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    Buy Now
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => void toggleWishlist(asset.assetId)}
                className={`flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border text-xs font-semibold transition-colors ${
                  isWishlisted
                    ? "border-[var(--sale)] bg-[var(--sale-tint)] text-[var(--sale)]"
                    : "border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${isWishlisted ? "fill-current" : ""}`}
                />
                {isWishlisted ? "Saved to Wishlist" : "Save to Wishlist"}
              </button>
            </div>

            {/* Technical Specs */}
            <dl className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">File format</dt>
                <dd className="font-mono-num text-right font-medium text-[var(--ink-primary)]">
                  {asset.fileFormat}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Archive size</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {formatBytes(asset.fileSizeBytes)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Latest version</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  v{asset.latestVersion}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">License</dt>
                <dd className="max-w-[60%] truncate text-right font-medium text-[var(--ink-primary)]">
                  {asset.license}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Last updated</dt>
                <dd className="font-mono-num font-medium text-[var(--ink-primary)]">
                  {formatDate(asset.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Artist Studio & Commission Card */}
          {artistProfile && (
            <div className="ns-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">Publisher</p>
                  <p className="mt-0.5 text-base font-bold text-[var(--ink-primary)]">
                    {artistProfile.studioName}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {artistUser?.fullName} · @{artistUser?.username}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded bg-[var(--success-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {artistProfile.specialty}
              </p>

              {artistProfile.isAcceptingCommissions && (
                <Link
                  href={`/commissions?artist=${artistProfile.artistId}`}
                  className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--accent-tint)] text-xs font-semibold text-[var(--accent-text)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--ink-on-accent)]"
                >
                  <Palette className="h-3.5 w-3.5" />
                  Hire for Commission (From ${artistProfile.commissionBasePrice})
                </Link>
              )}
            </div>
          )}

          {/* Report Violation Trigger */}
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 py-2 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--sale)]"
          >
            <Flag className="h-3.5 w-3.5" />
            Report copyright issue or broken file
          </button>
        </aside>
      </div>

      {/* Related Assets */}
      {relatedAssets.length > 0 && (
        <section className="mt-14 border-t border-[var(--border-subtle)] pt-10">
          <h2 className="text-xl font-bold">More in {category?.name ?? "this category"}</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedAssets.map((item) => (
              <AssetCard key={item.assetId} asset={item} />
            ))}
          </div>
        </section>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242039]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report asset issue"
        >
          <div className="w-full max-w-md rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-5 shadow-[var(--shadow-popover)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-base font-bold">Report Issue</h2>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmitReport(e)} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold">Summary</label>
                <input
                  type="text"
                  required
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Suspected license infringement or corrupt mesh"
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">
                  Details &amp; Evidence
                </label>
                <textarea
                  rows={4}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe the issue clearly for our moderation team (BR29-1)..."
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-3.5 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-[var(--radius-sm)] bg-[var(--sale)] px-4 text-xs font-semibold text-[#FFFBF2]"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
