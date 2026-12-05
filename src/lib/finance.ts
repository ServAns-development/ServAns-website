import { getDb } from "./db";

/**
 * Server-side finance helpers.
 *
 * Everything here runs on the server only. The Stripe secret key is never sent
 * to the browser: the owner-only finance page calls these helpers, renders the
 * numbers, and the client only sees the result.
 */

const STRIPE_API = "https://api.stripe.com/v1";
const DAY_MS = 24 * 60 * 60 * 1000;

export const FINANCE_RANGES = [7, 30, 90] as const;
export type FinanceRange = (typeof FINANCE_RANGES)[number];

export function normalizeFinanceRange(value: unknown): FinanceRange {
  const parsed = Number(value);
  return FINANCE_RANGES.includes(parsed as FinanceRange) ? (parsed as FinanceRange) : 30;
}

export function stripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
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

export type FinancePayout = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
  description: string | null;
  arrivalDate: number;
  created: number;
};

export type FinanceOverview = {
  configured: boolean;
  generatedAt: number;
  rangeDays: FinanceRange;
  currency: string;
  error: string | null;
  balance: {
    available: number;
    pending: number;
  };
  totals: {
    gross: number;
    net: number;
    fees: number;
    refunds: number;
    count: number;
    customers: number;
    failedCount: number;
    failedAmount: number;
  };
  daily: FinancePoint[];
  recent: FinancePayment[];
  payouts: FinancePayout[];
  premium: {
    active: number;
    trials: number;
    total: number;
  };
};

type StripeList<T> = {
  data: T[];
  has_more: boolean;
};

type StripeBalanceTransaction = {
  amount: number;
  fee: number;
  net: number;
  currency: string;
};

type StripeCharge = {
  id: string;
  amount: number;
  amount_refunded: number;
  currency: string;
  status: string;
  paid: boolean;
  captured: boolean;
  refunded: boolean;
  description: string | null;
  receipt_email: string | null;
  created: number;
  customer: string | { id: string; name?: string | null; email?: string | null } | null;
  billing_details?: {
    name?: string | null;
    email?: string | null;
  } | null;
  balance_transaction: string | StripeBalanceTransaction | null;
};

type StripeBalance = {
  available: Array<{ amount: number; currency: string }>;
  pending: Array<{ amount: number; currency: string }>;
};

type StripePayout = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
  description: string | null;
  arrival_date: number;
  created: number;
};

async function stripeGet<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T> {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error("Stripe is not configured");
  }

  const url = new URL(`${STRIPE_API}${path}`);
  for (const [name, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(name, String(value));
    }
  }

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | { error?: { message?: string } }
    | null;

  if (!response.ok) {
    throw new Error(body?.error?.message || `Stripe request failed (${response.status})`);
  }
  return body as T;
}

/** Read up to 1,000 charges in the window. Keeps serverless requests bounded. */
async function listCharges(since: number): Promise<StripeCharge[]> {
  const charges: StripeCharge[] = [];
  let startingAfter: string | undefined;

  for (let page = 0; page < 10; page += 1) {
    const result = await stripeGet<StripeList<StripeCharge>>("/charges", {
      limit: 100,
      "created[gte]": Math.floor(since / 1000),
      "expand[]": "data.balance_transaction",
      starting_after: startingAfter,
    });

    charges.push(...result.data);
    if (!result.has_more || result.data.length === 0) {
      break;
    }
    startingAfter = result.data[result.data.length - 1]?.id;
  }

  return charges;
}

function chargeCustomer(charge: StripeCharge): { name: string | null; email: string | null } {
  const customer = typeof charge.customer === "object" && charge.customer ? charge.customer : null;
  return {
    name: customer?.name ?? charge.billing_details?.name ?? null,
    email: customer?.email ?? charge.billing_details?.email ?? charge.receipt_email ?? null,
  };
}

function primaryCurrency(charges: StripeCharge[]): string {
  const counts = new Map<string, number>();
  for (const charge of charges) {
    const currency = (charge.currency || "usd").toLowerCase();
    counts.set(currency, (counts.get(currency) ?? 0) + 1);
  }
  let best = "usd";
  let bestCount = 0;
  for (const [currency, count] of counts) {
    if (count > bestCount) {
      best = currency;
      bestCount = count;
    }
  }
  return best;
}

function balanceFor(balance: StripeBalance, currency: string): { available: number; pending: number } {
  const available = balance.available.find((entry) => entry.currency === currency);
  const pending = balance.pending.find((entry) => entry.currency === currency);
  return {
    available: available?.amount ?? 0,
    pending: pending?.amount ?? 0,
  };
}

function buildDaily(charges: StripeCharge[], rangeDays: FinanceRange, now: number): FinancePoint[] {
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

  for (const charge of charges) {
    if (charge.status !== "succeeded" || !charge.paid) {
      continue;
    }
    const day = Math.floor((charge.created * 1000) / DAY_MS) * DAY_MS;
    const bucket = buckets.get(day);
    if (bucket) {
      bucket.gross += charge.amount;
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
    configured: stripeConfigured(),
    generatedAt: now,
    rangeDays,
    currency: "usd",
    error: null,
    balance: { available: 0, pending: 0 },
    totals: {
      gross: 0,
      net: 0,
      fees: 0,
      refunds: 0,
      count: 0,
      customers: 0,
      failedCount: 0,
      failedAmount: 0,
    },
    daily: buildDaily([], rangeDays, now),
    recent: [],
    payouts: [],
    premium,
  };

  if (!base.configured) {
    return base;
  }

  const since = now - rangeDays * DAY_MS;

  try {
    const [charges, balance, payouts] = await Promise.all([
      listCharges(since),
      stripeGet<StripeBalance>("/balance"),
      stripeGet<StripeList<StripePayout>>("/payouts", { limit: 5 }),
    ]);

    const currency = primaryCurrency(charges);
    const successful = charges.filter((charge) => charge.status === "succeeded" && charge.paid);
    const failed = charges.filter((charge) => charge.status === "failed");

    let gross = 0;
    let fees = 0;
    let refunds = 0;
    let net = 0;
    const customers = new Set<string>();

    for (const charge of successful) {
      gross += charge.amount;
      refunds += charge.amount_refunded;
      const transaction =
        typeof charge.balance_transaction === "object" && charge.balance_transaction
          ? charge.balance_transaction
          : null;
      fees += transaction?.fee ?? 0;
      net += transaction?.net ?? charge.amount - charge.amount_refunded;

      const { email } = chargeCustomer(charge);
      const customerId = typeof charge.customer === "string" ? charge.customer : charge.customer?.id;
      const key = customerId || email;
      if (key) {
        customers.add(key);
      }
    }

    // Balance transactions exclude refunds, so subtract them from net.
    net -= refunds;

    const recent = [...charges]
      .sort((a, b) => b.created - a.created)
      .slice(0, 25)
      .map<FinancePayment>((charge) => {
        const { name, email } = chargeCustomer(charge);
        return {
          id: charge.id,
          amount: charge.amount,
          amountRefunded: charge.amount_refunded,
          currency: charge.currency,
          status: charge.status,
          paid: Boolean(charge.paid),
          refunded: Boolean(charge.refunded),
          description: charge.description ?? null,
          customerName: name,
          customerEmail: email,
          created: charge.created * 1000,
        };
      });

    return {
      ...base,
      currency,
      balance: balanceFor(balance, currency),
      totals: {
        gross,
        net,
        fees,
        refunds,
        count: successful.length,
        customers: customers.size,
        failedCount: failed.length,
        failedAmount: failed.reduce((sum, charge) => sum + charge.amount, 0),
      },
      daily: buildDaily(charges, rangeDays, now),
      recent,
      payouts: payouts.data.map<FinancePayout>((payout) => ({
        id: payout.id,
        amount: payout.amount,
        currency: payout.currency,
        status: payout.status,
        method: payout.method,
        description: payout.description ?? null,
        arrivalDate: payout.arrival_date * 1000,
        created: payout.created * 1000,
      })),
    };
  } catch (error) {
    return {
      ...base,
      error: error instanceof Error ? error.message : "Could not reach Stripe",
    };
  }
}

/** Currencies Stripe reports without a decimal minor unit. */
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
  const code = (currency || "usd").toLowerCase();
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
