"use client";

import { SignInButton } from "@clerk/nextjs";
import { CalendarIcon, LogInIcon } from "lucide-react";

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

export default function MyRequestsPage() {
  const { isAuthenticated, isLoading, myRequests, isDemoMode, setDemoView } =
    useLendLoop();

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8">
        <Skeleton className="h-8 w-44" />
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
              <CalendarIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to view your requests</EmptyTitle>
            <EmptyDescription>
              Track outgoing borrow requests and return dates once signed in.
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
          My requests
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your borrow requests and return reminders.
        </p>
      </div>

      {myRequests.length === 0 ? (
        <Empty className="rounded-xl border bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarIcon />
            </EmptyMedia>
            <EmptyTitle>No borrow requests yet</EmptyTitle>
            <EmptyDescription>
              Browse neighborhood tools to send your first borrow request.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {myRequests.map((loan) => (
            <LoanRow key={loan._id} loan={loan} view="borrower" />
          ))}
        </div>
      )}
    </div>
  );
}
