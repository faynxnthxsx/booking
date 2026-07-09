-- Close the open-write hole: right now anyone with the public anon key
-- (visible in any browser's dev tools / network tab) can INSERT, UPDATE,
-- or DELETE any row in these 3 tables directly via the Supabase REST API,
-- with no login at all. Run this once in Supabase Dashboard -> SQL Editor.
--
-- Design notes (read before running — this changes who can write what):
--   * SELECT stays public on all 3 tables. Nothing in the app currently
--     relies on hiding reads (equipment list and the track-by-name lookup
--     are both used by logged-out visitors today) and none of the data is
--     highly sensitive, so this fix targets writes without changing any
--     existing page's behavior.
--   * "Admin" here means the same check used everywhere else in the app:
--     user_metadata.role = 'ADMIN', or one of the two allowlisted emails.
--   * equipment/requests UPDATE is left at "any logged-in user" rather
--     than admin-only, because the return-equipment flow
--     (app/api/requests/[id]/return/route.ts) lets any logged-in user
--     mark a borrow as returned — not just admins. Approve/reject on
--     requests is already double-checked at the application layer
--     (app/api/admin/requests/route.ts returns 403 for non-admins), so
--     this DB-level rule just needs to keep anonymous strangers out.

alter table equipment enable row level security;
alter table requests enable row level security;
alter table departments enable row level security;

create or replace function is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN'
    or auth.email() in ('fay123nani@gmail.com', 'non0987654321nani@gmail.com'),
    false
  );
$$;

-- equipment ---------------------------------------------------------------
create policy "equipment_select_public" on equipment
  for select using (true);

create policy "equipment_insert_admin" on equipment
  for insert with check (is_admin());

create policy "equipment_update_authenticated" on equipment
  for update using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "equipment_delete_admin" on equipment
  for delete using (is_admin());

-- requests ------------------------------------------------------------------
create policy "requests_select_public" on requests
  for select using (true);

create policy "requests_insert_self" on requests
  for insert with check (auth.uid() is not null and auth.uid() = user_id);

create policy "requests_update_authenticated" on requests
  for update using (auth.uid() is not null) with check (auth.uid() is not null);

create policy "requests_delete_admin" on requests
  for delete using (is_admin());

-- departments -----------------------------------------------------------
create policy "departments_select_public" on departments
  for select using (true);

create policy "departments_insert_admin" on departments
  for insert with check (is_admin());

create policy "departments_update_admin" on departments
  for update using (is_admin()) with check (is_admin());

create policy "departments_delete_admin" on departments
  for delete using (is_admin());
