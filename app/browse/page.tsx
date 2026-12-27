"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronRightIcon, SparklesIcon, WrenchIcon } from "lucide-react";

import { PublicToolCard, ToolCard } from "@/components/tool-card";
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
  ALL_CATEGORIES,
  ALL_CONDITIONS,
  CATEGORY_LABELS,
  CONDITION_LABELS,
  matchesToolQuery,
  type ToolCategory,
  type ToolCondition,
} from "@/lib/lendloop-types";
import { cn } from "@/lib/utils";

type AvailabilityFilter = "all" | "available" | "on-loan";

const BROWSE_SUGGESTED_TERMS = [
  "drill",
  "miter saw",
  "waffle maker",
  "tent",
  "espresso",
  "sander",
  "leaf blower",
  "multimeter",
  "jigsaw",
  "pruner",
  "food processor",
  "laser level",
  "camp stove",
  "socket set",
] as const;

function isValidCategory(value: string | null): value is ToolCategory {
  return Boolean(value && ALL_CATEGORIES.includes(value as ToolCategory));
}

function BrowsePageInner() {
  const searchParams = useSearchParams();
  const { isAuthenticated, isLoading, publicTools, tools } = useLendLoop();

  const urlQuery = searchParams.get("q") ?? "";
  const urlCategoryParam = searchParams.get("category");
  const initialCategory: "all" | ToolCategory = isValidCategory(urlCategoryParam)
    ? urlCategoryParam
    : "all";

  const [selectedCategory, setSelectedCategory] = React.useState<
    "all" | ToolCategory
  >(initialCategory);
  const [availability, setAvailability] =
    React.useState<AvailabilityFilter>("all");
  const [selectedCondition, setSelectedCondition] = React.useState<
    ToolCondition | null
  >(null);
  const [activeQuery, setActiveQuery] = React.useState(urlQuery);

  React.useEffect(() => {
    setActiveQuery(urlQuery);
  }, [urlQuery]);

  React.useEffect(() => {
    setSelectedCategory(
      isValidCategory(urlCategoryParam) ? urlCategoryParam : "all"
    );
  }, [urlCategoryParam]);

  const clearAllFilters = () => {
    setSelectedCategory("all");
    setAvailability("all");
    setSelectedCondition(null);
    setActiveQuery("");
  };

  const filteredPublicTools = React.useMemo(() => {
    return publicTools.filter((tool) => {
      if (selectedCategory !== "all" && tool.category !== selectedCategory) {
        return false;
      }
      return matchesToolQuery(
        `${tool.name} ${CATEGORY_LABELS[tool.category]}`,
        activeQuery
      );
    });
  }, [publicTools, selectedCategory, activeQuery]);

  const filteredAuthTools = React.useMemo(() => {
    return tools.filter((tool) => {
      if (selectedCategory !== "all" && tool.category !== selectedCategory) {
        return false;
      }
      if (availability === "available" && !tool.isAvailable) {
        return false;
      }
      if (availability === "on-loan" && tool.isAvailable) {
        return false;
      }
      if (selectedCondition && tool.condition !== selectedCondition) {
        return false;
      }
      return matchesToolQuery(
        `${tool.name} ${tool.description} ${CATEGORY_LABELS[tool.category]} ${tool.ownerName}`,
        activeQuery
      );
    });
  }, [tools, selectedCategory, availability, selectedCondition, activeQuery]);

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-5 py-6">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-7 w-80" />
        <div className="mt-2 flex gap-7">
          <Skeleton className="hidden h-96 w-56 shrink-0 lg:block" />
          <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="flex flex-col gap-2">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3.5 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const resultsCount = isAuthenticated
    ? filteredAuthTools.length
    : filteredPublicTools.length;

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col px-5 pt-4 pb-12">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-[13px] text-muted-foreground"
      >
        <Link href="/" className="transition-colors hover:text-foreground">
          Home
        </Link>
        <ChevronRightIcon className="size-3.5 shrink-0" />
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className="cursor-pointer transition-colors hover:text-foreground"
        >
          Browse
        </button>
        <ChevronRightIcon className="size-3.5 shrink-0" />
        <span className="font-semibold text-foreground">
          {selectedCategory === "all"
            ? "All Categories"
            : CATEGORY_LABELS[selectedCategory]}
        </span>
      </nav>

      <h1 className="mt-2.5 font-heading text-[21px] font-bold tracking-tight text-foreground">
        {activeQuery.trim()
          ? `Results for "${activeQuery.trim()}"`
          : "Tools available in your neighborhood"}
      </h1>

      <div className="mt-2.5 flex items-center gap-3.5 overflow-x-auto pb-1 text-[13px]">
        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-muted-foreground">
          <SparklesIcon className="size-3.5" />
          Suggested
        </span>
        {BROWSE_SUGGESTED_TERMS.map((term) => {
          const isSelected = activeQuery.toLowerCase() === term;
          return (
            <button
              key={term}
              type="button"
              onClick={() => setActiveQuery((prev) => (prev === term ? "" : term))}
              className={cn(
                "shrink-0 cursor-pointer transition-colors hover:text-foreground hover:underline",
                isSelected
                  ? "font-semibold text-foreground underline"
                  : "text-foreground/85"
              )}
            >
              {term}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-7 lg:flex-row lg:items-start">
        <aside className="flex w-full shrink-0 flex-col lg:w-56">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-foreground">
              Availability
            </h2>
            <button
              type="button"
              onClick={clearAllFilters}
              className="cursor-pointer text-xs text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
            >
              Clear all
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[14px] lg:flex-col lg:gap-y-1.5">
            {isAuthenticated ? (
              <>
                {(
                  [
                    ["all", "All"],
                    ["available", "Available now"],
                    ["on-loan", "On loan"],
                  ] as const
                ).map(([value, label]) => {
                  const active = availability === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAvailability(value)}
                      className={cn(
                        "w-fit cursor-pointer text-left transition-colors",
                        active
                          ? "font-semibold text-foreground underline underline-offset-4"
                          : "text-foreground/75 hover:text-foreground"
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </>
            ) : (
              <span className="w-fit font-semibold text-foreground underline underline-offset-4">
                Available now
              </span>
            )}
          </div>

          <div className="my-5 border-t border-border/80" />

          <div>
            <h2 className="text-[15px] font-bold text-foreground">Category</h2>
            <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[14px] lg:flex-col lg:gap-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={cn(
                    "cursor-pointer text-left transition-colors",
                    selectedCategory === "all"
                      ? "font-bold text-primary"
                      : "text-foreground/85 hover:text-foreground"
                  )}
                >
                  All Categories
                </button>
              </li>
              {ALL_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <li key={category} className="lg:pl-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        "cursor-pointer text-left transition-colors",
                        active
                          ? "font-bold text-primary"
                          : "text-foreground/85 hover:text-foreground"
                      )}
                    >
                      {CATEGORY_LABELS[category]}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {isAuthenticated && (
            <>
              <div className="my-5 border-t border-border/80" />

              <div>
                <h2 className="text-[15px] font-bold text-foreground">
                  Condition
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ALL_CONDITIONS.map((condition) => {
                    const active = selectedCondition === condition;
                    return (
                      <button
                        key={condition}
                        type="button"
                        onClick={() =>
                          setSelectedCondition((prev) =>
                            prev === condition ? null : condition
                          )
                        }
                        className={cn(
                          "cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                          active
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-card text-foreground hover:border-foreground/40 hover:bg-muted"
                        )}
                      >
                        {CONDITION_LABELS[condition]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </aside>

        <div className="min-w-0 flex-1">
          {resultsCount === 0 ? (
            <Empty className="rounded-xl border bg-card py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <WrenchIcon />
                </EmptyMedia>
                <EmptyTitle>No tools match these filters</EmptyTitle>
                <EmptyDescription>
                  Reset your category, availability, or condition filters to see
                  more neighborhood tools.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : isAuthenticated ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {filteredAuthTools.map((tool) => (
                <ToolCard key={tool._id} tool={tool} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {filteredPublicTools.map((tool) => (
                <PublicToolCard key={tool._id} tool={tool} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BrowsePage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-5 py-6">
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-7 w-80" />
        </div>
      }
    >
      <BrowsePageInner />
    </React.Suspense>
  );
}
