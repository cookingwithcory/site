import Link from "next/link";
import { RecipeGrid } from "@/components/RecipeGrid";
import { getAllRecipes } from "@/lib/recipes";
import type { Recipe } from "@/lib/supabase";

const RECENT_COUNT = 12;

// No search here, so the whole page is built ahead of time. Search and tag lists live at /search.
export default async function Home() {
  const recipes = await getAllRecipes();
  const favorites = recipes.filter((recipe) => recipe.favorite);
  return (
    <>
      <TagBar recipes={recipes} />
      <RecipeGrid title="Recent recipes" recipes={recipes.slice(0, RECENT_COUNT)} />
      {/* Hidden until Cory ticks "One of my favorites" on at least one recipe. */}
      {favorites.length > 0 && <RecipeGrid title="Cory's favorites" recipes={favorites} />}
    </>
  );
}

/** Every tag in use, most used first, each linking to the recipes with that tag. */
function TagBar({ recipes }: { recipes: Recipe[] }) {
  const counts = new Map<string, number>();
  for (const recipe of recipes) {
    for (const tag of recipe.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
  if (tags.length === 0) {
    return null;
  }
  return (
    <nav aria-label="Browse by tag" className="mb-10 flex flex-wrap gap-2">
      {tags.map((tag) => (
        <Link
          key={tag}
          href={`/search?tag=${encodeURIComponent(tag)}`}
          className="rounded-full border border-silver px-3 py-1 text-sm hover:bg-navy hover:text-white"
        >
          {tag}
        </Link>
      ))}
    </nav>
  );
}
