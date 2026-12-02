/* 순수안피부과 신규 메인 팝업 (자동 생성: tools/build-live-popup.js · 2026-12-02)
   관리자 '팝업관리 › 팝업' 데이터(#layG_divpopN)를 읽어 새 디자인으로 표시. 오류 시 기존 팝업 유지 */
(function () {
  'use strict';
  if (window.__SSP_LOADED) return; window.__SSP_LOADED = true;
  function cookie(n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  function collect() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll('[id^="layG_divpop"]'));
    return nodes.map(function (n) {
      var no = (n.id.match(/\d+$/) || [''])[0];
      if (cookie('layG_memo' + no) === 'no' + no) return null;          // 기존 '7일간 안띄우기' 선택 존중
      var img = n.querySelector('.pop_middle img'); if (!img) return null; // HTML 방식 팝업은 기존 그대로 둠
      var a = img.closest('a');
      return { node: n, image: img.currentSrc || img.src, alt: img.alt && img.alt !== '팝업 이미지' ? img.alt : '순수안피부과 공지 팝업',
        link: a ? a.href : null, newTab: !!(a && a.target === '_blank') };
    }).filter(Boolean);
  }
  function size(src) {
    return new Promise(function (res) { var i = new Image(); var t = setTimeout(function () { res(null); }, 6000);
      i.onload = function () { clearTimeout(t); res(i.naturalWidth ? [i.naturalWidth, i.naturalHeight] : null); }; i.onerror = function () { clearTimeout(t); res(null); }; i.src = src; });
  }
  function start() {
    try {
      var found = collect(); if (!found.length) return;
      Promise.all(found.map(function (f) { return size(f.image); })).then(function (sz) {
        try {
          var items = []; found.forEach(function (f, i) { if (sz[i]) items.push({ image: f.image, width: sz[i][0], height: sz[i][1], alt: f.alt, link: f.link, newTab: f.newTab }); });
          if (!items.length) return;
          var ver = items.map(function (x) { return x.image.split('/').pop(); }).join('|');
          window.__SSP_CFG = { enabled: true, version: String(ver.length) + ver.replace(/[^a-z0-9]/gi, '').slice(-24), items: items };
          // '오늘 열지 않기'를 누른 방문자: 새 팝업도, 기존 팝업도 띄우지 않음
          try { var d = new Date(), td = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            if (window.localStorage.getItem('ssp-popup-hide-' + window.__SSP_CFG.version) === td) { document.documentElement.classList.add('ssp-on'); var s0 = document.createElement('style'); s0.textContent = 'html.ssp-on [id^="layG_divpop"]{display:none!important}'; document.body.appendChild(s0); return; } } catch (e) {}
          var st = document.createElement('style'); st.id = 'ssp-pop-css'; st.textContent = "\n.ssp-pop{--ease-out:cubic-bezier(.22,1,.36,1);--ease-inout:cubic-bezier(.65,0,.35,1);--navy:#144895;--sky:#77c3e6;--v2-sky:#2e8fd6;--v2-blue:#1f6fb8;--v2-navy:#0b2547;--gnb-h:var(--ssp-gnb,60px);z-index:100000!important;font-family:Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:-.03em;line-height:1.4;text-align:left;-webkit-font-smoothing:antialiased}\n.ssp-pop,.ssp-pop *,.ssp-pop *::before,.ssp-pop *::after{box-sizing:border-box}\n.ssp-pop :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;min-width:0;box-shadow:none;text-transform:none}\n.ssp-pop :where(label){margin:0;font-weight:inherit;max-width:none;display:inline-flex}\n.ssp-pop :where(img){border:0;max-width:none;vertical-align:top}\n.ssp-pop :where(a){text-decoration:none;color:inherit}\n.ssp-pop :where(svg){display:block}\nhtml.ssp-on [id^=\"layG_divpop\"]{display:none!important}\n\n.ssp-pop { --p: var(--pop-s, 1); position: fixed; inset: 0; z-index: 300; overflow: hidden; }\n.ssp-pop:focus { outline: none; }\n.ssp-pop__dim { position: absolute; inset: 0; background: rgb(0 0 0 / .7); opacity: 0; transition: opacity .45s ease; }\n.ssp-pop__panel { position: absolute; left: 50%; top: 160px; max-width: calc(100vw - 32px); opacity: 0; transform: translate3d(-50%, 16px, 0); transition: opacity .55s var(--ease-out), transform .65s var(--ease-out); }\n.ssp-pop.is-open .ssp-pop__dim { opacity: 1; }\n.ssp-pop.is-open .ssp-pop__panel { opacity: 1; transform: translate3d(-50%, 0, 0); }\n\n.ssp-pop__bar { display: flex; justify-content: flex-end; align-items: center; gap: 30px; height: 60px; padding-inline: 0; }\n.ssp-pop.has-overflow:not(.is-mobile) .ssp-pop__bar { padding-inline: 64px; }\n.ssp-pop__today { display: inline-flex; align-items: center; gap: 14px; color: #fff; font-size: 18px; line-height: 40px; cursor: pointer; user-select: none; }\n.ssp-pop__today input { appearance: none; -webkit-appearance: none; flex: none; width: 24px; height: 24px; margin: 0; border: 1px solid #fff; background: transparent; cursor: pointer; display: grid; place-items: center; transition: background-color .25s ease; }\n.ssp-pop__today input::after { content: \"\"; width: 55%; height: 30%; border: solid var(--navy); border-width: 0 0 2px 2px; transform: rotate(-45deg) translate(1px, -1px) scale(0); transition: transform .25s var(--ease-out); }\n.ssp-pop__today input:checked { background: #fff; }\n.ssp-pop__today input:checked::after { transform: rotate(-45deg) translate(1px, -1px) scale(1); }\n.ssp-pop__today input:focus-visible { outline: 2px solid var(--sky); outline-offset: 3px; }\n.ssp-pop__close { flex: none; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: #fff; transition: transform .35s var(--ease-out); }\n.ssp-pop__close img { width: 23px; height: auto; }\n.ssp-pop__close:hover { transform: rotate(90deg); }\n.ssp-pop__close:focus-visible { outline: 3px solid var(--sky); outline-offset: 3px; }\n\n.ssp-pop__stage { position: relative; display: flex; align-items: center; justify-content: center; margin-top: 22px; }\n.ssp-pop__list { display: flex; align-items: flex-start; gap: 18px; max-width: 100%; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; -webkit-overflow-scrolling: touch; }\n.ssp-pop__list::-webkit-scrollbar { display: none; }\n.ssp-pop__list:focus { outline: none; }\n.ssp-pop:not(.has-overflow) .ssp-pop__list { justify-content: center; }\n.ssp-pop.has-overflow:not(.is-mobile) .ssp-pop__list { cursor: grab; }\n.ssp-pop__list.is-dragging { cursor: grabbing; scroll-snap-type: none; }\n.ssp-pop__list.is-dragging .ssp-pop__item { pointer-events: none; }\n.ssp-pop__item { position: relative; flex: none; border-radius: 30px; overflow: hidden; background: #fff; scroll-snap-align: start; scroll-snap-stop: normal; transition: opacity .26s ease, transform .26s ease; }\n.ssp-pop__item.is-leaving { opacity: 0; transform: scale(.94); }\n.ssp-pop__link { display: block; width: 100%; height: 100%; }\n.ssp-pop__item img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .5s var(--ease-out); -webkit-user-drag: none; user-select: none; }\na.ssp-pop__link:hover img, a.ssp-pop__link:focus-visible img { transform: scale(1.03); }\na.ssp-pop__link:focus-visible { outline: 3px solid var(--sky); outline-offset: -3px; border-radius: 30px; }\n\n\n.ssp-pop__x { position: absolute; z-index: 2; top: 14px; right: 14px; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: rgb(255 255 255 / .92); box-shadow: 0 4px 12px rgb(0 0 0 / .18); color: var(--v2-navy, #0b2547); transition: background-color .25s ease, transform .25s ease; }\n.ssp-pop__x svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }\n.ssp-pop__x:hover { background: #fff; transform: scale(1.06); }\n.ssp-pop__x:focus-visible { outline: 3px solid var(--sky); outline-offset: 2px; }\n\n\n.ssp-pop__nav { display: none; flex: none; place-items: center; width: 44px; height: 44px; margin: 0 10px; border-radius: 50%; background: rgb(255 255 255 / .9); color: var(--v2-navy, #0b2547); transition: opacity .25s ease, background-color .25s ease; }\n.ssp-pop__nav svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }\n.ssp-pop__nav:hover:not([disabled]) { background: #fff; }\n.ssp-pop__nav[disabled] { opacity: .3; cursor: default; }\n.ssp-pop__nav:focus-visible { outline: 3px solid var(--sky); outline-offset: 2px; }\n.ssp-pop.has-overflow:not(.is-mobile) .ssp-pop__nav { display: grid; }\n\n\n.ssp-pop__dots { display: flex; justify-content: center; gap: 8px; margin-top: 18px; }\n.ssp-pop__dots:empty { display: none; }\n.ssp-pop__dot { position: relative; width: 8px; height: 8px; padding: 0; border-radius: 4px; background: rgb(255 255 255 / .45); transition: width .3s var(--ease-out), background-color .3s ease; }\n.ssp-pop__dot::before { content: \"\"; position: absolute; inset: -10px -4px; }\n.ssp-pop__dot.is-active { width: 24px; background: #fff; }\n.ssp-pop__dot:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }\n\n\n@media (max-width: 767px) {\n  .ssp-pop__panel { left: 16px; right: 16px; top: calc(var(--gnb-h) + 12px); transform: translate3d(0, 16px, 0); }\n  .ssp-pop.is-open .ssp-pop__panel { transform: none; }\n  .ssp-pop__bar { gap: 16px; height: 44px; }\n  .ssp-pop__today { gap: 8px; font-size: 14px; line-height: 1.4; }\n  .ssp-pop__today input { width: 20px; height: 20px; }\n  .ssp-pop__close { width: 44px; height: 44px; }\n  .ssp-pop__close img { width: 18px; }\n  .ssp-pop__stage { display: block; margin-top: 12px; }\n  .ssp-pop__list { gap: 12px; padding-bottom: 4px; }\n  .ssp-pop:not(.has-overflow) .ssp-pop__list { justify-content: flex-start; }\n  .ssp-pop__item { border-radius: 16px; }\n  a.ssp-pop__link:focus-visible { border-radius: 16px; }\n  .ssp-pop__x { top: 10px; right: 10px; width: 44px; height: 44px; background: rgb(255 255 255 / .9); }\n  .ssp-pop__x svg { width: 15px; height: 15px; }\n  .ssp-pop__dots { margin-top: 12px; }\n}\n@media (prefers-reduced-motion: reduce) {\n  .ssp-pop__dim, .ssp-pop__panel, .ssp-pop__close, .ssp-pop__item, .ssp-pop__item img, .ssp-pop__dot, .ssp-pop__x { transition: none; }\n}\n\n\n.ssp-pop { touch-action: none; }\n.ssp-pop__list { touch-action: pan-x; }\n\n\n.ssp-pop__more { display: none; }\n@media (hover: hover) and (pointer: fine) {\n  a.ssp-pop__link { position: relative; }\n  a.ssp-pop__link::after { content: \"\"; position: absolute; inset: 0; background: linear-gradient(to top, rgb(11 37 71 / .45), rgb(11 37 71 / 0) 45%); opacity: 0; transition: opacity .5s var(--ease-inout); pointer-events: none; }\n  .ssp-pop__more { position: absolute; z-index: 1; left: 50%; bottom: calc(32px * var(--p)); display: inline-flex; align-items: center; gap: .6em; padding: 12px 26px; border-radius: 999px; background: var(--v2-sky, #2e8fd6); color: #fff; font-size: 15px; font-weight: 600; letter-spacing: .08em; white-space: nowrap; box-shadow: 0 8px 20px rgb(11 37 71 / .25); opacity: 0; transform: translate3d(-50%, 12px, 0); transition: opacity .5s var(--ease-inout), transform .5s var(--ease-inout); pointer-events: none; }\n  .ssp-pop__more i { font-style: normal; transition: transform .5s var(--ease-inout); }\n  a.ssp-pop__link:hover::after, a.ssp-pop__link:focus-visible::after { opacity: 1; }\n  a.ssp-pop__link:hover .ssp-pop__more, a.ssp-pop__link:focus-visible .ssp-pop__more { opacity: 1; transform: translate3d(-50%, 0, 0); }\n  a.ssp-pop__link:hover .ssp-pop__more i { transform: translateX(4px); }\n  .ssp-pop__list.is-dragging .ssp-pop__more { opacity: 0; }\n}\n@media (prefers-reduced-motion: reduce) { .ssp-pop__more, .ssp-pop__more i, a.ssp-pop__link::after { transition: none; } }\n";
          document.body.appendChild(st);
          var hd = document.getElementById('header');
          if (hd && window.innerWidth <= 767) document.documentElement.style.setProperty('--ssp-gnb', (hd.getBoundingClientRect().bottom || 60) + 'px');
          run();
        } catch (e) { document.documentElement.classList.remove('ssp-on'); if (window.console) console.warn('[ssp-popup]', e); }
      });
    } catch (e) { if (window.console) console.warn('[ssp-popup]', e); }
  }
  function run() {
    /* =========================================================
       메인 팝업 — 설정은 data/popups.js (켜기/끄기, 이미지·링크 추가·삭제)
       - 한 화면에 PC 최대 3개 · 태블릿 2개 · 모바일 1개(+다음 팝업 살짝 보임). 그보다 많으면 가로 캐러셀
         (scroll-snap · 마우스 드래그 · 트랙패드/휠 · 터치 스와이프 · 좌우 버튼 · 인디케이터)
       - 전체 닫기(X)·바깥 어두운 영역·Esc: 닫기 (다음 방문 때 다시 표시)
       - '오늘 열지 않기' 체크: 이 브라우저에서 오늘(현지 날짜) 하루 동안 표시 안 함 → 바로 닫힘
       - 열려 있는 동안 뒤 페이지 스크롤 멈춤, 키보드 포커스는 팝업 안에서만 이동
       ========================================================= */
    (function () {
      'use strict';
    
      var cfg = window.__SSP_CFG;
      if (!cfg || !cfg.enabled || !cfg.items || !cfg.items.length) return;
    
      var KEY = 'ssp-popup-hide-' + (cfg.version || '1');
      function today() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      }
      try { if (window.localStorage.getItem(KEY) === today()) return; } catch (e) { /* 저장소를 못 쓰면 매번 표시 */ }
    
      function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var GAP_PC = 18, BASE_H = 572;
    
      var items = cfg.items.map(function (it, i) {
        var w = +it.width || 400, h = +it.height || 572;
        var img = '<img src="' + esc(it.image) + '" alt="' + esc(it.alt) + '" width="' + w + '" height="' + h + '" draggable="false">';
        var media = it.link
          ? '<a class="ssp-pop__link" href="' + esc(it.link) + '"' + (it.newTab ? ' target="_blank" rel="noopener"' : '') + ' draggable="false">' + img + '<span class="ssp-pop__more" aria-hidden="true">VIEW MORE <i>→</i></span></a>'
          : '<div class="ssp-pop__link">' + img + '</div>';
        return '<div class="ssp-pop__item" role="group" aria-roledescription="팝업" aria-label="' + (i + 1) + ' / ' + cfg.items.length + '" data-w="' + w + '" data-h="' + h + '">' + media + '</div>';
      }).join('');
    
      var pop = document.createElement('div');
      pop.className = 'ssp-pop';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('data-lenis-prevent', ''); // 2026-12-02: 팝업이 열려 Lenis가 멈춘 동안 터치(세로 성분 섞인 스와이프)를 Lenis가 preventDefault 하지 않게 → 모바일 가로 넘김 정상화. 뒤 페이지 스크롤은 아래 touchmove 처리로 계속 막음
      pop.setAttribute('aria-modal', 'true');
      pop.setAttribute('aria-label', '공지 팝업');
      pop.tabIndex = -1; // 열릴 때 팝업 자체에 포커스 (닫기 버튼에 테두리가 생기지 않게)
      pop.innerHTML =
        '<div class="ssp-pop__dim"></div>' +
        '<div class="ssp-pop__panel">' +
          '<div class="ssp-pop__bar">' +
            '<label class="ssp-pop__today"><input type="checkbox"><span>오늘 열지 않기</span></label>' +
            '<button type="button" class="ssp-pop__close" aria-label="팝업 모두 닫기"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#0b2547" stroke-width="2.2" stroke-linecap="round"/></svg></button>' +
          '</div>' +
          '<div class="ssp-pop__stage">' +
            '<button type="button" class="ssp-pop__nav ssp-pop__nav--prev" aria-label="이전 팝업"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
            '<div class="ssp-pop__list" tabindex="-1">' + items + '</div>' +
            '<button type="button" class="ssp-pop__nav ssp-pop__nav--next" aria-label="다음 팝업"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
          '</div>' +
          '<div class="ssp-pop__dots" role="tablist" aria-label="팝업 위치"></div>' +
        '</div>';
    
      var panel = pop.querySelector('.ssp-pop__panel');
      var list = pop.querySelector('.ssp-pop__list');
      var dots = pop.querySelector('.ssp-pop__dots');
      var prev = pop.querySelector('.ssp-pop__nav--prev');
      var next = pop.querySelector('.ssp-pop__nav--next');
      var check = pop.querySelector('.ssp-pop__today input');
      var closeBtn = pop.querySelector('.ssp-pop__close');
      var lastFocus = null, closed = false;
      function lenis() { return window.SS && window.SS.lenis; }
      function els() { return Array.from(list.querySelectorAll('.ssp-pop__item:not(.is-leaving)')); }
    
      /* ----- 배치: 화면 크기에 맞춰 한 번에 보이는 개수(3/2/1)만큼 뷰포트 폭을 정함. 이미지 비율은 항상 원본 그대로 ----- */
      var perView = 3, overflow = false;
      function layout() {
        var vw = window.innerWidth, vh = window.innerHeight, list0 = els();
        if (!list0.length) return;
        var mobile = vw <= 767;
        perView = vw >= 1025 ? 3 : vw >= 768 ? 2 : 1;
        var n = list0.length, k = Math.min(perView, n);
        var gap = mobile ? 12 : GAP_PC;
        pop.classList.toggle('is-mobile', mobile);
        if (mobile) {
          var side = 16, peek = n > 1 ? 40 : 0;
          var maxH = Math.min(vh * 0.58, 460);
          list0.forEach(function (el) {
            var w = +el.dataset.w, h = +el.dataset.h;
            var iw = vw - side * 2 - peek, ih = iw * h / w;
            if (ih > maxH) { ih = maxH; iw = ih * w / h; }
            el.style.width = Math.round(iw) + 'px'; el.style.height = Math.round(ih) + 'px';
          });
          panel.style.width = (vw - side * 2) + 'px';
          list.style.gap = gap + 'px';
          overflow = n > 1;
        } else {
          // 처음 k개가 한 줄에 들어가도록 배율 계산 (좌우 버튼 자리 포함)
          var navW = n > k ? 64 : 0;
          var baseW = list0.slice(0, k).reduce(function (s, el) { return s + (+el.dataset.w) * (BASE_H / +el.dataset.h); }, 0) + gap * (k - 1);
          var s = Math.min(1, (vw - 48 - navW * 2) / baseW, (vh - 60 - 60 - 22 - (n > k ? 40 : 0)) / BASE_H);
          var H = Math.round(BASE_H * s);
          list0.forEach(function (el) { var w = +el.dataset.w, h = +el.dataset.h; el.style.height = H + 'px'; el.style.width = Math.round(H * w / h) + 'px'; });
          var viewW = list0.slice(0, k).reduce(function (t, el) { return t + parseFloat(el.style.width); }, 0) + gap * (k - 1);
          list.style.gap = gap + 'px';
          list.style.width = Math.round(viewW) + 'px';
          panel.style.width = Math.round(viewW + navW * 2) + 'px';
          panel.style.setProperty('--pop-s', s);
          overflow = n > k;
        }
        if (mobile) list.style.width = '';
        pop.classList.toggle('has-overflow', overflow);
        // 세로 위치: 1920×1080 기준 위 160px, 낮은 화면은 가운데
        var ph = panel.offsetHeight;
        panel.style.top = Math.max(mobile ? 0 : 24, Math.min(mobile ? 9999 : 160, (vh - ph) / 2)) + 'px';
        if (mobile) panel.style.top = '';
        buildDots();
        update();
      }
    
      /* ----- 인디케이터·좌우 버튼: 팝업 개수와 현재 위치에 맞춰 자동 갱신 ----- */
      function pages() { var n = els().length; return overflow ? Math.max(1, n - (pop.classList.contains('is-mobile') ? 1 : perView) + 1) : 1; }
      function buildDots() {
        var p = pages();
        dots.innerHTML = '';
        if (p < 2) return;
        for (var i = 0; i < p; i++) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'ssp-pop__dot'; b.setAttribute('role', 'tab');
          b.setAttribute('aria-label', (i + 1) + '번째 위치로 이동');
          b.dataset.i = i;
          dots.appendChild(b);
        }
      }
      function current() {
        var l = list.scrollLeft, best = 0, d = Infinity;
        els().forEach(function (el, i) { var x = Math.abs(el.offsetLeft - list.offsetLeft - l); if (x < d) { d = x; best = i; } });
        if (list.scrollLeft + list.clientWidth >= list.scrollWidth - 2) best = pages() - 1;
        return Math.min(best, pages() - 1);
      }
      function update() {
        var c = current(), p = pages();
        Array.from(dots.children).forEach(function (b, i) { b.classList.toggle('is-active', i === c); b.setAttribute('aria-selected', i === c ? 'true' : 'false'); });
        prev.disabled = !overflow || list.scrollLeft <= 2;
        next.disabled = !overflow || list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
        void p;
      }
      function goTo(i) {
        var e = els()[Math.max(0, Math.min(i, els().length - 1))];
        if (e) list.scrollTo({ left: e.offsetLeft - list.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
      }
      dots.addEventListener('click', function (e) { var b = e.target.closest('.ssp-pop__dot'); if (b) goTo(+b.dataset.i); });
      prev.addEventListener('click', function () { goTo(current() - 1); });
      next.addEventListener('click', function () { goTo(current() + 1); });
      var raf = 0;
      list.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    
      /* ----- 마우스 드래그로 넘기기 (놓으면 가장 가까운 팝업에 스냅). 드래그 후에는 링크가 열리지 않게 ----- */
      var drag = null, moved = false;
      list.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0 || !overflow || e.target.closest('.ssp-pop__x')) return;
        drag = { x: e.clientX, l: list.scrollLeft }; moved = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x;
        if (!moved && Math.abs(dx) > 5) { moved = true; list.classList.add('is-dragging'); }
        if (moved) list.scrollLeft = drag.l - dx;
      });
      window.addEventListener('pointerup', function () {
        if (!drag) return;
        drag = null;
        if (moved) { list.classList.remove('is-dragging'); goTo(current()); }
      });
      list.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    
      /* ----- 개별 닫기: 목록에서 바로 빼고 남은 팝업 재정렬 ----- */
      list.addEventListener('click', function (e) {
        var x = e.target.closest('.ssp-pop__x');
        if (!x) return;
        e.preventDefault();
        var item = x.closest('.ssp-pop__item');
        var idx = els().indexOf(item);
        item.classList.add('is-leaving');
        var finish = function () {
          item.remove();
          if (!els().length) { close(check.checked); return; }
          layout();
          var rest = els();
          // 남은 팝업 기준으로 위치 다시 맞춤 (끝을 넘지 않게, 가장 가까운 팝업에 스냅)
          var to = rest[Math.min(Math.max(0, idx - (idx >= rest.length ? 1 : 0)), Math.max(0, pages() - 1))];
          if (to) list.scrollTo({ left: Math.min(to.offsetLeft - list.offsetLeft, list.scrollWidth - list.clientWidth), behavior: 'auto' });
          update();
          var f = rest[Math.min(idx, rest.length - 1)].querySelector('.ssp-pop__x');
          if (f) f.focus({ preventScroll: true });
        };
        if (reduce) finish(); else setTimeout(finish, 260);
      });
    
      function open() {
        document.documentElement.classList.add('ssp-on');
        document.body.appendChild(pop);
        lastFocus = document.activeElement;
        if (lenis()) lenis().stop();
        layout();
        requestAnimationFrame(function () { requestAnimationFrame(function () { pop.classList.add('is-open'); pop.focus({ preventScroll: true }); }); });
      }
      function close(hideToday) {
        if (closed) return;
        closed = true;
        if (hideToday) { try { window.localStorage.setItem(KEY, today()); } catch (e) {} }
        pop.classList.remove('is-open');
        if (lenis()) lenis().start();
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', layout);
        setTimeout(function () { pop.remove(); }, 650);
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }
      function onKey(e) {
        if (e.key === 'Escape') { close(false); return; }
        if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && overflow && pop.contains(document.activeElement) && !e.target.matches('input')) {
          e.preventDefault(); goTo(current() + (e.key === 'ArrowRight' ? 1 : -1)); return;
        }
        if (e.key !== 'Tab') return;
        var f = Array.from(pop.querySelectorAll('a, button:not([disabled]), input')).filter(function (el) { return el.offsetParent !== null && !el.closest('.is-leaving'); });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
      // 키보드로 화면 밖 팝업에 포커스가 가면 그 팝업이 보이도록
      list.addEventListener('focusin', function (e) {
        var item = e.target.closest('.ssp-pop__item');
        if (!item || !overflow) return;
        var l = item.offsetLeft - list.offsetLeft, r = l + item.offsetWidth;
        if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) goTo(els().indexOf(item));
      });
    
      check.addEventListener('change', function () { if (check.checked) setTimeout(function () { close(true); }, 250); });
      closeBtn.addEventListener('click', function () { close(check.checked); });
      pop.querySelector('.ssp-pop__dim').addEventListener('click', function () { close(false); });
      document.addEventListener('keydown', onKey);
      window.addEventListener('resize', layout);
      // 터치 기기: 팝업 뒤 페이지가 스크롤되지 않게 (팝업 띠는 옆으로 넘김 가능)
      pop.addEventListener('touchmove', function (e) { if (!e.target.closest('.ssp-pop__list')) e.preventDefault(); }, { passive: false });
      // 휠: 뒤 페이지 스크롤 막기. 팝업 띠 위에서는 트랙패드 가로 스크롤·세로 휠을 가로 이동으로 사용
      var wheelLock = 0;
      pop.addEventListener('wheel', function (e) {
        if (overflow && e.target.closest('.ssp-pop__list')) {
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // 트랙패드 가로 스크롤은 그대로 (놓으면 스냅)
          var now = Date.now();
          if (Math.abs(e.deltaY) > 8 && now > wheelLock) { wheelLock = now + 500; goTo(current() + (e.deltaY > 0 ? 1 : -1)); }
        }
        e.preventDefault();
      }, { passive: false });
    
      // 메인 배너가 먼저 뜬 뒤 살짝 늦게 등장
      setTimeout(open, 500);
    })();
    
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
