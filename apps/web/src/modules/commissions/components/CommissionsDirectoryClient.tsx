"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  Palette,
  ShieldCheck,
  X,
} from "lucide-react";
import type { ArtistProfile } from "@nanasprite/shared";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";

export function CommissionsDirectoryClient() {
  const searchParams = useSearchParams();
  const preselectedArtistId = searchParams.get("artist");
  const { currentUser, pushToast } = useAppStore();

  const snap = mockRepository.getSnapshot();
  const artists = snap.artistProfiles.filter(
    (p) => p.verificationStatus === "Approved" && p.isAcceptingCommissions,
  );

  const initialArtist =
    artists.find((a) => a.artistId === preselectedArtistId) ?? null;

  const [selectedArtist, setSelectedArtist] = useState<ArtistProfile | null>(
    initialArtist,
  );
  const [title, setTitle] = useState("");
  const [requirements, setRequirements] = useState("");
  const [budget, setBudget] = useState("200");
  const [deadline, setDeadline] = useState("2027-01-15");
  const [submittedCount, setSubmittedCount] = useState(0);

  async function handleSubmitCommission(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedArtist) return;
    if (!currentUser) {
      pushToast({
        tone: "info",
        title: "Sign in to request a commission",
        detail: "Switch to Buyer or sign in at /auth first.",
      });
      return;
    }
    try {
      await mockRepository.createCommission(currentUser.userId, {
        artistId: selectedArtist.artistId,
        title: title.trim(),
        requirements: requirements.trim(),
        budget: Number(budget) || 150,
        deadline,
        referenceUrls: [],
      });
      setSelectedArtist(null);
      setTitle("");
      setRequirements("");
      setSubmittedCount((c) => c + 1);
      pushToast({
        tone: "success",
        title: "Commission request sent",
        detail:
          "Awaiting studio confirmation. The 40% escrow deposit is only collected after terms are finalized.",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Unable to submit commission",
        detail: (err as Error).message,
      });
    }
  }

  return (
    <main className="ns-wrap py-8">
      <div className="border-b border-[var(--border-subtle)] pb-7">
        <h1 className="text-2xl font-bold sm:text-3xl">
          Custom Game Art Commissions
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--ink-secondary)]">
          Work directly with verified NanaSprite studios under transparent
          milestone escrow: submit a technical brief, agree on scope, deposit
          40%, approve work-in-progress demos, and unlock source files.
        </p>

        {/* Clean 4-Step Horizontal Process Strip */}
        <ol className="mt-6 grid gap-4 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              label: "Send brief & budget",
              desc: "Share art style, engine specs, and target delivery date.",
            },
            {
              step: "02",
              label: "Lock terms & 40% escrow",
              desc: "Funds stay protected until milestones are approved.",
            },
            {
              step: "03",
              label: "Review WIP demos",
              desc: "Leave revision feedback directly on milestone uploads.",
            },
            {
              step: "04",
              label: "Approve & download",
              desc: "Settle final balance and download production source files.",
            },
          ].map((s) => (
            <li key={s.step} className="flex gap-3">
              <span className="font-mono-num mt-0.5 text-xs font-bold text-[var(--accent-text)]">
                {s.step}
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  {s.label}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {s.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Verified Artists Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {artists.map((profile) => {
          const user = snap.users.find((u) => u.userId === profile.artistId);
          const samples = snap.assets
            .filter(
              (a) =>
                a.artistId === profile.artistId && a.approvalStatus === "Approved",
            )
            .slice(0, 3);
          return (
            <article key={profile.artistId} className="ns-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">{profile.studioName}</h2>
                    <span className="inline-flex items-center gap-1 rounded bg-[var(--success-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {user?.fullName} · @{user?.username}
                  </p>
                </div>

                <div className="text-right">
                  <p className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                    From ${profile.commissionBasePrice ?? 100}
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)]">
                    <Clock className="h-3 w-3" />~{profile.turnaroundDays ?? 7}{" "}
                    days
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm text-[var(--ink-secondary)]">
                {profile.specialty}
              </p>

              {samples.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {samples.map((a) => (
                    <Link
                      key={a.assetId}
                      href={`/assets/${a.slug}`}
                      className="aspect-[16/10] overflow-hidden rounded-[var(--radius-xs)] bg-[var(--bg-inset)]"
                    >
                      <img
                        src={a.thumbnailUrl}
                        alt={a.title}
                        className="h-full w-full object-cover transition-transform hover:scale-105"
                      />
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Open for new briefs
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedArtist(profile);
                    setBudget(String(profile.commissionBasePrice ?? 150));
                  }}
                  className="ns-btn-primary inline-flex h-10 items-center gap-2 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                >
                  <Palette className="h-3.5 w-3.5" />
                  Request Commission
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {submittedCount > 0 && (
        <div className="mt-6 rounded-[var(--radius-sm)] border border-[var(--success)]/40 bg-[var(--success-tint)] p-4 text-sm text-[var(--success)]">
          You submitted {submittedCount} new commission request
          {submittedCount > 1 ? "s" : ""}. Full milestone progress tracking and
          demo approval workspaces will unlock in Phase 3 (`/account` &amp;
          `/studio`).
        </div>
      )}

      {/* Commission Request Modal */}
      {selectedArtist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#242039]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Request commission from ${selectedArtist.studioName}`}
        >
          <div className="w-full max-w-lg rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-canvas)] p-6 shadow-[var(--shadow-popover)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-bold">
                  Commission Brief — {selectedArtist.studioName}
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Standard 40% escrow deposit applies only after the studio
                  accepts your brief (BR13-1).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArtist(null)}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitCommission(e)}
              className="mt-4 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-semibold">Project title</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Low-poly RPG hero pack + 5 animations for Unity URP"
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">
                    Proposed budget (USD)
                  </label>
                  <input
                    type="number"
                    required
                    min={20}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold">Target deadline</label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="font-mono-num mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold">
                  Technical requirements, file formats &amp; usage rights
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={20}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Describe art direction, poly budget or sprite dimensions, required formats (.glb/.fbx/.png), and target engine..."
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedArtist(null)}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] px-4 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ns-btn-primary h-10 rounded-[var(--radius-sm)] px-5 text-xs font-semibold"
                >
                  Submit Brief
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
