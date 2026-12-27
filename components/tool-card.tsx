"use client";

import Link from "next/link";
import { SignInButton } from "@clerk/nextjs";
import { ShieldCheckIcon, WrenchIcon } from "lucide-react";

import { useLendLoop } from "@/lib/lendloop-context";
import {
  CATEGORY_LABELS,
  type AuthenticatedToolItem,
  type PublicToolItem,
} from "@/lib/lendloop-types";

interface ToolCardProps {
  tool: AuthenticatedToolItem;
}

export function ToolCard({ tool }: ToolCardProps) {
  return (
    <Link href={`/tools/${tool._id}`} className="group flex flex-col text-left">
      <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted">
        {tool.imageUrl ? (
          <img
            src={tool.imageUrl}
            alt={tool.name}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <WrenchIcon className="size-8" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-0.5 pt-2">
        <div className="flex items-center gap-1.5 text-[14px] font-bold leading-snug">
          <span
            className={
              tool.isAvailable
                ? "size-1.5 shrink-0 rounded-full bg-emerald-600"
                : "size-1.5 shrink-0 rounded-full bg-muted-foreground/50"
            }
          />
          <span
            className={
              tool.isAvailable ? "text-foreground" : "text-muted-foreground"
            }
          >
            {tool.isAvailable ? "Available" : "On loan"}
          </span>
        </div>

        <h3 className="truncate text-[13.5px] font-normal leading-snug text-foreground group-hover:underline">
          {tool.name}
        </h3>

        <div className="flex items-center gap-1 text-[12px] leading-snug text-muted-foreground">
          <span className="truncate">
            {CATEGORY_LABELS[tool.category]} · {tool.ownerName}
          </span>
          {tool.ownerTrustedLender && (
            <ShieldCheckIcon
              aria-label="Trusted Lender"
              className="size-3.5 shrink-0 text-primary"
            />
          )}
        </div>
      </div>
    </Link>
  );
}

interface PublicToolCardProps {
  tool: PublicToolItem;
}

export function PublicToolCard({ tool }: PublicToolCardProps) {
  const { isDemoMode, setDemoView } = useLendLoop();

  const cardBody = (
    <>
      <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted">
        {tool.imageUrl ? (
          <img
            src={tool.imageUrl}
            alt={tool.name}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground/50">
            <WrenchIcon className="size-8" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-0.5 pt-2">
        <h3 className="truncate text-[14px] font-bold leading-snug text-foreground group-hover:underline">
          {tool.name}
        </h3>
        <p className="truncate text-[12.5px] leading-snug text-muted-foreground">
          {CATEGORY_LABELS[tool.category]}
        </p>
      </div>
    </>
  );

  if (isDemoMode) {
    return (
      <button
        type="button"
        onClick={() => setDemoView("user")}
        className="group flex w-full cursor-pointer flex-col text-left"
      >
        {cardBody}
      </button>
    );
  }

  return (
    <SignInButton mode="modal">
      <button
        type="button"
        className="group flex w-full cursor-pointer flex-col text-left"
      >
        {cardBody}
      </button>
    </SignInButton>
  );
}
