import assert from "node:assert/strict";
import { MockRestRepository } from "../src/core/api/mock-rest.repository";

interface TestResult {
  id: string;
  name: string;
  status: "PASS" | "FAIL";
  detail: string;
}

const results: TestResult[] = [];

async function runCase(
  id: string,
  name: string,
  fn: () => Promise<string> | string,
) {
  try {
    const detail = await fn();
    results.push({ id, name, status: "PASS", detail });
    console.log(`[PASS] ${id} - ${name}: ${detail}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ id, name, status: "FAIL", detail });
    console.error(`[FAIL] ${id} - ${name}: ${detail}`);
  }
}

async function main() {
  // P3-01: Profile update (BR03-1) & Password policy (BR01-1)
  await runCase(
    "P3-01",
    "Profile username uniqueness (BR03-1) & Password policy (BR01-1)",
    async () => {
      const repo = new MockRestRepository();
      const otherUser = (await repo.getUsers()).find(
        (u) => u.userId !== "usr_buyer_demo",
      )!;
      await assert.rejects(
        () =>
          repo.updateProfile("usr_buyer_demo", {
            username: otherUser.username,
          }),
        /already taken/i,
      );
      const updated = await repo.updateProfile("usr_buyer_demo", {
        fullName: "Alex Mercer QA",
        bio: "Indie dev testing Phase 3.",
      });
      assert.equal(updated.fullName, "Alex Mercer QA");

      await assert.rejects(
        () => repo.changePassword("usr_buyer_demo", "OldPass1!", "weak"),
        /at least 8 characters/i,
      );
      await repo.changePassword(
        "usr_buyer_demo",
        "OldPass1!",
        "StrongPass2026!",
      );
      return "Duplicate username & weak password blocked; valid profile/password updates accepted";
    },
  );

  // P3-02: Apply Artist (BR04-1/2) & Admin Verification Upgrade (UC-31)
  await runCase(
    "P3-02",
    "Artist application validation (BR04-1/2) & role upgrade (UC-31)",
    async () => {
      const repo = new MockRestRepository();
      await assert.rejects(
        () =>
          repo.applyForArtist("usr_buyer_demo", {
            studioName: "PixelForge Studio",
            specialty: "2D Isometric",
            portfolioUrl: "not-a-url",
            payoutInfo: "Stripe •••• 1111",
          }),
        /Portfolio URL must start with http/i,
      );
      const app = await repo.applyForArtist("usr_buyer_demo", {
        studioName: "PixelForge Studio",
        specialty: "2D Isometric",
        portfolioUrl: "https://pixelforge.example",
        payoutInfo: "Stripe •••• 1111",
        isAcceptingCommissions: true,
        commissionBasePrice: 120,
        turnaroundDays: 5,
      });
      assert.equal(app.verificationStatus, "Pending");

      // Duplicate pending submission blocked by BR04-2
      await assert.rejects(
        () =>
          repo.applyForArtist("usr_buyer_demo", {
            studioName: "PixelForge Studio 2",
            specialty: "2D",
            portfolioUrl: "https://pixelforge2.example",
            payoutInfo: "Stripe •••• 2222",
          }),
        /pending Admin review/i,
      );

      const reviewed = await repo.reviewArtistApplication(
        "usr_buyer_demo",
        "usr_admin_demo",
        "Approved",
      );
      assert.equal(reviewed.verificationStatus, "Approved");
      const user = (await repo.getUsers()).find(
        (u) => u.userId === "usr_buyer_demo",
      );
      assert.equal(user?.role, "Artist");
      return "Application validated, approved by Admin, and Buyer upgraded to Artist";
    },
  );

  // P3-03: Asset Upload/Edit (UC-05/06, BR05-2, BR06-2)
  await runCase(
    "P3-03",
    "Asset moderation gate (BR05-2) & buyer library preservation (BR06-2)",
    async () => {
      const repo = new MockRestRepository();
      const created = await repo.createAsset("usr_artist_demo", {
        title: "Honey Pixel Dungeon Kit",
        categoryId: "cat_2d",
        shortSummary: "Crisp modular pixel dungeon tiles for 2D RPGs.",
        description:
          "Modular dungeon tiles, traps, doors, and animated torches designed for Godot and Unity 2D.",
        usageGuide: "Import PNG tileset at 16px PPU with Point filter.",
        price: 14.99,
        discountPercent: 0,
        fileFormat: "PNG / ASEPRITE",
        engineCompatibility: ["Godot 4", "Unity URP"],
        tagIds: ["tag_pixel_art"],
        thumbnailUrl: "/seed/thumbs/ast_001.webp",
        previewUrl: null,
        submitForReview: true,
      });
      assert.equal(created.approvalStatus, "Pending");
      assert.equal(created.saleStatus, "Hidden");

      await assert.rejects(
        () =>
          repo.updateAsset(created.assetId, "usr_artist_demo", {
            saleStatus: "OnSale",
          }),
        /Admin-approved assets/i,
      );

      // Existing purchased asset hidden -> Buyer library still retains it
      const snap = repo.getSnapshot();
      const ownedByBuyer = snap.libraryAssets.find(
        (l) => l.userId === "usr_buyer_demo",
      );
      assert.ok(ownedByBuyer, "Seed buyer should have at least 1 library item");
      const ownedAsset = snap.assets.find(
        (a) => a.assetId === ownedByBuyer.assetId,
      )!;
      await repo.updateAsset(ownedAsset.assetId, ownedAsset.artistId, {
        saleStatus: "Hidden",
      });
      const libAfter = await repo.getLibrary("usr_buyer_demo");
      assert.ok(
        libAfter.some((l) => l.assetId === ownedAsset.assetId),
        "Hidden asset must remain in existing Buyer library",
      );
      return "Unapproved OnSale blocked (BR05-2); hiding sold asset kept Buyer library intact (BR06-2)";
    },
  );

  // P3-04: Snapshot Semver & Immutability (UC-07, BR07-1, BR07-2)
  await runCase(
    "P3-04",
    "Snapshot ascending semver (BR07-2) & immutability guard (BR07-1)",
    async () => {
      const repo = new MockRestRepository();
      const artistAsset = repo
        .getSnapshot()
        .assets.find((a) => a.artistId === "usr_artist_demo" && a.salesCount > 0)!;
      assert.ok(artistAsset);

      await assert.rejects(
        () =>
          repo.publishAssetVersion(artistAsset.assetId, "usr_artist_demo", {
            versionNumber: "0.9.0",
            changelog: "Invalid lower version",
            fileSizeBytes: 5_000_000,
          }),
        /strictly greater than/i,
      );

      const published = await repo.publishAssetVersion(
        artistAsset.assetId,
        "usr_artist_demo",
        {
          versionNumber: "9.9.0",
          changelog: "Added HDRP materials and LOD3 meshes.",
          fileSizeBytes: 12_000_000,
        },
      );
      assert.equal(published.versionNumber, "9.9.0");
      assert.equal(published.isDefault, true);

      // Cannot delete default snapshot OR any snapshot on a purchased asset
      await assert.rejects(
        () =>
          repo.deleteAssetVersion(
            artistAsset.assetId,
            published.versionId,
            "usr_artist_demo",
          ),
        /immutable|default snapshot/i,
      );
      const oldVer = repo
        .getSnapshot()
        .assetVersions.find(
          (v) => v.assetId === artistAsset.assetId && !v.isDefault,
        );
      if (oldVer) {
        await assert.rejects(
          () =>
            repo.deleteAssetVersion(
              artistAsset.assetId,
              oldVer.versionId,
              "usr_artist_demo",
            ),
          /immutable|default snapshot/i,
        );
      }
      return `Published v9.9.0 cleanly; blocked lower semver and deletion on purchased asset ${artistAsset.assetId}`;
    },
  );

  // P3-05: Admin Asset Rejection Reason (UC-08, BR08-2)
  await runCase(
    "P3-05",
    "Admin rejection mandatory reason (BR08-2) & Audit Log",
    async () => {
      const repo = new MockRestRepository();
      const pending = repo
        .getSnapshot()
        .assets.find((a) => a.approvalStatus === "Pending")!;
      assert.ok(pending);

      await assert.rejects(
        () =>
          repo.reviewAssetModeration(
            pending.assetId,
            "usr_admin_demo",
            "Rejected",
            "no",
          ),
        /rejection reason/i,
      );

      const rejected = await repo.reviewAssetModeration(
        pending.assetId,
        "usr_admin_demo",
        "Rejected",
        "Missing normal maps and license README inside archive.",
      );
      assert.equal(rejected.approvalStatus, "Rejected");
      const logs = await repo.getAdminLogs();
      assert.ok(
        logs.some(
          (l) =>
            l.actionType === "REJECT_ASSET" && l.targetId === pending.assetId,
        ),
      );
      return `Rejected ${pending.assetId} with BR08-2 reason and logged REJECT_ASSET`;
    },
  );

  // P3-06: Library Download Guard & Counter (UC-09, BR09-1)
  await runCase(
    "P3-06",
    "Owned library snapshot download & unowned guard (BR09-1)",
    async () => {
      const repo = new MockRestRepository();
      const owned = (await repo.getLibrary("usr_buyer_demo"))[0]!;
      const before = owned.downloadCount;

      await assert.rejects(
        () =>
          repo.recordLibraryDownload(
            "usr_buyer_demo",
            "ast_nonexistent_999",
            "1.0.0",
          ),
        /do not own this asset/i,
      );

      const res = await repo.recordLibraryDownload(
        "usr_buyer_demo",
        owned.assetId,
        "1.0.0",
      );
      assert.equal(res.libraryItem.downloadCount, before + 1);
      assert.equal(res.libraryItem.lastDownloadedVersion, "1.0.0");
      assert.ok(res.downloadUrl.includes("sig=presigned_"));
      return `Download counter ${before} -> ${res.libraryItem.downloadCount} with presigned URL`;
    },
  );

  // P3-07: Full Commission Escrow State Machine (UC-12 -> UC-14, BR13-1, BR14-1)
  await runCase(
    "P3-07",
    "Commission escrow lifecycle, invoices & revision cap (BR14-1)",
    async () => {
      const repo = new MockRestRepository();
      const artistBefore = repo
        .getSnapshot()
        .artistProfiles.find((p) => p.artistId === "usr_artist_demo")!.revenue;

      const com = await repo.createCommission("usr_buyer_demo", {
        artistId: "usr_artist_demo",
        title: "Custom Boss Character Rig",
        requirements:
          "Stylized low-poly boss character under 12k tris with 4 animations in GLB.",
        budget: 250,
        deadline: "2026-12-30",
        referenceUrls: [],
      });
      assert.equal(com.progressStatus, "Requested");

      // Artist cannot upload demo before deposit (BR13-1)
      await assert.rejects(
        () =>
          repo.artistUploadCommissionDemo(com.commissionId, "usr_artist_demo", {
            demoUrl: "/seed/thumbs/ast_001.webp",
            note: "Premature demo",
          }),
        /Escrow deposit must be completed/i,
      );

      const accepted = await repo.artistRespondCommission(
        com.commissionId,
        "usr_artist_demo",
        "Accept",
        { budget: 250, revisionLimit: 1 },
      );
      assert.equal(accepted.progressStatus, "AwaitingDeposit");
      assert.equal(accepted.depositAmount, 100);

      const dep = await repo.buyerPayCommissionDeposit(
        com.commissionId,
        "usr_buyer_demo",
        "Stripe",
      );
      assert.equal(dep.commission.progressStatus, "InProgress");
      assert.equal(dep.invoice.invoiceType, "CommissionDeposit");
      assert.equal(dep.invoice.totalAmount, 100);

      await repo.artistUploadCommissionDemo(com.commissionId, "usr_artist_demo", {
        demoUrl: "/seed/thumbs/ast_002.webp",
        note: "WIP blockout and topology preview",
      });

      // Round 1 revision allowed
      const rev1 = await repo.buyerRequestCommissionRevision(
        com.commissionId,
        "usr_buyer_demo",
        "Please broaden the shoulder armor silhouette.",
      );
      assert.equal(rev1.progressStatus, "InProgress");

      await repo.artistUploadCommissionDemo(com.commissionId, "usr_artist_demo", {
        demoUrl: "/seed/thumbs/ast_003.webp",
        note: "Updated armor proportions",
      });

      // Round 2 exceeds revisionLimit=1 -> BR14-1
      await assert.rejects(
        () =>
          repo.buyerRequestCommissionRevision(
            com.commissionId,
            "usr_buyer_demo",
            "One more armor tweak please.",
          ),
        /Revision limit reached/i,
      );

      await repo.artistDeliverCommission(com.commissionId, "usr_artist_demo", {
        deliverableUrl: "/api/v1/commissions/final.zip",
        note: "Final rigged GLB + PBR textures.",
      });

      const done = await repo.buyerApproveAndCompleteCommission(
        com.commissionId,
        "usr_buyer_demo",
        "PayPal",
      );
      assert.equal(done.commission.progressStatus, "Completed");
      assert.equal(done.invoice.invoiceType, "CommissionFinal");
      assert.equal(done.invoice.totalAmount, 150);

      const artistAfter = repo
        .getSnapshot()
        .artistProfiles.find((p) => p.artistId === "usr_artist_demo")!.revenue;
      assert.ok(artistAfter > artistBefore, "Artist net revenue must increase");

      // Also verify dispute on another seeded commission
      const disputeRes = await repo.openCommissionDispute(
        "com_2026_01",
        "usr_buyer_demo",
        "Demo rig weights break during idle animation loop.",
      );
      assert.equal(disputeRes.commission.progressStatus, "Disputed");
      assert.equal(disputeRes.report.targetType, "Commission");
      return `Escrow flow Completed (Deposit $100 + Final $150), BR14-1 enforced, Artist net +$${(artistAfter - artistBefore).toFixed(2)}`;
    },
  );

  // P3-08: Withdrawals (BR18-2) & Suspicious Risk Hold (BR19-1)
  await runCase(
    "P3-08",
    "Withdrawal min/balance limits (BR18-2) & risk freeze block (BR19-1)",
    async () => {
      const repo = new MockRestRepository();
      await assert.rejects(
        () =>
          repo.createWithdrawalRequest("usr_artist_demo", {
            amount: 15,
            payoutDestination: "Stripe •••• 4242",
          }),
        /Minimum withdrawal amount/i,
      );

      const wd = await repo.createWithdrawalRequest("usr_artist_demo", {
        amount: 100,
        payoutDestination: "Stripe •••• 4242",
      });
      assert.equal(wd.status, "Pending");

      // Flag a transaction belonging to usr_artist_demo -> BR19-1 must block payout
      const flaggedTxn = repo.getSnapshot().transactions.find(
        (t) => t.userId === "usr_artist_demo",
      );
      if (flaggedTxn) {
        await repo.toggleTransactionSuspicious(
          flaggedTxn.transactionId,
          "usr_admin_demo",
          true,
          "Chargeback probe",
        );
        await assert.rejects(
          () =>
            repo.reviewWithdrawalRequest(
              wd.withdrawalId,
              "usr_admin_demo",
              "Disbursed",
            ),
          /flagged or frozen suspicious/i,
        );
        await repo.toggleTransactionSuspicious(
          flaggedTxn.transactionId,
          "usr_admin_demo",
          false,
        );
      }

      const disbursed = await repo.reviewWithdrawalRequest(
        wd.withdrawalId,
        "usr_admin_demo",
        "Disbursed",
        "Cleared and paid out",
      );
      assert.equal(disbursed.status, "Disbursed");
      return "BR18-2 min limit, BR19-1 frozen-txn payout hold, and disbursement verified";
    },
  );

  // P3-09: Voucher deletion protection (BR20-2)
  await runCase(
    "P3-09",
    "Voucher delete protection on redeemed codes (BR20-2)",
    async () => {
      const repo = new MockRestRepository();
      const usedVoucher = repo
        .getSnapshot()
        .vouchers.find((v) => v.usedCount > 0)!;
      assert.ok(usedVoucher);

      await assert.rejects(
        () => repo.deleteVoucher(usedVoucher.voucherId, "usr_admin_demo"),
        /cannot be deleted/i,
      );

      const fresh = await repo.createVoucher("usr_admin_demo", {
        code: "UNUSED99",
        description: "Test unused promo",
        discountType: "FixedAmount",
        discountValue: 5,
        minOrderValue: 10,
        maxUses: 20,
        scopeType: "All",
        scopeTargets: [],
        validFrom: new Date().toISOString(),
        validTo: "2027-01-01T00:00:00Z",
      });
      await repo.deleteVoucher(fresh.voucherId, "usr_admin_demo");
      assert.ok(
        !repo
          .getSnapshot()
          .vouchers.some((v) => v.voucherId === fresh.voucherId),
      );
      return `Blocked deleting redeemed ${usedVoucher.code}; deleted unused UNUSED99`;
    },
  );

  // P3-10: Refund -> Invoice Status Sync (UC-23, BR23-1)
  await runCase(
    "P3-10",
    "Refund syncs linked Invoice to Refunded preserving line items (BR23-1)",
    async () => {
      const repo = new MockRestRepository();
      const purchaseTxn = repo
        .getSnapshot()
        .transactions.find((t) => t.type === "Purchase" && t.orderId)!;
      assert.ok(purchaseTxn);
      const orderBefore = repo
        .getSnapshot()
        .orders.find((o) => o.orderId === purchaseTxn.orderId)!;
      const itemsCountBefore = orderBefore.items.length;

      const { refundTxn, updatedInvoice } = await repo.refundTransaction(
        purchaseTxn.transactionId,
        "usr_admin_demo",
        "Corrupted archive verified by QA within 14-day window.",
      );
      assert.equal(refundTxn.type, "Refund");
      assert.equal(updatedInvoice?.status, "Refunded");
      assert.ok(updatedInvoice?.statusReason?.includes("14-day"));

      const orderAfter = repo
        .getSnapshot()
        .orders.find((o) => o.orderId === purchaseTxn.orderId)!;
      assert.equal(orderAfter.status, "Refunded");
      assert.equal(orderAfter.items.length, itemsCountBefore);
      return `Refund ${refundTxn.transactionId} synced ${updatedInvoice?.invoiceNumber} -> Refunded (${itemsCountBefore} line items preserved)`;
    },
  );

  // P3-11: Review Replies/Moderation & Support Resolution (BR27-1, UC-28, UC-30)
  await runCase(
    "P3-11",
    "Artist review reply/pin (BR27-1), Admin hide (UC-28) & ticket resolution (UC-30)",
    async () => {
      const repo = new MockRestRepository();
      const rev = repo.getSnapshot().reviews.find((r) => r.status === "Visible")!;
      const asset = repo
        .getSnapshot()
        .assets.find((a) => a.assetId === rev.assetId)!;

      await assert.rejects(
        () => repo.replyToReview(rev.reviewId, "usr_buyer_demo", "Not owner"),
        /own assets/i,
      );
      const replied = await repo.replyToReview(
        rev.reviewId,
        asset.artistId,
        "Thanks for the feedback! Patch v1.2 is live.",
      );
      assert.ok(replied.reply);
      const beforePinned = replied.reply.isPinned;
      const pinned = await repo.togglePinReviewReply(
        rev.reviewId,
        asset.artistId,
      );
      assert.equal(pinned.reply?.isPinned, !beforePinned);

      await repo.moderateReviewStatus(
        rev.reviewId,
        "usr_admin_demo",
        "Hidden",
        "Temporary moderation check",
      );
      const publicReviews = await repo.getReviewsByAsset(rev.assetId);
      assert.ok(!publicReviews.some((r) => r.reviewId === rev.reviewId));

      const rpt = repo.getSnapshot().reports[0]!;
      const resolved = await repo.resolveReport(
        rpt.reportId,
        "usr_admin_demo",
        "Resolved",
        "Verified evidence and completed resolution.",
      );
      assert.equal(resolved.status, "Resolved");
      assert.ok(resolved.resolvedAt);
      return "BR27-1 owner check, reply pin, Hidden filter, and report resolution passed";
    },
  );

  // P3-12: RBAC Hierarchy (BR31-1, BR32-1), Taxonomy (BR33-2) & Config (BR34-2)
  await runCase(
    "P3-12",
    "RBAC guards (BR31-1/BR32-1), Category non-empty guard (BR33-2) & Payment gateway guard (BR34-2)",
    async () => {
      const repo = new MockRestRepository();
      // BR31-1: Admin cannot suspend SuperAdmin
      await assert.rejects(
        () =>
          repo.updateUserAccountStatus(
            "usr_superadmin_demo",
            "usr_admin_demo",
            "Suspended",
          ),
        /cannot modify Admin or SuperAdmin/i,
      );

      // BR32-1: Cannot demote or suspend the sole active SuperAdmin
      await assert.rejects(
        () =>
          repo.updateUserRole(
            "usr_superadmin_demo",
            "usr_superadmin_demo",
            "Admin",
          ),
        /SuperAdmin/i,
      );
      await assert.rejects(
        () =>
          repo.updateUserAccountStatus(
            "usr_superadmin_demo",
            "usr_superadmin_demo",
            "Suspended",
          ),
        /SuperAdmin/i,
      );

      // BR33-2: Cannot delete category with assets, can create+delete empty category
      await assert.rejects(
        () => repo.deleteCategory("usr_superadmin_demo", "cat_3d"),
        /still belong to it/i,
      );
      const emptyCat = await repo.createCategory("usr_superadmin_demo", {
        name: "Procedural Shaders QA",
        parentId: null,
        description: "Temporary QA category",
      });
      await repo.deleteCategory("usr_superadmin_demo", emptyCat.categoryId);

      // BR34-2: Cannot disable all payment gateways
      await assert.rejects(
        () =>
          repo.updateSystemConfig(
            "usr_superadmin_demo",
            "payment_gateways_enabled",
            "",
          ),
        /At least one payment gateway/i,
      );
      const updatedCfg = await repo.updateSystemConfig(
        "usr_superadmin_demo",
        "platform_fee_percent",
        "12",
      );
      assert.equal(updatedCfg.configValue, "12");
      return "BR31-1, BR32-1, BR33-2, and BR34-2 all enforced accurately";
    },
  );

  const failed = results.filter((r) => r.status === "FAIL");
  console.log(
    `\nPhase 3 Business-Rule Unit Summary: ${results.length - failed.length}/${results.length} PASS`,
  );
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
