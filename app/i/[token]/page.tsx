import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PrintButton } from "@/components/print-button";
import { formatMoney } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import type { InvoiceStatus } from "@/lib/validations/invoice";

export const metadata: Metadata = {
  title: "Invoice — Invoice Tracker",
};

interface PublicInvoicePayload {
  invoice: {
    id: string;
    invoice_number: string;
    status: InvoiceStatus;
    issue_date: string;
    due_date: string;
    invoice_currency: string;
    home_currency: string;
    fx_rate: number | string;
    fx_date: string;
    subtotal_minor: number | string;
    tax_bps: number;
    tax_minor: number | string;
    total_minor: number | string;
    home_total_minor: number | string;
    notes: string | null;
    public_token: string;
  };
  client: {
    name: string;
    email: string;
    company: string | null;
  };
  items: {
    id: string;
    description: string;
    quantity: number | string;
    unit_price_minor: number | string;
    line_total_minor: number | string;
    sort_order: number;
  }[];
}

const STATUS_BADGE_STYLES: Record<InvoiceStatus, string> = {
  draft: "border-zinc-200 bg-zinc-100 text-zinc-700",
  sent: "border-blue-200 bg-blue-50 text-blue-700",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  overdue: "border-red-200 bg-red-50 text-red-700",
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatIsoDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) {
    return dateString;
  }
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

function formatTaxPercent(taxBps: number): string {
  const pct = taxBps / 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}%`;
}

function formatQuantity(qty: number | string): string {
  const num = Number(qty);
  if (!Number.isFinite(num)) {
    return String(qty);
  }
  return Number.isInteger(num)
    ? String(num)
    : num.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

interface PublicInvoicePageProps {
  params: Promise<{ token: string }>;
}

async function PublicInvoiceContent({ params }: PublicInvoicePageProps) {
  await connection();

  const { token } = await params;
  if (!token || token.trim().length === 0) {
    notFound();
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_invoice", {
    p_token: token,
  });

  if (error || !data) {
    notFound();
  }

  const payload = data as PublicInvoicePayload;
  const { invoice, client, items } = payload;

  if (!invoice || !client) {
    notFound();
  }

  const statusStyle =
    STATUS_BADGE_STYLES[invoice.status] ?? STATUS_BADGE_STYLES.draft;
  const showFxSnapshot = invoice.invoice_currency !== invoice.home_currency;
  const fxRateValue = Number(invoice.fx_rate);
  const formattedFxRate = Number.isFinite(fxRateValue)
    ? fxRateValue.toFixed(4)
    : String(invoice.fx_rate);

  return (
    <main className="min-h-screen bg-[#FAFAFA] px-4 py-10 text-[#0A0A0A] sm:px-6 sm:py-14 print:min-h-0 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-4 print:hidden">
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-medium capitalize ${statusStyle}`}
        >
          {invoice.status}
        </span>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-3xl rounded-2xl border border-neutral-200 bg-white p-8 sm:p-12 print:max-w-none print:rounded-none print:border-0 print:p-0">
        <header className="flex flex-col gap-8 border-b border-neutral-200 pb-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-neutral-500">
              INVOICE
            </p>
            <h1 className="font-mono text-3xl font-semibold tracking-[-0.03em] text-[#0A0A0A] sm:text-4xl">
              {invoice.invoice_number}
            </h1>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-medium capitalize ${statusStyle}`}
            >
              {invoice.status}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:text-right">
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500">
                Issue date
              </dt>
              <dd className="mt-1 font-mono tabular-nums text-[#0A0A0A]">
                {formatIsoDate(invoice.issue_date)}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-neutral-500">
                Due date
              </dt>
              <dd className="mt-1 font-mono tabular-nums text-[#0A0A0A]">
                {formatIsoDate(invoice.due_date)}
              </dd>
            </div>
          </dl>
        </header>

        <section className="border-b border-neutral-200 py-8">
          <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
            Bill To
          </h2>
          <div className="mt-3 space-y-1">
            <p className="text-base font-semibold tracking-[-0.01em] text-[#0A0A0A]">
              {client.name}
            </p>
            {client.company ? (
              <p className="text-sm text-neutral-600">{client.company}</p>
            ) : null}
            <p className="font-mono text-xs text-neutral-500">{client.email}</p>
          </div>
        </section>

        <section className="py-8">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200">
                  <th className="pb-3 pr-4 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                    Description
                  </th>
                  <th className="px-4 pb-3 text-right font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                    Qty
                  </th>
                  <th className="px-4 pb-3 text-right font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                    Unit Price
                  </th>
                  <th className="pb-3 pl-4 text-right font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                    Line Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200/80">
                {(items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="py-4 pr-4 text-[#0A0A0A]">
                      {item.description}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-mono tabular-nums text-neutral-600">
                      {formatQuantity(item.quantity)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-mono tabular-nums text-neutral-600">
                      {formatMoney(
                        Number(item.unit_price_minor),
                        invoice.invoice_currency,
                      )}
                    </td>
                    <td className="whitespace-nowrap py-4 pl-4 text-right font-mono font-medium tabular-nums text-[#0A0A0A]">
                      {formatMoney(
                        Number(item.line_total_minor),
                        invoice.invoice_currency,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col items-end border-t border-neutral-200 pt-8">
          <dl className="w-full max-w-xs space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd className="font-mono tabular-nums text-[#0A0A0A]">
                {formatMoney(
                  Number(invoice.subtotal_minor),
                  invoice.invoice_currency,
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-neutral-500">
                Tax ({formatTaxPercent(Number(invoice.tax_bps))})
              </dt>
              <dd className="font-mono tabular-nums text-[#0A0A0A]">
                {formatMoney(
                  Number(invoice.tax_minor),
                  invoice.invoice_currency,
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-neutral-200 pt-3.5">
              <dt className="font-semibold text-[#0A0A0A]">
                Total ({invoice.invoice_currency})
              </dt>
              <dd className="font-mono text-xl font-semibold tabular-nums tracking-[-0.02em] text-[#0A0A0A]">
                {formatMoney(
                  Number(invoice.total_minor),
                  invoice.invoice_currency,
                )}
              </dd>
            </div>
          </dl>

          {showFxSnapshot ? (
            <p className="mt-6 w-full rounded-xl border border-neutral-200 bg-[#FAFAFA] px-4 py-3 font-mono text-xs leading-relaxed tabular-nums text-neutral-600 print:border-neutral-300">
              Locked FX rate: 1 {invoice.invoice_currency} = {formattedFxRate}{" "}
              {invoice.home_currency} (as of {invoice.fx_date}) · Home
              equivalent:{" "}
              <span className="font-medium text-[#0A0A0A]">
                {formatMoney(
                  Number(invoice.home_total_minor),
                  invoice.home_currency,
                )}
              </span>
            </p>
          ) : null}
        </section>

        {invoice.notes ? (
          <section className="mt-8 border-t border-neutral-200 pt-8">
            <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
              Notes
            </h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-neutral-600">
              {invoice.notes}
            </p>
          </section>
        ) : null}
      </article>
    </main>
  );
}

function PublicInvoiceSkeleton() {
  return (
    <main className="min-h-screen bg-[#FAFAFA] px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between">
        <div className="h-6 w-16 rounded-full bg-neutral-200/70" />
        <div className="h-8 w-28 rounded-full bg-neutral-200/70" />
      </div>
      <div className="mx-auto h-[640px] max-w-3xl rounded-2xl border border-neutral-200 bg-white" />
    </main>
  );
}

export default function PublicInvoicePage({ params }: PublicInvoicePageProps) {
  return (
    <Suspense fallback={<PublicInvoiceSkeleton />}>
      <PublicInvoiceContent params={params} />
    </Suspense>
  );
}
