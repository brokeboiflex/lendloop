"use client";

import { SignInButton } from "@clerk/nextjs";
import { BellIcon, LogInIcon } from "lucide-react";

import { LoanRow } from "@/components/loan-row";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useLendLoop } from "@/lib/lendloop-context";

export default function IncomingRequestsPage() {
  const {
    isAuthenticated,
    isLoading,
    incomingRequests,
    isDemoMode,
    setDemoView,
    decideRequest,
    markReturned,
  } = useLendLoop();

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <Empty className="rounded-xl border bg-card py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BellIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to view incoming requests</EmptyTitle>
            <EmptyDescription>
              Approve or decline borrow requests for your listed tools.
            </EmptyDescription>
          </EmptyHeader>
          <div className="mt-2">
            {isDemoMode ? (
              <Button
                className="rounded-full px-6 has-data-[icon=inline-start]:pl-5"
                onClick={() => setDemoView("user")}
              >
                <LogInIcon data-icon="inline-start" />
                Sign in
              </Button>
            ) : (
              <SignInButton mode="modal">
                <Button className="rounded-full px-6 has-data-[icon=inline-start]:pl-5">
                  <LogInIcon data-icon="inline-start" />
                  Sign in
                </Button>
              </SignInButton>
            )}
          </div>
        </Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Incoming requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve requests and mark borrowed tools returned.
        </p>
      </div>

      {incomingRequests.length === 0 ? (
        <Empty className="rounded-xl border bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BellIcon />
            </EmptyMedia>
            <EmptyTitle>No incoming requests</EmptyTitle>
            <EmptyDescription>
              When neighbors ask to borrow your tools, their requests appear
              here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {incomingRequests.map((loan) => (
            <LoanRow
              key={loan._id}
              loan={loan}
              view="lender"
              onDecide={decideRequest}
              onMarkReturned={markReturned}
            />
          ))}
        </div>
      )}
    </div>
  );
}
