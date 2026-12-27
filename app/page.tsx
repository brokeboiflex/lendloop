"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRightIcon,
  MapPinIcon,
  SearchIcon,
  SparklesIcon,
  WrenchIcon,
} from "lucide-react";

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
  CATEGORY_LABELS,
  SUGGESTED_SEARCH_TERMS,
  matchesToolQuery,
  type ToolCategory,
} from "@/lib/lendloop-types";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, publicTools, tools } = useLendLoop();

  const [selectedCategory, setSelectedCategory] = React.useState<
    "all" | ToolCategory
  >("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  const filteredPublicTools = React.useMemo(() => {
    return publicTools.filter((tool) => {
      if (selectedCategory !== "all" && tool.category !== selectedCategory) {
        return false;
      }
      return matchesToolQuery(
        `${tool.name} ${CATEGORY_LABELS[tool.category]}`,
        searchQuery
      );
    });
  }, [publicTools, selectedCategory, searchQuery]);

  const filteredAuthTools = React.useMemo(() => {
    return tools.filter((tool) => {
      if (selectedCategory !== "all" && tool.category !== selectedCategory) {
        return false;
      }
      return matchesToolQuery(
        `${tool.name} ${tool.description} ${CATEGORY_LABELS[tool.category]} ${tool.ownerName}`,
        searchQuery
      );
    });
  }, [tools, selectedCategory, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/browse?q=${encodeURIComponent(trimmed)}`);
    } else if (selectedCategory !== "all") {
      router.push(`/browse?category=${selectedCategory}`);
    } else {
      router.push("/browse");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-10">
        <div className="mx-auto flex w-full max-w-[740px] flex-col items-center gap-4">
          <Skeleton className="h-10 w-96" />
          <Skeleton className="h-5 w-72" />
          <Skeleton className="h-[52px] w-full rounded-full" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-7">
          {Array.from({ length: 14 }).map((_, idx) => (
            <div key={idx} className="flex flex-col gap-2">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3.5 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const activeItemsCount = isAuthenticated
    ? filteredAuthTools.length
    : filteredPublicTools.length;

  return (
    <div className="flex flex-col">
      <section className="mx-auto flex w-full max-w-[1400px] flex-col items-center px-5 pt-7 text-center sm:pt-9">
        <h1 className="max-w-4xl font-heading text-[34px] font-bold leading-[1.12] tracking-tight text-foreground sm:text-[42px]">
          Borrow what you need. Lend what you don&apos;t.
        </h1>
        <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">
          Safe, free tool sharing with neighbors you trust.
        </p>

        <form
          onSubmit={handleSearchSubmit}
          className="mx-auto mt-6 flex h-[52px] w-full max-w-[740px] items-center rounded-full border-[1.5px] border-foreground bg-card px-2 focus-within:ring-2 focus-within:ring-ring/20"
        >
          <div className="hidden items-center gap-1.5 border-r border-border pr-4 pl-3.5 text-sm font-medium whitespace-nowrap text-foreground sm:flex">
            <MapPinIcon className="size-4 shrink-0" />
            <span>Nearby</span>
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="What tool are you looking for?"
            aria-label="Search neighborhood tools"
            className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-[15px] text-foreground outline-none placeholder:text-muted-foreground/80"
          />
          <button
            type="submit"
            aria-label="Search"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <SearchIcon className="size-4" />
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-[13px]">
          <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
            <SparklesIcon className="size-3.5" />
            Suggested
          </span>
          {SUGGESTED_SEARCH_TERMS.map((term) => {
            const isSelected = searchQuery.toLowerCase() === term;
            return (
              <button
                key={term}
                type="button"
                onClick={() => setSearchQuery((prev) => (prev === term ? "" : term))}
                className={cn(
                  "cursor-pointer transition-colors hover:text-foreground hover:underline",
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
      </section>

      <div className="mt-8 border-t border-border/80" />

      <section className="mx-auto w-full max-w-[1400px] px-5 pt-6 pb-10">
        <h2 className="font-heading text-[21px] font-bold tracking-tight text-foreground">
          {isAuthenticated
            ? "Borrow tools in your neighborhood"
            : "Borrow tools nearby"}
        </h2>

        <div className="mt-4 mb-5 flex items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter by category"
            className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto sm:gap-5 lg:gap-7"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              onClick={() => setSelectedCategory("all")}
              className={cn(
                "shrink-0 cursor-pointer rounded-xl px-4 py-2 text-[15px] font-semibold transition-colors",
                selectedCategory === "all"
                  ? "bg-[#F2F3F5] text-foreground"
                  : "text-foreground/85 hover:bg-[#F2F3F5] hover:text-foreground"
              )}
            >
              All
            </button>
            {ALL_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-xl px-3 py-2 text-[15px] font-semibold transition-colors",
                    active
                      ? "bg-[#F2F3F5] px-4 text-foreground"
                      : "text-foreground/85 hover:bg-[#F2F3F5] hover:text-foreground"
                  )}
                >
                  {CATEGORY_LABELS[category]}
                </button>
              );
            })}
          </div>

          <Link
            href={
              selectedCategory === "all"
                ? "/browse"
                : `/browse?category=${selectedCategory}`
            }
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-[15px] font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <span>More</span>
            <ChevronRightIcon className="size-4" />
          </Link>
        </div>

        {activeItemsCount === 0 ? (
          <Empty className="rounded-xl border bg-card py-14">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <WrenchIcon />
              </EmptyMedia>
              <EmptyTitle>No matching tools right now</EmptyTitle>
              <EmptyDescription>
                Try another category or clear your search query to browse all
                neighborhood tools.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : isAuthenticated ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-7">
            {filteredAuthTools.map((tool) => (
              <ToolCard key={tool._id} tool={tool} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-7">
            {filteredPublicTools.map((tool) => (
              <PublicToolCard key={tool._id} tool={tool} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
