#!/usr/bin/env node
/* 순수안 리디자인 → XE 1.8 운영 적용용 레이아웃 패키지 생성기 (운영 서버에는 아무것도 보내지 않음)
   사용: node tools/build-xe-layout.js <출력폴더>
   결과: <출력폴더>/layouts/soonsooan_v2/  (운영 서버 /layouts/soonsooan_v2/ 에 그대로 올리는 새 폴더)
         <출력폴더>/preview/               (로컬 모의 렌더링 — XE 없이 화면·리소스 검수용)
   원칙
   - 원본은 검수용 index.html · css · js · assets. 검수용을 고친 뒤 이 도구를 다시 돌리면 운영용이 다시 만들어짐
   - noindex 는 절대 넣지 않음(마지막에 검사). 서버 접속 정보·계정은 어디에도 쓰지 않음
   - XE 템플릿은 '{' 바로 뒤 글자를 명령으로 해석함(2026-12-11 사고). 생성물에서 의도하지 않은 '{x' 를 검사해 있으면 중단 */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '_xe-package'));
const LNAME = 'soonsooan_v2';
const L = '/layouts/' + LNAME + '/';               // 운영 사이트 루트 기준 절대 경로
const LDIR = path.join(OUT, 'layouts', LNAME);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ensure = d => fs.mkdirSync(d, { recursive: true });
/* XE 템플릿은 {함수()} 를 "컴파일 시점에 함수가 이미 있을 때만" PHP로 바꾼다(TemplateHandler::_parseResource).
   ssa_* 함수는 실행 중 require_once 로 불러오므로 첫 컴파일 때는 없음 → 글자 그대로 찍힌다(2026-12-21 운영에서 확인).
   그래서 레이아웃 파일의 {ssa_…()} 는 항상 {@echo ssa_…()} 로 바꿔서 쓴다. */
const xeFn = s => s.replace(/\{(ssa_[a-z_]+\([^{}]*\))\}/g, '{@echo $1}');
const write = (f, s) => { ensure(path.dirname(f)); fs.writeFileSync(f, typeof s === 'string' && /\.html$/.test(f) && f.startsWith(LDIR) ? xeFn(s) : s); };

/* ---------- 0. 검수용 페이지 → 운영 주소 표 (tools/clone-pages.js 의 목록을 그대로 사용) ---------- */
const MAP = {};
for (const m of read('tools/clone-pages.js').matchAll(/\['[^']*',\s*'[^']*',\s*'([^']+)',\s*'(pages\/[^']+)'(?:,\s*'([^']+)')?\]/g)) {
  MAP[m[2]] = m[3] || '/' + m[1];
}
MAP['pages/news/notice.html'] = "{ssa_url('notice')}";
MAP['pages/news/column.html'] = "{ssa_url('column')}";
MAP['pages/news/review.html'] = '/s_4_2';
const unmapped = new Set();
function mapUrl(rootRel) {            // rootRel: 사이트 루트 기준 상대 경로 (예: pages/premium/thermage.html#a)
  const m = rootRel.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/); const p = m[1], q = m[2] || '', h = m[3] || '';
  if (p === '' || p === 'index.html') return '/' + h;
  if (MAP[p]) return MAP[p] + h;
  if (/^(assets|css|js)\//.test(p)) return L + p + q + h;
  if (/^pages\/news\/notice-(\d+)\.html$/.test(p)) return '/s_4_1/' + p.match(/(\d+)/)[1];
  unmapped.add(p); return '/' + h;
}
// HTML 안의 href/src/srcset 을 변환. base = 이 HTML 파일이 있던 폴더(루트 기준)
function rewriteHtml(html, base) {
  // 관리자 전용 「관리」: 검수용(?admin=1 스크립트) → 운영(XE 관리자 로그인일 때만 출력)
  html = html.replace(/\s*<script id="ssa-admin-preview">[\s\S]*?<\/script>/g, '')
    .replace(/href="[^"]*#xe-counsel" data-admin-only hidden/g, 'href="/counsel" cond="$logged_info->is_admin==\'Y\'"')
    .replace(/href="[^"]*#xe-admin" data-admin-only hidden/g, 'href="/index.php?module=admin" cond="$logged_info->is_admin==\'Y\'"');
  // 로그인 상태(검수용 ?member=1·?admin=1 → 운영 XE 조건)
  //   비로그인: 사람 아이콘 = 로그인 화면 / 로그인: 사람 아이콘 = 회원 메뉴 드롭다운(XE 회원 메뉴 목록 그대로 + 비밀번호 변경)
  //   관리자: 회원 메뉴에 「레이아웃 설정」「관리」 추가. 모바일 메뉴도 같은 목록
  html = html.replace(/(?:\s*<li data-member-sample>[\s\S]*?<\/li>)+/g, m => {
      const ind = (m.match(/\n([ \t]*)<li/) || [, ''])[1];
      return `\n${ind}<li loop="$logged_info->menu_list=>$key,$val"><a href="{ssa_member_url($key)}">{ssa_lang($val)}</a></li>\n${ind}<li cond="!ssa_has_menu('dispMemberModifyPassword')"><a href="{ssa_member_url('dispMemberModifyPassword')}">비밀번호 변경</a></li>`;
    })
    .replace(/<li data-admin-only hidden/g, '<li cond="$logged_info->is_admin==\'Y\'"')
    .replace(/href="[^"]*#xe-admin"/g, 'href="/index.php?module=admin"')
    .replace(/href="[^"]*#xe-layout"/g, 'href="{ssa_layout_url($layout_info)}"')
    .replace(/href="[^"]*#xe-logout"/g, 'href="{ssa_url(\'logout\')}"')
    .replace(/ data-member-only hidden/g, ' cond="$is_logged"')
    .replace(/ data-guest-only/g, ' cond="!$is_logged"');
  if (/#xe-|data-(member|guest|admin)-only|data-member-sample/.test(html)) throw new Error('검수용 로그인 표시가 운영 변환 뒤에 남음');
  return html.replace(/\b(href|src|srcset)="([^"]*)"/g, (all, a, v) => {
    if (/^(https?:|tel:|mailto:|javascript:|data:|#|\/|\{)/.test(v)) return all;
    const conv = s => mapUrl(path.posix.normalize(path.posix.join(base, s.trim())));
    if (a === 'srcset') return `${a}="${v.split(',').map(x => { const [u, d] = x.trim().split(/\s+/); return conv(u) + (d ? ' ' + d : ''); }).join(', ')}"`;
    return `${a}="${conv(v)}"`;
  });
}

/* ---------- 1. 메인 index.html 분해 ---------- */
const index = read('index.html');
const head = index.slice(0, index.indexOf('<body>'));
const cssList = [...head.matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(m => m[1]);
const bodyAll = index.slice(index.indexOf('<body>') + 6, index.lastIndexOf('</body>'));
const jsList = [...bodyAll.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
let body = bodyAll.replace(/<!--[^]*?-->\s*/g, '').replace(/<script[^>]*><\/script>\s*/g, '').trim();
body = rewriteHtml(body, '');

/* ---------- 2. 서브페이지 공통 영역(검수용 build-chrome 결과를 그대로 재사용) ---------- */
const sample = read('pages/about/greeting.html');
const cut = name => { const m = sample.match(new RegExp(`<!-- v2c:${name} -->([^]*?)<!-- /v2c:${name} -->`)); if (!m) throw new Error('v2c:' + name + ' 없음 — node tools/build-chrome.js 먼저'); return m[1]; };
const chromeTop = rewriteHtml(cut('top'), 'pages/about');
const chromeBottom = rewriteHtml(cut('bottom'), 'pages/about');
const chromeJs = [...cut('js').matchAll(/src="([^"?]+)/g)].map(m => path.posix.normalize(path.posix.join('pages/about', m[1])));

/* ---------- 3. 파일 복사 (참조되는 것만) ---------- */
fs.rmSync(LDIR, { recursive: true, force: true }); ensure(LDIR);
const copied = new Set();
function copy(rel) {
  rel = rel.split(/[?#]/)[0]; if (copied.has(rel)) return; const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) { console.warn('  ! 없는 파일 건너뜀:', rel); return; }
  if (fs.statSync(src).isDirectory()) { for (const f of fs.readdirSync(src)) copy(rel + '/' + f); return; }
  copied.add(rel); const dst = path.join(LDIR, rel); ensure(path.dirname(dst));
  if (/\.js$/.test(rel) && rel.startsWith('js/')) {        // 문서 기준 상대 경로 → 레이아웃 절대 경로
    let js = fs.readFileSync(src, 'utf8').replace(/(['"`])assets\//g, `$1${L}assets/`);
    if (rel === 'js/contact.js') {                           // 빠른상담: 가시안 '전송 안 함' → 운영 빠른상담 게시판(counsel) 접수
      const before = js;
      js = js.replace(/가시안: 입력 확인만 하고 실제 전송은 하지 않음/, '운영: 입력 확인 뒤 consult-xe.js 의 SSA_submitConsult 로 접수');
      js = js.replace(/notice\.textContent = '가시안에서는 실제로 전송되지 않습니다\.[^']*';/, "if (window.SSA_submitConsult) window.SSA_submitConsult(form, notice); else notice.textContent = '접수 기능을 불러오지 못했습니다. 02-522-8975로 전화 주세요.';");
      if (js === before) throw new Error('js/contact.js 의 가시안 전송 문구를 찾지 못함 — 빠른상담 연결 확인 필요');
    }
    fs.writeFileSync(dst, js);
  } else fs.copyFileSync(src, dst);
  if (/\.css$/.test(rel)) for (const m of fs.readFileSync(src, 'utf8').matchAll(/url\(\s*['"]?(?!data:|https?:|#|%23)([^'")]+)/g)) copy(path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1])));
}
const extraCss = ['css/v2-chrome.css', 'css/news-board.css', 'css/login-brand.css', 'css/member-pages.css', 'css/account-pages.css', 'css/news-read.css', 'css/news-write.css'];
[...cssList, ...extraCss, ...jsList.filter(j => !j.startsWith('data/')), ...chromeJs, 'js/news-pager.js', 'js/login-fold.js'].forEach(copy);
for (const html of [body, chromeTop, chromeBottom]) for (const m of html.matchAll(new RegExp(`(?:src|href|srcset)="${L}([^"]+)"`, 'g'))) m[1].split(/,\s*/).forEach(u => copy(u.split(' ')[0]));
for (const m of body.matchAll(/url\((?:\.\.\/)?(assets\/[^)'"]+)/g)) copy(m[1]);  // style="--img:url(../assets/…)"
for (const j of copied) if (j.startsWith('js/')) for (const m of fs.readFileSync(path.join(ROOT, j), 'utf8').matchAll(/['"`](assets\/[^'"`]*)['"`]/g)) copy(m[1].replace(/\/$/, ''));
copy('assets/img/icon/favicon.png'); copy('assets/img/icon/apple-touch-icon.png'); copy('assets/img/og-image.png');
copy('assets/img/icon/logo-footer.webp');

/* ---------- 4. 레이아웃 템플릿 ---------- */
const VER = (() => { try { return cp.execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { return 'nogit'; } })();
const DIRTY = (() => { try { return cp.execSync('git status --porcelain', { cwd: ROOT }).toString().trim() ? '-dirty' : ''; } catch (e) { return ''; } })();
const CV = VER + DIRTY.replace('-', '');                       // CSS·JS 캐시 버전 = 검수용 커밋
const load = (list) => list.map((f, i) => `<load target="${f.replace(/^\//, '')}" index="${i + 1}" />`).join('\n');
const scripts = list => list.map(f => `<script src="${L}${f}?v=${CV}"></script>`).join('\n');
const INIT = `{@ require_once(_XE_PATH_ . 'layouts/${LNAME}/lib/ssa.php')}`;

/* 로그인 화면 하단 Contact Us 섹션·모션 (검수용 pages/etc/login.html 에서 가져옴) */
const loginPage = read('pages/etc/login.html');
const lsm = loginPage.match(/<section class="lbrand"[^]*?<\/section>/); if (!lsm) throw new Error('login.html 의 lbrand 섹션 없음');
const loginSection = rewriteHtml(lsm[0], 'pages/etc');
for (const m of loginSection.matchAll(new RegExp(`(?:src|href)="${L}([^"]+)"`, 'g'))) copy(m[1]);
const loginJs = [...loginPage.matchAll(/<script src="\.\.\/\.\.\/(js\/(?:footer-reveal|login-fold)\.js)/g)].map(m => m[1]);

const mainCss = cssList.filter(c => !c.startsWith('assets/libraries')).concat();
const mainJs = jsList.filter(j => !j.startsWith('data/'));
const popupIdx = mainJs.indexOf('js/popup.js');

const layoutHtml = `<!--// 순수안피부과 V2 레이아웃 (검수용 ${VER}${DIRTY} 에서 생성 · 직접 고치지 말고 검수용 수정 후 재생성) -->
${INIT}
{@ Context::addHtmlHeader('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')}
{@ Context::addHtmlHeader('<link rel="icon" type="image/png" href="${L}assets/img/icon/favicon.png"><link rel="apple-touch-icon" href="${L}assets/img/icon/apple-touch-icon.png">')}
<script>document.documentElement.classList.add('js-on');</script>

<!--// ① 메인 화면 (index, 회원 기능 요청이 아닐 때) -->
<block cond="ssa_is_main_view($act)">
{ssa_faceoff_notice($layout_info)}
<load target="assets/libraries/swiper/swiper-bundle.min.css" index="1" />
${load(mainCss.map(c => c)).replace(/index="(\d+)"/g, (m, n) => `index="${+n + 1}"`)}
${body}
<!--// 빠른상담 접수: js/consult-xe.js 가 counsel 게시판에 등록. 비밀글·무작위 비밀번호·열람 차단·반복 접수 제한은 서버 애드온 ssa_counsel_guard 가 처리(공통 비밀번호를 페이지에 두지 않음) -->
<script src="${L}js/consult-xe.js?v=${CV}"></script>
<script>window.SS_FEEDS = {ssa_feeds_json()};</script>
<script src="${L}js/feeds-refresh.js?v=${CV}"></script>
${scripts(mainJs.slice(0, popupIdx))}
<script>window.SS_POPUPS = {ssa_popups_json($layout_info)};</script>
${scripts(mainJs.slice(popupIdx))}
</block>

<!--// ② 메인 주소로 들어오는 회원 기능(로그인·회원가입·정보수정 등): 서브 공통 영역 + XE 본문 -->
<block cond="!ssa_is_main_view($act)">
<include target="_v2c_head.html" />
<load target="css/login-brand.css" index="90" cond="$act == 'dispMemberLoginForm' || $act == 'dispMemberFindAccount' || $act == 'dispMemberSignUpForm'" />
<load target="css/member-pages.css" index="91" cond="$act == 'dispMemberFindAccount' || $act == 'dispMemberSignUpForm'" />
<!--// 계정 관리 10개 화면(2026-12-22): 상단 블루 띠는 login-brand.css, 화면 모양은 account-pages.css(.ssa-acct 안으로 한정) -->
<load target="css/login-brand.css" index="90" cond="in_array($act, array('dispMemberInfo','dispMemberModifyInfo','dispMemberModifyEmailAddress','dispMemberModifyPassword','dispMemberLeave','dispMemberScrappedDocument','dispMemberSavedDocument','dispMemberOwnDocument','dispCommunicationFriend','dispCommunicationMessages'))" />
<load target="css/account-pages.css" index="92" cond="in_array($act, array('dispMemberInfo','dispMemberModifyInfo','dispMemberModifyEmailAddress','dispMemberModifyPassword','dispMemberLeave','dispMemberScrappedDocument','dispMemberSavedDocument','dispMemberOwnDocument','dispCommunicationFriend','dispCommunicationMessages'))" />
<include target="_v2c_top.html" />
<div class="ssa-content">
<!--// 로그인: 시안과 같은 감싸기(.xet-section > .xet-container) — login-brand.css 의 상단 블루 띠·카드가 이 구조에 걸림 -->
<section class="xet-section" cond="$act == 'dispMemberLoginForm'"><div class="xet-container">{$content}</div></section>
<!--// 아이디·비밀번호 찾기 / 회원가입 (2026-12-21): 로그인과 같은 상단 블루 띠 + 카드(머리말은 여기서, 폼은 XE 회원 스킨 그대로) — 모양은 css/member-pages.css -->
<section class="xet-section ssa-mpage ssa-mpage--find" cond="$act == 'dispMemberFindAccount'"><div class="xet-container"><div class="ssa-mcard">
<div class="ssa-mcard__head"><p class="ssa-mcard__eyebrow">SOONSOOAN DERMATOLOGY</p><h1 class="ssa-mcard__title"><b>아이디·비밀번호</b> 찾기</h1><p class="ssa-mcard__desc">가입할 때 등록한 이메일 주소로 계정을 찾을 수 있습니다.</p></div>
{$content}
</div></div></section>
<section class="xet-section ssa-mpage ssa-mpage--signup" cond="$act == 'dispMemberSignUpForm'"><div class="xet-container"><div class="ssa-mcard">
<div class="ssa-mcard__head"><p class="ssa-mcard__eyebrow">SOONSOOAN DERMATOLOGY</p><h1 class="ssa-mcard__title"><b>순수안피부과</b> 회원가입</h1><p class="ssa-mcard__desc">약관을 확인하신 뒤 회원 정보를 입력해 주세요. <em>*</em> 표시는 필수 항목입니다.</p></div>
{$content}
</div></div></section>
<!--// 계정 관리(회원정보·변경·탈퇴·스크랩·저장함·작성 글·친구·쪽지함): 머리말 + XE 회원/커뮤니케이션 스킨 본문 그대로(폼·검사·권한 변경 없음) -->
<section class="xet-section ssa-acct" cond="in_array($act, array('dispMemberInfo','dispMemberModifyInfo','dispMemberModifyEmailAddress','dispMemberModifyPassword','dispMemberLeave','dispMemberScrappedDocument','dispMemberSavedDocument','dispMemberOwnDocument','dispCommunicationFriend','dispCommunicationMessages'))"><div class="xet-container ssa-acct__wrap">
<div class="ssa-acct__head"><p class="ssa-acct__eyebrow">My Account</p><p class="ssa-acct__title">마이페이지</p><p class="ssa-acct__desc">회원정보와 작성 글, 스크랩, 쪽지를 한곳에서 관리하세요.</p></div>
<div class="ssa-acct__panel">{$content}</div>
</div></section>
<block cond="$act != 'dispMemberLoginForm' && $act != 'dispMemberFindAccount' && $act != 'dispMemberSignUpForm' && !in_array($act, array('dispMemberInfo','dispMemberModifyInfo','dispMemberModifyEmailAddress','dispMemberModifyPassword','dispMemberLeave','dispMemberScrappedDocument','dispMemberSavedDocument','dispMemberOwnDocument','dispCommunicationFriend','dispCommunicationMessages'))">{$content}</block>
</div>
<block cond="$act == 'dispMemberLoginForm'">
${loginSection}
</block>
<include target="_v2c_bottom.html" />
<block cond="$act == 'dispMemberLoginForm'">
<script src="${L}js/login-xe.js?v=${CV}"></script>
${scripts(loginJs)}
</block>
</block>
`;

/* 2026-12-22 빠른 상담 관리(counsel) — 관리자에게만 목록 위 제목 영역(순수안 소식 제목과 같은 형식). 스타일: css/legacy-fix.css .ssa-ahead */
const counselHead = `<!--// 빠른 상담 관리 제목 (관리자만) -->
<section cond="$mid == 'counsel' && $logged_info->is_admin == 'Y'" class="ssa-ahead" aria-labelledby="ssa-ahead-title">
	<div class="ssa-ahead__in">
		<p class="ssa-ahead__en">Quick Consultation</p>
		<h1 class="ssa-ahead__title" id="ssa-ahead-title">빠른 상담 관리</h1>
		<p class="ssa-ahead__desc">홈페이지 「빠른 상담」으로 접수된 문의 목록입니다. 관리자에게만 보이며, 접수 글은 비밀글로 보호됩니다.</p>
	</div>
</section>
`;
const v2cHead = `<!--// 서브 공통 영역 CSS (.v2c 안으로 한정 · 기존 본문 CSS와 충돌 방지 층 포함) -->
<load target="css/v2-chrome.css" index="80" />
`;
const v2cTop = `${INIT}\n{ssa_faceoff_notice($layout_info)}\n<!--// 서브 공통 상단(헤더·GNB·모바일 메뉴) — 기존 #header 는 v2-chrome.css 가 숨김 -->\n${chromeTop.trim()}\n${counselHead}<!--// 2026-12-22 본문 감싸기(Sticky Footer): 여기서 열고 _v2c_bottom.html 맨 앞에서 닫음 — 짧은 페이지도 푸터가 화면 맨 아래에 붙도록 남은 높이를 채움(css/legacy-fix.css .v2c-page) -->\n<div class="v2c-page">\n<include cond="function_exists('ssa_news_read_view') && ssa_news_read_view()" target="board/news-read-head.html" />\n<include cond="function_exists('ssa_news_write_view') && ssa_news_write_view()" target="board/news-write-head.html" />\n`;
const v2cBottom = `</div><!--// .v2c-page 끝 -->\n<!--// 서브 공통 하단(대표전화·푸터·퀵메뉴) + 스크립트 -->\n${chromeBottom.trim()}\n${scripts(chromeJs)}\n`;

/* 기존 main_layout 에 넣을 4줄 (서브페이지용). 스위치 파일이 있을 때만 작동 → 파일 이름만 바꾸면 즉시 원복 */
const subPatchTop = `<!--// [V2 서브 공통영역 시작] 순수안 리디자인 · 제거하면 원복 -->
{@ $ssa_v2_sub = file_exists(_XE_PATH_ . 'layouts/${LNAME}/SUB_ON') && $layout_info->layout_srl != 132}
<include cond="$ssa_v2_sub" target="../${LNAME}/_v2c_head.html" />
<include cond="$ssa_v2_sub" target="../${LNAME}/_v2c_top.html" />
{@ $ssa_v2_news = $ssa_v2_sub && function_exists('ssa_news_list_view') && ssa_news_list_view()}
<!--// [V2 서브 공통영역 끝] -->
`;
const subPatchBottom = `<!--// [V2 서브 하단 시작] -->
<include cond="$ssa_v2_sub" target="../${LNAME}/_v2c_bottom.html" />
<!--// [V2 서브 하단 끝] -->
`;

write(path.join(LDIR, 'layout.html'), layoutHtml);
write(path.join(LDIR, '_v2c_head.html'), v2cHead);
write(path.join(LDIR, '_v2c_top.html'), v2cTop);
write(path.join(LDIR, '_v2c_bottom.html'), v2cBottom);
write(path.join(OUT, 'patches', 'main_layout.sub-top.html'), subPatchTop);
write(path.join(OUT, 'patches', 'main_layout.sub-bottom.html'), subPatchBottom);
/* 순수안 소식 목록: 기존 main_layout 안의 3곳을 바꿈(patch-main-layout.js 가 정확히 일치할 때만 적용) */
write(path.join(OUT, 'patches', 'main_layout.news.json'), JSON.stringify([
  { find: '<include target="sub/s4/s1.html"/>', replace: '<include cond="!$ssa_v2_news" target="sub/s4/s1.html"/>' },
  { find: '<include target="sub/s4/s2.html"/>', replace: '<include cond="!$ssa_v2_news" target="sub/s4/s2.html"/>' },
  { find: '<section class="xet-section">\n\t<div class="xet-container">{$content}</div>\n</section>',
    replace: '<include cond="$ssa_v2_news" target="../' + LNAME + '/board/news-list.html" />\n<section cond="!$ssa_v2_news" class="xet-section">\n\t<div class="xet-container">{$content}</div>\n</section>' },
], null, 2) + '\n');
for (const f of ['conf/info.xml', 'lib/ssa.php', 'lib/feeds.php', 'lib/news.php', 'board/news-list.html', 'board/news-read-head.html', 'board/news-write-head.html', 'js/news-write.js', 'js/news-view.js', 'img/news-placeholder.svg', 'js/consult-xe.js', 'js/login-xe.js', 'js/feeds-refresh.js', 'lib/refresh.php']) {
  const src = path.join(__dirname, 'xe-layout-src', f); write(path.join(LDIR, f), fs.readFileSync(src));
}

/* 서버 애드온: 빠른상담 보호 (운영 /addons/ssa_counsel_guard/) */
for (const f of ['ssa_counsel_guard.addon.php', 'conf/info.xml']) {
  write(path.join(OUT, 'addons', 'ssa_counsel_guard', f), fs.readFileSync(path.join(__dirname, 'xe-addon-src', 'ssa_counsel_guard', f)));
}

/* ---------- 5. 검사 ---------- */
const problems = [];
const tplFiles = ['layout.html', '_v2c_head.html', '_v2c_top.html', '_v2c_bottom.html', 'board/news-list.html', 'board/news-read-head.html', 'board/news-write-head.html'].map(f => [f, fs.readFileSync(path.join(LDIR, f), 'utf8')])
  .concat([['patch-top', subPatchTop], ['patch-bottom', subPatchBottom]]);
const OK_TPL = /^\{(@ |\$|@echo ssa_[a-z_]+\()/;  // 맨몸 {ssa_…()} 금지: 컴파일 시점에 함수가 없어 글자 그대로 출력됨
for (const [f, s] of tplFiles) {
  for (const m of s.matchAll(/\{[^\s}]/g)) {
    const frag = s.slice(m.index, m.index + 40);
    if (!OK_TPL.test(frag)) problems.push(`${f}: XE 템플릿이 명령으로 읽을 수 있는 '{' → ${JSON.stringify(frag)}`);
  }
  if (/noindex/i.test(s)) problems.push(`${f}: noindex 포함`);
  if (/name="password"|counsel_password/.test(s)) problems.push(`${f}: 빠른상담 비밀번호 칸이 페이지에 남음`);
  if (/yeombin\.github\.io/.test(s)) problems.push(`${f}: 검수용 주소 포함`);
}
for (const f of copied) if (/\.(css|js)$/.test(f) && /yeombin\.github\.io/.test(fs.readFileSync(path.join(LDIR, f), 'utf8'))) problems.push(`${f}: 검수용 주소 포함`);
if (unmapped.size) problems.push('운영 주소로 바꾸지 못한 링크: ' + [...unmapped].join(', '));

/* ---------- 6. 빌드 정보 · 파일 목록 ---------- */
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(path.relative(LDIR, p).replace(/\\/g, '/')); } })(LDIR);
const total = files.reduce((s, f) => s + fs.statSync(path.join(LDIR, f)).size, 0);
const info = { layout: LNAME, sourceCommit: VER + DIRTY, sourceBranch: (() => { try { return cp.execSync('git rev-parse --abbrev-ref HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { return ''; } })(), builtAt: new Date(Date.now() + 9 * 3600e3).toISOString().replace('Z', '+09:00'), cacheVersion: CV, fileCount: files.length, totalBytes: total };
write(path.join(LDIR, 'BUILD-INFO.json'), JSON.stringify(info, null, 2));
write(path.join(OUT, 'FILES.txt'), files.sort().map(f => `/layouts/${LNAME}/${f}\t${fs.statSync(path.join(LDIR, f)).size}`).join('\n') + '\n');

/* ---------- 7. 로컬 모의 렌더링 (XE 없이 검수) ---------- */
global.window = {}; eval(read('data/feeds.js')); eval(read('data/popups.js'));
const mockFeeds = JSON.parse(JSON.stringify(window.SS_FEEDS));
for (const c of Object.values(mockFeeds.categories)) { (c.items || []).forEach(it => { if (!/^https?:/.test(it.url)) it.url = mapUrl(it.url).replace(/\{ssa_url\('(\w+)'\)\}/, '/s_4_1'); if (it.thumb && !/^https?:/.test(it.thumb)) it.thumb = '/_review/' + it.thumb; }); if (c.more && !/^https?:/.test(c.more)) c.more = '/s_4_1'; }
const mockPop = JSON.parse(JSON.stringify(window.SS_POPUPS)); mockPop.items.forEach(it => { if (!/^https?:/.test(it.image)) it.image = '/_review/' + it.image; if (it.link && !/^https?:/.test(it.link)) it.link = '/'; });
function mock(tpl, act) {
  let s = tpl.replace(/<!--\/\/[^]*?-->\n?/g, '').replace(/\{@ [^\n]*\}\n?/g, '');
  s = s.replace(/<block cond="ssa_is_main_view\(\$act\)">([^]*?)<\/block>\n*<block cond="!ssa_is_main_view\(\$act\)">([^]*?)<\/block>/, (m, a, b) => act ? b : a);
  s = s.replace(/<load target="([^"]+)"[^>]*\/>/g, (m, t) => /\.js$/.test(t) ? '' : `<link rel="stylesheet" href="${L}${t}">`).replace(/\{ssa_cfg\('\w+'\)\}/g, '');
  s = s.replace(/<include target="([^"]+)" \/>/g, (m, t) => mock(fs.readFileSync(path.join(LDIR, t), 'utf8')));
  s = s.replace(/\{ssa_faceoff_notice\(\$layout_info\)\}\n?/g, '');
  s = s.replace(/\{ssa_feeds_json\(\)\}/g, JSON.stringify(mockFeeds)).replace(/\{ssa_popups_json\(\$layout_info\)\}/g, JSON.stringify(mockPop));
  s = s.replace(/\{ssa_url\('(\w+)'\)\}/g, '/s_4_1').replace(/\{\$content\}/g, act ? '<div style="padding:200px 20px;text-align:center">[XE 본문 자리 — 로그인 폼 등]</div>' : '');
  return s;
}
const page = (t, b) => `<!DOCTYPE html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex, nofollow"><title>${t}</title></head><body>\n${b}\n</body></html>\n`;
const PV = path.join(OUT, 'preview'); fs.rmSync(PV, { recursive: true, force: true });
write(path.join(PV, 'index.html'), page('V2 메인 모의 렌더링', mock(layoutHtml, false)));
write(path.join(PV, 'member.html'), page('V2 회원 화면 모의 렌더링', mock(layoutHtml, true)));
const subSample = sample.replace(/<!-- v2c:head -->[^]*?<!-- \/v2c:head -->/, `<link rel="stylesheet" href="${L}css/v2-chrome.css">`)
  .replace(/<!-- v2c:top -->[^]*?<!-- \/v2c:top -->/, mock(v2cTop)).replace(/<!-- v2c:bottom -->[^]*?<!-- \/v2c:bottom -->/, mock(v2cBottom)).replace(/<!-- v2c:js -->[^]*?<!-- \/v2c:js -->/, '')
  .replace(/(href|src)="\.\.\/\.\.\/assets\//g, '$1="/_review/assets/');
write(path.join(PV, 'sub-greeting.html'), subSample);

console.log(JSON.stringify(info));
if (problems.length) { console.error('\n검사 실패:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('검사 통과: XE 템플릿 충돌 없음 · noindex 없음 · 검수용 주소 없음 · 링크 전부 운영 주소로 변환');
