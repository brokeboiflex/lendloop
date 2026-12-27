import test from "node:test";
import assert from "node:assert/strict";

import {
  buildOverdueIdempotencyKey,
  canActOnLoanAsLender,
  canDeleteTool,
  canEditTool,
  canViewAdminPanel,
  toPublicToolProjection,
  validateBorrowRequest,
  validateLoanTransition,
} from "../convex/lib/rules.ts";

const userAlice = { _id: "u_alice", role: "user" };
const userBob = { _id: "u_bob", role: "user" };
const adminSam = { _id: "u_admin", role: "admin" };

const aliceDrill = {
  _id: "t_1",
  ownerId: "u_alice",
  name: "DeWalt 20V Max Cordless Drill",
  category: "power-tools",
  condition: "good",
  description: "Two batteries and charger included.",
  imageUrl: "/tools/drill.jpg",
  isAvailable: true,
};

test("RBAC: only owner can edit a listing (even admin cannot edit others)", () => {
  assert.equal(canEditTool(userAlice, aliceDrill), true);
  assert.equal(canEditTool(userBob, aliceDrill), false);
  assert.equal(canEditTool(adminSam, aliceDrill), false);
});

test("RBAC: owner or admin can remove a listing; other users cannot", () => {
  assert.equal(canDeleteTool(userAlice, aliceDrill), true);
  assert.equal(canDeleteTool(adminSam, aliceDrill), true);
  assert.equal(canDeleteTool(userBob, aliceDrill), false);
});

test("RBAC: only the tool lender can approve, decline, or mark a loan returned", () => {
  const loan = {
    _id: "l_1",
    lenderId: "u_alice",
    borrowerId: "u_bob",
    status: "pending",
  };
  assert.equal(canActOnLoanAsLender(userAlice, loan), true);
  assert.equal(canActOnLoanAsLender(userBob, loan), false);
  assert.equal(canActOnLoanAsLender(adminSam, loan), false);
});

test("RBAC: admin panel requires admin role", () => {
  assert.equal(canViewAdminPanel(adminSam), true);
  assert.equal(canViewAdminPanel(userAlice), false);
});

test("Borrow validation rejects self-borrowing, bad dates, and unavailable tools", () => {
  assert.equal(
    validateBorrowRequest({
      borrowerId: "u_alice",
      tool: aliceDrill,
      startDate: "2026-12-28",
      endDate: "2026-12-30",
    }).ok,
    false
  );

  assert.equal(
    validateBorrowRequest({
      borrowerId: "u_bob",
      tool: aliceDrill,
      startDate: "2026-12-30",
      endDate: "2026-12-28",
    }).ok,
    false
  );

  assert.equal(
    validateBorrowRequest({
      borrowerId: "u_bob",
      tool: { ...aliceDrill, isAvailable: false },
      startDate: "2026-12-28",
      endDate: "2026-12-30",
    }).ok,
    false
  );

  assert.equal(
    validateBorrowRequest({
      borrowerId: "u_bob",
      tool: aliceDrill,
      startDate: "2026-12-28",
      endDate: "2026-12-30",
    }).ok,
    true
  );
});

test("Loan state machine only allows valid status transitions", () => {
  assert.equal(validateLoanTransition("pending", "approved").ok, true);
  assert.equal(validateLoanTransition("pending", "declined").ok, true);
  assert.equal(validateLoanTransition("pending", "returned").ok, false);
  assert.equal(validateLoanTransition("approved", "returned").ok, true);
  assert.equal(validateLoanTransition("approved", "declined").ok, false);
  assert.equal(validateLoanTransition("returned", "approved").ok, false);
});

test("Public projection exposes only _id, name, category, and imageUrl (never ownerId, description, condition, or isAvailable)", () => {
  const pub = toPublicToolProjection(aliceDrill);
  assert.deepEqual(Object.keys(pub).sort(), [
    "_id",
    "category",
    "imageUrl",
    "name",
  ]);
  assert.equal(pub.name, "DeWalt 20V Max Cordless Drill");
  assert.equal(pub.category, "power-tools");
  assert.equal(pub.imageUrl, "/tools/drill.jpg");
  assert.equal("ownerId" in pub, false);
  assert.equal("description" in pub, false);
  assert.equal("condition" in pub, false);
  assert.equal("isAvailable" in pub, false);
});

test("Overdue idempotency key is deterministic per loan and date", () => {
  assert.equal(
    buildOverdueIdempotencyKey("loan_42", "2026-12-27"),
    "overdue:loan_42:2026-12-27"
  );
});
