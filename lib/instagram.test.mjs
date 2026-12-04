import assert from "node:assert/strict";
import test from "node:test";
import { describePage, instagramEmbedUrl, thumbnailFromEmbedHtml } from "./instagram.ts";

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

test("thumbnailFromEmbedHtml finds the still in other places", () => {
  const small = "https://scontent.cdninstagram.com/v/small.jpg";
  const large = "https://scontent.cdninstagram.com/v/large.jpg?a=1&b=2";
  const srcset = `<img srcset="${small} 320w, ${large.replace("&", "&amp;")} 1080w" class="EmbeddedMediaImage">`;
  assert.equal(thumbnailFromEmbedHtml(srcset), large);
  assert.equal(thumbnailFromEmbedHtml(`<video class="x" poster="${small}"></video>`), small);
  assert.equal(thumbnailFromEmbedHtml(`<meta content="${small}" property="og:image">`), small);
  const doubled = large.replace(/\//g, "\\\\\\/").replace("&", "\\\\u0026");
  assert.equal(thumbnailFromEmbedHtml(`"{\\"thumbnail_src\\":\\"${doubled}\\"}"`), large);
  // A profile picture link elsewhere on the page is not the video's still.
  assert.equal(thumbnailFromEmbedHtml(`<img class="Avatar" src="${small}">`), null);
});

test("describePage", () => {
  assert.equal(describePage("<p>Log in to see this</p>"), "0 KB, 0 image links, asks to log in");
});
