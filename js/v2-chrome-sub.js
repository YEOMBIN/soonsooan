/* =========================================================
   서브페이지 공통 레이아웃 보조 (tools/build-chrome.js 가 pages/** 에 넣음)
   - html.v2c-sub 표시(상단 고정 헤더만큼 본문 내림, 헤더 흰 배경)
   - 현재 페이지 메뉴 활성화: GNB 1Depth 밑줄 + 드롭다운·모바일 메뉴의 해당 링크 강조, 모바일 메뉴는 해당 그룹 펼침
   - 메인 전용 모션(GSAP·Lenis·배너 등)은 불러오지 않음
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('v2c-sub');

  var here = location.pathname.replace(/\/index\.html$/, '/');
  var file = here.split('/').pop();
  // 게시글 상세(notice-글번호.html)는 순수안 소식 그룹
  var GROUP = { about: 0, premium: 1, treatment: 2, consult: 3, news: 4 };
  var folder = here.split('/').slice(-2, -1)[0];
  var gi = GROUP[folder];

  function same(a) { try { return new URL(a.getAttribute('href'), location.href).pathname === location.pathname; } catch (e) { return false; } }

  var gnbItems = Array.from(document.querySelectorAll('.v2c .gnb__item'));
  var drawerItems = Array.from(document.querySelectorAll('.v2c .drawer__item'));
  if (gi != null && gnbItems[gi]) gnbItems[gi].classList.add('is-current');

  var exact = Array.from(document.querySelectorAll('.v2c .gnb__drop a, .v2c .drawer a')).filter(same);
  // 상세 글은 목록 링크(공지사항/칼럼)를 현재로 — 칼럼 시리즈는 칼럼으로
  if (!exact.length && /^notice-\d+\.html$/.test(file)) {
    var isColumn = /\[(순수안 보톡스 가이드|울쎄라피 프라임)/.test(document.title + ' ' + (document.querySelector('h1, .np_18px, .title') || {}).textContent);
    var target = isColumn ? 'column.html' : 'notice.html';
    exact = Array.from(document.querySelectorAll('.v2c .gnb__drop a, .v2c .drawer a')).filter(function (a) { return /news\/[a-z]+\.html$/.test(a.getAttribute('href')) && a.getAttribute('href').endsWith(target); });
  }
  exact.forEach(function (a) { a.setAttribute('aria-current', 'page'); });

  // 모바일 메뉴: 현재 그룹을 펼친 상태로
  var di = drawerItems[gi];
  if (di) {
    var btn = di.querySelector('.drawer__toggle');
    var sub = btn && document.getElementById(btn.getAttribute('aria-controls'));
    // 메뉴가 닫힌 상태에서 높이 애니메이션을 돌리면 높이 0으로 멈추므로, 열린 상태만 미리 지정
    if (btn && sub) { btn.setAttribute('aria-expanded', 'true'); sub.hidden = false; sub.style.height = ''; }
  }
})();
