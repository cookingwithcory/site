/**
 * True when the search text is part of the title, any tag, or any ingredient line.
 * Tags are stored lowercase. Ingredients are optional so callers with only a title and tags still work.
 */
export function matchesSearch(
  recipe: { title: string; tags: string[]; ingredients?: string },
  text: string,
): boolean {
  const needle = text.trim().toLowerCase();
  return (
    recipe.title.toLowerCase().includes(needle) ||
    recipe.tags.some((tag) => tag.includes(needle)) ||
    (recipe.ingredients ?? "").toLowerCase().includes(needle)
  );
}
