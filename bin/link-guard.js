#!/usr/bin/env node
import { parseArgs } from "../src/args.js";
import { formatReport } from "../src/format.js";
import { scan } from "../src/scan.js";

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(helpText());
    return;
  }
  if (!options.target) {
    process.stderr.write("Bir URL gerekli.\n\n" + helpText());
    process.exitCode = 2;
    return;
  }

  const report = await scan(options);
  process.stdout.write(formatReport(report, options));
  if (report.summary.failures > 0) process.exitCode = 1;
}

function helpText() {
  return `link-guard — kırık bağlantı ve yönlendirme dedektörü
Ergin Kaplan — https://github.com/eerrgin/link-guard

Kullanım:
  link-guard <url> [seçenekler]

Seçenekler:
  --json                 Raporu JSON yaz
  --sitemap              Hedefi sitemap.xml olarak oku
  --max-pages <n>        Taranacak sayfa üst sınırı (varsayılan 40)
  --concurrency <n>      Eşzamanlı istek (varsayılan 8)
  --timeout <ms>         İstek zaman aşımı (varsayılan 10000)
  --slow <ms>            Yavaş sayılan süre (varsayılan 2000)
  --max-redirects <n>    İzin verilen yönlendirme (varsayılan 5)
  --include-external     Dış bağlantıları da kontrol et (sayfalarını tarama)
  --fail-on-slow         Yavaş yanıtta çıkış kodu 1
  --fail-on-redirect     Her yönlendirme zincirinde çıkış kodu 1
  -h, --help             Bu metin

Çıkış kodu: 0 temiz, 1 kırık veya seçilen başarısızlık, 2 kullanım hatası.
`;
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
