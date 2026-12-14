/* 2026-12-14 로그인 페이지 전용
   1) PC: Contact Us 섹션이 첫 화면 아래 끝까지 채우도록 섹션 시작 위치를 CSS 변수로 전달
   2) 하단 푸터 모션: 메인 페이지와 같은 FooterReveal 값으로 적용(본문 = 대표전화 바까지) */
(function () {
  'use strict';
  var root = document.documentElement;
  var lb = document.querySelector('.lbrand');
  function setTop() {
    if (!lb) return;
    root.style.setProperty('--lbrand-top', Math.round(lb.getBoundingClientRect().top + window.scrollY) + 'px');
    root.style.setProperty('--lbrand-h', Math.round(lb.offsetHeight) + 'px');
  }
  setTop();
  window.addEventListener('load', setTop);
  window.addEventListener('resize', setTop, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setTop);

  // 공통 하단 블록(tools/build-chrome.js 생성)은 손대지 않고 여기서 표시만 붙임
  var foot = document.querySelector('.v2c--bottom .foot');
  var inner = foot && foot.querySelector('.foot__inner');
  if (foot) foot.classList.add('fr-footer');
  if (inner) inner.setAttribute('data-fr-content', '');

  if (window.FooterReveal) {
    window.FooterReveal.init({ main: '.v2c--bottom .callbar', footer: '.v2c .fr-footer', minWidth: 768, fromY: -100, fromScale: 0.9, fromOpacity: 0 });
  }
})();

/* Contact Us 배경 전환: 대표전화 바 아래(푸터)가 화면에 드러나기 시작하면 연한 배경, 다시 올라가면 원래 진한 블루 */
(function () {
  'use strict';
  var lb = document.querySelector('.lbrand');
  var bar = document.querySelector('.v2c--bottom .callbar');
  if (!lb || !bar) return;
  var ticking = false;
  function check() {
    ticking = false;
    lb.classList.toggle('is-light', bar.getBoundingClientRect().bottom < window.innerHeight - 2);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
  window.addEventListener('resize', check, { passive: true });
  check();
})();

/* Contact Us 등장: 화면에 들어오면 한 번 부드럽게 나타남 */
(function () {
  'use strict';
  var lb = document.querySelector('.lbrand');
  if (!lb || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (lb.getBoundingClientRect().top < window.innerHeight * 0.85) return; // 처음부터 보이는 화면이면 그대로
  lb.classList.add('reveal-ready');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { lb.classList.add('is-in'); io.disconnect(); } });
  }, { rootMargin: '0px 0px -15% 0px' });
  io.observe(lb);
})();

/* 로그인 영역 하단 영문 띠: 메인(js/marquee.js)과 같은 속도로 오른쪽으로 끊김 없이 흐름. 화면 밖·동작 줄이기 설정이면 멈춤 */
(function () {
  'use strict';
  var track = document.querySelector('.lmarq__track');
  if (!track) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.from(track.children).forEach(function (n) { track.appendChild(n.cloneNode(true)); });
  var w = 0, x = 0, last = 0, visible = false;
  function measure() { w = track.scrollWidth / 2; if (x <= -w || x > 0) x = -w / 2; }
  measure(); x = -w / 2;
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  function speed() { return (70 * Math.min(1, window.innerWidth / 1920) + 18) * 0.6; }
  function frame(t) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    if (!visible || document.hidden || reduce || !w) return;
    x += speed() * dt;
    if (x >= 0) x -= w;
    track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
  }
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { rootMargin: '100px 0px' }).observe(track.parentNode);
  if (!reduce) track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
  requestAnimationFrame(frame);
})();
