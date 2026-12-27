"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useLendLoop } from "@/lib/lendloop-context";
import {
  CATEGORY_LABELS,
  LOAN_STATUS_LABELS,
  formatDateRange,
  formatRelativeTime,
  type LoanItem,
  type LoanStatus,
} from "@/lib/lendloop-types";

export function isLoanOverdue(status: LoanStatus, endDate: string): boolean {
  if (status !== "approved") return false;
  const todayIso = new Date().toISOString().slice(0, 10);
  return endDate < todayIso;
}

export function LoanStatusIndicator({
  status,
  endDate,
}: {
  status: LoanStatus;
  endDate?: string;
}) {
  const overdue = endDate ? isLoanOverdue(status, endDate) : false;

  const dotClass = overdue
    ? "bg-destructive"
    : status === "approved"
      ? "bg-emerald-600"
      : status === "pending"
        ? "bg-amber-500"
        : status === "declined"
          ? "bg-destructive"
          : "bg-muted-foreground/50";

  return (
    <span
      className={
        overdue
          ? "inline-flex items-center gap-1.5 text-xs font-semibold text-destructive"
          : "inline-flex items-center gap-1.5 text-xs font-medium text-foreground"
      }
    >
      <span className={`size-1.5 rounded-full ${dotClass}`} />
      <span>{overdue ? "Overdue" : LOAN_STATUS_LABELS[status]}</span>
    </span>
  );
}

interface LoanRowProps {
  loan: LoanItem;
  view: "borrower" | "lender";
  onDecide?: (loanId: string, decision: "approved" | "declined") => Promise<void>;
  onMarkReturned?: (loanId: string) => Promise<void>;
}

export function LoanRow({
  loan,
  view,
  onDecide,
  onMarkReturned,
}: LoanRowProps) {
  const { tools } = useLendLoop();
  const [busy, setBusy] = React.useState(false);

  const matchedTool = React.useMemo(
    () => tools.find((t) => t._id === loan.toolId),
    [tools, loan.toolId]
  );

  const handleDecide = async (decision: "approved" | "declined") => {
    if (!onDecide) return;
    setBusy(true);
    try {
      await onDecide(loan._id, decision);
      toast.success(
        decision === "approved"
          ? `Approved request for ${loan.toolName}`
          : `Declined request for ${loan.toolName}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update request."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleReturn = async () => {
    if (!onMarkReturned) return;
    setBusy(true);
    try {
      await onMarkReturned(loan._id);
      toast.success(`Marked ${loan.toolName} as returned`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not mark tool returned."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border/80 bg-card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Link
            href={`/tools/${loan.toolId}`}
            className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted"
          >
            {matchedTool?.imageUrl ? (
              <img
                src={matchedTool.imageUrl}
                alt={loan.toolName}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground/50">
                <WrenchIcon className="size-5" />
              </div>
            )}
          </Link>

          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link
                href={`/tools/${loan.toolId}`}
                className="text-[15px] font-semibold text-foreground hover:underline"
              >
                {loan.toolName}
              </Link>
              <LoanStatusIndicator status={loan.status} endDate={loan.endDate} />
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{CATEGORY_LABELS[loan.toolCategory]}</span>
              <span>·</span>
              {view === "borrower" ? (
                <span className="inline-flex items-center gap-1">
                  Lender: <strong className="font-medium text-foreground">{loan.lenderName}</strong>
                  {loan.lenderTrusted && (
                    <ShieldCheckIcon
                      aria-label="Trusted Lender"
                      className="size-3.5 text-primary"
                    />
                  )}
                </span>
              ) : (
                <span>
                  Borrower: <strong className="font-medium text-foreground">{loan.borrowerName}</strong>
                </span>
              )}
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="size-3.5" />
                {formatDateRange(loan.startDate, loan.endDate)}
              </span>
            </div>

            {loan.note && (
              <p className="mt-1 text-sm text-muted-foreground">{loan.note}</p>
            )}
          </div>
        </div>

        {view === "lender" && (
          <div className="flex shrink-0 items-center gap-2">
            {loan.status === "pending" && (
              <>
                <Button
                  size="sm"
                  onClick={() => handleDecide("approved")}
                  disabled={busy}
                >
                  <CheckIcon data-icon="inline-start" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDecide("declined")}
                  disabled={busy}
                >
                  <XIcon data-icon="inline-start" />
                  Decline
                </Button>
              </>
            )}
            {loan.status === "approved" && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleReturn}
                disabled={busy}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Mark returned
              </Button>
            )}
          </div>
        )}
      </div>

      {loan.recentAutomation.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-border/60 pt-3">
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Recent activity
          </span>
          <ul className="flex flex-col gap-1">
            {loan.recentAutomation.slice(0, 2).map((ev) => (
              <li
                key={ev._id}
                className="flex items-center justify-between gap-3 text-xs text-muted-foreground"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <ClockIcon className="size-3 shrink-0" />
                  <span className="truncate">{ev.summary}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatRelativeTime(ev.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
