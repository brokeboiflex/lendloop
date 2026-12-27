import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { signHmacSha256 } from "./lib/security";

export const dispatchRequestNotification = internalAction({
  args: {
    loanId: v.id("loans"),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("returned")
    ),
  },
  handler: async (ctx, args) => {
    const webhookUrl = process.env.N8N_REQUEST_WEBHOOK_URL;
    const secret = process.env.N8N_WEBHOOK_SECRET;

    const details = await ctx.runQuery(
      internal.loans.getNotificationContextInternal,
      { loanId: args.loanId }
    );
    if (!details) return;

    // Data minimization: send only the fields required to notify the recipient.
    const recipient =
      args.status === "pending"
        ? {
            role: "lender",
            name: details.lenderName,
            email: details.lenderEmail,
          }
        : {
            role: "borrower",
            name: details.borrowerName,
            email: details.borrowerEmail,
          };

    const idempotencyKey = `req-notify:${args.loanId}:${args.status}`;

    const payload = {
      eventId: idempotencyKey,
      loanId: details.loanId,
      status: args.status,
      toolName: details.toolName,
      startDate: details.startDate,
      endDate: details.endDate,
      recipient,
    };

    if (!webhookUrl || !secret) {
      console.warn(
        "[lendloop] Skipping n8n webhook dispatch: N8N_REQUEST_WEBHOOK_URL or N8N_WEBHOOK_SECRET is not set."
      );
      return;
    }

    const rawBody = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signHmacSha256(secret, timestamp, rawBody);

    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LendLoop-Timestamp": timestamp,
        "X-LendLoop-Signature": `sha256=${signature}`,
        "X-Idempotency-Key": idempotencyKey,
      },
      body: rawBody,
    });

    if (!response.ok) {
      throw new Error(
        `n8n request notification webhook failed with status ${response.status}`
      );
    }

    const summaryByStatus = {
      pending: "Borrow request received",
      approved: "Request approved",
      declined: "Request declined",
      returned: "Marked as returned",
    } as const;

    await ctx.runMutation(internal.loans.recordAutomationEventInternal, {
      loanId: args.loanId,
      idempotencyKey,
      eventType: "request_notification_sent",
      channel: "n8n-webhook",
      summary: summaryByStatus[args.status],
    });
  },
});
