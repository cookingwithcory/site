"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { refreshRecipes } from "@/app/actions";
import { coverKind, FILTERS, recipeIssues, visibleRecipes, withTag, type Filter, type Sort, type SortKey } from "@/lib/admin";
import { coverPhoto } from "@/lib/photos";
import { supabase, type Recipe } from "@/lib/supabase";
import { useSignedIn } from "@/lib/useSignedIn";

/** How many recipes "Needs attention" lists before "Show all". */
const ATTENTION_COUNT = 5;

const smallButton = "rounded-lg border border-navy bg-white px-3 py-2 font-semibold text-navy hover:bg-navy hover:text-white disabled:opacity-50";

function addedOn(createdAt: string): string {
  const date = new Date(createdAt);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

/** The homepage and search are cached; a failure here only delays them, see refreshHomepage in RecipeForm. */
async function refreshHomepage(): Promise<void> {
  try {
    await refreshRecipes();
  } catch {
    // The homepage catches up on its own within an hour.
  }
}

/** The admin home: recipes that need work, then every recipe in a table to search, sort and change. */
export function AdminRecipes() {
  const router = useRouter();
  const signedIn = useSignedIn();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<Sort>({ key: "created_at", descending: true });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showAllAttention, setShowAllAttention] = useState(false);

  useEffect(() => {
    if (signedIn === false) {
      router.replace("/login");
    }
    if (!signedIn) {
      return;
    }
    // Straight from the database, not the cached list, so a save shows here at once.
    supabase
      .from("recipes")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error: loadError }) => {
        if (loadError) {
          setError(loadError.message);
        } else {
          setRecipes(data as Recipe[]);
        }
      });
  }, [signedIn, router]);

  if (!recipes) {
    return error ? <p role="alert" className="text-red-700">{error}</p> : <p>Loading recipes…</p>;
  }

  const needsWork = recipes.map((recipe) => ({ recipe, issues: recipeIssues(recipe) })).filter(({ issues }) => issues.length > 0);
  const attention = showAllAttention ? needsWork : needsWork.slice(0, ATTENTION_COUNT);
  const shown = visibleRecipes(recipes, search, filter, sort);
  // Bulk actions reach only rows on screen, so a hidden recipe is never changed by surprise.
  const picked = shown.filter((recipe) => selected.has(recipe.id));
  const allPicked = shown.length > 0 && picked.length === shown.length;

  function toggle(id: string): void {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelected(next);
  }

  function sortBy(key: SortKey): void {
    // Newest, favorites and photos first on the first click; A to Z for titles.
    setSort(sort.key === key ? { key, descending: !sort.descending } : { key, descending: key !== "title" });
  }

  /** Saves changes to some recipes, then shows them in the table. Each change is a column update. */
  async function change(updates: { id: string; values: Partial<Recipe> }[]): Promise<boolean> {
    setBusy(true);
    setError("");
    const results = await Promise.all(
      updates.map(({ id, values }) => supabase.from("recipes").update(values).eq("id", id)),
    );
    const failed = results.find((result) => result.error);
    // Some may have saved even if one failed, so show what each row holds now.
    const saved = new Map(updates.filter((_, index) => !results[index].error).map(({ id, values }) => [id, values]));
    setRecipes((current) => current!.map((recipe) => (saved.has(recipe.id) ? { ...recipe, ...saved.get(recipe.id) } : recipe)));
    if (failed?.error) {
      setError(failed.error.message);
    }
    await refreshHomepage();
    setBusy(false);
    return !failed;
  }

  async function addTag(): Promise<void> {
    const tag = window.prompt(`Tag to add to ${picked.length === 1 ? picked[0].title : `${picked.length} recipes`}:`);
    if (!tag?.trim()) {
      return;
    }
    await change(picked.map((recipe) => ({ id: recipe.id, values: { tags: withTag(recipe.tags, tag) } })));
  }

  async function setFavorite(favorite: boolean): Promise<void> {
    await change(picked.map((recipe) => ({ id: recipe.id, values: { favorite } })));
  }

  async function remove(): Promise<void> {
    const names = picked.length === 1 ? `"${picked[0].title}"` : `${picked.length} recipes`;
    if (!window.confirm(`Delete ${names}? This cannot be undone.`)) {
      return;
    }
    setBusy(true);
    setError("");
    // shortcut: photo files stay in storage after a delete, clean the bucket if it nears 1 GB
    const ids = picked.map((recipe) => recipe.id);
    const { error: deleteError } = await supabase.from("recipes").delete().in("id", ids);
    if (deleteError) {
      setError(deleteError.message);
    } else {
      setRecipes(recipes!.filter((recipe) => !ids.includes(recipe.id)));
      setSelected(new Set());
      await refreshHomepage();
    }
    setBusy(false);
  }

  const allFavorites = picked.length > 0 && picked.every((recipe) => recipe.favorite);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="flex-1 font-display text-4xl font-bold uppercase tracking-wide">
          All recipes <span className="text-2xl text-navy/70">({recipes.length})</span>
        </h1>
        <Link href="/admin/new" className="button inline-flex items-center gap-2">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 accent-navy" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add recipe
        </Link>
      </div>

      {needsWork.length > 0 && (
        <section>
          <h2 className="heading mb-4">Needs attention</h2>
          <ul className="space-y-3">
            {attention.map(({ recipe, issues }) => (
              <li key={recipe.id} className="flex items-center gap-4 rounded-xl border border-silver px-4 py-3">
                <Thumbnail recipe={recipe} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{recipe.title}</p>
                  <p className="text-navy/70">{issues.map((issue) => issue.problem).join(" · ")}</p>
                </div>
                <Link href={`/admin/${recipe.id}`} className={`${smallButton} whitespace-nowrap`}>
                  {issues[0].fix}
                </Link>
              </li>
            ))}
          </ul>
          {needsWork.length > ATTENTION_COUNT && (
            <button type="button" onClick={() => setShowAllAttention(!showAllAttention)} className="mt-3 font-semibold underline">
              {showAllAttention ? "Show fewer" : `Show all ${needsWork.length}`}
            </button>
          )}
        </section>
      )}

      <section className="space-y-4">
        <h2 className="heading">Recipes</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-64 flex-1 font-semibold">
            Find a recipe
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Title, ingredient or tag"
              className="field font-normal"
            />
          </label>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {FILTERS.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
                className={`rounded-full border border-navy px-4 py-2.5 font-semibold ${filter === name ? "bg-navy text-white" : "bg-white text-navy hover:bg-navy/10"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {picked.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg bg-silver/30 px-4 py-3">
            <span className="font-semibold">{picked.length} selected</span>
            <button type="button" disabled={busy} onClick={addTag} className={smallButton}>Add tag</button>
            <button type="button" disabled={busy} onClick={() => setFavorite(!allFavorites)} className={smallButton}>
              {allFavorites ? "Remove from favorites" : "Mark favorite"}
            </button>
            <button type="button" disabled={busy} onClick={remove} className="rounded-lg border border-red-700 bg-white px-3 py-2 font-semibold text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-50">
              Delete
            </button>
            <button type="button" onClick={() => setSelected(new Set())} className="ml-auto underline">Clear</button>
          </div>
        )}
        {error && <p role="alert" className="text-red-700">{error}</p>}

        <div className="overflow-x-auto rounded-xl border border-silver">
          <table className="w-full min-w-[760px] border-collapse">
            <thead className="text-left text-sm uppercase tracking-wide text-navy/70">
              <tr className="border-b border-silver">
                <th className="w-12 p-3">
                  <input
                    type="checkbox"
                    aria-label="Select all shown"
                    checked={allPicked}
                    onChange={() => setSelected(allPicked ? new Set() : new Set(shown.map((recipe) => recipe.id)))}
                    className="h-5 w-5 accent-navy"
                  />
                </th>
                <SortHeader label="Recipe" sortKey="title" sort={sort} onSort={sortBy} />
                <th className="p-3 font-semibold">Tags</th>
                <SortHeader label="Cover" sortKey="cover" sort={sort} onSort={sortBy} />
                <SortHeader label="Favorite" sortKey="favorite" sort={sort} onSort={sortBy} />
                <SortHeader label="Added" sortKey="created_at" sort={sort} onSort={sortBy} />
                <th className="p-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((recipe) => (
                <tr key={recipe.id} className="border-b border-silver last:border-b-0">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${recipe.title}`}
                      checked={selected.has(recipe.id)}
                      onChange={() => toggle(recipe.id)}
                      className="h-5 w-5 accent-navy"
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <Thumbnail recipe={recipe} />
                      <span className="font-semibold">{recipe.title}</span>
                    </div>
                  </td>
                  <td className="p-3 text-sm text-navy/70">{recipe.tags.join(" · ") || "None"}</td>
                  <td className="p-3 text-sm">{coverKind(recipe)}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      disabled={busy}
                      aria-pressed={recipe.favorite}
                      aria-label={`Favorite ${recipe.title}`}
                      onClick={() => change([{ id: recipe.id, values: { favorite: !recipe.favorite } }])}
                      className="rounded-lg p-2.5 hover:bg-navy/10 disabled:opacity-50"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill={recipe.favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                        <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z" />
                      </svg>
                    </button>
                  </td>
                  <td className="whitespace-nowrap p-3 text-sm text-navy/70">{addedOn(recipe.created_at)}</td>
                  <td className="whitespace-nowrap p-3">
                    <Link href={`/admin/${recipe.id}`} className="mr-4 font-semibold underline">Edit</Link>
                    <Link href={`/recipes/${recipe.id}`} className="font-semibold underline">View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && <p className="p-4 text-navy/70">No recipes match.</p>}
        </div>
        <p className="text-sm text-navy/70">
          Showing {shown.length} of {recipes.length}. Select column names to sort.
        </p>
      </section>
    </div>
  );
}

function Thumbnail({ recipe }: { recipe: Recipe }) {
  const cover = coverPhoto(recipe);
  return cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={cover} alt="" loading="lazy" className="h-10 w-14 flex-none rounded-md object-cover" />
  ) : (
    <div aria-hidden className="flex h-10 w-14 flex-none items-center justify-center rounded-md bg-silver/30 font-display text-xl">
      {recipe.title.charAt(0)}
    </div>
  );
}

function SortHeader({ label, sortKey, sort, onSort }: { label: string; sortKey: SortKey; sort: Sort; onSort: (key: SortKey) => void }) {
  const active = sort.key === sortKey;
  return (
    <th className="p-3" aria-sort={active ? (sort.descending ? "descending" : "ascending") : undefined}>
      <button type="button" onClick={() => onSort(sortKey)} className="inline-flex items-center gap-1 font-semibold uppercase tracking-wide hover:text-navy">
        {label}
        <span aria-hidden className={active ? "" : "invisible"}>{sort.descending ? "↓" : "↑"}</span>
      </button>
    </th>
  );
}
