# 2. The recipe list is cached, and refreshing it is best effort

Status: accepted

## Context

The homepage and search read every recipe. Querying Supabase on each visit is slow and counts against the free plan.

## Decision

- `getAllRecipes` in `lib/recipes.ts` is cached with the `recipes` tag and the `hours` profile. The homepage has no search, so it is built ahead of time. Search and tag lists live at `/search`.
- Saving or deleting a recipe calls `refreshRecipes` in `app/actions.ts`, which expires the tag.
- A failed refresh is ignored. The recipe is already saved, and the `hours` profile rebuilds the list within an hour. Edits made straight in Supabase are picked up the same way.
- The admin page reads straight from the database, so a save shows there at once.

## Consequences

After a failed refresh, the homepage can show old data for up to an hour.
