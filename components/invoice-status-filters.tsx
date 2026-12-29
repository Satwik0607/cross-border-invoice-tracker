"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import type { InvoiceStatus } from "@/lib/validations/invoice";

type StatusFilter = "all" | InvoiceStatus;

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
  { value: "overdue", label: "Overdue" },
];

interface InvoiceStatusFiltersProps {
  activeFilter: StatusFilter;
}

export function InvoiceStatusFilters({
  activeFilter,
}: InvoiceStatusFiltersProps) {
  return (
    <nav
      aria-label="Filter invoices by status"
      className="flex flex-wrap items-center gap-1.5 rounded-full border border-neutral-200/80 bg-white p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04)] w-fit"
    >
      {FILTER_OPTIONS.map((option) => {
        const isActive = activeFilter === option.value;
        const href =
          option.value === "all"
            ? "/dashboard/invoices"
            : `/dashboard/invoices?status=${option.value}`;

        return (
          <Link
            key={option.value}
            href={href}
            aria-current={isActive ? "true" : undefined}
            className={
              isActive
                ? "relative rounded-full px-4 py-1.5 text-xs font-medium text-white"
                : "relative rounded-full px-4 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:text-[#0A0A0A]"
            }
          >
            {isActive ? (
              <motion.span
                layoutId="invoice-status-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#0A0A0A]"
              />
            ) : null}
            <span className="relative z-10">{option.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
