# Clean URLs + SEO — 2026-12-04

## Why
URLs like `/catalog.html` were showing in the browser. They are now clean,
extensionless URLs, and the sitemap/canonicals/structured data were updated
to match.

## Old URL -> New URL
| Old | New |
|---|---|
| /index.html | / |
| /catalog.html | /catalog/ |
| /about.html | /about/ |
| /oem-odm.html | /oem-odm/ |
| /quality.html | /quality/ |
| /faq.html | /faq/ |
| /quote.html | /quote/ |
| /contact.html | /contact/ |
| /privacy.html | /privacy/ |
| /terms.html | /terms/ |
| /product.html?id=N | /product/?id=N |

Old `.html` URLs still work: each one is now a small redirect page (meta
refresh + canonical to the clean URL, noindex). `/product.html` redirects
with JavaScript so the `?id=` query is preserved.

## What changed
- Pages moved to `<page>/index.html` folders; all internal links, canonicals,
  hreflang (`?lang=` on clean URLs), og:url and sitemap use clean URLs.
- All CSS/JS/image/i18n references are root-relative (`/css/…`, `/js/…`,
  `/images/…`, `/i18n/…`) so pages work from any folder depth.
- sitemap.xml: 30 clean URLs (home + 9 pages + 20 products), lastmod
  2026-12-04, valid XML. robots.txt sitemap line unchanged (already clean).
- Structured data added: BreadcrumbList on every subpage, FAQPage on /faq/
  (6 published questions), Product JSON-LD on /product/ (SKU, material,
  price when published, USD — no invented stock/ratings/reviews).
  Organization JSON-LD on home now includes the site URL.
- Nothing else changed: same 199 products, prices, SKUs, WhatsApp/phone/
  address, GA4 ID G-RKZQ43MPHD, CNAME xinhongleather.cc.cd.

## Tests (local, 2026-12-04, before deploy)
- HTTP 200: all 11 clean URLs, all 10 old .html URLs (redirect stubs),
  sitemap.xml, robots.txt, css/js/i18n/images assets.
- `node --check`: 9/9 JS files pass.
- Live DOM (jsdom): catalog 24 cards on first load, images
  `/images/p001.jpeg` etc.; product ?id=1 shows H1 JY9019 + Product JSON-LD;
  home 8 cards; Arabic `dir=rtl`, nav "الكتالوج"; Chinese catalog 24 cards.
- Static checks: 0 `.html` page links in live pages; hreflang clean on all
  11 pages; sitemap parses, 30 URLs, 0 `.html` in loc; GA ID, CNAME,
  .nojekyll intact; 199 products in data.js.
- Not tested in a real browser: visual layout on phone/desktop, Lighthouse.

## After deploy — still to do
- Resubmit the NEW sitemap in Google Search Console:
  https://xinhongleather.cc.cd/sitemap.xml (the old .html sitemap was
  submitted earlier; the redirect stubs keep those URLs valid, but the
  clean sitemap should replace it).
- In Search Console, the old .html URLs will gradually be replaced by the
  clean URLs in the index. Do not delete the redirect stubs.
