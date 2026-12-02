import { describePage, instagramEmbedUrl, thumbnailFromEmbedHtml } from "@/lib/instagram";
import { supabase } from "@/lib/supabase";

const MAX_BYTES = 5 * 1024 * 1024;
// Instagram serves its embed page to browsers, so the request looks like one.
const BROWSER_HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
  "accept-language": "en-US,en;q=0.9",
};

function fail(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

/**
 * Returns the still of an Instagram video as an image, for the recipe form to copy into storage.
 * Done here because the browser cannot read Instagram's pages, and Instagram's image links expire after a few days.
 * Only signed-in users can call it, so strangers cannot use the site to fetch from Instagram.
 */
export async function GET(request: Request): Promise<Response> {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token || (await supabase.auth.getUser(token)).error) {
    return fail(401, "Sign in first.");
  }
  const link = new URL(request.url).searchParams.get("url") ?? "";
  const embedUrl = instagramEmbedUrl(link);
  if (!embedUrl) {
    return fail(400, "Not an Instagram post or reel link.");
  }

  // Instagram serves two versions of the player page; the captioned one sometimes carries more of the post.
  let imageUrl: string | null = null;
  const seen: string[] = [];
  for (const pageUrl of [`${embedUrl}/`, `${embedUrl}/captioned/`]) {
    const page = await fetch(pageUrl, { headers: BROWSER_HEADERS, cache: "no-store" });
    if (!page.ok) {
      seen.push(`status ${page.status}`);
      continue;
    }
    const html = await page.text();
    imageUrl = thumbnailFromEmbedHtml(html);
    if (imageUrl) {
      break;
    }
    seen.push(describePage(html));
    // The start of the page goes to the Vercel function log, to see what Instagram sent instead.
    console.log(`instagram-thumbnail: no still in ${pageUrl}:`, html.slice(0, 2000));
  }
  if (!imageUrl) {
    return fail(502, `Instagram's video page had no thumbnail in it (${seen.join("; ")}).`);
  }
  const image = await fetch(imageUrl, { headers: BROWSER_HEADERS, cache: "no-store" });
  const type = image.headers.get("content-type") ?? "";
  if (!image.ok || !type.startsWith("image/")) {
    return fail(502, `The thumbnail could not be downloaded (status ${image.status}).`);
  }
  const bytes = await image.arrayBuffer();
  if (bytes.byteLength > MAX_BYTES) {
    return fail(502, "The thumbnail is too large.");
  }
  return new Response(bytes, { headers: { "content-type": type, "cache-control": "no-store" } });
}
