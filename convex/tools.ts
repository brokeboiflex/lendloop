import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  toolCategoryValidator,
  toolConditionValidator,
} from "./schema";
import {
  assertCanDeleteTool,
  assertOwnsTool,
  requireUser,
} from "./lib/rbac";

/**
 * Public read-only catalogue.
 * Data minimization: exposes ONLY tool name, category, and photo URL for
 * currently available tools. Owner identity, contact info, condition, and
 * descriptions are omitted.
 */
export const listPublicAvailable = query({
  args: {},
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_available", (q) => q.eq("isAvailable", true))
      .order("desc")
      .collect();

    return tools.map((t) => ({
      _id: t._id,
      name: t.name,
      category: t.category,
      imageUrl: t.imageUrl,
    }));
  },
});

export const listAuthenticated = query({
  args: {
    category: v.optional(toolCategoryValidator),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const tools = args.category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", args.category!))
          .order("desc")
          .collect()
      : await ctx.db.query("tools").order("desc").collect();

    const ownerIds = Array.from(new Set(tools.map((t) => t.ownerId)));
    const owners = await Promise.all(ownerIds.map((id) => ctx.db.get(id)));
    const ownerMap = new Map(
      owners.filter(Boolean).map((o) => [o!._id, o!])
    );

    return tools.map((t) => {
      const owner = ownerMap.get(t.ownerId);
      return {
        _id: t._id,
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        imageUrl: t.imageUrl,
        isAvailable: t.isAvailable,
        ownerName: owner?.displayName ?? "Neighbor",
        ownerAvatarUrl: owner?.avatarUrl,
        ownerTrustedLender: owner?.trustedLender ?? false,
        isOwner: t.ownerId === user._id,
        canDelete: t.ownerId === user._id || user.role === "admin",
        createdAt: t.createdAt,
      };
    });
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .collect();

    return tools.map((t) => ({
      _id: t._id,
      name: t.name,
      category: t.category,
      condition: t.condition,
      description: t.description,
      imageUrl: t.imageUrl,
      isAvailable: t.isAvailable,
      createdAt: t.createdAt,
    }));
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const name = args.name.trim();
    const description = args.description.trim();

    if (name.length < 2 || name.length > 80) {
      throw new ConvexError("VALIDATION: Tool name must be 2 to 80 characters.");
    }
    if (description.length < 5 || description.length > 400) {
      throw new ConvexError(
        "VALIDATION: Description must be 5 to 400 characters."
      );
    }

    const now = Date.now();
    return await ctx.db.insert("tools", {
      ownerId: user._id,
      name,
      category: args.category,
      condition: args.condition,
      description,
      imageUrl: args.imageUrl?.trim() || undefined,
      isAvailable: true,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategoryValidator,
    condition: toolConditionValidator,
    description: v.string(),
    imageUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new ConvexError("NOT_FOUND: Listing not found.");
    }
    assertOwnsTool(user, tool);

    const name = args.name.trim();
    const description = args.description.trim();
    if (name.length < 2 || name.length > 80) {
      throw new ConvexError("VALIDATION: Tool name must be 2 to 80 characters.");
    }
    if (description.length < 5 || description.length > 400) {
      throw new ConvexError(
        "VALIDATION: Description must be 5 to 400 characters."
      );
    }

    await ctx.db.patch(args.toolId, {
      name,
      category: args.category,
      condition: args.condition,
      description,
      imageUrl: args.imageUrl?.trim() || undefined,
      updatedAt: Date.now(),
    });
    return { toolId: args.toolId };
  },
});

export const remove = mutation({
  args: {
    toolId: v.id("tools"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new ConvexError("NOT_FOUND: Listing not found.");
    }
    assertCanDeleteTool(user, tool);

    const activeLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", args.toolId))
      .filter((q) => q.eq(q.field("status"), "approved"))
      .collect();

    if (activeLoans.length > 0 && user.role !== "admin") {
      throw new ConvexError(
        "CONFLICT: Mark the active loan as returned before deleting this listing."
      );
    }

    await ctx.db.delete(args.toolId);
    return { deleted: args.toolId };
  },
});
