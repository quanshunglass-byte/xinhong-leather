/* Xinhong Leather — page chrome: loader, scroll reveal, hero parallax, home page. */
(function () {
  'use strict';
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var finePointer = false;
  try { finePointer = window.matchMedia('(pointer: fine)').matches; } catch (e) {}

  /* loader: hide once the page is ready (never trap the user) */
  function hideLoader() {
    var l = document.querySelector('.loader');
    if (l) l.classList.add('done');
  }
  window.addEventListener('load', function () { setTimeout(hideLoader, 250); });
  setTimeout(hideLoader, 2500); /* safety: never block content */

  /* scroll reveal */
  var observer = null;
  function observeReveals() {
    var els = document.querySelectorAll('.reveal:not(.in)');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); observer.unobserve(en.target); }
        });
      }, { threshold: 0.12 });
    }
    els.forEach(function (el) { observer.observe(el); });
  }
  window.xhObserveReveals = observeReveals;

  /* hero mouse parallax — fine pointers only, disabled with reduced motion */
  function heroParallax() {
    var hero = document.querySelector('.hero-visual');
    if (!hero || reduceMotion || !finePointer) return;
    var layers = hero.querySelectorAll('[data-depth]');
    hero.closest('.hero').addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      layers.forEach(function (layer) {
        var depth = parseFloat(layer.getAttribute('data-depth') || '10');
        layer.style.transform = 'translate(' + (dx * depth) + 'px,' + (dy * depth) + 'px)';
      });
    });
    hero.closest('.hero').addEventListener('mouseleave', function () {
      layers.forEach(function (layer) { layer.style.transform = ''; });
    });
  }

  /* home page: featured styles + material counts (derived from data.js only) */
  function renderHome() {
    var feat = document.getElementById('featured-grid');
    if (feat && window.renderCard) {
      var picks = [1, 7, 14, 22, 9, 3, 12, 19].map(function (id) { return window.findProduct(id); }).filter(Boolean);
      feat.innerHTML = picks.map(function (p) { return window.renderCard(p); }).join('');
    }
    var mats = document.getElementById('materials-grid');
    if (mats) {
      var counts = {};
      window.getProducts().forEach(function (p) { counts[p.materialEn] = (counts[p.materialEn] || 0) + 1; });
      var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 5);
      mats.innerHTML = top.map(function (m) {
        var label = window.xhTranslateMaterial ? window.xhTranslateMaterial(m) : m;
        var n = counts[m];
        return '<a class="mat-card" href="catalog.html?material=' + encodeURIComponent(m) + '" style="text-decoration:none;color:inherit">' +
          '<b>' + window.esc(label) + '</b><span>' + n + ' ' + window.esc(window.xhT('home.styles_word')) + ' · ' + window.esc(window.xhT('home.view')) + ' →</span></a>';
      }).join('');
    }
    observeReveals();
  }

  function boot() {
    observeReveals();
    heroParallax();
    renderHome();
    document.addEventListener('xh-lang-changed', renderHome);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
