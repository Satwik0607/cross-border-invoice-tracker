"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { createInvoiceAction } from "@/app/dashboard/invoices/actions";
import {
  calculateInvoiceTotals,
  formatMoney,
  toMinorUnits,
} from "@/lib/money";
import {
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from "@/lib/validations/client";

export interface InvoiceClientOption {
  id: string;
  name: string;
  company: string | null;
  default_currency: SupportedCurrency;
}

interface InvoiceFormProps {
  clients: InvoiceClientOption[];
  defaultIssueDate: string;
  defaultDueDate: string;
  defaultInvoiceNumber: string;
}

interface LineItemDraft {
  key: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

function parsePreviewNumber(value: string): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function InvoiceForm({
  clients,
  defaultIssueDate,
  defaultDueDate,
  defaultInvoiceNumber,
}: InvoiceFormProps) {
  const router = useRouter();
  const rowCounter = useRef(1);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const initialClient = clients[0];
  const [clientId, setClientId] = useState(initialClient?.id ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState(defaultInvoiceNumber);
  const [issueDate, setIssueDate] = useState(defaultIssueDate);
  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [invoiceCurrency, setInvoiceCurrency] = useState<SupportedCurrency>(
    initialClient?.default_currency ?? "USD",
  );
  const [homeCurrency, setHomeCurrency] = useState<SupportedCurrency>("INR");
  const [taxPercent, setTaxPercent] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItemDraft[]>([
    { key: "row-1", description: "", quantity: "1", unitPrice: "" },
  ]);

  const inputClassName =
    "w-full rounded-xl border border-neutral-200/80 bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:bg-white focus:ring-4 focus:ring-neutral-900/5";

  function handleClientChange(nextClientId: string) {
    setClientId(nextClientId);
    const selected = clients.find((c) => c.id === nextClientId);
    if (selected) {
      setInvoiceCurrency(selected.default_currency);
    }
  }

  function addItemRow() {
    rowCounter.current += 1;
    setItems((prev) => [
      ...prev,
      {
        key: `row-${rowCounter.current}`,
        description: "",
        quantity: "1",
        unitPrice: "",
      },
    ]);
  }

  function removeItemRow(key: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((i) => i.key !== key) : prev));
  }

  function updateItem(
    key: string,
    field: "description" | "quantity" | "unitPrice",
    value: string,
  ) {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [field]: value } : item)),
    );
  }

  const previewTotals = useMemo(() => {
    try {
      const normalizedTaxPercent = Math.min(
        100,
        Math.max(0, parsePreviewNumber(taxPercent)),
      );
      const taxBps = Math.round(normalizedTaxPercent * 100);

      const lineItems = items.map((item) => ({
        quantity: parsePreviewNumber(item.quantity),
        unitPriceMinor: toMinorUnits(
          parsePreviewNumber(item.unitPrice),
          invoiceCurrency,
        ),
      }));

      return calculateInvoiceTotals(
        lineItems,
        taxBps,
        1,
        invoiceCurrency,
        invoiceCurrency,
      );
    } catch {
      return {
        subtotalMinor: 0,
        taxMinor: 0,
        totalMinor: 0,
        homeTotalMinor: 0,
      };
    }
  }, [items, taxPercent, invoiceCurrency]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload = {
      client_id: clientId,
      invoice_number: invoiceNumber,
      issue_date: issueDate,
      due_date: dueDate,
      invoice_currency: invoiceCurrency,
      home_currency: homeCurrency,
      tax_percent: taxPercent.trim() === "" ? 0 : Number(taxPercent),
      notes,
      items: items.map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        unit_price: Number(item.unitPrice),
      })),
    };

    startTransition(async () => {
      const result = await createInvoiceAction(payload);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
      router.push("/dashboard/invoices");
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid items-start gap-8 lg:grid-cols-[1fr_340px]"
    >
      <div className="space-y-6">
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7">
          <div className="mb-6 border-b border-neutral-200/80 pb-4">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#0A0A0A]">
              Invoice details
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="invoice-client"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Client
              </label>
              <select
                id="invoice-client"
                value={clientId}
                onChange={(event) => handleClientChange(event.target.value)}
                required
                className={inputClassName}
              >
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.company
                      ? `${client.name} — ${client.company} (${client.default_currency})`
                      : `${client.name} (${client.default_currency})`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="invoice-number"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Invoice number
              </label>
              <input
                id="invoice-number"
                type="text"
                value={invoiceNumber}
                onChange={(event) => setInvoiceNumber(event.target.value)}
                placeholder="INV-001"
                required
                className={`${inputClassName} font-mono`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tax-percent"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Tax %
              </label>
              <input
                id="tax-percent"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={taxPercent}
                onChange={(event) => setTaxPercent(event.target.value)}
                placeholder="0"
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="issue-date"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Issue date
              </label>
              <input
                id="issue-date"
                type="date"
                value={issueDate}
                onChange={(event) => setIssueDate(event.target.value)}
                required
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="due-date"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Due date
              </label>
              <input
                id="due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                required
                className={`${inputClassName} font-mono tabular-nums`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="invoice-currency"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Invoice currency
              </label>
              <select
                id="invoice-currency"
                value={invoiceCurrency}
                onChange={(event) =>
                  setInvoiceCurrency(event.target.value as SupportedCurrency)
                }
                className={`${inputClassName} font-mono`}
              >
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="home-currency"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Home currency
              </label>
              <select
                id="home-currency"
                value={homeCurrency}
                onChange={(event) =>
                  setHomeCurrency(event.target.value as SupportedCurrency)
                }
                className={`${inputClassName} font-mono`}
              >
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>
                    {currency}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="invoice-notes"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
              >
                Notes <span className="normal-case text-neutral-400">(optional)</span>
              </label>
              <textarea
                id="invoice-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Payment instructions, bank details, or terms…"
                className={`${inputClassName} resize-none`}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7">
          <div className="mb-6 flex items-center justify-between border-b border-neutral-200/80 pb-4">
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#0A0A0A]">
              Line items
            </h2>
            <button
              type="button"
              onClick={addItemRow}
              className="cursor-pointer rounded-full border border-neutral-200/80 bg-[#FAFAFA] px-3.5 py-1.5 text-xs font-medium text-[#0A0A0A] transition-all duration-150 hover:border-neutral-300 hover:bg-neutral-100 active:scale-[0.98]"
            >
              + Add item
            </button>
          </div>

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {items.map((item, index) => (
                <motion.div
                  key={item.key}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="grid gap-3 rounded-xl border border-neutral-200/80 bg-[#FAFAFA] p-4 sm:grid-cols-[1fr_100px_130px_auto] sm:items-end"
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`desc-${item.key}`}
                      className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
                    >
                      Description {items.length > 1 ? `#${index + 1}` : ""}
                    </label>
                    <input
                      id={`desc-${item.key}`}
                      type="text"
                      value={item.description}
                      onChange={(event) =>
                        updateItem(item.key, "description", event.target.value)
                      }
                      placeholder="Product design sprint"
                      required
                      className="w-full rounded-xl border border-neutral-200/80 bg-white px-3.5 py-2.5 text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`qty-${item.key}`}
                      className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
                    >
                      Qty
                    </label>
                    <input
                      id={`qty-${item.key}`}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={item.quantity}
                      onChange={(event) =>
                        updateItem(item.key, "quantity", event.target.value)
                      }
                      required
                      className="w-full rounded-xl border border-neutral-200/80 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor={`price-${item.key}`}
                      className="block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500"
                    >
                      Unit ({invoiceCurrency})
                    </label>
                    <input
                      id={`price-${item.key}`}
                      type="number"
                      min="0"
                      step={invoiceCurrency === "JPY" ? "1" : "0.01"}
                      value={item.unitPrice}
                      onChange={(event) =>
                        updateItem(item.key, "unitPrice", event.target.value)
                      }
                      placeholder={invoiceCurrency === "JPY" ? "50000" : "1200.00"}
                      required
                      className="w-full rounded-xl border border-neutral-200/80 bg-white px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItemRow(item.key)}
                    disabled={items.length === 1}
                    aria-label="Remove line item"
                    className="cursor-pointer rounded-lg px-3 py-2.5 text-xs font-medium text-neutral-500 transition-all duration-150 hover:bg-red-50 hover:text-red-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-neutral-500"
                  >
                    Remove
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </div>

      <aside className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-7 lg:sticky lg:top-8">
        <div className="mb-6 border-b border-neutral-200/80 pb-4">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-[#0A0A0A]">
            Summary
          </h2>
          <p className="mt-1 font-mono text-xs text-neutral-500">
            Preview in {invoiceCurrency}
          </p>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-neutral-500">Subtotal</dt>
            <dd className="font-mono tabular-nums text-[#0A0A0A]">
              {formatMoney(previewTotals.subtotalMinor, invoiceCurrency)}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-neutral-500">
              Tax ({parsePreviewNumber(taxPercent)}%)
            </dt>
            <dd className="font-mono tabular-nums text-[#0A0A0A]">
              {formatMoney(previewTotals.taxMinor, invoiceCurrency)}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-neutral-200/80 pt-3.5">
            <dt className="font-medium text-[#0A0A0A]">Total</dt>
            <dd className="font-mono text-lg font-semibold tabular-nums tracking-[-0.02em] text-[#0A0A0A]">
              {formatMoney(previewTotals.totalMinor, invoiceCurrency)}
            </dd>
          </div>
        </dl>

        {invoiceCurrency !== homeCurrency ? (
          <p className="mt-5 rounded-xl border border-neutral-200/80 bg-[#FAFAFA] px-3.5 py-2.5 text-xs leading-relaxed text-neutral-500">
            Live{" "}
            <span className="font-mono text-[#0A0A0A]">
              {invoiceCurrency} → {homeCurrency}
            </span>{" "}
            FX rate will be fetched and locked on the server when created.
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isPending}
          className="mt-6 w-full cursor-pointer rounded-full bg-[#0A0A0A] px-6 py-3 text-sm font-medium text-white transition-all duration-150 hover:bg-neutral-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? "Creating invoice…" : "Create invoice"}
        </button>
      </aside>
    </form>
  );
}
