export function parseArgs(argv) {
  const options = {
    target: "",
    json: false,
    sitemap: false,
    help: false,
    maxPages: 40,
    concurrency: 8,
    timeoutMs: 10_000,
    slowMs: 2_000,
    maxRedirects: 5,
    includeExternal: false,
    failOnSlow: false,
    failOnRedirect: false,
    userAgent: "link-guard/0.1.0 (+https://github.com/eerrgin/link-guard)",
  };

  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (value === undefined) throw new Error(`Eksik değer: ${token}`);
      i += 1;
      return value;
    };
    if (token === "--json") options.json = true;
    else if (token === "--sitemap") options.sitemap = true;
    else if (token === "--help" || token === "-h") options.help = true;
    else if (token === "--include-external") options.includeExternal = true;
    else if (token === "--fail-on-slow") options.failOnSlow = true;
    else if (token === "--fail-on-redirect") options.failOnRedirect = true;
    else if (token === "--max-pages") options.maxPages = positiveInt(next(), token);
    else if (token === "--concurrency") options.concurrency = positiveInt(next(), token);
    else if (token === "--timeout") options.timeoutMs = positiveInt(next(), token);
    else if (token === "--slow") options.slowMs = positiveInt(next(), token);
    else if (token === "--max-redirects") options.maxRedirects = positiveInt(next(), token);
    else if (token.startsWith("--")) throw new Error(`Bilinmeyen seçenek: ${token}`);
    else rest.push(token);
  }

  options.target = rest[0] ?? "";
  if (rest.length > 1) throw new Error("Yalnızca bir hedef URL verin.");
  return options;
}

function positiveInt(raw, flag) {
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${flag} pozitif bir tam sayı olmalı.`);
  }
  return value;
}
