/* Xinhong Leather — shared app logic (inquiry list, cards, drawer, toast).
   Data comes from js/data.js (verbatim copy of the original catalog).
   Inquiry is stored in localStorage under 'jyl_inquiry' (kept for
   compatibility with the original site). */
(function () {
  'use strict';
  var cfg = window.XH_CONFIG || {};
  var WA = (cfg.WHATSAPP || '8618077675948');

  /* ---------- safe storage ---------- */
  var memory = {};
  var persistent = null;
  try { persistent = window.localStorage; } catch (e) { persistent = null; }
  var store = {
    get: function (k) { if (Object.prototype.hasOwnProperty.call(memory, k)) return memory[k]; try { return persistent ? persistent.getItem(k) : null; } catch (e) { return null; } },
    set: function (k, v) { memory[k] = v; try { if (persistent) persistent.setItem(k, v); } catch (e) {} },
    del: function (k) { try { if (persistent) persistent.removeItem(k); } catch (e) {} delete memory[k]; }
  };
  window.safeStore = store;

  /* ---------- products ---------- */
  function getProducts() { return (window.DEFAULT_CATALOG || []).slice(); }
  window.getProducts = getProducts;
  window.findProduct = function (id) { return getProducts().find(function (p) { return p.id === Number(id); }); };

  /* Clean product URLs: /product/<sku-slug>/ (duplicate SKUs get -2, -3…) */
  function slugBase(p) {
    var s = String(p.sku || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || ('style-' + p.id); /* e.g. SKU 中国雪球 has no ASCII slug */
  }
  window.productSlug = function (p) {
    var base = slugBase(p);
    var same = getProducts().filter(function (x) { return slugBase(x) === base; });
    if (same.length > 1) {
      var idx = same.findIndex(function (x) { return x.id === p.id; });
      if (idx > 0) return base + '-' + (idx + 1);
    }
    return base;
  };
  window.productUrl = function (p) { return '/product/' + window.productSlug(p) + '/'; };


  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  window.esc = esc;

  function webpSrc(jpg) { return jpg ? jpg.replace(/\.jpe?g$/i, '.webp') : jpg; }
  function pictureHTML(p, cls, eager) {
    var alt = esc(p.sku + ' — ' + (p.materialEn || 'Leather'));
    return '<picture><source srcset="' + esc('/' + webpSrc(p.image)) + '" type="image/webp">' +
      '<img src="' + esc('/' + p.image) + '" alt="' + alt + '" width="600" height="600" loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async"' + (cls ? ' class="' + cls + '"' : '') + '></picture>';
  }
  window.pictureHTML = pictureHTML;

  function priceLabel(p) {
    if (p.price == null) return null;
    return '$' + Number(p.price).toFixed(2);
  }
  window.priceLabel = priceLabel;

  /* Material / colour translation: i18n.js exposes window.xhTranslateMaterial
     and window.xhTranslateColor once loaded; fall back to English. */
  function mat(p) { return (window.xhTranslateMaterial ? window.xhTranslateMaterial(p.materialEn) : p.materialEn) || p.materialEn; }
  function col(c) { return window.xhTranslateColor ? window.xhTranslateColor(c) : c; }
  window.t = function (key) { return (window.xhT ? window.xhT(key) : key); };

  /* ---------- inquiry list ---------- */
  function getInquiry() {
    var raw = store.get('jyl_inquiry');
    if (!raw) return [];
    try {
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list.filter(function (x) { return x && getProducts().some(function (p) { return p.id === x.id; }); })
        .map(function (x) { return { id: x.id, qty: Math.min(99999, Math.max(1, Math.floor(Number(x.qty)) || 1)) }; }) : [];
    } catch (e) { return []; }
  }
  function saveInquiry(list) { store.set('jyl_inquiry', JSON.stringify(list)); updateInquiryCount(); document.dispatchEvent(new Event('inquirychange')); }
  function updateInquiryCount() {
    document.querySelectorAll('[data-inquiry-count]').forEach(function (el) {
      var n = getInquiry().length;
      el.textContent = n > 0 ? String(n) : '';
      if (n > 0) el.removeAttribute('data-zero'); else el.setAttribute('data-zero', '1');
    });
  }
  window.inquiryApi = {
    list: getInquiry,
    add: function (id, qty) {
      if (!getProducts().some(function (p) { return p.id === id; })) return;
      var list = getInquiry();
      var found = list.find(function (x) { return x.id === id; });
      var amount = Math.min(99999, Math.max(1, Math.floor(Number(qty)) || 1));
      if (found) found.qty = Math.min(99999, found.qty + amount); else list.push({ id: id, qty: amount });
      saveInquiry(list);
    },
    setQty: function (id, qty) { var list = getInquiry(); var f = list.find(function (x) { return x.id === id; }); if (f) { f.qty = Math.min(99999, Math.max(1, Math.floor(Number(qty)) || 1)); saveInquiry(list); } },
    remove: function (id) { saveInquiry(getInquiry().filter(function (x) { return x.id !== id; })); },
    clear: function () { saveInquiry([]); }
  };

  /* ---------- toast ---------- */
  var toastTimer = null;
  window.toast = function (msg) {
    var tEl = document.querySelector('.toast');
    if (!tEl) { tEl = document.createElement('div'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); tEl.setAttribute('aria-live', 'polite'); document.body.appendChild(tEl); }
    tEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (tEl.parentNode) tEl.remove(); }, 2600);
  };

  /* ---------- WhatsApp ---------- */
  window.whatsappUrl = function (text) { return 'https://wa.me/' + WA + (text ? '?text=' + encodeURIComponent(text) : ''); };
  window.buildInquiryText = function () {
    var products = getProducts();
    var lines = inquiryApi.list().map(function (item) {
      var p = products.find(function (x) { return x.id === item.id; });
      return p ? '• ' + p.sku + ' — quantity: ' + item.qty + ' (' + p.materialEn + ')' : '';
    }).filter(Boolean);
    return 'Hello Xinhong Leather,\n\nI would like a quotation for:\n' + lines.join('\n') +
      '\n\nPlease share pricing, minimum order quantities and lead times. Thank you.';
  };

  /* ---------- product card ---------- */
  window.renderCard = function (p) {
    var price = priceLabel(p);
    var colors = (p.colors || []).map(function (c) {
      return '<span class="swatch swatch-' + String(c).toLowerCase().replace(/[^a-z]/g, '') + '" title="' + esc(col(c)) + '"></span>';
    }).join('');
    return '<article class="card reveal in" data-id="' + p.id + '">' +
      '<a href="' + window.productUrl(p) + '" class="card-media-link" aria-label="' + esc(t('cat.details') + ': ' + p.sku) + '">' +
      '<div class="card-media">' + pictureHTML(p) +
      '<span class="sku-tag">' + esc(p.sku) + '</span>' +
      (price ? '<span class="price-tag">' + price + '</span>' : '') +
      '</div></a>' +
      '<div class="card-body"><h3>' + esc(p.sku) + '</h3>' +
      '<span class="card-material">' + esc(mat(p)) + '</span>' +
      '<span class="card-dims">' + esc(p.dimensions || t('prod.ask_us')) + '</span>' +
      (colors ? '<div class="swatches">' + colors + '</div>' : '') +
      '<div class="card-actions">' +
      '<a class="btn btn-outline btn-sm" href="' + window.productUrl(p) + '">' + esc(t('cat.details')) + '</a>' +
      '<button class="btn btn-primary btn-sm" data-add-inquiry="' + p.id + '" aria-label="' + esc(t('cat.add') + ' ' + p.sku) + '">+ ' + esc(t('cat.add')) + '</button>' +
      '</div></div></article>';
  };

  /* ---------- inquiry drawer ---------- */
  var drawer = null;
  function renderDrawer() {
    var products = getProducts();
    var list = inquiryApi.list().filter(function (x) { return products.some(function (p) { return p.id === x.id; }); });
    var sendBtn = drawer.querySelector('[data-send-inquiry]');
    var clearBtn = drawer.querySelector('[data-clear-inquiry]');
    var help = drawer.querySelector('[data-inquiry-help]');
    sendBtn.hidden = !list.length; clearBtn.hidden = !list.length; help.hidden = !list.length;
    sendBtn.href = whatsappUrl(buildInquiryText());
    var body = drawer.querySelector('.drawer-body');
    if (!list.length) {
      body.innerHTML = '<div class="empty-inquiry"><span class="eyebrow">' + esc(t('inq.empty_t')) + '</span><h3>' + esc(t('inq.empty_t')) + '</h3><p>' + esc(t('inq.empty_d')) + '</p><a class="btn btn-primary" href="/catalog/">' + esc(t('hero.cta_catalog')) + '</a></div>';
      return;
    }
    body.innerHTML = list.map(function (item) {
      var p = products.find(function (x) { return x.id === item.id; });
      return '<div class="inquiry-item" data-item="' + p.id + '">' + pictureHTML(p) +
        '<div class="meta"><b>' + esc(p.sku) + '</b><span>' + esc(mat(p)) + '</span></div>' +
        '<div class="qty"><button type="button" data-minus aria-label="−">−</button>' +
        '<input type="number" min="1" max="99999" value="' + Number(item.qty || 1) + '" aria-label="' + esc(t('inq.qty') + ' ' + p.sku) + '">' +
        '<button type="button" data-plus aria-label="+">+</button></div>' +
        '<button class="remove" type="button" aria-label="' + esc(t('inq.clear') + ' ' + p.sku) + '" data-remove>×</button></div>';
    }).join('');
  }
  /* dialog helpers: native <dialog> where supported, 'open' attribute fallback */
  function dlgShow(d) {
    d.hidden = false;
    if (typeof d.showModal === 'function') { try { d.showModal(); return; } catch (e) {} }
    d.setAttribute('open', '');
  }
  function dlgClose(d) {
    if (typeof d.close === 'function') { try { d.close(); } catch (e) { d.removeAttribute('open'); } }
    else d.removeAttribute('open');
    d.hidden = true;
  }
  window.openInquiry = function () {
    if (!drawer) {
      drawer = document.createElement('dialog');
      drawer.className = 'drawer'; drawer.hidden = true; drawer.setAttribute('aria-labelledby', 'inquiry-title');
      drawer.innerHTML = '<div class="drawer-head"><h2 id="inquiry-title">' + esc(t('inq.title')) + '</h2><button class="icon-btn" aria-label="' + esc(t('misc.close')) + '" data-close>×</button></div>' +
        '<div class="drawer-body"></div>' +
        '<div class="drawer-foot"><a class="btn btn-whatsapp" data-send-inquiry target="_blank" rel="noopener noreferrer">' + esc(t('inq.send')) + '</a>' +
        '<p class="form-hint" data-inquiry-help>' + esc(t('inq.help')) + '</p>' +
        '<button class="btn btn-outline" data-clear-inquiry>' + esc(t('inq.clear')) + '</button></div>';
      document.body.appendChild(drawer);
      drawer.addEventListener('click', function (e) {
        if (e.target.closest('[data-close]')) dlgClose(drawer);
        if (e.target === drawer) dlgClose(drawer);
        if (e.target.closest('[data-clear-inquiry]')) { inquiryApi.clear(); renderDrawer(); }
        var row = e.target.closest('[data-item]'); if (!row) return;
        var id = Number(row.dataset.item);
        var item = inquiryApi.list().find(function (x) { return x.id === id; });
        if (e.target.closest('[data-remove]')) { inquiryApi.remove(id); renderDrawer(); }
        if (e.target.closest('[data-minus], [data-plus]')) {
          var plus = !!e.target.closest('[data-plus]');
          inquiryApi.setQty(id, Number(item.qty || 1) + (plus ? 1 : -1)); renderDrawer();
        }
      });
      drawer.addEventListener('change', function (e) {
        if (e.target.matches('input')) { var id = Number(e.target.closest('[data-item]').dataset.item); inquiryApi.setQty(id, e.target.value); renderDrawer(); }
      });
      drawer.addEventListener('close', function () { drawer.hidden = true; });
    }
    drawer.querySelector('#inquiry-title').textContent = t('inq.title');
    renderDrawer();
    dlgShow(drawer);
  };

  /* ---------- global clicks ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-open-inquiry]')) { e.preventDefault(); window.openInquiry(); return; }
    var add = e.target.closest('[data-add-inquiry]');
    if (add) {
      e.preventDefault();
      var id = Number(add.dataset.addInquiry);
      inquiryApi.add(id, 1);
      var p = getProducts().find(function (x) { return x.id === id; });
      if (p) toast(t('inq.added') + ' — ' + p.sku);
    }
    var nav = document.querySelector('.site-nav'), toggle = document.querySelector('.nav-toggle');
    if (toggle && e.target.closest('.nav-toggle')) {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    } else if (nav && toggle && e.target.closest('.site-nav a, .site-nav button:not(.lang-btn)')) {
      nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var nav = document.querySelector('.site-nav'), toggle = document.querySelector('.nav-toggle');
      if (nav && nav.classList.contains('open')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
    }
  });

  /* ---------- boot: chrome bits + floating WhatsApp ---------- */
  function boot() {
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
    document.querySelectorAll('[data-product-count]').forEach(function (el) { el.textContent = String(getProducts().length); });
    document.querySelectorAll('[data-whatsapp-link]').forEach(function (a) { a.href = whatsappUrl(t('misc.wa_hello')); });
    updateInquiryCount();
    if (!document.querySelector('.whatsapp-float')) {
      var a = document.createElement('a');
      a.className = 'whatsapp-float'; a.href = whatsappUrl(t('misc.wa_hello')); a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', 'WhatsApp: ' + (cfg.PHONE_DISPLAY || ''));
      a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20.5 11.6a8.6 8.6 0 0 1-12.8 7.5L3 20.5l1.4-4.6a8.6 8.6 0 1 1 16.1-4.3Z"/><path d="M8.1 7.5c-.7.6-.4 2.5 1.4 4.4s3.8 2.6 4.7 2l1-1.1-2-1.3-.9.7a7.7 7.7 0 0 1-2.5-2.6l.6-.9-1.2-2-1.1.8Z"/></svg><span>' + esc(t('misc.chat_whatsapp')) + '</span>';
      document.body.appendChild(a);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  document.addEventListener('xh-lang-changed', boot);
})();
