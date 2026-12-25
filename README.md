# link-guard

**Tarayıcı sürümü:** https://eerrgin.github.io/link-guard/  · Kurulum gerektirmeden modern tarayıcılarda çalışır. Tarayıcı güvenliği nedeniyle CORS izni olmayan dış siteler doğrulanamaz; tam kapsamlı tarama için CLI sürümü kullanılmalıdır.

Kırık bağlantıları, yönlendirme zincirlerini ve yavaş yanıtları yayına almadan önce yakalayan hafif bir komut satırı aracı.

Yazan: [Ergin Kaplan](https://github.com/eerrgin)

## Ne yapar

- Bir sayfayı veya `sitemap.xml` adresini okur.
- `<a href>` bağlantılarını çıkarır ve aynı köken içinde sınırlı tarama yapar.
- Her bağa `HEAD` ister; sunucu izin vermezse `GET` ile devam eder.
- Yönlendirmeyi kendisi izler ve zinciri rapora yazar.
- `4xx` / `5xx`, aşırı yönlendirme, döngü ve yavaş yanıtları ayırır.
- `--json` ile CI'nin okuyabileceği çıktı verir. Kırık bağ varsa çıkış kodu `1` olur.

Dış bir servise bağlı değildir. Çalışma zamanı bağımlılığı yoktur. Node.js 20 ve üzeri yeterlidir.

## Kurulum

```bash
npm install -D link-guard
npx link-guard https://ornek.site
```

Kalıcı kurulum:

```bash
npm install -g link-guard
link-guard https://ornek.site --json
```

## Örnekler

```bash
link-guard https://ornek.site --max-pages 20
link-guard https://ornek.site/sitemap.xml --sitemap --json
link-guard https://ornek.site --include-external --fail-on-slow --slow 1500
```

Metin çıktı yalnızca sorunlu bağları listeler. JSON çıktı tüm bulguları ve her yönlendirme adımını içerir.

## CI

```yaml
- name: Kırık bağlantılar
  run: npx link-guard https://ornek.site --json --max-pages 30
```

Bu depo bir bileşik GitHub Action da sunar:

```yaml
- uses: eerrgin/link-guard@v1
  with:
    url: https://ornek.site
    args: --max-pages 20 --json
```

`v1` etiketi, yayınladığınız sürüme işaret etmelidir.

## Kitaplık olarak

```js
import { scan } from "link-guard";

const report = await scan({
  target: "https://ornek.site",
  maxPages: 10,
  concurrency: 6,
  timeoutMs: 8000,
  slowMs: 2000,
  maxRedirects: 5,
  includeExternal: false,
  failOnSlow: false,
  failOnRedirect: false,
  sitemap: false,
  userAgent: "link-guard/0.1.0",
});
```

## npm'e yayın

Paket adı `link-guard` kayıtlı değildi (bu depo açıldığında). Yayın için npm hesabında bu depoya ait bir `NPM_TOKEN` sırrı tanımlayın, sonra:

```bash
npm login
npm publish --access public
git tag v0.1.0
git push origin v0.1.0
```

## Lisans

MIT. Telif Ergin Kaplan, 2026.
