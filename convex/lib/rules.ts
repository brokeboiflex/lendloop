export type Role = "user" | "admin";
export type LoanState = "pending" | "approved" | "declined" | "returned";

export interface ActorLike {
  _id: string;
  role: Role;
}

export interface ToolLike {
  _id: string;
  ownerId: string;
  name: string;
  category: string;
  condition: string;
  description: string;
  imageUrl?: string;
  isAvailable: boolean;
}

export interface LoanLike {
  _id: string;
  lenderId: string;
  borrowerId: string;
  status: LoanState;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function canEditTool(actor: ActorLike, tool: ToolLike): boolean {
  return tool.ownerId === actor._id;
}

export function canDeleteTool(actor: ActorLike, tool: ToolLike): boolean {
  return tool.ownerId === actor._id || actor.role === "admin";
}

export function canActOnLoanAsLender(actor: ActorLike, loan: LoanLike): boolean {
  return loan.lenderId === actor._id;
}

export function canViewAdminPanel(actor: ActorLike): boolean {
  return actor.role === "admin";
}

export function validateBorrowRequest(params: {
  borrowerId: string;
  tool: ToolLike;
  startDate: string;
  endDate: string;
}): { ok: true } | { ok: false; error: string } {
  const { borrowerId, tool, startDate, endDate } = params;
  if (!ISO_DATE_RE.test(startDate) || !ISO_DATE_RE.test(endDate)) {
    return { ok: false, error: "VALIDATION: Dates must use YYYY-MM-DD format." };
  }
  if (endDate < startDate) {
    return {
      ok: false,
      error: "VALIDATION: Return date cannot be before start date.",
    };
  }
  if (tool.ownerId === borrowerId) {
    return {
      ok: false,
      error: "VALIDATION: You cannot borrow your own tool.",
    };
  }
  if (!tool.isAvailable) {
    return {
      ok: false,
      error: "CONFLICT: This tool is currently borrowed.",
    };
  }
  return { ok: true };
}

export function validateLoanTransition(
  currentStatus: LoanState,
  nextStatus: "approved" | "declined" | "returned"
): { ok: true } | { ok: false; error: string } {
  if (
    (nextStatus === "approved" || nextStatus === "declined") &&
    currentStatus !== "pending"
  ) {
    return {
      ok: false,
      error: "CONFLICT: Only pending requests can be approved or declined.",
    };
  }
  if (nextStatus === "returned" && currentStatus !== "approved") {
    return {
      ok: false,
      error: "CONFLICT: Only approved loans can be marked as returned.",
    };
  }
  return { ok: true };
}

/**
 * Strict data-minimization projection for the unauthenticated public board.
 * Exposes only tool identity, name, category, and photo URL while stripping
 * ownerId, description, condition, and availability flags.
 */
export function toPublicToolProjection(tool: ToolLike): {
  _id: string;
  name: string;
  category: string;
  imageUrl?: string;
} {
  return {
    _id: tool._id,
    name: tool.name,
    category: tool.category,
    imageUrl: tool.imageUrl,
  };
}

export function buildOverdueIdempotencyKey(
  loanId: string,
  asOfDate: string
): string {
  return `overdue:${loanId}:${asOfDate}`;
}
