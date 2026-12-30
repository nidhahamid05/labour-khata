-- LabourKhata core schema (Phase 2).
-- Assumes a database WITHOUT the Phase 0 tables (public.workers/attendance/payments keyed by owner_id).
-- Every business-owned row carries business_id; composite (id, business_id) keys make
-- cross-business references impossible even for buggy or malicious clients.
-- Financial rows are never deleted: workers are deactivated, payments are cancelled.

create extension if not exists btree_gist with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  -- v1: one business per owner. Roles later go in a business_members table.
  owner_id uuid not null unique default auth.uid() references auth.users (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  phone text check (phone ~ '^\+[1-9][0-9]{6,14}$'),
  logo_url text,
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  language text not null default 'en' check (language in ('en', 'hi', 'ur')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  phone text check (phone ~ '^\+[1-9][0-9]{6,14}$'),
  category text not null default 'helper' check (char_length(btrim(category)) between 1 and 50),
  -- Only daily wages are calculated in v1; attendance refuses other wage types.
  wage_type text not null default 'daily' check (wage_type in ('daily', 'monthly', 'hourly')),
  wage_rate numeric(12, 2) not null check (wage_rate >= 0),
  overtime_rate numeric(12, 2) not null default 0 check (overtime_rate >= 0),
  joining_date date,
  address text check (char_length(address) <= 500),
  photo_url text,
  notes text check (char_length(notes) <= 1000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, business_id)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  location text,
  client_name text,
  start_date date,
  end_date date,
  status text not null default 'active' check (status in ('active', 'paused', 'completed')),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date),
  unique (id, business_id)
);

create table public.project_workers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  project_id uuid not null,
  worker_id uuid not null,
  assigned_at timestamptz not null default now(),
  is_active boolean not null default true,
  unique (project_id, worker_id),
  foreign key (project_id, business_id) references public.projects (id, business_id) on delete restrict,
  foreign key (worker_id, business_id) references public.workers (id, business_id) on delete restrict
);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  worker_id uuid not null,
  period_start date not null,
  period_end date not null,
  regular_amount numeric(12, 2) not null default 0,
  overtime_amount numeric(12, 2) not null default 0,
  gross_amount numeric(12, 2) not null default 0,
  prior_balance numeric(12, 2) not null default 0, -- negative = worker owes / credit
  amount_due numeric(12, 2) not null default 0,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  receipt_number text not null,
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  check (gross_amount = regular_amount + overtime_amount),
  check (amount_due = gross_amount + prior_balance),
  unique (business_id, receipt_number),
  unique (id, business_id),
  unique (id, business_id, worker_id),
  foreign key (worker_id, business_id) references public.workers (id, business_id) on delete restrict,
  -- A day's earnings can belong to at most one confirmed settlement per worker.
  constraint settlements_no_overlap exclude using gist (
    worker_id with =,
    daterange(period_start, period_end, '[]') with &&
  ) where (status = 'confirmed')
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  worker_id uuid not null,
  project_id uuid,
  attendance_date date not null,
  status text not null check (status in ('present', 'absent', 'half_day', 'quarter_day', 'custom')),
  day_fraction numeric(3, 2) not null check (day_fraction between 0 and 1),
  -- Snapshotted from the worker on insert by a trigger; never taken from the client.
  applied_wage_rate numeric(12, 2) not null default 0,
  overtime_hours numeric(4, 2) not null default 0 check (overtime_hours between 0 and 24),
  applied_overtime_rate numeric(12, 2) not null default 0,
  regular_amount numeric(12, 2) generated always as (round(day_fraction * applied_wage_rate, 2)) stored,
  overtime_amount numeric(12, 2) generated always as (round(overtime_hours * applied_overtime_rate, 2)) stored,
  total_amount numeric(12, 2) generated always as (
    round(day_fraction * applied_wage_rate, 2) + round(overtime_hours * applied_overtime_rate, 2)
  ) stored,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- v1: one record per worker per day (no shifts).
  unique (worker_id, attendance_date),
  check (
    (status = 'present' and day_fraction = 1) or
    (status = 'absent' and day_fraction = 0) or
    (status = 'half_day' and day_fraction = 0.5) or
    (status = 'quarter_day' and day_fraction = 0.25) or
    (status = 'custom' and day_fraction > 0 and day_fraction < 1)
  ),
  check (status <> 'absent' or overtime_hours = 0),
  foreign key (worker_id, business_id) references public.workers (id, business_id) on delete restrict,
  foreign key (project_id, business_id) references public.projects (id, business_id) on delete restrict
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  worker_id uuid not null,
  settlement_id uuid,
  payment_date date not null default current_date,
  amount numeric(12, 2) not null check (amount > 0),
  payment_type text not null check (payment_type in ('advance', 'settlement', 'other')),
  payment_method text not null default 'cash' check (payment_method in ('cash', 'upi', 'bank_transfer', 'cheque', 'other')),
  transaction_reference text check (char_length(transaction_reference) <= 100),
  notes text check (char_length(notes) <= 500),
  -- Cancellation instead of deletion: a cancelled payment no longer counts toward balances.
  cancelled_at timestamptz,
  cancellation_reason text check (char_length(cancellation_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((payment_type = 'settlement') = (settlement_id is not null)),
  check (cancelled_at is null or cancellation_reason is not null),
  foreign key (worker_id, business_id) references public.workers (id, business_id) on delete restrict,
  -- The settlement must belong to the same business AND the same worker.
  foreign key (settlement_id, business_id, worker_id) references public.settlements (id, business_id, worker_id) on delete restrict
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null,
  actor_id uuid,
  table_name text not null,
  record_id uuid not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes (RLS filters on business_id; FK columns; common lookups)
-- ---------------------------------------------------------------------------

create index workers_business_idx on public.workers (business_id, is_active, full_name);
create index projects_business_idx on public.projects (business_id, status);
create index project_workers_business_idx on public.project_workers (business_id);
create index project_workers_worker_idx on public.project_workers (worker_id);
create index attendance_business_date_idx on public.attendance (business_id, attendance_date);
create index attendance_project_idx on public.attendance (project_id) where project_id is not null;
create index payments_business_date_idx on public.payments (business_id, payment_date);
create index payments_worker_idx on public.payments (worker_id, payment_date);
create index payments_settlement_idx on public.payments (settlement_id) where settlement_id is not null;
create index settlements_business_idx on public.settlements (business_id, created_at);
create index audit_logs_business_idx on public.audit_logs (business_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Functions and triggers
-- ---------------------------------------------------------------------------

-- Used by every RLS policy. SECURITY DEFINER so policies don't recurse through businesses' RLS;
-- lives in the unexposed private schema so it can't be called through the API.
create function private.is_business_owner(target_business_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.businesses b
    where b.id = target_business_id and b.owner_id = (select auth.uid())
  );
$$;
revoke all on function private.is_business_owner(uuid) from public;
grant execute on function private.is_business_owner(uuid) to authenticated;

create function private.set_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger businesses_updated_at before update on public.businesses for each row execute function private.set_updated_at();
create trigger workers_updated_at before update on public.workers for each row execute function private.set_updated_at();
create trigger attendance_updated_at before update on public.attendance for each row execute function private.set_updated_at();
create trigger payments_updated_at before update on public.payments for each row execute function private.set_updated_at();

-- Ownership fields never move between businesses or owners.
create function private.lock_ownership()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if tg_table_name = 'businesses' then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'owner_id cannot be changed' using errcode = '42501';
    end if;
  elsif new.business_id is distinct from old.business_id then
    raise exception 'business_id cannot be changed' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger businesses_lock_ownership before update on public.businesses for each row execute function private.lock_ownership();
create trigger workers_lock_ownership before update on public.workers for each row execute function private.lock_ownership();
create trigger projects_lock_ownership before update on public.projects for each row execute function private.lock_ownership();
create trigger project_workers_lock_ownership before update on public.project_workers for each row execute function private.lock_ownership();
create trigger attendance_lock_ownership before update on public.attendance for each row execute function private.lock_ownership();
create trigger payments_lock_ownership before update on public.payments for each row execute function private.lock_ownership();

-- Attendance: snapshot rates on insert, preserve them on update, and refuse changes inside
-- a confirmed settlement period (an adjustment workflow will handle those later).
create function private.attendance_guard()
returns trigger language plpgsql set search_path = ''
as $$
declare
  w record;
begin
  if tg_op = 'INSERT' then
    select wage_type, wage_rate, overtime_rate into w
    from public.workers where id = new.worker_id and business_id = new.business_id;
    if not found then
      raise exception 'worker not found' using errcode = '23503';
    end if;
    if w.wage_type <> 'daily' then
      raise exception 'only daily-wage workers are supported for attendance' using errcode = '22023';
    end if;
    new.applied_wage_rate := w.wage_rate;
    new.applied_overtime_rate := w.overtime_rate;
  else
    new.applied_wage_rate := old.applied_wage_rate;
    new.applied_overtime_rate := old.applied_overtime_rate;
    new.worker_id := old.worker_id;
  end if;

  if exists (
    select 1 from public.settlements s
    where s.worker_id = new.worker_id and s.status = 'confirmed'
      and (new.attendance_date between s.period_start and s.period_end
        or (tg_op = 'UPDATE' and old.attendance_date between s.period_start and s.period_end))
  ) then
    raise exception 'attendance is locked by a confirmed settlement' using errcode = '55006';
  end if;
  return new;
end;
$$;

create trigger attendance_guard before insert or update on public.attendance
  for each row execute function private.attendance_guard();

-- Payments are append-only: only notes and a one-way cancellation may change.
create function private.payment_guard()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if (new.worker_id, new.settlement_id, new.payment_date, new.amount, new.payment_type, new.payment_method, new.transaction_reference, new.created_at)
     is distinct from
     (old.worker_id, old.settlement_id, old.payment_date, old.amount, old.payment_type, old.payment_method, old.transaction_reference, old.created_at) then
    raise exception 'payments cannot be edited; cancel and record a new payment' using errcode = '55006';
  end if;
  if old.cancelled_at is not null and new.cancelled_at is distinct from old.cancelled_at then
    raise exception 'a cancelled payment cannot be restored' using errcode = '55006';
  end if;
  return new;
end;
$$;

create trigger payments_guard before update on public.payments
  for each row execute function private.payment_guard();

-- Generic audit trail. SECURITY DEFINER because clients have no INSERT on audit_logs.
create function private.audit()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  row_data jsonb := to_jsonb(coalesce(new, old));
begin
  insert into public.audit_logs (business_id, actor_id, table_name, record_id, action, old_data, new_data)
  values (
    coalesce((row_data ->> 'business_id')::uuid, (row_data ->> 'id')::uuid), -- businesses use their own id
    auth.uid(),
    tg_table_name,
    (row_data ->> 'id')::uuid,
    tg_op,
    case when tg_op <> 'INSERT' then to_jsonb(old) end,
    case when tg_op <> 'DELETE' then to_jsonb(new) end
  );
  return null;
end;
$$;

create trigger businesses_audit after insert or update or delete on public.businesses for each row execute function private.audit();
create trigger workers_audit after insert or update or delete on public.workers for each row execute function private.audit();
create trigger projects_audit after insert or update or delete on public.projects for each row execute function private.audit();
create trigger project_workers_audit after insert or update or delete on public.project_workers for each row execute function private.audit();
create trigger attendance_audit after insert or update or delete on public.attendance for each row execute function private.audit();
create trigger payments_audit after insert or update or delete on public.payments for each row execute function private.audit();
create trigger settlements_audit after insert or update or delete on public.settlements for each row execute function private.audit();
