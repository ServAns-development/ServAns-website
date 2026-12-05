import Link from "next/link";
import {
  Banknote,
  CircleDollarSign,
  Crown,
  ReceiptText,
  RotateCcw,
  Users,
  Wallet,
} from "lucide-react";
import { requireOwner } from "@/lib/session";
import {
  FINANCE_RANGES,
  formatMoney,
  getFinanceOverview,
  normalizeFinanceRange,
} from "@/lib/finance";
import { formatDateTime, formatInt, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Finance" };

export default async function AdminFinancePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireOwner();
  const query = await searchParams;
  const rangeDays = normalizeFinanceRange(Array.isArray(query.range) ? query.range[0] : query.range);
  const finance = await getFinanceOverview(rangeDays);
  const { totals, balance, premium } = finance;
  const maxDaily = Math.max(1, ...finance.daily.map((day) => day.gross));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-ink-500">
            <Crown className="h-3.5 w-3.5 text-amber-400/90" /> Owner only
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg">Finance</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-400">
            Revenue, refunds, payouts and Premium conversions. This section is limited to the instance
            owner and is never shown to staff accounts.
          </p>
        </div>
        <RangePicker rangeDays={rangeDays} />
      </div>

      {!finance.configured ? (
        <section className="card border-amber-500/20 bg-amber-500/[0.06] p-5">
          <h2 className="flex items-center gap-2 text-sm font-medium text-amber-200">
            <Banknote className="h-4 w-4" /> Stripe is not connected
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-5 text-amber-200/70">
            Add <code className="kbd mx-1">STRIPE_SECRET_KEY</code> to the environment to load live
            charges, balances and payouts here. Use a restricted read-only key if possible. Premium
            counts below still come from this instance&apos;s database.
          </p>
        </section>
      ) : finance.error ? (
        <section className="card border-red-500/20 bg-red-500/[0.06] p-5">
          <h2 className="flex items-center gap-2 text-sm font-medium text-red-200">
            <CircleDollarSign className="h-4 w-4" /> Stripe could not be reached
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-red-200/70">{finance.error}</p>
          <p className="mt-2 text-[11px] leading-5 text-red-200/50">
            Check that <code className="kbd mx-1">STRIPE_SECRET_KEY</code> is a valid secret key with
            read access to charges, balance and payouts.
          </p>
        </section>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Summary
          icon={CircleDollarSign}
          label="Gross revenue"
          value={formatMoney(totals.gross, finance.currency)}
          hint={`${formatInt(totals.count)} payments · last ${rangeDays} days`}
        />
        <Summary
          icon={Wallet}
          label="Net revenue"
          value={formatMoney(totals.net, finance.currency)}
          hint={`${formatMoney(totals.fees, finance.currency)} fees · ${formatMoney(totals.refunds, finance.currency)} refunds`}
        />
        <Summary
          icon={RotateCcw}
          label="Refunds"
          value={formatMoney(totals.refunds, finance.currency)}
          hint={totals.refunds > 0 ? "Included in the selected range" : "No refunds in range"}
        />
        <Summary
          icon={Users}
          label="Customers"
          value={formatInt(totals.customers)}
          hint={`${formatInt(totals.failedCount)} failed · ${formatMoney(totals.failedAmount, finance.currency)}`}
        />
        <Summary
          icon={Banknote}
          label="Stripe balance"
          value={formatMoney(balance.available, finance.currency)}
          hint={`${formatMoney(balance.pending, finance.currency)} pending`}
        />
        <Summary
          icon={Crown}
          label="Premium"
          value={formatInt(premium.active)}
          hint={`${formatInt(premium.trials)} trials · ${formatInt(premium.total)} accounts`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-medium text-fg">Revenue</h2>
            <p className="text-[11px] text-ink-500">Gross charges · last {rangeDays} days</p>
          </div>

          <div className="mt-6 flex h-40 items-end gap-1.5">
            {finance.daily.map((day) => {
              const height = day.gross === 0 ? 3 : Math.max(6, (day.gross / maxDaily) * 100);
              return (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="flex h-32 w-full items-end">
                    <div
                      className="w-full rounded-t bg-accent/70 transition-colors hover:bg-accent"
                      style={{ height: `${height}%` }}
                      title={`${formatMoney(day.gross, finance.currency)} from ${formatInt(day.count)} payments on ${day.label}`}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10px] text-ink-500">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-5 grid gap-3 border-t border-line/[0.06] pt-4 sm:grid-cols-3">
            <Metric label="Gross" value={formatMoney(totals.gross, finance.currency)} />
            <Metric label="Fees" value={formatMoney(totals.fees, finance.currency)} />
            <Metric label="Net" value={formatMoney(totals.net, finance.currency)} />
          </div>
        </section>

        <section className="card flex flex-col">
          <div className="border-b border-line/[0.06] px-5 py-4">
            <h2 className="text-sm font-medium text-fg">Payouts</h2>
            <p className="mt-1 text-[11px] text-ink-500">Most recent Stripe payouts.</p>
          </div>

          {finance.payouts.length === 0 ? (
            <div className="grid flex-1 place-items-center p-6 text-center text-xs text-ink-500">
              {finance.configured && !finance.error
                ? "No payouts yet. Stripe creates them automatically on your payout schedule."
                : "Connect Stripe to see payouts."}
            </div>
          ) : (
            <div>
              {finance.payouts.map((payout, index) => (
                <div
                  key={payout.id}
                  className={`flex items-center gap-3 px-5 py-3 ${index > 0 ? "border-t border-line/[0.05]" : ""}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink-100">
                      {payout.description ?? payout.method ?? "Payout"}
                    </p>
                    <p className="text-[11px] text-ink-500">
                      Arrives {formatDateTime(payout.arrivalDate)} · {payout.status}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-ink-200">
                    {formatMoney(payout.amount, payout.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line/[0.06] px-5 py-4">
          <div>
            <h2 className="text-sm font-medium text-fg">Recent payments</h2>
            <p className="mt-1 text-[11px] text-ink-500">
              Latest charges in the selected range, refreshed on every page load.
            </p>
          </div>
          <p className="flex items-center gap-1 text-[11px] text-ink-500">
            <ReceiptText className="h-3.5 w-3.5" /> {formatInt(finance.recent.length)} shown
          </p>
        </div>

        {finance.recent.length === 0 ? (
          <div className="grid min-h-[140px] place-items-center p-6 text-center text-xs text-ink-500">
            {finance.configured && !finance.error
              ? "No payments in this range."
              : "Connect Stripe to see payments."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wider text-ink-500">
                <tr className="border-b border-line/[0.06]">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Description</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {finance.recent.map((payment) => (
                  <tr key={payment.id} className="border-b border-line/[0.04] last:border-0">
                    <td className="px-5 py-3">
                      <p className="text-ink-100">{payment.customerName || "Unknown"}</p>
                      <p className="text-[11px] text-ink-500">
                        {payment.customerEmail || payment.id}
                      </p>
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-3 text-ink-400">
                      {payment.description || "—"}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge payment={payment} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-400" title={formatDateTime(payment.created)}>
                      {timeAgo(payment.created)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-ink-200">
                      {formatMoney(payment.amount, payment.currency)}
                      {payment.amountRefunded > 0 && (
                        <span className="block text-[10px] text-amber-300/80">
                          −{formatMoney(payment.amountRefunded, payment.currency)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-[11px] leading-5 text-ink-500">
        Stripe figures cover the selected range and read up to 1,000 charges per request batch. Balance
        and payouts come live from Stripe. Premium counts are read from this instance&apos;s accounts and
        include the owner and staff. Net revenue is gross minus Stripe fees and refunds.
      </p>
    </div>
  );
}

function RangePicker({ rangeDays }: { rangeDays: number }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-line/[0.07] bg-overlay/[0.025] p-1">
      {FINANCE_RANGES.map((days) => (
        <Link
          key={days}
          href={`/admin/finance?range=${days}`}
          className={`rounded-md px-2.5 py-1 text-[11px] transition-colors ${
            rangeDays === days
              ? "bg-overlay/[0.1] text-fg"
              : "text-ink-400 hover:bg-overlay/[0.05] hover:text-fg"
          }`}
        >
          {days}d
        </Link>
      ))}
    </div>
  );
}

function StatusBadge({ payment }: { payment: { status: string; refunded: boolean; paid: boolean } }) {
  const tone = payment.refunded
    ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
    : payment.status === "succeeded" && payment.paid
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
      : payment.status === "failed"
        ? "border-red-500/20 bg-red-500/10 text-red-300"
        : "border-line/10 bg-overlay/[0.04] text-ink-300";
  const label = payment.refunded
    ? "refunded"
    : payment.status === "succeeded" && payment.paid
      ? "paid"
      : payment.status;
  return <span className={`badge ${tone}`}>{label}</span>;
}

function Summary({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Wallet;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-xs text-ink-400">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="metric-value mt-3 text-xl">{value}</p>
      <p className="mt-0.5 text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-ink-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink-200">{value}</dd>
    </div>
  );
}
