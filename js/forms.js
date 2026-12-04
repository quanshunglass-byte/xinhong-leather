/* Xinhong Leather — quote + contact forms.
   Behaviour (see README § Forms):
   - Validates all fields client-side (required, email format, 10 MB file cap)
     and shows inline errors in the visitor's language.
   - Honeypot field + output escaping guard against spam / XSS.
   - If FORM_ENDPOINT is set in js/config.js: POSTs JSON there and reports
     the real result (success or the server's error).
   - If it is empty (default): does NOT show a fake success. It saves the
     inquiry locally, offers a downloadable .txt copy, opens WhatsApp with
     the full inquiry prefilled, and says so plainly on the page. */
(function () {
  'use strict';
  var cfg = window.XH_CONFIG || {};
  var MAX_BYTES = (cfg.MAX_FILE_MB || 10) * 1024 * 1024;

  function $(form, name) { return form.elements[name]; }
  function setErr(form, name, msg) {
    var input = $(form, name);
    if (!input) return;
    var errEl = form.querySelector('[data-err="' + name + '"]');
    if (errEl) errEl.textContent = msg || '';
    if (input.setAttribute) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }

  function readForm(form) {
    var d = {};
    ['name', 'company', 'country', 'email', 'phone', 'product', 'quantity', 'customization', 'shipping', 'message'].forEach(function (k) {
      var f = $(form, k);
      d[k] = f ? String(f.value).trim() : '';
    });
    return d;
  }

  function validate(form, d, isQuote) {
    var ok = true;
    function need(k, test) {
      var bad = test ? !test(d[k]) : !d[k];
      setErr(form, k, bad ? window.xhT('form.err_required') : '');
      if (bad) ok = false;
    }
    need('name');
    need('email', function (v) { return validEmail(v); });
    if ($(form, 'email') && d.email && !validEmail(d.email)) setErr(form, 'email', window.xhT('form.err_email'));
    need('message');
    if (isQuote) { need('country'); need('quantity'); }
    var fileInput = $(form, 'attachment');
    if (fileInput && fileInput.files && fileInput.files[0]) {
      var f = fileInput.files[0];
      if (f.size > MAX_BYTES) { setErr(form, 'attachment', window.xhT('form.err_file_size')); ok = false; }
      else setErr(form, 'attachment', '');
    }
    return ok;
  }

  function inquiryText(d, list) {
    var lines = ['Hello Xinhong Leather,', '', 'New inquiry from the website:', ''];
    lines.push('Name: ' + d.name);
    if (d.company) lines.push('Company: ' + d.company);
    if (d.country) lines.push('Country: ' + d.country);
    lines.push('Email: ' + d.email);
    if (d.phone) lines.push('Phone / WhatsApp: ' + d.phone);
    if (d.product) lines.push('Product: ' + d.product);
    if (d.quantity) lines.push('Quantity: ' + d.quantity);
    if (d.customization) lines.push('Customization: ' + d.customization);
    if (d.shipping) lines.push('Shipping destination: ' + d.shipping);
    if (list && list.length) {
      lines.push('', 'Inquiry list:');
      list.forEach(function (item) {
        var p = window.findProduct ? window.findProduct(item.id) : null;
        if (p) lines.push('• ' + p.sku + ' — quantity: ' + item.qty + ' (' + p.materialEn + ')');
      });
    }
    lines.push('', 'Message:', d.message);
    return lines.join('\n');
  }

  function downloadTxt(text, filename) {
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function showStatus(form, kind, title, html) {
    var box = form.querySelector('.form-status');
    if (!box) return;
    box.className = 'form-status show ' + kind;
    box.innerHTML = '<h3>' + window.esc(title) + '</h3>' + html;
    if (typeof box.scrollIntoView === 'function') box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function handleSubmit(e) {
    e.preventDefault();
    var form = e.target;
    var isQuote = form.id === 'quote-form';
    /* honeypot: bots fill it, humans never see it */
    var hp = form.querySelector('.hp input');
    if (hp && hp.value) return; /* silently drop spam */
    var d = readForm(form);
    if (!validate(form, d, isQuote)) {
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      return;
    }
    var list = (window.inquiryApi ? window.inquiryApi.list() : []);
    var text = inquiryText(d, list);
    var submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    function fallbackNoEndpoint() {
      /* Save locally + downloadable copy + WhatsApp — never a fake success. */
      try {
        var saved = JSON.parse(window.localStorage.getItem('xh_inquiry_submissions') || '[]');
        saved.push({ at: new Date().toISOString(), data: d });
        window.localStorage.setItem('xh_inquiry_submissions', JSON.stringify(saved));
      } catch (err) {}
      var wa = window.whatsappUrl(text);
      showStatus(form, 'warn', window.xhT('form.fallback_title'),
        '<p>' + window.esc(window.xhT('form.fallback_text')) + '</p>' +
        '<p><a class="btn btn-whatsapp" href="' + window.esc(wa) + '" target="_blank" rel="noopener noreferrer">' + window.esc(window.xhT('form.send_whatsapp_alt')) + '</a> ' +
        '<button type="button" class="btn btn-outline" data-download-txt>' + window.esc(window.xhT('form.download_txt')) + '</button></p>');
      var dl = form.querySelector('[data-download-txt]');
      if (dl) dl.addEventListener('click', function () { downloadTxt(text, 'xinhong-inquiry.txt'); });
      window.open(wa, '_blank', 'noopener,noreferrer');
      if (submitBtn) submitBtn.disabled = false;
    }

    if (cfg.FORM_ENDPOINT) {
      fetch(cfg.FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ _subject: 'Website inquiry — ' + d.name, _honeypot: '', data: d, inquiry_list: list })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        showStatus(form, 'ok', window.xhT('form.success_title'), '<p>' + window.esc(window.xhT('form.success_text')) + '</p>');
        form.reset();
        if (window.inquiryApi) window.inquiryApi.clear();
      }).catch(function (err) {
        showStatus(form, 'err', window.xhT('form.error_title'),
          '<p>' + window.esc(window.xhT('form.error_text')) + '</p>' +
          '<p><a class="btn btn-whatsapp" href="' + window.esc(window.whatsappUrl(text)) + '" target="_blank" rel="noopener noreferrer">' + window.esc(window.xhT('form.send_whatsapp_alt')) + '</a></p>');
      }).finally(function () { if (submitBtn) submitBtn.disabled = false; });
    } else {
      fallbackNoEndpoint();
    }
  }

  function prefill() {
    var q = document.getElementById('qf-product');
    if (!q) return;
    try {
      var u = new URLSearchParams(window.location.search);
      var sku = u.get('product');
      if (sku) q.value = sku;
      var list = window.inquiryApi ? window.inquiryApi.list() : [];
      if (!sku && list.length) {
        q.value = list.map(function (item) {
          var p = window.findProduct ? window.findProduct(item.id) : null;
          return p ? p.sku + ' × ' + item.qty : '';
        }).filter(Boolean).join(', ');
      }
    } catch (e) {}
  }

  function boot() {
    ['quote-form', 'contact-form'].forEach(function (id) {
      var f = document.getElementById(id);
      if (f) f.addEventListener('submit', handleSubmit);
    });
    prefill();
    document.addEventListener('xh-lang-changed', prefill);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
