import type { Recipe } from "./supabase";

/**
 * The picture for cards and link previews: the first uploaded photo, else the Instagram video's still.
 * Null shows the letter placeholder.
 */
export function coverPhoto(recipe: Pick<Recipe, "photos" | "video_thumbnail">): string | null {
  // video_thumbnail is undefined until the column is added in Supabase.
  return recipe.photos[0] ?? recipe.video_thumbnail ?? null;
}
