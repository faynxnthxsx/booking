// Single source of truth for "is this user an admin" across proxy.ts (edge
// middleware), lib/admin.ts (route handlers), Navbar.tsx and check-role/page.tsx
// (client components). Pure function, no server-only APIs, so it works in all
// of those runtimes. The Postgres `is_admin()` function in supabase_rls.sql is
// a separate, unavoidable copy of this same rule at the database layer.
const ADMIN_EMAILS = ['fay123nani@gmail.com', 'non0987654321nani@gmail.com'];

export function isAdminUser(user: { email?: string | null; user_metadata?: { role?: string } } | null | undefined): boolean {
  if (!user) return false;
  return user.user_metadata?.role === 'ADMIN' || ADMIN_EMAILS.includes(user.email ?? '');
}
