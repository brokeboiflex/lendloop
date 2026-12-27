"use client";

import * as React from "react";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";

import { Toaster } from "@/components/ui/sonner";
import {
  LendLoopDemoProvider,
  LendLoopLiveProvider,
} from "@/lib/lendloop-context";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const isDemoMode =
  process.env.NEXT_PUBLIC_DEMO_MODE === "true" || !convexUrl || !clerkKey;

const convexClient = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function AppProviders({ children }: { children: React.ReactNode }) {
  if (isDemoMode || !convexClient) {
    return (
      <LendLoopDemoProvider>
        {children}
        <Toaster />
      </LendLoopDemoProvider>
    );
  }

  return (
    <ClerkProvider>
      <ConvexProviderWithClerk client={convexClient} useAuth={useAuth}>
        <LendLoopLiveProvider>
          {children}
          <Toaster />
        </LendLoopLiveProvider>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
