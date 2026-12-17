#!/usr/bin/env node
/* 순수안 가시안 — 공통 레이아웃(헤더·GNB·모바일 메뉴·대표전화·푸터·퀵메뉴·TOP)을 모든 서브페이지에 적용
   사용: 프로젝트 폴더에서  node tools/build-chrome.js
   - 원본은 메인 index.html 하나. 메인을 고친 뒤 이 도구를 다시 돌리면 pages/ 아래 모든 페이지에 똑같이 반영됨
   - pages/**.html 에 <!-- v2c:… --> 표시 구간으로 넣으므로 여러 번 실행해도 중복되지 않음(구간만 교체)
   - css/v2-chrome.css : 메인 CSS 중 공통 영역 규칙만 뽑아 .v2c 안으로 한정 + 기존 페이지 CSS 침범 차단(초기화 층)
   - 기존 헤더(#header)·푸터(#footer)·모바일 메뉴(#modal-nav)는 지우지 않고 숨김 → 기존 본문 스크립트가 참조해도 오류 없음
   - 서브 배너·페이지 타이틀·카테고리 탭·본문은 손대지 않음 */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const VER = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '') + (process.env.CHROME_REV || 'c');

/* ---------- 1. 메인에서 공통 마크업 추출 ---------- */
const index = read('index.html');
function block(startRe, endTag) {
  const m = index.match(startRe); if (!m) throw new Error('not found: ' + startRe);
  const s = m.index; const e = index.indexOf(endTag, s); if (e < 0) throw new Error('no end: ' + endTag);
  return index.slice(s, e + endTag.length);
}
let header = block(/<header class="gnb"/, '</header>');
let callbar = block(/<a class="callbar"/, '</a>');
let footer = block(/<footer class="fr-footer foot"/, '</footer>').replace('class="fr-footer foot"', 'class="foot"').replace(/ data-fr-content/g, '');
let quick = block(/<aside class="quick"/, '</aside>');
// 메인 기준 상대경로 → {R}(루트) 기준. 메인 안쪽 앵커(#location 등)는 메인으로 이동
function rel(html) {
  return html.replace(/\b(href|src|srcset)="([^"]*)"/g, (m, a, v) => {
    if (/^(https?:|tel:|mailto:|javascript:|data:|\{R\})/.test(v)) return m;
    if (v.startsWith('#')) return `${a}="{R}index.html${v}"`;
    return `${a}="{R}${v}"`;
  });
}
header = rel(header); callbar = rel(callbar); footer = rel(footer); quick = rel(quick);

/* ---------- 2. CSS 추출 ---------- */
function stripComments(css) { return css.replace(/\/\*[\s\S]*?\*\//g, ''); }
// 아주 단순한 CSS 파서: { selector, body } 또는 { at, children|raw }
function parse(css) {
  const out = []; let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i); if (open < 0) break;
    const head = css.slice(i, open).trim();
    // 짝 맞는 } 찾기
    let depth = 1, j = open + 1;
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    const inner = css.slice(open + 1, j - 1);
    if (/^@(media|supports)/.test(head)) out.push({ at: head, children: parse(inner) });
    else if (head.startsWith('@')) out.push({ at: head, raw: inner });
    else out.push({ selector: head, body: inner.trim() });
    i = j;
  }
  return out;
}
const CHROME = /\.(gnb|drawer|foot|quick|callbar|skip-link)(?![\w-])|\.(gnb|drawer|foot|quick|callbar)(__|--)/;
function prefixSel(sel) {
  sel = sel.trim();
  const m = sel.match(/^(html|body)([^\s>+~]*)\s*(.*)$/);
  if (m) return m[3] ? `${m[1]}${m[2]} .v2c ${m[3]}` : `${m[1]}${m[2]}`;
  return `.v2c ${sel}`;
}
function serialize(nodes) {
  return nodes.map(n => {
    if (n.children) { const c = serialize(n.children); return c.trim() ? `${n.at} {\n${c}}\n` : ''; }
    if (n.raw != null) return `${n.at} {${n.raw}}\n`;
    return `${n.selector} { ${n.body} }\n`;
  }).join('');
}
// filter: (selector) => 새 선택자 or null
function pick(nodes, fn) {
  return nodes.map(n => {
    if (n.children) return { at: n.at, children: pick(n.children, fn) };
    if (n.raw != null) return /^@keyframes/.test(n.at) ? n : null;
    const sels = n.selector.split(',').map(s => fn(s.trim())).filter(Boolean);
    return sels.length ? { selector: sels.join(', '), body: n.body } : null;
  }).filter(Boolean);
}
const files = {};
for (const f of ['base', 'header', 'footer', 'quick', 'location', 'v2', 'v2-qa']) files[f] = parse(stripComments(read(`css/${f}.css`)));

let css = `/* 자동 생성 — node tools/build-chrome.js (원본: index.html · css/*.css). 직접 고치지 말고 원본을 고친 뒤 다시 생성 */\n`;
css += read('css/fonts.css') + '\n';
// :root 변수 (base·v2·v2-qa, 미디어 포함)
for (const f of ['base', 'v2', 'v2-qa']) css += serialize(pick(files[f], s => s === ':root' ? ':root' : null));
// 초기화 층: 기존 페이지 CSS(전역 태그·.gnb·.foot 등)가 새 공통 영역에 스며들지 않게 (SVG는 제외 — 속성값 유지)
css += `.v2c :where(*:not(svg, svg *)) { all: revert; }\n`;
// hidden 속성의 숨김은 크롬에서 속성 기본 스타일이라 위 초기화에 같이 풀림 → 다시 숨김
css += `.v2c [hidden]:not([hidden="until-found"]) { display: none !important; }\n`;
// 메인 body 글꼴 설정 → .v2c 로
css += `.v2c { font-family: var(--f-sans); color: var(--ink); letter-spacing: -0.05em; word-break: keep-all; -webkit-font-smoothing: antialiased; line-height: normal; font-size: 16px; text-align: left; }\n`;
// base.css 태그 리셋 → .v2c 안으로
const TAG = /^(\*|[a-z][a-z0-9]*)(::?[\w-]+)*$|^:focus-visible$/;
css += serialize(pick(files.base, s => (TAG.test(s) && !/^(html|body)\b/.test(s)) ? `.v2c ${s}` : null));
css += serialize(pick(files.base, s => /\.skip-link/.test(s) ? prefixSel(s) : null));
// 공통 영역 규칙
for (const f of ['header', 'footer', 'quick']) css += serialize(pick(files[f], s => /fr-(main|on|footer)/.test(s) ? null : prefixSel(s)));
for (const f of ['location', 'v2', 'v2-qa']) css += serialize(pick(files[f], s => (CHROME.test(s) && !/fr-(main|on|footer)/.test(s)) ? prefixSel(s) : null));
// 서브페이지 전용
css += `
/* ===== 서브페이지 전용 ===== */
#header, #footer, #modal-nav, #modal-nav + .modal-backdrop { display: none !important; }
html.v2c-sub body { padding-top: var(--gnb-h) !important; }
.v2c--sub .gnb::before { opacity: 1; }
.v2c .gnb__item.is-current > .gnb__link::after { transform: scaleX(1); }
.v2c .gnb__drop a[aria-current="page"], .v2c .drawer a[aria-current="page"] { color: var(--v2-sky, #2e8fd6); font-weight: 600; }
.v2c--sub .foot { position: relative; z-index: 1; }
.v2c--top { position: relative; z-index: 1000; }
.v2c--bottom { position: relative; z-index: 5; clear: both; }
`;
// 기존 상세페이지 가로 넘침 수정(선택자 그대로, 접두사 없이)
css += "\n" + read('css/legacy-fix.css');
fs.writeFileSync(path.join(ROOT, 'css/v2-chrome.css'), css);

/* ---------- 3. 페이지에 주입 ---------- */
function walk(d) { return fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []); }
const pages = walk('pages');
function put(html, name, where, content) {
  const re = new RegExp(`<!-- v2c:${name} -->[\\s\\S]*?<!-- /v2c:${name} -->\\n?`);
  const blockTxt = `<!-- v2c:${name} -->${content}<!-- /v2c:${name} -->\n`;
  if (re.test(html)) return html.replace(re, blockTxt);
  return where(html, blockTxt);
}
let n = 0;
for (const f of pages) {
  const depth = f.split(path.sep).length - 1;
  const R = '../'.repeat(depth);
  const fill = s => s.replace(/\{R\}/g, R);
  let h = fs.readFileSync(path.join(ROOT, f), 'utf8');
  h = put(h, 'head', (x, b) => x.replace(/<\/head>/i, b + '</head>'),
    `<link rel="stylesheet" href="${R}css/v2-chrome.css?v=${VER}">`);
  h = put(h, 'top', (x, b) => x.replace(/(<body[^>]*>)/i, '$1\n' + b),
    `<div class="v2c v2c--sub v2c--top">${fill(header)}</div>`);
  h = put(h, 'bottom', (x, b) => x.replace(/<\/body>/i, b + '</body>'),
    `<div class="v2c v2c--sub v2c--bottom">${fill(callbar)}\n${fill(footer)}\n${fill(quick)}</div>`);
  h = put(h, 'js', (x, b) => x.replace(/<\/body>/i, b + '</body>'),
    `<script src="${R}js/navigation.js?v=${VER}"></script><script src="${R}js/quick.js?v=${VER}"></script><script src="${R}js/v2-chrome-sub.js?v=${VER}"></script>`);
  fs.writeFileSync(path.join(ROOT, f), h); n++;
}
console.log('v2-chrome.css', (css.length / 1024).toFixed(1) + 'KB', '· 페이지', n, '· 버전', VER);
