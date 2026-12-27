"use client";

import * as React from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";

import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  DEMO_AUTH_TOOLS,
  DEMO_LENDERS,
  DEMO_LOANS,
} from "@/lib/demo-data";
import type {
  AuthenticatedToolItem,
  CurrentUser,
  DemoView,
  LenderAdminItem,
  LoanItem,
  PublicToolItem,
  ToolFormInput,
} from "@/lib/lendloop-types";

export interface LendLoopContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  currentUser: CurrentUser | null;
  publicTools: PublicToolItem[];
  tools: AuthenticatedToolItem[];
  myListings: AuthenticatedToolItem[];
  myRequests: LoanItem[];
  incomingRequests: LoanItem[];
  allLoansAdmin: LoanItem[];
  lendersAdmin: LenderAdminItem[];
  isDemoMode: boolean;
  demoView: DemoView;
  setDemoView: (view: DemoView) => void;
  createTool: (input: ToolFormInput) => Promise<void>;
  updateTool: (toolId: string, input: ToolFormInput) => Promise<void>;
  deleteTool: (toolId: string) => Promise<void>;
  requestBorrow: (params: {
    toolId: string;
    startDate: string;
    endDate: string;
    note?: string;
  }) => Promise<void>;
  decideRequest: (
    loanId: string,
    decision: "approved" | "declined"
  ) => Promise<void>;
  markReturned: (loanId: string) => Promise<void>;
  toggleTrustedLender: (userId: string, trusted: boolean) => Promise<void>;
}

const LendLoopContext = React.createContext<LendLoopContextValue | null>(null);

const DEMO_VIEW_STORAGE_KEY = "lendloop_demo_view";

function isValidDemoView(value: string | null): value is DemoView {
  return value === "public" || value === "user" || value === "admin";
}

export function LendLoopDemoProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [demoView, setDemoViewState] = React.useState<DemoView>("public");
  const [tools, setTools] =
    React.useState<AuthenticatedToolItem[]>(DEMO_AUTH_TOOLS);
  const [loans, setLoans] = React.useState<LoanItem[]>(DEMO_LOANS);
  const [lenders, setLenders] = React.useState<LenderAdminItem[]>(DEMO_LENDERS);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramView = params.get("view");
    if (isValidDemoView(paramView)) {
      setDemoViewState(paramView);
      window.sessionStorage.setItem(DEMO_VIEW_STORAGE_KEY, paramView);
      return;
    }
    const stored = window.sessionStorage.getItem(DEMO_VIEW_STORAGE_KEY);
    if (isValidDemoView(stored)) {
      setDemoViewState(stored);
    }
  }, []);

  const setDemoView = React.useCallback((next: DemoView) => {
    setDemoViewState(next);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(DEMO_VIEW_STORAGE_KEY, next);
    }
  }, []);

  const isAuthenticated = demoView !== "public";
  const isAdmin = demoView === "admin";

  const currentUser: CurrentUser | null = isAuthenticated
    ? {
        displayName: "Marcel Pytlewski",
        avatarUrl: "/avatars/marcel.jpg",
        role: isAdmin ? "admin" : "user",
        trustedLender: true,
      }
    : null;

  const publicTools: PublicToolItem[] = React.useMemo(
    () =>
      tools
        .filter((t) => t.isAvailable)
        .map((t) => ({
          _id: t._id,
          name: t.name,
          category: t.category,
          imageUrl: t.imageUrl,
        })),
    [tools]
  );

  const effectiveTools: AuthenticatedToolItem[] = React.useMemo(
    () =>
      tools.map((t) => ({
        ...t,
        canDelete: t.isOwner || isAdmin,
      })),
    [tools, isAdmin]
  );

  const myListings = React.useMemo(
    () => effectiveTools.filter((t) => t.isOwner),
    [effectiveTools]
  );

  const myRequests = React.useMemo(
    () => loans.filter((l) => l.borrowerName === "Marcel Pytlewski"),
    [loans]
  );

  const incomingRequests = React.useMemo(
    () => loans.filter((l) => l.lenderName === "Marcel Pytlewski"),
    [loans]
  );

  const createTool = React.useCallback(async (input: ToolFormInput) => {
    const next: AuthenticatedToolItem = {
      _id: `tool_${Date.now()}`,
      ...input,
      imageUrl: input.imageUrl?.trim() || undefined,
      isAvailable: true,
      ownerName: "Marcel Pytlewski",
      ownerAvatarUrl: "/avatars/marcel.jpg",
      ownerTrustedLender: true,
      isOwner: true,
      canDelete: true,
      createdAt: Date.now(),
    };
    setTools((prev) => [next, ...prev]);
  }, []);

  const updateTool = React.useCallback(
    async (toolId: string, input: ToolFormInput) => {
      setTools((prev) =>
        prev.map((t) =>
          t._id === toolId
            ? {
                ...t,
                ...input,
                imageUrl: input.imageUrl?.trim() || undefined,
              }
            : t
        )
      );
    },
    []
  );

  const deleteTool = React.useCallback(async (toolId: string) => {
    setTools((prev) => prev.filter((t) => t._id !== toolId));
  }, []);

  const requestBorrow = React.useCallback(
    async ({
      toolId,
      startDate,
      endDate,
      note,
    }: {
      toolId: string;
      startDate: string;
      endDate: string;
      note?: string;
    }) => {
      const target = tools.find((t) => t._id === toolId);
      if (!target) throw new Error("Tool not found.");
      const now = Date.now();
      const nextLoan: LoanItem = {
        _id: `loan_${now}`,
        toolId,
        toolName: target.name,
        toolCategory: target.category,
        lenderName: target.ownerName,
        lenderTrusted: target.ownerTrustedLender,
        borrowerName: "Marcel Pytlewski",
        startDate,
        endDate,
        status: "pending",
        note,
        reminderCount: 0,
        recentAutomation: [
          {
            _id: `ev_${now}`,
            eventType: "request_notification_sent",
            channel: "n8n-webhook",
            summary: "Borrow request received",
            createdAt: now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };
      setLoans((prev) => [nextLoan, ...prev]);
    },
    [tools]
  );

  const decideRequest = React.useCallback(
    async (loanId: string, decision: "approved" | "declined") => {
      const now = Date.now();
      const target = loans.find((l) => l._id === loanId);
      if (!target) return;
      setLoans((prev) =>
        prev.map((l) =>
          l._id === loanId
            ? {
                ...l,
                status: decision,
                updatedAt: now,
                recentAutomation: [
                  {
                    _id: `ev_${now}`,
                    eventType: "request_notification_sent",
                    channel: "n8n-webhook",
                    summary:
                      decision === "approved"
                        ? "Request approved"
                        : "Request declined",
                    createdAt: now,
                  },
                  ...l.recentAutomation,
                ],
              }
            : l
        )
      );
      if (decision === "approved") {
        setTools((prev) =>
          prev.map((t) =>
            t._id === target.toolId ? { ...t, isAvailable: false } : t
          )
        );
      }
    },
    [loans]
  );

  const markReturned = React.useCallback(
    async (loanId: string) => {
      const now = Date.now();
      const target = loans.find((l) => l._id === loanId);
      if (!target) return;
      setLoans((prev) =>
        prev.map((l) =>
          l._id === loanId
            ? {
                ...l,
                status: "returned",
                updatedAt: now,
                recentAutomation: [
                  {
                    _id: `ev_${now}`,
                    eventType: "request_notification_sent",
                    channel: "n8n-webhook",
                    summary: "Marked as returned",
                    createdAt: now,
                  },
                  ...l.recentAutomation,
                ],
              }
            : l
        )
      );
      setTools((prev) =>
        prev.map((t) =>
          t._id === target.toolId ? { ...t, isAvailable: true } : t
        )
      );
    },
    [loans]
  );

  const toggleTrustedLender = React.useCallback(
    async (userId: string, trusted: boolean) => {
      const targetUser = lenders.find((u) => u._id === userId);
      setLenders((prev) =>
        prev.map((u) =>
          u._id === userId ? { ...u, trustedLender: trusted } : u
        )
      );
      if (targetUser) {
        setTools((prev) =>
          prev.map((t) =>
            t.ownerName === targetUser.displayName
              ? { ...t, ownerTrustedLender: trusted }
              : t
          )
        );
        setLoans((prev) =>
          prev.map((l) =>
            l.lenderName === targetUser.displayName
              ? { ...l, lenderTrusted: trusted }
              : l
          )
        );
      }
    },
    [lenders]
  );

  const value: LendLoopContextValue = {
    isAuthenticated,
    isLoading: false,
    currentUser,
    publicTools,
    tools: effectiveTools,
    myListings,
    myRequests,
    incomingRequests,
    allLoansAdmin: isAdmin ? loans : [],
    lendersAdmin: isAdmin ? lenders : [],
    isDemoMode: true,
    demoView,
    setDemoView,
    createTool,
    updateTool,
    deleteTool,
    requestBorrow,
    decideRequest,
    markReturned,
    toggleTrustedLender,
  };

  return (
    <LendLoopContext.Provider value={value}>
      {children}
    </LendLoopContext.Provider>
  );
}

export function LendLoopLiveProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const syncUser = useMutation(api.users.syncCurrentUser);
  const [synced, setSynced] = React.useState(false);

  React.useEffect(() => {
    if (isAuthenticated && !synced) {
      syncUser()
        .then(() => setSynced(true))
        .catch(() => {});
    }
    if (!isAuthenticated) {
      setSynced(false);
    }
  }, [isAuthenticated, synced, syncUser]);

  const currentUser = useQuery(
    api.users.currentUser,
    isAuthenticated ? {} : "skip"
  );
  const publicTools = useQuery(api.tools.listPublicAvailable, {}) ?? [];
  const authTools =
    useQuery(
      api.tools.listAuthenticated,
      isAuthenticated && currentUser ? {} : "skip"
    ) ?? [];
  const myListingsRaw =
    useQuery(
      api.tools.listMine,
      isAuthenticated && currentUser ? {} : "skip"
    ) ?? [];
  const myRequests =
    useQuery(
      api.loans.listMyRequests,
      isAuthenticated && currentUser ? {} : "skip"
    ) ?? [];
  const incomingRequests =
    useQuery(
      api.loans.listIncomingRequests,
      isAuthenticated && currentUser ? {} : "skip"
    ) ?? [];

  const isAdmin = currentUser?.role === "admin";
  const allLoansAdmin =
    useQuery(
      api.loans.listAllLoansAdmin,
      isAuthenticated && isAdmin ? {} : "skip"
    ) ?? [];
  const lendersAdmin =
    useQuery(
      api.users.listLendersAdmin,
      isAuthenticated && isAdmin ? {} : "skip"
    ) ?? [];

  const createToolMut = useMutation(api.tools.create);
  const updateToolMut = useMutation(api.tools.update);
  const removeToolMut = useMutation(api.tools.remove);
  const requestBorrowMut = useMutation(api.loans.requestBorrow);
  const decideRequestMut = useMutation(api.loans.decideRequest);
  const markReturnedMut = useMutation(api.loans.markReturned);
  const setTrustedLenderMut = useMutation(api.users.setTrustedLender);

  const myListings: AuthenticatedToolItem[] = React.useMemo(
    () =>
      myListingsRaw.map((t) => ({
        ...t,
        ownerName: currentUser?.displayName ?? "You",
        ownerAvatarUrl: currentUser?.avatarUrl,
        ownerTrustedLender: currentUser?.trustedLender ?? false,
        isOwner: true,
        canDelete: true,
      })),
    [myListingsRaw, currentUser]
  );

  const value: LendLoopContextValue = {
    isAuthenticated: isAuthenticated && Boolean(currentUser),
    isLoading: isLoading || (isAuthenticated && currentUser === undefined),
    currentUser: currentUser ?? null,
    publicTools: publicTools as PublicToolItem[],
    tools: authTools as AuthenticatedToolItem[],
    myListings,
    myRequests: myRequests as LoanItem[],
    incomingRequests: incomingRequests as LoanItem[],
    allLoansAdmin: allLoansAdmin as LoanItem[],
    lendersAdmin: lendersAdmin as LenderAdminItem[],
    isDemoMode: false,
    demoView: isAuthenticated ? (isAdmin ? "admin" : "user") : "public",
    setDemoView: () => {},
    createTool: async (input) => {
      await createToolMut(input);
    },
    updateTool: async (toolId, input) => {
      await updateToolMut({ toolId: toolId as Id<"tools">, ...input });
    },
    deleteTool: async (toolId) => {
      await removeToolMut({ toolId: toolId as Id<"tools"> });
    },
    requestBorrow: async ({ toolId, startDate, endDate, note }) => {
      await requestBorrowMut({
        toolId: toolId as Id<"tools">,
        startDate,
        endDate,
        note,
      });
    },
    decideRequest: async (loanId, decision) => {
      await decideRequestMut({ loanId: loanId as Id<"loans">, decision });
    },
    markReturned: async (loanId) => {
      await markReturnedMut({ loanId: loanId as Id<"loans"> });
    },
    toggleTrustedLender: async (userId, trusted) => {
      await setTrustedLenderMut({ userId: userId as Id<"users">, trusted });
    },
  };

  return (
    <LendLoopContext.Provider value={value}>
      {children}
    </LendLoopContext.Provider>
  );
}

export function useLendLoop(): LendLoopContextValue {
  const ctx = React.useContext(LendLoopContext);
  if (!ctx) {
    throw new Error("useLendLoop must be used within LendLoopProvider.");
  }
  return ctx;
}
