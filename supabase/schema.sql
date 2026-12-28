-- 1. CLIENTS TABLE
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  company text,
  default_currency char(3) not null default 'USD',
  created_at timestamptz not null default now()
);

-- 2. INVOICES TABLE
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  invoice_number text not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'overdue')),
  issue_date date not null default current_date,
  due_date date not null,

  -- Currency & immutable FX snapshot
  invoice_currency char(3) not null,      -- Currency billed to client (e.g. USD)
  home_currency char(3) not null,         -- Freelancer's home currency (e.g. INR)
  fx_rate numeric(18, 8) not null check (fx_rate > 0), -- 1 invoice_currency = fx_rate home_currency
  fx_date date not null,

  -- Totals in integer minor units (e.g. cents/paise)
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  tax_bps integer not null default 0 check (tax_bps >= 0 and tax_bps <= 10000), -- basis points: 1800 = 18.00%
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  home_total_minor bigint not null check (home_total_minor >= 0),

  notes text,
  public_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),

  unique (user_id, invoice_number)
);

-- 3. INVOICE ITEMS TABLE
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  description text not null,
  quantity numeric(10, 2) not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  sort_order integer not null default 0
);

-- INDEXES
create index idx_clients_user_id on public.clients(user_id);
create index idx_invoices_user_id on public.invoices(user_id);
create index idx_invoices_client_id on public.invoices(client_id);
create index idx_invoice_items_invoice_id on public.invoice_items(invoice_id);

-- ENABLE RLS
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;

-- MULTI-TENANT RLS POLICIES (Authenticated owner only)
create policy "Users manage own clients"
  on public.clients for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own invoices"
  on public.invoices for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own invoice items"
  on public.invoice_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- SAFE PUBLIC READ RPC FOR SHAREABLE CLIENT LINK (No login required)
create or replace function public.get_public_invoice(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  select jsonb_build_object(
    'invoice', to_jsonb(i) - 'user_id',
    'client', jsonb_build_object('name', c.name, 'email', c.email, 'company', c.company),
    'items', coalesce((
      select jsonb_agg(to_jsonb(it) - 'user_id' order by it.sort_order)
      from public.invoice_items it
      where it.invoice_id = i.id
    ), '[]'::jsonb)
  )
  into result
  from public.invoices i
  join public.clients c on c.id = i.client_id
  where i.public_token = p_token;

  return result;
end;
$$;

grant execute on function public.get_public_invoice(text) to anon, authenticated;