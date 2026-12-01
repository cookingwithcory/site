import Link from "next/link";
import { coverPhoto } from "@/lib/photos";
import type { Recipe } from "@/lib/supabase";

export function RecipeGrid({ title, recipes }: { title: string; recipes: Recipe[] }) {
  return (
      <section className="mb-12">
        <h2 className="heading mb-5">{title}</h2>
        {recipes.length === 0 && <p className="text-navy/70">No recipes here yet.</p>}
        <ul className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {recipes.map((recipe) => {
            const cover = coverPhoto(recipe);
          return (
            <li key={recipe.id}>
              <Link
                href={`/recipes/${recipe.id}`}
                className="block overflow-hidden rounded-xl border border-silver bg-white transition hover:-translate-y-1 hover:shadow-lg"
              >
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" loading="lazy" className="aspect-4/3 w-full object-cover" />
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
          );
        })}
      </ul>
    </section>
  );
}
