import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-background text-ink">
      <header className="border-b border-border">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5 sm:px-10">
          <Link
            href="/"
            className="text-sm font-semibold tracking-[-0.02em] text-ink"
          >
            Invoice Tracker
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-[#0A0A0A] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-85"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-24 sm:px-10 sm:py-32">
        <div className="max-w-4xl">
          <p className="mb-8 font-mono text-xs uppercase tracking-[0.12em] tabular-nums text-muted">
            USD / EUR / GBP / INR / CAD / AUD / JPY
          </p>

          <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-6xl lg:text-7xl">
            Cross-border invoicing with immutable FX rates and minor-unit math
          </h1>

          <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-border pt-10">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center rounded-full bg-[#0A0A0A] px-7 py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-85"
            >
              Create account
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-full border border-border bg-background px-7 py-3.5 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              Log in
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
