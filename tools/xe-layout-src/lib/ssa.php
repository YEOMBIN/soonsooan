<?php
/* 순수안 V2 레이아웃 공용 함수 — 레이아웃 템플릿에서 require_once 로 불러씀
   PHP 5.4 이상 호환으로 작성(운영 PHP 버전 미확인). 접속 정보·계정은 넣지 않음 */
if (!defined('__XE__')) exit();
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
		'cache_ttl'       => 3600,   // 유튜브·블로그 다시 받기 간격(초)
		'remote_timeout'  => 3,      // 외부 요청 제한 시간(초) — 넘으면 이전 캐시 사용
		'cache_dir'       => 'files/ssa_v2/',
		'v2_layout_srl'   => 0,      // 「순수안 V2 메인」 레이아웃 번호: 회원 메뉴 「레이아웃 설정」(팝업 관리)이 이 설정 화면으로 이동. 0 이면 지금 화면의 레이아웃
		'counsel_password' => '',   // 빠른상담 비밀글 비밀번호: 배포 때 main_layout/include/contact/contact.html 의 hidden password 값을 그대로 옮김(문서에 기록하지 않음)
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
		for ($i = 1; $i <= 3; $i++) {
			$use = isset($li->{'popup' . $i . '_use'}) ? $li->{'popup' . $i . '_use'} : 'N';
			$img = isset($li->{'popup' . $i . '_img'}) ? trim($li->{'popup' . $i . '_img'}) : '';
			if ($use != 'Y' || !$img) continue;
			$local = _XE_PATH_ . preg_replace('#^\./#', '', $img);
			$w = 572; $h = 572;
			if (is_file($local)) { $sz = @getimagesize($local); if ($sz) { $w = $sz[0]; $h = $sz[1]; } }
			$url = isset($li->{'popup' . $i . '_url'}) ? trim($li->{'popup' . $i . '_url'}) : '';
			$items[] = array(
				'image'  => preg_replace('#^\./#', '/', $img),
				'width'  => $w, 'height' => $h,
				'alt'    => isset($li->{'popup' . $i . '_alt'}) ? $li->{'popup' . $i . '_alt'} : '',
				'link'   => $url !== '' ? $url : null,
				'newTab' => isset($li->{'popup' . $i . '_newtab'}) && $li->{'popup' . $i . '_newtab'} == 'Y',
			);
		}
		$ver = isset($li->popup_version) && $li->popup_version !== '' ? $li->popup_version : substr(md5(serialize($items)), 0, 8);
		return ssa_json(array('enabled' => count($items) > 0, 'version' => $ver, 'items' => $items));
	}

	require_once dirname(__FILE__) . '/feeds.php';
}
