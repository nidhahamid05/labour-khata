-- Row Level Security for every business-owned table.
-- Only the `authenticated` role gets policies; `anon` gets no table privileges at all.
-- No DELETE policies anywhere: workers are deactivated, payments cancelled, attendance corrected.
-- settlements and audit_logs are read-only to clients (settlements will be written by an
-- atomic SECURITY DEFINER function in Phase 5; audit_logs only by triggers).

alter table public.businesses enable row level security;
alter table public.workers enable row level security;
alter table public.projects enable row level security;
alter table public.project_workers enable row level security;
alter table public.attendance enable row level security;
alter table public.payments enable row level security;
alter table public.settlements enable row level security;
alter table public.audit_logs enable row level security;

-- businesses: the owner only.
create policy "owner reads business" on public.businesses for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "owner creates business" on public.businesses for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "owner updates business" on public.businesses for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

-- Read / create / update, scoped to a business the user owns.
create policy "owner reads workers" on public.workers for select to authenticated
  using ((select private.is_business_owner(business_id)));
create policy "owner creates workers" on public.workers for insert to authenticated
  with check ((select private.is_business_owner(business_id)));
create policy "owner updates workers" on public.workers for update to authenticated
  using ((select private.is_business_owner(business_id))) with check ((select private.is_business_owner(business_id)));

create policy "owner reads projects" on public.projects for select to authenticated
  using ((select private.is_business_owner(business_id)));
create policy "owner creates projects" on public.projects for insert to authenticated
  with check ((select private.is_business_owner(business_id)));
create policy "owner updates projects" on public.projects for update to authenticated
  using ((select private.is_business_owner(business_id))) with check ((select private.is_business_owner(business_id)));

create policy "owner reads project workers" on public.project_workers for select to authenticated
  using ((select private.is_business_owner(business_id)));
create policy "owner creates project workers" on public.project_workers for insert to authenticated
  with check ((select private.is_business_owner(business_id)));
create policy "owner updates project workers" on public.project_workers for update to authenticated
  using ((select private.is_business_owner(business_id))) with check ((select private.is_business_owner(business_id)));

create policy "owner reads attendance" on public.attendance for select to authenticated
  using ((select private.is_business_owner(business_id)));
create policy "owner creates attendance" on public.attendance for insert to authenticated
  with check ((select private.is_business_owner(business_id)));
create policy "owner updates attendance" on public.attendance for update to authenticated
  using ((select private.is_business_owner(business_id))) with check ((select private.is_business_owner(business_id)));

create policy "owner reads payments" on public.payments for select to authenticated
  using ((select private.is_business_owner(business_id)));
create policy "owner creates payments" on public.payments for insert to authenticated
  with check ((select private.is_business_owner(business_id)));
create policy "owner updates payments" on public.payments for update to authenticated
  using ((select private.is_business_owner(business_id))) with check ((select private.is_business_owner(business_id)));

create policy "owner reads settlements" on public.settlements for select to authenticated
  using ((select private.is_business_owner(business_id)));

create policy "owner reads audit logs" on public.audit_logs for select to authenticated
  using ((select private.is_business_owner(business_id)));

-- Explicit privileges: don't depend on the project's "expose new tables" default. RLS then limits rows.
revoke all on public.businesses, public.workers, public.projects, public.project_workers,
  public.attendance, public.payments, public.settlements, public.audit_logs from anon, authenticated;
grant select, insert, update on public.businesses, public.workers, public.projects, public.project_workers to authenticated;
grant select on public.attendance, public.payments, public.settlements, public.audit_logs to authenticated;

-- Column-level: clients may not write computed or snapshotted values.
grant insert (business_id, worker_id, project_id, attendance_date, status, day_fraction, overtime_hours, notes)
  on public.attendance to authenticated;
grant update (project_id, status, day_fraction, overtime_hours, notes) on public.attendance to authenticated;
grant insert (business_id, worker_id, payment_date, amount, payment_type, payment_method, transaction_reference, notes)
  on public.payments to authenticated;
grant update (notes, cancelled_at, cancellation_reason) on public.payments to authenticated;
