import { getDb } from "./db";

/**
 * Server-side finance helpers backed by Polar.
 *
 * Everything here runs on the server only. The Polar access token is never sent
 * to the browser: the owner-only finance page calls these helpers, renders the
 * numbers, and the client only sees the result.
 */

const POLAR_API = "https://api.polar.sh";
const POLAR_API_VERSION = "2026-10";
const ORDER_PAGE_SIZE = 100;
/** Read up to 1,000 orders in the window. Keeps serverless requests bounded. */
const MAX_ORDER_PAGES = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export const FINANCE_RANGES = [7, 30, 90] as const;
export type FinanceRange = (typeof FINANCE_RANGES)[number];

export function normalizeFinanceRange(value: unknown): FinanceRange {
  const parsed = Number(value);
  return FINANCE_RANGES.includes(parsed as FinanceRange) ? (parsed as FinanceRange) : 30;
}

export function polarConfigured(): boolean {
  return Boolean(process.env.POLAR_ACCESS_TOKEN?.trim());
}

export type FinancePoint = {
  day: number;
  label: string;
  gross: number;
  count: number;
};

export type FinancePayment = {
  id: string;
  amount: number;
  amountRefunded: number;
  currency: string;
  status: string;
  paid: boolean;
  refunded: boolean;
  description: string | null;
  customerName: string | null;
  customerEmail: string | null;
  created: number;
};

export type FinanceOverview = {
  configured: boolean;
  generatedAt: number;
  rangeDays: FinanceRange;
  currency: string;
  error: string | null;
  totals: {
    gross: number;
    net: number;
    fees: number;
    tax: number;
    refunds: number;
    count: number;
    customers: number;
    pendingCount: number;
    pendingAmount: number;
  };
  daily: FinancePoint[];
  recent: FinancePayment[];
  premium: {
    active: number;
    trials: number;
    total: number;
  };
};

type PolarList<T> = {
  items: T[];
  pagination?: {
    total_count?: number;
    max_page?: number;
  };
};

type PolarOrderStatus =
  | "draft"
  | "pending"
  | "paid"
  | "refunded"
  | "partially_refunded"
  | "void";

type PolarOrder = {
  id: string;
  created_at: string;
  status: PolarOrderStatus;
  paid: boolean;
  total_amount: number;
  tax_amount: number;
  refunded_amount: number;
  refunded_tax_amount: number;
  platform_fee_amount: number;
  currency: string;
  description: string | null;
  customer?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    external_id?: string | null;
  } | null;
  product?: {
    name?: string | null;
  } | null;
  items?: Array<{ label?: string | null }> | null;
};

type PolarErrorBody = {
  detail?: string | Array<{ msg?: string }> | null;
  error?: { message?: string } | string | null;
  message?: string | null;
};

function polarErrorMessage(body: PolarErrorBody | null, status: number): string {
  if (body) {
    if (Array.isArray(body.detail)) {
      const first = body.detail.find((entry) => entry?.msg)?.msg;
      if (first) {
        return first;
      }
    } else if (typeof body.detail === "string" && body.detail.trim()) {
      return body.detail;
    }
    if (typeof body.error === "string" && body.error.trim()) {
      return body.error;
    }
    if (body.error && typeof body.error === "object" && body.error.message) {
      return body.error.message;
    }
    if (typeof body.message === "string" && body.message.trim()) {
      return body.message;
    }
  }
  return `Polar request failed (${status})`;
}

async function polarGet<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const token = process.env.POLAR_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new Error("Polar is not configured");
  }

  const apiBase = (process.env.POLAR_API_BASE?.trim() || POLAR_API).replace(/\/+$/, "");
  const url = new URL(`${apiBase}${path}`);
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(name, String(value));
    }
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Polar-Version": POLAR_API_VERSION,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | (T & PolarErrorBody)
    | PolarErrorBody
    | null;

  if (!response.ok) {
    throw new Error(polarErrorMessage(body, response.status));
  }
  return body as T;
}

/** Read up to 1,000 orders created in the window, newest first. */
async function listOrders(since: number): Promise<PolarOrder[]> {
  const orders: PolarOrder[] = [];
  const createdAfter = new Date(since).toISOString();

  for (let page = 1; page <= MAX_ORDER_PAGES; page += 1) {
    const result = await polarGet<PolarList<PolarOrder>>("/v1/orders/", {
      limit: ORDER_PAGE_SIZE,
      page,
      created_after: createdAfter,
      sorting: "-created_at",
    });

    const items = Array.isArray(result.items) ? result.items : [];
    orders.push(...items);

    const maxPage = result.pagination?.max_page ?? 1;
    if (items.length === 0 || page >= maxPage) {
      break;
    }
  }

  return orders;
}

/** Orders that represent money collected (including ones later refunded). */
function isCollectedOrder(order: PolarOrder): boolean {
  return (
    Boolean(order.paid) &&
    (order.status === "paid" ||
      order.status === "refunded" ||
      order.status === "partially_refunded")
  );
}

function orderDescription(order: PolarOrder): string | null {
  const itemLabel = order.items?.find((item) => item?.label)?.label ?? null;
  return order.description || itemLabel || order.product?.name || null;
}

function primaryCurrency(orders: PolarOrder[]): string {
  const counts = new Map<string, number>();
  for (const order of orders) {
    const currency = (order.currency || "eur").toLowerCase();
    counts.set(currency, (counts.get(currency) ?? 0) + 1);
  }
  let best = "eur";
  let bestCount = 0;
  for (const [currency, count] of counts) {
    if (count > bestCount) {
      best = currency;
      bestCount = count;
    }
  }
  return best;
}

function buildDaily(orders: PolarOrder[], rangeDays: FinanceRange, now: number): FinancePoint[] {
  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;
  const firstDay = dayStart - (rangeDays - 1) * DAY_MS;
  const buckets = new Map<number, FinancePoint>();

  for (let day = firstDay; day <= dayStart; day += DAY_MS) {
    buckets.set(day, {
      day,
      label: new Date(day).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      gross: 0,
      count: 0,
    });
  }

  for (const order of orders) {
    if (!isCollectedOrder(order)) {
      continue;
    }
    const created = Date.parse(order.created_at);
    if (!Number.isFinite(created)) {
      continue;
    }
    const day = Math.floor(created / DAY_MS) * DAY_MS;
    const bucket = buckets.get(day);
    if (bucket) {
      bucket.gross += order.total_amount;
      bucket.count += 1;
    }
  }

  return Array.from(buckets.values());
}

async function premiumStats(now: number): Promise<FinanceOverview["premium"]> {
  const db = await getDb();
  const users = db.collection("users");
  const [active, trials, total] = await Promise.all([
    users.countDocuments({
      plan: "premium",
      $or: [{ premium_until: 0 }, { premium_until: { $gt: now } }],
    }),
    users.countDocuments({ plan: "premium", premium_until: { $gt: now } }),
    users.countDocuments({}),
  ]);
  return { active, trials, total };
}

export async function getFinanceOverview(rangeDays: FinanceRange): Promise<FinanceOverview> {
  const now = Date.now();
  const premium = await premiumStats(now);

  const base: FinanceOverview = {
    configured: polarConfigured(),
    generatedAt: now,
    rangeDays,
    currency: "eur",
    error: null,
    totals: {
      gross: 0,
      net: 0,
      fees: 0,
      tax: 0,
      refunds: 0,
      count: 0,
      customers: 0,
      pendingCount: 0,
      pendingAmount: 0,
    },
    daily: buildDaily([], rangeDays, now),
    recent: [],
    premium,
  };

  if (!base.configured) {
    return base;
  }

  const since = now - rangeDays * DAY_MS;

  try {
    const orders = await listOrders(since);
    const currency = primaryCurrency(orders);
    const collected = orders.filter(isCollectedOrder);
    const pending = orders.filter(
      (order) => order.status === "pending" || order.status === "draft",
    );

    let gross = 0;
    let tax = 0;
    let fees = 0;
    let refunds = 0;
    let refundedTax = 0;
    const customers = new Set<string>();

    for (const order of collected) {
      gross += order.total_amount;
      tax += order.tax_amount;
      fees += order.platform_fee_amount;
      refunds += order.refunded_amount;
      refundedTax += order.refunded_tax_amount;

      const key =
        order.customer?.id || order.customer?.external_id || order.customer?.email || null;
      if (key) {
        customers.add(key);
      }
    }

    // Gross includes tax (Polar remits it) and refunds include refunded tax.
    const net = gross - tax - fees - refunds + refundedTax;

    const recent = [...orders]
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 25)
      .map<FinancePayment>((order) => ({
        id: order.id,
        amount: order.total_amount,
        amountRefunded: order.refunded_amount,
        currency: order.currency || currency,
        status: order.status,
        paid: Boolean(order.paid),
        refunded: order.refunded_amount > 0,
        description: orderDescription(order),
        customerName: order.customer?.name ?? null,
        customerEmail: order.customer?.email ?? null,
        created: Date.parse(order.created_at) || 0,
      }));

    return {
      ...base,
      currency,
      totals: {
        gross,
        net,
        fees,
        tax,
        refunds,
        count: collected.length,
        customers: customers.size,
        pendingCount: pending.length,
        pendingAmount: pending.reduce((sum, order) => sum + (order.total_amount || 0), 0),
      },
      daily: buildDaily(orders, rangeDays, now),
      recent,
    };
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Could not reach Polar",
    };
  }
}

/** Currencies Polar reports without a decimal minor unit. */
const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif",
  "clp",
  "djf",
  "gnf",
  "jpy",
  "kmf",
  "krw",
  "mga",
  "pyg",
  "rwf",
  "ugx",
  "vnd",
  "vuv",
  "xaf",
  "xof",
  "xpf",
]);

export function formatMoney(amount: number, currency: string): string {
  const code = (currency || "eur").toLowerCase();
  const value = ZERO_DECIMAL_CURRENCIES.has(code) ? amount : amount / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code.toUpperCase(),
      maximumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${code.toUpperCase()}`;
  }
}
