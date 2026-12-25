const ANCHOR_RE =
  /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi;
const LOC_RE = /<loc>\s*([^<]+?)\s*<\/loc>/gi;

export function extractAnchors(html) {
  const hrefs = [];
  for (const match of String(html ?? "").matchAll(ANCHOR_RE)) {
    const href = decodeEntities((match[1] ?? match[2] ?? match[3] ?? "").trim());
    if (href) hrefs.push(href);
  }
  return hrefs;
}

export function extractSitemapLocs(xml) {
  const locs = [];
  for (const match of String(xml ?? "").matchAll(LOC_RE)) {
    const loc = decodeEntities(match[1].trim());
    if (loc) locs.push(loc);
  }
  return locs;
}

export function resolveLink(base, href) {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("tel:") ||
    lower.startsWith("data:")
  ) {
    return null;
  }
  try {
    const url = new URL(trimmed, base);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hash = "";
    return url;
  } catch {
    return null;
  }
}

export function sameOrigin(left, right) {
  return left.origin === right.origin;
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}
