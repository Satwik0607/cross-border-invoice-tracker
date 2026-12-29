"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signout } from "@/app/auth/actions";

interface DashboardNavProps {
  email: string;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/clients", label: "Clients" },
  { href: "/dashboard/invoices", label: "Invoices" },
] as const;

export function DashboardNav({ email }: DashboardNavProps) {
  const pathname = usePathname();

  return (
    <header className="border-b border-neutral-200/80 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5 sm:px-10">
        <div className="flex flex-wrap items-center gap-6">
          <Link
            href="/dashboard"
            className="text-sm font-semibold tracking-[-0.02em] text-[#0A0A0A] transition-opacity hover:opacity-75"
          >
            Invoice Tracker
          </Link>

          <nav aria-label="Dashboard navigation" className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    isActive
                      ? "relative rounded-lg px-3 py-1.5 text-sm font-medium text-[#0A0A0A]"
                      : "relative rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-500 transition-colors hover:text-[#0A0A0A]"
                  }
                >
                  {isActive ? (
                    <motion.span
                      layoutId="dashboard-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-neutral-100"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-neutral-500">
            {email}
          </span>
          <form action={signout}>
            <button
              type="submit"
              className="cursor-pointer rounded-full bg-[#0A0A0A] px-4 py-1.5 text-xs font-medium text-white transition-all duration-150 hover:bg-neutral-800 active:scale-[0.98]"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
