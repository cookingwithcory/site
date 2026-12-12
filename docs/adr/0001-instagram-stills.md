# 1. Instagram video stills come from scraping the embed page, on the server

Status: accepted

## Context

Cards and link previews need a picture when a recipe has no uploaded photo. Instagram has no supported API for a post's still.

## Decision

- `app/api/instagram-thumbnail/route.ts` fetches the post's embed page on the server. Browsers cannot read Instagram's pages across origins.
- The request sends a browser User-Agent, because Instagram serves the embed page only to browsers.
- It tries the plain player page, then the captioned one. The captioned page sometimes carries more of the post.
- `thumbnailFromEmbedHtml` in `lib/instagram.ts` checks every place Instagram has been seen to put the still, including script data escaped more than once.
- The recipe form copies the still into the `photos` bucket. Instagram's image links expire after a few days.
- Only signed-in users can call the route, so strangers cannot use the site to fetch from Instagram.

## Consequences

The scraper breaks when Instagram changes its pages. The recipe still saves, and the card shows its letter. When no still is found, the first part of the page goes to the Vercel function log for debugging.
