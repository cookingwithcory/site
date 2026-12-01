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

/**
 * Finds the video's still in the HTML of Instagram's embed player page, or returns null.
 * Instagram has no supported way to get it, so this reads the page and may stop working if Instagram changes it.
 */
export function thumbnailFromEmbedHtml(html: string): string | null {
  const candidates: string[] = [];
  const image = html.match(/<img[^>]*class="[^"]*EmbeddedMediaImage[^"]*"[^>]*>/);
  const src = image?.[0].match(/\ssrc="([^"]+)"/);
  if (src) {
    candidates.push(decodeHtml(src[1]));
  }
  const ogImage = html.match(/<meta[^>]*property="og:image"[^>]*content="([^"]+)"/);
  if (ogImage) {
    candidates.push(decodeHtml(ogImage[1]));
  }
  const displayUrl = html.match(/\\?"display_url\\?"\s*:\s*\\?"(https:.+?)\\?"/);
  if (displayUrl) {
    candidates.push(displayUrl[1].replace(/\\+\//g, "/").replace(/\\u0026/g, "&"));
  }
  return candidates.find(isInstagramImage) ?? null;
}
