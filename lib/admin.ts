import { coverPhoto } from "./photos.ts";
import { matchesSearch } from "./search.ts";
import type { Recipe } from "./supabase";

/** A gap in a recipe, with the words for the button that opens it for editing. */
export type Issue = { problem: string; fix: string };

type Checked = Pick<Recipe, "photos" | "video_thumbnail" | "instagram_url" | "tags" | "prep_minutes" | "cook_minutes">;

/** What a recipe is missing, most visible first. Empty when there is nothing to fix. */
export function recipeIssues(recipe: Checked): Issue[] {
  const issues: Issue[] = [];
  if (!coverPhoto(recipe)) {
    // why: saving the recipe again retries the Instagram still, so Edit is the fix either way.
    issues.push({
      problem: recipe.instagram_url ? "No photo, and the video still could not be fetched" : "No photo",
      fix: "Add photo",
    });
  }
  if (recipe.tags.length === 0) {
    issues.push({ problem: "No tags", fix: "Add tags" });
  }
  if (recipe.prep_minutes === null && recipe.cook_minutes === null) {
    issues.push({ problem: "No prep or cook time", fix: "Add times" });
  }
  return issues;
}

export type Cover = "Photo" | "Video still" | "Missing";

export function coverKind(recipe: Pick<Recipe, "photos" | "video_thumbnail">): Cover {
  if (recipe.photos.length > 0) {
    return "Photo";
  }
  return recipe.video_thumbnail ? "Video still" : "Missing";
}

export const FILTERS = ["All", "Favorites", "No photo", "No tags"] as const;
export type Filter = (typeof FILTERS)[number];

export type SortKey = "title" | "cover" | "favorite" | "created_at";
export type Sort = { key: SortKey; descending: boolean };

const COVER_ORDER: Record<Cover, number> = { Missing: 0, "Video still": 1, Photo: 2 };

/** The recipes the table shows: those matching the search text and filter, in the chosen order. */
export function visibleRecipes<T extends Recipe>(recipes: T[], search: string, filter: Filter, sort: Sort): T[] {
  const shown = recipes.filter(
    (recipe) =>
      (!search.trim() || matchesSearch(recipe, search)) &&
      (filter !== "Favorites" || recipe.favorite) &&
      (filter !== "No photo" || coverKind(recipe) === "Missing") &&
      (filter !== "No tags" || recipe.tags.length === 0),
  );
  const direction = sort.descending ? -1 : 1;
  return shown.sort((a, b) => {
    let order = 0;
    if (sort.key === "title") {
      order = a.title.localeCompare(b.title);
    } else if (sort.key === "cover") {
      order = COVER_ORDER[coverKind(a)] - COVER_ORDER[coverKind(b)];
    } else if (sort.key === "favorite") {
      order = Number(a.favorite) - Number(b.favorite);
    } else {
      order = a.created_at.localeCompare(b.created_at);
    }
    // why: ties keep a fixed order, so rows do not jump about after a save.
    return order * direction || a.title.localeCompare(b.title);
  });
}

/** The tags after adding one: lowercase like the recipe form saves them, and not repeated. */
export function withTag(tags: string[], tag: string): string[] {
  const clean = tag.trim().toLowerCase();
  return !clean || tags.includes(clean) ? tags : [...tags, clean];
}
