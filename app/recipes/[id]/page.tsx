import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLink } from "@/components/AdminLink";
import { CookMode } from "@/components/CookMode";
import { PrintButton } from "@/components/PrintButton";
import { ShareButton } from "@/components/ShareButton";
import { instagramEmbedUrl } from "@/lib/instagram";
import { coverPhoto } from "@/lib/photos";
import { jsonLd, recipeSchema } from "@/lib/recipeSchema";
import { supabase, type Recipe } from "@/lib/supabase";

/** Title, description and first photo (or the video still) for link previews in texts, Facebook and other apps. */
export async function generateMetadata({ params }: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { data } = await supabase.from("recipes").select("*").eq("id", id).maybeSingle();
  if (!data) {
    return {};
  }
  // All columns, so this still works before video_thumbnail is added in Supabase.
  const recipe = data as Recipe;
  const description = recipe.description ?? `${recipe.title}, a recipe from Cooking With Cory`;
  const cover = coverPhoto(recipe);
  const images = cover ? [{ url: cover, alt: recipe.title }] : undefined;
  return {
    title: `${recipe.title} | Cooking With Cory`,
    description,
    openGraph: {
      type: "article",
      siteName: "Cooking With Cory",
      title: recipe.title,
      description,
      url: `/recipes/${id}`,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: recipe.title,
      description,
      images: images?.map((image) => image.url),
    },
  };
}

export default function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  return (
    <Suspense fallback={<p>Loading recipe…</p>}>
      <RecipeView params={params} />
    </Suspense>
  );
}

// Vercel sets this to the production domain. Search engines want full addresses in recipe data.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

function lines(text: string): string[] {
  return text.split("\n").map((line) => line.trim()).filter(Boolean);
}

async function RecipeView({ params }: Pick<PageProps<"/recipes/[id]">, "params">) {
  const { id } = await params;
  // A malformed id returns an error from Postgres, which is also a missing page.
  const { data } = await supabase.from("recipes").select("*").eq("id", id).maybeSingle();
  if (!data) {
    notFound();
  }
  const recipe = data as Recipe;
  const embedUrl = recipe.instagram_url ? instagramEmbedUrl(recipe.instagram_url) : null;
  const facts = [
    recipe.prep_minutes !== null && `Prep ${recipe.prep_minutes} min`,
    recipe.cook_minutes !== null && `Cook ${recipe.cook_minutes} min`,
    recipe.servings && `Serves ${recipe.servings}`,
  ].filter(Boolean);

  return (
    <article className="text-lg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(recipeSchema(recipe, `${siteUrl}/recipes/${recipe.id}`, embedUrl)) }}
      />
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">{recipe.title}</h1>
        <div className="flex gap-4 print:hidden">
          <ShareButton title={recipe.title} />
          <PrintButton />
          <AdminLink href={`/admin/${recipe.id}`}>Edit</AdminLink>
        </div>
      </div>
      {recipe.description && (
        <>
          <p className="mt-4 text-xl text-navy/80">{recipe.description}</p>
          <a href="#recipe" className="button mt-5 inline-block print:hidden">
            Jump to recipe
          </a>
        </>
      )}
      {facts.length > 0 && (
        <p className="mt-6 border-y border-silver py-3 text-sm font-semibold uppercase tracking-widest">
          {facts.join("  ·  ")}
        </p>
      )}
      <p className="mt-4 flex flex-wrap gap-2 print:hidden">
        {recipe.tags.map((tag) => (
          <Link
            key={tag}
            href={`/search?tag=${encodeURIComponent(tag)}`}
            className="rounded-full border border-silver px-3 py-1 text-sm hover:bg-navy hover:text-white"
          >
            {tag}
          </Link>
        ))}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 print:hidden">
        {recipe.photos.map((photo) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={photo} src={photo} alt={recipe.title} className="w-full rounded-xl border border-silver" />
        ))}
      </div>

      {/* Jump to recipe lands here, so the Cook mode button is right at hand. */}
      <div id="recipe" className="mt-10 scroll-mt-6 print:hidden">
        <CookMode title={recipe.title} ingredients={lines(recipe.ingredients)} steps={lines(recipe.steps)} />
      </div>

      <div className="mt-8 grid gap-10 md:grid-cols-3 print:mt-6 print:block">
        <section className="self-start rounded-xl bg-silver/25 p-6 print:bg-transparent print:p-0">
          <h2 className="font-display text-2xl font-bold">Ingredients</h2>
          <ul className="mt-4 space-y-2">
            {lines(recipe.ingredients).map((line, index) => (
              <li key={index} className="border-b border-silver pb-2 last:border-0">{line}</li>
            ))}
          </ul>
        </section>

        <section className="md:col-span-2 print:mt-6">
          <h2 className="heading">Directions</h2>
          <ol className="mt-4 space-y-5">
            {lines(recipe.steps).map((line, index) => (
              <li key={index} className="flex gap-4">
                <span aria-hidden className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-navy font-semibold text-white print:border print:border-navy print:bg-transparent print:text-navy">
                  {index + 1}
                </span>
                <span className="pt-1">{line}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {embedUrl && (
        <section className="mt-12 print:hidden">
          <h2 className="heading">Watch Cory make it</h2>
          <iframe
            src={embedUrl}
            title={`${recipe.title} video on Instagram`}
            loading="lazy"
            allowFullScreen
            className="mx-auto mt-5 h-[720px] w-full max-w-md rounded-xl border border-silver bg-white"
          />
        </section>
      )}
    </article>
  );
}
