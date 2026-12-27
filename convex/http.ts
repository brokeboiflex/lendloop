import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { verifySignedRequest } from "./lib/security";

const http = httpRouter();

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * GET /api/n8n/overdue-loans
 * Authenticated via HMAC-SHA256 signature over `${timestamp}.` (empty body).
 * Returns only overdue approved loans with minimal fields.
 */
http.route({
  path: "/api/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const check = await verifySignedRequest({
      secret: process.env.N8N_WEBHOOK_SECRET,
      timestamp: request.headers.get("X-LendLoop-Timestamp"),
      signature: request.headers.get("X-LendLoop-Signature"),
      rawBody: "",
    });

    if (!check.ok) {
      return jsonResponse({ error: check.reason }, 401);
    }

    const url = new URL(request.url);
    const asOfDate =
      url.searchParams.get("asOfDate") ?? new Date().toISOString().slice(0, 10);

    const loans = await ctx.runQuery(internal.loans.listOverdueInternal, {
      asOfDate,
    });

    return jsonResponse({ asOfDate, count: loans.length, loans }, 200);
  }),
});

/**
 * POST /api/n8n/reminder-status
 * Authenticated via HMAC-SHA256 signature over `${timestamp}.${rawBody}`.
 * Idempotent write-back using `idempotencyKey`.
 */
http.route({
  path: "/api/n8n/reminder-status",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const rawBody = await request.text();
    const check = await verifySignedRequest({
      secret: process.env.N8N_WEBHOOK_SECRET,
      timestamp: request.headers.get("X-LendLoop-Timestamp"),
      signature: request.headers.get("X-LendLoop-Signature"),
      rawBody,
    });

    if (!check.ok) {
      return jsonResponse({ error: check.reason }, 401);
    }

    let parsed: {
      loanId?: string;
      idempotencyKey?: string;
      channel?: string;
      summary?: string;
      eventType?: "overdue_reminder_sent" | "request_notification_sent" | "workflow_error";
    };

    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: "Invalid JSON payload." }, 400);
    }

    if (!parsed.loanId || !parsed.idempotencyKey) {
      return jsonResponse(
        { error: "loanId and idempotencyKey are required." },
        400
      );
    }

    const result = await ctx.runMutation(
      internal.loans.recordAutomationEventInternal,
      {
        loanId: parsed.loanId as Id<"loans">,
        idempotencyKey: parsed.idempotencyKey,
        eventType: parsed.eventType ?? "overdue_reminder_sent",
        channel: parsed.channel ?? "n8n-mock",
        summary: parsed.summary ?? "Overdue reminder sent via n8n",
      }
    );

    return jsonResponse(result, 200);
  }),
});

export default http;
