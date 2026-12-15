/* 검수용 시안 전용 예시 화면 생성 (실제 후기·상담 데이터 없음)
   - pages/news/review.html : 회원 로그인 상태 예시(?member=1) 목록 추가
   - pages/news/review-sample.html : 치료후기 상세 예시
   node tools/build-member-admin-samples.js */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const wr = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);

const REVIEWS = [
  ['리프팅 시술 후기', '2026.12.01'], ['색소 레이저 치료 후기', '2026.11.24'], ['홍조 치료 후기', '2026.11.18'],
  ['보톡스 시술 후기', '2026.11.10'], ['여드름 흉터 치료 후기', '2026.11.03'], ['피부결 관리 후기', '2026.10.27'],
  ['탄력 관리 후기', '2026.10.20'], ['기미 치료 후기', '2026.10.14'], ['스킨부스터 시술 후기', '2026.10.06'],
  ['리프팅 재방문 후기', '2026.09.29'], ['트러블 관리 후기', '2026.09.22'], ['잡티 치료 후기', '2026.09.15'],
];
const NOTE = '검수용 예시 화면입니다. 운영 홈페이지에서는 로그인한 회원에게 실제 치료후기가 이 디자인으로 보입니다.';
const VIS = `<script>(function(){try{var q=/[?&](member|admin)=1/.test(location.search);if(q)sessionStorage.setItem('ssaMember','1');if(sessionStorage.getItem('ssaMember')!=='1'&&sessionStorage.getItem('ssaAdmin')!=='1')return;var g=document.querySelector('.snews__gate'),m=document.getElementById('review-member');if(g)g.hidden=true;if(m)m.hidden=false;}catch(e){}})();</script>`;

/* 1. review.html */
let rv = rd('pages/news/review.html');
rv = rv.replace(/\n?<!-- REVIEW-MEMBER:START -->[\s\S]*?<!-- REVIEW-MEMBER:END -->\n?/, '\n');
const n = REVIEWS.length;
const cards = REVIEWS.map(([t, d], i) => `			<li class="snews__item">
				<a class="snews__card" href="review-sample.html">
					<span class="snews__thumb"><img src="../../assets/img/news/review-sample.svg" alt="" width="600" height="800" loading="lazy" decoding="async"></span>
					<span class="snews__body"><em class="snews__badge">예시</em><strong class="snews__name">${t}</strong><span class="snews__date">${d}</span></span>
				</a>
			</li>`).join('\n');
const rows = REVIEWS.map(([t, d], i) => `				<tr>
					<td class="snews__no">${n - i}</td>
					<td class="snews__subject"><a href="review-sample.html">${t}</a></td>
					<td class="snews__author">회원${String.fromCharCode(65 + i)}</td>
					<td class="snews__when">${d}</td>
					<td class="snews__hit">0</td>
				</tr>`).join('\n');
const member = `<!-- REVIEW-MEMBER:START -->
		<div id="review-member" hidden>
		<p class="snews__sample-note">${NOTE}</p>
		<div class="snews__toolbar"><p class="snews__count">전체 <b>${n}</b>건</p><div class="snews__view" role="group" aria-label="보기 방식"><button type="button" data-view="gallery" aria-pressed="true"><span class="snews__ico snews__ico--grid" aria-hidden="true"></span>갤러리</button><button type="button" data-view="list" aria-pressed="false"><span class="snews__ico snews__ico--list" aria-hidden="true"></span>목록</button></div></div>
		<ul class="snews__grid" data-pager>
${cards}
		</ul>
		<table class="snews__table">
			<caption class="snews__sr">치료후기 목록(예시)</caption>
			<colgroup><col class="c-no"><col><col class="c-author"><col class="c-date"><col class="c-hit"></colgroup>
			<thead><tr><th scope="col">번호</th><th scope="col">제목</th><th scope="col">글쓴이</th><th scope="col">날짜</th><th scope="col">조회 수</th></tr></thead>
			<tbody data-pager>
${rows}
			</tbody>
		</table>
		<nav class="snews__pager" aria-label="페이지" data-per="12"></nav>
		</div>
		${VIS}
<!-- REVIEW-MEMBER:END -->
`;
rv = rv.replace(/(\t\t<\/section>\n)(\t<\/div>\n<\/main>)/, `$1${member}$2`);
if (!rv.includes('REVIEW-MEMBER:START')) throw new Error('review.html 삽입 위치 없음');
if (!rv.includes('news-pager.js')) rv = rv.replace('</body>', '<script src="../../js/news-pager.js?v=20261214b"></script>\n</body>');
wr('pages/news/review.html', rv);

/* 2. review-sample.html (공지 상세 구조 재사용) */
let d = rd('pages/news/notice-5687.html');
const TITLE = '[예시] 리프팅 시술 후기';
d = d.replace(/<title>[^<]*<\/title>/, `<title>[가시안] 치료후기 - ${TITLE}</title>`);
d = d.replace(/<a href="notice.html"><em>공지사항<\/em><\/a>/, '<a href="review.html"><em>치료후기</em></a>');
d = d.replace(/(<h1 class="np_18px"><a href="#")[^>]*>[^<]*<\/a>/, `$1>${TITLE}</a>`);
d = d.replace(/<span class="date m_no">[^<]*<\/span>/, '<span class="date m_no">2026.12.01 10:00</span>');
d = d.replace(/(<a href="#popup_menu_area" class="nick member_4" onclick="return false">)soonsooan/, '$1회원A');
d = d.replace(/<span>조회 수 <b>\d+<\/b><\/span>/, '<span>조회 수 <b>0</b></span>');
d = d.replace(/(<!--BeforeDocument\(5687,4\)--><div class="document_5687_4 xe_content">)[\s\S]*?(<\/div><!--AfterDocument)/,
  `$1<p class="snews__sample-note">${NOTE}</p>
<p style="text-align: center;"><img src="../../assets/img/news/review-sample.svg" alt="예시 이미지" width="600" height="800" /></p>
<p>&nbsp;</p>
<p>이 영역에는 회원님이 작성하신 치료후기 본문이 표시됩니다. 실제 운영 홈페이지에서는 손글씨 후기 사진과 본문이 이 위치에 그대로 나타납니다.</p>
<p>&nbsp;</p>
<p>예시 문구입니다. 글자 크기, 줄 간격, 사진 배치는 공지사항·칼럼 상세와 같은 기준으로 맞췄습니다.</p>$2`);
d = d.replace(/<div class="bd_prev_next clear">[\s\S]*?<\/a>\s*<\/div>\s*<\/div>/, '<div class="bd_prev_next clear"></div>');
d = d.replace(/<div class="bd_lst_wrp">[\s\S]*?<\/form>\n<\/div>/, '<div class="bd_lst_wrp"></div>');
d = d.replace(/notice-5687\.html/g, 'review-sample.html').replace(/href="notice\.html"/g, 'href="review.html"');
d = d.replace(/data-pv-blocked="https:\/\/soonsooan\.co\.kr\/5687"/g, '');
wr('pages/news/review-sample.html', d);

console.log('ok', n, 'reviews');
