-- The real `requests` table predates this app's current code and is
-- missing 3 columns every page relies on (request/track/return/admin
-- pages all read or write borrower_name, borrower_email, department).
-- `reason` already exists but nothing currently writes to it — left as is.

alter table requests add column if not exists borrower_name text;
alter table requests add column if not exists borrower_email text;
alter table requests add column if not exists department text;
