import assert from "node:assert/strict";
import test from "node:test";
import { instagramEmbedUrl, thumbnailFromEmbedHtml } from "./instagram.ts";

test("instagramEmbedUrl", () => {
  const embed = "https://www.instagram.com/reel/Cx1_a-B/embed";
  assert.equal(instagramEmbedUrl("https://www.instagram.com/reel/Cx1_a-B/?igsh=abc"), embed);
  assert.equal(instagramEmbedUrl("https://instagram.com/reels/Cx1_a-B"), embed);
  assert.equal(instagramEmbedUrl("https://www.instagram.com/cory.cooks/reel/Cx1_a-B/"), embed);
  assert.equal(instagramEmbedUrl("https://www.instagram.com/p/Abc123/"), "https://www.instagram.com/p/Abc123/embed");
  assert.equal(instagramEmbedUrl("https://www.instagram.com/cory.cooks/"), null);
  assert.equal(instagramEmbedUrl("not a link"), null);
});

test("thumbnailFromEmbedHtml", () => {
  const still = "https://scontent-bos5-1.cdninstagram.com/v/t51.29350-15/1_n.jpg?stp=dst-jpg&oe=6750";
  const embedded = `<a><img class="EmbeddedMediaImage" alt="Instagram post" src="${still.replace("&", "&amp;")}" srcset="x 640w"></a>`;
  assert.equal(thumbnailFromEmbedHtml(embedded), still);
  assert.equal(thumbnailFromEmbedHtml(`<meta property="og:image" content="${still.replace("&", "&amp;")}" />`), still);
  const escaped = still.replace(/\//g, "\\/").replace("&", "\\u0026");
  assert.equal(thumbnailFromEmbedHtml(`{"display_url":"${escaped}"}`), still);
  assert.equal(thumbnailFromEmbedHtml(`<img class="EmbeddedMediaImage" src="https://evil.example/a.jpg">`), null);
  assert.equal(thumbnailFromEmbedHtml("<p>Log in</p>"), null);
});
