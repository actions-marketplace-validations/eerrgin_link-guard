import { extractAnchors, extractSitemapLocs, resolveLink, sameOrigin } from "./extract.js";
import { requestOnce } from "./http.js";

export async function scan(options) {
  const root = new URL(options.target);
  const pages = options.sitemap ? [] : [root.href];
  const queue = options.sitemap ? [] : [root.href];
  const seenPages = new Set(queue);
  const checked = new Map();
  const links = [];

  if (options.sitemap) {
    const body = await readText(root.href, options);
    for (const loc of extractSitemapLocs(body.text)) {
      const url = resolveLink(root.href, loc);
      if (!url) continue;
      if (!seenPages.has(url.href) && pages.length < options.maxPages) {
        seenPages.add(url.href);
        pages.push(url.href);
        queue.push(url.href);
      }
    }
  }

  while (queue.length > 0) {
    const batch = queue.splice(0, options.concurrency);
    const documents = await Promise.all(batch.map((page) => readText(page, options)));
    for (const document of documents) {
      const hrefs = extractAnchors(document.text);
      for (const href of hrefs) {
        const absolute = resolveLink(document.finalUrl || document.url, href);
        if (!absolute) continue;
        const internal = sameOrigin(root, absolute);
        if (!internal && !options.includeExternal) continue;
        links.push({ from: document.url, to: absolute.href, internal });
        if (
          internal &&
          !options.sitemap &&
          !seenPages.has(absolute.href) &&
          seenPages.size < options.maxPages &&
          looksLikePage(absolute)
        ) {
          seenPages.add(absolute.href);
          pages.push(absolute.href);
          queue.push(absolute.href);
        }
      }
    }
  }

  const unique = [...new Set(links.map((link) => link.to))];
  await mapPool(unique, options.concurrency, async (url) => {
    checked.set(url, await follow(url, options));
  });

  const findings = links.map((link) => {
    const check = checked.get(link.to);
    return { ...link, ...check, failure: isFailure(check, options) };
  });

  const summary = summarize(findings, pages.length);
  return {
    target: root.href,
    fetchedAt: new Date().toISOString(),
    pagesScanned: pages.length,
    summary,
    findings,
  };
}

export async function follow(url, options) {
  const chain = [];
  const seen = new Set();
  let current = url;
  const started = Date.now();

  for (let hop = 0; hop <= options.maxRedirects; hop += 1) {
    if (seen.has(current)) {
      return done(url, current, chain, started, "redirect-loop", "broken");
    }
    seen.add(current);
    const hopResult = await requestOnce(current, options);
    chain.push({
      url: hopResult.url,
      status: hopResult.status,
      durationMs: hopResult.durationMs,
    });
    if (hopResult.error && !hopResult.status) {
      return done(url, current, chain, started, hopResult.error, "broken");
    }
    if (hopResult.status >= 300 && hopResult.status < 400) {
      if (!hopResult.location) {
        return done(url, current, chain, started, "redirect-without-location", "broken");
      }
      const next = resolveLink(current, hopResult.location);
      if (!next) return done(url, current, chain, started, "bad-redirect-target", "broken");
      if (hop === options.maxRedirects) {
        return done(url, next.href, chain, started, "too-many-redirects", "broken");
      }
      current = next.href;
      continue;
    }
    const kind = classify(hopResult.status, chain.length, Date.now() - started, options);
    return {
      finalUrl: current,
      status: hopResult.status,
      chain,
      hops: chain.length,
      durationMs: Date.now() - started,
      error: hopResult.status >= 400 ? `HTTP ${hopResult.status}` : "",
      kind,
    };
  }

  return done(url, current, chain, started, "too-many-redirects", "broken");
}

function classify(status, hops, durationMs, options) {
  if (status >= 400 || status === 0) return "broken";
  if (hops > 1) return "redirect";
  if (durationMs >= options.slowMs) return "slow";
  return "ok";
}

function isFailure(check, options) {
  if (!check || check.kind === "broken") return true;
  if (options.failOnRedirect && check.kind === "redirect") return true;
  if (options.failOnSlow && check.kind === "slow") return true;
  if (check.error === "too-many-redirects" || check.error === "redirect-loop") return true;
  return false;
}

function summarize(findings, pagesScanned) {
  const counts = { ok: 0, redirect: 0, slow: 0, broken: 0 };
  let failures = 0;
  const seen = new Set();
  for (const finding of findings) {
    const key = `${finding.to}|${finding.kind}`;
    if (seen.has(key)) {
      if (finding.failure) failures += 0;
      continue;
    }
    seen.add(key);
    counts[finding.kind] = (counts[finding.kind] ?? 0) + 1;
    if (finding.failure) failures += 1;
  }
  return {
    pagesScanned,
    links: findings.length,
    unique: new Set(findings.map((item) => item.to)).size,
    ...counts,
    failures,
  };
}

function done(url, finalUrl, chain, started, error, kind) {
  return {
    finalUrl,
    status: chain.at(-1)?.status ?? 0,
    chain,
    hops: chain.length,
    durationMs: Date.now() - started,
    error,
    kind,
    requested: url,
  };
}

async function readText(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": options.userAgent, accept: "text/html,application/xml,*/*" },
    });
    const text = await response.text();
    return { url, finalUrl: response.url || url, status: response.status, text };
  } catch {
    return { url, finalUrl: url, status: 0, text: "" };
  } finally {
    clearTimeout(timer);
  }
}

function looksLikePage(url) {
  return !/\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|pdf|zip|mp4|mp3|woff2?)$/i.test(url.pathname);
}

async function mapPool(items, concurrency, worker) {
  let index = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      await worker(current);
    }
  });
  await Promise.all(runners);
}
