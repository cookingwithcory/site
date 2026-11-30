import Link from "next/link";
import { Suspense } from "react";
import { matchesSearch } from "@/lib/search";
import { supabase, type Recipe } from "@/lib/supabase";

const RECENT_COUNT = 12;

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<p>Loading recipes…</p>}>
      <Recipes searchParams={searchParams} />
    </Suspense>
  );
}

async function Recipes({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { q, tag } = await searchParams;
  // shortcut: loads every recipe and searches in code, move search to SQL and add paging past a few hundred recipes
  let query = supabase.from("recipes").select("*").order("created_at", { ascending: false });
  if (typeof tag === "string" && tag) {
    query = query.contains("tags", [tag]);
  }
  const { data, error } = await query;
  if (error) {
    throw new Error(error.message);
  }
  const search = typeof q === "string" ? q : "";
  const recipes = (data as Recipe[]).filter((recipe) => !search || matchesSearch(recipe, search));

  if (q || tag) {
    return <Section title={`${recipes.length} found for "${q || tag}"`} recipes={recipes} />;
  }
  const favorites = recipes.filter((recipe) => recipe.favorite);
  return (
    <>
      <TagBar recipes={recipes} />
      <Section title="Recent recipes" recipes={recipes.slice(0, RECENT_COUNT)} />
      {/* Hidden until Cory ticks "One of my favorites" on at least one recipe. */}
      {favorites.length > 0 && <Section title="Cory's favorites" recipes={favorites} />}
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
          href={`/?tag=${encodeURIComponent(tag)}`}
          className="rounded-full border border-silver px-3 py-1 text-sm hover:bg-navy hover:text-white"
        >
          {tag}
        </Link>
      ))}
    </nav>
  );
}

function Section({ title, recipes }: { title: string; recipes: Recipe[] }) {
  return (
    <section className="mb-12">
      <h2 className="heading mb-5">{title}</h2>
      {recipes.length === 0 && <p className="text-navy/70">No recipes here yet.</p>}
      <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            <Link
              href={`/recipes/${recipe.id}`}
              className="block overflow-hidden rounded-xl border border-silver bg-white transition hover:-translate-y-1 hover:shadow-lg"
            >
              {recipe.photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={recipe.photos[0]} alt="" loading="lazy" className="aspect-4/3 w-full object-cover" />
              ) : (
                <div aria-hidden className="flex aspect-4/3 w-full items-center justify-center bg-silver/30 font-display text-6xl">
                  {recipe.title.charAt(0)}
                </div>
              )}
              <div className="border-t border-silver p-4">
                <p className="font-display text-xl font-bold">{recipe.title}</p>
                {recipe.tags.length > 0 && (
                  <p className="mt-1 text-sm uppercase tracking-wide text-navy/70">{recipe.tags.join(" · ")}</p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
