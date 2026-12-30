import type { ApiResult } from "@/lib/org-api";

export type RefundReason =
  | "EVENT_CANCELLED"
  | "EVENT_RESCHEDULED"
  | "EVENT_CHANGED"
  | "PAYMENT_ERROR"
  | "DUPLICATE_PURCHASE"
  | "ORGANIZER_FAULT"
  | "PLATFORM_FAULT"
  | "PERSONAL";

export type RefundStatus =
  | "REQUESTED"
  | "APPROVED"
  | "PROCESSING"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "REJECTED"
  | "WITHDRAWN";

export type Refund = {
  id: string;
  orderId: string;
  reason: RefundReason;
  status: RefundStatus;
  origin: "BUYER" | "ORGANIZER" | "PARYUP" | "SYSTEM";
  amount: number;
  ticketAmount: number;
  feeAmount: number;
  includesFee: boolean;
  feeOptional: boolean;
  organizerCanDecide: boolean;
  currency: string;
  buyer: { id: string; name: string | null; image: string | null };
  event: { id: string; name: string; date: string };
  orderTotal: number;
  paidAt: string | null;
  tickets: { name: string; status: string }[];
  buyerNote: string | null;
  decisionNote: string | null;
  decidedBy: string | null;
  decidedAt: string | null;
  failureCode: string | null;
  possibleDuplicate: boolean;
  createdAt: string;
  completedAt: string | null;
  organization?: { id: string; name: string };
  stripeRefundId?: string | null;
  stripeCostAmount?: number | null;
  costBearer?: "PARYUP" | "ORGANIZER";
  failureMessage?: string | null;
  attempts?: number;
};

export type RefundsPage = { items: Refund[]; nextCursor: string | null };

export type OrderRefundOptions = {
  id: string;
  currency: string;
  totalAmount: number;
  refundAmount: number;
  reasons: RefundReason[];
  usedTicketReasons: RefundReason[];
  tickets: {
    id: string;
    name: string;
    status: "ACTIVE" | "USED" | "CANCELLED" | "REFUNDED";
    ticketAmount: number;
    feeAmount: number;
    refundable: boolean;
  }[];
};

export type RefundPolicy = { acceptsPersonal: boolean; deadlineHours: number };

export type OrderClaim = {
  id: string;
  category: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    email: string;
  };
  order: {
    id: string;
    status: string;
    totalAmount: number;
    refundAmount: number;
    currency: string;
    paidAt: string | null;
    event: { id: string; name: string; date: string };
    organization: { id: string; name: string };
  };
};

export type OrderClaimsPage = {
  items: OrderClaim[];
  nextCursor: string | null;
};

export const MAX_POLICY_HOURS = 24 * 90;

export function parsePolicyHours(value: string) {
  const text = value.trim();
  if (!/^\d{1,4}$/.test(text)) return null;
  const hours = Number(text);
  return hours <= MAX_POLICY_HOURS ? hours : null;
}

export function canRefundTicket(
  options: Pick<OrderRefundOptions, "usedTicketReasons">,
  ticket: OrderRefundOptions["tickets"][number],
  reason: RefundReason | "",
) {
  if (!ticket.refundable) return false;
  if (ticket.status !== "USED") return true;
  return !reason || options.usedTicketReasons.includes(reason);
}

const ADMIN_ROUTES: { method: string; pattern: RegExp; to: string }[] = [
  { method: "GET", pattern: /^$/, to: "/admin/refunds" },
  {
    method: "POST",
    pattern: /^([\w-]+\/(?:approve|reject|retry))$/,
    to: "/admin/refunds/",
  },
  {
    method: "GET",
    pattern: /^(orders\/[\w-]+)$/,
    to: "/admin/refunds/",
  },
  {
    method: "POST",
    pattern: /^(orders\/[\w-]+)$/,
    to: "/admin/refunds/",
  },
  { method: "GET", pattern: /^claims$/, to: "/admin/support/order-claims" },
  {
    method: "POST",
    pattern: /^claims\/([\w-]+\/status)$/,
    to: "/admin/support/order-claims/",
  },
];

export function resolveAdminRefundPath(method: string, path: string) {
  for (const route of ADMIN_ROUTES) {
    const match = route.method === method ? route.pattern.exec(path) : null;
    if (match) return `${route.to}${match[1] ?? ""}`;
  }
  return null;
}

export type CancellationPreview = {
  orders: number;
  buyers: number;
  amount: number;
  ticketAmount: number;
  feeAmount: number;
  currency: string;
  activeTickets: number;
  listEntries: number;
  requests: number;
};

export type RefundCall = <T>(
  path: string,
  init?: { method?: string; body?: unknown },
) => Promise<ApiResult<T>>;

export const REFUND_FILTERS: (RefundStatus | "")[] = [
  "REQUESTED",
  "",
  "SUCCEEDED",
  "FAILED",
  "REJECTED",
];

const ROUTES: {
  method: string;
  pattern: RegExp;
  to: (id: string, action: string) => string;
}[] = [
  { method: "GET", pattern: /^$/, to: () => "/org/refunds" },
  { method: "GET", pattern: /^policy$/, to: () => "/org/refund-policy" },
  { method: "POST", pattern: /^policy$/, to: () => "/org/refund-policy" },
  {
    method: "POST",
    pattern: /^([\w-]+)\/(approve|reject|retry)$/,
    to: (id, action) => `/org/refunds/${id}/${action}`,
  },
  {
    method: "GET",
    pattern: /^orders\/([\w-]+)$/,
    to: (id) => `/org/orders/${id}/refund-options`,
  },
  {
    method: "POST",
    pattern: /^orders\/([\w-]+)$/,
    to: (id) => `/org/orders/${id}/refunds`,
  },
  {
    method: "GET",
    pattern: /^events\/([\w-]+)\/preview$/,
    to: (id) => `/org/events/${id}/cancellation-preview`,
  },
  {
    method: "POST",
    pattern: /^events\/([\w-]+)\/cancel$/,
    to: (id) => `/org/events/${id}/cancel-with-refunds`,
  },
  {
    method: "POST",
    pattern: /^events\/([\w-]+)\/change$/,
    to: (id) => `/org/events/${id}/refund-window`,
  },
];

export function resolveRefundPath(method: string, path: string) {
  for (const route of ROUTES) {
    const match = route.method === method ? route.pattern.exec(path) : null;
    if (match) return route.to(match[1] ?? "", match[2] ?? "");
  }
  return null;
}

export function selectedRefundAmount(
  options: Pick<OrderRefundOptions, "tickets">,
  selected: readonly string[],
  includeFee: boolean,
) {
  return options.tickets
    .filter((ticket) => selected.includes(ticket.id))
    .reduce(
      (sum, ticket) =>
        sum + ticket.ticketAmount + (includeFee ? ticket.feeAmount : 0),
      0,
    );
}

const ERROR_KEYS = {
  REFUND_ALREADY_OPEN: "orgs.rf.err.open",
  TICKET_NOT_REFUNDABLE: "orgs.rf.err.ticket",
  NOTHING_TO_REFUND: "orgs.rf.err.nothing",
  ORDER_NOT_REFUNDABLE: "orgs.rf.err.nothing",
  REFUND_NOT_PENDING: "orgs.rf.err.resolved",
  REFUND_NOT_FAILED: "orgs.rf.err.resolved",
  REFUND_DECIDED_BY_PARYUP: "orgs.rf.err.paryup",
  REFUND_TOTAL_CHANGED: "orgs.rf.err.total",
  EVENT_PAST: "orgs.rf.err.past",
  EVENT_STATUS_TRANSITION: "orgs.ev.err.transition",
  NO_PAID_ORDERS: "orgs.rf.err.noSales",
} as const;

export function refundErrorKey(result: ApiResult<unknown>) {
  const code = (result.data as { code?: string } | null)?.code;
  if (code && code in ERROR_KEYS)
    return ERROR_KEYS[code as keyof typeof ERROR_KEYS];
  return result.status === 403
    ? "orgs.ev.err.forbidden"
    : "orgs.ev.err.generic";
}
