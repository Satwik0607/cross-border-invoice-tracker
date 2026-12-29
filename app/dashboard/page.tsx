import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardNav } from "@/components/dashboard-nav";
import { FadeIn, HoverLift } from "@/components/motion-section";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard — Invoice Tracker",
};

function formatCount(count: number | null): string {
  return String(count ?? 0).padStart(2, "0");
}

async function DashboardContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ count: clientsCount }, { count: invoicesCount }] = await Promise.all([
    supabase.from("clients").select("*", { count: "exact", head: true }),
    supabase.from("invoices").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="flex flex-1 flex-col bg-[#FAFAFA] text-[#0A0A0A]">
      <DashboardNav email={user.email ?? ""} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-6 py-14 sm:px-10 sm:py-18">
        <FadeIn className="space-y-3 border-b border-neutral-200/80 pb-10">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-neutral-500">
            Overview
          </p>
          <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#0A0A0A] sm:text-6xl">
            Workspace Ledger
          </h1>
        </FadeIn>

        <FadeIn delay={0.04} className="grid gap-6 md:grid-cols-2">
          <HoverLift>
            <Link
              href="/dashboard/clients"
              className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-8 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:border-neutral-300 sm:p-9"
            >
              <div>
                <div className="mb-7 flex items-center justify-between border-b border-neutral-200/80 pb-5">
                  <h2 className="text-2xl font-medium tracking-[-0.03em] text-[#0A0A0A] sm:text-3xl">
                    Clients
                  </h2>
                  <span className="rounded-full bg-neutral-100 px-3 py-1 font-mono text-xs font-medium tabular-nums text-neutral-700">
                    {formatCount(clientsCount)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-neutral-500">
                  {clientsCount
                    ? "Manage billing contacts and each client's default invoice currency."
                    : "No clients yet. Client records store billing contacts and each client's default invoice currency."}
                </p>
              </div>
              <span className="mt-8 inline-block font-mono text-xs uppercase tracking-[0.08em] text-[#0A0A0A] transition-opacity group-hover:opacity-70">
                Manage clients →
              </span>
            </Link>
          </HoverLift>

          <HoverLift>
            <Link
              href="/dashboard/invoices"
              className="group flex h-full flex-col justify-between rounded-2xl border border-neutral-200/80 bg-white p-8 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors duration-150 hover:border-neutral-300 sm:p-9"
            >
              <div>
                <div className="mb-7 flex items-center justify-between border-b border-neutral-200/80 pb-5">
                  <h2 className="text-2xl font-medium tracking-[-0.03em] text-[#0A0A0A] sm:text-3xl">
                    Invoices
                  </h2>
                  <span className="rounded-full bg-neutral-100 px-3 py-1 font-mono text-xs font-medium tabular-nums text-neutral-700">
                    {formatCount(invoicesCount)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-neutral-500">
                  {invoicesCount
                    ? "Track sent, paid, and overdue invoices with locked FX snapshots."
                    : "No invoices yet. Invoices lock an immutable FX rate at creation and store totals in integer minor units."}
                </p>
              </div>
              <span className="mt-8 inline-block font-mono text-xs uppercase tracking-[0.08em] text-[#0A0A0A] transition-opacity group-hover:opacity-70">
                View invoices →
              </span>
            </Link>
          </HoverLift>
        </FadeIn>
      </main>
    </div>
  );
}

function DashboardSkeleton() {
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-6 py-14 sm:px-10 sm:py-18">
        <div className="space-y-4 border-b border-neutral-200/80 pb-10">
          <div className="h-3 w-20 rounded bg-neutral-200/60" />
          <div className="h-12 w-72 rounded-lg bg-neutral-200/60 sm:h-14 sm:w-96" />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-52 rounded-2xl border border-neutral-200/80 bg-white" />
          <div className="h-52 rounded-2xl border border-neutral-200/80 bg-white" />
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
