"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { SignInButton } from "@clerk/nextjs";
import {
  CheckIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { PublicToolCard, ToolCard } from "@/components/tool-card";
import { ToolFormDialog } from "@/components/tool-form-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useLendLoop } from "@/lib/lendloop-context";
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  formatRelativeTime,
  getInitials,
} from "@/lib/lendloop-types";

function getDefaultDateRange() {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  const end = new Date();
  end.setDate(end.getDate() + 4);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default function ToolDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    isAuthenticated,
    isLoading,
    publicTools,
    tools,
    isDemoMode,
    setDemoView,
    requestBorrow,
    deleteTool,
  } = useLendLoop();

  const defaults = React.useMemo(() => getDefaultDateRange(), []);
  const [startDate, setStartDate] = React.useState(defaults.startDate);
  const [endDate, setEndDate] = React.useState(defaults.endDate);
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);

  const authTool = React.useMemo(
    () => tools.find((t) => t._id === params.id) ?? null,
    [tools, params.id]
  );

  const publicTool = React.useMemo(
    () => publicTools.find((t) => t._id === params.id) ?? null,
    [publicTools, params.id]
  );

  const relatedAuthTools = React.useMemo(() => {
    if (!authTool) return [];
    const others = tools.filter((t) => t._id !== authTool._id);
    const sameCategory = others.filter((t) => t.category === authTool.category);
    const differentCategory = others.filter(
      (t) => t.category !== authTool.category
    );
    return [...sameCategory, ...differentCategory].slice(0, 5);
  }, [tools, authTool]);

  const relatedPublicTools = React.useMemo(() => {
    if (!publicTool) return [];
    const others = publicTools.filter((t) => t._id !== publicTool._id);
    return others.slice(0, 5);
  }, [publicTools, publicTool]);

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-[1360px] flex-col gap-8 px-5 py-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <Skeleton className="aspect-[4/3] w-full rounded-xl lg:col-span-7" />
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (!publicTool) {
      return (
        <div className="mx-auto max-w-[1360px] px-5 py-16">
          <Empty className="rounded-xl border bg-card py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <WrenchIcon />
              </EmptyMedia>
              <EmptyTitle>Sign in to view this tool</EmptyTitle>
              <EmptyDescription>
                Lender details and borrow requests are available to signed-in
                neighbors.
              </EmptyDescription>
            </EmptyHeader>
            <div className="mt-3">
              {isDemoMode ? (
                <Button
                  className="h-11 rounded-xl px-6 text-sm font-semibold"
                  onClick={() => setDemoView("user")}
                >
                  Sign in to borrow
                </Button>
              ) : (
                <SignInButton mode="modal">
                  <Button className="h-11 rounded-xl px-6 text-sm font-semibold">
                    Sign in to borrow
                  </Button>
                </SignInButton>
              )}
            </div>
          </Empty>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-[1360px] px-5 pt-5 pb-12">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-neutral-100">
              {publicTool.imageUrl ? (
                <img
                  src={publicTool.imageUrl}
                  alt={publicTool.name}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground/50">
                  <WrenchIcon className="size-12" />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Link href="/browse" className="hover:text-foreground">
                Browse
              </Link>
              <ChevronRightIcon className="size-3.5" />
              <Link
                href={`/browse?category=${publicTool.category}`}
                className="hover:text-foreground"
              >
                {CATEGORY_LABELS[publicTool.category]}
              </Link>
            </nav>

            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              {publicTool.name}
            </h1>

            <p className="text-sm text-muted-foreground">
              Sign in with your neighborhood account to view tool condition,
              lender details, and request borrow dates.
            </p>

            {isDemoMode ? (
              <Button
                className="h-12 w-full rounded-xl text-[15px] font-semibold"
                onClick={() => setDemoView("user")}
              >
                Sign in to borrow
              </Button>
            ) : (
              <SignInButton mode="modal">
                <Button className="h-12 w-full rounded-xl text-[15px] font-semibold">
                  Sign in to borrow
                </Button>
              </SignInButton>
            )}
          </div>
        </div>

        {relatedPublicTools.length > 0 && (
          <section className="mt-12 border-t border-border/80 pt-8">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="font-heading text-[20px] font-bold tracking-tight text-foreground">
                More tools nearby
              </h2>
              <Link
                href="/browse"
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-[14px] font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <span>See more</span>
                <ChevronRightIcon className="size-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {relatedPublicTools.map((item) => (
                <PublicToolCard key={item._id} tool={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (!authTool) {
    return (
      <div className="mx-auto max-w-[1360px] px-5 py-12">
        <Empty className="rounded-xl border bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WrenchIcon />
            </EmptyMedia>
            <EmptyTitle>Tool not found</EmptyTitle>
            <EmptyDescription>
              This listing may have been removed by its owner.
            </EmptyDescription>
          </EmptyHeader>
          <div className="mt-3">
            <Link
              href="/browse"
              className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Back to Browse
            </Link>
          </div>
        </Empty>
      </div>
    );
  }

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error("Please pick both a start date and a return date.");
      return;
    }
    if (endDate < startDate) {
      toast.error("Return date must be on or after the start date.");
      return;
    }
    setSubmitting(true);
    try {
      await requestBorrow({
        toolId: authTool._id,
        startDate,
        endDate,
        note: note.trim() || undefined,
      });
      toast.success(`Borrow request sent to ${authTool.ownerName}`);
      router.push("/requests");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not send borrow request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    try {
      await deleteTool(authTool._id);
      toast.success(`Removed "${authTool.name}"`);
      router.push(authTool.isOwner ? "/my-listings" : "/browse");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not remove listing."
      );
      setRemoving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-5 pt-5 pb-12">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-neutral-100">
            {authTool.imageUrl ? (
              <img
                src={authTool.imageUrl}
                alt={authTool.name}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground/50">
                <WrenchIcon className="size-12" />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="flex flex-col gap-1.5">
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Link
                href="/browse"
                className="transition-colors hover:text-foreground"
              >
                Browse
              </Link>
              <ChevronRightIcon className="size-3.5 shrink-0" />
              <Link
                href={`/browse?category=${authTool.category}`}
                className="transition-colors hover:text-foreground"
              >
                {CATEGORY_LABELS[authTool.category]}
              </Link>
              <ChevronRightIcon className="size-3.5 shrink-0" />
              <span>{CONDITION_LABELS[authTool.condition]}</span>
            </nav>

            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              {authTool.name}
            </h1>

            <div className="mt-1 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xl font-bold tracking-tight">
                <span
                  className={
                    authTool.isAvailable
                      ? "size-2.5 shrink-0 rounded-full bg-emerald-600"
                      : "size-2.5 shrink-0 rounded-full bg-muted-foreground/50"
                  }
                />
                <span
                  className={
                    authTool.isAvailable
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {authTool.isAvailable ? "Available" : "On loan"}
                </span>
              </div>

              {(authTool.isOwner || authTool.canDelete) && (
                <div className="flex items-center gap-2">
                  {authTool.isOwner && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg px-3 text-xs font-medium"
                      onClick={() => setEditOpen(true)}
                      disabled={removing}
                    >
                      <PencilIcon data-icon="inline-start" />
                      Edit
                    </Button>
                  )}
                  {authTool.canDelete && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg px-3 text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={handleRemove}
                      disabled={removing}
                    >
                      <Trash2Icon data-icon="inline-start" />
                      {removing ? "Removing..." : "Remove"}
                    </Button>
                  )}
                </div>
              )}
            </div>

            <p className="mt-0.5 text-xs text-muted-foreground">
              {CATEGORY_LABELS[authTool.category]} · Listed{" "}
              {formatRelativeTime(authTool.createdAt)}
            </p>
          </div>

          <div className="w-8 border-t border-border" />

          <p className="text-[15px] leading-relaxed text-foreground/90">
            {authTool.description}
          </p>

          <form
            id="borrow-request-form"
            onSubmit={handleBorrowSubmit}
            className="flex flex-col gap-5"
          >
            {!authTool.isOwner && authTool.isAvailable && (
              <div className="flex flex-col gap-2.5">
                <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Borrow dates
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="borrow-start"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Start date
                    </label>
                    <Input
                      id="borrow-start"
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="borrow-end"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Return date
                    </label>
                    <Input
                      id="borrow-end"
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Textarea
                  id="borrow-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={`Optional note for ${authTool.ownerName.split(" ")[0]} (project or pickup time)`}
                  rows={2}
                  maxLength={400}
                />
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                Lender
              </span>
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  <Avatar className="size-11">
                    {authTool.ownerAvatarUrl && (
                      <AvatarImage
                        src={authTool.ownerAvatarUrl}
                        alt={authTool.ownerName}
                        className="object-cover"
                      />
                    )}
                    <AvatarFallback className="bg-secondary text-sm font-semibold text-secondary-foreground">
                      {getInitials(authTool.ownerName)}
                    </AvatarFallback>
                  </Avatar>
                  {authTool.ownerTrustedLender && (
                    <span
                      aria-label="Trusted Lender verified"
                      className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full bg-blue-600 text-white ring-2 ring-background"
                    >
                      <CheckIcon className="size-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-[15px] font-semibold text-foreground">
                    {authTool.ownerName}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {authTool.ownerTrustedLender
                      ? "Trusted Lender"
                      : "Neighbor"}
                  </span>
                </div>
              </div>
            </div>

            {authTool.isOwner ? (
              <Button
                type="button"
                variant="outline"
                className="h-12 w-full rounded-xl text-[15px] font-semibold"
                onClick={() => setEditOpen(true)}
              >
                Edit your listing
              </Button>
            ) : !authTool.isAvailable ? (
              <Button
                type="button"
                className="h-12 w-full rounded-xl text-[15px] font-semibold"
                disabled
              >
                Currently on loan
              </Button>
            ) : (
              <Button
                type="submit"
                className="h-12 w-full rounded-xl text-[15px] font-semibold"
                disabled={submitting}
              >
                {submitting ? "Sending request..." : "Request to borrow"}
              </Button>
            )}
          </form>
        </div>
      </div>

      {relatedAuthTools.length > 0 && (
        <section className="mt-12 border-t border-border/80 pt-8">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-heading text-[20px] font-bold tracking-tight text-foreground">
              More tools nearby
            </h2>
            <Link
              href="/browse"
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-[14px] font-semibold text-foreground transition-colors hover:bg-muted"
            >
              <span>See more</span>
              <ChevronRightIcon className="size-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {relatedAuthTools.map((item) => (
              <ToolCard key={item._id} tool={item} />
            ))}
          </div>
        </section>
      )}

      <ToolFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        editingTool={authTool}
      />
    </div>
  );
}
