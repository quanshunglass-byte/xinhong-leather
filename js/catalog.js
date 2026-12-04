/* Xinhong Leather — catalog page: search, filters, sort, load-more, CSV export. */
(function () {
  'use strict';
  var PAGE_SIZE = 24;
  var shown = PAGE_SIZE;
  var state = { q: '', material: '', price: '', sort: 'featured' };

  function el(id) { return document.getElementById(id); }
  function products() { return (window.getProducts ? window.getProducts() : (window.DEFAULT_CATALOG || [])).slice(); }

  function priceBand(p) {
    if (p.price == null) return 'por';
    if (p.price < 30) return 'u30';
    if (p.price < 60) return '3060';
    if (p.price < 90) return '6090';
    return '90p';
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = products().filter(function (p) {
      if (state.material && p.materialEn !== state.material) return false;
      if (state.price && priceBand(p) !== state.price) return false;
      if (q) {
        var hay = (p.sku + ' ' + p.materialEn + ' ' + (p.dimensions || '') + ' ' + (p.colors || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    if (state.sort === 'pasc') list.sort(function (a, b) { return (a.price == null ? 1e9 : a.price) - (b.price == null ? 1e9 : b.price); });
    else if (state.sort === 'pdesc') list.sort(function (a, b) { return (b.price == null ? -1 : b.price) - (a.price == null ? -1 : a.price); });
    else if (state.sort === 'sku') list.sort(function (a, b) { return String(a.sku).localeCompare(String(b.sku)); });
    return list;
  }

  function render() {
    var grid = el('catalog-grid');
    var list = filtered();
    var total = list.length;
    var slice = list.slice(0, shown);
    grid.innerHTML = slice.length ? slice.map(function (p) { return window.renderCard(p); }).join('') :
      '<div class="empty" style="grid-column:1/-1"><h3>' + window.esc(window.xhT('cat.no_results')) + '</h3><p>' + window.esc(window.xhT('cat.no_results_hint')) + '</p></div>';
    el('result-count').textContent = window.xhT('cat.results').replace('{n}', String(total)).replace('{total}', String(products().length));
    var more = el('load-more');
    more.hidden = shown >= total;
    more.textContent = window.xhT('cat.load_more') + ' (' + Math.min(shown, total) + ' / ' + total + ')';
    /* scroll-reveal for newly added cards */
    if (window.xhObserveReveals) window.xhObserveReveals();
  }

  function populateMaterials() {
    var sel = el('f-material');
    var mats = [];
    products().forEach(function (p) { if (mats.indexOf(p.materialEn) === -1) mats.push(p.materialEn); });
    mats.sort();
    var cur = sel.value;
    sel.innerHTML = '<option value="">' + window.esc(window.xhT('cat.all_materials')) + '</option>' +
      mats.map(function (m) {
        var label = window.xhTranslateMaterial ? window.xhTranslateMaterial(m) : m;
        var count = products().filter(function (p) { return p.materialEn === m; }).length;
        return '<option value="' + window.esc(m) + '">' + window.esc(label) + ' (' + count + ')</option>';
      }).join('');
    sel.value = cur;
  }

  function csvEscape(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function downloadCSV() {
    var list = filtered();
    var rows = [['SKU', 'Material', 'Price (USD)', 'Dimensions', 'Colors', 'Image', 'Product page']];
    list.forEach(function (p) {
      rows.push([p.sku, p.materialEn, p.price == null ? 'Price on request' : Number(p.price).toFixed(2),
        p.dimensions || '', (p.colors || []).join('; '), p.image, 'product.html?id=' + p.id]);
    });
    var csv = rows.map(function (r) { return r.map(csvEscape).join(','); }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'xinhong-leather-catalog.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function boot() {
    if (!el('catalog-grid')) return;
    populateMaterials();
    /* restore state from URL (?q=, ?material=) */
    try {
      var u = new URLSearchParams(window.location.search);
      if (u.get('q')) { state.q = u.get('q'); el('f-search').value = state.q; }
      if (u.get('material')) { state.material = u.get('material'); el('f-material').value = state.material; }
    } catch (e) {}
    el('f-search').addEventListener('input', function (e) { state.q = e.target.value; shown = PAGE_SIZE; render(); });
    el('f-material').addEventListener('change', function (e) { state.material = e.target.value; shown = PAGE_SIZE; render(); });
    el('f-price').addEventListener('change', function (e) { state.price = e.target.value; shown = PAGE_SIZE; render(); });
    el('f-sort').addEventListener('change', function (e) { state.sort = e.target.value; shown = PAGE_SIZE; render(); });
    el('load-more').addEventListener('click', function () { shown += PAGE_SIZE; render(); });
    el('clear-filters').addEventListener('click', function () {
      state = { q: '', material: '', price: '', sort: 'featured' }; shown = PAGE_SIZE;
      el('f-search').value = ''; el('f-material').value = ''; el('f-price').value = ''; el('f-sort').value = 'featured';
      render();
    });
    el('download-csv').addEventListener('click', downloadCSV);
    document.addEventListener('xh-lang-changed', function () { populateMaterials(); render(); });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
