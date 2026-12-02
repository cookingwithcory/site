import type { Recipe } from "./supabase";

function lines(text: string): string[] {
  return text.split("\n").map((line) => line.trim()).filter(Boolean);
}

function duration(minutes: number | null): string | undefined {
  return minutes === null ? undefined : `PT${minutes}M`;
}

/**
 * schema.org Recipe data, so search engines can show the photo, times and ingredients.
 * Pass the recipe page's full address and the Instagram player address when there is one.
 */
export function recipeSchema(recipe: Recipe, pageUrl: string, embedUrl: string | null): Record<string, unknown> {
  const totalMinutes =
    recipe.prep_minutes !== null || recipe.cook_minutes !== null
      ? (recipe.prep_minutes ?? 0) + (recipe.cook_minutes ?? 0)
      : null;
  // Same rule as coverPhoto in lib/photos.ts, written out so the node tests can load this file.
  const cover = recipe.photos[0] ?? recipe.video_thumbnail ?? null;
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    url: pageUrl,
    description: recipe.description ?? undefined,
    image: recipe.photos.length > 0 ? recipe.photos : cover ? [cover] : undefined,
    author: { "@type": "Person", name: "Cory" },
    datePublished: recipe.created_at,
    prepTime: duration(recipe.prep_minutes),
    cookTime: duration(recipe.cook_minutes),
    totalTime: duration(totalMinutes),
    recipeYield: recipe.servings ?? undefined,
    keywords: recipe.tags.length > 0 ? recipe.tags.join(", ") : undefined,
    recipeIngredient: lines(recipe.ingredients),
    recipeInstructions: lines(recipe.steps).map((text, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      text,
    })),
  };
  // Google needs a thumbnail for a video, so the video is listed only for recipes with a photo or video still.
  if (embedUrl && recipe.instagram_url && cover) {
    schema.video = {
      "@type": "VideoObject",
      name: recipe.title,
      description: recipe.description ?? `Cory makes ${recipe.title}`,
      thumbnailUrl: cover,
      uploadDate: recipe.created_at,
      embedUrl,
      contentUrl: recipe.instagram_url,
    };
  }
  return schema;
}

/** JSON for a script tag, with "<" escaped so recipe text can never close the tag. */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
