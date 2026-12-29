import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { signout } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Dashboard — Invoice Tracker",
};

async function DashboardContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-1 flex-col bg-background text-ink">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5 sm:px-10">
          <span className="text-sm font-semibold tracking-[-0.02em] text-ink">
            Invoice Tracker
          </span>

          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-xs tabular-nums text-muted">
              {user.email}
            </span>
            <form action={signout}>
              <button
                type="submit"
                className="cursor-pointer rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-85"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 py-16 sm:px-10 sm:py-24">
        <div className="space-y-4 border-b border-border pb-12">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
            Overview
          </p>
          <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-6xl">
            Workspace Ledger
          </h1>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <section
            aria-labelledby="clients-heading"
            className="flex flex-col justify-between border border-border bg-surface p-8 sm:p-10"
          >
            <div>
              <div className="mb-8 flex items-baseline justify-between border-b border-border pb-5">
                <h2
                  id="clients-heading"
                  className="text-2xl font-medium tracking-[-0.03em] text-ink sm:text-3xl"
                >
                  Clients
                </h2>
                <span className="font-mono text-sm tabular-nums text-muted">
                  00
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted">
                No clients yet. Client records store billing contacts and each
                client&apos;s default invoice currency.
              </p>
            </div>
          </section>

          <section
            aria-labelledby="invoices-heading"
            className="flex flex-col justify-between border border-border bg-surface p-8 sm:p-10"
          >
            <div>
              <div className="mb-8 flex items-baseline justify-between border-b border-border pb-5">
                <h2
                  id="invoices-heading"
                  className="text-2xl font-medium tracking-[-0.03em] text-ink sm:text-3xl"
                >
                  Invoices
                </h2>
                <span className="font-mono text-sm tabular-nums text-muted">
                  00
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted">
                No invoices yet. Invoices lock an immutable FX rate at creation
                and store totals in integer minor units.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-1 flex-col bg-background text-ink">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5 sm:px-10">
          <span className="text-sm font-semibold tracking-[-0.02em] text-ink">
            Invoice Tracker
          </span>
          <div className="h-8 w-24 rounded-full bg-surface" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 py-16 sm:px-10 sm:py-24">
        <div className="space-y-4 border-b border-border pb-12">
          <div className="h-3 w-20 bg-surface" />
          <div className="h-12 w-72 bg-surface sm:h-14 sm:w-96" />
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="h-48 border border-border bg-surface" />
          <div className="h-48 border border-border bg-surface" />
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
