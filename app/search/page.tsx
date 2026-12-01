import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { RecipeGrid } from "@/components/RecipeGrid";
import { getAllRecipes } from "@/lib/recipes";
import { matchesSearch } from "@/lib/search";

export const metadata: Metadata = {
  title: "Search | Cooking With Cory",
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<p>Searching…</p>}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q, tag } = await searchParams;
  const search = typeof q === "string" ? q.trim() : "";
  const tagName = typeof tag === "string" ? tag : "";
  if (!search && !tagName) {
    redirect("/");
  }
  const recipes = (await getAllRecipes()).filter(
    (recipe) => (!tagName || recipe.tags.includes(tagName)) && (!search || matchesSearch(recipe, search)),
  );
  return <RecipeGrid title={`${recipes.length} found for "${search || tagName}"`} recipes={recipes} />;
}
