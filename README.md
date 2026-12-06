# Cooking With Cory

Recipe site with Instagram video players. Next.js on Vercel, Supabase for data, logins and photos.

## Setup

1. Create a Supabase project. Run `supabase/schema.sql` in its SQL editor.
   On an existing project, run any file in `supabase/migrations` that it doesn't have yet, oldest first.
2. In Supabase, open Authentication, then Sign In / Providers, and turn off "Allow new users to sign up".
   The database lets every signed-in user edit recipes, so this step is required.
3. In Authentication, then Users, add one user each for Cory and for you. Sign in uses an emailed link, so no password is needed.
4. Copy `.env.example` to `.env.local` and fill in the two values from the project's API settings.
5. In Authentication, then URL Configuration, add the site address plus `/admin` to Redirect URLs (local and deployed).
6. `npm run dev`, then open http://localhost:3000.

## Deploy

1. Push this folder to GitHub and import it in Vercel.
2. Add the two variables from `.env.example` in the Vercel project settings.
3. `vercel.json` schedules a daily call to `/api/keepalive`, which stops the free Supabase project from pausing.

## Using it

- "Sign in" is in the page footer. After sign in, "Admin" shows in the header and "Edit" shows on each recipe.
- The Admin page lists recipes that need a photo, tags or times, then every recipe in a table. Search it, filter it, sort it by a column name, star favorites, or select several recipes to tag, favorite or delete them together. "Add recipe" is at the top.
- Ingredients and directions take one item per line.
- The Instagram link is the post or reel URL from Instagram's Share menu. The post must be public.
- Saving a recipe with an Instagram link copies the video's thumbnail into storage. Cards and link previews use it when the recipe has no photo. Instagram has no supported way to get it, so if Instagram changes its embed page the save still works and the card shows the letter.
- Instagram's cover is often not the food, so the form can also take a cover from the video itself: choose the video file, slide to a shot of the dish, and tap Use this frame. Only that frame is uploaded, and it replaces the cover there was. Remove takes the cover away; Instagram's is fetched again only if the link changes. Photos still come first.

## Test

`npm test` checks the Instagram link parser, search, and the Admin page's lists.
