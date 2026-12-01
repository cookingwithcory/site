-- Still from each recipe's Instagram video, copied into the photos bucket when the recipe is saved.
-- Cards and link previews use it when the recipe has no uploaded photo.
-- Run once in the Supabase SQL editor (or `supabase db push`) before deploying the code that writes it.
alter table recipes add column if not exists video_thumbnail text;
