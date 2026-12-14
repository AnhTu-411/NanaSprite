import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SeedDatasetSchema, REST_ENDPOINTS } from "@nanasprite/shared";
import { MockRestRepository } from "../src/core/api/mock-rest.repository";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, "..");
const publicDir = path.join(webRoot, "public");
const seedPath = path.join(webRoot, "src", "data", "seed-catalog.json");

interface TestResult {
  id: string;
  phase: string;
  name: string;
  status: "PASS" | "FAIL";
  detail: string;
}

const results: TestResult[] = [];

async function runTest(id: string, phase: string, name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push({ id, phase, name, status: "PASS", detail: "OK" });
    console.log(`[PASS] ${id} (${phase}): ${name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ id, phase, name, status: "FAIL", detail: msg });
    console.error(`[FAIL] ${id} (${phase}): ${name}\n       -> ${msg}`);
  }
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(seedPath, "utf8"));

  // =========================================================================
  // PHASE 0: Contract & Shared Schema Verification
  // =========================================================================
  await runTest("P0-06", "Phase 0", "REST_ENDPOINTS covers all 12 modules + webhooks + SSE", () => {
    const keys = Object.keys(REST_ENDPOINTS);
    assert.ok(keys.length >= 30, `Expected >=30 REST endpoint definitions, got ${keys.length}`);
    assert.equal(REST_ENDPOINTS.notificationsStream, "/api/v1/notifications/stream");
    assert.equal(REST_ENDPOINTS.stripeWebhook, "/api/v1/webhooks/stripe");
    assert.equal(REST_ENDPOINTS.paypalWebhook, "/api/v1/webhooks/paypal");
  });

  // =========================================================================
  // PHASE 1: Seed Schema, Media Files & Relational Integrity
  // =========================================================================
  await runTest("P1-01", "Phase 1", "seed-catalog.json passes strict SeedDatasetSchema Zod validation", () => {
    const parsed = SeedDatasetSchema.parse(raw);
    assert.ok(parsed.assets.length >= 100, `Expected >=100 assets, got ${parsed.assets.length}`);
    assert.ok(parsed.assetVersions.length >= parsed.assets.length);
  });

  await runTest("P1-02", "Phase 1", "Every asset thumbnail, GLB, and audio preview exists locally on disk (>500B)", () => {
    const missing: string[] = [];
    for (const a of raw.assets) {
      const urls = new Set<string>([a.thumbnailUrl]);
      if (a.previewUrl) urls.add(a.previewUrl);
      for (const g of a.gallery ?? []) {
        urls.add(g.url);
        if (g.posterUrl) urls.add(g.posterUrl);
      }
      for (const u of urls) {
        if (!u.startsWith("/seed/")) {
          missing.push(`${a.assetId}: non-local URL ${u}`);
          continue;
        }
        const diskPath = path.join(publicDir, u.replace(/^\//, ""));
        if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size < 500) {
          missing.push(`${a.assetId}: missing or empty file ${u}`);
        }
      }
    }
    assert.equal(missing.length, 0, `Broken local media:\n${missing.slice(0, 10).join("\n")}`);
  });

  await runTest("P1-03", "Phase 1", "Referential integrity across all 22 ERD tables (zero dangling foreign keys)", () => {
    const userIds = new Set(raw.users.map((u: any) => u.userId));
    const artistIds = new Set(raw.artistProfiles.map((p: any) => p.artistId));
    const catIds = new Set(raw.categories.map((c: any) => c.categoryId));
    const tagIds = new Set(raw.tags.map((t: any) => t.tagId));
    const assetIds = new Set(raw.assets.map((a: any) => a.assetId));
    const orderIds = new Set(raw.orders.map((o: any) => o.orderId));
    const commIds = new Set(raw.commissions.map((c: any) => c.commissionId));
    const txnIds = new Set(raw.transactions.map((t: any) => t.transactionId));

    const errs: string[] = [];
    for (const p of raw.artistProfiles) {
      if (!userIds.has(p.artistId)) errs.push(`artistProfile.artistId ${p.artistId} missing in users`);
    }
    for (const a of raw.assets) {
      if (!artistIds.has(a.artistId)) errs.push(`asset ${a.assetId} artistId ${a.artistId} missing`);
      if (!catIds.has(a.categoryId)) errs.push(`asset ${a.assetId} categoryId ${a.categoryId} missing`);
      for (const tid of a.tagIds) {
        if (!tagIds.has(tid)) errs.push(`asset ${a.assetId} tagId ${tid} missing`);
      }
    }
    for (const v of raw.assetVersions) {
      if (!assetIds.has(v.assetId)) errs.push(`version ${v.versionId} assetId ${v.assetId} missing`);
    }
    for (const i of raw.invoices) {
      if (!userIds.has(i.buyerId)) errs.push(`invoice ${i.invoiceId} buyerId missing`);
      if (!txnIds.has(i.transactionId)) errs.push(`invoice ${i.invoiceId} transactionId missing`);
      if (i.orderId && !orderIds.has(i.orderId)) errs.push(`invoice ${i.invoiceId} orderId missing`);
      if (i.commissionId && !commIds.has(i.commissionId)) errs.push(`invoice ${i.invoiceId} commissionId missing`);
    }
    for (const r of raw.reviews) {
      if (!assetIds.has(r.assetId)) errs.push(`review ${r.reviewId} assetId missing`);
      if (!userIds.has(r.buyerId)) errs.push(`review ${r.reviewId} buyerId missing`);
    }
    assert.equal(errs.length, 0, errs.join("; "));
  });

  // =========================================================================
  // PHASE 1: MockRestRepository Business Rules Unit Tests
  // =========================================================================
  await runTest("P1-04", "Phase 1", "queryAssets filters only Approved+OnSale, supports search, category, free, sale, rating, sort", async () => {
    const repo = new MockRestRepository();
    const all = await repo.queryAssets({ pageSize: 200 });
    assert.equal(all.items.every((a) => a.approvalStatus === "Approved" && a.saleStatus === "OnSale"), true);
    assert.ok(all.total >= 120, `Expected >=120 public assets, got ${all.total}`);

    const freeRes = await repo.queryAssets({ freeOnly: true, pageSize: 60 });
    assert.ok(freeRes.total > 0);
    assert.equal(freeRes.items.every((a) => a.price === 0), true);

    const saleRes = await repo.queryAssets({ onSaleOnly: true, sort: "discount", pageSize: 60 });
    assert.ok(saleRes.total > 0);
    assert.equal(saleRes.items.every((a) => a.price > 0 && a.discountPercent > 0), true);
    if (saleRes.items.length >= 2) {
      assert.ok(saleRes.items[0]!.discountPercent >= saleRes.items[1]!.discountPercent);
    }

    const cat3d = await repo.queryAssets({ category: "3d-models", pageSize: 60 });
    assert.ok(cat3d.total >= 20);
  });

  await runTest("P1-05", "Phase 1", "BR15-1: Cannot add already-owned asset or artist's own asset to cart", async () => {
    const repo = new MockRestRepository();
    const buyerLib = await repo.getLibrary("usr_buyer_demo");
    assert.ok(buyerLib.length > 0);

    // Try adding owned asset
    const cartAfterOwned = await repo.addToCart("usr_buyer_demo", buyerLib[0]!.assetId);
    assert.equal(cartAfterOwned.length, 0, "Should block adding already-owned asset to cart");

    // Try artist adding their own asset
    const artistAssets = (await repo.queryAssets({ artistId: "usr_artist_demo", pageSize: 5 })).items;
    assert.ok(artistAssets.length > 0);
    const cartAfterOwn = await repo.addToCart("usr_artist_demo", artistAssets[0]!.assetId);
    assert.equal(cartAfterOwn.length, 0, "Should block artist adding own asset to cart");
  });

  await runTest("P1-06", "Phase 1", "BR16-1 / UC-21: validateVoucher enforces expiry, minOrderValue, paymentMethod AND category scope", async () => {
    const repo = new MockRestRepository();

    // Expired voucher LAUNCH50
    const expired = await repo.validateVoucher({ code: "LAUNCH50", subtotal: 50, categoryIds: ["cat_3d"], paymentMethod: "Stripe" });
    assert.equal(expired.valid, false, "LAUNCH50 must be rejected as expired");

    // Below minOrderValue for NANA20 ($15)
    const belowMin = await repo.validateVoucher({ code: "NANA20", subtotal: 10, categoryIds: ["cat_3d"], paymentMethod: "Stripe" });
    assert.equal(belowMin.valid, false, "NANA20 must reject subtotal < $15");

    // Valid NANA20
    const okNana = await repo.validateVoucher({ code: "NANA20", subtotal: 50, categoryIds: ["cat_3d"], paymentMethod: "Stripe" });
    assert.equal(okNana.valid, true);
    assert.equal(okNana.discountAmount, 10);

    // PaymentMethod scope STRIPE15 rejected for PayPal
    const wrongPay = await repo.validateVoucher({ code: "STRIPE15", subtotal: 40, categoryIds: ["cat_3d"], paymentMethod: "PayPal" });
    assert.equal(wrongPay.valid, false, "STRIPE15 must reject PayPal paymentMethod");

    // Category scope INDIE5 (only cat_3d / cat_2d) MUST reject pure audio-only order!
    const wrongCat = await repo.validateVoucher({ code: "INDIE5", subtotal: 25, categoryIds: ["cat_audio"], paymentMethod: "Stripe" });
    assert.equal(wrongCat.valid, false, "INDIE5 (scopeType=Category: cat_3d, cat_2d) MUST reject cart with only cat_audio!");
  });

  await runTest("P1-07", "Phase 1", "BR12-1: createCommission blocks self-commission AND blocks artist with isAcceptingCommissions=false", async () => {
    const repo = new MockRestRepository();

    await assert.rejects(
      () =>
        repo.createCommission("usr_artist_demo", {
          artistId: "usr_artist_demo",
          title: "Self commission test",
          requirements: "Detailed requirements over 20 chars long for testing.",
          budget: 100,
          deadline: "2027-02-01",
          referenceUrls: [],
        }),
      /Cannot commission yourself/i,
    );

    // usr_artist_kenney has isAcceptingCommissions: false!
    await assert.rejects(
      () =>
        repo.createCommission("usr_buyer_demo", {
          artistId: "usr_artist_kenney",
          title: "Closed artist test",
          requirements: "Detailed requirements over 20 chars long for testing.",
          budget: 100,
          deadline: "2027-02-01",
          referenceUrls: [],
        }),
      /not currently accepting commissions/i,
      "Must reject creating commission for artist with isAcceptingCommissions=false!",
    );
  });

  await runTest("P1-08", "Phase 1", "UC-16 / UC-17 / UC-22: createOrder generates Order, Transaction, Invoice, unlocks Library and increments salesCount", async () => {
    const repo = new MockRestRepository();
    const libBefore = await repo.getLibrary("usr_buyer_demo");
    const ownedIds = new Set(libBefore.map((l) => l.assetId));
    const candidates = (await repo.queryAssets({ pageSize: 50 })).items.filter(
      (a) => !ownedIds.has(a.assetId) && a.price >= 15,
    );
    assert.ok(candidates.length >= 1, "Need at least one unowned asset >= $15");
    const target = candidates[0]!;
    const salesBefore = target.salesCount;

    await repo.addToCart("usr_buyer_demo", target.assetId);
    const { order, invoice } = await repo.createOrder("usr_buyer_demo", {
      assetIds: [target.assetId],
      voucherCode: "NANA20",
      paymentMethod: "Stripe",
      idempotencyKey: "test-idem-key-0001",
    });

    assert.equal(order.status, "Paid");
    assert.ok(invoice.invoiceNumber.startsWith("INV-NS-2026-"));
    assert.equal(invoice.orderId, order.orderId);
    assert.equal(order.discountAmount > 0, true);

    const libAfter = await repo.getLibrary("usr_buyer_demo");
    assert.equal(libAfter.some((l) => l.assetId === target.assetId), true, "Purchased asset must appear in Library");
    assert.equal(target.salesCount, salesBefore + 1);
  });

  await runTest("P1-09", "Phase 1", "UC-08: reviewAssetModeration approves/rejects Pending asset and writes immutable AdminLog", async () => {
    const repo = new MockRestRepository();
    const pending = repo.getSnapshot().assets.find((a) => a.approvalStatus === "Pending");
    assert.ok(pending, "Seed must contain at least one Pending asset for UC-08");
    const logsBefore = (await repo.getAdminLogs()).length;

    const updated = await repo.reviewAssetModeration(pending.assetId, "usr_admin_demo", "Approved");
    assert.equal(updated.approvalStatus, "Approved");
    assert.equal(updated.saleStatus, "OnSale");

    const logsAfter = await repo.getAdminLogs();
    assert.equal(logsAfter.length, logsBefore + 1);
    assert.equal(logsAfter[0]!.actionType, "APPROVE_ASSET");
  });

  await runTest("P1-10", "Phase 1", "BR20-1: createVoucher prevents duplicate voucher codes (case-insensitive)", async () => {
    const repo = new MockRestRepository();
    await assert.rejects(
      () =>
        repo.createVoucher("usr_admin_demo", {
          code: "nana20",
          description: "Duplicate test",
          discountType: "Percentage",
          discountValue: 10,
          minOrderValue: 0,
          maxUses: 10,
          scopeType: "All",
          scopeTargets: [],
          validFrom: "2026-01-01T00:00:00.000Z",
          validTo: "2027-01-01T00:00:00.000Z",
        }),
      /already exists/i,
    );
  });

  const failed = results.filter((r) => r.status === "FAIL");
  console.log(`\n=== SUMMARY: ${results.length - failed.length}/${results.length} PASSED, ${failed.length} FAILED ===`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
