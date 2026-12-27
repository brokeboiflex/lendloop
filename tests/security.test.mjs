import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  constantTimeEqual,
  signHmacSha256,
  verifySignedRequest,
} from "../convex/lib/security.ts";

test("HMAC-SHA256 signing and verification succeeds for valid request", async () => {
  const secret = "test-shared-secret-32-bytes-minimum";
  const nowMs = 1_766_800_000_000;
  const timestamp = String(Math.floor(nowMs / 1000));
  const rawBody = JSON.stringify({ loanId: "loan_123", idempotencyKey: "overdue:loan_123:2026-12-27" });

  const sig = await signHmacSha256(secret, timestamp, rawBody);
  const res = await verifySignedRequest({
    secret,
    timestamp,
    signature: `sha256=${sig}`,
    rawBody,
    nowMs,
  });

  assert.deepEqual(res, { ok: true });
});

test("verifySignedRequest rejects tampered payload", async () => {
  const secret = "test-shared-secret-32-bytes-minimum";
  const nowMs = 1_766_800_000_000;
  const timestamp = String(Math.floor(nowMs / 1000));
  const rawBody = JSON.stringify({ loanId: "loan_123" });
  const sig = await signHmacSha256(secret, timestamp, rawBody);

  const res = await verifySignedRequest({
    secret,
    timestamp,
    signature: `sha256=${sig}`,
    rawBody: JSON.stringify({ loanId: "loan_999" }),
    nowMs,
  });

  assert.equal(res.ok, false);
});

test("verifySignedRequest rejects replayed timestamp outside 5-minute window", async () => {
  const secret = "test-shared-secret-32-bytes-minimum";
  const nowMs = 1_766_800_000_000;
  const oldTs = String(Math.floor(nowMs / 1000) - 600);
  const rawBody = "";
  const sig = await signHmacSha256(secret, oldTs, rawBody);

  const res = await verifySignedRequest({
    secret,
    timestamp: oldTs,
    signature: `sha256=${sig}`,
    rawBody,
    nowMs,
  });

  assert.equal(res.ok, false);
});

test("constantTimeEqual compares equal and unequal strings accurately", () => {
  assert.equal(constantTimeEqual("abc123", "abc123"), true);
  assert.equal(constantTimeEqual("abc123", "abc124"), false);
  assert.equal(constantTimeEqual("abc", "abcd"), false);
});

test("exported n8n workflows are valid JSON, contain no hardcoded secrets, and wire error handling", () => {
  const workflowDir = join(process.cwd(), "n8n", "workflows");
  const files = [
    "request-notification.json",
    "overdue-reminders.json",
    "error-handler.json",
  ];

  for (const file of files) {
    const raw = readFileSync(join(workflowDir, file), "utf8");
    const wf = JSON.parse(raw);
    assert.ok(wf.name, `${file} missing name`);
    assert.ok(Array.isArray(wf.nodes) && wf.nodes.length >= 3, `${file} missing nodes`);
    // Ensure no accidental hardcoded secrets or em dashes
    assert.equal(raw.includes("sk_live_"), false);
    assert.equal(raw.includes("pk_live_"), false);
    assert.equal(raw.includes("\u2014"), false, `${file} should not contain em dashes`);

    if (file !== "error-handler.json") {
      assert.equal(
        wf.settings?.errorWorkflow,
        "LendLoop - Workflow Error Handler",
        `${file} must wire errorWorkflow`
      );
      assert.ok(
        raw.includes("$env.N8N_WEBHOOK_SECRET"),
        `${file} must reference $env.N8N_WEBHOOK_SECRET`
      );
      const httpNodes = wf.nodes.filter((n) => n.type === "n8n-nodes-base.httpRequest");
      assert.ok(httpNodes.length >= 1, `${file} must have HTTP Request nodes`);
      for (const node of httpNodes) {
        assert.equal(node.retryOnFail, true, `${file}:${node.name} must enable retryOnFail`);
      }
    }
  }
});
