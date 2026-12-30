-- Drops the Phase 0 tables (owner_id-keyed workers / attendance / payments) so the business-keyed
-- schema can be created. Their data was test data only (confirmed 30 Dec 2026).
-- No CASCADE: if anything unexpected depends on these tables, this fails instead of silently dropping it.
-- No-op on a fresh database.
drop table if exists public.payments;
drop table if exists public.attendance;
drop table if exists public.workers;
