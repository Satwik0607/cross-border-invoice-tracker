import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardNav } from "@/components/dashboard-nav";
import {
  InvoiceForm,
  type InvoiceClientOption,
} from "@/components/invoice-form";
import { FadeIn } from "@/components/motion-section";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "New Invoice — Invoice Tracker",
};

function addDaysIso(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function computeNextInvoiceNumber(
  existingNumbers: { invoice_number: string }[],
): string {
  let maxNumber = existingNumbers.length;

  for (const row of existingNumbers) {
    const match = /^INV-(\d+)$/i.exec(row.invoice_number.trim());
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed) && parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }

  return `INV-${String(maxNumber + 1).padStart(3, "0")}`;
}

async function NewInvoiceContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: clientsData, error: clientsError }, { data: invoicesData }] =
    await Promise.all([
      supabase
        .from("clients")
        .select("id, name, company, default_currency")
        .order("created_at", { ascending: false }),
      supabase.from("invoices").select("invoice_number"),
    ]);

  const clients = (clientsData ?? []) as InvoiceClientOption[];
  const defaultIssueDate = new Date().toISOString().slice(0, 10);
  const defaultDueDate = addDaysIso(defaultIssueDate, 14);
  const nextInvoiceNumber = computeNextInvoiceNumber(invoicesData ?? []);
  const formKey = crypto.randomUUID();

  return (
    <div className="flex flex-1 flex-col bg-[#FAFAFA] text-[#0A0A0A]">
      <DashboardNav email={user.email ?? ""} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-14 sm:px-10 sm:py-18">
        <FadeIn className="flex flex-wrap items-end justify-between gap-6 border-b border-neutral-200/80 pb-8">
          <div className="space-y-2.5">
            <Link
              href="/dashboard/invoices"
              className="inline-block font-mono text-xs uppercase tracking-[0.12em] text-neutral-500 transition-colors hover:text-[#0A0A0A]"
            >
              ← Invoices
            </Link>
            <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#0A0A0A] sm:text-5xl">
              New invoice
            </h1>
          </div>
        </FadeIn>

        {clientsError ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
          >
            Failed to load clients: {clientsError.message}
          </p>
        ) : clients.length === 0 ? (
          <FadeIn delay={0.04}>
            <section className="rounded-2xl border border-neutral-200/80 bg-white px-8 py-16 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#0A0A0A]">
                Add a client first
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-neutral-500">
                Invoices must be billed to a saved client. Create your first client
                record, then return here to generate an invoice.
              </p>
              <Link
                href="/dashboard/clients"
                className="mt-6 inline-flex items-center justify-center rounded-full bg-[#0A0A0A] px-6 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:bg-neutral-800 active:scale-[0.98]"
              >
                Go to clients
              </Link>
            </section>
          </FadeIn>
        ) : (
          <FadeIn delay={0.04}>
            <InvoiceForm
              key={formKey}
              clients={clients}
              defaultIssueDate={defaultIssueDate}
              defaultDueDate={defaultDueDate}
              defaultInvoiceNumber={nextInvoiceNumber}
            />
          </FadeIn>
        )}
      </main>
    </div>
  );
}

function NewInvoiceSkeleton() {
  return (
    <div className="flex flex-1 flex-col bg-[#FAFAFA] text-[#0A0A0A]">
      <header className="border-b border-neutral-200/80 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-3.5 sm:px-10">
          <span className="text-sm font-semibold tracking-[-0.02em] text-[#0A0A0A]">
            Invoice Tracker
          </span>
          <div className="h-7 w-20 rounded-full bg-neutral-100" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-14 sm:px-10 sm:py-18">
        <div className="space-y-3 border-b border-neutral-200/80 pb-8">
          <div className="h-3 w-20 rounded bg-neutral-200/60" />
          <div className="h-12 w-56 rounded-lg bg-neutral-200/60" />
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
          <div className="h-96 rounded-2xl border border-neutral-200/80 bg-white" />
          <div className="h-64 rounded-2xl border border-neutral-200/80 bg-white" />
        </div>
      </main>
    </div>
  );
}

export default function NewInvoicePage() {
  return (
    <Suspense fallback={<NewInvoiceSkeleton />}>
      <NewInvoiceContent />
    </Suspense>
  );
}
