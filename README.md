# Cross-Border Invoice Tracker

**Live Demo:** https://cross-border-invoice.ovelab.in

## Overview

A multi-tenant invoicing app for freelancers billing international clients in multiple currencies (`USD`, `EUR`, `GBP`, `INR`, `CAD`, `AUD`, `JPY`). Users manage clients, generate tax-aware invoices with locked exchange rates, track statuses, and share read-only A4 invoice links that export cleanly to PDF.

## Key Engineering Decisions

- **Integer minor-unit money math (`lib/money.ts`)** — Stores and computes all monetary values as integer minor units to avoid IEEE 754 floating-point drift, handles zero-decimal currencies (`JPY`) alongside 2-decimal currencies, supports basis-point tax (`1800` bps = `18%`), accounts for exponent differences during FX conversion, and is covered by unit tests (`npx tsx --test lib/money.test.ts`).
- **Immutable FX snapshots (`lib/fx.ts`)** — Fetches live exchange rates from Frankfurter on the server at invoice creation time (short-circuiting to `1` for same-currency invoices) and locks `fx_rate` and `fx_date` on the invoice row so historical totals never drift.
- **Multi-tenant Postgres RLS + Safe Public RPC (`supabase/schema.sql`)** — Enforces strict `auth.uid() = user_id` policies on `clients`, `invoices`, and `invoice_items`. A `SECURITY DEFINER` RPC (`get_public_invoice`) strips `user_id` and serves public invoice links at `/i/[token]` without login while RLS remains enabled across all tables.
- **Server-side validation & print-first PDF export** — Zod schemas (`lib/validations/client.ts`, `lib/validations/invoice.ts`) validate all Server Action mutations and form inputs. Public invoices at `/i/[token]` use `@media print` A4 rules (`@page { size: A4; margin: 16mm; }`) for zero-dependency vector PDF export via `window.print()`.

## Tech Stack

- **Framework:** Next.js 16 (App Router, `proxy.ts`, Cache Components)
- **Language:** TypeScript
- **Styling & Motion:** Tailwind CSS, Framer Motion
- **Backend:** Supabase (Postgres, Auth, `@supabase/ssr`, RLS)
- **Validation:** Zod

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables by copying `.env.example` to `.env.local` and filling in your Supabase project values:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

3. Run `supabase/schema.sql` in the Supabase SQL Editor to create tables, indexes, RLS policies, and the `get_public_invoice` RPC.

4. Start the development server:
   ```bash
   npm run dev
   ```

5. Run the money math unit tests:
   ```bash
   npx tsx --test lib/money.test.ts
   ```
