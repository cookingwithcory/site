import assert from "node:assert/strict";
import test from "node:test";
import { coverCrop } from "./photos.ts";

test("coverCrop", () => {
  // A 1080 × 1920 reel keeps its full width and slides a 810 tall window.
  assert.deepEqual(coverCrop(1080, 1920, 0), { x: 0, y: 0, width: 1080, height: 810 });
  assert.deepEqual(coverCrop(1080, 1920, 100), { x: 0, y: 1110, width: 1080, height: 810 });
  // A wide video keeps its full height and is centered.
  assert.deepEqual(coverCrop(1920, 1080, 50), { x: 240, y: 0, width: 1440, height: 1080 });
});
