import assert from "node:assert/strict";
import test from "node:test";
import { matchesSearch } from "./search.ts";

test("matchesSearch", () => {
  const recipe = { title: "Grilled Chicken Thighs", tags: ["dinner", "grill"] };
  assert.equal(matchesSearch(recipe, "chicken"), true);
  assert.equal(matchesSearch(recipe, " DINNER "), true);
  assert.equal(matchesSearch(recipe, "din"), true);
  assert.equal(matchesSearch(recipe, "dessert"), false);
});

test("matchesSearch finds ingredients", () => {
  const recipe = {
    title: "Short Rib Ragu with Pappardelle",
    tags: ["pasta", "beef"],
    ingredients: "3 lb bone-in short ribs\n1 cup Whole Milk Ricotta\n1 lb pappardelle",
  };
  assert.equal(matchesSearch(recipe, "ricotta"), true);
  assert.equal(matchesSearch(recipe, "SHORT RIB"), true);
  assert.equal(matchesSearch(recipe, "lobster"), false);
});
