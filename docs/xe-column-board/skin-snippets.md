# XE 1.8 코드 조각 (정식 적용용 · 미적용)

`COLUMN` = 칼럼 category_srl, `NOTICE` = 공지·이벤트 category_srl (분류 추가 후 실제 번호로 바꿈).
모두 XE 1.8 템플릿 문법 기준. FTP 확보 후 실제 스킨 파일 구조에 맞춰 넣고, 1건 시험 → 미리 보기 → 적용 순서로 진행.
`{` 바로 뒤에 공백 없이 글자를 붙이지 말 것(README 6장).

## ① 칼럼 카드 목록 — 게시판 스킨 list.html

칼럼 분류일 때만 카드형으로 그리고, 상단 고정 공지는 칼럼 목록에 넣지 않는다.

```html
<block cond="$category == COLUMN">
<ul class="snews__grid">
	<li class="snews__item" loop="$document_list => $no, $doc">
		<a class="snews__card" href="{$doc->getPermanentUrl()}">
			<span class="snews__thumb">
				<img cond="$doc->getThumbnail(600, 600, 'ratio')" src="{$doc->getThumbnail(600, 600, 'ratio')}" alt="" loading="lazy">
				<img cond="!$doc->getThumbnail(600, 600, 'ratio')" class="snews__ph" src="{$layout_info->path}img/news-placeholder.png" alt="" loading="lazy">
			</span>
			<span class="snews__body">
				<em class="snews__badge">칼럼</em>
				<strong class="snews__name">{$doc->getTitleText()}</strong>
				<span class="snews__date">{$doc->getRegdate('Y.m.d')}</span>
			</span>
		</a>
	</li>
</ul>
<nav class="snews__pager" aria-label="페이지">
	<a cond="$page > 1" class="snews__dir" href="{getUrl('page', $page - 1, 'document_srl', '')}">‹</a>
	<block loop="$page_no = $page_navigation->getNextPage()">
		<span cond="$page == $page_no" class="is-current">{$page_no}</span>
		<a cond="$page != $page_no" href="{getUrl('page', $page_no, 'document_srl', '')}">{$page_no}</a>
	</block>
	<a cond="$page < $page_navigation->last_page" class="snews__dir" href="{getUrl('page', $page + 1, 'document_srl', '')}">›</a>
</nav>
</block>
<!-- 칼럼이 아니면 기존 목록 그대로 (기존 notice_list / document_list 반복부를 아래 cond 로 감쌈) -->
<block cond="$category != COLUMN">
	<!-- 기존 목록 코드 -->
</block>
```

- 썸네일 `'ratio'` = 원본 비율 유지(시안과 같이 잘리지 않음). 정사각형으로 자르려면 `'crop'`.
- 스타일은 리디자인 `css/news-board.css` 의 `.snews__*` 를 그대로 레이아웃에 포함.
- 목록 개수: 게시판 설정 › 목록 수 12 (4열 × 3줄).

## ② 공지사항 목록에서 칼럼 빼기

메뉴의 공지사항 주소를 `category=NOTICE` 로 바꾸면 칼럼 글은 나오지 않는다(페이지 번호도 공지 글 수 기준으로 맞음).
분류 없이 `/s_4_1` 로 들어온 경우(기존 검색 결과·즐겨찾기)도 공지 목록이 되도록, 스킨 `_header.html` 맨 위에:

```html
<block cond="!$category && !$document_srl && !$act && !$search_keyword">
{@ header('Location: ' . getNotEncodedFullUrl('', 'mid', 's_4_1', 'category', NOTICE), true, 302)}
{@ exit()}
</block>
```

- 글 상세(`/s_4_1/<srl>`)·검색·글쓰기는 영향 없음 (`document_srl`, `act`, `search_keyword` 가 있으면 건너뜀).
- XE 출력 버퍼 때문에 header() 가 막히면, 대신 목록 반복부에서 `$doc->get('category_srl') == COLUMN` 인 행을 건너뛰는 방식으로 바꾼다(이 경우 페이지당 글 수가 들쭉날쭉해지므로 차선책). → 적용 때 확인.

## ③ 메인 「순수안 소식」 칼럼·공지 탭 — 리디자인 레이아웃

```html
{@ $oDocumentModel = getModel('document')}
{@ $newsArgs = new stdClass()}
{@ $newsArgs->module_srl = 163}
{@ $newsArgs->list_count = 6}
{@ $newsArgs->sort_index = 'regdate'}
{@ $newsArgs->order_type = 'desc'}

{@ $newsArgs->category_srl = COLUMN}
{@ $newsColumn = $oDocumentModel->getDocumentList($newsArgs)}
{@ $newsArgs->category_srl = NOTICE}
{@ $newsNotice = $oDocumentModel->getDocumentList($newsArgs)}

<ul class="news__list" data-tab="column">
	<li loop="$newsColumn->data => $no, $doc">
		<a href="{$doc->getPermanentUrl()}">
			<img src="{$doc->getThumbnail(400, 400, 'crop') ?: $layout_info->path . 'img/news-placeholder.png'}" alt="" loading="lazy">
			<strong>{$doc->getTitleText()}</strong>
			<span>{$doc->getRegdate('Y.m.d')}</span>
		</a>
	</li>
</ul>
<!-- 공지 탭은 $newsNotice->data 로 같은 형태 -->
```

- 글을 새로 쓰거나 고치면 다음 화면 요청부터 바로 반영(별도 등록 없음).
- 유튜브·블로그 탭은 별도(2026-12-11 미리 보기 시험 방식) — 이 문서 범위 밖.

## ④ 보기 방식 2종 (갤러리 / 목록) — 2026-12-14 추가

- 시안: 목록 위 「갤러리 · 목록」 전환 버튼. 목록 보기는 기존 게시판 항목 그대로 **번호 · 제목 · 글쓴이 · 날짜 · 조회 수**, 가독성만 개선(행 높이·글자 크기·고정 공지 배경, 모바일은 제목 아래에 글쓴이·날짜·조회 수).
- 운영 적용: ①의 카드 목록과 기존 목록형(`$document_list` 표)을 둘 다 출력하고, 시안의 `js/news-pager.js` 전환 부분과 `css/news-board.css` 의 `.snews__toolbar`·`.snews__table` 스타일을 사용. 페이지 번호는 XE `$page_navigation` 을 쓰므로 news-pager.js 의 페이지 나누기 부분은 빼고 보기 전환만 사용.
- 번호: XE 목록의 `$no`(분류별 역순 번호), 조회 수: `$doc->get('readed_count')`, 글쓴이: `$doc->getNickName()`.
- 시안의 조회 수는 2026-12-14 수집 시점 값(고정값). 운영에서는 실시간.
