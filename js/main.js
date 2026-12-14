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

  /* hero 3D stage — mouse tilt + layered depth, fine pointers only */
  function heroParallax() {
    var hero = document.querySelector('.hero-visual');
    if (!hero || reduceMotion || !finePointer) return;
    var layers = hero.querySelectorAll('[data-depth]');
    var raf = null;
    hero.closest('.hero').addEventListener('mousemove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        var r = hero.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        hero.style.transform = 'rotateY(' + (dx * 9) + 'deg) rotateX(' + (-dy * 7) + 'deg)';
        layers.forEach(function (layer) {
          var depth = parseFloat(layer.getAttribute('data-depth') || '10');
          layer.style.translate = (dx * depth) + 'px ' + (dy * depth) + 'px';
        });
      });
    });
    hero.closest('.hero').addEventListener('mouseleave', function () {
      hero.style.transform = '';
      layers.forEach(function (layer) { layer.style.translate = ''; });
    });
  }

  /* pointer tilt + glare for product cards (event delegation, dynamic-safe) */
  function cardTilt() {
    if (reduceMotion || !finePointer) return;
    var current = null;
    var raf = null;
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest ? e.target.closest('.card') : null;
      if (current && current !== card) {
        current.classList.remove('tilting');
        current.style.transform = '';
        current = null;
      }
      if (!card) return;
      current = card;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        if (!current) return;
        var r = current.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        current.classList.add('tilting');
        current.style.setProperty('--mx', (px * 100) + '%');
        current.style.setProperty('--my', (py * 100) + '%');
        current.style.transform = 'rotateY(' + ((px - .5) * 11) + 'deg) rotateX(' +
          ((.5 - py) * 9) + 'deg) translateY(-6px)';
      });
    }, { passive: true });
    document.addEventListener('pointerleave', function () {
      if (current) { current.classList.remove('tilting'); current.style.transform = ''; current = null; }
    });
  }

  /* marquee strip: material names from catalog data (decorative) */
  function renderMarquee() {
    var track = document.getElementById('marquee-track');
    if (!track || !window.getProducts) return;
    var counts = {};
    window.getProducts().forEach(function (p) { counts[p.materialEn] = (counts[p.materialEn] || 0) + 1; });
    var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 8);
    var items = top.map(function (m) {
      return window.xhTranslateMaterial ? window.xhTranslateMaterial(m) : m;
    });
    items.push('OEM / ODM', '199 ' + window.xhT('home.styles_word'));
    var html = items.map(function (t) {
      return '<span>' + window.esc(t) + ' <b>✦</b></span>';
    }).join('');
    track.innerHTML = html + html; /* duplicated for seamless loop */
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
        return '<a class="mat-card" href="/catalog/?material=' + encodeURIComponent(m) + '" style="text-decoration:none;color:inherit">' +
          '<b>' + window.esc(label) + '</b><span>' + n + ' ' + window.esc(window.xhT('home.styles_word')) + ' · ' + window.esc(window.xhT('home.view')) + ' →</span></a>';
      }).join('');
    }
    observeReveals();
  }

  function boot() {
    observeReveals();
    heroParallax();
    cardTilt();
    renderHome();
    renderMarquee();
    document.addEventListener('xh-lang-changed', function () { renderHome(); renderMarquee(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
