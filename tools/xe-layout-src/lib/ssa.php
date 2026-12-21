<?php
/* 순수안 V2 레이아웃 공용 함수 — 레이아웃 템플릿에서 require_once 로 불러씀
   PHP 5.4 이상 호환으로 작성(운영 PHP 버전 미확인). 접속 정보·계정은 넣지 않음 */
if (!defined('__XE__') && !defined('SSA_STANDALONE')) exit();
if (!defined('SSA_V2')) {
	define('SSA_V2', '2.0.0');
	define('SSA_PATH', '/layouts/soonsooan_v2/');
	define('SSA_PLACEHOLDER', SSA_PATH . 'img/news-placeholder.svg');

	/* ▼ 운영 적용 때 채우는 값 — 공지사항 게시판에 분류를 만든 뒤 category_srl 을 넣음 (0 이면 분류 없이 동작) */
	$GLOBALS['ssa_cfg'] = array(
		'board_mid'       => 's_4_1',
		'module_srl'      => 163,
		'cat_column'      => 0,      // 「칼럼」 분류 번호
		'cat_notice'      => 0,      // 「공지·이벤트」 분류 번호
		'list_count'      => 6,      // 메인 탭별 글 수
		'youtube_channel' => 'UCJyz6ST2HHb90yAJZ_Rt7SQ',
		'youtube_more'    => 'https://www.youtube.com/@purelogue',
		'blog_id'         => 'soonsooan',
		'cache_ttl'       => 86400,  // 유튜브·블로그 다시 받기 간격(초) = 24시간 → 외부 요청 하루 1번 정도 (2026-12-21)
		'retry_after'     => 1800,   // 외부 접속 실패 시 다시 시도까지(초) = 30분
		'remote_timeout'  => 3,      // 외부 요청 제한 시간(초) — 넘으면 이전 캐시 사용
		'cache_dir'       => 'files/ssa_v2/',
		'v2_layout_srl'   => 0,      // 「순수안 V2 메인」 레이아웃 번호: 회원 메뉴 「레이아웃 설정」(팝업 관리)이 이 설정 화면으로 이동. 0 이면 지금 화면의 레이아웃
	);

	function ssa_cfg($k) { return isset($GLOBALS['ssa_cfg'][$k]) ? $GLOBALS['ssa_cfg'][$k] : null; }

	/* 메인 화면 여부: 회원 기능(act) 요청이면 서브 공통 영역 + XE 본문으로 출력 */
	function ssa_is_main_view($act) { return !$act || $act == 'dispPageIndex'; }

	/* 로그인 회원 메뉴: XE 회원 메뉴(회원정보·작성 글·스크랩·저장 글·쪽지·친구 등) 주소와 이름 */
	function ssa_member_url($act) { return getUrl('', 'mid', 'index', 'act', $act); }
	function ssa_lang($v) { return Context::getLang($v); }
	function ssa_has_menu($act) { $li = Context::get('logged_info'); return $li && isset($li->menu_list) && is_array($li->menu_list) && isset($li->menu_list[$act]); }
	/* 관리자 「레이아웃 설정」: 팝업이 있는 「순수안 V2 메인」 설정 화면(서브페이지에서 눌러도 같은 화면) */
	function ssa_layout_url($li) {
		$srl = (int)ssa_cfg('v2_layout_srl');
		if (!$srl && $li && isset($li->layout_srl)) $srl = (int)$li->layout_srl;
		return getUrl('', 'module', 'admin', 'act', 'dispLayoutAdminModify', 'layout_srl', $srl);
	}

	/* 관리자 안내: 이 레이아웃이 「레이아웃 편집」 사본(files/faceOff)으로 표시 중이면 업데이트 파일이 반영되지 않음 */
	function ssa_faceoff_notice($li) {
		$u = Context::get('logged_info');
		if (!$u || !isset($u->is_admin) || $u->is_admin != 'Y' || !$li || empty($li->layout_srl)) return '';
		if (!is_file(_XE_PATH_ . 'files/faceOff/' . getNumberingPath((int)$li->layout_srl, 3) . 'layout.html')) return '';
		return '<div class="ssa-faceoff-notice" role="note" style="position:fixed;left:12px;bottom:12px;z-index:99999;max-width:420px;padding:12px 16px;border-radius:12px;background:#951414;color:#fff;font-size:13px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,.2)">관리자 안내: 이 화면은 「레이아웃 편집」으로 저장된 사본(레이아웃 번호 ' . (int)$li->layout_srl . ')으로 표시되고 있어 새 디자인 파일이 반영되지 않습니다. 관리 › 레이아웃 › 레이아웃 편집에서 「초기화」 후 다시 확인해 주세요. (관리자에게만 보임)</div>';
	}

	function ssa_url($kind) {
		if ($kind == 'logout') return getUrl('', 'mid', 'index', 'act', 'dispMemberLogout');
		if ($kind == 'member') return getUrl('', 'mid', 'index', 'act', 'dispMemberInfo');
		$c = ssa_cfg($kind == 'column' ? 'cat_column' : 'cat_notice');
		return $c ? getUrl('', 'mid', ssa_cfg('board_mid'), 'category', $c) : getUrl('', 'mid', ssa_cfg('board_mid'));
	}

	function ssa_json($v) {
		$f = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
		if (defined('JSON_UNESCAPED_UNICODE')) $f |= JSON_UNESCAPED_UNICODE;
		if (defined('JSON_UNESCAPED_SLASHES')) $f |= JSON_UNESCAPED_SLASHES;
		$s = json_encode($v, $f);
		return $s === false ? 'null' : $s;
	}

	/* 팝업: 레이아웃 설정의 3칸 → 리디자인 팝업(js/popup.js) 형식 */
	function ssa_popups_json($li) {
		$items = array();
		// 2026-12-21 블로그 팝업 자동 연동: 설정값이 없으면(처음) 사용, '사용 안 함'(N)이면 직접 등록한 이미지·주소
		$blogAuto = !isset($li->popup_blog_auto) || $li->popup_blog_auto !== 'N';
		$blogSlot = isset($li->popup_blog_slot) && in_array((string) $li->popup_blog_slot, array('1', '2', '3'), true) ? (int) $li->popup_blog_slot : 1;
		for ($i = 1; $i <= 3; $i++) {
			$use = isset($li->{'popup' . $i . '_use'}) ? $li->{'popup' . $i . '_use'} : 'N';
			$img = isset($li->{'popup' . $i . '_img'}) ? trim($li->{'popup' . $i . '_img'}) : '';
			if ($use != 'Y') continue;
			$it = null;
			if ($img) {
				$local = _XE_PATH_ . preg_replace('#^\./#', '', $img);
				$w = 572; $h = 572;
				if (is_file($local)) { $sz = @getimagesize($local); if ($sz) { $w = $sz[0]; $h = $sz[1]; } }
				$url = isset($li->{'popup' . $i . '_url'}) ? trim($li->{'popup' . $i . '_url'}) : '';
				$it = array(
					'image'  => preg_replace('#^\./#', '/', $img),
					'width'  => $w, 'height' => $h,
					'alt'    => isset($li->{'popup' . $i . '_alt'}) ? $li->{'popup' . $i . '_alt'} : '',
					'link'   => $url !== '' ? $url : null,
					'newTab' => isset($li->{'popup' . $i . '_newtab'}) && $li->{'popup' . $i . '_newtab'} == 'Y',
				);
			}
			// 블로그 자동 연동 칸: 최신 공개 글 대표 이미지·주소로 교체(실패 시 마지막 정상 글 → 직접 등록 내용) — lib/feeds.php ssa_popup_blog()
			if ($blogAuto && $i == $blogSlot && function_exists('ssa_popup_blog')) $it = ssa_popup_blog($it);
			if ($it) $items[] = $it;
		}
		$ver = isset($li->popup_version) && $li->popup_version !== '' ? $li->popup_version : substr(md5(serialize($items)), 0, 8);
		return ssa_json(array('enabled' => count($items) > 0, 'version' => $ver, 'items' => $items));
	}

	require_once dirname(__FILE__) . '/feeds.php';
	if (defined('__XE__')) require_once dirname(__FILE__) . '/news.php';
}
