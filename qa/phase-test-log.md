# NanaSprite — Phase QA & Defect Log

Nhật ký kiểm thử tự động và theo dõi lỗi theo từng Phase. Mọi Phase từ Phase 0 đến Phase 6 đều áp dụng quy trình: **Chạy kiểm thử thực tế → Ghi nhận lỗi + nguyên nhân → Sửa mã nguồn → Chạy lại kiểm thử xác nhận PASS 100%**.

---

## Tóm tắt trạng thái các Phase

| Phase | Phạm vi kiểm thử | Kết quả ban đầu | Lỗi phát hiện | Kết quả sau sửa | Lệnh chạy lại |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **Phase 0** | Monorepo, Lockfile, Strict TS, 12-Module Parity, `.gitignore`, REST Contracts | 5/6 PASS (lỗi Lint) | `BUG-001` | **6/6 PASS** | `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint` |
| **Phase 1** | Seed Zod Schema, 126 Local Media Files, 22-Table FK Integrity, Business Rules | 8/10 PASS | `BUG-002`, `BUG-003` | **10/10 PASS** | `pnpm test:unit` |
| **Phase 2** | ESLint, Production Build, 8-Route Browser E2E, Responsive (`1440/768/390`), 3D GLB, Audio, Checkout | 7/8 E2E + 1 lint warning + 3 UI defects | `BUG-004`, `BUG-005`, `UI-001`–`UI-003` | **10/10 PASS** | `pnpm lint && pnpm build && pnpm test:e2e` |
| **Phase 2.5 (Rebrand & EN)** | Honey Palette (`#242039/#FFC86A/#F19B55/#FFF0CB`), Pixel Mascot Logo + Favicon, `Rubik`/`Figtree`/`IBM Plex Mono`, 100% English UI & Seed, Anti-Slop Pass | 2 localization leaks + lazy image blanks | `BUG-006`, `UI-004` | **10/10 E2E + 11/11 Unit PASS** | `pnpm lint; pnpm typecheck; pnpm test:unit; pnpm --filter @nanasprite/web build; pnpm test:e2e` |
| **Phase 3 (5-Role Workspaces & 35 UCs)** | 4 Role Workspaces (`/account`, `/studio`, `/admin`, `/admin/system`), RBAC Guards, Commission Escrow FSM, Invoice PDF, Recharts Analytics, CSV Export, 12 Business-Rule Unit Tests + 7 Headless E2E + 9 Visual Screenshots | 4 unit fails + TS2353 toast prop + 2 UI polish items | `BUG-007`–`BUG-009`, `UI-005`–`UI-006` | **23/23 Unit + 17/17 E2E PASS (14/14 routes built)** | `pnpm lint; pnpm typecheck; pnpm test:unit; pnpm --filter @nanasprite/web build; pnpm test:e2e; pnpm test:e2e:phase3` |

---

## Nhật ký lỗi đã phát hiện & cách khắc phục

### `BUG-001` — `pnpm lint` thất bại ở `@nanasprite/web` (Phase 0 / Phase 2)
* **Thời điểm phát hiện:** 2026-12-07
* **Mức độ:** High (chặn CI/CD pipeline)
* **Triệu chứng:** `pnpm lint` gọi `next lint` (đã deprecated trên Next 15.5), không có cấu hình ESLint và chưa cài gói `eslint`, dẫn đến hiển thị prompt tương tác và thoát mã lỗi `1`.
* **Nguyên nhân gốc:** Chưa cài `eslint`, `eslint-config-next`, `@eslint/eslintrc` và chưa tạo flat config `apps/web/eslint.config.mjs`.
* **Cách sửa:**
  1. Cài `eslint@^9`, `eslint-config-next@^15.5.29`, `@eslint/eslintrc@^3` vào `apps/web` devDependencies.
  2. Tạo `apps/web/eslint.config.mjs` (kế thừa `next/core-web-vitals` và `next/typescript`).
  3. Đổi script `lint` trong `apps/web/package.json` thành `"eslint src"`.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`pnpm lint` pass 3/3 package, 0 error, 0 warning).

### `BUG-002` — `validateVoucher()` bỏ sót kiểm tra phạm vi danh mục (`scopeType === "Category"`) (Phase 1)
* **Thời điểm phát hiện:** 2026-12-07 (`P1-06 FAIL`)
* **Mức độ:** High (sai nghiệp vụ khuyến mãi UC-16 / UC-21)
* **Triệu chứng:** Mã `INDIE5` cấu hình `scopeType: "Category"`, `scopeTargets: ["cat_3d", "cat_2d"]` nhưng vẫn chấp nhận giảm `$5` cho giỏ hàng chỉ chứa Asset thuộc danh mục `cat_audio`.
* **Nguyên nhân gốc:** `MockRestRepository.validateVoucher()` mới kiểm tra `scopeType === "PaymentMethod"`, chưa kiểm tra `scopeType === "Category"`.
* **Cách sửa:** Bổ sung nhánh kiểm tra `voucher.scopeType === "Category"` (tính cả danh mục con qua `parentId`) trong `apps/web/src/core/api/mock-rest.repository.ts`, trả về lý do từ chối rõ ràng khi giỏ hàng không có danh mục hợp lệ.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`P1-06 PASS`).

### `BUG-003` — `createCommission()` chưa chặn đặt đơn cho Artist đang tắt nhận Commission (Phase 1)
* **Thời điểm phát hiện:** 2026-12-07 (`P1-07 FAIL`)
* **Mức độ:** High (vi phạm quy tắc nghiệp vụ `BR12-1`)
* **Triệu chứng:** `MockRestRepository.createCommission()` đã chặn tự đặt cho chính mình (`buyerId === artistId`) nhưng vẫn cho phép khởi tạo đơn cho `usr_artist_kenney` dù `isAcceptingCommissions === false`.
* **Nguyên nhân gốc:** Thiếu bước đối chiếu `artistProfile.verificationStatus === "Approved"` và `artistProfile.isAcceptingCommissions === true`.
* **Cách sửa:** Bổ sung kiểm tra đầy đủ trạng thái xác minh và cờ mở nhận đơn trong `apps/web/src/core/api/mock-rest.repository.ts`, ném lỗi chuẩn `BR12-1`.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`P1-07 PASS`).

### `BUG-004` — Đổi cổng thanh toán trên trang Checkout vẫn giữ mã Voucher cũ không còn hợp lệ (Phase 2)
* **Thời điểm phát hiện:** 2026-12-07 (`P2-06 FAIL`)
* **Mức độ:** High (sai lệch hiển thị giá thực trả tại UC-16)
* **Triệu chứng:** Khi áp dụng mã `STRIPE15` (giới hạn cổng `Stripe`) rồi bấm chuyển phương thức sang `PayPal Express`, giao diện vẫn giữ nguyên dòng `Giảm giá (STRIPE15)` và số tiền sau giảm cũ.
* **Nguyên nhân gốc:** Nút đổi phương thức thanh toán chỉ gọi `setPaymentMethod(...)` mà không gọi lại `validateVoucher(...)` cho mã đang áp dụng.
* **Cách sửa:** Tạo hàm `handlePaymentMethodChange()` trong `apps/web/src/modules/cart-orders/components/CheckoutPageClient.tsx` tự động kiểm tra lại `appliedVoucher` theo cổng thanh toán mới; nếu không còn hợp lệ thì gỡ giảm giá và báo rõ lý do.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`P2-06 PASS` trên headless Chrome E2E).

### `BUG-005` — Cảnh báo ESLint import dư & lỗi `TS5097` ở file test (Phase 2)
* **Thời điểm phát hiện:** 2026-12-07 (`pnpm lint` & `pnpm typecheck`)
* **Mức độ:** Low
* **Triệu chứng:**
  1. `AssetDetailClient.tsx:20` có import `Volume2` không sử dụng (`@typescript-eslint/no-unused-vars`).
  2. `tests/phase0-1.verify.ts` import đường dẫn có đuôi `.ts` gây lỗi `TS5097` khi chạy `tsc --noEmit`.
* **Cách sửa:** Xóa import dư `Volume2` và đổi sang import chuẩn `@nanasprite/shared` + `../src/core/api/mock-rest.repository` không đuôi `.ts`.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`pnpm lint` 0 warning, `pnpm typecheck` 3/3 PASS).

### `BUG-006` — Rò rỉ chuỗi tiếng Việt còn sót trong `seed-catalog.json` & `AppShell.tsx` (Phase 2.5)
* **Thời điểm phát hiện:** 2026-12-07 (quét regex tự động trước khi build)
* **Mức độ:** Medium (chưa đạt yêu cầu 100% thuần tiếng Anh)
* **Triệu chứng:**
  1. 3 mô tả trong `seed-catalog.json` (`max_asset_upload_mb`, `refund_policy_days`, `payment_gateways_enabled`) vẫn còn tiếng Việt do tên `configKey` khác khóa ánh xạ ban đầu.
  2. Liên kết hỗ trợ bàn phím `AppShell.tsx:24` vẫn giữ text `"Chuyển đến nội dung chính"` và class `focus:text-white` (kém tương phản trên nền nút vàng mật ong `#F19B55`).
* **Cách sửa:** Dịch chính xác 3 bản ghi `systemConfigs` còn lại sang tiếng Anh, đổi skip-link thành `"Skip to main content"` với `focus:text-[var(--ink-on-accent)]` (`#242039`), và bổ sung test tự động `P2-09` quét toàn bộ 8 route đảm bảo `<html lang="en">` và 0 ký tự tiếng Việt.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`0` chuỗi tiếng Việt trong `apps/web/src/`, `P2-09 PASS`).

### `UI-004` — Ảnh thumbnail phía dưới trang bị trống khung kem trước khi cuộn (`loading="lazy"`) (Phase 2.5)
* **Thời điểm phát hiện:** 2026-12-07 (kiểm tra ảnh chụp thực tế `home-honey-light-1440.png` & `assets-honey-1440.png`)
* **Mức độ:** Medium (ảnh hưởng trải nghiệm khi cuộn nhanh & chụp kiểm định toàn trang)
* **Triệu chứng:** Các hàng card phía dưới (`Free Starter Packs`, `Verified Studios for Custom Work`, hàng cuối `/assets`) hiển thị khung trống màu kem do thuộc tính `loading="lazy"` chưa kích hoạt tải ảnh.
* **Nguyên nhân gốc:** `AssetCard.tsx` và `StorefrontHomeClient.tsx` dùng `loading="lazy"` cho cả bộ ảnh cục bộ dung lượng nhẹ (`~20–40 KB`/ảnh, tối đa 18–24 thẻ/trang).
* **Cách sửa:** Chuyển sang `decoding="async"` (bỏ `loading="lazy"`) để ảnh cục bộ hiển thị tức thì không nhấp nháy khung trống; chụp lại toàn bộ ảnh Light/Dark/Browse xác nhận 100% ảnh hiện sắc nét.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`home-honey-light-1440.png`, `home-honey-dark-1440.png`, `assets-honey-1440.png`).

### `BUG-007` — Sai tên thuộc tính thực thể `AdminLog` ở Super Admin Audit Log (Phase 3)
* **Thời điểm phát hiện:** 2026-12-08 (`P3-05` & rà soát `SuperAdminConsoleClient.tsx`)
* **Mức độ:** High (gây lỗi biên dịch TypeScript và không lọc/hiển thị được nhật ký quản trị UC-32)
* **Triệu chứng:** `SuperAdminConsoleClient.tsx` truy cập `log.action`, `log.targetEntity`, `log.adminId`, trong khi schema chuẩn `AdminLog` định nghĩa `log.actionType`, `log.targetTable`, `log.actorId`.
* **Nguyên nhân gốc:** Viết lệch tên trường so với `packages/shared/src/entities.ts`.
* **Cách sửa:** Đồng bộ lại toàn bộ sang `log.actionType`, `log.targetTable`, `log.actorId` ở `SuperAdminConsoleClient.tsx` và `phase3-unit.verify.ts`.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`P3-05 PASS`, `P3-E2E-04 PASS`, `pnpm typecheck` 3/3 PASS).

### `BUG-008` — `applyForArtist()` thiếu kiểm tra định dạng URL `http(s)://` cho Portfolio (Phase 3)
* **Thời điểm phát hiện:** 2026-12-08 (`P3-02 FAIL`)
* **Mức độ:** Medium (vi phạm ràng buộc đầu vào `BR04-1`)
* **Triệu chứng:** Hàm `MockRestRepository.applyForArtist()` chỉ kiểm tra `portfolioUrl` khác rỗng, vẫn chấp nhận chuỗi không phải URL hợp lệ (`"not-a-url"`).
* **Nguyên nhân gốc:** Thiếu regex kiểm tra giao thức `http://` hoặc `https://` kèm tên miền.
* **Cách sửa:** Bổ sung kiểm tra `/^https?:\/\/.+\..+/i` trong `apps/web/src/core/api/mock-rest.repository.ts`, ném lỗi chuẩn `BR04-1`.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`P3-02 PASS`).

### `BUG-009` — Truyền sai trường `description` thay vì `detail` vào `pushToast()` (Phase 3)
* **Thời điểm phát hiện:** 2026-12-08 (`pnpm typecheck` — lỗi `TS2353`)
* **Mức độ:** Medium (chặn production build)
* **Triệu chứng:** `AdminConsoleClient.tsx` và `SuperAdminConsoleClient.tsx` truyền khóa `description` vào `pushToast()`, nhưng interface `ToastMessage` trong `app-store.ts` định nghĩa `detail?: string`.
* **Nguyên nhân gốc:** Khác tên thuộc tính thông báo phụ giữa store và 2 component mới.
* **Cách sửa:** Đổi toàn bộ `description:` trong lời gọi `pushToast()` sang `detail:` ở cả 2 file.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`pnpm typecheck` 3/3 PASS, `next build` 14/14 routes PASS).

### `UI-005` — Số liệu tài chính lớn thiếu dấu phẩy hàng nghìn và hiển thị `"FREE"` cho phí `$0` (Phase 3)
* **Thời điểm phát hiện:** 2026-12-08 (kiểm định trực quan ảnh `p3-system-revenue-1440.png` & `p3-admin-finance-1440.png`)
* **Mức độ:** Medium (giảm độ dễ đọc bảng số liệu tài chính của Artist, Admin, Super Admin)
* **Triệu chứng:** Các KPI doanh thu hiển thị `$625859.28`, `$75103.12`, `$4280.50` không có dấu phẩy hàng nghìn; khoản phí `$0` ở giao dịch rút tiền bị `formatUsd(0)` định dạng thành `"FREE"`.
* **Nguyên nhân gốc:** `formatUsd()` dùng `toFixed(2)` thuần và dùng chung cho cả giá bán sản phẩm (`0 -> FREE`) lẫn sổ cái tài chính.
* **Cách sửa:** Tách hàm `formatCurrency()` trong `apps/web/src/core/utils/format.ts` dùng `toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })` (giữ `$0.00` cho sổ cái) và cập nhật `formatUsd()` tái sử dụng `formatCurrency()`; đồng thời chuyển thanh cột Recharts phụ sang `fill="var(--ink-primary)"` để tự thích ứng tương phản sáng/tối ở cả Light & Dark mode.
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`p3-system-revenue-1440.png` hiển thị `$625,859.28` / `$75,103.12`, `p3-studio-revenue-dark-1440.png` hiển thị cột kem ấm `#FFF0CB` + cam mật `#F19B55` rõ nét).

### `UI-006` — Username mẫu cũ (`@minhquan_dev`, `@linhchi_art`, `@hoangnam_mod`, `@thaovy_ops`) chưa khớp tên hiển thị tiếng Anh (Phase 3)
* **Thời điểm phát hiện:** 2026-12-08 (kiểm định trực quan ảnh 4 workspace)
* **Mức độ:** Low (tính nhất quán thương hiệu tiếng Anh)
* **Cách sửa:** Cập nhật 5 `@username` mẫu trong `seed-catalog.json` thành `@alex_mercer`, `@chloe_redfox`, `@marcus_hale`, `@elena_sato`, `@devon_sculpt` (`devon.park@nanasprite.example`).
* **Trạng thái xác nhận:** **FIXED & VERIFIED** (`p3-account-light-1440.png`, `p3-system-revenue-1440.png`).

### Các nâng cấp Anti-Slop, Thương hiệu & Typography hoàn thiện ở Phase 2.5
* **Bảng màu Honey ("Mật ong"):** Thay toàn bộ màu xanh cobalt SaaS mặc định (`#1668E3`) bằng hệ màu thương hiệu `#242039` (Deep Ink), `#FFC86A` (Honey Gold), `#F19B55` (Tangerine Amber), `#FFF0CB` (Warm Cream) trên nền kem ấm `#FFFBF2` (Light) và Midnight Arcade `#1A172B`/`#242039` (Dark), đảm bảo tương phản AA/AAA (`--ink-on-accent: #242039`, `--accent-text: #A94F12`).
* **Logo Pixel-Perfect & Favicon:** Trích xuất chính xác ma trận pixel `14×13` của linh vật và `138×20` của chữ `NanaSprite` thành SVG `crispEdges` (`BrandMark.tsx`) thích ứng mượt cả Light & Dark mode, kèm favicon `apps/web/src/app/icon.svg` và lưu bản gốc `apps/web/public/brand/nanasprite-logo-dark.png`.
* **Typography mềm mại hơn & áp dụng đồng bộ:** Đổi `Inter` + `Plus Jakarta Sans` sang **`Rubik`** (headings — góc bo nhẹ ấm áp, hài hòa logo pixel), **`Figtree`** (body & UI controls — thân thiện hơn Inter nhưng vẫn sắc nét kỹ thuật), và **`IBM Plex Mono`** (giá, dung lượng, mã voucher, thông số 3D); áp dụng tường minh `--font-display` cho `h1–h4` trong `globals.css`.
* **Gỡ bỏ mẫu AI-slop trên trang chủ (`StorefrontHomeClient.tsx`):**
  1. Đổi Hero sang banner tối `#242039` kiểu storefront Unity, xóa eyebrow ALL-CAPS và dải 3 KPI thống kê kiểu SaaS template.
  2. Thay lưới 7 hộp icon lặp lại bằng thanh danh mục ngang gọn gàng (Unity-style category strip).
  3. Xóa hộp thông báo promo màu xám, tích hợp nút `Copy NANA20` trực tiếp vào dải nền ấm toàn chiều ngang `Flash Deals`.
  4. Thay badge xanh lặp lại ở thẻ Studio bằng **2 ảnh tác phẩm thực tế** của từng Artist.

### Các lỗi giao diện đã phát hiện & sửa trong vòng chụp ảnh kiểm định Phase 2 (`UI-001` – `UI-003`)
* **`UI-001`:** Hero mosaic trang chủ ban đầu dùng 4 thẻ (`1` rộng + `3` nhỏ) để lại 1 khoảng trống lẻ ở hàng dưới → sửa còn **3 thẻ** (`1` rộng + `2` nhỏ) cân khung hoàn toàn (`StorefrontHomeClient.tsx`).
* **`UI-002`:** Trang `/assets` để `PAGE_SIZE = 16` trong lưới 3 cột khiến trang 1 thừa 1 card lẻ cuối hàng → đổi sang `PAGE_SIZE = 18` chia hết cho cả 2 và 3 cột (`BrowseAssetsClient.tsx`).
* **`UI-003`:** `AudioWaveformPlayer` hiển thị `0:00 / 0:00` trước khi stream metadata âm thanh → bổ sung prop `fallbackDurationSec` (`AudioWaveformPlayer.tsx` + `AssetDetailClient.tsx`).

---

## Bảng chi tiết các Test Case đã chạy

### Phase 0 — Monorepo, Architecture & Contracts
| ID | Nội dung kiểm thử | Kết quả |
| :---: | :--- | :---: |
| `P0-01` | `pnpm install --frozen-lockfile` sạch, pass supply-chain policy | PASS |
| `P0-02` | `pnpm typecheck` strict mode qua cả 3 package (`shared`, `api`, `web`) | PASS |
| `P0-03` | Kiểm tra 0 rò rỉ tham chiếu `crawler` trong `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json` | PASS |
| `P0-04` | Kiểm tra khớp 12/12 thư mục module giữa `apps/web/src/modules` và `apps/api/src/modules` | PASS |
| `P0-05` | Kiểm tra `.gitignore` chặn `tools/crawler/`, `.env`, `desktop.ini` và 0 file >50 MB | PASS |
| `P0-06` | `REST_ENDPOINTS` phủ đủ 12 phân hệ, Stripe/PayPal webhooks và SSE stream | PASS |

### Phase 1 — Seed Catalog, Local Media & Business Rules (`apps/web/tests/phase0-1.verify.ts`)
| ID | Nội dung kiểm thử | Kết quả |
| :---: | :--- | :---: |
| `P1-01` | `seed-catalog.json` vượt qua `SeedDatasetSchema.parse()` (126 Assets, 252 Versions) | PASS |
| `P1-02` | 100% ảnh thumbnail (126), file `.glb` (4) và file audio (15) tồn tại cục bộ (>500B), 0 hotlink ngoài | PASS |
| `P1-03` | Toàn vẹn khóa ngoại trên 22 bảng ERD (0 dangling FK giữa Asset/Artist/Category/Tag/Version/Invoice/Review) | PASS |
| `P1-04` | `queryAssets()` chỉ trả về `Approved + OnSale`, lọc đúng search/category/free/onSale/sort | PASS |
| `P1-05` | `BR15-1`: Chặn thêm Asset đã sở hữu hoặc Asset của chính Artist vào giỏ hàng | PASS |
| `P1-06` | `BR16-1 / UC-21`: `validateVoucher()` chặn mã hết hạn, dưới giá tối thiểu, sai cổng thanh toán và sai danh mục (`BUG-002` đã sửa) | PASS |
| `P1-07` | `BR12-1`: `createCommission()` chặn tự đặt và chặn Artist tắt nhận đơn (`BUG-003` đã sửa) | PASS |
| `P1-08` | `UC-16/17/22`: `createOrder()` sinh đồng bộ Order + Transaction + Invoice, mở khóa Library & tăng `salesCount` | PASS |
| `P1-09` | `UC-08`: `reviewAssetModeration()` duyệt Asset chờ kiểm duyệt và ghi `AdminLog` bất biến | PASS |
| `P1-10` | `BR20-1`: `createVoucher()` chặn tạo mã trùng (không phân biệt hoa/thường) | PASS |

### Phase 2 — Storefront UI & Headless Browser E2E (`apps/web/tests/phase2-browser.verify.ts`)
| ID | Nội dung kiểm thử | Kết quả |
| :---: | :--- | :---: |
| `P2-00` | `pnpm lint` (0 error, 0 warning) & `pnpm --filter @nanasprite/web build` (9/9 routes) (`BUG-001`, `BUG-005` đã sửa) | PASS |
| `P2-01` | Cả 8 route (`/`, `/assets`, `/assets/[slug]` 3D & Audio, `/cart`, `/checkout`, `/auth`, `/commissions`) tải sạch: 0 console error, 0 JS exception, 0 HTTP 4xx/5xx | PASS |
| `P2-02` | Không tràn khung ngang (`scrollWidth <= innerWidth`) ở `1440px`, `768px`, `390px` | PASS |
| `P2-03` | Chuyển đổi giao diện Light Studio ↔ Dark Pro Studio cập nhật `data-theme` đúng | PASS |
| `P2-04` | `ThreeGlbViewer` dựng WebGL `<canvas>` thật và hiển thị `tris · mesh` telemetry | PASS |
| `P2-05` | `AudioWaveformPlayer` nạp file `/seed/audio/*`, render đủ 56 cột sóng và thời lượng | PASS |
| `P2-06` | Luồng E2E Cart → Checkout → đổi Stripe sang PayPal tự gỡ `STRIPE15` (`BUG-004` đã sửa) → áp `NANA20` → xuất hóa đơn `INV-NS-2026-*` | PASS |
| `P2-07` | Form đăng ký `/auth` kiểm tra và báo lỗi mật khẩu yếu đúng quy tắc `BR01-1` | PASS |
| `P2-08` | `DemoRoleSwitcher` chuyển đổi mượt giữa `Buyer → Guest → Buyer` | PASS |
| `P2-09` | Kiểm định 100% thuần tiếng Anh: `<html lang="en">` và `0` dấu tiếng Việt trên toàn bộ 8 route | PASS |
| `P2-10` | Xác nhận bảng màu Honey (`#242039/#F19B55/#FFC86A/#FFF0CB`), font `Rubik` + `Figtree` và SVG logo pixel `crispEdges` trên Header/Footer | PASS |

### Phase 3 — Business Rules Unit Suite (`apps/web/tests/phase3-unit.verify.ts`)
| ID | Nội dung kiểm thử | Kết quả |
| :---: | :--- | :---: |
| `P3-01` | `BR03-1` + `BR01-1`: Chặn trùng `@username` & mật khẩu yếu khi cập nhật hồ sơ / đổi mật khẩu | PASS |
| `P3-02` | `BR04-1/2` + `UC-31`: Chặn URL portfolio không hợp lệ (`BUG-008`), chặn nộp trùng đơn Pending, duyệt nâng vai trò `Buyer -> Artist` | PASS |
| `P3-03` | `BR05-2` + `BR06-2`: Chặn bán Asset chưa duyệt; ẩn Asset đã bán vẫn giữ nguyên bản quyền trong Library của Buyer | PASS |
| `P3-04` | `BR07-1/2`: Phiên bản Snapshot tăng dần semver (`0.9.0` bị chặn, `9.9.0` hợp lệ); cấm xóa bản mặc định & bản đã có người mua | PASS |
| `P3-05` | `BR08-2`: Từ chối Asset bắt buộc ghi lý do ≥ 5 ký tự và ghi `REJECT_ASSET` vào `AdminLog` (`BUG-007`) | PASS |
| `P3-06` | `BR09-1`: Chặn tải Asset không sở hữu; tải hợp lệ tăng `downloadCount`, lưu phiên bản và cấp Presigned URL | PASS |
| `P3-07` | **Commission Escrow FSM (`UC-12 → UC-14`, `BR13-1`, `BR14-1`):** `Requested -> AwaitingDeposit -> InProgress (+Invoice Deposit) -> DemoSubmitted -> Revision (chặn vượt hạn mức BR14-1) -> Delivered -> Completed (+Invoice Final & cộng doanh thu Net Artist)` + mở Dispute tạo Report | PASS |
| `P3-08` | `BR18-2` + `BR19-1`: Chặn rút tiền dưới mức tối thiểu `$50`; chặn giải ngân khi Artist có giao dịch `Frozen/Suspicious`; giải ngân thành công khi gỡ cờ | PASS |
| `P3-09` | `BR20-2`: Cấm xóa Voucher đã có lượt dùng (`usedCount > 0`), cho phép xóa Voucher mới chưa dùng | PASS |
| `P3-10` | `UC-23` + `BR23-1`: Hoàn tiền tự động tạo giao dịch `Refund`, cập nhật `Order -> Refunded` và đồng bộ `Invoice -> Refunded` nhưng giữ nguyên các dòng hàng gốc | PASS |
| `P3-11` | `BR27-1` + `UC-28` + `UC-30`: Chặn trả lời đánh giá không phải Asset mình, ghim phản hồi, ẩn đánh giá vi phạm & xử lý ticket Report | PASS |
| `P3-12` | `BR31-1` + `BR32-1` + `BR33-2` + `BR34-2`: Chặn Admin khóa Admin/SuperAdmin; bảo vệ SuperAdmin cuối cùng; cấm xóa Danh mục còn Asset; bắt buộc còn ≥ 1 cổng thanh toán | PASS |

### Phase 3 — Headless Chrome E2E (`apps/web/tests/phase3-browser.verify.ts`)
| ID | Nội dung kiểm thử | Kết quả |
| :---: | :--- | :---: |
| `P3-E2E-01` | `/account` (Buyer): Tải snapshot từ Owned Library & mở Modal Hóa đơn thuế điện tử (`INV-NS-2026-*`, nút Print/PDF) | PASS |
| `P3-E2E-02` | `/studio` (Artist): RBAC Guard chặn Buyer → bấm 1 chạm sang Artist → dựng biểu đồ Recharts Doanh thu & Rating | PASS |
| `P3-E2E-03` | `/admin` (Admin): RBAC Guard chặn Artist → chuyển sang Admin → duyệt thật 1 Asset chờ kiểm duyệt (`3 -> 2`) & duyệt đủ 5 tab nghiệp vụ | PASS |
| `P3-E2E-04` | `/admin/system` (SuperAdmin): RBAC Guard → Audit Log bất biến ghi nhận ngay `APPROVE_ASSET` → kiểm tra Platform Config (`BR34-1`) & biểu đồ GMV/Phí sàn | PASS |
| `P3-E2E-05` | Điều hướng theo vai trò trên `SiteHeader` dropdown & 4 phím tắt workspace trên `DemoRoleSwitcher` | PASS |
| `P3-E2E-06` | Không tràn ngang (`scrollWidth <= innerWidth`) trên 4 route × 3 kích thước (`1440/768/390`) + 100% thuần tiếng Anh (`<html lang="en">`, 0 ký tự có dấu) | PASS |
| `P3-E2E-07` | 0 lỗi console, 0 ngoại lệ JS, 0 lỗi HTTP 4xx/5xx xuyên suốt toàn bộ phiên E2E Phase 3 | PASS |

### Bảng chấm điểm Kiểm định Trực quan & Anti-Slop (Mốc hoàn thiện BTL cuối Phase 3)
| Màn hình kiểm định | Bố cục & Khoảng trắng | Tương phản Honey Light/Dark | Tính đặc thù nghiệp vụ (Zero Slop) | Khả năng thao tác & Responsive | Điểm tổng |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Buyer Workspace (`/account`) | 9.0 | 9.2 | 9.0 | 9.0 | **9.1 / 10** |
| Artist Studio (`/studio` — Assets & Revenue Dark/Light) | 9.0 | 9.3 | 9.2 | 8.8 | **9.1 / 10** |
| Admin Operations Console (`/admin`) | 8.8 | 9.0 | 9.2 | 8.8 | **9.0 / 10** |
| Super Admin System Console (`/admin/system`) | 9.0 | 9.2 | 9.3 | 8.9 | **9.1 / 10** |
