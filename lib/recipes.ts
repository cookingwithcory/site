import { cacheLife, cacheTag } from "next/cache";
import { supabase, type Recipe } from "@/lib/supabase";

/** Tag on every cached recipe list. Saving or deleting a recipe expires it, see app/actions.ts. */
export const RECIPES_TAG = "recipes";

/**
 * Every recipe, newest first. Cached so the homepage is built ahead of time and search skips the database.
 * The hours profile also picks up edits made straight in Supabase.
 */
export async function getAllRecipes(): Promise<Recipe[]> {
  "use cache";
  cacheTag(RECIPES_TAG);
  cacheLife("hours");
  // shortcut: loads every recipe and searches in code, move search to SQL and add paging past a few hundred recipes
  const { data, error } = await supabase.from("recipes").select("*").order("created_at", { ascending: false });
  if (error) {
    throw new Error(error.message);
  }
  return data as Recipe[];
}
