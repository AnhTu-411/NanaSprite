# NanaSprite — Game Asset Marketplace & Commission Platform

A modular monolith, TypeScript-first **Game Asset Marketplace** featuring pre-made digital game assets (3D, 2D, VFX & Shaders, Audio, UI Kits, Templates & Tools), versioned snapshots, escrow-backed **Artist Commissions**, and multi-role governance (`Guest`, `Buyer`, `Artist`, `Admin`, `Super Admin`).

## Architecture (Monorepo + 12-Module Modular Monolith)

```text
game-asset-marketplace/
├── apps/
│   ├── web/              # Next.js 15 (App Router, React 19, Tailwind v4, Light/Dark Studio)
│   └── api/              # NestJS Modular Monolith — 12 @Module() + REST API /api/v1 + SSE
├── packages/
│   └── shared/           # Domain entities, enums, Zod validators & REST API contracts
└── turbo.json
```

## The 12 Domain Modules

1. `identity-access` (UC-01 → UC-04) — Auth, Profile, Apply Artist
2. `assets-catalog` (UC-05 → UC-08) — Asset Upload, Management, Snapshots, Moderation
3. `discovery-library` (UC-09 → UC-11) — Search/Filter, Wishlist, Owned Library & Downloads
4. `commissions` (UC-12 → UC-14) — Custom Commission Requests, Terms, Demo Progress, Escrow
5. `cart-orders` (UC-15 → UC-16) — Cart, Buylist, Checkout & Order Creation
6. `finance-payments` (UC-17 → UC-19) — Stripe/PayPal Payment Processing, Artist Revenue, Payouts
7. `vouchers` (UC-20 → UC-21) — Promo Voucher Setup, Rules & Lookup
8. `invoices` (UC-22 → UC-25) — Auto Invoice Generation, Status Sync, PDF Export & History
9. `reviews` (UC-26 → UC-28) — Verified Buyer Ratings, Media Reviews, Artist Replies & Analytics
10. `support-reports` (UC-29 → UC-30) — Violation Reports, Refund Disputes & Admin Resolution
11. `users-staff` (UC-31 → UC-32) — User Moderation, Artist Approvals, Admin RBAC & Audit Logs
12. `system-admin` (UC-33 → UC-35) — Categories/Tags Tree, Platform Parameters & Revenue Reports

## Quick Start

```bash
pnpm install
pnpm dev            # Run NanaSprite web app (http://localhost:3000)
pnpm typecheck      # Strict TypeScript check across all workspaces
pnpm build          # Production build check
```

## Demo Asset Attribution

Demo seed previews use open-licensed community assets (CC0 / CC-BY) from Kenney.nl, OpenGameArt.org, Khronos glTF Sample Assets, and attributed indie creator packs.
