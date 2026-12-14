import type {
  AccountStatus,
  AdminLog,
  ArtistProfile,
  Asset,
  AssetQuery,
  AssetSaleStatus,
  AssetVersion,
  CartItem,
  Category,
  Commission,
  CreateAssetDto,
  CreateCommissionDto,
  CreateOrderDto,
  CreateReportDto,
  CreateVoucherDto,
  Invoice,
  LibraryAsset,
  Order,
  PaginatedResponse,
  PaymentMethod,
  Report,
  ReportStatus,
  Review,
  ReviewStatus,
  SeedDataset,
  SystemConfig,
  Tag,
  Transaction,
  User,
  UserRole,
  ValidateVoucherDto,
  Voucher,
  WishlistItem,
  WithdrawalRequest,
} from "@nanasprite/shared";
import rawSeed from "../../data/seed-catalog.json";
import type { MarketplaceRepository } from "./repository.interface";

const STORAGE_KEY = "nanasprite_demo_state_v1";
const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

interface PersistedState extends SeedDataset {
  cartItems: CartItem[];
}

function getEffectivePrice(asset: Asset): number {
  if (asset.price <= 0) return 0;
  return Number((asset.price * (1 - asset.discountPercent / 100)).toFixed(2));
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function compareSemver(a: string, b: string): number {
  const pa = a.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function cloneInitialState(): PersistedState {
  const base = JSON.parse(JSON.stringify(rawSeed)) as SeedDataset;
  return {
    ...base,
    cartItems: [],
  };
}

/**
 * In-browser REST-contract Mock Repository for Phase 1-3 (OOAD UI-First Demo).
 * Persists mutations in localStorage so Buyer/Artist/Admin/SuperAdmin actions
 * remain interactive across reloads. Phase 4 swaps this for HttpRestRepository.
 */
export class MockRestRepository implements MarketplaceRepository {
  private state: PersistedState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PersistedState {
    if (typeof window === "undefined") {
      return cloneInitialState();
    }
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as PersistedState;
      }
    } catch {
      // Fallback to fresh seed if storage corrupted
    }
    return cloneInitialState();
  }

  private persist(): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors in private browsing
    }
  }

  private writeAdminLog(
    actorId: string,
    actionType: string,
    targetTable: string,
    targetId: string,
    details: string,
  ): void {
    this.state.adminLogs.unshift({
      logId: `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      actorId,
      actionType,
      targetTable,
      targetId,
      details,
      createdAt: new Date().toISOString(),
    });
  }

  private getPlatformFeePercent(): number {
    return Number(
      this.state.systemConfigs.find(
        (c) => c.configKey === "platform_fee_percent",
      )?.configValue ?? "12",
    );
  }

  private getMinWithdrawalUsd(): number {
    return Number(
      this.state.systemConfigs.find((c) => c.configKey === "min_withdrawal_usd")
        ?.configValue ?? "50",
    );
  }

  public resetDemoData(): void {
    this.state = cloneInitialState();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  public getSnapshot(): PersistedState {
    return this.state;
  }

  // =========================================================================
  // 1. IDENTITY & ACCESS (UC-01 -> UC-04, UC-31, UC-32)
  // =========================================================================

  async getUsers(): Promise<User[]> {
    return [...this.state.users];
  }

  async getArtistProfiles(): Promise<ArtistProfile[]> {
    return [...this.state.artistProfiles];
  }

  async updateProfile(
    userId: string,
    patch: {
      fullName?: string;
      username?: string;
      bio?: string;
      avatarUrl?: string | null;
      bannerUrl?: string | null;
    },
  ): Promise<User> {
    const user = this.state.users.find((u) => u.userId === userId);
    if (!user) throw new Error("User not found.");

    if (patch.username !== undefined) {
      const cleaned = patch.username.trim().toLowerCase();
      if (cleaned.length < 3) {
        throw new Error("Username must be at least 3 characters.");
      }
      const taken = this.state.users.some(
        (u) => u.userId !== userId && u.username.toLowerCase() === cleaned,
      );
      if (taken) {
        throw new Error("Username is already taken.");
      }
      user.username = cleaned;
    }

    const imageRule = /\.(png|jpe?g|webp)(\?.*)?$/i;
    if (patch.avatarUrl && !patch.avatarUrl.startsWith("/") && !imageRule.test(patch.avatarUrl)) {
      throw new Error("Avatar must be a valid JPG, PNG, or WebP image URL.");
    }
    if (patch.bannerUrl && !patch.bannerUrl.startsWith("/") && !imageRule.test(patch.bannerUrl)) {
      throw new Error("Banner must be a valid JPG, PNG, or WebP image URL.");
    }

    if (patch.fullName !== undefined && patch.fullName.trim().length >= 2) {
      user.fullName = patch.fullName.trim();
    }
    if (patch.bio !== undefined) {
      user.bio = patch.bio.trim();
    }
    if (patch.avatarUrl !== undefined) {
      user.avatarUrl = patch.avatarUrl;
    }
    if (patch.bannerUrl !== undefined) {
      user.bannerUrl = patch.bannerUrl;
    }

    this.persist();
    return { ...user };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = this.state.users.find((u) => u.userId === userId);
    if (!user) throw new Error("User not found.");
    if (!currentPassword.trim()) {
      throw new Error("Current password is required.");
    }
    if (!PASSWORD_RULE.test(newPassword)) {
      throw new Error(
        "New password must be at least 8 characters with uppercase, lowercase, and a number.",
      );
    }
    if (currentPassword === newPassword) {
      throw new Error("New password must differ from your current password.");
    }
  }

  async applyForArtist(
    userId: string,
    dto: {
      studioName: string;
      specialty: string;
      portfolioUrl: string;
      payoutInfo: string;
      taxInfo?: string | null;
      isAcceptingCommissions?: boolean;
      commissionBasePrice?: number | null;
      turnaroundDays?: number | null;
    },
  ): Promise<ArtistProfile> {
    const user = this.state.users.find((u) => u.userId === userId);
    if (!user) throw new Error("User not found.");

    if (!dto.portfolioUrl.trim() || !dto.payoutInfo.trim() || dto.studioName.trim().length < 2) {
      throw new Error(
        "Studio name, portfolio URL, and payout details are required.",
      );
    }
    if (!/^https?:\/\/.+\..+/i.test(dto.portfolioUrl.trim())) {
      throw new Error(
        "Portfolio URL must start with http:// or https:// and include a valid domain.",
      );
    }

    const existing = this.state.artistProfiles.find((p) => p.artistId === userId);
    if (existing) {
      if (existing.verificationStatus === "Approved") {
        throw new Error("Your account is already a verified Artist.");
      }
      if (existing.verificationStatus === "Pending") {
        throw new Error(
          "You already have an Artist application pending Admin review.",
        );
      }
      // Resubmit after rejection
      existing.studioName = dto.studioName.trim();
      existing.specialty = dto.specialty.trim();
      existing.portfolioUrl = dto.portfolioUrl.trim();
      existing.payoutInfo = dto.payoutInfo.trim();
      existing.taxInfo = dto.taxInfo?.trim() || null;
      existing.verificationStatus = "Pending";
      existing.rejectedReason = null;
      existing.isAcceptingCommissions = Boolean(dto.isAcceptingCommissions);
      existing.commissionBasePrice = dto.commissionBasePrice ?? null;
      existing.turnaroundDays = dto.turnaroundDays ?? null;
      this.persist();
      return { ...existing };
    }

    const profile: ArtistProfile = {
      artistId: userId,
      studioName: dto.studioName.trim(),
      specialty: dto.specialty.trim() || "Game Art & Assets",
      portfolioUrl: dto.portfolioUrl.trim(),
      payoutInfo: dto.payoutInfo.trim(),
      legalInfo: "Individual Creator",
      taxInfo: dto.taxInfo?.trim() || null,
      verificationStatus: "Pending",
      revenue: 0,
      pendingRevenue: 0,
      approvedAt: null,
      rejectedReason: null,
      isAcceptingCommissions: Boolean(dto.isAcceptingCommissions),
      commissionBasePrice: dto.commissionBasePrice ?? 120,
      turnaroundDays: dto.turnaroundDays ?? 7,
    };
    this.state.artistProfiles.unshift(profile);
    this.persist();
    return { ...profile };
  }

  async reviewArtistApplication(
    artistId: string,
    adminId: string,
    decision: "Approved" | "Rejected",
    reason?: string,
  ): Promise<ArtistProfile> {
    const profile = this.state.artistProfiles.find(
      (p) => p.artistId === artistId,
    );
    if (!profile) throw new Error("Artist application not found.");
    if (decision === "Rejected" && (!reason || reason.trim().length < 5)) {
      throw new Error(
        "Rejection reason (at least 5 characters) is required.",
      );
    }

    const now = new Date().toISOString();
    profile.verificationStatus = decision;
    if (decision === "Approved") {
      profile.approvedAt = now;
      profile.rejectedReason = null;
      const user = this.state.users.find((u) => u.userId === artistId);
      if (user && user.role === "Buyer") {
        user.role = "Artist";
      }
    } else {
      profile.rejectedReason = reason!.trim();
    }

    this.writeAdminLog(
      adminId,
      decision === "Approved" ? "APPROVE_ARTIST" : "REJECT_ARTIST",
      "ARTIST_PROFILE",
      artistId,
      decision === "Approved"
        ? `Approved artist application for "${profile.studioName}"`
        : `Rejected artist application for "${profile.studioName}": ${profile.rejectedReason}`,
    );
    this.persist();
    return { ...profile };
  }

  async updateUserAccountStatus(
    targetUserId: string,
    actorId: string,
    nextStatus: AccountStatus,
    note?: string,
  ): Promise<User> {
    const actor = this.state.users.find((u) => u.userId === actorId);
    const target = this.state.users.find((u) => u.userId === targetUserId);
    if (!actor || !target) throw new Error("Account not found.");

    if (
      actor.role === "Admin" &&
      (target.role === "Admin" || target.role === "SuperAdmin")
    ) {
      throw new Error(
        "Admins cannot modify Admin or SuperAdmin accounts.",
      );
    }

    if (
      target.role === "SuperAdmin" &&
      nextStatus !== "Active"
    ) {
      const otherActiveSuperAdmins = this.state.users.filter(
        (u) =>
          u.userId !== targetUserId &&
          u.role === "SuperAdmin" &&
          u.accountStatus === "Active",
      );
      if (otherActiveSuperAdmins.length === 0) {
        throw new Error(
          "At least one active SuperAdmin account must remain on the platform.",
        );
      }
    }

    const prev = target.accountStatus;
    target.accountStatus = nextStatus;
    this.writeAdminLog(
      actorId,
      "UPDATE_USER_STATUS",
      "USER",
      targetUserId,
      `Changed ${target.fullName} (@${target.username}) status ${prev} -> ${nextStatus}${note ? `: ${note}` : ""}`,
    );
    this.persist();
    return { ...target };
  }

  async createAdminStaff(
    actorId: string,
    dto: {
      fullName: string;
      username: string;
      email: string;
      role: "Admin" | "SuperAdmin";
    },
  ): Promise<User> {
    const actor = this.state.users.find((u) => u.userId === actorId);
    if (!actor || actor.role !== "SuperAdmin") {
      throw new Error("Only the Super Admin can create Admin staff accounts.");
    }
    if (
      dto.role === "SuperAdmin" &&
      this.state.users.some((u) => u.role === "SuperAdmin")
    ) {
      throw new Error(
        "Only one Super Admin account is permitted on the platform.",
      );
    }
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim().toLowerCase();
    if (
      this.state.users.some(
        (u) => u.email.toLowerCase() === email || u.username.toLowerCase() === username,
      )
    ) {
      throw new Error("Email or username already exists.");
    }

    const staff: User = {
      userId: `usr_staff_${Date.now().toString(36)}`,
      email,
      username,
      fullName: dto.fullName.trim(),
      role: dto.role,
      avatarUrl: null,
      bannerUrl: null,
      bio: `${dto.role} staff account provisioned via System Console.`,
      socialLinks: {},
      authProvider: "Local",
      accountStatus: "Active",
      createdAt: new Date().toISOString(),
    };
    this.state.users.unshift(staff);
    this.writeAdminLog(
      actorId,
      "CREATE_STAFF",
      "USER",
      staff.userId,
      `Created ${staff.role} staff account ${staff.fullName} (${staff.email})`,
    );
    this.persist();
    return { ...staff };
  }

  async updateUserRole(
    targetUserId: string,
    actorId: string,
    nextRole: UserRole,
  ): Promise<User> {
    const actor = this.state.users.find((u) => u.userId === actorId);
    const target = this.state.users.find((u) => u.userId === targetUserId);
    if (!actor || actor.role !== "SuperAdmin") {
      throw new Error("Only the Super Admin can change user roles.");
    }
    if (!target) throw new Error("User not found.");

    if (
      nextRole === "SuperAdmin" &&
      this.state.users.some(
        (u) => u.userId !== targetUserId && u.role === "SuperAdmin",
      )
    ) {
      throw new Error(
        "Only one Super Admin account is permitted on the platform.",
      );
    }

    if (target.role === "SuperAdmin" && nextRole !== "SuperAdmin") {
      const otherActiveSuperAdmins = this.state.users.filter(
        (u) =>
          u.userId !== targetUserId &&
          u.role === "SuperAdmin" &&
          u.accountStatus === "Active",
      );
      if (otherActiveSuperAdmins.length === 0) {
        throw new Error(
          "Cannot demote the last active SuperAdmin account.",
        );
      }
    }

    const prev = target.role;
    target.role = nextRole;
    this.writeAdminLog(
      actorId,
      "UPDATE_USER_ROLE",
      "USER",
      targetUserId,
      `Changed ${target.fullName} role from ${prev} to ${nextRole}`,
    );
    this.persist();
    return { ...target };
  }

  // =========================================================================
  // 2. ASSETS CATALOG & SNAPSHOTS (UC-05 -> UC-08)
  // =========================================================================

  async queryAssets(
    query: Partial<AssetQuery> = {},
  ): Promise<PaginatedResponse<Asset>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const sort = query.sort ?? "popular";

    let list = this.state.assets.filter(
      (a) => a.approvalStatus === "Approved" && a.saleStatus === "OnSale",
    );

    if (query.artistId) {
      list = list.filter((a) => a.artistId === query.artistId);
    }
    if (query.q && query.q.trim()) {
      const q = query.q.trim().toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.shortSummary.toLowerCase().includes(q) ||
          a.fileFormat.toLowerCase().includes(q),
      );
    }
    if (query.category) {
      const targetCat = this.state.categories.find(
        (c) => c.slug === query.category || c.categoryId === query.category,
      );
      if (targetCat) {
        const childIds = this.state.categories
          .filter((c) => c.parentId === targetCat.categoryId)
          .map((c) => c.categoryId);
        const allowed = new Set([targetCat.categoryId, ...childIds]);
        list = list.filter((a) => allowed.has(a.categoryId));
      }
    }
    if (query.tags && query.tags.length > 0) {
      const requested = new Set(query.tags);
      list = list.filter((a) => a.tagIds.some((t) => requested.has(t)));
    }
    if (query.format) {
      const fmt = query.format.toLowerCase();
      list = list.filter((a) => a.fileFormat.toLowerCase().includes(fmt));
    }
    if (query.engine) {
      list = list.filter((a) => a.engineCompatibility.includes(query.engine!));
    }
    if (query.freeOnly) {
      list = list.filter((a) => getEffectivePrice(a) === 0);
    }
    if (query.onSaleOnly) {
      list = list.filter((a) => a.price > 0 && a.discountPercent > 0);
    }
    if (query.priceMin !== undefined) {
      list = list.filter((a) => getEffectivePrice(a) >= query.priceMin!);
    }
    if (query.priceMax !== undefined) {
      list = list.filter((a) => getEffectivePrice(a) <= query.priceMax!);
    }
    if (query.minRating !== undefined) {
      list = list.filter((a) => a.ratingAvg >= query.minRating!);
    }

    list = [...list].sort((a, b) => {
      switch (sort) {
        case "newest":
          return b.createdAt.localeCompare(a.createdAt);
        case "rating":
          return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
        case "price_asc":
          return getEffectivePrice(a) - getEffectivePrice(b);
        case "price_desc":
          return getEffectivePrice(b) - getEffectivePrice(a);
        case "discount":
          return b.discountPercent - a.discountPercent;
        case "popular":
        default:
          return b.salesCount - a.salesCount || b.viewsCount - a.viewsCount;
      }
    });

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;

    return {
      items: list.slice(start, start + pageSize),
      total,
      page: safePage,
      pageSize,
      totalPages,
    };
  }

  async getAssetBySlug(slug: string): Promise<{
    asset: Asset;
    artist: User;
    artistProfile: ArtistProfile;
    versions: AssetVersion[];
    reviews: Review[];
  } | null> {
    const asset = this.state.assets.find(
      (a) => a.slug === slug || a.assetId === slug,
    );
    if (!asset) return null;
    const artist = this.state.users.find((u) => u.userId === asset.artistId);
    const artistProfile = this.state.artistProfiles.find(
      (p) => p.artistId === asset.artistId,
    );
    if (!artist || !artistProfile) return null;

    const versions = this.state.assetVersions
      .filter((v) => v.assetId === asset.assetId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const reviews = this.state.reviews
      .filter((r) => r.assetId === asset.assetId && r.status === "Visible")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { asset, artist, artistProfile, versions, reviews };
  }

  async createAsset(artistId: string, dto: CreateAssetDto): Promise<Asset> {
    const now = new Date().toISOString();
    const assetId = `ast_${Date.now().toString(36)}`;
    const slug = `${slugify(dto.title)}-${assetId.slice(-4)}`;

    const asset: Asset = {
      assetId,
      artistId,
      categoryId: dto.categoryId,
      title: dto.title.trim(),
      slug,
      shortSummary: dto.shortSummary.trim(),
      description: dto.description.trim(),
      usageGuide: dto.usageGuide.trim(),
      price: dto.price,
      discountPercent: dto.discountPercent,
      thumbnailUrl: dto.thumbnailUrl,
      previewUrl: dto.previewUrl,
      previewMediaType: "image",
      gallery: [
        {
          id: `${assetId}_img_1`,
          type: "image",
          url: dto.thumbnailUrl,
          label: "Cover",
        },
      ],
      fileFormat: dto.fileFormat,
      fileSizeBytes: 12_500_000,
      engineCompatibility: dto.engineCompatibility,
      license: "Standard Commercial License",
      approvalStatus: dto.submitForReview ? "Pending" : "Draft",
      rejectionReason: null,
      saleStatus: "Hidden",
      tagIds: dto.tagIds,
      ratingAvg: 0,
      ratingCount: 0,
      viewsCount: 0,
      salesCount: 0,
      latestVersion: "1.0.0",
      createdAt: now,
      updatedAt: now,
    };

    this.state.assets.unshift(asset);
    this.state.assetVersions.unshift({
      versionId: `ver_${assetId}_1_0_0`,
      assetId,
      versionNumber: "1.0.0",
      fileUrl: `/api/v1/library/${assetId}/download?version=1.0.0`,
      fileChecksum: `sha256:${assetId}initial0001`,
      fileSizeBytes: asset.fileSizeBytes,
      changelog: "Initial release submitted for moderation.",
      isDefault: true,
      createdAt: now,
    });
    this.persist();
    return asset;
  }

  async updateAsset(
    assetId: string,
    artistId: string,
    patch: {
      title?: string;
      shortSummary?: string;
      description?: string;
      usageGuide?: string;
      price?: number;
      discountPercent?: number;
      saleStatus?: AssetSaleStatus;
      resubmitForReview?: boolean;
    },
  ): Promise<Asset> {
    const asset = this.state.assets.find((a) => a.assetId === assetId);
    if (!asset) throw new Error("Asset not found.");
    if (asset.artistId !== artistId) {
      throw new Error("You can only edit your own assets.");
    }

    if (patch.title !== undefined && patch.title.trim().length >= 3) {
      asset.title = patch.title.trim();
    }
    if (patch.shortSummary !== undefined) {
      asset.shortSummary = patch.shortSummary.trim();
    }
    if (patch.description !== undefined) {
      asset.description = patch.description.trim();
    }
    if (patch.usageGuide !== undefined) {
      asset.usageGuide = patch.usageGuide.trim();
    }
    if (patch.price !== undefined && patch.price >= 0) {
      asset.price = patch.price;
    }
    if (
      patch.discountPercent !== undefined &&
      patch.discountPercent >= 0 &&
      patch.discountPercent <= 100
    ) {
      asset.discountPercent = patch.discountPercent;
    }
    if (patch.saleStatus !== undefined) {
      if (patch.saleStatus === "OnSale" && asset.approvalStatus !== "Approved") {
        throw new Error(
          "Only Admin-approved assets can be set to OnSale.",
        );
      }
      // BR06-2: Setting Hidden/Discontinued preserves existing Buyer library records untouched
      asset.saleStatus = patch.saleStatus;
    }
    if (patch.resubmitForReview && (asset.approvalStatus === "Rejected" || asset.approvalStatus === "Draft")) {
      asset.approvalStatus = "Pending";
      asset.rejectionReason = null;
      asset.saleStatus = "Hidden";
    }

    asset.updatedAt = new Date().toISOString();
    this.persist();
    return { ...asset };
  }

  async publishAssetVersion(
    assetId: string,
    artistId: string,
    dto: { versionNumber: string; changelog: string; fileSizeBytes: number },
  ): Promise<AssetVersion> {
    const asset = this.state.assets.find((a) => a.assetId === assetId);
    if (!asset) throw new Error("Asset not found.");
    if (asset.artistId !== artistId) {
      throw new Error("Only the owning artist can publish snapshots.");
    }

    const verNum = dto.versionNumber.trim().replace(/^v/i, "");
    if (!/^\d+\.\d+\.\d+$/.test(verNum)) {
      throw new Error("Version must follow semantic format (e.g. 1.3.0).");
    }

    const existingVersions = this.state.assetVersions.filter(
      (v) => v.assetId === assetId,
    );
    if (existingVersions.some((v) => v.versionNumber === verNum)) {
      throw new Error(`Snapshot version v${verNum} already exists.`);
    }
    if (compareSemver(verNum, asset.latestVersion) <= 0) {
      throw new Error(
        `New snapshot v${verNum} must be strictly greater than current v${asset.latestVersion}.`,
      );
    }

    for (const v of existingVersions) {
      v.isDefault = false;
    }

    const now = new Date().toISOString();
    const version: AssetVersion = {
      versionId: `ver_${assetId}_${verNum.replace(/\./g, "_")}`,
      assetId,
      versionNumber: verNum,
      fileUrl: `/api/v1/library/${assetId}/download?version=${verNum}`,
      fileChecksum: `sha256:${Date.now().toString(16)}${verNum.replace(/\./g, "")}`,
      fileSizeBytes: Math.max(100_000, dto.fileSizeBytes),
      changelog: dto.changelog.trim() || "Maintenance update.",
      isDefault: true,
      createdAt: now,
    };

    this.state.assetVersions.unshift(version);
    asset.latestVersion = verNum;
    asset.fileSizeBytes = version.fileSizeBytes;
    asset.updatedAt = now;
    this.persist();
    return { ...version };
  }

  async deleteAssetVersion(
    assetId: string,
    versionId: string,
    artistId: string,
  ): Promise<void> {
    const asset = this.state.assets.find((a) => a.assetId === assetId);
    if (!asset || asset.artistId !== artistId) {
      throw new Error("Asset not found or unauthorized.");
    }
    const ver = this.state.assetVersions.find(
      (v) => v.versionId === versionId && v.assetId === assetId,
    );
    if (!ver) throw new Error("Snapshot version not found.");
    if (ver.isDefault) {
      throw new Error("Cannot delete the active default snapshot.");
    }
    const hasOwners =
      asset.salesCount > 0 ||
      this.state.libraryAssets.some((l) => l.assetId === assetId);
    if (hasOwners) {
      throw new Error(
        "Published snapshots for purchased assets are immutable and cannot be physically deleted.",
      );
    }
    this.state.assetVersions = this.state.assetVersions.filter(
      (v) => v.versionId !== versionId,
    );
    this.persist();
  }

  async reviewAssetModeration(
    assetId: string,
    adminId: string,
    decision: "Approved" | "Rejected",
    reason?: string,
  ): Promise<Asset> {
    const asset = this.state.assets.find((a) => a.assetId === assetId);
    if (!asset) throw new Error("Asset not found.");
    if (decision === "Rejected" && (!reason || reason.trim().length < 5)) {
      throw new Error(
        "A clear rejection reason (5+ characters) is mandatory.",
      );
    }

    const now = new Date().toISOString();
    asset.approvalStatus = decision;
    asset.saleStatus = decision === "Approved" ? "OnSale" : "Hidden";
    asset.rejectionReason = decision === "Rejected" ? reason!.trim() : null;
    asset.updatedAt = now;

    this.writeAdminLog(
      adminId,
      decision === "Approved" ? "APPROVE_ASSET" : "REJECT_ASSET",
      "ASSET",
      assetId,
      decision === "Approved"
        ? `Approved asset "${asset.title}"`
        : `Rejected asset "${asset.title}": ${asset.rejectionReason}`,
    );
    this.persist();
    return asset;
  }

  // =========================================================================
  // 3. DISCOVERY, WISHLIST & OWNED LIBRARY (UC-09 -> UC-11)
  // =========================================================================

  async getWishlist(userId: string): Promise<WishlistItem[]> {
    return this.state.wishlistItems.filter((w) => w.userId === userId);
  }

  async toggleWishlist(userId: string, assetId: string): Promise<boolean> {
    const idx = this.state.wishlistItems.findIndex(
      (w) => w.userId === userId && w.assetId === assetId,
    );
    if (idx >= 0) {
      this.state.wishlistItems.splice(idx, 1);
      this.persist();
      return false;
    }
    this.state.wishlistItems.unshift({
      wishlistId: `wl_${Date.now().toString(36)}`,
      userId,
      assetId,
      addedAt: new Date().toISOString(),
    });
    this.persist();
    return true;
  }

  async getLibrary(userId: string): Promise<LibraryAsset[]> {
    return this.state.libraryAssets.filter((l) => l.userId === userId);
  }

  async recordLibraryDownload(
    userId: string,
    assetId: string,
    versionNumber: string,
  ): Promise<{ downloadUrl: string; libraryItem: LibraryAsset }> {
    const item = this.state.libraryAssets.find(
      (l) => l.userId === userId && l.assetId === assetId,
    );
    if (!item) {
      throw new Error("You do not own this asset in your library.");
    }
    item.downloadCount += 1;
    item.lastDownloadedVersion = versionNumber;
    this.persist();
    return {
      downloadUrl: `/api/v1/library/${assetId}/download?version=${encodeURIComponent(versionNumber)}&sig=presigned_${Date.now().toString(36)}`,
      libraryItem: { ...item },
    };
  }

  // =========================================================================
  // 4. COMMISSIONS & ESCROW LIFECYCLE (UC-12 -> UC-14)
  // =========================================================================

  async getCommissions(userId: string, role: User["role"]): Promise<Commission[]> {
    if (role === "Admin" || role === "SuperAdmin") {
      return [...this.state.commissions];
    }
    return this.state.commissions.filter(
      (c) => c.buyerId === userId || c.artistId === userId,
    );
  }

  async createCommission(
    buyerId: string,
    dto: CreateCommissionDto,
  ): Promise<Commission> {
    if (buyerId === dto.artistId) {
      throw new Error("Cannot commission yourself.");
    }
    const artistProfile = this.state.artistProfiles.find(
      (p) => p.artistId === dto.artistId,
    );
    if (
      !artistProfile ||
      artistProfile.verificationStatus !== "Approved" ||
      !artistProfile.isAcceptingCommissions
    ) {
      throw new Error(
        "This artist is either not verified or not currently accepting commissions.",
      );
    }
    const now = new Date().toISOString();
    const commissionId = `com_${Date.now().toString(36)}`;
    const commission: Commission = {
      commissionId,
      buyerId,
      artistId: dto.artistId,
      title: dto.title,
      requirements: dto.requirements,
      agreedTerms: null,
      budget: dto.budget,
      depositAmount: Number((dto.budget * 0.4).toFixed(2)),
      progressStatus: "Requested",
      deadline: dto.deadline,
      revisionLimit: 2,
      referenceUrls: dto.referenceUrls,
      demoUrl: null,
      deliverableUrl: null,
      rejectReason: null,
      acceptedAt: null,
      completedAt: null,
      createdAt: now,
      events: [
        {
          eventId: `cev_${Date.now().toString(36)}`,
          commissionId,
          actorId: buyerId,
          eventType: "Created",
          note: `Submitted commission request "${dto.title}" (Budget: $${dto.budget}).`,
          attachmentUrl: null,
          createdAt: now,
        },
      ],
    };
    this.state.commissions.unshift(commission);
    this.persist();
    return commission;
  }

  async artistRespondCommission(
    commissionId: string,
    artistId: string,
    decision: "Accept" | "Reject",
    payload: {
      agreedTerms?: string;
      budget?: number;
      revisionLimit?: number;
      rejectReason?: string;
    },
  ): Promise<Commission> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || com.artistId !== artistId) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (com.progressStatus !== "Requested" && com.progressStatus !== "Negotiating") {
      throw new Error("Commission is no longer awaiting initial response.");
    }

    const now = new Date().toISOString();
    if (decision === "Reject") {
      if (!payload.rejectReason || payload.rejectReason.trim().length < 5) {
        throw new Error("Provide a rejection reason (5+ characters).");
      }
      com.progressStatus = "Rejected";
      com.rejectReason = payload.rejectReason.trim();
      com.events.push({
        eventId: `cev_${Date.now().toString(36)}`,
        commissionId,
        actorId: artistId,
        eventType: "Rejected",
        note: `Studio declined brief: ${com.rejectReason}`,
        attachmentUrl: null,
        createdAt: now,
      });
    } else {
      const nextBudget = payload.budget && payload.budget > 0 ? payload.budget : com.budget;
      com.budget = nextBudget;
      com.depositAmount = Number((nextBudget * 0.4).toFixed(2));
      com.revisionLimit = payload.revisionLimit ?? com.revisionLimit;
      com.agreedTerms =
        payload.agreedTerms?.trim() ||
        `Budget $${nextBudget} (40% escrow deposit $${com.depositAmount}). Up to ${com.revisionLimit} demo revision rounds.`;
      com.progressStatus = "AwaitingDeposit";
      com.acceptedAt = now;
      com.events.push({
        eventId: `cev_${Date.now().toString(36)}`,
        commissionId,
        actorId: artistId,
        eventType: "TermsProposed",
        note: `Accepted brief & locked terms ($${com.budget}, deposit $${com.depositAmount}, ${com.revisionLimit} revisions).`,
        attachmentUrl: null,
        createdAt: now,
      });
    }

    this.persist();
    return { ...com };
  }

  async buyerPayCommissionDeposit(
    commissionId: string,
    buyerId: string,
    paymentMethod: PaymentMethod,
  ): Promise<{ commission: Commission; invoice: Invoice }> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || com.buyerId !== buyerId) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (com.progressStatus !== "AwaitingDeposit") {
      throw new Error("Commission is not awaiting escrow deposit.");
    }

    const now = new Date().toISOString();
    const feePct = this.getPlatformFeePercent();
    const txnId = `txn_${Date.now().toString(36)}`;
    const invoiceId = `inv_${Date.now().toString(36)}`;

    const txn: Transaction = {
      transactionId: txnId,
      userId: buyerId,
      orderId: null,
      commissionId,
      type: "Deposit",
      amount: com.depositAmount,
      platformFee: Number(((com.depositAmount * feePct) / 100).toFixed(2)),
      paymentGateway: paymentMethod,
      gatewayRef: `escrow_dep_${Date.now().toString(36)}`,
      status: "Succeeded",
      isSuspicious: false,
      flagReason: null,
      createdAt: now,
    };

    const invoice: Invoice = {
      invoiceId,
      invoiceNumber: `INV-NS-2026-${String(this.state.invoices.length + 1).padStart(4, "0")}`,
      invoiceType: "CommissionDeposit",
      buyerId,
      orderId: null,
      commissionId,
      transactionId: txnId,
      subtotalAmount: com.depositAmount,
      discountAmount: 0,
      totalAmount: com.depositAmount,
      issuedAt: now,
      pdfUrl: `/api/v1/invoices/${invoiceId}/pdf`,
      status: "Paid",
      statusReason: null,
    };

    com.progressStatus = "InProgress";
    com.events.push({
      eventId: `cev_${Date.now().toString(36)}`,
      commissionId,
      actorId: buyerId,
      eventType: "DepositPaid",
      note: `Paid 40% escrow deposit ($${com.depositAmount.toFixed(2)}) via ${paymentMethod}. Production unlocked.`,
      attachmentUrl: null,
      createdAt: now,
    });

    this.state.transactions.unshift(txn);
    this.state.invoices.unshift(invoice);
    this.persist();
    return { commission: { ...com }, invoice };
  }

  async artistUploadCommissionDemo(
    commissionId: string,
    artistId: string,
    dto: { demoUrl: string; note: string },
  ): Promise<Commission> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || com.artistId !== artistId) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (com.progressStatus !== "InProgress" && com.progressStatus !== "DemoSubmitted") {
      throw new Error(
        "Escrow deposit must be completed before uploading WIP demos.",
      );
    }

    const now = new Date().toISOString();
    com.demoUrl = dto.demoUrl.trim() || "/seed/thumbs/ast_001.webp";
    com.progressStatus = "DemoSubmitted";
    com.events.push({
      eventId: `cev_${Date.now().toString(36)}`,
      commissionId,
      actorId: artistId,
      eventType: "DemoUploaded",
      note: dto.note.trim() || "Uploaded milestone WIP demo for review.",
      attachmentUrl: com.demoUrl,
      createdAt: now,
    });
    this.persist();
    return { ...com };
  }

  async buyerRequestCommissionRevision(
    commissionId: string,
    buyerId: string,
    feedback: string,
  ): Promise<Commission> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || com.buyerId !== buyerId) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (com.progressStatus !== "DemoSubmitted" && com.progressStatus !== "Delivered") {
      throw new Error("Revisions can only be requested on submitted demos or deliveries.");
    }
    const usedRevisions = com.events.filter(
      (e) => e.eventType === "RevisionRequested",
    ).length;
    if (usedRevisions >= com.revisionLimit) {
      throw new Error(
        `Revision limit reached (${usedRevisions}/${com.revisionLimit} rounds used).`,
      );
    }
    if (feedback.trim().length < 5) {
      throw new Error("Please describe the requested changes clearly.");
    }

    const now = new Date().toISOString();
    com.progressStatus = "InProgress";
    com.events.push({
      eventId: `cev_${Date.now().toString(36)}`,
      commissionId,
      actorId: buyerId,
      eventType: "RevisionRequested",
      note: `Revision round ${usedRevisions + 1}/${com.revisionLimit}: ${feedback.trim()}`,
      attachmentUrl: null,
      createdAt: now,
    });
    this.persist();
    return { ...com };
  }

  async artistDeliverCommission(
    commissionId: string,
    artistId: string,
    dto: { deliverableUrl: string; note: string },
  ): Promise<Commission> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || com.artistId !== artistId) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (com.progressStatus !== "InProgress" && com.progressStatus !== "DemoSubmitted") {
      throw new Error("Commission must be InProgress or DemoSubmitted to deliver final files.");
    }

    const now = new Date().toISOString();
    com.deliverableUrl =
      dto.deliverableUrl.trim() || `/api/v1/commissions/${commissionId}/deliverable.zip`;
    com.progressStatus = "Delivered";
    com.events.push({
      eventId: `cev_${Date.now().toString(36)}`,
      commissionId,
      actorId: artistId,
      eventType: "Delivered",
      note: dto.note.trim() || "Uploaded final production source archive for acceptance.",
      attachmentUrl: com.deliverableUrl,
      createdAt: now,
    });
    this.persist();
    return { ...com };
  }

  async buyerApproveAndCompleteCommission(
    commissionId: string,
    buyerId: string,
    paymentMethod: PaymentMethod,
  ): Promise<{ commission: Commission; invoice: Invoice }> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || com.buyerId !== buyerId) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (com.progressStatus !== "Delivered" && com.progressStatus !== "DemoSubmitted") {
      throw new Error("Commission is not ready for final acceptance.");
    }

    const now = new Date().toISOString();
    const balance = Math.max(
      0,
      Number((com.budget - com.depositAmount).toFixed(2)),
    );
    const feePct = this.getPlatformFeePercent();
    const txnId = `txn_${Date.now().toString(36)}`;
    const invoiceId = `inv_${Date.now().toString(36)}`;
    const fee = Number(((balance * feePct) / 100).toFixed(2));

    const txn: Transaction = {
      transactionId: txnId,
      userId: buyerId,
      orderId: null,
      commissionId,
      type: "FinalPayment",
      amount: balance,
      platformFee: fee,
      paymentGateway: paymentMethod,
      gatewayRef: `escrow_fin_${Date.now().toString(36)}`,
      status: "Succeeded",
      isSuspicious: false,
      flagReason: null,
      createdAt: now,
    };

    const invoice: Invoice = {
      invoiceId,
      invoiceNumber: `INV-NS-2026-${String(this.state.invoices.length + 1).padStart(4, "0")}`,
      invoiceType: "CommissionFinal",
      buyerId,
      orderId: null,
      commissionId,
      transactionId: txnId,
      subtotalAmount: balance,
      discountAmount: 0,
      totalAmount: balance,
      issuedAt: now,
      pdfUrl: `/api/v1/invoices/${invoiceId}/pdf`,
      status: "Paid",
      statusReason: null,
    };

    com.progressStatus = "Completed";
    com.completedAt = now;
    if (!com.deliverableUrl) {
      com.deliverableUrl = `/api/v1/commissions/${commissionId}/deliverable.zip`;
    }
    com.events.push({
      eventId: `cev_${Date.now().toString(36)}`,
      commissionId,
      actorId: buyerId,
      eventType: "FinalPaid",
      note: `Accepted deliverables & settled final balance ($${balance.toFixed(2)}) via ${paymentMethod}.`,
      attachmentUrl: com.deliverableUrl,
      createdAt: now,
    });

    // Credit artist net payout (full budget minus platform fee)
    const artistProfile = this.state.artistProfiles.find(
      (p) => p.artistId === com.artistId,
    );
    if (artistProfile) {
      const totalNet = Number((com.budget * (1 - feePct / 100)).toFixed(2));
      artistProfile.revenue = Number((artistProfile.revenue + totalNet).toFixed(2));
    }

    this.state.transactions.unshift(txn);
    this.state.invoices.unshift(invoice);
    this.persist();
    return { commission: { ...com }, invoice };
  }

  async openCommissionDispute(
    commissionId: string,
    actorId: string,
    reason: string,
  ): Promise<{ commission: Commission; report: Report }> {
    const com = this.state.commissions.find(
      (c) => c.commissionId === commissionId,
    );
    if (!com || (com.buyerId !== actorId && com.artistId !== actorId)) {
      throw new Error("Commission not found or unauthorized.");
    }
    if (reason.trim().length < 10) {
      throw new Error("Dispute reason must be at least 10 characters.");
    }

    const now = new Date().toISOString();
    com.progressStatus = "Disputed";
    com.events.push({
      eventId: `cev_${Date.now().toString(36)}`,
      commissionId,
      actorId,
      eventType: "Disputed",
      note: `Dispute opened: ${reason.trim()}`,
      attachmentUrl: null,
      createdAt: now,
    });

    const report = await this.createReport(actorId, {
      targetType: "Commission",
      targetId: commissionId,
      title: `Commission dispute: ${com.title}`,
      reason: reason.trim(),
      evidenceUrl: com.demoUrl,
      priority: "High",
    });

    this.persist();
    return { commission: { ...com }, report };
  }

  // =========================================================================
  // 5. CART & ORDERS (UC-15 -> UC-16)
  // =========================================================================

  async getCart(userId: string): Promise<CartItem[]> {
    return this.state.cartItems.filter((c) => c.userId === userId);
  }

  async addToCart(userId: string, assetId: string): Promise<CartItem[]> {
    const owned = this.state.libraryAssets.some(
      (l) => l.userId === userId && l.assetId === assetId,
    );
    const asset = this.state.assets.find((a) => a.assetId === assetId);
    if (!asset || owned || asset.artistId === userId) {
      return this.getCart(userId);
    }
    const exists = this.state.cartItems.some(
      (c) => c.userId === userId && c.assetId === assetId,
    );
    if (!exists) {
      this.state.cartItems.unshift({
        cartItemId: `ci_${Date.now().toString(36)}`,
        userId,
        assetId,
        quantity: 1,
        selectedForBuylist: true,
        addedAt: new Date().toISOString(),
      });
      this.persist();
    }
    return this.getCart(userId);
  }

  async removeFromCart(userId: string, assetId: string): Promise<CartItem[]> {
    this.state.cartItems = this.state.cartItems.filter(
      (c) => !(c.userId === userId && c.assetId === assetId),
    );
    this.persist();
    return this.getCart(userId);
  }

  async validateVoucher(dto: ValidateVoucherDto): Promise<{
    valid: boolean;
    discountAmount: number;
    voucher?: Voucher;
    reason?: string;
  }> {
    const code = dto.code.trim().toUpperCase();
    const voucher = this.state.vouchers.find((v) => v.code.toUpperCase() === code);
    if (!voucher) {
      return { valid: false, discountAmount: 0, reason: "Voucher code not found." };
    }
    const now = Date.now();
    if (!voucher.isActive || now > Date.parse(voucher.validTo)) {
      return {
        valid: false,
        discountAmount: 0,
        reason: "This voucher has expired or been disabled.",
      };
    }
    if (voucher.usedCount >= voucher.maxUses) {
      return {
        valid: false,
        discountAmount: 0,
        reason: "This voucher has reached its redemption limit.",
      };
    }
    if (dto.subtotal < voucher.minOrderValue) {
      return {
        valid: false,
        discountAmount: 0,
        reason: `Minimum order of $${voucher.minOrderValue.toFixed(2)} required for this code.`,
      };
    }
    if (
      voucher.scopeType === "Category" &&
      voucher.scopeTargets.length > 0
    ) {
      const allowed = new Set(voucher.scopeTargets);
      for (const cat of this.state.categories) {
        if (cat.parentId && allowed.has(cat.parentId)) {
          allowed.add(cat.categoryId);
        }
      }
      const hasMatchingCat = dto.categoryIds.some((cid) => allowed.has(cid));
      if (!hasMatchingCat) {
        const names = this.state.categories
          .filter((c) => voucher.scopeTargets.includes(c.categoryId))
          .map((c) => c.name);
        return {
          valid: false,
          discountAmount: 0,
          reason: `This code applies only to: ${names.join(", ")}.`,
        };
      }
    }
    if (
      voucher.scopeType === "PaymentMethod" &&
      dto.paymentMethod &&
      !voucher.scopeTargets.includes(dto.paymentMethod)
    ) {
      return {
        valid: false,
        discountAmount: 0,
        reason: `This code applies only to ${voucher.scopeTargets.join(", ")} payments.`,
      };
    }
    const discountAmount =
      voucher.discountType === "Percentage"
        ? Number(((dto.subtotal * voucher.discountValue) / 100).toFixed(2))
        : Math.min(dto.subtotal, voucher.discountValue);

    return { valid: true, discountAmount, voucher };
  }

  async createOrder(
    buyerId: string,
    dto: CreateOrderDto,
  ): Promise<{ order: Order; invoice: Invoice }> {
    const selectedAssets = this.state.assets.filter((a) =>
      dto.assetIds.includes(a.assetId),
    );
    if (selectedAssets.length === 0) {
      throw new Error("No valid assets selected for purchase.");
    }

    const subtotal = Number(
      selectedAssets.reduce((sum, a) => sum + getEffectivePrice(a), 0).toFixed(2),
    );

    let discountAmount = 0;
    let voucherId: string | null = null;
    let voucherCodeSnapshot: string | null = null;
    if (dto.voucherCode) {
      const check = await this.validateVoucher({
        code: dto.voucherCode,
        subtotal,
        categoryIds: selectedAssets.map((a) => a.categoryId),
        paymentMethod: dto.paymentMethod,
      });
      if (check.valid && check.voucher) {
        discountAmount = check.discountAmount;
        voucherId = check.voucher.voucherId;
        voucherCodeSnapshot = check.voucher.code;
        check.voucher.usedCount += 1;
      }
    }

    const totalAmount = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));
    const now = new Date().toISOString();
    const orderId = `ord_${Date.now().toString(36)}`;
    const txnId = `txn_${Date.now().toString(36)}`;
    const invoiceId = `inv_${Date.now().toString(36)}`;
    const feePct = this.getPlatformFeePercent();

    const order: Order = {
      orderId,
      buyerId,
      voucherId,
      voucherCodeSnapshot,
      subtotalAmount: subtotal,
      discountAmount,
      totalAmount,
      paymentMethod: totalAmount === 0 ? "Free" : dto.paymentMethod,
      status: "Paid",
      items: selectedAssets.map((a, idx) => ({
        orderItemId: `oi_${orderId}_${idx + 1}`,
        orderId,
        assetId: a.assetId,
        assetTitleSnapshot: a.title,
        versionNumberSnapshot: a.latestVersion,
        unitPrice: getEffectivePrice(a),
        quantity: 1,
      })),
      createdAt: now,
    };

    const txn: Transaction = {
      transactionId: txnId,
      userId: buyerId,
      orderId,
      commissionId: null,
      type: "Purchase",
      amount: totalAmount,
      platformFee: Number(((totalAmount * feePct) / 100).toFixed(2)),
      paymentGateway: order.paymentMethod,
      gatewayRef: `demo_${dto.idempotencyKey.slice(0, 12)}`,
      status: "Succeeded",
      isSuspicious: false,
      flagReason: null,
      createdAt: now,
    };

    const invoice: Invoice = {
      invoiceId,
      invoiceNumber: `INV-NS-2026-${String(this.state.invoices.length + 1).padStart(4, "0")}`,
      invoiceType: "AssetOrder",
      buyerId,
      orderId,
      commissionId: null,
      transactionId: txnId,
      subtotalAmount: subtotal,
      discountAmount,
      totalAmount,
      issuedAt: now,
      pdfUrl: `/api/v1/invoices/${invoiceId}/pdf`,
      status: "Paid",
      statusReason: null,
    };

    this.state.orders.unshift(order);
    this.state.transactions.unshift(txn);
    this.state.invoices.unshift(invoice);

    for (const a of selectedAssets) {
      if (!this.state.libraryAssets.some((l) => l.userId === buyerId && l.assetId === a.assetId)) {
        this.state.libraryAssets.unshift({
          libraryId: `lib_${Date.now().toString(36)}_${a.assetId}`,
          userId: buyerId,
          assetId: a.assetId,
          orderId,
          purchasedAt: now,
          downloadCount: 0,
          lastDownloadedVersion: null,
        });
      }
      a.salesCount += 1;
      const artistProfile = this.state.artistProfiles.find(
        (p) => p.artistId === a.artistId,
      );
      if (artistProfile) {
        const net = Number((getEffectivePrice(a) * (1 - feePct / 100)).toFixed(2));
        artistProfile.revenue = Number((artistProfile.revenue + net).toFixed(2));
      }
    }

    this.state.cartItems = this.state.cartItems.filter(
      (c) => !(c.userId === buyerId && dto.assetIds.includes(c.assetId)),
    );
    this.persist();
    return { order, invoice };
  }

  // =========================================================================
  // 6. FINANCE, WITHDRAWALS & REFUNDS (UC-17 -> UC-19, UC-23)
  // =========================================================================

  async getTransactions(userId?: string): Promise<Transaction[]> {
    if (!userId) return [...this.state.transactions];
    return this.state.transactions.filter((t) => t.userId === userId);
  }

  async getWithdrawals(artistId?: string): Promise<WithdrawalRequest[]> {
    if (!artistId) return [...this.state.withdrawalRequests];
    return this.state.withdrawalRequests.filter((w) => w.artistId === artistId);
  }

  async createWithdrawalRequest(
    artistId: string,
    dto: { amount: number; payoutDestination: string },
  ): Promise<WithdrawalRequest> {
    const profile = this.state.artistProfiles.find(
      (p) => p.artistId === artistId,
    );
    if (!profile || profile.verificationStatus !== "Approved") {
      throw new Error("Only verified artists can request payouts.");
    }
    const minUsd = this.getMinWithdrawalUsd();
    if (dto.amount < minUsd) {
      throw new Error(
        `Minimum withdrawal amount is $${minUsd.toFixed(2)}.`,
      );
    }
    if (dto.amount > profile.revenue) {
      throw new Error(
        `Requested amount ($${dto.amount.toFixed(2)}) exceeds available balance ($${profile.revenue.toFixed(2)}).`,
      );
    }

    profile.revenue = Number((profile.revenue - dto.amount).toFixed(2));
    profile.pendingRevenue = Number((profile.pendingRevenue + dto.amount).toFixed(2));

    const req: WithdrawalRequest = {
      withdrawalId: `wd_${Date.now().toString(36)}`,
      artistId,
      amount: Number(dto.amount.toFixed(2)),
      payoutDestination: dto.payoutDestination.trim() || profile.payoutInfo,
      status: "Pending",
      reviewedBy: null,
      reviewNote: null,
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };
    this.state.withdrawalRequests.unshift(req);
    this.persist();
    return { ...req };
  }

  async reviewWithdrawalRequest(
    withdrawalId: string,
    adminId: string,
    decision: "Disbursed" | "Rejected",
    note?: string,
  ): Promise<WithdrawalRequest> {
    const req = this.state.withdrawalRequests.find(
      (w) => w.withdrawalId === withdrawalId,
    );
    if (!req) throw new Error("Withdrawal request not found.");
    if (req.status !== "Pending" && req.status !== "Approved") {
      throw new Error("Withdrawal request has already been processed.");
    }

    const profile = this.state.artistProfiles.find(
      (p) => p.artistId === req.artistId,
    );

    if (decision === "Disbursed") {
      const hasFrozenFlagged = this.state.transactions.some(
        (t) =>
          t.userId === req.artistId &&
          (t.isSuspicious || t.status === "Frozen"),
      );
      if (hasFrozenFlagged) {
        throw new Error(
          "Cannot disburse payout while artist has flagged or frozen suspicious transactions.",
        );
      }
      if (profile) {
        profile.pendingRevenue = Math.max(
          0,
          Number((profile.pendingRevenue - req.amount).toFixed(2)),
        );
      }
      this.state.transactions.unshift({
        transactionId: `txn_${Date.now().toString(36)}`,
        userId: req.artistId,
        orderId: null,
        commissionId: null,
        type: "Withdrawal",
        amount: req.amount,
        platformFee: 0,
        paymentGateway: "Stripe",
        gatewayRef: `po_${Date.now().toString(36)}`,
        status: "Succeeded",
        isSuspicious: false,
        flagReason: null,
        createdAt: new Date().toISOString(),
      });
    } else if (profile) {
      profile.pendingRevenue = Math.max(
        0,
        Number((profile.pendingRevenue - req.amount).toFixed(2)),
      );
      profile.revenue = Number((profile.revenue + req.amount).toFixed(2));
    }

    req.status = decision;
    req.reviewedBy = adminId;
    req.reviewNote = note?.trim() || (decision === "Disbursed" ? "Disbursed via Stripe Connect." : "Rejected by Admin.");
    req.reviewedAt = new Date().toISOString();

    this.writeAdminLog(
      adminId,
      decision === "Disbursed" ? "DISBURSE_WITHDRAWAL" : "REJECT_WITHDRAWAL",
      "WITHDRAWAL_REQUEST",
      withdrawalId,
      `${decision} withdrawal of $${req.amount.toFixed(2)} for ${profile?.studioName ?? req.artistId}: ${req.reviewNote}`,
    );
    this.persist();
    return { ...req };
  }

  async toggleTransactionSuspicious(
    transactionId: string,
    adminId: string,
    isSuspicious: boolean,
    reason?: string,
  ): Promise<Transaction> {
    const txn = this.state.transactions.find(
      (t) => t.transactionId === transactionId,
    );
    if (!txn) throw new Error("Transaction not found.");

    txn.isSuspicious = isSuspicious;
    txn.status = isSuspicious ? "Frozen" : "Succeeded";
    txn.flagReason = isSuspicious
      ? reason?.trim() || "Flagged by Admin risk review."
      : null;

    this.writeAdminLog(
      adminId,
      isSuspicious ? "FLAG_SUSPICIOUS_TXN" : "CLEAR_SUSPICIOUS_TXN",
      "TRANSACTION",
      transactionId,
      isSuspicious
        ? `Flagged and froze transaction ${transactionId}: ${txn.flagReason}`
        : `Cleared suspicious flag on transaction ${transactionId}`,
    );
    this.persist();
    return { ...txn };
  }

  async refundTransaction(
    transactionId: string,
    adminId: string,
    reason: string,
  ): Promise<{ refundTxn: Transaction; updatedInvoice: Invoice | null }> {
    const original = this.state.transactions.find(
      (t) => t.transactionId === transactionId,
    );
    if (!original) throw new Error("Transaction not found.");
    if (original.type === "Refund" || original.type === "Withdrawal") {
      throw new Error("Only Purchase or Commission transactions can be refunded.");
    }
    if (reason.trim().length < 5) {
      throw new Error("A clear refund reason is required.");
    }

    const now = new Date().toISOString();
    const refundTxn: Transaction = {
      transactionId: `txn_ref_${Date.now().toString(36)}`,
      userId: original.userId,
      orderId: original.orderId,
      commissionId: original.commissionId,
      type: "Refund",
      amount: original.amount,
      platformFee: 0,
      paymentGateway: original.paymentGateway,
      gatewayRef: `re_${Date.now().toString(36)}`,
      status: "Succeeded",
      isSuspicious: false,
      flagReason: null,
      createdAt: now,
    };
    this.state.transactions.unshift(refundTxn);

    if (original.orderId) {
      const order = this.state.orders.find((o) => o.orderId === original.orderId);
      if (order) order.status = "Refunded";
    }

    // UC-23 & BR23-1: Sync invoice status while preserving original line items immutably
    const invoice = this.state.invoices.find(
      (i) => i.transactionId === original.transactionId || (original.orderId && i.orderId === original.orderId),
    );
    if (invoice) {
      invoice.status = "Refunded";
      invoice.statusReason = reason.trim();
    }

    this.writeAdminLog(
      adminId,
      "REFUND_TRANSACTION",
      "INVOICE",
      invoice?.invoiceId ?? transactionId,
      `Processed $${original.amount.toFixed(2)} refund on ${transactionId}${invoice ? ` and synced ${invoice.invoiceNumber} -> Refunded` : ""}: ${reason.trim()}`,
    );
    this.persist();
    return { refundTxn, updatedInvoice: invoice ? { ...invoice } : null };
  }

  // =========================================================================
  // 7. VOUCHERS (UC-20 -> UC-21)
  // =========================================================================

  async getVouchers(includeInactive = false): Promise<Voucher[]> {
    if (includeInactive) return [...this.state.vouchers];
    return this.state.vouchers.filter((v) => v.isActive);
  }

  async createVoucher(adminId: string, dto: CreateVoucherDto): Promise<Voucher> {
    const code = dto.code.trim().toUpperCase();
    if (this.state.vouchers.some((v) => v.code.toUpperCase() === code)) {
      throw new Error("Voucher code already exists.");
    }
    const voucher: Voucher = {
      voucherId: `vch_${Date.now().toString(36)}`,
      code,
      description: dto.description,
      discountType: dto.discountType,
      discountValue: dto.discountValue,
      minOrderValue: dto.minOrderValue,
      maxUses: dto.maxUses,
      usedCount: 0,
      scopeType: dto.scopeType,
      scopeTargets: dto.scopeTargets,
      validFrom: dto.validFrom,
      validTo: dto.validTo,
      isActive: true,
    };
    this.state.vouchers.unshift(voucher);
    this.writeAdminLog(
      adminId,
      "CREATE_VOUCHER",
      "VOUCHER",
      voucher.voucherId,
      `Created voucher ${voucher.code}`,
    );
    this.persist();
    return voucher;
  }

  async toggleVoucherActive(
    voucherId: string,
    adminId: string,
    isActive: boolean,
  ): Promise<Voucher> {
    const v = this.state.vouchers.find((x) => x.voucherId === voucherId);
    if (!v) throw new Error("Voucher not found.");
    v.isActive = isActive;
    this.writeAdminLog(
      adminId,
      isActive ? "ENABLE_VOUCHER" : "DISABLE_VOUCHER",
      "VOUCHER",
      voucherId,
      `${isActive ? "Enabled" : "Disabled"} voucher ${v.code}`,
    );
    this.persist();
    return { ...v };
  }

  async deleteVoucher(voucherId: string, adminId: string): Promise<void> {
    const v = this.state.vouchers.find((x) => x.voucherId === voucherId);
    if (!v) throw new Error("Voucher not found.");
    if (v.usedCount > 0) {
      throw new Error(
        `Voucher ${v.code} has been redeemed ${v.usedCount} time(s) and cannot be deleted — disable it instead.`,
      );
    }
    this.state.vouchers = this.state.vouchers.filter(
      (x) => x.voucherId !== voucherId,
    );
    this.writeAdminLog(
      adminId,
      "DELETE_VOUCHER",
      "VOUCHER",
      voucherId,
      `Deleted unused voucher ${v.code}`,
    );
    this.persist();
  }

  // =========================================================================
  // 8. INVOICES (UC-22 -> UC-25)
  // =========================================================================

  async getInvoices(userId: string, role: User["role"]): Promise<Invoice[]> {
    if (role === "Admin" || role === "SuperAdmin") {
      return [...this.state.invoices];
    }
    return this.state.invoices.filter((i) => i.buyerId === userId);
  }

  // =========================================================================
  // 9. REVIEWS & ARTIST REPLIES (UC-26 -> UC-28)
  // =========================================================================

  async getReviewsByAsset(assetId: string): Promise<Review[]> {
    return this.state.reviews.filter(
      (r) => r.assetId === assetId && r.status === "Visible",
    );
  }

  async replyToReview(
    reviewId: string,
    artistId: string,
    content: string,
  ): Promise<Review> {
    const rev = this.state.reviews.find((r) => r.reviewId === reviewId);
    if (!rev) throw new Error("Review not found.");
    const asset = this.state.assets.find((a) => a.assetId === rev.assetId);
    if (!asset || asset.artistId !== artistId) {
      throw new Error(
        "Artists can only reply to reviews on their own assets.",
      );
    }
    if (content.trim().length < 3) {
      throw new Error("Reply content is too short.");
    }
    const now = new Date().toISOString();
    if (rev.reply) {
      rev.reply.content = content.trim();
      rev.reply.updatedAt = now;
    } else {
      rev.reply = {
        replyId: `rep_${Date.now().toString(36)}`,
        reviewId,
        artistId,
        content: content.trim(),
        isPinned: false,
        createdAt: now,
        updatedAt: now,
      };
    }
    this.persist();
    return { ...rev };
  }

  async togglePinReviewReply(
    reviewId: string,
    artistId: string,
  ): Promise<Review> {
    const rev = this.state.reviews.find((r) => r.reviewId === reviewId);
    if (!rev || !rev.reply) throw new Error("Review reply not found.");
    const asset = this.state.assets.find((a) => a.assetId === rev.assetId);
    if (!asset || asset.artistId !== artistId) {
      throw new Error("Only the owning artist can pin replies.");
    }
    rev.reply.isPinned = !rev.reply.isPinned;
    rev.reply.updatedAt = new Date().toISOString();
    this.persist();
    return { ...rev };
  }

  async moderateReviewStatus(
    reviewId: string,
    adminId: string,
    status: ReviewStatus,
    reason?: string,
  ): Promise<Review> {
    const rev = this.state.reviews.find((r) => r.reviewId === reviewId);
    if (!rev) throw new Error("Review not found.");
    const prev = rev.status;
    rev.status = status;
    rev.updatedAt = new Date().toISOString();
    this.writeAdminLog(
      adminId,
      "MODERATE_REVIEW",
      "REVIEW",
      reviewId,
      `Changed review ${reviewId} status ${prev} -> ${status}${reason ? `: ${reason}` : ""}`,
    );
    this.persist();
    return { ...rev };
  }

  // =========================================================================
  // 10. SUPPORT & REPORTS (UC-29 -> UC-30)
  // =========================================================================

  async getReports(userId: string, role: User["role"]): Promise<Report[]> {
    if (role === "Admin" || role === "SuperAdmin") {
      return [...this.state.reports];
    }
    return this.state.reports.filter((r) => r.reporterId === userId);
  }

  async createReport(reporterId: string, dto: CreateReportDto): Promise<Report> {
    const report: Report = {
      reportId: `rpt_${Date.now().toString(36)}`,
      reporterId,
      targetType: dto.targetType,
      targetId: dto.targetId,
      title: dto.title,
      reason: dto.reason,
      evidenceUrl: dto.evidenceUrl,
      priority: dto.priority,
      status: "Open",
      handledBy: null,
      resolutionNote: null,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };
    this.state.reports.unshift(report);
    this.persist();
    return report;
  }

  async resolveReport(
    reportId: string,
    adminId: string,
    status: Exclude<ReportStatus, "Open">,
    resolutionNote: string,
  ): Promise<Report> {
    const rpt = this.state.reports.find((r) => r.reportId === reportId);
    if (!rpt) throw new Error("Support ticket not found.");
    if (resolutionNote.trim().length < 5) {
      throw new Error("Please include a resolution note (5+ characters).");
    }

    rpt.status = status;
    rpt.handledBy = adminId;
    rpt.resolutionNote = resolutionNote.trim();
    if (status === "Resolved" || status === "Dismissed") {
      rpt.resolvedAt = new Date().toISOString();
    }

    this.writeAdminLog(
      adminId,
      "HANDLE_REPORT",
      "REPORT",
      reportId,
      `Updated ticket "${rpt.title}" -> ${status}: ${rpt.resolutionNote}`,
    );
    this.persist();
    return { ...rpt };
  }

  // =========================================================================
  // 11. AUDIT LOGS (UC-32)
  // =========================================================================

  async getAdminLogs(): Promise<AdminLog[]> {
    return [...this.state.adminLogs];
  }

  // =========================================================================
  // 12. SYSTEM ADMIN: TAXONOMY & CONFIG (UC-33 -> UC-35)
  // =========================================================================

  async getCategories(): Promise<Category[]> {
    return [...this.state.categories];
  }

  async createCategory(
    actorId: string,
    dto: { name: string; parentId: string | null; description: string },
  ): Promise<Category> {
    const name = dto.name.trim();
    const slug = slugify(name);
    if (name.length < 2 || !slug) {
      throw new Error("Category name must be at least 2 characters.");
    }
    if (
      this.state.categories.some(
        (c) => c.slug === slug || c.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      throw new Error("A category with this name or slug already exists.");
    }

    const cat: Category = {
      categoryId: `cat_${slug.replace(/-/g, "_")}`,
      name,
      slug,
      parentId: dto.parentId,
      description: dto.description.trim() || `${name} game assets`,
      icon: "box",
    };
    this.state.categories.push(cat);
    this.writeAdminLog(
      actorId,
      "CREATE_CATEGORY",
      "CATEGORY",
      cat.categoryId,
      `Created category "${cat.name}" (${cat.slug})`,
    );
    this.persist();
    return { ...cat };
  }

  async deleteCategory(actorId: string, categoryId: string): Promise<void> {
    const cat = this.state.categories.find((c) => c.categoryId === categoryId);
    if (!cat) throw new Error("Category not found.");

    const activeAssetCount = this.state.assets.filter(
      (a) => a.categoryId === categoryId,
    ).length;
    if (activeAssetCount > 0) {
      throw new Error(
        `Cannot delete category "${cat.name}" because ${activeAssetCount} asset(s) still belong to it.`,
      );
    }
    const childCount = this.state.categories.filter(
      (c) => c.parentId === categoryId,
    ).length;
    if (childCount > 0) {
      throw new Error(
        `Cannot delete category "${cat.name}" while it has sub-categories.`,
      );
    }

    this.state.categories = this.state.categories.filter(
      (c) => c.categoryId !== categoryId,
    );
    this.writeAdminLog(
      actorId,
      "DELETE_CATEGORY",
      "CATEGORY",
      categoryId,
      `Deleted empty category "${cat.name}"`,
    );
    this.persist();
  }

  async getTags(): Promise<Tag[]> {
    return [...this.state.tags];
  }

  async createTag(actorId: string, name: string): Promise<Tag> {
    const clean = name.trim();
    const slug = slugify(clean);
    if (clean.length < 2 || !slug) {
      throw new Error("Tag name must be at least 2 characters.");
    }
    if (this.state.tags.some((t) => t.slug === slug)) {
      throw new Error(`Tag #${slug} already exists.`);
    }
    const tag: Tag = {
      tagId: `tag_${slug.replace(/-/g, "_")}`,
      name: clean,
      slug,
    };
    this.state.tags.push(tag);
    this.writeAdminLog(
      actorId,
      "CREATE_TAG",
      "TAG",
      tag.tagId,
      `Created tag #${tag.slug}`,
    );
    this.persist();
    return { ...tag };
  }

  async deleteTag(actorId: string, tagId: string): Promise<void> {
    const tag = this.state.tags.find((t) => t.tagId === tagId);
    if (!tag) throw new Error("Tag not found.");
    this.state.tags = this.state.tags.filter((t) => t.tagId !== tagId);
    for (const a of this.state.assets) {
      a.tagIds = a.tagIds.filter((id) => id !== tagId);
    }
    this.writeAdminLog(
      actorId,
      "DELETE_TAG",
      "TAG",
      tagId,
      `Deleted tag #${tag.slug}`,
    );
    this.persist();
  }

  async getSystemConfigs(): Promise<SystemConfig[]> {
    return [...this.state.systemConfigs];
  }

  async updateSystemConfig(
    actorId: string,
    configKey: string,
    configValue: string,
  ): Promise<SystemConfig> {
    const cfg = this.state.systemConfigs.find((c) => c.configKey === configKey);
    if (!cfg) throw new Error(`System config "${configKey}" not found.`);

    const trimmed = configValue.trim();
    if (configKey === "payment_gateways_enabled") {
      const list = trimmed
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length === 0) {
        throw new Error(
          "At least one payment gateway (Stripe or PayPal) must remain active.",
        );
      }
    } else if (configKey === "platform_fee_percent") {
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 0 || num > 50) {
        throw new Error("Platform fee must be between 0% and 50%.");
      }
    } else if (configKey === "min_withdrawal_usd") {
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < 10) {
        throw new Error("Minimum withdrawal threshold must be at least $10.");
      }
    }

    const prev = cfg.configValue;
    cfg.configValue = trimmed;
    cfg.updatedBy = actorId;
    cfg.updatedAt = new Date().toISOString();

    this.writeAdminLog(
      actorId,
      "UPDATE_SYSTEM_CONFIG",
      "SYSTEM_CONFIG",
      configKey,
      `Updated ${configKey}: "${prev}" -> "${trimmed}"`,
    );
    this.persist();
    return { ...cfg };
  }
}

export const mockRepository = new MockRestRepository();
