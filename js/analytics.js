/* Xinhong Leather — Google Analytics 4 (free). Loads only when
   XH_CONFIG.GA_MEASUREMENT_ID is set in js/config.js. Until then this file does nothing. */
(function () {
  'use strict';
  var id = (window.XH_CONFIG && window.XH_CONFIG.GA_MEASUREMENT_ID) || '';
  if (!id || !/^G-[A-Z0-9]{6,}$/.test(id)) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied' });
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  document.head.appendChild(s);
  window.gtag('js', new Date());
  window.gtag('config', id, { anonymize_ip: true });
})();
