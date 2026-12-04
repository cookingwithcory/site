import type { Recipe } from "./supabase";

/**
 * The picture for cards and link previews: the first uploaded photo, else the Instagram video's still.
 * Null shows the letter placeholder.
 */
export function coverPhoto(recipe: Pick<Recipe, "photos" | "video_thumbnail">): string | null {
  // video_thumbnail is undefined until the column is added in Supabase.
  return recipe.photos[0] ?? recipe.video_thumbnail ?? null;
}

/**
 * The part of a width × height frame that a 4:3 card shows with object-cover at the given vertical position
 * (0 top, 100 bottom), matching CSS object-position so the picker preview and the saved image agree.
 */
export function coverCrop(width: number, height: number, verticalPercent: number) {
  const cropWidth = Math.min(width, (height * 4) / 3);
  const cropHeight = Math.min(height, (width * 3) / 4);
  return {
    x: (width - cropWidth) / 2,
    y: ((height - cropHeight) * verticalPercent) / 100,
    width: cropWidth,
    height: cropHeight,
  };
}
