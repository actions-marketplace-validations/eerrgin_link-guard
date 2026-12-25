import assert from "node:assert/strict";
import test from "node:test";
import { extractAnchors, extractSitemapLocs, resolveLink } from "../src/extract.js";

test("anchor href çeşitlerini okur, çapa ve betik bağlarını atlar", () => {
  const html = `
    <a href="/yazilar">yazılar</a>
    <a href='/hakkinda?dil=tr'>hakkında</a>
    <a href=iletisim>iletişim</a>
    <a href="#bolum">iç</a>
    <a href="mailto:posta@ornek.test">posta</a>
    <a href="https://dis.ornek.test/yol">dış</a>
  `;
  const hrefs = extractAnchors(html);
  assert.deepEqual(hrefs, [
    "/yazilar",
    "/hakkinda?dil=tr",
    "iletisim",
    "#bolum",
    "mailto:posta@ornek.test",
    "https://dis.ornek.test/yol",
  ]);

  const base = "https://ornek.test/kok/";
  const kept = hrefs.map((href) => resolveLink(base, href)?.href ?? null);
  assert.deepEqual(kept, [
    "https://ornek.test/yazilar",
    "https://ornek.test/hakkinda?dil=tr",
    "https://ornek.test/kok/iletisim",
    null,
    null,
    "https://dis.ornek.test/yol",
  ]);
});

test("sitemap loc kayıtlarını çözer", () => {
  const xml = `<?xml version="1.0"?>
    <urlset>
      <url><loc>https://ornek.test/a</loc></url>
      <url><loc>https://ornek.test/b?x=1&amp;y=2</loc></url>
    </urlset>`;
  assert.deepEqual(extractSitemapLocs(xml), [
    "https://ornek.test/a",
    "https://ornek.test/b?x=1&y=2",
  ]);
});
