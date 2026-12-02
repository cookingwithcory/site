/** Returns the player URL for an Instagram post or reel link, or null for any other text. */
export function instagramEmbedUrl(url: string): string | null {
  const match = url.match(/instagram\.com\/(?:[\w.]+\/)?(p|reels?|tv)\/([\w-]+)/);
  if (!match) {
    return null;
  }
  const kind = match[1] === "reels" ? "reel" : match[1];
  return `https://www.instagram.com/${kind}/${match[2]}/embed`;
}

const IMAGE_HOSTS = [".cdninstagram.com", ".fbcdn.net"];

function decodeHtml(text: string): string {
  return text.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/").replace(/&quot;/g, '"');
}

function isInstagramImage(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && IMAGE_HOSTS.some((host) => hostname.endsWith(host));
  } catch {
    return false;
  }
}

function unescapeJson(text: string): string {
  return text.replace(/\\+u0026/g, "&").replace(/\\+\//g, "/");
}

/** The widest picture in a srcset ("url 320w, url 640w"), or null. */
function largestInSrcset(srcset: string): string | null {
  const entries = srcset.split(",").map((entry) => entry.trim().split(/\s+/));
  entries.sort((a, b) => parseInt(b[1] ?? "0") - parseInt(a[1] ?? "0"));
  return entries[0]?.[0] ?? null;
}

/**
 * Finds the video's still in the HTML of an Instagram page, or returns null.
 * Instagram has no supported way to get it, so this looks in every place Instagram has been seen to put it,
 * and may stop working if Instagram changes its pages.
 */
export function thumbnailFromEmbedHtml(html: string): string | null {
  const candidates: string[] = [];
  const image = html.match(/<img[^>]*class="[^"]*EmbeddedMediaImage[^"]*"[^>]*>/)?.[0];
  if (image) {
    const src = image.match(/\ssrc="([^"]+)"/)?.[1];
    const srcset = image.match(/\ssrcset="([^"]+)"/)?.[1];
    if (srcset) {
      const largest = largestInSrcset(decodeHtml(srcset));
      if (largest) {
        candidates.push(largest);
      }
    }
    if (src) {
      candidates.push(decodeHtml(src));
    }
  }
  const poster = html.match(/<video[^>]*\sposter="([^"]+)"/)?.[1];
  if (poster) {
    candidates.push(decodeHtml(poster));
  }
  const ogImage =
    html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/)?.[1] ??
    html.match(/<meta[^>]*content="([^"]+)"[^>]*property="og:image"/)?.[1];
  if (ogImage) {
    candidates.push(decodeHtml(ogImage));
  }
  // Data the page's scripts read, sometimes escaped more than once.
  const jsonKey = /\\*"(?:display_url|display_src|thumbnail_src|thumbnail_url)\\*"\s*:\s*\\*"(https:.+?)\\*"/g;
  for (const match of html.matchAll(jsonKey)) {
    candidates.push(unescapeJson(match[1]));
  }
  return candidates.find(isInstagramImage) ?? null;
}

/** A short description of a page with no still in it, for the error the form shows. */
export function describePage(html: string): string {
  const kilobytes = Math.round(html.length / 1024);
  const imageLinks = html.match(/cdninstagram\.com/g)?.length ?? 0;
  const login = /login|log in/i.test(html) ? ", asks to log in" : "";
  return `${kilobytes} KB, ${imageLinks} image links${login}`;
}
