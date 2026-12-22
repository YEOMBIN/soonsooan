<?php
/* 순수안 V2 — 「순수안 소식」 목록(공지사항·칼럼·치료후기)
   기존 게시판(sketchbook5)이 이미 만든 목록 데이터(document_list·notice_list·page_navigation·grant)를 그대로 받아
   리디자인 카드·표 화면 데이터로 바꿈. 새 조회를 하지 않으므로 권한·분류·검색·페이지·조회 수·글 주소가 기존과 같음.
   글 상세·글쓰기·수정·삭제·댓글·비밀번호 확인은 기존 스킨 화면 그대로(시안과 같음).
   main_layout 패치에서 $ssa_v2_news 가 참일 때만 board/news-list.html 을 그리고 기존 목록({$content})은 그리지 않음 */
if (!defined('__XE__')) exit();

define('SSA_NEWS_REVIEW_MID', 's_4_2');

/* 목록 화면인지: 소식 게시판 + 글 번호·다른 기능(act) 없음 */
function ssa_news_list_view() {
	if (is_file(_XE_PATH_ . 'layouts/soonsooan_v2/NEWS_OFF')) return false;   // 소식 목록만 되돌리는 스위치(서브 공통영역은 유지)
	$mid = (string)Context::get('mid');
	if ($mid !== ssa_cfg('board_mid') && $mid !== SSA_NEWS_REVIEW_MID) return false;
	if ((int)Context::get('document_srl') > 0) return false;
	$act = (string)Context::get('act');
	if ($act !== '' && $act !== 'dispBoardContent') return false;
	return true;
}

/* 분류 없이 /s_4_1 로 들어오면 공지·이벤트 분류 목록으로(칼럼이 공지 목록에 섞이지 않게). 분류를 만들기 전(0)에는 그대로 */
function ssa_news_redirect() {
	$not = (int)ssa_cfg('cat_notice');
	if (!$not || (string)Context::get('mid') !== ssa_cfg('board_mid')) return;
	if (Context::get('category') || Context::get('search_keyword') || headers_sent()) return;
	header('Location: ' . getNotEncodedFullUrl('', 'mid', ssa_cfg('board_mid'), 'category', $not), true, 302);
	exit();
}

function ssa_news_h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
// 링크용: getUrl() 은 이미 &amp; 로 바꿔서 돌려주므로 한 번 풀고 다시 한 번만 바꾼다(2026-12-21: 이중 변환으로 &amp;amp;page=2 가 되어 2·3쪽 이동이 안 되던 문제)
function ssa_news_u($u) { return ssa_news_h(html_entity_decode((string)$u, ENT_QUOTES, 'UTF-8')); }

/* 목록 화면 데이터 */
function ssa_news_ctx() {
	$c = new stdClass();
	$mid = (string)Context::get('mid');
	$col = (int)ssa_cfg('cat_column');
	$not = (int)ssa_cfg('cat_notice');
	$cat = (int)Context::get('category');
	$is_logged = (bool)Context::get('is_logged');
	$grant = Context::get('grant');

	$c->tab = $mid === SSA_NEWS_REVIEW_MID ? 'review' : ($col && $cat === $col ? 'column' : 'notice');
	$desc = array(
		'notice' => '순수안의 새로운 소식과 이벤트 등을 확인하실 수 있습니다.',
		'column' => '피부과 전문의가 직접 정리한 피부 · 시술 칼럼을 확인하실 수 있습니다.',
		'review' => '순수안피부과에서 시술 및 치료를 받으신 고객님께서 직접 남겨 주신 후기를 확인하실 수 있습니다.',
	);
	$c->desc = $desc[$c->tab];
	$c->url_notice = ssa_news_u(ssa_url('notice'));
	$c->url_column = ssa_news_u(ssa_url('column'));
	$c->url_review = ssa_news_u(getUrl('', 'mid', SSA_NEWS_REVIEW_MID));
	foreach (array('notice', 'review', 'column') as $t) {
		$c->{'cls_' . $t} = $c->tab === $t ? ' is-active' : '';
		$c->{'cur_' . $t} = $c->tab === $t ? ' aria-current="page"' : '';
	}

	// 목록 권한이 없으면(치료후기 비회원 등) 안내 화면
	$can_list = $grant && !empty($grant->list) && !empty($grant->access);
	$c->gate = !$can_list;
	$c->gate_member = $is_logged;   // 로그인했는데도 권한이 없을 때 문구
	$c->url_login = ssa_news_u(getUrl('', 'mid', $mid, 'act', 'dispMemberLoginForm'));
	$c->url_signup = ssa_news_u(getUrl('', 'mid', 'index', 'act', 'dispMemberSignUpForm'));
	$c->items = array();
	$c->pager = array();
	$c->total = 0;
	$c->write_url = '';
	// 관리자 도구(2026-12-21): 기존 스킨의 검색·설정·게시글 관리를 리디자인 목록에서도 제공
	$c->manager = $grant && !empty($grant->manager);
	$c->setup_url = $c->manager ? ssa_news_u(getUrl('act', 'dispBoardAdminBoardInfo', 'document_srl', '', 'page', '')) : '';
	$c->manage_url = $c->manager ? ssa_news_u(getUrl('', 'module', 'document', 'act', 'dispDocumentManageDocument')) : '';
	$c->mid = ssa_news_h($mid);
	$c->cat = $cat ? (int)$cat : '';
	$c->kw = ssa_news_h((string)Context::get('search_keyword'));
	$c->search_open = $c->kw !== '' ? ' is-open' : '';
	$c->reset_url = ssa_news_u(getUrl('search_keyword', '', 'search_target', '', 'page', '', 'document_srl', ''));
	$st = (string)Context::get('search_target');
	$opts = Context::get('search_option');
	if (!is_array($opts) || !count($opts)) $opts = array('title_content' => '제목+내용', 'title' => '제목', 'content' => '내용', 'nick_name' => '닉네임');
	$c->search_opts = array();
	foreach ($opts as $k => $v) $c->search_opts[] = (object)array('key' => ssa_news_h($k), 'label' => ssa_news_h($v), 'sel' => $k === $st ? ' selected' : '');
	if ($c->gate) return $c;

	if ($grant && !empty($grant->write_document)) {
		$c->write_url = ssa_news_u(getUrl('', 'mid', $mid, 'act', 'dispBoardWrite', 'category', $cat ? $cat : ''));
	}

	$page = max(1, (int)Context::get('page'));
	$seen = array();
	// 상단 고정 공지: 1쪽에서만, 칼럼 목록에는 넣지 않음, 분류 목록이면 같은 분류만
	$notices = Context::get('notice_list');
	if ($page === 1 && $c->tab !== 'column' && is_array($notices)) {
		foreach ($notices as $doc) {
			if (!is_object($doc) || !$doc->isExists()) continue;
			if ($cat && (int)$doc->get('category_srl') !== $cat) continue;
			if ($c->tab === 'notice' && $col && (int)$doc->get('category_srl') === $col) continue;
			$c->items[] = ssa_news_item($doc, true, '', $c->tab);
			$seen[$doc->document_srl] = true;
		}
	}
	$docs = Context::get('document_list');
	if (is_array($docs)) {
		foreach ($docs as $no => $doc) {
			if (!is_object($doc) || !$doc->isExists() || isset($seen[$doc->document_srl])) continue;
			$c->items[] = ssa_news_item($doc, false, $no, $c->tab);
		}
	}
	$c->total = number_format((int)Context::get('total_count'));

	// 페이지 번호: XE page_navigation 그대로(주소 ?page=N)
	$nav = Context::get('page_navigation');
	if ($nav && isset($nav->last_page) && $nav->last_page > 1) {
		$last = (int)$nav->last_page;
		$nav = clone $nav; $nav->point = 0;   // 기존 스킨이 이미 번호를 돌렸으므로 처음부터 다시
		$c->pager[] = $page > 1
			? (object)array('cls' => 'snews__dir', 'url' => ssa_news_u(getUrl('page', $page - 1, 'document_srl', '')), 'label' => '‹', 'aria' => ' aria-label="이전 페이지"', 'link' => true)
			: (object)array('cls' => 'snews__dir is-disabled', 'url' => '', 'label' => '‹', 'aria' => ' aria-hidden="true"', 'link' => false);
		while ($n = $nav->getNextPage()) {
			$c->pager[] = $n == $page
				? (object)array('cls' => 'is-current', 'url' => '', 'label' => (int)$n, 'aria' => ' aria-current="page"', 'link' => false)
				: (object)array('cls' => '', 'url' => ssa_news_u(getUrl('page', $n, 'document_srl', '')), 'label' => (int)$n, 'aria' => '', 'link' => true);
		}
		$c->pager[] = $page < $last
			? (object)array('cls' => 'snews__dir', 'url' => ssa_news_u(getUrl('page', $page + 1, 'document_srl', '')), 'label' => '›', 'aria' => ' aria-label="다음 페이지"', 'link' => true)
			: (object)array('cls' => 'snews__dir is-disabled', 'url' => '', 'label' => '›', 'aria' => ' aria-hidden="true"', 'link' => false);
	}
	return $c;
}

function ssa_news_item($doc, $pinned, $no, $tab) {
	$it = new stdClass();
	$secret = $doc->isSecret();
	$it->cls = $pinned ? ' is-pinned' : '';
	$it->url = ssa_news_u($doc->getPermanentUrl());
	$it->title = ssa_news_h(html_entity_decode($doc->getTitleText(), ENT_QUOTES, 'UTF-8'));   // XE 저장값(이미 코드화) 이중 변환 방지
	$it->date = ssa_news_h($doc->getRegdate('Y.m.d'));
	$it->author = ssa_news_h($doc->getNickName());
	$it->hits = number_format((int)$doc->get('readed_count'));
	$it->no = $pinned ? '' : (int)$no;
	$it->badge = $pinned ? '공지' : ($secret ? '비밀글' : ($tab === 'column' ? '칼럼' : ''));
	// 썸네일: 본문 첫 이미지(XE 썸네일, 원본 비율). 비밀글은 이미지를 쓰지 않음(XE 도 권한 없으면 빈 값)
	$thumb = $secret ? '' : $doc->getThumbnail(600, 600, 'ratio');
	$it->thumb = $thumb ? ssa_news_h($thumb) : '';
	$it->ph = SSA_PATH . 'assets/img/og-image.png';
	$it->srl = (int)$doc->document_srl;
	$it->carted = method_exists($doc, 'isCarted') && $doc->isCarted() ? ' checked' : '';   // 게시글 관리 선택 상태(XE 세션)
	return $it;
}

/* 2026-12-22 글 상세 화면(공지사항·칼럼·치료후기 한 글 보기): 목록과 같은 제목·탭 머리말만 위에 붙이고, 글 본문·댓글·버튼은 기존 스킨 그대로(모양은 css/news-read.css)
   조건: 소식 게시판 + 글 번호 있음 + 다른 기능(act) 없음. 글쓰기·수정·삭제·비밀번호 확인 화면에는 붙이지 않음 */
function ssa_news_read_view() {
	if (is_file(_XE_PATH_ . 'layouts/soonsooan_v2/NEWS_OFF')) return false;
	$mid = (string)Context::get('mid');
	if ($mid !== ssa_cfg('board_mid') && $mid !== SSA_NEWS_REVIEW_MID) return false;
	if ((int)Context::get('document_srl') <= 0) return false;
	$act = (string)Context::get('act');
	return $act === '' || $act === 'dispBoardContent';
}
function ssa_news_read_ctx() {
	$c = new stdClass();
	$mid = (string)Context::get('mid');
	$col = (int)ssa_cfg('cat_column');
	$cat = (int)Context::get('category');
	$doc = Context::get('oDocument');
	if (!$cat && is_object($doc) && method_exists($doc, 'get')) $cat = (int)$doc->get('category_srl');
	$c->tab = $mid === SSA_NEWS_REVIEW_MID ? 'review' : ($col && $cat === $col ? 'column' : 'notice');
	$names = array('notice' => '공지사항', 'column' => '칼럼', 'review' => '치료후기');
	$c->name = $names[$c->tab];
	$c->url_notice = ssa_news_u(ssa_url('notice'));
	$c->url_column = ssa_news_u(ssa_url('column'));
	$c->url_review = ssa_news_u(getUrl('', 'mid', SSA_NEWS_REVIEW_MID));
	foreach (array('notice', 'review', 'column') as $t) {
		$c->{'cls_' . $t} = $c->tab === $t ? ' is-active' : '';
		$c->{'cur_' . $t} = $c->tab === $t ? ' aria-current="page"' : '';
	}
	$c->url_list = $c->{'url_' . $c->tab};
	return $c;
}

/* 2026-12-22 순수안 소식 글쓰기·수정 화면(기존 sketchbook5 글쓰기 + CKEditor 그대로, 겉모양만 css/news-write.css) */
function ssa_news_write_view() {
	if (is_file(_XE_PATH_ . 'layouts/soonsooan_v2/NEWS_OFF')) return false;
	$mid = (string)Context::get('mid');
	if ($mid !== ssa_cfg('board_mid') && $mid !== SSA_NEWS_REVIEW_MID) return false;
	return (string)Context::get('act') === 'dispBoardWrite';
}
function ssa_news_write_ctx() {
	$c = ssa_news_read_ctx();
	$c->is_edit = (int)Context::get('document_srl') > 0;
	$c->mode = $c->is_edit ? '글 수정' : '새 글 쓰기';
	if ((string)Context::get('mid') !== SSA_NEWS_REVIEW_MID && !$c->is_edit && !(int)Context::get('category')) $c->name = '공지사항 · 칼럼';
	return $c;
}
