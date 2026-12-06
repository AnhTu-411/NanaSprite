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
  SystemConfig,
  Tag,
  Transaction,
  User,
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
  // 1. Identity & Access
  getUsers(): Promise<User[]>;
  getArtistProfiles(): Promise<ArtistProfile[]>;

  // 2. Assets Catalog & Snapshots
  queryAssets(query: Partial<AssetQuery>): Promise<PaginatedResponse<Asset>>;
  getAssetBySlug(slug: string): Promise<{
    asset: Asset;
    artist: User;
    artistProfile: ArtistProfile;
    versions: AssetVersion[];
    reviews: Review[];
  } | null>;
  createAsset(artistId: string, dto: CreateAssetDto): Promise<Asset>;
  reviewAssetModeration(
    assetId: string,
    adminId: string,
    decision: "Approved" | "Rejected",
    reason?: string,
  ): Promise<Asset>;

  // 3. Discovery, Wishlist & Library
  getWishlist(userId: string): Promise<WishlistItem[]>;
  toggleWishlist(userId: string, assetId: string): Promise<boolean>;
  getLibrary(userId: string): Promise<LibraryAsset[]>;

  // 4. Commissions
  getCommissions(userId: string, role: User["role"]): Promise<Commission[]>;
  createCommission(buyerId: string, dto: CreateCommissionDto): Promise<Commission>;

  // 5. Cart & Orders
  getCart(userId: string): Promise<CartItem[]>;
  addToCart(userId: string, assetId: string): Promise<CartItem[]>;
  removeFromCart(userId: string, assetId: string): Promise<CartItem[]>;
  createOrder(buyerId: string, dto: CreateOrderDto): Promise<{ order: Order; invoice: Invoice }>;

  // 6. Finance & Withdrawals
  getTransactions(userId?: string): Promise<Transaction[]>;
  getWithdrawals(artistId?: string): Promise<WithdrawalRequest[]>;

  // 7. Vouchers
  getVouchers(includeInactive?: boolean): Promise<Voucher[]>;
  validateVoucher(dto: ValidateVoucherDto): Promise<{
    valid: boolean;
    discountAmount: number;
    voucher?: Voucher;
    reason?: string;
  }>;
  createVoucher(adminId: string, dto: CreateVoucherDto): Promise<Voucher>;

  // 8. Invoices
  getInvoices(userId: string, role: User["role"]): Promise<Invoice[]>;

  // 9. Reviews
  getReviewsByAsset(assetId: string): Promise<Review[]>;

  // 10. Support & Reports
  getReports(userId: string, role: User["role"]): Promise<Report[]>;
  createReport(reporterId: string, dto: CreateReportDto): Promise<Report>;

  // 11. Users, Staff & Audit Logs
  getAdminLogs(): Promise<AdminLog[]>;

  // 12. System Admin (Taxonomy & Config)
  getCategories(): Promise<Category[]>;
  getTags(): Promise<Tag[]>;
  getSystemConfigs(): Promise<SystemConfig[]>;
}
