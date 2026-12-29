"use client";

import { useState, useTransition } from "react";
import { deleteClientAction } from "@/app/dashboard/clients/actions";
import type { ClientRecord } from "@/lib/validations/client";

interface ClientsTableProps {
  clients: ClientRecord[];
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ClientsTable({ clients }: ClientsTableProps) {
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete(clientId: string) {
    setError(null);
    setDeletingId(clientId);

    startTransition(async () => {
      const result = await deleteClientAction(clientId);
      if (result.error) {
        setError(result.error);
      }
      setDeletingId(null);
    });
  }

  return (
    <section
      aria-labelledby="clients-list-heading"
      className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      <div className="flex items-center justify-between border-b border-neutral-200/80 px-6 py-5 sm:px-7">
        <h2
          id="clients-list-heading"
          className="text-lg font-semibold tracking-[-0.02em] text-[#0A0A0A]"
        >
          Saved clients
        </h2>
        <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-neutral-600">
          {String(clients.length).padStart(2, "0")}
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

      {clients.length === 0 ? (
        <div className="px-6 py-16 text-center sm:px-7">
          <p className="text-sm font-medium text-[#0A0A0A]">No clients yet</p>
          <p className="mt-1.5 text-sm text-neutral-500">
            Add your first client using the form to start creating invoices.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200/80 bg-[#FAFAFA]">
                <th className="px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 sm:px-7">
                  Client
                </th>
                <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Company
                </th>
                <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Currency
                </th>
                <th className="px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500">
                  Added
                </th>
                <th className="px-6 py-3 text-right font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-neutral-500 sm:px-7">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/80">
              {clients.map((client) => {
                const isDeleting = isPending && deletingId === client.id;

                return (
                  <tr
                    key={client.id}
                    className="animate-fade-in align-middle transition-colors hover:bg-neutral-50/80"
                  >
                    <td className="px-6 py-4 sm:px-7">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200/80 bg-neutral-100 text-xs font-medium text-neutral-700"
                        >
                          {getInitials(client.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-medium text-[#0A0A0A]">
                            {client.name}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-xs text-neutral-500">
                            {client.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-neutral-500">
                      {client.company ?? "—"}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-neutral-700">
                        {client.default_currency}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-xs tabular-nums text-neutral-500">
                      {dateFormatter.format(new Date(client.created_at))}
                    </td>
                    <td className="px-6 py-4 text-right sm:px-7">
                      <button
                        type="button"
                        onClick={() => handleDelete(client.id)}
                        disabled={isPending}
                        className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-500 transition-all duration-150 hover:bg-red-50 hover:text-red-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isDeleting ? "Deleting…" : "Delete"}
                      </button>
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
