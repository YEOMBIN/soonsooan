/* 순수안 V2 — 유튜브·블로그 캐시가 오래됐으면 뒤에서 갱신 요청만 보냄(화면은 이전 캐시로 이미 그려짐) */
(function () {
  'use strict';
  var f = window.SS_FEEDS;
  if (!f || !f.stale) return;
  var url = '/layouts/soonsooan_v2/lib/refresh.php';
  try {
    if (navigator.sendBeacon) { navigator.sendBeacon(url); return; }
    var x = new XMLHttpRequest(); x.open('POST', url, true); x.send();
  } catch (e) { /* 실패해도 화면에는 영향 없음 */ }
})();
