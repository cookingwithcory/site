import assert from "node:assert/strict";
import test from "node:test";
import { jsonLd, recipeSchema } from "./recipeSchema.ts";

const recipe = {
  id: "1",
  title: "Lobster Rolls",
  description: "Summer in a bun.",
  ingredients: "1 lb lobster meat\n\n 4 split-top buns ",
  steps: "Chop the lobster.\nToast the buns.",
  prep_minutes: 15,
  cook_minutes: 5,
  servings: "4",
  tags: ["seafood", "dinner"],
  instagram_url: "https://www.instagram.com/reel/abc123/",
  photos: ["https://example.com/a.jpg"],
  video_thumbnail: "https://example.com/still.jpg",
  favorite: false,
  created_at: "2026-11-12T00:00:00Z",
};

test("recipeSchema", () => {
  const schema = recipeSchema(recipe, "https://site.test/recipes/1", "https://www.instagram.com/reel/abc123/embed");
  assert.equal(schema["@type"], "Recipe");
  assert.equal(schema.prepTime, "PT15M");
  assert.equal(schema.totalTime, "PT20M");
  assert.deepEqual(schema.recipeIngredient, ["1 lb lobster meat", "4 split-top buns"]);
  assert.equal(schema.recipeInstructions[1].text, "Toast the buns.");
  assert.equal(schema.video.thumbnailUrl, "https://example.com/a.jpg");
});

test("recipeSchema falls back to the video still", () => {
  const schema = recipeSchema({ ...recipe, photos: [] }, "u", "e");
  assert.deepEqual(schema.image, ["https://example.com/still.jpg"]);
  assert.equal(schema.video.thumbnailUrl, "https://example.com/still.jpg");
});

test("recipeSchema leaves out missing times and the video without a photo", () => {
  const schema = recipeSchema({ ...recipe, prep_minutes: null, cook_minutes: null, photos: [], video_thumbnail: null }, "u", "e");
  assert.equal(schema.totalTime, undefined);
  assert.equal(schema.image, undefined);
  assert.equal(schema.video, undefined);
});

test("jsonLd escapes a closing script tag", () => {
  assert.ok(!jsonLd({ name: "</script><b>" }).includes("</script>"));
});
