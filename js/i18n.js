/* Xinhong Leather — six-language system (EN / ZH / AR / HI / FR / ES).
   No translation widget, no paid API. Dictionaries live in i18n/*.json.
   Language: ?lang=xx wins, then localStorage 'xh_lang', then browser, else EN.
   Arabic sets dir="rtl" and lang="ar" on <html>. */
(function () {
  'use strict';
  var LANGS = {
    en: { name: 'English', native: 'English', dir: 'ltr' },
    zh: { name: 'Chinese (Simplified)', native: '中文', dir: 'ltr' },
    ar: { name: 'Arabic', native: 'العربية', dir: 'rtl' },
    hi: { name: 'Hindi', native: 'हिन्दी', dir: 'ltr' },
    fr: { name: 'French', native: 'Français', dir: 'ltr' },
    es: { name: 'Spanish', native: 'Español', dir: 'ltr' }
  };
  var DEFAULT_LANG = 'en';
  var cache = {};
  var current = DEFAULT_LANG;
  var currentDict = {};

  function getParam() {
    try { var v = new URLSearchParams(window.location.search).get('lang'); return v && LANGS[v] ? v : null; } catch (e) { return null; }
  }
  function stored() { try { var v = window.localStorage.getItem('xh_lang'); return v && LANGS[v] ? v : null; } catch (e) { return null; } }
  function detect() {
    var p = getParam(); if (p) return p;
    var s = stored(); if (s) return s;
    try { var b = (navigator.language || 'en').slice(0, 2).toLowerCase(); if (LANGS[b]) return b; } catch (e) {}
    return DEFAULT_LANG;
  }

  function loadDict(lang) {
    if (cache[lang]) return Promise.resolve(cache[lang]);
    return fetch('/i18n/' + lang + '.json').then(function (r) {
      if (!r.ok) throw new Error('i18n ' + lang + ' HTTP ' + r.status);
      return r.json();
    }).then(function (d) { cache[lang] = d; return d; });
  }

  function lookup(key, dict) {
    var parts = key.split('.');
    var node = dict;
    for (var i = 0; i < parts.length; i++) { if (node == null) return undefined; node = node[parts[i]]; }
    return typeof node === 'string' ? node : undefined;
  }

  window.xhT = function (key) {
    var v = lookup(key, currentDict);
    if (v !== undefined) return v;
    var en = cache.en;
    if (en) { var f = lookup(key, en); if (f !== undefined) return f; }
    return key;
  };
  window.xhLang = function () { return current; };
  window.xhLangs = LANGS;

  /* Material / colour dictionaries live inside each i18n file under
     "materials" and "colors" (English source string -> translation). */
  window.xhTranslateMaterial = function (en) {
    var m = currentDict.materials || {};
    return m[en] || en;
  };
  window.xhTranslateColor = function (en) {
    var c = currentDict.colors || {};
    return c[en] || en;
  };

  function applyToDom() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = window.xhT(el.getAttribute('data-i18n'));
      if (v !== el.getAttribute('data-i18n')) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var v = window.xhT(el.getAttribute('data-i18n-html'));
      if (v !== el.getAttribute('data-i18n-html')) el.innerHTML = v;
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      el.setAttribute('placeholder', window.xhT(el.getAttribute('data-i18n-ph')));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      el.setAttribute('aria-label', window.xhT(el.getAttribute('data-i18n-aria')));
    });
    /* per-page meta title / description */
    var page = document.body.getAttribute('data-page') || 'index';
    if (document.body.getAttribute('data-product-id')) page = null; /* static product page: keep unique title/description */
    var mt = page ? lookup('meta.' + page + '.title', currentDict) : null;
    var md = page ? lookup('meta.' + page + '.description', currentDict) : null;
    if (mt) document.title = mt;
    if (md) { var m = document.querySelector('meta[name="description"]'); if (m) m.setAttribute('content', md); }
    /* language selector label */
    var lbl = document.querySelector('[data-lang-label]');
    if (lbl) lbl.textContent = LANGS[current].native;
    document.querySelectorAll('.lang-menu button').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-lang') === current));
    });
  }

  function setLang(lang, opts) {
    opts = opts || {};
    if (!LANGS[lang]) lang = DEFAULT_LANG;
    return loadDict(lang).then(function (dict) {
      current = lang; currentDict = dict;
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
      document.documentElement.dir = LANGS[lang].dir;
      try { window.localStorage.setItem('xh_lang', lang); } catch (e) {}
      applyToDom();
      /* re-render dynamic content (catalog cards, product detail) */
      document.dispatchEvent(new CustomEvent('xh-lang-changed', { detail: { lang: lang } }));
      if (!opts.silent) {
        /* keep ?lang= in the URL without reloading */
        try {
          var u = new URL(window.location.href);
          u.searchParams.set('lang', lang);
          window.history.replaceState(null, '', u.toString());
        } catch (e) {}
      }
      return lang;
    }).catch(function () {
      if (lang !== DEFAULT_LANG) return setLang(DEFAULT_LANG, opts);
    });
  }
  window.xhSetLang = setLang;

  function buildLangMenu() {
    var menu = document.querySelector('.lang-menu');
    if (!menu) return;
    menu.innerHTML = Object.keys(LANGS).map(function (code) {
      return '<button type="button" role="menuitemradio" data-lang="' + code + '" aria-checked="' + String(code === current) + '">' +
        '<span>' + LANGS[code].native + '</span><b>' + LANGS[code].name + '</b></button>';
    }).join('');
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]');
      if (!b) return;
      menu.classList.remove('open');
      setLang(b.getAttribute('data-lang'));
    });
  }

  function boot() {
    buildLangMenu();
    var btn = document.querySelector('.lang-btn');
    var menu = document.querySelector('.lang-menu');
    if (btn && menu) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = menu.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.lang-select')) { menu.classList.remove('open'); if (btn) btn.setAttribute('aria-expanded', 'false'); }
      });
    }
    /* preload English as fallback, then apply detected language */
    loadDict('en').then(function () { return setLang(detect(), { silent: true }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
