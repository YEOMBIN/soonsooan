/* =========================================================
   HERO 1번 배너 — 의료장비 2단 역방향 무한 롤링 (2026-12-02)
   - 후면 1단(브이빔·피코웨이·아스트로돔·LDM·더마샤인): 오른쪽 → 왼쪽 / 전면 2단(튠·브이로·울쎄라·써마지·벨라소닉): 왼쪽 → 오른쪽
   - 배치·크기: 피그마 PC(412:2760, 1920×1180) · 모바일(425:4620, 390×700) 좌표 그대로. 1·2단 사이 그라데이션 유지
     PC·태블릿: 기존 장비 이미지와 같은 무대(아래 정렬, 1180 기준 배율) / 모바일: 390×700 기준, 높이에 맞춰 축소(CTA와 겹치지 않게)
   - 무한 반복: 장비 묶음 한 주기 폭만큼 정확히 이동(linear) + 화면을 채울 만큼 묶음 복제 → 이음새·빈 공간 없음
   - 속도: 실제 이동 거리 기준(px/s, 배율 반영) — 후면 느리게, 전면 조금 빠르게(깊이감)
   - 1번 배너가 보일 때 · 재생 중일 때 · 화면 안에 있을 때만 움직임 / 정지 버튼·모션 감소 설정 연동
   - Web Animations API(브라우저 합성) 사용 — GSAP·Lenis·HERO 슬라이더와 독립. 실패 시 기존 합성 이미지 그대로
   ========================================================= */
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  var slide = hero && hero.querySelector('.hero__slide--1');
  var pic = slide && slide.querySelector('.hero__media--devices');
  if (!pic || !Element.prototype.animate) return;
  var ref = pic.querySelector('img');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mq = window.matchMedia('(max-width: 767px)');
  var V = '?v=20261203g';
  var DIR = 'assets/img/banner/roll/';

  // 장비 이미지(피그마 PC 노드 크기, 1.5배 해상도 webp)
  var IMG = {
    vbeam: ['back-1-vbeam', '브이빔 퍼펙타'], picoway: ['back-2-picoway', '피코웨이'], astrodome: ['back-3-astrodome', '아스트로돔'], ldm: ['back-4-ldm', 'LDM'], dermashine: ['back-5-dermashine', '더마샤인'],
    tune: ['front-1-tune', '악센트프라임(튠페이스)'], vro: ['front-2-vro', '브이로 어드밴스'], ulthera: ['front-3-ulthera', '울쎄라피 프라임'], thermage: ['front-4-thermage', '써마지 FLX'], bella: ['front-5-bellasonic', '벨라소닉']
  };
  // 레이아웃(디자인 단위): top = 프레임 위에서 행 위쪽, items = [이름, 묶음 안 x, 폭, 높이, (행 위쪽에서 내림)], period = 묶음 반복 간격, speed = 디자인 px/초
  // rows: 뒤 → 앞 순서(레이어 순서), dir -1 = 왼쪽으로 / +1 = 오른쪽으로. fades: 해당 행 바로 뒤(앞 행 아래)에 깔리는 그라데이션
  var L = {
    pc: { frameW: 1920, frameH: 1180, fit: 'fill', rows: [
        { name: 'back', dir: -1, top: 508, speed: 22, period: 1756, startX: 108, items: [['vbeam', 0, 300, 714], ['picoway', 352, 300, 679], ['astrodome', 680, 307, 766], ['ldm', 986, 360, 699], ['dermashine', 1374, 330, 659, 13]] },
        { name: 'front', dir: 1, top: 672, speed: 28, period: 1926, startX: 2, items: [['tune', 0, 373, 798], ['vro', 382, 422, 891], ['ulthera', 814, 387, 787], ['thermage', 1211, 280, 940], ['bella', 1501, 416, 621]] } ], // 피그마 436:4827 배치, 앞줄 위로(737→672)
      fades: [{ after: 0, top: 690, h: 490, css: 'linear-gradient(180deg, rgba(200,234,254,0) 0%, rgba(200,234,254,.85) 30%, #c8eafe 52%, #c8eafe 100%)' }] }, // 뒷줄 하단·바퀴를 덮는 진한 블루(앞줄 뒤에만)
    m: { frameW: 390, frameH: 700, fit: 'fill', rows: [ // 피그마 430:2762 (3단)
        { name: 'r1', dir: -1, top: 262, speed: 10, period: 396, startX: 4, items: [['ldm',0,115,224], ['bella',136,133,199], ['dermashine',294,106,211]] },
        { name: 'r2', dir: 1, top: 360, speed: 12, period: 369, startX: -14, items: [['vbeam',0,108,257], ['picoway',126,108,244], ['astrodome',233,111,276]] },
        { name: 'r3', dir: -1, top: 448, speed: 14, period: 616, startX: 8, items: [['ulthera',0,155,315], ['thermage',159,112,376], ['tune',272,149,319], ['vro',439,169,356]] } ],
      fades: [{ after: 0, top: 312, h: 150, css: 'linear-gradient(180deg, rgba(214,234,250,0) 0%, rgba(214,234,250,.7) 35%, rgba(214,234,250,.95) 62%, #d6eafa 100%)' }, // 피그마 430:2762: 1단 하단 옅게(뒤 장비가 살짝 비침)
        { after: 1, top: 390, h: 310, css: 'linear-gradient(180deg, rgba(206,229,250,0) 0%, rgba(206,229,250,.78) 18%, rgba(206,229,250,.96) 34%, #cee5fa 46%, #cee5fa 100%)' }] }
  };

  var root = document.createElement('div');
  root.className = 'hroll';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', '순수안피부과 보유 장비: ' + Object.keys(IMG).map(function (k) { return IMG[k][1]; }).join(', '));
  pic.insertAdjacentElement('afterend', root);

  var rows = {}, anims = [], built = '';
  function img(key, w, h, k, fit, clone) {
    var el = document.createElement('img');
    el.src = DIR + IMG[key][0] + '.webp' + V; el.alt = ''; el.decoding = 'async'; el.draggable = false;
    el.className = 'hroll__item hroll__item--' + key + (fit === 'cover' ? ' is-cover' : '');
    el.style.width = (w * k).toFixed(2) + 'px'; el.style.height = (h * k).toFixed(2) + 'px';
    return el;
  }
  function build() {
    var mobile = mq.matches, cfg = mobile ? L.m : L.pc;
    var W = hero.clientWidth, H = hero.clientHeight;
    var k, cx, bottom;
    if (mobile) { k = Math.min(W / cfg.frameW, H / cfg.frameH); cx = W / 2; bottom = H; }
    else { k = ref.offsetHeight / cfg.frameH; cx = ref.offsetLeft + ref.offsetWidth / 2; bottom = ref.offsetTop + ref.offsetHeight; }
    if (!k || !isFinite(k)) return;
    var key = [mobile, W, H, k.toFixed(4)].join('|');
    if (key === built) return; built = key;
    anims.forEach(function (a) { a.cancel(); }); anims = [];
    root.innerHTML = '';
    var frameTop = bottom - cfg.frameH * k, frameLeft = cx - cfg.frameW / 2 * k;
    // 후면 1단 꼭대기가 CTA 버튼과 겹치는 경우에만 필요한 만큼 아래로(피그마 좌표 우선)
    var btn = slide.querySelector('.hero__btn');
    if (btn) { // 등장 모션(transform) 중 위치가 아니라 레이아웃 위치 기준
      var by = btn.offsetHeight, el = btn; while (el && el !== hero) { by += el.offsetTop; el = el.offsetParent; }
      if (el === hero) { var need = by + Math.max(24, 30 * k) - (frameTop + cfg.rows[0].top * k); if (need > 0) frameTop += need; } }
    var fadeOf = {};
    cfg.fades.forEach(function (fd) {
      var el = document.createElement('div'); el.className = 'hroll__fade';
      el.style.cssText = 'top:' + (frameTop + fd.top * k) + 'px;height:' + (fd.h * k) + 'px;background:' + fd.css;
      fadeOf[fd.after] = el;
    });
    cfg.rows.forEach(function (r, i) {
      var P = Math.round(r.period * k); // 정수 px 주기 → 반복 지점 이음새 없음
      var row = document.createElement('div'); row.className = 'hroll__row hroll__row--' + r.name;
      row.style.top = (frameTop + r.top * k) + 'px';
      var track = document.createElement('div'); track.className = 'hroll__track';
      var x0 = frameLeft + r.startX * k;
      x0 = Math.round(x0 - Math.ceil(x0 / P) * P); // x0 ≤ 0
      var copies = Math.ceil((W - x0) / P) + 2;
      for (var c = 0; c < copies; c++) r.items.forEach(function (it) {
        var el = img(it[0], it[2], it[3], k, cfg.fit);
        el.style.left = (c * P + Math.round(it[1] * k)) + 'px';
        if (it[4]) el.style.top = Math.round(it[4] * k) + 'px';
        track.appendChild(el);
      });
      track.style.width = (copies * P) + 'px';
      track.style.left = x0 + 'px';
      row.style.height = (Math.max.apply(null, r.items.map(function (it) { return it[3]; })) * k) + 'px';
      row.appendChild(track);
      root.appendChild(row);
      if (fadeOf[i]) root.appendChild(fadeOf[i]); // 다음(앞) 행 아래에만 깔림
      var from = r.dir < 0 ? 0 : -P, to = r.dir < 0 ? -P : 0;
      var dur = (P / (r.speed * k)) * 1000;
      anims.push(track.animate([{ transform: 'translate3d(' + from + 'px,0,0)' }, { transform: 'translate3d(' + to + 'px,0,0)' }], { duration: dur, iterations: Infinity, easing: 'linear' }));
    });
    slide.classList.add('has-roll');
    sync();
  }

  var visible = true;
  function sync() {
    var run = visible && !document.hidden && !reduce.matches && slide.classList.contains('is-active') && !hero.classList.contains('is-paused');
    anims.forEach(function (a) { if (run && a.playState !== 'running') a.play(); else if (!run && a.playState === 'running') a.pause(); });
  }
  new IntersectionObserver(function (en) { visible = en[0].isIntersecting; sync(); }, { threshold: 0 }).observe(hero);
  new MutationObserver(sync).observe(hero, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(sync).observe(slide, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', sync);
  if (reduce.addEventListener) reduce.addEventListener('change', sync);

  var rt = 0;
  function onResize() { clearTimeout(rt); rt = setTimeout(build, 120); }
  window.addEventListener('resize', onResize);
  if (mq.addEventListener) mq.addEventListener('change', onResize);
  if (ref.complete) build(); else { ref.addEventListener('load', build, { once: true }); ref.addEventListener('error', build, { once: true }); }
  // 참조 이미지가 늦게 자리 잡는 경우 대비 한 번 더
  window.addEventListener('load', function () { built = ''; build(); }, { once: true });
})();
