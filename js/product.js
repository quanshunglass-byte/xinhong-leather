/* Xinhong Leather — product detail page (?id=N). Zoom, specs, related styles. */
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }

  function render() {
    var wrap = el('product-detail');
    if (!wrap) return;
    var id = null;
    try { id = Number(new URLSearchParams(window.location.search).get('id')); } catch (e) {}
    if (!id && document.body.getAttribute('data-product-id')) {
      id = Number(document.body.getAttribute('data-product-id'));
    }
    var p = window.findProduct ? window.findProduct(id) : null;
    if (p && /\/product\/?$/.test(window.location.pathname) && window.productUrl) {
      var lang = null;
      try { lang = new URLSearchParams(window.location.search).get('lang'); } catch (e) {}
      window.location.replace(window.productUrl(p) + (lang ? '?lang=' + lang : ''));
      return;
    }
    if (!p) {
      wrap.innerHTML = '<div class="empty"><h3>' + window.esc(window.xhT('prod.notfound')) + '</h3>' +
        '<p><a class="btn btn-primary" href="/catalog/">' + window.esc(window.xhT('prod.back')) + '</a></p></div>';
      return;
    }
    var products = window.getProducts();
    var idx = products.findIndex(function (x) { return x.id === p.id; });
    var prev = products[(idx - 1 + products.length) % products.length];
    var next = products[(idx + 1) % products.length];
    var related = products.filter(function (x) { return x.id !== p.id && x.materialEn === p.materialEn; }).slice(0, 4);
    var price = window.priceLabel(p);
    var mat = window.xhTranslateMaterial ? window.xhTranslateMaterial(p.materialEn) : p.materialEn;
    var colors = (p.colors || []).map(function (c) {
      var label = window.xhTranslateColor ? window.xhTranslateColor(c) : c;
      return '<span class="chip">' + window.esc(label) + '</span>';
    }).join('');
    var waText = 'Hello Xinhong Leather, I am interested in style ' + p.sku + ' (' + p.materialEn + '). Please share pricing, minimum order quantity and lead time.';
    wrap.innerHTML =
      '<div class="pd"><div class="pd-media">' +
      '<div class="pd-zoom" id="pd-zoom" role="button" tabindex="0" aria-label="' + window.esc(window.xhT('prod.zoom_hint')) + '">' +
      window.pictureHTML(p, '', true) + '</div>' +
      '<p class="pd-zoom-hint">' + window.esc(window.xhT('prod.zoom_hint')) + '</p></div>' +
      '<div><span class="hero-eyebrow">' + window.esc(window.xhT('prod.eyebrow')) + '</span>' +
      '<h1>' + window.esc(p.sku) + '</h1>' +
      '<p class="price-big">' + (price ? price + ' <small>' + window.esc(window.xhT('cat.per_piece')) + '</small>' : window.esc(window.xhT('cat.por'))) + '</p>' +
      '<table class="spec-table"><tbody>' +
      '<tr><th>' + window.esc(window.xhT('prod.material')) + '</th><td>' + window.esc(mat) + '</td></tr>' +
      '<tr><th>' + window.esc(window.xhT('prod.dimensions')) + '</th><td>' + window.esc(p.dimensions || window.xhT('prod.ask_us')) + '</td></tr>' +
      (colors ? '<tr><th>' + window.esc(window.xhT('prod.colors')) + '</th><td>' + colors + '</td></tr>' : '') +
      (p.note ? '<tr><th>' + window.esc(window.xhT('prod.note')) + '</th><td>' + window.esc(p.note) + '</td></tr>' : '') +
      '<tr><th>' + window.esc(window.xhT('prod.price')) + '</th><td>' + (price ? price + ' / ' + window.esc(window.xhT('cat.per_piece')) : window.esc(window.xhT('cat.por'))) + '</td></tr>' +
      '</tbody></table>' +
      '<p class="form-hint">' + window.esc(window.xhT('prod.price_note')) + '</p>' +
      '<div class="pd-actions">' +
      '<button class="btn btn-primary" data-add-inquiry="' + p.id + '">+ ' + window.esc(window.xhT('cat.add')) + '</button>' +
      '<a class="btn btn-whatsapp" href="' + window.esc(window.whatsappUrl(waText)) + '" target="_blank" rel="noopener noreferrer">' + window.esc(window.xhT('prod.ask')) + '</a>' +
      '<a class="btn btn-outline" href="/quote/?product=' + window.esc(p.sku) + '">' + window.esc(window.xhT('nav.quote')) + '</a>' +
      '</div>' +
      '<div class="ask-box"><b>' + window.esc(window.xhT('prod.ask_box_t')) + '</b><p style="margin:.4em 0 0">' + window.esc(window.xhT('prod.ask_box_d')) + '</p></div>' +
      '</div></div>' +
      '<nav class="pd-nav" aria-label="Product navigation">' +
      '<a class="btn btn-outline btn-sm" href="' + window.productUrl(prev) + '">← ' + window.esc(window.xhT('prod.prev')) + ' ' + window.esc(prev.sku) + '</a>' +
      '<a class="btn btn-outline btn-sm" href="' + window.productUrl(next) + '">' + window.esc(window.xhT('prod.next')) + ' ' + window.esc(next.sku) + ' →</a>' +
      '</nav>' +
      (related.length ? '<section class="section" style="padding-bottom:0"><div class="section-head"><h2>' + window.esc(window.xhT('prod.related')) + '</h2></div><div class="grid">' + related.map(function (r) { return window.renderCard(r); }).join('') + '</div></section>' : '');
    /* zoom: hover-follow on fine pointers, click toggles */
    var zoom = document.getElementById('pd-zoom');
    var img = zoom.querySelector('img');
    function toggleZoom() { zoom.classList.toggle('zoomed'); }
    zoom.addEventListener('click', toggleZoom);
    zoom.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleZoom(); } });
    zoom.addEventListener('mousemove', function (e) {
      if (!zoom.classList.contains('zoomed')) return;
      var r = zoom.getBoundingClientRect();
      var x = ((e.clientX - r.left) / r.width) * 100;
      var y = ((e.clientY - r.top) / r.height) * 100;
      img.style.transformOrigin = x + '% ' + y + '%';
    });

    /* Product JSON-LD (real data only: SKU, material, price when published) */
    try {
      var ld = document.getElementById('product-ld');
      if (!ld) { ld = document.createElement('script'); ld.id = 'product-ld'; ld.type = 'application/ld+json'; document.head.appendChild(ld); }
      var po = {"@context": "https://schema.org", "@type": "Product", "name": p.sku,
        "description": p.sku + ' — ' + p.materialEn + ' leather handbag, wholesale from Xinhong Leather, Dongguan, China.',
        "image": 'https://xinhongleather.cc.cd/' + p.image,
        "brand": {"@type": "Brand", "name": "Xinhong Leather"},
        "material": p.materialEn, "url": 'https://xinhongleather.cc.cd' + window.productUrl(p)};
      if (p.price != null) po.offers = {"@type": "Offer", "priceCurrency": "USD", "price": p.price, "availability": "https://schema.org/InStock", "url": po.url};
      ld.textContent = JSON.stringify(po);
      var bc = document.getElementById('product-bc');
      if (!bc) { bc = document.createElement('script'); bc.id = 'product-bc'; bc.type = 'application/ld+json'; document.head.appendChild(bc); }
      bc.textContent = JSON.stringify({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Home", "item": "https://xinhongleather.cc.cd/"},
        {"@type": "ListItem", "position": 2, "name": "Catalog", "item": "https://xinhongleather.cc.cd/catalog/"},
        {"@type": "ListItem", "position": 3, "name": p.sku, "item": po.url}]});
    } catch (e) {}
    document.title = p.sku + ' ' + mat + ' Wholesale Leather Handbag | Xinhong Leather';
  }

  function boot() { if (!el('product-detail')) return; render(); document.addEventListener('xh-lang-changed', render); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
