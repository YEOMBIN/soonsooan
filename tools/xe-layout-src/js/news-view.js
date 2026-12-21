/* 순수안 소식 목록(운영) — 갤러리 / 목록 보기 전환. 페이지 번호는 XE 가 주소(?page=N)로 처리하므로 여기서는 보기만 바꿈.
   선택은 ?view=list 또는 브라우저에 기억(검수용 news-pager.js 의 보기 전환과 같은 동작) */
(function () {
  'use strict';
  var root = document.querySelector('.snews');
  if (!root || !root.querySelector('.snews__view')) return;
  var KEY = 'ss-news-view';
  function initial() {
    var m = location.search.match(/[?&]view=(list|gallery)/);
    if (m) return m[1];
    try { return localStorage.getItem(KEY) === 'list' ? 'list' : 'gallery'; } catch (e) { return 'gallery'; }
  }
  function setView(v) {
    root.classList.toggle('is-view-list', v === 'list');
    [].forEach.call(root.querySelectorAll('.snews__view [data-view]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.snews__view [data-view]') : null;
    if (!b) return;
    var v = b.getAttribute('data-view');
    try { localStorage.setItem(KEY, v); } catch (err) {}
    setView(v);
  });
  setView(initial());
})();

/* 검색 열기·닫기 (2026-12-21) */
(function () {
  var b = document.querySelector('[data-search-toggle]'), f = document.getElementById('snews-search');
  if (!b || !f) return;
  if (f.classList.contains('is-open')) b.setAttribute('aria-expanded', 'true');
  b.addEventListener('click', function () {
    var open = !f.classList.contains('is-open');
    f.classList.toggle('is-open', open); b.setAttribute('aria-expanded', String(open));
    if (open) { var i = f.querySelector('input[type=search]'); if (i) i.focus(); }
  });
})();
