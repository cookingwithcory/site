import assert from "node:assert/strict";
import test from "node:test";
import { coverKind, recipeIssues, visibleRecipes, withTag } from "./admin.ts";

function recipe(overrides) {
  return {
    id: overrides.title,
    title: "Untitled",
    description: null,
    ingredients: "",
    steps: "",
    prep_minutes: 10,
    cook_minutes: 20,
    servings: null,
    tags: ["dinner"],
    instagram_url: null,
    photos: ["photo.jpg"],
    video_thumbnail: null,
    favorite: false,
    created_at: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

test("recipeIssues is empty for a complete recipe", () => {
  assert.deepEqual(recipeIssues(recipe({})), []);
});

test("recipeIssues lists every gap, photo first", () => {
  const issues = recipeIssues(recipe({ photos: [], tags: [], prep_minutes: null, cook_minutes: null }));
  assert.deepEqual(
    issues.map((issue) => issue.problem),
    ["No photo", "No tags", "No prep or cook time"],
  );
});

test("recipeIssues says when the Instagram still is missing", () => {
  const [issue] = recipeIssues(recipe({ photos: [], instagram_url: "https://www.instagram.com/reel/abc/" }));
  assert.equal(issue.problem, "No photo, and the video still could not be fetched");
});

test("recipeIssues accepts a video still or one of the times", () => {
  assert.deepEqual(recipeIssues(recipe({ photos: [], video_thumbnail: "still.jpg", prep_minutes: null })), []);
});

test("coverKind", () => {
  assert.equal(coverKind(recipe({})), "Photo");
  assert.equal(coverKind(recipe({ photos: [], video_thumbnail: "still.jpg" })), "Video still");
  assert.equal(coverKind(recipe({ photos: [] })), "Missing");
});

test("visibleRecipes filters and searches", () => {
  const recipes = [
    recipe({ title: "Smash Burgers", photos: [], tags: ["beef"] }),
    recipe({ title: "Lemon Pasta", tags: [], favorite: true }),
    recipe({ title: "Chili Eggs" }),
  ];
  const byTitle = { key: "title", descending: false };
  const titles = (list) => list.map((r) => r.title);
  assert.deepEqual(titles(visibleRecipes(recipes, "", "All", byTitle)), ["Chili Eggs", "Lemon Pasta", "Smash Burgers"]);
  assert.deepEqual(titles(visibleRecipes(recipes, "", "Favorites", byTitle)), ["Lemon Pasta"]);
  assert.deepEqual(titles(visibleRecipes(recipes, "", "No photo", byTitle)), ["Smash Burgers"]);
  assert.deepEqual(titles(visibleRecipes(recipes, "", "No tags", byTitle)), ["Lemon Pasta"]);
  assert.deepEqual(titles(visibleRecipes(recipes, "beef", "All", byTitle)), ["Smash Burgers"]);
  assert.deepEqual(titles(visibleRecipes(recipes, "  ", "All", byTitle)).length, 3);
});

test("visibleRecipes sorts, breaking ties by title", () => {
  const recipes = [
    recipe({ title: "B", created_at: "2026-11-02T00:00:00Z" }),
    recipe({ title: "C", created_at: "2026-11-01T00:00:00Z" }),
    recipe({ title: "A", created_at: "2026-11-02T00:00:00Z" }),
  ];
  const titles = (sort) => visibleRecipes(recipes, "", "All", sort).map((r) => r.title);
  assert.deepEqual(titles({ key: "created_at", descending: true }), ["A", "B", "C"]);
  assert.deepEqual(titles({ key: "created_at", descending: false }), ["C", "A", "B"]);
  assert.deepEqual(titles({ key: "title", descending: true }), ["C", "B", "A"]);
});

test("visibleRecipes leaves the list it was given alone", () => {
  const recipes = [recipe({ title: "B" }), recipe({ title: "A" })];
  visibleRecipes(recipes, "", "All", { key: "title", descending: false });
  assert.deepEqual(recipes.map((r) => r.title), ["B", "A"]);
});

test("withTag", () => {
  assert.deepEqual(withTag(["dinner"], " Grill "), ["dinner", "grill"]);
  assert.deepEqual(withTag(["dinner"], "DINNER"), ["dinner"]);
  assert.deepEqual(withTag(["dinner"], "  "), ["dinner"]);
});
