"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlertIcon, ShieldCheckIcon, WrenchIcon } from "lucide-react";
import { toast } from "sonner";

import { LoanStatusIndicator } from "@/components/loan-row";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLendLoop } from "@/lib/lendloop-context";
import {
  ROLE_LABELS,
  formatDateRange,
  formatRelativeTime,
  getInitials,
} from "@/lib/lendloop-types";

export default function AdminPage() {
  const {
    isAuthenticated,
    isLoading,
    currentUser,
    tools,
    lendersAdmin,
    allLoansAdmin,
    toggleTrustedLender,
  } = useLendLoop();

  const toolImageMap = React.useMemo(
    () => new Map(tools.map((t) => [t._id, t.imageUrl])),
    [tools]
  );

  const [busyUserId, setBusyUserId] = React.useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-8">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAuthenticated || currentUser?.role !== "admin") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <Empty className="rounded-xl border bg-card py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShieldAlertIcon />
            </EmptyMedia>
            <EmptyTitle>Admin access required</EmptyTitle>
            <EmptyDescription>
              This page is restricted to neighborhood moderators.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-10 px-5 py-8">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Community moderation
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage Trusted Lender verification and neighborhood loans.
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Lenders
          </h2>
          <p className="text-sm text-muted-foreground">
            Grant or revoke Trusted Lender verification across neighbors.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Neighbor</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Trust status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lendersAdmin.map((lender) => (
                <TableRow key={lender._id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2.5">
                      <Avatar size="sm">
                        {lender.avatarUrl && (
                          <AvatarImage
                            src={lender.avatarUrl}
                            alt={lender.displayName}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
                          {getInitials(lender.displayName)}
                        </AvatarFallback>
                      </Avatar>
                      <span>{lender.displayName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {ROLE_LABELS[lender.role]}
                  </TableCell>
                  <TableCell>
                    {lender.trustedLender ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                        <ShieldCheckIcon className="size-3.5 text-primary" />
                        Trusted Lender
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Standard
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyUserId === lender._id}
                      onClick={async () => {
                        setBusyUserId(lender._id);
                        try {
                          await toggleTrustedLender(
                            lender._id,
                            !lender.trustedLender
                          );
                          toast.success(
                            !lender.trustedLender
                              ? `${lender.displayName} marked as Trusted Lender`
                              : `Revoked Trusted Lender from ${lender.displayName}`
                          );
                        } catch (err) {
                          toast.error(
                            err instanceof Error
                              ? err.message
                              : "Could not update lender status."
                          );
                        } finally {
                          setBusyUserId(null);
                        }
                      }}
                    >
                      {lender.trustedLender ? "Revoke" : "Mark Trusted Lender"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">
            All loans ({allLoansAdmin.length})
          </h2>
          <p className="text-sm text-muted-foreground">
            Active and completed neighborhood loans with reminder activity.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tool</TableHead>
                <TableHead>Lender / Borrower</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Recent activity</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allLoansAdmin.map((loan) => {
                const imgUrl = toolImageMap.get(loan.toolId);
                return (
                  <TableRow key={loan._id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/tools/${loan.toolId}`}
                        className="flex items-center gap-3 text-foreground hover:underline"
                      >
                        <span className="size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={loan.toolName}
                              className="size-full object-cover"
                            />
                          ) : (
                            <span className="flex size-full items-center justify-center text-muted-foreground/50">
                              <WrenchIcon className="size-4" />
                            </span>
                          )}
                        </span>
                        <span>{loan.toolName}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <div className="flex flex-col gap-0.5">
                        <span>
                          Lender:{" "}
                          <strong className="font-medium text-foreground">
                            {loan.lenderName}
                          </strong>
                        </span>
                        <span>
                          Borrower:{" "}
                          <strong className="font-medium text-foreground">
                            {loan.borrowerName}
                          </strong>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateRange(loan.startDate, loan.endDate)}
                    </TableCell>
                    <TableCell>
                      <LoanStatusIndicator
                        status={loan.status}
                        endDate={loan.endDate}
                      />
                    </TableCell>
                    <TableCell className="max-w-xs text-xs text-muted-foreground">
                      {loan.recentAutomation.length === 0 ? (
                        <span>No events yet</span>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          {loan.recentAutomation.slice(0, 2).map((ev) => (
                            <div
                              key={ev._id}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="truncate">{ev.summary}</span>
                              <span className="shrink-0 tabular-nums text-[11px]">
                                {formatRelativeTime(ev.createdAt)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
