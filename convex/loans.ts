import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import {
  assertIsLender,
  requireAdmin,
  requireUser,
} from "./lib/rbac";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function hydrateLoans(ctx: QueryCtx, loans: Doc<"loans">[]) {
  const toolIds = Array.from(new Set(loans.map((l) => l.toolId)));
  const userIds = Array.from(
    new Set(loans.flatMap((l) => [l.lenderId, l.borrowerId]))
  );

  const [tools, users, eventsPerLoan] = await Promise.all([
    Promise.all(toolIds.map((id) => ctx.db.get(id))),
    Promise.all(userIds.map((id) => ctx.db.get(id))),
    Promise.all(
      loans.map((l) =>
        ctx.db
          .query("automationEvents")
          .withIndex("by_loan", (q) => q.eq("loanId", l._id))
          .order("desc")
          .take(3)
      )
    ),
  ]);

  const toolMap = new Map(tools.filter(Boolean).map((t) => [t!._id, t!]));
  const userMap = new Map(users.filter(Boolean).map((u) => [u!._id, u!]));

  return loans.map((l, idx) => {
    const tool = toolMap.get(l.toolId);
    const lender = userMap.get(l.lenderId);
    const borrower = userMap.get(l.borrowerId);
    const recentEvents = eventsPerLoan[idx] ?? [];
    return {
      _id: l._id,
      toolId: l.toolId,
      toolName: tool?.name ?? "Removed tool",
      toolCategory: tool?.category ?? "other",
      lenderName: lender?.displayName ?? "Neighbor",
      lenderTrusted: lender?.trustedLender ?? false,
      borrowerName: borrower?.displayName ?? "Neighbor",
      startDate: l.startDate,
      endDate: l.endDate,
      status: l.status,
      note: l.note,
      lastReminderAt: l.lastReminderAt,
      reminderCount: l.reminderCount,
      recentAutomation: recentEvents.map((ev) => ({
        _id: ev._id,
        eventType: ev.eventType,
        channel: ev.channel,
        summary: ev.summary,
        createdAt: ev.createdAt,
      })),
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    };
  });
}

export const requestBorrow = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);
    if (!ISO_DATE_RE.test(args.startDate) || !ISO_DATE_RE.test(args.endDate)) {
      throw new ConvexError("VALIDATION: Dates must use YYYY-MM-DD format.");
    }
    if (args.endDate < args.startDate) {
      throw new ConvexError(
        "VALIDATION: Return date cannot be before start date."
      );
    }

    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new ConvexError("NOT_FOUND: Tool not found.");
    }
    if (tool.ownerId === borrower._id) {
      throw new ConvexError("VALIDATION: You cannot borrow your own tool.");
    }
    if (!tool.isAvailable) {
      throw new ConvexError("CONFLICT: This tool is currently borrowed.");
    }

    const now = Date.now();
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      lenderId: tool.ownerId,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      note: args.note?.trim() || undefined,
      reminderCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      internal.webhooks.dispatchRequestNotification,
      {
        loanId,
        status: "pending",
      }
    );

    return loanId;
  },
});

export const decideRequest = mutation({
  args: {
    loanId: v.id("loans"),
    decision: v.union(v.literal("approved"), v.literal("declined")),
  },
  handler: async (ctx, args) => {
    const lender = await requireUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError("NOT_FOUND: Request not found.");
    }
    assertIsLender(lender, loan);

    if (loan.status !== "pending") {
      throw new ConvexError(
        "CONFLICT: Only pending requests can be approved or declined."
      );
    }

    const tool = await ctx.db.get(loan.toolId);
    if (!tool) {
      throw new ConvexError("NOT_FOUND: Associated tool no longer exists.");
    }

    if (args.decision === "approved") {
      if (!tool.isAvailable) {
        throw new ConvexError(
          "CONFLICT: This tool is already on an active loan."
        );
      }
      await ctx.db.patch(tool._id, {
        isAvailable: false,
        updatedAt: Date.now(),
      });
    }

    await ctx.db.patch(loan._id, {
      status: args.decision,
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(
      0,
      internal.webhooks.dispatchRequestNotification,
      {
        loanId: loan._id,
        status: args.decision,
      }
    );

    return { loanId: loan._id, status: args.decision };
  },
});

export const markReturned = mutation({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const lender = await requireUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError("NOT_FOUND: Loan not found.");
    }
    assertIsLender(lender, loan);

    if (loan.status !== "approved") {
      throw new ConvexError(
        "CONFLICT: Only approved loans can be marked as returned."
      );
    }

    const now = Date.now();
    await ctx.db.patch(loan._id, {
      status: "returned",
      updatedAt: now,
    });

    const tool = await ctx.db.get(loan.toolId);
    if (tool) {
      await ctx.db.patch(tool._id, {
        isAvailable: true,
        updatedAt: now,
      });
    }

    await ctx.scheduler.runAfter(
      0,
      internal.webhooks.dispatchRequestNotification,
      {
        loanId: loan._id,
        status: "returned",
      }
    );

    return { loanId: loan._id, status: "returned" };
  },
});

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listIncomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .collect();
    return await hydrateLoans(ctx, loans);
  },
});

export const listAllLoansAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").order("desc").collect();
    return await hydrateLoans(ctx, loans);
  },
});

/**
 * Internal query for the n8n request notification webhook.
 * Returns only the minimal fields required to send the notification.
 */
export const getNotificationContextInternal = internalQuery({
  args: {
    loanId: v.id("loans"),
  },
  handler: async (ctx, args) => {
    const loan = await ctx.db.get(args.loanId);
    if (!loan) return null;

    const [tool, lender, borrower] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.lenderId),
      ctx.db.get(loan.borrowerId),
    ]);

    return {
      loanId: loan._id,
      status: loan.status,
      startDate: loan.startDate,
      endDate: loan.endDate,
      toolName: tool?.name ?? "Tool",
      lenderName: lender?.displayName ?? "Lender",
      lenderEmail: lender?.email ?? null,
      borrowerName: borrower?.displayName ?? "Borrower",
      borrowerEmail: borrower?.email ?? null,
    };
  },
});

/**
 * Internal query for the daily n8n overdue reminder workflow.
 * Returns only approved loans whose endDate is strictly before today (UTC)
 * with minimal borrower/tool fields.
 */
export const listOverdueInternal = internalQuery({
  args: {
    asOfDate: v.string(),
  },
  handler: async (ctx, args) => {
    const activeLoans = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .collect();

    const overdue = activeLoans.filter((l) => l.endDate < args.asOfDate);

    const results = await Promise.all(
      overdue.map(async (loan) => {
        const [tool, borrower] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
        ]);
        const endMs = Date.parse(`${loan.endDate}T00:00:00Z`);
        const nowMs = Date.parse(`${args.asOfDate}T00:00:00Z`);
        const daysOverdue = Math.max(
          1,
          Math.floor((nowMs - endMs) / (1000 * 60 * 60 * 24))
        );

        return {
          loanId: loan._id,
          toolName: tool?.name ?? "Tool",
          endDate: loan.endDate,
          daysOverdue,
          borrowerName: borrower?.displayName ?? "Neighbor",
          borrowerEmail: borrower?.email ?? null,
          lastReminderAt: loan.lastReminderAt ?? null,
        };
      })
    );

    return results;
  },
});

/**
 * Idempotent write-back for n8n workflows.
 * Retrying with the same idempotencyKey returns deduplicated=true without
 * creating duplicate event rows or double-incrementing reminderCount.
 */
export const recordAutomationEventInternal = internalMutation({
  args: {
    loanId: v.id("loans"),
    idempotencyKey: v.string(),
    eventType: v.union(
      v.literal("request_notification_sent"),
      v.literal("overdue_reminder_sent"),
      v.literal("workflow_error")
    ),
    channel: v.string(),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_idempotency_key", (q) =>
        q.eq("idempotencyKey", args.idempotencyKey)
      )
      .unique();

    if (existing) {
      return { deduplicated: true, eventId: existing._id };
    }

    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new ConvexError("NOT_FOUND: Loan does not exist.");
    }

    const now = Date.now();
    const eventId = await ctx.db.insert("automationEvents", {
      loanId: args.loanId,
      idempotencyKey: args.idempotencyKey,
      eventType: args.eventType,
      channel: args.channel,
      summary: args.summary,
      createdAt: now,
    });

    if (args.eventType === "overdue_reminder_sent") {
      await ctx.db.patch(args.loanId, {
        lastReminderAt: now,
        reminderCount: loan.reminderCount + 1,
        updatedAt: now,
      });
    }

    return { deduplicated: false, eventId };
  },
});
