#!/usr/bin/env node
/* 운영 홈페이지(XE main_layout)용 신규 팝업 단일 파일 생성
   사용: node tools/build-live-popup.js  →  tools/live-popup/ssp-popup.js
   - 원본: js/popup.js + css/popup.css (가시안과 같은 동작·디자인). 클래스는 ssp-pop 으로 바꿔 운영 CSS와 분리
   - 데이터: 운영 관리자 '팝업관리 › 팝업'(레이아웃 팝업 2칸)이 출력한 #layG_divpopN 의 이미지·링크·새창 여부를 읽음
     (관리자 기능·DB·기존 팝업 마크업 변경 없음)
   - 안전장치: 새 팝업이 정상 생성된 뒤에만 기존 팝업을 숨김. 오류·이미지 실패 시 기존 팝업 그대로
   - 운영 적용: layouts/main_layout/layout.html 의 </body> 바로 앞에 1줄
       <script src="/layouts/main_layout/ssp-popup/ssp-popup.js?v=버전" defer></script>
     롤백: 그 1줄 삭제(또는 파일 삭제) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
let js = fs.readFileSync(path.join(ROOT, 'js/popup.js'), 'utf8');
let css = fs.readFileSync(path.join(ROOT, 'css/popup.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// 클래스 이름 분리: .pop / pop__ → ssp-pop
css = css.replace(/\.pop__/g, '.ssp-pop__').replace(/\.pop(?![\w-])/g, '.ssp-pop');
js = js.replace(/(['".\s])pop__/g, '$1ssp-pop__').replace(/className = 'pop'/, "className = 'ssp-pop'");
// 설정 출처·닫기 아이콘·저장 키
js = js.replace('var cfg = window.SS_POPUPS;', 'var cfg = window.__SSP_CFG;');
js = js.replace(/<img src="assets\/img\/popup\/icon-close\.svg" alt="" width="25" height="29">/,
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#0b2547" stroke-width="2.2" stroke-linecap="round"/></svg>');
js = js.replace("var KEY = 'ss-popup-hide-' + (cfg.version || '1');", "var KEY = 'ssp-popup-hide-' + (cfg.version || '1');");
// 성공적으로 열리면 기존 팝업 숨김 신호
js = js.replace('function open() {', 'function open() {\n    document.documentElement.classList.add(\'ssp-on\');');
if (!/__SSP_CFG/.test(js) || !/ssp-pop__list/.test(js) || /\bpop__/.test(js.replace(/ssp-pop__/g, ''))) throw new Error('변환 확인 실패');

const base = `
.ssp-pop{--ease-out:cubic-bezier(.22,1,.36,1);--ease-inout:cubic-bezier(.65,0,.35,1);--navy:#144895;--sky:#77c3e6;--v2-sky:#2e8fd6;--v2-blue:#1f6fb8;--v2-navy:#0b2547;--gnb-h:var(--ssp-gnb,60px);z-index:100000!important;font-family:Pretendard,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:-.03em;line-height:1.4;text-align:left;-webkit-font-smoothing:antialiased}
.ssp-pop,.ssp-pop *,.ssp-pop *::before,.ssp-pop *::after{box-sizing:border-box}
.ssp-pop :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;min-width:0;box-shadow:none;text-transform:none}
.ssp-pop :where(label){margin:0;font-weight:inherit;max-width:none;display:inline-flex}
.ssp-pop :where(img){border:0;max-width:none;vertical-align:top}
.ssp-pop :where(a){text-decoration:none;color:inherit}
.ssp-pop :where(svg){display:block}
html.ssp-on [id^="layG_divpop"]{display:none!important}
`;
const out = `/* 순수안피부과 신규 메인 팝업 (자동 생성: tools/build-live-popup.js · ${new Date().toISOString().slice(0, 10)})
   관리자 '팝업관리 › 팝업' 데이터(#layG_divpopN)를 읽어 새 디자인으로 표시. 오류 시 기존 팝업 유지 */
(function () {
  'use strict';
  if (window.__SSP_LOADED) return; window.__SSP_LOADED = true;
  function cookie(n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  function collect() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll('[id^="layG_divpop"]'));
    return nodes.map(function (n) {
      var no = (n.id.match(/\\d+$/) || [''])[0];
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
          var st = document.createElement('style'); st.id = 'ssp-pop-css'; st.textContent = ${JSON.stringify(base + css)};
          document.body.appendChild(st);
          var hd = document.getElementById('header');
          if (hd && window.innerWidth <= 767) document.documentElement.style.setProperty('--ssp-gnb', (hd.getBoundingClientRect().bottom || 60) + 'px');
          run();
        } catch (e) { document.documentElement.classList.remove('ssp-on'); if (window.console) console.warn('[ssp-popup]', e); }
      });
    } catch (e) { if (window.console) console.warn('[ssp-popup]', e); }
  }
  function run() {
${js.split('\n').map(l => '    ' + l).join('\n')}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
`;
fs.mkdirSync(path.join(ROOT, 'tools/live-popup'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'tools/live-popup/ssp-popup.js'), out);
console.log('ssp-popup.js', (out.length / 1024).toFixed(1) + 'KB');
