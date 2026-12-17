/* 순수안피부과 운영 도메인 전용 GA4. 검수본·로컬에서는 요청하지 않음. */
(function () {
  'use strict';
  if (!['soonsooan.co.kr', 'www.soonsooan.co.kr'].includes(location.hostname)) return;
  var query = new URLSearchParams(location.search);
  var section = query.get('mid') || location.pathname.split('/')[1];
  if (query.has('module') || query.has('act') || /^(counsel|s_3_1|member|admin|manager)$/.test(section)) return;
  if (document.getElementById('soonsooan-ga4-loader')) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', 'G-N8HSXXV24P', {
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
    page_title: '순수안피부과',
    allow_google_signals: false,
    allow_ad_personalization_signals: false
  });
  var script = document.createElement('script');
  script.id = 'soonsooan-ga4-loader';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=G-N8HSXXV24P';
  document.head.appendChild(script);
})();
