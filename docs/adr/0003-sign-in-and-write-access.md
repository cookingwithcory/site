# 3. Only users added in Supabase can sign in, and every signed-in user can write

Status: accepted

## Context

Two people edit recipes: Cory and the site's maintainer. A roles system is not worth building for two users.

## Decision

- The row level security policies in `supabase/schema.sql` let every signed-in user write recipes and upload photos.
- Public signups are turned off in Supabase Auth settings. The magic link sign in in `app/login/page.tsx` passes `shouldCreateUser: false`, so only users added in the Supabase dashboard get a link.
- UI checks such as `AdminLink` only hide controls. The database policies do the real access check.

## Consequences

Turning public signups back on would let anyone edit recipes. The README setup steps call this out.
