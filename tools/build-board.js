#!/usr/bin/env node
/* =========================================================
   순수안 소식 — 칼럼·공지사항 목록을 data/board.json 으로 다시 만듭니다.  (2026-12-14~)
   사용: soonsooan-site 폴더에서  node tools/build-board.js   (update-feeds.js 가 끝에 자동 실행)

   data/board.json = 운영 XE 공지사항 게시판(s_4_1) 전체 글 목록 + 분류
     category  column → 칼럼 목록(pages/news/column.html)
               notice → 공지사항 목록(pages/news/notice.html)
               hold   → 분류 확인 필요. 확정 전까지 기존처럼 공지사항 목록에 둠
   글을 복제하지 않고, 한 게시판의 글을 분류로 나눠 보여 주는 구조(정식 적용 시 XE 분류와 같은 값).
   - 상세 페이지: 시안에 복제본(pages/news/notice-<srl>.html)이 있으면 그 페이지, 없으면 운영 주소(/s_4_1/<srl>)
   - 썸네일: 본문 첫 이미지. 이미지가 없는 글은 로고 카드
   - 페이지 번호: 한 페이지 12개(js/news-pager.js). 고정 공지는 공지사항 1페이지 맨 앞
   - 메인 「순수안 소식」 칼럼·공지사항 탭(data/feeds.js)도 각 분류 최신 6개로 맞춤
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const B = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'board.json'), 'utf8'));
const PER = 12, MAIN = 6, LIVE = 'https://soonsooan.co.kr/s_4_1/';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const byDate = (a, b) => b.date.localeCompare(a.date) || b.srl - a.srl;

const columns = B.posts.filter(p => p.category === 'column').sort(byDate);
const notices = B.posts.filter(p => p.category !== 'column');
const pinned = notices.filter(p => p.pinned).sort(byDate), general = notices.filter(p => !p.pinned).sort(byDate);

const href = p => p.local ? 'notice-' + p.srl + '.html' : LIVE + p.srl;
const card = (p, badge) => {
  const ext = !p.local;
  const thumb = p.thumb
    ? `<img src="../../${esc(p.thumb)}" alt="" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">`
    : `<img class="snews__ph" src="../../assets/img/og-image.png" alt="" width="1200" height="630" loading="lazy" decoding="async">`;
  return `<li class="snews__item${p.pinned && badge ? ' is-pinned' : ''}">
				<a class="snews__card" href="${esc(href(p))}"${ext ? ' target="_blank" rel="noopener"' : ''}>
					<span class="snews__thumb${p.thumb ? '' : ' snews__thumb--empty'}">${thumb}</span>
					<span class="snews__body">${badge ? `<em class="snews__badge">${badge}</em>` : ''}<strong class="snews__name">${esc(p.title)}</strong><span class="snews__date">${esc(p.date)}</span></span>
				</a>
			</li>`;
};
const PAGER = '<nav class="snews__pager" aria-label="페이지" data-per="' + PER + '"></nav>';

function write(file, items) {
  const f = path.join(ROOT, 'pages', 'news', file);
  let h = fs.readFileSync(f, 'utf8');
  h = h.replace(/<ul class="snews__grid[^"]*">[\s\S]*?<\/ul>\s*(<nav class="snews__pager"[\s\S]*?<\/nav>)?/,
    '<ul class="snews__grid" data-pager>\n\t\t\t' + items.join('\n\t\t\t') + '\n\t\t</ul>\n\t\t' + PAGER);
  if (!h.includes('js/news-pager.js')) h = h.replace('</body>', '<script src="../../js/news-pager.js?v=20261214"></script>\n</body>');
  fs.writeFileSync(f, h);
}
write('column.html', columns.map(p => card(p, '칼럼')));
write('notice.html', pinned.map(p => card(p, '공지')).concat(general.map(p => card(p, ''))));

// 메인 「순수안 소식」 탭
const DATA = path.join(ROOT, 'data', 'feeds.js');
const w = {}; new Function('window', fs.readFileSync(DATA, 'utf8'))(w);
const F = w.SS_FEEDS, C = F.categories;
const item = p => ({ title: p.title, date: p.date, url: p.local ? 'pages/news/notice-' + p.srl + '.html' : LIVE + p.srl, source: LIVE + p.srl, thumb: p.thumb || 'assets/img/og-image.png' });
C.column.items = columns.slice(0, MAIN).map(item);
C.notice.items = notices.slice().sort(byDate).slice(0, MAIN).map(item);
fs.writeFileSync(DATA, '/* 순수안 소식 데이터 — node tools/update-feeds.js 로 갱신 (README 6장) */\nwindow.SS_FEEDS = ' + JSON.stringify(F, null, 2) + ';\n');

console.log(`칼럼 ${columns.length}건 / 공지사항 ${notices.length}건(고정 ${pinned.length}, 확인 필요 ${notices.filter(p => p.category === 'hold').length} 포함) / 메인 탭 각 ${MAIN}건`);
