"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SignInButton, UserButton } from "@clerk/nextjs";
import { PlusIcon, SearchIcon, WrenchIcon } from "lucide-react";

import { ToolFormDialog } from "@/components/tool-form-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useLendLoop } from "@/lib/lendloop-context";
import { getInitials } from "@/lib/lendloop-types";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isAuthenticated,
    currentUser,
    incomingRequests,
    isDemoMode,
    setDemoView,
  } = useLendLoop();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [headerQuery, setHeaderQuery] = React.useState("");

  const isHome = pathname === "/";

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname === "/browse") {
      const params = new URLSearchParams(window.location.search);
      setHeaderQuery(params.get("q") ?? "");
    } else if (pathname === "/") {
      setHeaderQuery("");
    }
  }, [pathname]);

  const pendingIncomingCount = React.useMemo(
    () => incomingRequests.filter((l) => l.status === "pending").length,
    [incomingRequests]
  );

  const navItems = React.useMemo(() => {
    const items: Array<{ href: string; label: string; count?: number }> = [
      { href: "/browse", label: "Browse" },
      { href: "/my-listings", label: "My listings" },
      { href: "/requests", label: "My requests" },
      {
        href: "/incoming",
        label: "Incoming",
        count: pendingIncomingCount > 0 ? pendingIncomingCount : undefined,
      },
    ];
    if (currentUser?.role === "admin") {
      items.push({ href: "/admin", label: "Admin" });
    }
    return items;
  }, [currentUser?.role, pendingIncomingCount]);

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = headerQuery.trim();
    router.push(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : "/browse");
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 bg-background/95 backdrop-blur-sm",
          !isHome && "border-b border-border/60"
        )}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-1.5 text-primary transition-opacity hover:opacity-85"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <WrenchIcon className="size-3.5" />
              </span>
              <span className="font-heading text-xl font-bold tracking-tight text-primary">
                LendLoop
              </span>
            </Link>

            {!isHome && (
              <form
                onSubmit={handleHeaderSearchSubmit}
                className="hidden h-10 w-full max-w-[420px] items-center rounded-full border-[1.5px] border-foreground bg-card pr-1.5 pl-4 focus-within:ring-2 focus-within:ring-ring/20 sm:flex"
              >
                <input
                  type="search"
                  value={headerQuery}
                  onChange={(e) => setHeaderQuery(e.target.value)}
                  placeholder="What tool are you looking for?"
                  aria-label="Search neighborhood tools"
                  className="h-full w-full flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
                />
                <button
                  type="submit"
                  aria-label="Search tools"
                  className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted"
                >
                  <SearchIcon className="size-4" />
                </button>
              </form>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-5">
            {isAuthenticated && currentUser ? (
              <>
                <nav
                  aria-label="Primary"
                  className="hidden items-center gap-5 lg:flex"
                >
                  {navItems.map((item) => {
                    const isActive =
                      item.href === "/browse"
                        ? pathname === "/browse" ||
                          pathname.startsWith("/tools/")
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "inline-flex items-center gap-1.5 text-sm whitespace-nowrap transition-colors",
                          isActive
                            ? "font-semibold text-foreground"
                            : "font-medium text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span>{item.label}</span>
                        {item.count !== undefined && (
                          <span className="text-xs font-semibold tabular-nums text-primary">
                            {item.count}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>

                <div className="flex items-center gap-3">
                  <Button
                    size="sm"
                    className="h-9 rounded-full px-4 text-sm font-semibold has-data-[icon=inline-start]:pl-3.5"
                    onClick={() => setCreateOpen(true)}
                  >
                    <PlusIcon data-icon="inline-start" />
                    List a tool
                  </Button>

                  <div className="hidden items-center gap-2 sm:flex">
                    <Avatar size="sm">
                      {currentUser.avatarUrl && (
                        <AvatarImage
                          src={currentUser.avatarUrl}
                          alt={currentUser.displayName}
                          className="object-cover"
                        />
                      )}
                      <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                        {getInitials(currentUser.displayName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden text-sm font-medium whitespace-nowrap text-foreground xl:inline">
                      {currentUser.displayName}
                    </span>
                  </div>

                  {!isDemoMode && <UserButton />}
                </div>
              </>
            ) : isDemoMode ? (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setDemoView("user")}
                  className="cursor-pointer text-sm font-semibold text-foreground transition-colors hover:text-primary"
                >
                  Sign in
                </button>
                <Button
                  size="sm"
                  className="h-9 rounded-full px-5 text-sm font-semibold has-data-[icon=inline-start]:pl-4"
                  onClick={() => setDemoView("user")}
                >
                  Sign in to lend or borrow
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="cursor-pointer text-sm font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    Sign in
                  </button>
                </SignInButton>
                <SignInButton mode="modal">
                  <Button
                    size="sm"
                    className="h-9 rounded-full px-5 text-sm font-semibold has-data-[icon=inline-start]:pl-4"
                  >
                    Sign in to lend or borrow
                  </Button>
                </SignInButton>
              </div>
            )}
          </div>
        </div>

        {isAuthenticated && (
          <nav
            aria-label="Mobile navigation"
            className="flex items-center gap-5 overflow-x-auto border-t border-border/60 px-5 py-2.5 lg:hidden"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === "/browse"
                  ? pathname === "/browse" || pathname.startsWith("/tools/")
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 text-sm transition-colors",
                    isActive
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{item.label}</span>
                  {item.count !== undefined && (
                    <span className="text-xs font-semibold tabular-nums text-primary">
                      {item.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <ToolFormDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
