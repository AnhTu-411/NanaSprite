# NanaSprite — Phase QA & Defect Log

Nhật ký kiểm thử tự động và theo dõi lỗi theo từng Phase. Mọi Phase từ Phase 0 đến Phase 6 đều áp dụng quy trình: **Chạy kiểm thử thực tế → Ghi nhận lỗi + nguyên nhân → Sửa mã nguồn → Chạy lại kiểm thử xác nhận PASS 100%**.

---

## Tóm tắt trạng thái các Phase

| Phase | Phạm vi kiểm thử | Kết quả ban đầu | Lỗi phát hiện | Kết quả sau sửa | Lệnh chạy lại |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **Phase 0** | Monorepo, Lockfile, Strict TS, 12-Module Parity, `.gitignore`, REST Contracts | 5/6 PASS (lỗi Lint) | `BUG-001` | **6/6 PASS** | `pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint` |
| **Phase 1** | Seed Zod Schema, 126 Local Media Files, 22-Table FK Integrity, Business Rules | 8/10 PASS | `BUG-002`, `BUG-003` | **10/10 PASS** | `pnpm test:unit` |
| **Phase 2** | ESLint, Production Build, 8-Route Browser E2E, Responsive (`1440/768/390`), 3D GLB, Audio, Checkout | 7/8 E2E + 1 lint warning + 3 UI defects | `BUG-004`, `BUG-005`, `UI-001`–`UI-003` | **10/10 PASS** | `pnpm lint && pnpm build && pnpm test:e2e` |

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
