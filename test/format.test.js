import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs } from "../src/args.js";
import { formatReport } from "../src/format.js";

test("argümanları okur", () => {
  const options = parseArgs([
    "https://ornek.test",
    "--json",
    "--max-pages",
    "12",
    "--fail-on-slow",
  ]);
  assert.equal(options.target, "https://ornek.test");
  assert.equal(options.json, true);
  assert.equal(options.maxPages, 12);
  assert.equal(options.failOnSlow, true);
});

test("metin raporu yalnızca sorunlu bağları gösterir", () => {
  const text = formatReport(
    {
      target: "https://ornek.test/",
      summary: { pagesScanned: 1, links: 2, unique: 2, ok: 1, redirect: 1, slow: 0, broken: 0 },
      findings: [
        { kind: "ok", status: 200, durationMs: 10, hops: 1, to: "https://ornek.test/a", from: "https://ornek.test/", chain: [] },
        {
          kind: "redirect",
          status: 200,
          durationMs: 40,
          hops: 2,
          to: "https://ornek.test/b",
          from: "https://ornek.test/",
          error: "",
          chain: [
            { status: 301, url: "https://ornek.test/eski" },
            { status: 200, url: "https://ornek.test/b" },
          ],
        },
      ],
    },
    { json: false },
  );
  assert.match(text, /REDIRECT/);
  assert.doesNotMatch(text, /ornek\.test\/a$/m);
  assert.match(text, /301 https:\/\/ornek\.test\/eski/);
});
