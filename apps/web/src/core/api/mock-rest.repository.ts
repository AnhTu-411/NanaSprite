import type {
  AdminLog,
  ArtistProfile,
  Asset,
  AssetQuery,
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
  Report,
  Review,
  SeedDataset,
  SystemConfig,
  Tag,
  Transaction,
  User,
  ValidateVoucherDto,
  Voucher,
  WishlistItem,
  WithdrawalRequest,
} from "@nanasprite/shared";
import rawSeed from "../../data/seed-catalog.json";
import type { MarketplaceRepository } from "./repository.interface";

const STORAGE_KEY = "nanasprite_demo_state_v1";

interface PersistedState extends SeedDataset {
  cartItems: CartItem[];
}

function getEffectivePrice(asset: Asset): number {
  if (asset.price <= 0) return 0;
  return Number((asset.price * (1 - asset.discountPercent / 100)).toFixed(2));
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

  public resetDemoData(): void {
    this.state = cloneInitialState();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }

  public getSnapshot(): PersistedState {
    return this.state;
  }

  async getUsers(): Promise<User[]> {
    return [...this.state.users];
  }

  async getArtistProfiles(): Promise<ArtistProfile[]> {
    return [...this.state.artistProfiles];
  }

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
    const slug = `${dto.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")}-${assetId.slice(-4)}`;

    const asset: Asset = {
      assetId,
      artistId,
      categoryId: dto.categoryId,
      title: dto.title,
      slug,
      shortSummary: dto.shortSummary,
      description: dto.description,
      usageGuide: dto.usageGuide,
      price: dto.price,
      discountPercent: dto.discountPercent,
      thumbnailUrl: dto.thumbnailUrl,
      previewUrl: dto.previewUrl,
      previewMediaType: "image",
      gallery: [{ id: `${assetId}_img_1`, type: "image", url: dto.thumbnailUrl, label: "Cover" }],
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
      fileChecksum: `sha256:${assetId}initial`,
      fileSizeBytes: asset.fileSizeBytes,
      changelog: "Initial submission.",
      isDefault: true,
      createdAt: now,
    });
    this.persist();
    return asset;
  }

  async reviewAssetModeration(
    assetId: string,
    adminId: string,
    decision: "Approved" | "Rejected",
    reason?: string,
  ): Promise<Asset> {
    const asset = this.state.assets.find((a) => a.assetId === assetId);
    if (!asset) throw new Error("Asset not found");

    const now = new Date().toISOString();
    asset.approvalStatus = decision;
    asset.saleStatus = decision === "Approved" ? "OnSale" : "Hidden";
    asset.rejectionReason = decision === "Rejected" ? (reason ?? "Does not meet guidelines") : null;
    asset.updatedAt = now;

    this.state.adminLogs.unshift({
      logId: `log_${Date.now().toString(36)}`,
      actorId: adminId,
      actionType: decision === "Approved" ? "APPROVE_ASSET" : "REJECT_ASSET",
      targetTable: "ASSET",
      targetId: assetId,
      details:
        decision === "Approved"
          ? `Approved asset "${asset.title}"`
          : `Rejected asset "${asset.title}": ${asset.rejectionReason}`,
      createdAt: now,
    });
    this.persist();
    return asset;
  }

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
      throw new Error("BR12-1: Cannot commission yourself.");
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
        "BR12-1: This artist is either not verified or not currently accepting commissions.",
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
      return { valid: false, discountAmount: 0, reason: "This voucher has expired or been disabled." };
    }
    if (voucher.usedCount >= voucher.maxUses) {
      return { valid: false, discountAmount: 0, reason: "This voucher has reached its redemption limit." };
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
    const feePct = Number(
      this.state.systemConfigs.find((c) => c.configKey === "platform_fee_percent")
        ?.configValue ?? "12",
    );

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
    }

    this.state.cartItems = this.state.cartItems.filter(
      (c) => !(c.userId === buyerId && dto.assetIds.includes(c.assetId)),
    );
    this.persist();
    return { order, invoice };
  }

  async getTransactions(userId?: string): Promise<Transaction[]> {
    if (!userId) return [...this.state.transactions];
    return this.state.transactions.filter((t) => t.userId === userId);
  }

  async getWithdrawals(artistId?: string): Promise<WithdrawalRequest[]> {
    if (!artistId) return [...this.state.withdrawalRequests];
    return this.state.withdrawalRequests.filter((w) => w.artistId === artistId);
  }

  async getVouchers(includeInactive = false): Promise<Voucher[]> {
    if (includeInactive) return [...this.state.vouchers];
    return this.state.vouchers.filter((v) => v.isActive);
  }

  async createVoucher(adminId: string, dto: CreateVoucherDto): Promise<Voucher> {
    const code = dto.code.trim().toUpperCase();
    if (this.state.vouchers.some((v) => v.code.toUpperCase() === code)) {
      throw new Error("BR20-1: Voucher code already exists.");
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
    this.state.adminLogs.unshift({
      logId: `log_${Date.now().toString(36)}`,
      actorId: adminId,
      actionType: "CREATE_VOUCHER",
      targetTable: "VOUCHER",
      targetId: voucher.voucherId,
      details: `Created voucher ${voucher.code}`,
      createdAt: new Date().toISOString(),
    });
    this.persist();
    return voucher;
  }

  async getInvoices(userId: string, role: User["role"]): Promise<Invoice[]> {
    if (role === "Admin" || role === "SuperAdmin") {
      return [...this.state.invoices];
    }
    return this.state.invoices.filter((i) => i.buyerId === userId);
  }

  async getReviewsByAsset(assetId: string): Promise<Review[]> {
    return this.state.reviews.filter(
      (r) => r.assetId === assetId && r.status === "Visible",
    );
  }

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

  async getAdminLogs(): Promise<AdminLog[]> {
    return [...this.state.adminLogs];
  }

  async getCategories(): Promise<Category[]> {
    return [...this.state.categories];
  }

  async getTags(): Promise<Tag[]> {
    return [...this.state.tags];
  }

  async getSystemConfigs(): Promise<SystemConfig[]> {
    return [...this.state.systemConfigs];
  }
}

export const mockRepository = new MockRestRepository();
