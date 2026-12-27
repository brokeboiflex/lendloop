import { ConvexError } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import {
  canActOnLoanAsLender,
  canDeleteTool,
  canEditTool,
  canViewAdminPanel,
} from "./rules";

type AnyCtx = QueryCtx | MutationCtx;

export async function getCurrentUserOrNull(
  ctx: AnyCtx
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
}

export async function requireUser(ctx: AnyCtx): Promise<Doc<"users">> {
  const user = await getCurrentUserOrNull(ctx);
  if (!user) {
    throw new ConvexError("UNAUTHENTICATED: Sign in to perform this action.");
  }
  return user;
}

export async function requireAdmin(ctx: AnyCtx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (!canViewAdminPanel(user)) {
    throw new ConvexError("FORBIDDEN: Admin role is required.");
  }
  return user;
}

export function assertOwnsTool(user: Doc<"users">, tool: Doc<"tools">) {
  if (!canEditTool(user, tool)) {
    throw new ConvexError("FORBIDDEN: You can only edit your own listings.");
  }
}

export function assertCanDeleteTool(user: Doc<"users">, tool: Doc<"tools">) {
  if (!canDeleteTool(user, tool)) {
    throw new ConvexError(
      "FORBIDDEN: Only the listing owner or an admin can remove this listing."
    );
  }
}

export function assertIsLender(user: Doc<"users">, loan: Doc<"loans">) {
  if (!canActOnLoanAsLender(user, loan)) {
    throw new ConvexError(
      "FORBIDDEN: Only the tool owner can act on incoming requests for this tool."
    );
  }
}
