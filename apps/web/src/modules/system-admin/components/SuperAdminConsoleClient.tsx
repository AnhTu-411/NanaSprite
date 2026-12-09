"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Download,
  FolderTree,
  Plus,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
  UserPlus,
} from "lucide-react";
import type { AccountStatus, UserRole } from "@nanasprite/shared";
import { StatusBadge } from "@/components/workspace/StatusBadge";
import {
  WorkspaceShell,
  type WorkspaceTabItem,
} from "@/components/workspace/WorkspaceShell";
import { mockRepository } from "@/core/api/mock-rest.repository";
import { useAppStore } from "@/core/store/app-store";
import { downloadCsv } from "@/core/utils/csv";
import {
  formatCurrency,
  formatDate,
  getFinalPrice,
} from "@/core/utils/format";

type SystemTab = "staff" | "taxonomy" | "config" | "analytics";

export function SuperAdminConsoleClient() {
  const { currentUser, revision, bumpRevision, pushToast } = useAppStore();
  const [activeTab, setActiveTab] = useState<SystemTab>("staff");

  // Staff provisioning (UC-32)
  const [staffName, setStaffName] = useState("");
  const [staffUsername, setStaffUsername] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRole, setStaffRole] = useState<"Admin" | "SuperAdmin">("Admin");
  const [logSearch, setLogSearch] = useState("");

  // Taxonomy CRUD (UC-33)
  const [catName, setCatName] = useState("");
  const [catParentId, setCatParentId] = useState<string>("");
  const [catDesc, setCatDesc] = useState("");
  const [tagName, setTagName] = useState("");

  // Config draft map (UC-34)
  const [configDrafts, setConfigDrafts] = useState<Record<string, string>>({});

  void revision;
  const snap = mockRepository.getSnapshot();
  const actorId = currentUser?.userId ?? "";

  const staffUsers = useMemo(
    () =>
      snap.users.filter(
        (u) => u.role === "Admin" || u.role === "SuperAdmin",
      ),
    [snap.users],
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return snap.adminLogs;
    return snap.adminLogs.filter(
      (log) =>
        log.actionType.toLowerCase().includes(q) ||
        log.targetTable.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q),
    );
  }, [snap.adminLogs, logSearch]);

  const rootCategories = useMemo(
    () => snap.categories.filter((c) => c.parentId === null),
    [snap.categories],
  );

  const feePct = useMemo(() => {
    const raw = snap.systemConfigs.find(
      (c) => c.configKey === "platform_fee_percent",
    )?.configValue;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 15;
  }, [snap.systemConfigs]);

  const gatewaysList = useMemo(() => {
    const raw =
      configDrafts["payment_gateways_enabled"] ??
      snap.systemConfigs.find(
        (c) => c.configKey === "payment_gateways_enabled",
      )?.configValue ??
      "Stripe,PayPal";
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [configDrafts, snap.systemConfigs]);

  // Platform Revenue Analytics (UC-35)
  const analytics = useMemo(() => {
    const categoryRows = rootCategories.map((cat) => {
      const catAssets = snap.assets.filter(
        (a) =>
          a.categoryId === cat.categoryId ||
          snap.categories.some(
            (sub) => sub.parentId === cat.categoryId && sub.categoryId === a.categoryId,
          ),
      );
      const gmv = Number(
        catAssets
          .reduce((acc, a) => acc + getFinalPrice(a) * a.salesCount, 0)
          .toFixed(2),
      );
      const platformFee = Number(((gmv * feePct) / 100).toFixed(2));
      const artistPayout = Number((gmv - platformFee).toFixed(2));
      return {
        category: cat.name.split(" ")[0] ?? cat.name,
        fullName: cat.name,
        assets: catAssets.length,
        sales: catAssets.reduce((acc, a) => acc + a.salesCount, 0),
        gmv,
        platformFee,
        artistPayout,
      };
    });

    const totalGmv = Number(
      categoryRows.reduce((s, r) => s + r.gmv, 0).toFixed(2),
    );
    const totalFee = Number(
      categoryRows.reduce((s, r) => s + r.platformFee, 0).toFixed(2),
    );
    const completedCommissions = snap.commissions.filter(
      (c) => c.progressStatus === "Completed" || c.progressStatus === "InProgress" || c.progressStatus === "DemoSubmitted",
    );
    const commissionVolume = Number(
      completedCommissions.reduce((s, c) => s + c.budget, 0).toFixed(2),
    );
    const totalDisbursed = Number(
      snap.withdrawalRequests
        .filter((w) => w.status === "Disbursed")
        .reduce((s, w) => s + w.amount, 0)
        .toFixed(2),
    );

    return {
      categoryRows,
      totalGmv,
      totalFee,
      commissionVolume,
      totalDisbursed,
    };
  }, [rootCategories, snap.assets, snap.categories, snap.commissions, snap.withdrawalRequests, feePct]);

  const tabs: WorkspaceTabItem<SystemTab>[] = [
    {
      id: "staff",
      label: "Staff & Audit Logs",
      count: snap.adminLogs.length,
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      id: "taxonomy",
      label: "Categories & Tags",
      count: snap.categories.length + snap.tags.length,
      icon: <FolderTree className="h-4 w-4" />,
    },
    {
      id: "config",
      label: "Platform Config",
      count: snap.systemConfigs.length,
      icon: <Sliders className="h-4 w-4" />,
    },
    {
      id: "analytics",
      label: "Platform Revenue",
      icon: <BarChart3 className="h-4 w-4" />,
    },
  ];

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    try {
      const created = await mockRepository.createAdminStaff(actorId, {
        fullName: staffName,
        username: staffUsername,
        email: staffEmail,
        role: staffRole,
      });
      setStaffName("");
      setStaffUsername("");
      setStaffEmail("");
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Provisioned ${created.role} account`,
        detail: `${created.fullName} (${created.email}) logged to Audit Trail.`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Provisioning failed",
        detail: err instanceof Error ? err.message : "Invalid staff details.",
      });
    }
  }

  async function handleRoleChange(targetUserId: string, nextRole: UserRole) {
    try {
      await mockRepository.updateUserRole(targetUserId, actorId, nextRole);
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Role updated to ${nextRole}`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Role change blocked (BR32-1)",
        detail: err instanceof Error ? err.message : "Could not change role.",
      });
    }
  }

  async function handleStatusChange(
    targetUserId: string,
    nextStatus: AccountStatus,
  ) {
    try {
      await mockRepository.updateUserAccountStatus(
        targetUserId,
        actorId,
        nextStatus,
        "Updated from Super Admin Console",
      );
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Staff status set to ${nextStatus}`,
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Status update blocked (BR32-1)",
        detail: err instanceof Error ? err.message : "Could not update status.",
      });
    }
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    try {
      const cat = await mockRepository.createCategory(actorId, {
        name: catName,
        parentId: catParentId || null,
        description: catDesc,
      });
      setCatName("");
      setCatDesc("");
      setCatParentId("");
      bumpRevision();
      pushToast({ tone: "success", title: `Category "${cat.name}" created` });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Category creation failed",
        detail: err instanceof Error ? err.message : "Invalid category.",
      });
    }
  }

  async function handleDeleteCategory(categoryId: string) {
    try {
      await mockRepository.deleteCategory(actorId, categoryId);
      bumpRevision();
      pushToast({ tone: "success", title: "Empty category removed" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Delete blocked (BR33-2)",
        detail: err instanceof Error ? err.message : "Category is still in use.",
      });
    }
  }

  async function handleCreateTag(e: React.FormEvent) {
    e.preventDefault();
    try {
      const tag = await mockRepository.createTag(actorId, tagName);
      setTagName("");
      bumpRevision();
      pushToast({ tone: "success", title: `Tag #${tag.slug} created` });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Tag creation failed",
        detail: err instanceof Error ? err.message : "Duplicate or invalid tag.",
      });
    }
  }

  async function handleDeleteTag(tagId: string) {
    try {
      await mockRepository.deleteTag(actorId, tagId);
      bumpRevision();
      pushToast({ tone: "info", title: "Tag deleted" });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Could not delete tag",
        detail: err instanceof Error ? err.message : "Unexpected error.",
      });
    }
  }

  async function handleSaveConfig(configKey: string, overrideValue?: string) {
    const existing = snap.systemConfigs.find((c) => c.configKey === configKey);
    const val = overrideValue ?? configDrafts[configKey] ?? existing?.configValue ?? "";
    try {
      await mockRepository.updateSystemConfig(actorId, configKey, val);
      bumpRevision();
      pushToast({
        tone: "success",
        title: `Saved ${configKey}`,
        detail: "Change applies to future transactions (non-retroactive per BR34-1).",
      });
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Configuration rejected",
        detail: err instanceof Error ? err.message : "Invalid configuration value.",
      });
    }
  }

  async function handleToggleGateway(gw: "Stripe" | "PayPal") {
    const next = gatewaysList.includes(gw)
      ? gatewaysList.filter((x) => x !== gw)
      : [...gatewaysList, gw];
    const joined = next.join(",");
    setConfigDrafts((prev) => ({ ...prev, payment_gateways_enabled: joined }));
    await handleSaveConfig("payment_gateways_enabled", joined);
  }

  function handleExportFinancialCsv() {
    downloadCsv(
      "nanasprite-platform-revenue.csv",
      [
        "Category",
        "CatalogAssets",
        "TotalSales",
        "GMV_USD",
        "PlatformFee_USD",
        "ArtistPayout_USD",
      ],
      analytics.categoryRows.map((r) => [
        r.fullName,
        r.assets,
        r.sales,
        r.gmv.toFixed(2),
        r.platformFee.toFixed(2),
        r.artistPayout.toFixed(2),
      ]),
    );
    pushToast({
      tone: "success",
      title: "Financial report exported",
      detail: "Downloaded nanasprite-platform-revenue.csv.",
    });
  }

  return (
    <WorkspaceShell
      title="Super Admin System Console"
      subtitle="Provision admin staff, audit every governance action, manage taxonomies, tune platform parameters, and export financial analytics."
      badgeLabel="SuperAdmin · ACT-05"
      allowedRoles={["SuperAdmin"]}
      recommendedRole="SuperAdmin"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerAction={
        <Link
          href="/admin"
          className="inline-flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
        >
          ← Back to Admin Ops
        </Link>
      }
    >
      {/* TAB 1: STAFF & IMMUTABLE AUDIT LOGS (UC-32) */}
      {activeTab === "staff" && (
        <div className="space-y-6">
          <form onSubmit={handleCreateStaff} className="ns-card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[var(--accent-text)]" />
                <h2 className="text-base font-bold">Provision Admin Staff</h2>
              </div>
              <span className="text-xs text-[var(--ink-muted)]">
                UC-32 · Logged immutably
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Hannah Cho"
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={staffUsername}
                  onChange={(e) => setStaffUsername(e.target.value)}
                  placeholder="hannah_ops"
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="hannah@nanasprite.example"
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Role</label>
                <select
                  value={staffRole}
                  onChange={(e) =>
                    setStaffRole(e.target.value as "Admin" | "SuperAdmin")
                  }
                  className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                >
                  <option value="Admin">Admin (Operations)</option>
                  <option value="SuperAdmin">SuperAdmin (System)</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Staff Account
              </button>
            </div>
          </form>

          {/* Staff Table */}
          <div className="ns-card overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] px-5 py-4">
              <h2 className="text-base font-bold">
                Privileged Staff Accounts ({staffUsers.length})
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                BR32-1 guarantees at least one active SuperAdmin remains enabled at
                all times.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Staff Member</th>
                    <th className="px-4 py-2.5 font-semibold">Role</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 text-right font-semibold">
                      Governance Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {staffUsers.map((u) => (
                    <tr key={u.userId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--ink-primary)]">
                          {u.fullName}
                        </p>
                        <p className="text-[var(--ink-muted)]">
                          @{u.username} · {u.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium">{u.role}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.accountStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void handleRoleChange(
                                u.userId,
                                u.role === "SuperAdmin" ? "Admin" : "SuperAdmin",
                              )
                            }
                            className="h-7 rounded border border-[var(--border-strong)] px-2.5 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                          >
                            {u.role === "SuperAdmin"
                              ? "Demote to Admin"
                              : "Promote to SuperAdmin"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleStatusChange(
                                u.userId,
                                u.accountStatus === "Active"
                                  ? "Suspended"
                                  : "Active",
                              )
                            }
                            className="h-7 rounded border border-[var(--sale)]/35 px-2.5 text-[11px] font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                          >
                            {u.accountStatus === "Active"
                              ? "Suspend"
                              : "Reactivate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Read-only Audit Logs (BR32-2) */}
          <div className="ns-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold">
                  Immutable Admin Audit Log ({filteredLogs.length})
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  BR32-2: Append-only record — entries cannot be edited or deleted.
                </p>
              </div>
              <input
                type="search"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search action, entity, details..."
                className="h-9 w-60 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
              />
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredLogs.slice(0, 30).map((log) => {
                const actor = snap.users.find((u) => u.userId === log.actorId);
                return (
                  <div
                    key={log.logId}
                    className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num rounded bg-[var(--accent-tint)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">
                          {log.actionType}
                        </span>
                        <span className="font-mono-num text-[var(--ink-muted)]">
                          {log.targetTable} · {log.targetId}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--ink-secondary)]">
                        {log.details}
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-[var(--ink-muted)]">
                      <p className="font-semibold text-[var(--ink-primary)]">
                        {actor?.fullName ?? log.actorId}
                      </p>
                      <p className="font-mono-num">{formatDate(log.createdAt)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORIES & TAGS TAXONOMY (UC-33) */}
      {activeTab === "taxonomy" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Categories Column */}
          <div className="space-y-4">
            <form onSubmit={handleCreateCategory} className="ns-card p-5">
              <h2 className="text-base font-bold">Add Catalog Category</h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                BR33-1 enforces unique names/slugs; BR33-2 blocks deleting categories
                with assets.
              </p>

              <div className="mt-3 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Procedural Foliage"
                    className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Parent Category (optional)
                  </label>
                  <select
                    value={catParentId}
                    onChange={(e) => setCatParentId(e.target.value)}
                    className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 text-xs"
                  >
                    <option value="">None (Top-Level Category)</option>
                    {rootCategories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Description
                  </label>
                  <input
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Trees, grass shaders, and biome scatter packs."
                    className="h-9 w-full rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Category
                </button>
              </div>
            </form>

            <div className="ns-card divide-y divide-[var(--border-subtle)]">
              {snap.categories.map((cat) => {
                const count = snap.assets.filter(
                  (a) => a.categoryId === cat.categoryId,
                ).length;
                const parent = cat.parentId
                  ? snap.categories.find((c) => c.categoryId === cat.parentId)
                  : null;
                return (
                  <div
                    key={cat.categoryId}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--ink-primary)]">
                        {parent ? `${parent.name} / ` : ""}
                        {cat.name}
                      </p>
                      <p className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                        /{cat.slug} · {count} assets
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat.categoryId)}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[var(--sale)]/35 px-2 text-[11px] font-semibold text-[var(--sale)] hover:bg-[var(--sale-tint)]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tags Column */}
          <div className="space-y-4">
            <form onSubmit={handleCreateTag} className="ns-card p-5">
              <h2 className="text-base font-bold">Manage Discovery Tags</h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Tags power cross-category discovery on the storefront and browse
                filters.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  required
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  placeholder="Isometric, Stylized, PBR..."
                  className="h-9 flex-1 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs"
                />
                <button
                  type="submit"
                  className="ns-btn-primary inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Tag
                </button>
              </div>
            </form>

            <div className="ns-card p-5">
              <h3 className="text-sm font-bold">
                Active Tags ({snap.tags.length})
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {snap.tags.map((tag) => (
                  <span
                    key={tag.tagId}
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium"
                  >
                    #{tag.slug}
                    <button
                      type="button"
                      aria-label={`Delete tag ${tag.name}`}
                      onClick={() => void handleDeleteTag(tag.tagId)}
                      className="text-[var(--ink-muted)] hover:text-[var(--sale)]"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PLATFORM CONFIGURATION (UC-34) */}
      {activeTab === "config" && (
        <div className="space-y-4">
          <div className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--accent-tint)] px-4 py-3 text-xs text-[var(--accent-text)]">
            <strong>Non-Retroactive Policy (BR34-1):</strong> Fee, refund-window,
            and upload-limit changes apply strictly to new orders and submissions.
            Historical invoices and settled payouts remain immutable.
          </div>

          <div className="space-y-3">
            {snap.systemConfigs.map((cfg) => {
              const isGateways = cfg.configKey === "payment_gateways_enabled";
              const draftVal = configDrafts[cfg.configKey] ?? cfg.configValue;

              return (
                <article key={cfg.configKey} className="ns-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono-num text-sm font-bold text-[var(--ink-primary)]">
                        {cfg.configKey}
                      </p>
                      <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                        {cfg.description}
                      </p>
                      <p className="font-mono-num mt-1 text-[11px] text-[var(--ink-muted)]">
                        Last updated {formatDate(cfg.updatedAt)}
                      </p>
                    </div>

                    {isGateways ? (
                      <div className="flex items-center gap-2">
                        {(["Stripe", "PayPal"] as const).map((gw) => {
                          const enabled = gatewaysList.includes(gw);
                          return (
                            <button
                              key={gw}
                              type="button"
                              onClick={() => void handleToggleGateway(gw)}
                              className={`h-9 rounded-[var(--radius-xs)] border px-3.5 text-xs font-semibold transition-colors ${
                                enabled
                                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-accent)]"
                                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                              }`}
                            >
                              {gw}: {enabled ? "ON" : "OFF"}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          aria-label={cfg.configKey}
                          value={draftVal}
                          onChange={(e) =>
                            setConfigDrafts((prev) => ({
                              ...prev,
                              [cfg.configKey]: e.target.value,
                            }))
                          }
                          className="font-mono-num h-9 w-36 rounded-[var(--radius-xs)] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveConfig(cfg.configKey)}
                          className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-xs)] px-3.5 text-xs font-semibold"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: PLATFORM REVENUE ANALYTICS (UC-35) */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">Catalog GMV</p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--ink-primary)]">
                {formatCurrency(analytics.totalGmv)}
              </p>
            </div>
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">
                Platform Fee ({feePct}%)
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--accent-text)]">
                {formatCurrency(analytics.totalFee)}
              </p>
            </div>
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">
                Active Commission Volume
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--ink-primary)]">
                {formatCurrency(analytics.commissionVolume)}
              </p>
            </div>
            <div className="ns-card p-4">
              <p className="text-xs text-[var(--ink-muted)]">
                Disbursed Artist Payouts
              </p>
              <p className="font-mono-num mt-1 text-2xl font-bold text-[var(--success)]">
                {formatCurrency(analytics.totalDisbursed)}
              </p>
            </div>
          </div>

          <div className="ns-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">
                  Gross Merchandise Value vs. Platform Fee by Category
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Aggregated across {snap.assets.length} catalog packs at the
                  active {feePct}% platform rate.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportFinancialCsv}
                className="ns-btn-primary inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-4 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Export Financial CSV
              </button>
            </div>

            <div className="mt-5 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.categoryRows}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-subtle)"
                  />
                  <XAxis
                    dataKey="category"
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
                  <Legend />
                  <Bar
                    dataKey="gmv"
                    name="Catalog GMV ($)"
                    fill="#F19B55"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="platformFee"
                    name={`Platform Fee ${feePct}% ($)`}
                    fill="var(--ink-primary)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="ns-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 text-right font-semibold">Assets</th>
                  <th className="px-4 py-3 text-right font-semibold">Sales</th>
                  <th className="px-4 py-3 text-right font-semibold">GMV</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Platform Fee ({feePct}%)
                  </th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Artist Net
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {analytics.categoryRows.map((row) => (
                  <tr key={row.fullName}>
                    <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                      {row.fullName}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right">
                      {row.assets}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right">
                      {row.sales.toLocaleString("en-US")}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-semibold">
                      {formatCurrency(row.gmv)}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right text-[var(--accent-text)]">
                      {formatCurrency(row.platformFee)}
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-semibold text-[var(--success)]">
                      {formatCurrency(row.artistPayout)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
