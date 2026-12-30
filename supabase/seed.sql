-- LOCAL / TEST DATA ONLY. Runs on `supabase db reset` against a local stack; never run it on production.
-- Two separate businesses so cross-business access can be tested by hand:
--   owner-a@example.com / password123  -> "Demo Electricals (Test)"
--   owner-b@example.com / password123  -> "Sample Solar Works (Test)"
-- All names and phone numbers are fictional.

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'owner-a@example.com',
   extensions.crypt('password123', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'owner-b@example.com',
   extensions.crypt('password123', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users where email in ('owner-a@example.com', 'owner-b@example.com');

insert into public.businesses (id, owner_id, name, phone) values
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-000000000001', 'Demo Electricals (Test)', '+919000000001'),
  ('bbbbbbbb-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-000000000001', 'Sample Solar Works (Test)', '+919000000002');

insert into public.workers (id, business_id, full_name, phone, category, wage_rate, overtime_rate) values
  ('aaaaaaaa-0000-4000-8000-0000000000c1', 'aaaaaaaa-0000-4000-8000-0000000000b1', 'Test Worker A1', '+919000000011', 'electrician', 900, 120),
  ('aaaaaaaa-0000-4000-8000-0000000000c2', 'aaaaaaaa-0000-4000-8000-0000000000b1', 'Test Worker A2', null, 'helper', 600, 80),
  ('bbbbbbbb-0000-4000-8000-0000000000c1', 'bbbbbbbb-0000-4000-8000-0000000000b1', 'Test Worker B1', '+919000000021', 'technician', 1000, 150);

insert into public.projects (id, business_id, name, location, start_date) values
  ('aaaaaaaa-0000-4000-8000-0000000000d1', 'aaaaaaaa-0000-4000-8000-0000000000b1', 'Test Site Wiring', 'Test City', '2026-12-01'),
  ('bbbbbbbb-0000-4000-8000-0000000000d1', 'bbbbbbbb-0000-4000-8000-0000000000b1', 'Test Rooftop Panels', 'Test Town', '2026-12-01');

insert into public.project_workers (business_id, project_id, worker_id) values
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000d1', 'aaaaaaaa-0000-4000-8000-0000000000c1'),
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000d1', 'aaaaaaaa-0000-4000-8000-0000000000c2'),
  ('bbbbbbbb-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-0000000000d1', 'bbbbbbbb-0000-4000-8000-0000000000c1');

-- Rates are snapshotted from the worker by the attendance trigger.
insert into public.attendance (business_id, worker_id, project_id, attendance_date, status, day_fraction, overtime_hours) values
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'aaaaaaaa-0000-4000-8000-0000000000d1', '2026-12-01', 'present', 1, 2),
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'aaaaaaaa-0000-4000-8000-0000000000d1', '2026-12-02', 'half_day', 0.5, 0),
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'aaaaaaaa-0000-4000-8000-0000000000d1', '2026-12-08', 'present', 1, 0),
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c2', 'aaaaaaaa-0000-4000-8000-0000000000d1', '2026-12-01', 'quarter_day', 0.25, 0),
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c2', 'aaaaaaaa-0000-4000-8000-0000000000d1', '2026-12-02', 'absent', 0, 0),
  ('bbbbbbbb-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-0000000000c1', 'bbbbbbbb-0000-4000-8000-0000000000d1', '2026-12-01', 'present', 1, 1);

-- One confirmed settlement for worker A1 covering 1–7 Dec (amounts derived from attendance).
insert into public.settlements (id, business_id, worker_id, period_start, period_end, regular_amount, overtime_amount, gross_amount, prior_balance, amount_due, receipt_number)
select 'aaaaaaaa-0000-4000-8000-0000000000e1', 'aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c1', '2026-12-01', '2026-12-07',
  sum(regular_amount), sum(overtime_amount), sum(total_amount), 0, sum(total_amount), 'TEST-0001'
from public.attendance
where worker_id = 'aaaaaaaa-0000-4000-8000-0000000000c1' and attendance_date between '2026-12-01' and '2026-12-07';

-- Business B reuses receipt number TEST-0001: receipt numbers are unique per business, not globally.
insert into public.settlements (id, business_id, worker_id, period_start, period_end, regular_amount, overtime_amount, gross_amount, prior_balance, amount_due, receipt_number)
select 'bbbbbbbb-0000-4000-8000-0000000000e1', 'bbbbbbbb-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-0000000000c1', '2026-12-01', '2026-12-01',
  sum(regular_amount), sum(overtime_amount), sum(total_amount), 0, sum(total_amount), 'TEST-0001'
from public.attendance
where worker_id = 'bbbbbbbb-0000-4000-8000-0000000000c1' and attendance_date = '2026-12-01';

insert into public.payments (business_id, worker_id, settlement_id, payment_date, amount, payment_type, payment_method) values
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c1', null, '2026-12-03', 500, 'advance', 'cash'),
  ('aaaaaaaa-0000-4000-8000-0000000000b1', 'aaaaaaaa-0000-4000-8000-0000000000c1', 'aaaaaaaa-0000-4000-8000-0000000000e1', '2026-12-07', 950, 'settlement', 'upi'),
  ('bbbbbbbb-0000-4000-8000-0000000000b1', 'bbbbbbbb-0000-4000-8000-0000000000c1', null, '2026-12-01', 300, 'advance', 'cash');
