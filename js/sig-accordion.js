/* =========================================================
   Signature Solution — 모바일(≤767px) 세로 아코디언 (2026-11-21, 2026-12-02 자동 중앙 스크롤)
   - 첫 카드 기본 펼침, 다른 카드를 누르면 기존 카드는 닫히고 그 카드가 펼쳐짐
   - 펼친 카드를 다시 누르면 닫힘 / 펼친 카드의 'view more'를 누르면 상세 페이지로 이동
   - 펼칠 때: 펼쳐진 뒤의 카드가 '헤더 아래 실제 가시 영역'의 세로 중앙에 오도록 자동 스크롤
     · 최종 높이는 전환을 잠시 끈 상태에서 미리 측정(그리기 전에 되돌려 깜빡임 없음)
     · 매 프레임 카드의 실제 위치 기준으로 목표 위치까지 ease-in-out 이동 → 위쪽 카드가 접히며 생기는 높이 변화도 자동 보정
     · 연속 클릭: 진행 중 이동을 취소하고 현재 위치에서 다시 시작(튐 없음) / 사용자가 화면을 만지면 자동 이동 중단
     · Lenis가 있으면 Lenis로 이동해 내부 스크롤 값과 어긋나지 않게 함
   - 닫을 때: 누른 카드의 화면 위치를 그대로 고정(기존 동작)
   - PC·태블릿은 기존 카드 + hover 그대로 (이 스크립트는 아무것도 하지 않음)
   ========================================================= */
(function () {
  'use strict';

  var grid = document.querySelector('#treatment .tgrid');
  if (!grid) return;
  var cards = Array.from(grid.querySelectorAll('.tgcard'));
  var gnb = document.getElementById('gnb');
  var mq = window.matchMedia('(max-width: 767px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var DUR = 380;      // 카드 펼침 전환 시간(CSS와 동일)
  var SCROLL = 620;   // 자동 스크롤 시간 — 펼침보다 조금 길게, 부드럽게 마무리
  var EDGE = 12;      // 카드가 가시 영역보다 클 때 헤더 아래 여백

  function setOpen(card, open) {
    card.classList.toggle('is-open', open);
    card.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function apply() {
    if (mq.matches) {
      grid.classList.add('is-acc');
      var any = cards.some(function (c) { return c.classList.contains('is-open'); });
      cards.forEach(function (c, i) { setOpen(c, any ? c.classList.contains('is-open') : i === 0); });
    } else {
      grid.classList.remove('is-acc');
      cards.forEach(function (c) { c.classList.remove('is-open'); c.removeAttribute('aria-expanded'); });
    }
  }

  /* ----- 스크롤 도우미 ----- */
  function lenis() { return window.SS && window.SS.lenis; }
  function scrollToY(y) {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    y = Math.max(0, Math.min(max, y));
    if (lenis()) lenis().scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }
  function viewH() { return window.visualViewport ? window.visualViewport.height : window.innerHeight; }
  function headerH() { return gnb ? gnb.getBoundingClientRect().bottom : 0; }
  // CSS의 cubic-bezier(.65, 0, .35, 1)에 가까운 ease-in-out
  function ease(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  // 펼쳐진 뒤 카드 높이를 미리 측정 (전환 없이 상태만 바꿔 읽고 즉시 되돌림)
  function finalHeight(card, nextOpen) {
    var prev = cards.map(function (c) { return c.classList.contains('is-open'); });
    grid.classList.add('is-measuring');
    cards.forEach(function (c) { setOpen(c, c === card ? nextOpen : false); });
    var h = card.getBoundingClientRect().height;
    cards.forEach(function (c, i) { setOpen(c, prev[i]); });
    void grid.offsetHeight;               // 되돌린 상태를 확정
    grid.classList.remove('is-measuring');
    void grid.offsetHeight;               // 전환 기준점 확정
    return h;
  }

  var run = 0; // 진행 중 애니메이션 토큰 (연속 클릭·사용자 조작 시 취소)
  function cancel() { run++; document.documentElement.style.overflowAnchor = ''; }
  ['touchstart', 'wheel'].forEach(function (ev) { window.addEventListener(ev, cancel, { passive: true }); });

  // 카드의 화면 위치를 startTop → endTop 으로 이동 (endTop 이 null 이면 위치 고정)
  var root = document.documentElement;
  function follow(card, endTop, dur) {
    var id = ++run;
    root.style.overflowAnchor = 'none'; // 브라우저 스크롤 고정과 이중 보정되지 않게(이동 중에만)
    var startTop = card.getBoundingClientRect().top;
    var t0 = performance.now();
    (function step(t) {
      if (id !== run) return; // 새 클릭·사용자 조작으로 취소됨 (다음 실행이 overflowAnchor 관리)
      var p = Math.min(1, (t - t0) / dur);
      var want = endTop == null ? startTop : startTop + (endTop - startTop) * ease(p);
      var d = card.getBoundingClientRect().top - want;
      if (Math.abs(d) > 0.5) scrollToY(window.scrollY + d);
      if (p < 1 || t - t0 < DUR + 80) requestAnimationFrame(step);
      else root.style.overflowAnchor = '';
    })(t0);
  }

  function centerTop(h) {
    var top = headerH();
    var avail = viewH() - top;
    return h <= avail - EDGE * 2 ? top + (avail - h) / 2 : top + EDGE;
  }

  cards.forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (!mq.matches) return;
      var open = card.classList.contains('is-open');
      if (open && e.target.closest('.tgcard__more')) return; // 상세 페이지로 이동
      e.preventDefault();
      if (open) { // 닫기: 위치 고정
        follow(card, null, DUR);
        setOpen(card, false);
        return;
      }
      var h = finalHeight(card, true);
      var target = centerTop(h);
      cards.forEach(function (c) { if (c !== card) setOpen(c, false); });
      setOpen(card, true);
      if (reduce.matches) { // 모션 최소화: 전환이 끝난 뒤 한 번에 이동
        cancel();
        requestAnimationFrame(function () { scrollToY(window.scrollY + card.getBoundingClientRect().top - target); });
        return;
      }
      follow(card, target, SCROLL);
    });
  });

  apply();
  if (mq.addEventListener) mq.addEventListener('change', apply);
})();
