"use client";

import * as React from "react";
import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import {
  LogInIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { ToolFormDialog } from "@/components/tool-form-dialog";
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
import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type AuthenticatedToolItem,
} from "@/lib/lendloop-types";

export default function MyListingsPage() {
  const {
    isAuthenticated,
    isLoading,
    myListings,
    isDemoMode,
    setDemoView,
    deleteTool,
  } = useLendLoop();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingTool, setEditingTool] =
    React.useState<AuthenticatedToolItem | null>(null);
  const [removingId, setRemovingId] = React.useState<string | null>(null);

  const openCreate = () => {
    setEditingTool(null);
    setDialogOpen(true);
  };

  const openEdit = (tool: AuthenticatedToolItem) => {
    setEditingTool(tool);
    setDialogOpen(true);
  };

  const handleRemove = async (tool: AuthenticatedToolItem) => {
    setRemovingId(tool._id);
    try {
      await deleteTool(tool._id);
      toast.success(`Removed "${tool.name}"`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not remove listing."
      );
    } finally {
      setRemovingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-8">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <Empty className="rounded-xl border bg-card py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WrenchIcon />
            </EmptyMedia>
            <EmptyTitle>Sign in to manage your listings</EmptyTitle>
            <EmptyDescription>
              List tools you own and track their availability for neighbors.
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Your listings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tools you share with neighbors.
          </p>
        </div>

        <Button
          className="w-fit rounded-full px-5 has-data-[icon=inline-start]:pl-4"
          onClick={openCreate}
        >
          <PlusIcon data-icon="inline-start" />
          List a tool
        </Button>
      </div>

      {myListings.length === 0 ? (
        <Empty className="rounded-xl border bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WrenchIcon />
            </EmptyMedia>
            <EmptyTitle>You have not listed any tools yet</EmptyTitle>
            <EmptyDescription>
              Add a drill, ladder, or kitchen mixer sitting in your closet.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="divide-y divide-border/80 rounded-xl border border-border/80 bg-card">
          {myListings.map((tool) => (
            <div
              key={tool._id}
              className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="flex items-center gap-4">
                <Link
                  href={`/tools/${tool._id}`}
                  className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-muted"
                >
                  {tool.imageUrl ? (
                    <img
                      src={tool.imageUrl}
                      alt={tool.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground/50">
                      <WrenchIcon className="size-5" />
                    </div>
                  )}
                </Link>

                <div className="flex flex-col gap-1">
                  <Link
                    href={`/tools/${tool._id}`}
                    className="text-[15px] font-semibold text-foreground hover:underline"
                  >
                    {tool.name}
                  </Link>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                    <span>
                      {CATEGORY_LABELS[tool.category]} ·{" "}
                      {CONDITION_LABELS[tool.condition]}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={
                          tool.isAvailable
                            ? "size-1.5 rounded-full bg-emerald-600"
                            : "size-1.5 rounded-full bg-muted-foreground/50"
                        }
                      />
                      <span
                        className={
                          tool.isAvailable
                            ? "font-medium text-foreground"
                            : "text-muted-foreground"
                        }
                      >
                        {tool.isAvailable ? "Available" : "On loan"}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(tool)}
                  disabled={removingId === tool._id}
                >
                  <PencilIcon data-icon="inline-start" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleRemove(tool)}
                  disabled={removingId === tool._id}
                >
                  <Trash2Icon data-icon="inline-start" />
                  {removingId === tool._id ? "Removing..." : "Delete"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ToolFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingTool={editingTool}
      />
    </div>
  );
}
