export type ToolCategory =
  | "power-tools"
  | "garden"
  | "kitchen"
  | "camping"
  | "automotive"
  | "other";

export type ToolCondition = "new" | "good" | "fair";

export type LoanStatus = "pending" | "approved" | "declined" | "returned";

export type UserRole = "user" | "admin";

export type DemoView = "public" | "user" | "admin";

export interface CurrentUser {
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  trustedLender: boolean;
}

export interface ToolFormInput {
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  description: string;
  imageUrl?: string;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export interface PublicToolItem {
  _id: string;
  name: string;
  category: ToolCategory;
  imageUrl?: string;
}

export interface AuthenticatedToolItem {
  _id: string;
  name: string;
  category: ToolCategory;
  condition: ToolCondition;
  description: string;
  imageUrl?: string;
  isAvailable: boolean;
  ownerName: string;
  ownerAvatarUrl?: string;
  ownerTrustedLender: boolean;
  isOwner: boolean;
  canDelete: boolean;
  createdAt: number;
}

export interface AutomationEventItem {
  _id: string;
  eventType:
    | "request_notification_sent"
    | "overdue_reminder_sent"
    | "workflow_error";
  channel: string;
  summary: string;
  createdAt: number;
}

export interface LoanItem {
  _id: string;
  toolId: string;
  toolName: string;
  toolCategory: ToolCategory;
  lenderName: string;
  lenderTrusted: boolean;
  borrowerName: string;
  startDate: string;
  endDate: string;
  status: LoanStatus;
  note?: string;
  lastReminderAt?: number;
  reminderCount: number;
  recentAutomation: AutomationEventItem[];
  createdAt: number;
  updatedAt: number;
}

export interface LenderAdminItem {
  _id: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  trustedLender: boolean;
  createdAt: number;
}

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  "power-tools": "Power Tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  automotive: "Automotive",
  other: "Other",
};

export const CONDITION_LABELS: Record<ToolCondition, string> = {
  new: "Like new",
  good: "Good",
  fair: "Fair",
};

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  returned: "Returned",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  user: "User",
};

export const ALL_CATEGORIES: ToolCategory[] = [
  "power-tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "other",
];

export const ALL_CONDITIONS: ToolCondition[] = ["new", "good", "fair"];

export const SUGGESTED_SEARCH_TERMS = [
  "drill",
  "miter saw",
  "waffle maker",
  "tent",
  "espresso",
  "sander",
  "leaf blower",
  "multimeter",
] as const;

export function matchesToolQuery(haystack: string, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  const target = haystack.toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return tokens.every((token) => {
    if (target.includes(token)) return true;
    if (token === "pruner" && target.includes("pruning")) return true;
    return false;
  });
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseIsoDate(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function formatDateRange(startIso: string, endIso: string): string {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return `${startIso} to ${endIso}`;
  const startMonth = SHORT_MONTHS[start.month - 1];
  const endMonth = SHORT_MONTHS[end.month - 1];
  if (!startMonth || !endMonth) return `${startIso} to ${endIso}`;

  if (start.year === end.year) {
    return `${startMonth} ${start.day} to ${endMonth} ${end.day}, ${end.year}`;
  }
  return `${startMonth} ${start.day}, ${start.year} to ${endMonth} ${end.day}, ${end.year}`;
}

export function formatRelativeTime(timestampMs: number): string {
  const diffMs = Date.now() - timestampMs;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "1 day ago";
  return `${diffDays} days ago`;
}
