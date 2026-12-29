import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AddClientForm } from "@/components/add-client-form";
import { ClientsTable } from "@/components/clients-table";
import { DashboardNav } from "@/components/dashboard-nav";
import { FadeIn } from "@/components/motion-section";
import { createClient } from "@/lib/supabase/server";
import type { ClientRecord } from "@/lib/validations/client";

export const metadata: Metadata = {
  title: "Clients — Invoice Tracker",
};

async function ClientsContent() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data, error } = await supabase
    .from("clients")
    .select("id, name, email, company, default_currency, created_at")
    .order("created_at", { ascending: false });

  const clients: ClientRecord[] = (data ?? []) as ClientRecord[];

  return (
    <div className="flex flex-1 flex-col bg-[#FAFAFA] text-[#0A0A0A]">
      <DashboardNav email={user.email ?? ""} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-14 sm:px-10 sm:py-18">
        <FadeIn className="flex flex-wrap items-end justify-between gap-6 border-b border-neutral-200/80 pb-8">
          <div className="space-y-2.5">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-neutral-500">
              Directory
            </p>
            <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#0A0A0A] sm:text-5xl">
              Clients
            </h1>
          </div>
          <span className="rounded-full border border-neutral-200/80 bg-white px-3 py-1 font-mono text-xs font-medium tabular-nums text-neutral-600">
            {String(clients.length).padStart(2, "0")} total
          </span>
        </FadeIn>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
          >
            Failed to load clients: {error.message}
          </p>
        ) : null}

        <FadeIn delay={0.04} className="grid items-start gap-8 lg:grid-cols-[360px_1fr]">
          <AddClientForm />
          <ClientsTable clients={clients} />
        </FadeIn>
      </main>
    </div>
  );
}

function ClientsSkeleton() {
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
          <div className="h-12 w-48 rounded-lg bg-neutral-200/60" />
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[360px_1fr]">
          <div className="h-96 rounded-2xl border border-neutral-200/80 bg-white" />
          <div className="h-64 rounded-2xl border border-neutral-200/80 bg-white" />
        </div>
      </main>
    </div>
  );
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<ClientsSkeleton />}>
      <ClientsContent />
    </Suspense>
  );
}
