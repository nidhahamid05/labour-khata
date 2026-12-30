-- Recommended hardening for workers / attendance / payments. NOT applied automatically.
-- Written without access to your policies or column types (inferred from the REST API):
-- check each statement in the Supabase SQL editor first. Existing rows that break a
-- constraint will make it fail; fix that data first.

-- 1. owner_id always comes from the session and is never null.
alter table public.workers    alter column owner_id set default auth.uid(), alter column owner_id set not null;
alter table public.attendance alter column owner_id set default auth.uid(), alter column owner_id set not null;
alter table public.payments   alter column owner_id set default auth.uid(), alter column owner_id set not null;

-- 2. The biggest gap: an RLS check of "owner_id = auth.uid()" does not stop a user from
--    inserting attendance/payments that point at ANOTHER user's worker_id.
--    A composite FK forces the worker to belong to the same owner. RESTRICT keeps
--    financial history from vanishing when a worker is deleted (the app shows a message).
--    Drop any existing single-column worker_id FK first (especially if it is ON DELETE CASCADE).
alter table public.workers add constraint workers_id_owner_key unique (id, owner_id);
alter table public.attendance add constraint attendance_worker_owner_fkey
  foreign key (worker_id, owner_id) references public.workers (id, owner_id) on delete restrict;
alter table public.payments add constraint payments_worker_owner_fkey
  foreign key (worker_id, owner_id) references public.workers (id, owner_id) on delete restrict;

-- 3. Data integrity.
alter table public.attendance add constraint attendance_one_per_day unique (worker_id, attendance_date);
alter table public.attendance add constraint attendance_status_check check (status in ('present', 'absent', 'half_day'));
alter table public.payments   add constraint payments_amount_positive check (amount > 0);
alter table public.workers    add constraint workers_daily_wage_check check (daily_wage >= 0);
-- Money columns should be numeric(12,2), not float/real.

-- 4. Indexes for the RLS filter and common lookups.
create index if not exists workers_owner_idx    on public.workers (owner_id);
create index if not exists attendance_owner_idx on public.attendance (owner_id, attendance_date);
create index if not exists payments_owner_idx   on public.payments (owner_id, payment_date);

-- 5. Policies: compare with yours. Each table should have policies only `to authenticated`,
--    using (select auth.uid()) = owner_id, AND update policies need a WITH CHECK too
--    (otherwise a user can move a row to a different owner_id). Example:
-- create policy "owner can read"   on public.attendance for select to authenticated using ((select auth.uid()) = owner_id);
-- create policy "owner can insert" on public.attendance for insert to authenticated with check ((select auth.uid()) = owner_id);
-- create policy "owner can update" on public.attendance for update to authenticated
--   using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
-- For payments, consider having NO update/delete policy so they form an append-only ledger
-- (fix mistakes with a reversing entry).
