-- Tighten UPDATE on `equipment` and `requests`.
--
-- The two policies below (from supabase_rls.sql) only check "are you
-- logged in", not who you are or which columns you're touching:
--
--   equipment_update_authenticated: using (auth.uid() is not null)
--   requests_update_authenticated:  using (auth.uid() is not null)
--
-- That means ANY logged-in user can open the browser console on any page
-- and run e.g. `supabase.from('requests').update({status:'APPROVED'})`
-- on someone else's (or their own pending) request, bypassing the
-- admin-only check in app/api/admin/requests/route.ts entirely — or
-- rewrite any equipment's title/status the same way, bypassing the
-- admin-only check in app/api/equipment/route.ts. The app-layer checks
-- only protect the routes that call them; they don't protect the table.
--
-- This file adds BEFORE UPDATE triggers (on top of the existing policies,
-- doesn't touch them) that allow non-admins exactly one thing each — the
-- one the return-equipment flow actually needs — and reject everything
-- else at the database level, no matter which client makes the call.
-- Run once in Supabase Dashboard -> SQL Editor, after supabase_rls.sql.

-- requests: non-admins may only flip their OWN request from
-- APPROVED -> RETURNED. No other column may change, and admins are
-- unaffected (approve/reject still happens via the admin-only API route).
create or replace function requests_update_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if is_admin() then
    return new;
  end if;

  if old.user_id is distinct from auth.uid() then
    raise exception 'Not your request';
  end if;

  if old.status <> 'APPROVED' or new.status <> 'RETURNED' then
    raise exception 'Only an APPROVED -> RETURNED transition is allowed';
  end if;

  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.equipment_id is distinct from old.equipment_id
     or new.borrower_name is distinct from old.borrower_name
     or new.borrower_email is distinct from old.borrower_email
     or new.department is distinct from old.department
     or new.borrow_date is distinct from old.borrow_date
     or new.return_date is distinct from old.return_date
     or new.created_at is distinct from old.created_at then
    raise exception 'Only status may change';
  end if;

  return new;
end;
$$;

drop trigger if exists requests_update_guard_trigger on requests;
create trigger requests_update_guard_trigger
  before update on requests
  for each row execute function requests_update_guard();

-- equipment: non-admins may only flip status -> AVAILABLE, and only on
-- equipment they currently hold via an APPROVED request (same flow, the
-- other half of "returning" it). No other column may change.
create or replace function equipment_update_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if is_admin() then
    return new;
  end if;

  if new.status <> 'AVAILABLE' then
    raise exception 'Only admins can set this status';
  end if;

  if not exists (
    select 1 from requests
    where equipment_id = old.id
      and user_id = auth.uid()
      and status = 'APPROVED'
  ) then
    raise exception 'No approved request for this equipment';
  end if;

  if new.title is distinct from old.title
     or new.description is distinct from old.description
     or new.category is distinct from old.category
     or new.image_url is distinct from old.image_url
     or new.max_days is distinct from old.max_days then
    raise exception 'Only status may change';
  end if;

  return new;
end;
$$;

drop trigger if exists equipment_update_guard_trigger on equipment;
create trigger equipment_update_guard_trigger
  before update on equipment
  for each row execute function equipment_update_guard();
