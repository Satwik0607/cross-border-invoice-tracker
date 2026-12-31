"use client";

import { useState, useTransition } from "react";
import {
  deleteInvoiceAction,
  updateInvoiceStatusAction,
} from "@/app/dashboard/invoices/actions";
import { CopyLinkButton } from "@/components/copy-link-button";
import { formatMoney } from "@/lib/money";
import {
  INVOICE_STATUSES,
  type InvoiceStatus,
} from "@/lib/validations/invoice";

export interface InvoiceListItem {
  id: string;
  invoice_number: string;
  status: InvoiceStatus;
  due_date: string;
  invoice_currency: string;
  home_currency: string;
  total_minor: number;
  home_total_minor: number;
  public_token: string;
  clients:
    | { name: string; company: string | null }
    | { name: string; company: string | null }[]
    | null;
}

interface InvoicesTableProps {
  invoices: InvoiceListItem[];
  activeFilter: "all" | InvoiceStatus;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const STATUS_SELECT_STYLES: Record<InvoiceStatus, string> = {
  draft:
    "border-zinc-200 bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 focus:ring-zinc-900/5",
  sent:
    "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100/70 focus:ring-blue-600/10",
  paid:
    "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70 focus:ring-emerald-600/10",
  overdue:
    "border-red-200 bg-red-50 text-red-700 hover:bg-red-100/70 focus:ring-red-600/10",
};

function getClientInfo(clients: InvoiceListItem["clients"]) {
  if (!clients) {
    return null;
  }
  return Array.isArray(clients) ? (clients[0] ?? null) : clients;
}

function formatIsoDate(dateString: string): string {
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) {
    return dateString;
  }
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

export function InvoicesTable({ invoices, activeFilter }: InvoicesTableProps) {
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(invoiceId: string, nextStatus: InvoiceStatus) {
    setError(null);
    setBusyId(invoiceId);

    startTransition(async () => {
      const result = await updateInvoiceStatusAction(invoiceId, nextStatus);
      if (result.error) {
        setError(result.error);
      }
      setBusyId(null);
    });
  }

  function handleDelete(invoiceId: string) {
    setError(null);
    setBusyId(invoiceId);

    startTransition(async () => {
      const result = await deleteInvoiceAction(invoiceId);
      if (result.error) {
        setError(result.error);
      }
      setBusyId(null);
    });
  }

  return (
    <section
      aria-labelledby="invoices-list-heading"
      className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="flex items-center justify-between border-b border-neutral-200/80 px-6 py-5 sm:px-7">
        <h2
          id="invoices-list-heading"
          className="text-lg font-semibold tracking-[-0.02em] text-[#0A0A0A]"
        >
          {activeFilter === "all"
            ? "All invoices"
            : `${activeFilter.charAt(0).toUpperCase()}${activeFilter.slice(1)} invoices`}
        </h2>
        <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-neutral-600">
          {String(invoices.length).padStart(2, "0")}
        </span>
      </div>

      {error ? (
        <div
          role="alert"
          className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm text-red-700 sm:px-7"
        >
          {error}
        </div>
      ) : null}

      {invoices.length === 0 ? (
        <div className="px-6 py-16 text-center sm:px-7">
          <p className="text-sm font-medium text-[#0A0A0A]">
            {activeFilter === "all"
              ? "No invoices yet"
              : `No ${activeFilter} invoices`}
          </p>
          <p className="mt-1.5 text-sm text-neutral-500">
            {activeFilter === "all"
              ? "Create your first invoice to lock an FX rate and track totals."
              : "Try another status filter or create a new invoice."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200/80 bg-[#FAFAFA]">
                <th className="px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 sm:px-7">
                  Invoice #
                </th>
                <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Client
                </th>
                <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Due Date
                </th>
                <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Status
                </th>
                <th className="px-4 py-3 text-right font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Total
                </th>
                <th className="px-6 py-3 text-right font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 sm:px-7">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/80">
              {invoices.map((invoice) => {
                const client = getClientInfo(invoice.clients);
                const isRowBusy = isPending && busyId === invoice.id;
                const billedTotal = formatMoney(
                  Number(invoice.total_minor),
                  invoice.invoice_currency,
                );
                const showHomeEquivalent =
                  invoice.invoice_currency !== invoice.home_currency;
                const homeTotal = formatMoney(
                  Number(invoice.home_total_minor),
                  invoice.home_currency,
                );

                return (
                  <tr
                    key={invoice.id}
                    className="animate-fade-in align-middle transition-colors hover:bg-neutral-50/80"
                  >
                    <td className="whitespace-nowrap px-6 py-4 font-mono text-xs font-medium tabular-nums text-[#0A0A0A] sm:px-7">
                      {invoice.invoice_number}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-[#0A0A0A]">
                        {client?.name ?? "Unknown client"}
                      </div>
                      {client?.company ? (
                        <div className="mt-0.5 text-xs text-neutral-500">
                          {client.company}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-xs tabular-nums text-neutral-500">
                      {formatIsoDate(invoice.due_date)}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        aria-label={`Status for invoice ${invoice.invoice_number}`}
                        value={invoice.status}
                        disabled={isRowBusy}
                        onChange={(event) =>
                          handleStatusChange(
                            invoice.id,
                            event.target.value as InvoiceStatus,
                          )
                        }
                        className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] font-medium capitalize outline-none transition-all duration-150 focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${STATUS_SELECT_STYLES[invoice.status]}`}
                      >
                        {INVOICE_STATUSES.map((status) => (
                          <option
                            key={status}
                            value={status}
                            className="bg-white text-[#0A0A0A]"
                          >
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-mono tabular-nums">
                      <div className="text-sm font-medium text-[#0A0A0A]">
                        {billedTotal}
                      </div>
                      {showHomeEquivalent ? (
                        <div className="mt-0.5 text-xs text-neutral-500">
                          ≈ {homeTotal}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right sm:px-7">
                      <div className="inline-flex items-center justify-end gap-1">
                        <CopyLinkButton token={invoice.public_token} />
                        <a
                          href={`/i/${invoice.public_token}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition-all duration-150 hover:bg-neutral-100 hover:text-[#0A0A0A] active:scale-[0.98]"
                        >
                          View
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDelete(invoice.id)}
                          disabled={isPending}
                          className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-500 transition-all duration-150 hover:bg-red-50 hover:text-red-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isRowBusy ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
