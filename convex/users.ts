import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getCurrentUserOrNull, requireAdmin } from "./lib/rbac";

/**
 * Syncs the authenticated Clerk user into Convex.
 * Role assignment is derived strictly from the server-verified Clerk JWT
 * publicMetadata/role claim or an explicit ADMIN_CLERK_IDS allowlist env var,
 * never from client arguments.
 */
export const syncCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError("UNAUTHENTICATED: Sign in required.");
    }

    const adminAllowlist = (process.env.ADMIN_CLERK_IDS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const claimRole =
      typeof (identity as Record<string, unknown>).role === "string"
        ? ((identity as Record<string, unknown>).role as string)
        : undefined;

    const isAdmin =
      claimRole === "admin" || adminAllowlist.includes(identity.subject);

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const displayName =
      identity.name ||
      identity.nickname ||
      identity.givenName ||
      "Neighbor";

    if (existing) {
      await ctx.db.patch(existing._id, {
        displayName,
        email: identity.email ?? existing.email,
        avatarUrl: identity.pictureUrl ?? existing.avatarUrl,
        role: isAdmin ? "admin" : existing.role,
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      displayName,
      email: identity.email,
      avatarUrl: identity.pictureUrl,
      role: isAdmin ? "admin" : "user",
      trustedLender: false,
      createdAt: Date.now(),
    });
  },
});

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    if (!user) return null;
    return {
      _id: user._id,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      role: user.role,
      trustedLender: user.trustedLender,
    };
  },
});

export const listLendersAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      role: u.role,
      trustedLender: u.trustedLender,
      createdAt: u.createdAt,
    }));
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    trusted: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const target = await ctx.db.get(args.userId);
    if (!target) {
      throw new ConvexError("NOT_FOUND: User does not exist.");
    }
    await ctx.db.patch(args.userId, { trustedLender: args.trusted });
    return { userId: args.userId, trustedLender: args.trusted };
  },
});
