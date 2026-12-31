import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardNav } from "@/components/dashboard-nav";
import { InvoiceStatusFilters } from "@/components/invoice-status-filters";
import {
  InvoicesTable,
  type InvoiceListItem,
} from "@/components/invoices-table";
import { FadeIn } from "@/components/motion-section";
import { createClient } from "@/lib/supabase/server";
import {
  INVOICE_STATUSES,
  type InvoiceStatus,
} from "@/lib/validations/invoice";

export const metadata: Metadata = {
  title: "Invoices — Invoice Tracker",
};

type StatusFilter = "all" | InvoiceStatus;

function parseStatusFilter(raw: string | string[] | undefined): StatusFilter {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value && (INVOICE_STATUSES as readonly string[]).includes(value)) {
    return value as InvoiceStatus;
  }
  return "all";
}

interface InvoicesPageProps {
  searchParams: Promise<{ status?: string | string[] }>;
}

async function InvoicesContent({ searchParams }: InvoicesPageProps) {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const resolvedParams = await searchParams;
  const activeFilter = parseStatusFilter(resolvedParams.status);

  let query = supabase
    .from("invoices")
    .select(
      "id, invoice_number, status, due_date, invoice_currency, home_currency, total_minor, home_total_minor, public_token, clients(name, company)",
    )
    .order("created_at", { ascending: false });

  if (activeFilter !== "all") {
    query = query.eq("status", activeFilter);
  }

  const { data, error } = await query;
  const invoices = (data ?? []) as unknown as InvoiceListItem[];

  return (
    <div className="flex flex-1 flex-col bg-[#FAFAFA] text-[#0A0A0A]">
      <DashboardNav email={user.email ?? ""} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-14 sm:px-10 sm:py-18">
        <FadeIn className="flex flex-wrap items-end justify-between gap-6 border-b border-neutral-200/80 pb-8">
          <div className="space-y-2.5">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-neutral-500">
              Billing
            </p>
            <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#0A0A0A] sm:text-5xl">
              Invoices
            </h1>
          </div>

          <Link
            href="/dashboard/invoices/new"
            className="inline-flex items-center justify-center rounded-full bg-[#0A0A0A] px-5 py-2.5 text-sm font-medium text-white transition-all duration-150 hover:bg-neutral-800 active:scale-[0.98]"
          >
            New invoice
          </Link>
        </FadeIn>

        <FadeIn delay={0.03}>
          <InvoiceStatusFilters activeFilter={activeFilter} />
        </FadeIn>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
          >
            Failed to load invoices: {error.message}
          </p>
        ) : null}

        <FadeIn delay={0.06}>
          <InvoicesTable invoices={invoices} activeFilter={activeFilter} />
        </FadeIn>
      </main>
    </div>
  );
}

function InvoicesSkeleton() {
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-14 sm:px-10 sm:py-18">
        <div className="flex items-end justify-between border-b border-neutral-200/80 pb-8">
          <div className="space-y-3">
            <div className="h-3 w-16 rounded bg-neutral-200/60" />
            <div className="h-12 w-48 rounded-lg bg-neutral-200/60" />
          </div>
          <div className="h-10 w-32 rounded-full bg-neutral-200/60" />
        </div>

        <div className="h-9 w-80 rounded-full bg-white border border-neutral-200/80" />

        <div className="h-64 rounded-2xl border border-neutral-200/80 bg-white" />
      </main>
    </div>
  );
}

export default function InvoicesPage({ searchParams }: InvoicesPageProps) {
  return (
    <Suspense fallback={<InvoicesSkeleton />}>
      <InvoicesContent searchParams={searchParams} />
    </Suspense>
  );
}
