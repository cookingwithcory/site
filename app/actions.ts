"use server";

import { updateTag } from "next/cache";
import { RECIPES_TAG } from "@/lib/recipes";

/** Called after a recipe is saved or deleted, so the homepage and search show the change on the next visit. */
export async function refreshRecipes(): Promise<void> {
  updateTag(RECIPES_TAG);
}
