import { internalMutation } from "./_generated/server";

/**
 * Seeds a realistic 15-tool neighborhood dataset for local development and testing.
 * Run with: npx convex run seed:populateNeighborhood
 */
export const populateNeighborhood = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingTools = await ctx.db.query("tools").take(1);
    if (existingTools.length > 0) {
      return { skipped: true, reason: "Database already contains tools." };
    }

    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const martaId = await ctx.db.insert("users", {
      clerkId: "seed_marta",
      displayName: "Marta Kowalska",
      email: "marta@example.com",
      avatarUrl: "/avatars/marta.jpg",
      role: "user",
      trustedLender: true,
      createdAt: now - 35 * day,
    });

    const tomaszId = await ctx.db.insert("users", {
      clerkId: "seed_tomasz",
      displayName: "Tomasz Nowak",
      email: "tomasz@example.com",
      avatarUrl: "/avatars/tomasz.jpg",
      role: "user",
      trustedLender: false,
      createdAt: now - 28 * day,
    });

    const elenaId = await ctx.db.insert("users", {
      clerkId: "seed_elena",
      displayName: "Elena Zielinska",
      email: "elena@example.com",
      avatarUrl: "/avatars/elena.jpg",
      role: "user",
      trustedLender: true,
      createdAt: now - 22 * day,
    });

    const kamilId = await ctx.db.insert("users", {
      clerkId: "seed_kamil",
      displayName: "Kamil Wisniewski",
      email: "kamil@example.com",
      avatarUrl: "/avatars/kamil.jpg",
      role: "user",
      trustedLender: false,
      createdAt: now - 14 * day,
    });

    const seedTools = [
      {
        ownerId: martaId,
        name: "DeWalt 20V Max Cordless Drill",
        category: "power-tools" as const,
        condition: "good" as const,
        description:
          "Includes two lithium-ion battery packs, charger, and a set of wood and masonry bits.",
        imageUrl: "/tools/drill.jpg",
        isAvailable: true,
      },
      {
        ownerId: tomaszId,
        name: "Bypass Pruning Shears",
        category: "garden" as const,
        condition: "new" as const,
        description:
          "Sharp steel bypass blades with cushioned grips. Clean cuts on shrubs and fruit tree branches.",
        imageUrl: "/tools/pruner.jpg",
        isAvailable: true,
      },
      {
        ownerId: martaId,
        name: "18V Cordless Jigsaw",
        category: "power-tools" as const,
        condition: "good" as const,
        description:
          "Variable speed cordless jigsaw with spare wood and metal T-shank blades.",
        imageUrl: "/tools/jigsaw.jpg",
        isAvailable: true,
      },
      {
        ownerId: kamilId,
        name: "Stihl Handheld Leaf Blower",
        category: "garden" as const,
        condition: "good" as const,
        description:
          "Lightweight handheld blower for driveways, patios, and autumn yard cleanup.",
        imageUrl: "/tools/blower.jpg",
        isAvailable: true,
      },
      {
        ownerId: tomaszId,
        name: "Coleman 4-Person Dark Room Tent",
        category: "camping" as const,
        condition: "good" as const,
        description:
          "Blocks morning sunlight and sets up in ten minutes. Comes with rainfly, stakes, and ground tarp.",
        imageUrl: "/tools/tent.jpg",
        isAvailable: true,
      },
      {
        ownerId: elenaId,
        name: "Braun Compact Food Processor",
        category: "kitchen" as const,
        condition: "good" as const,
        description:
          "Includes chopping blade and slicing disc. Great for batch meal prep and sauces.",
        imageUrl: "/tools/processor.jpg",
        isAvailable: true,
      },
      {
        ownerId: elenaId,
        name: "Rocket Appartamento Espresso Machine",
        category: "kitchen" as const,
        condition: "new" as const,
        description:
          "Heat-exchanger espresso machine with 58mm portafilter, tamper, and milk pitcher for weekend gatherings.",
        imageUrl: "/tools/espresso.jpg",
        isAvailable: true,
      },
      {
        ownerId: martaId,
        name: "Rotary Construction Laser Level",
        category: "power-tools" as const,
        condition: "new" as const,
        description:
          "Self-leveling rotary laser with aluminum tripod. Ideal for fences, decking, and patio grading.",
        imageUrl: "/tools/laser.jpg",
        isAvailable: true,
      },
      {
        ownerId: kamilId,
        name: "Metric Socket Wrench Set",
        category: "automotive" as const,
        condition: "good" as const,
        description:
          "Reversible ratchet with universal joint and chrome metric sockets for bike or car maintenance.",
        imageUrl: "/tools/scanner.jpg",
        isAvailable: true,
      },
      {
        ownerId: martaId,
        name: 'Craftsman 10" Miter Saw',
        category: "power-tools" as const,
        condition: "good" as const,
        description:
          "10-inch compound miter saw with sharp carbide blade and dust bag. Accurate bevel cuts for trim and framing.",
        imageUrl: "/tools/miter-saw.jpg",
        isAvailable: true,
      },
      {
        ownerId: kamilId,
        name: "Sanwa Analog Multimeter",
        category: "other" as const,
        condition: "new" as const,
        description:
          "Reliable analog multimeter with test leads for checking outlets, batteries, and home wiring continuity.",
        imageUrl: "/tools/multimeter.jpg",
        isAvailable: true,
      },
      {
        ownerId: elenaId,
        name: "Belgian Dual Waffle Maker",
        category: "kitchen" as const,
        condition: "good" as const,
        description:
          "Non-stick dual Belgian waffle iron with browning dial. Heats evenly for brunch crowds.",
        imageUrl: "/tools/waffle.jpg",
        isAvailable: true,
      },
      {
        ownerId: tomaszId,
        name: "Porter-Cable Orbital Sander",
        category: "power-tools" as const,
        condition: "good" as const,
        description:
          "5-inch random orbit sander with dust canister and assorted 80 to 220 grit hook-and-loop discs.",
        imageUrl: "/tools/sander.jpg",
        isAvailable: true,
      },
      {
        ownerId: tomaszId,
        name: "MSR PocketRocket Camp Stove",
        category: "camping" as const,
        condition: "good" as const,
        description:
          "Ultralight folding canister stove in a hard carry case. Boils water in minutes on trail or campouts.",
        imageUrl: "/tools/camp-stove.jpg",
        isAvailable: true,
      },
      {
        ownerId: elenaId,
        name: "Sunbeam Electric Hand Mixer",
        category: "kitchen" as const,
        condition: "good" as const,
        description:
          "Five-speed hand mixer with stainless beaters. Easy to clean and great for weekend baking.",
        imageUrl: "/tools/mixer.jpg",
        isAvailable: false,
      },
    ];

    let mixerToolId = null;
    for (let i = 0; i < seedTools.length; i++) {
      const id = await ctx.db.insert("tools", {
        ...seedTools[i],
        createdAt: now - (seedTools.length - i) * day,
        updatedAt: now - (seedTools.length - i) * day,
      });
      if (seedTools[i].name.includes("Mixer")) {
        mixerToolId = id;
      }
    }

    if (mixerToolId) {
      const loanId = await ctx.db.insert("loans", {
        toolId: mixerToolId,
        lenderId: elenaId,
        borrowerId: tomaszId,
        startDate: "2026-12-18",
        endDate: "2026-12-23",
        status: "approved",
        note: "Baking for a family dinner.",
        lastReminderAt: now - 2 * day,
        reminderCount: 1,
        createdAt: now - 10 * day,
        updatedAt: now - 2 * day,
      });

      await ctx.db.insert("automationEvents", {
        loanId,
        idempotencyKey: `overdue:${loanId}:2026-12-25`,
        eventType: "overdue_reminder_sent",
        channel: "n8n-scheduled",
        summary: "Overdue reminder sent (2d overdue)",
        createdAt: now - 2 * day,
      });
    }

    return { skipped: false, toolsInserted: seedTools.length };
  },
});
