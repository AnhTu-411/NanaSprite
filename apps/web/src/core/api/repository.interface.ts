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

/**
 * Abstract Repository Contract matching REST API /api/v1.
 * Phase 1-3 uses MockRestRepository (seeded local dataset + localStorage).
 * Phase 4+ swaps cleanly to HttpRestRepository (apps/api NestJS Modular Monolith).
 */
export interface MarketplaceRepository {
  // 1. Identity & Access (UC-01 -> UC-04, UC-31, UC-32)
  getUsers(): Promise<User[]>;
  getArtistProfiles(): Promise<ArtistProfile[]>;
  updateProfile(
    userId: string,
    patch: {
      fullName?: string;
      username?: string;
      bio?: string;
      avatarUrl?: string | null;
      bannerUrl?: string | null;
    },
  ): Promise<User>;
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void>;
  applyForArtist(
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
  ): Promise<ArtistProfile>;
  reviewArtistApplication(
    artistId: string,
    adminId: string,
    decision: "Approved" | "Rejected",
    reason?: string,
  ): Promise<ArtistProfile>;
  updateUserAccountStatus(
    targetUserId: string,
    actorId: string,
    nextStatus: AccountStatus,
    note?: string,
  ): Promise<User>;
  createAdminStaff(
    actorId: string,
    dto: {
      fullName: string;
      username: string;
      email: string;
      role: "Admin" | "SuperAdmin";
    },
  ): Promise<User>;
  updateUserRole(
    targetUserId: string,
    actorId: string,
    nextRole: UserRole,
  ): Promise<User>;

  // 2. Assets Catalog & Snapshots (UC-05 -> UC-08)
  queryAssets(query: Partial<AssetQuery>): Promise<PaginatedResponse<Asset>>;
  getAssetBySlug(slug: string): Promise<{
    asset: Asset;
    artist: User;
    artistProfile: ArtistProfile;
    versions: AssetVersion[];
    reviews: Review[];
  } | null>;
  createAsset(artistId: string, dto: CreateAssetDto): Promise<Asset>;
  updateAsset(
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
  ): Promise<Asset>;
  publishAssetVersion(
    assetId: string,
    artistId: string,
    dto: { versionNumber: string; changelog: string; fileSizeBytes: number },
  ): Promise<AssetVersion>;
  deleteAssetVersion(
    assetId: string,
    versionId: string,
    artistId: string,
  ): Promise<void>;
  reviewAssetModeration(
    assetId: string,
    adminId: string,
    decision: "Approved" | "Rejected",
    reason?: string,
  ): Promise<Asset>;

  // 3. Discovery, Wishlist & Library (UC-09 -> UC-11)
  getWishlist(userId: string): Promise<WishlistItem[]>;
  toggleWishlist(userId: string, assetId: string): Promise<boolean>;
  getLibrary(userId: string): Promise<LibraryAsset[]>;
  recordLibraryDownload(
    userId: string,
    assetId: string,
    versionNumber: string,
  ): Promise<{ downloadUrl: string; libraryItem: LibraryAsset }>;

  // 4. Commissions (UC-12 -> UC-14)
  getCommissions(userId: string, role: User["role"]): Promise<Commission[]>;
  createCommission(
    buyerId: string,
    dto: CreateCommissionDto,
  ): Promise<Commission>;
  artistRespondCommission(
    commissionId: string,
    artistId: string,
    decision: "Accept" | "Reject",
    payload: {
      agreedTerms?: string;
      budget?: number;
      revisionLimit?: number;
      rejectReason?: string;
    },
  ): Promise<Commission>;
  buyerPayCommissionDeposit(
    commissionId: string,
    buyerId: string,
    paymentMethod: PaymentMethod,
  ): Promise<{ commission: Commission; invoice: Invoice }>;
  artistUploadCommissionDemo(
    commissionId: string,
    artistId: string,
    dto: { demoUrl: string; note: string },
  ): Promise<Commission>;
  buyerRequestCommissionRevision(
    commissionId: string,
    buyerId: string,
    feedback: string,
  ): Promise<Commission>;
  artistDeliverCommission(
    commissionId: string,
    artistId: string,
    dto: { deliverableUrl: string; note: string },
  ): Promise<Commission>;
  buyerApproveAndCompleteCommission(
    commissionId: string,
    buyerId: string,
    paymentMethod: PaymentMethod,
  ): Promise<{ commission: Commission; invoice: Invoice }>;
  openCommissionDispute(
    commissionId: string,
    actorId: string,
    reason: string,
  ): Promise<{ commission: Commission; report: Report }>;

  // 5. Cart & Orders (UC-15 -> UC-16)
  getCart(userId: string): Promise<CartItem[]>;
  addToCart(userId: string, assetId: string): Promise<CartItem[]>;
  removeFromCart(userId: string, assetId: string): Promise<CartItem[]>;
  createOrder(
    buyerId: string,
    dto: CreateOrderDto,
  ): Promise<{ order: Order; invoice: Invoice }>;

  // 6. Finance, Withdrawals & Refunds (UC-17 -> UC-19, UC-23)
  getTransactions(userId?: string): Promise<Transaction[]>;
  getWithdrawals(artistId?: string): Promise<WithdrawalRequest[]>;
  createWithdrawalRequest(
    artistId: string,
    dto: { amount: number; payoutDestination: string },
  ): Promise<WithdrawalRequest>;
  reviewWithdrawalRequest(
    withdrawalId: string,
    adminId: string,
    decision: "Disbursed" | "Rejected",
    note?: string,
  ): Promise<WithdrawalRequest>;
  toggleTransactionSuspicious(
    transactionId: string,
    adminId: string,
    isSuspicious: boolean,
    reason?: string,
  ): Promise<Transaction>;
  refundTransaction(
    transactionId: string,
    adminId: string,
    reason: string,
  ): Promise<{ refundTxn: Transaction; updatedInvoice: Invoice | null }>;

  // 7. Vouchers (UC-20 -> UC-21)
  getVouchers(includeInactive?: boolean): Promise<Voucher[]>;
  validateVoucher(dto: ValidateVoucherDto): Promise<{
    valid: boolean;
    discountAmount: number;
    voucher?: Voucher;
    reason?: string;
  }>;
  createVoucher(adminId: string, dto: CreateVoucherDto): Promise<Voucher>;
  toggleVoucherActive(
    voucherId: string,
    adminId: string,
    isActive: boolean,
  ): Promise<Voucher>;
  deleteVoucher(voucherId: string, adminId: string): Promise<void>;

  // 8. Invoices (UC-22 -> UC-25)
  getInvoices(userId: string, role: User["role"]): Promise<Invoice[]>;

  // 9. Reviews & Replies (UC-26 -> UC-28)
  getReviewsByAsset(assetId: string): Promise<Review[]>;
  replyToReview(
    reviewId: string,
    artistId: string,
    content: string,
  ): Promise<Review>;
  togglePinReviewReply(reviewId: string, artistId: string): Promise<Review>;
  moderateReviewStatus(
    reviewId: string,
    adminId: string,
    status: ReviewStatus,
    reason?: string,
  ): Promise<Review>;

  // 10. Support & Reports (UC-29 -> UC-30)
  getReports(userId: string, role: User["role"]): Promise<Report[]>;
  createReport(reporterId: string, dto: CreateReportDto): Promise<Report>;
  resolveReport(
    reportId: string,
    adminId: string,
    status: Exclude<ReportStatus, "Open">,
    resolutionNote: string,
  ): Promise<Report>;

  // 11. Audit Logs (UC-32)
  getAdminLogs(): Promise<AdminLog[]>;

  // 12. System Admin: Taxonomy & Config (UC-33 -> UC-35)
  getCategories(): Promise<Category[]>;
  createCategory(
    actorId: string,
    dto: { name: string; parentId: string | null; description: string },
  ): Promise<Category>;
  deleteCategory(actorId: string, categoryId: string): Promise<void>;
  getTags(): Promise<Tag[]>;
  createTag(actorId: string, name: string): Promise<Tag>;
  deleteTag(actorId: string, tagId: string): Promise<void>;
  getSystemConfigs(): Promise<SystemConfig[]>;
  updateSystemConfig(
    actorId: string,
    configKey: string,
    configValue: string,
  ): Promise<SystemConfig>;
}
