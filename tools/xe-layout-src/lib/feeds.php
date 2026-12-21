<?php
/* 순수안 V2 — 메인 「순수안 소식」 데이터 (js/news.js 의 window.SS_FEEDS 형식)
   - 칼럼·공지사항: XE 게시판(s_4_1)에서 매 요청 직접 읽음 → 글 등록·수정 즉시 반영. 썸네일 = 본문 첫 이미지(XE getThumbnail)
   - 유튜브·블로그: 공식 RSS 를 서버가 받아 files/ssa_v2/feeds.json 에 캐시(24시간, ssa.php cache_ttl). 실패하면 이전 캐시 유지·30분 뒤 재시도
   - 블로그 대표 이미지는 네이버 외부 표시 차단 때문에 서버에 내려받아(files/ssa_v2/) 사용
   - 방문자 대기 방지(2026-12-21): 캐시가 24시간 넘으면 화면은 이전 캐시로 바로 그리고, 브라우저가 lib/refresh.php 를
     따로 불러 뒤에서 갱신. 캐시가 아예 없거나 6일 넘게 갱신 못 했을 때만 그 요청 안에서 직접 갱신.
     한 번 갱신할 때 블로그 이미지는 최대 3장만 새로 내려받음(나머지는 다음 갱신 때)
   - 2026-12-21 보완: 썸네일 크롭 없이 원본 비율(ratio), 제목 특수문자 복원, 게시판 글은 같은 탭(상대 주소),
     블로그 고해상도(type=w2, 네이버 Referer), 유튜브 쇼츠는 재생 전 표지(maxresdefault 가운데 9:16, 실패 시 hqdefault), 날짜 한국 시간 */
if (!defined('__XE__') && !defined('SSA_STANDALONE')) exit();

/* XE 는 제목을 저장할 때 HTML 특수문자를 코드로 바꿔 둠 → 원래 글자로 되돌림(화면에서는 js/news.js 가 다시 안전하게 처리) */
function ssa_plain($s) { return html_entity_decode(strip_tags((string)$s), ENT_QUOTES, 'UTF-8'); }
function ssa_kdate($s) {
	try { $d = new DateTime((string)$s); $d->setTimezone(new DateTimeZone('Asia/Seoul')); return $d->format('Y.m.d'); } catch (Exception $e) { return ''; }
}
function ssa_https($u) { return preg_match('#^https://#i', (string)$u) ? (string)$u : ''; }

function ssa_doc_items($category_srl, $skip_category) {
	$oDocumentModel = getModel('document');
	$args = new stdClass();
	$args->module_srl = ssa_cfg('module_srl');
	$args->list_count = ssa_cfg('list_count') + 4;   // 비밀글·제외 분류를 건너뛸 여유
	$args->page = 1;
	$args->sort_index = 'regdate';
	$args->order_type = 'desc';
	$args->statusList = array('PUBLIC');   // 공개 글만. 숨김(비공개·임시저장)·비밀글은 메인에 절대 노출하지 않음
	if ($category_srl) $args->category_srl = $category_srl;
	$out = $oDocumentModel->getDocumentList($args, false, false);
	$items = array();
	if ($out && !empty($out->data)) {
		foreach ($out->data as $doc) {
			if (count($items) >= ssa_cfg('list_count')) break;
			if ($doc->get('status') !== 'PUBLIC') continue;   // 이중 확인: 숨김 처리 글 제외
			if ($doc->isSecret()) continue;
			if ($skip_category && $doc->get('category_srl') == $skip_category) continue;
			$t = $doc->getThumbnail(600, 600, 'ratio');   // 본문 첫 이미지, 크롭 없이 원본 비율(시안과 같음)
			$items[] = array(
				'title' => ssa_plain($doc->getTitleText()),
				'date'  => $doc->getRegdate('Y.m.d'),
				'url'   => getUrl('', 'mid', ssa_cfg('board_mid'), 'document_srl', (int)(!empty($doc->document_srl) ? $doc->document_srl : $doc->get('document_srl'))),   // 같은 사이트 상대 주소 → 같은 탭
				'thumb' => $t ? $t : SSA_PLACEHOLDER,
			);
		}
	}
	return $items;
}

function ssa_remote($url, $referer = '') {
	$t = ssa_cfg('remote_timeout');
	$h = array('User-Agent' => 'Mozilla/5.0 (compatible; SoonsooanSite/2.0)');
	if ($referer) $h['Referer'] = $referer;
	if (class_exists('FileHandler') && method_exists('FileHandler', 'getRemoteResource')) {
		$body = FileHandler::getRemoteResource($url, null, $t, 'GET', null, $h);
		if ($body) return $body;
	}
	if (function_exists('curl_init')) {
		$ch = curl_init($url);
		curl_setopt_array($ch, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 3,
			CURLOPT_CONNECTTIMEOUT => $t, CURLOPT_TIMEOUT => $t, CURLOPT_USERAGENT => $h['User-Agent'], CURLOPT_REFERER => $referer));
		$body = curl_exec($ch);
		$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
		curl_close($ch);
		if ($body && $code >= 200 && $code < 300) return $body;
	}
	$ctx = stream_context_create(array('http' => array('timeout' => $t, 'header' => 'User-Agent: ' . $h['User-Agent'] . "\r\n" . ($referer ? 'Referer: ' . $referer . "\r\n" : ''))));
	$body = @file_get_contents($url, false, $ctx);
	return $body ? $body : null;
}

/* 유튜브 최신 영상: 채널 피드 → 실패하면 업로드 재생목록 피드(UC… → UU…)로 한 번 더 */
function ssa_youtube_items() {
	$ch = ssa_cfg('youtube_channel');
	$urls = array('https://www.youtube.com/feeds/videos.xml?channel_id=' . $ch);
	if (strpos($ch, 'UC') === 0) $urls[] = 'https://www.youtube.com/feeds/videos.xml?playlist_id=UU' . substr($ch, 2);
	foreach ($urls as $u) {
		$x = ssa_remote($u);
		$items = $x ? ssa_parse_youtube($x) : null;
		if (!empty($items)) return $items;
	}
	return null;
}

function ssa_parse_youtube($xml) {
	$items = array();
	$x = @simplexml_load_string($xml);
	if (!$x) return null;
	foreach ($x->entry as $e) {
		if (count($items) >= ssa_cfg('list_count')) break;
		$yt = $e->children('http://www.youtube.com/xml/schemas/2015');
		$id = (string) $yt->videoId;
		if (!$id) continue;
		if (!preg_match('/^[A-Za-z0-9_-]{6,20}$/', $id)) continue;
		$link = '';
		foreach ($e->link as $l) { if ((string) $l['rel'] == 'alternate') $link = ssa_https((string) $l['href']); }
		$items[] = array(
			'title' => ssa_plain($e->title),
			'date'  => ssa_kdate($e->published),
			'url'   => $link ? $link : 'https://www.youtube.com/watch?v=' . $id,   // 쇼츠는 /shorts/ 주소 그대로
			// 2026-12-21: 쇼츠는 유튜브에서 재생 전에 보이는 표지(직접 올린 썸네일)가 maxresdefault 가운데 9:16 띠에 있음 → 홈페이지 9:16 카드(object-fit:cover)가 정확히 그 띠만 보여 줌.
			//   (oar2.jpg 는 영상 중간 장면이라 표지와 달랐음) 일반 영상은 기존대로 oar2. 없으면 js/news.js 가 fallback(hqdefault, 같은 구도) → 기본 이미지
			'thumb' => 'https://i.ytimg.com/vi/' . $id . (strpos($link, '/shorts/') !== false ? '/maxresdefault.jpg' : '/oar2.jpg'),
			'fallback' => 'https://i.ytimg.com/vi/' . $id . '/hqdefault.jpg',
		);
	}
	return $items;
}

function ssa_blog_thumb($src, $dir) {
	$name = 'blog-' . substr(md5($src), 0, 16) . '.jpg';
	$file = _XE_PATH_ . $dir . $name;
	if (is_file($file)) return '/' . $dir . $name;
	if ($GLOBALS['ssa_thumb_budget'] <= 0) return null;   // 이번 갱신에서 내려받을 수 있는 수를 다 씀
	$GLOBALS['ssa_thumb_budget']--;
	$img = ssa_remote($src, 'https://blog.naver.com/');
	if (!$img || strlen($img) > 3 * 1024 * 1024) return null;
	$tmp = $file . '.tmp';
	if (@file_put_contents($tmp, $img) === false) return null;
	$sz = @getimagesize($tmp);
	if (!$sz || !in_array($sz[2], array(IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_GIF, defined('IMAGETYPE_WEBP') ? IMAGETYPE_WEBP : -1))) { @unlink($tmp); return null; }
	@rename($tmp, $file);
	return '/' . $dir . $name;
}

function ssa_parse_blog($xml, $dir) {
	$items = array();
	$x = @simplexml_load_string($xml, 'SimpleXMLElement', LIBXML_NOCDATA);
	if (!$x || !isset($x->channel)) return null;
	foreach ($x->channel->item as $it) {
		if (count($items) >= ssa_cfg('list_count')) break;
		$link = ssa_https(preg_replace('/\?.*$/', '', trim((string) $it->link)));
		if (!$link) continue;
		$thumb = null;
		// RSS 이미지는 작은 썸네일(type=s3, 365px) → 고해상도(type=w2, 약 740px)로 받음
		if (preg_match('/<img[^>]+src=["\']([^"\']+)/i', (string) $it->description, $m)) {
			$src = ssa_https(html_entity_decode($m[1]));
			if ($src && preg_match('#^https://[a-z0-9.-]+\.pstatic\.net/#i', $src)) $thumb = ssa_blog_thumb(preg_replace('/\?.*$/', '', $src) . '?type=w2', $dir);
		}
		$items[] = array(
			'title' => ssa_plain($it->title),
			'date'  => ssa_kdate($it->pubDate),
			'url'   => $link,
			'thumb' => $thumb ? $thumb : SSA_PLACEHOLDER,
		);
	}
	return $items;
}

/* 2026-12-21 블로그 팝업 자동 연동 — 순수안 소식 블로그 캐시(feeds.json)의 최신 공개 글 1건을 팝업 형식으로.
   외부 접속 없음(캐시만 읽음, 갱신 주기는 순수안 소식과 같은 24시간). 대표 이미지를 못 받은 글이면
   마지막으로 정상 표시한 글(files/ssa_v2/popup-blog.json)을, 그것도 없으면 그 칸에 직접 등록한 내용($manual)을 씀 */
function ssa_popup_blog($manual) {
	$dir = ssa_cfg('cache_dir');
	$lastFile = _XE_PATH_ . $dir . 'popup-blog.json';
	$cache = ssa_feed_cache();
	$b = !empty($cache['blog'][0]) ? $cache['blog'][0] : null;
	if ($b && !empty($b['thumb']) && $b['thumb'] !== SSA_PLACEHOLDER && strpos($b['thumb'], '/' . $dir) === 0 && !empty($b['url'])) {
		$local = _XE_PATH_ . ltrim($b['thumb'], '/');
		$sz = is_file($local) ? @getimagesize($local) : false;
		if ($sz && $sz[0] > 0 && $sz[1] > 0) {
			$it = array('image' => $b['thumb'], 'width' => $sz[0], 'height' => $sz[1], 'alt' => (string) $b['title'], 'link' => $b['url'], 'newTab' => true);
			$json = json_encode($it);
			if (!is_file($lastFile) || @file_get_contents($lastFile) !== $json) { @file_put_contents($lastFile . '.tmp', $json); @rename($lastFile . '.tmp', $lastFile); }
			return $it;
		}
	}
	$last = is_file($lastFile) ? json_decode(@file_get_contents($lastFile), true) : null;
	if (is_array($last) && !empty($last['image']) && !empty($last['link']) && is_file(_XE_PATH_ . ltrim($last['image'], '/'))) return $last;
	return $manual;
}

/* 유튜브·블로그 캐시 읽기 — 화면 출력 중에는 외부 접속을 하지 않는 것이 기본 */
function ssa_feed_cache() {
	$file = _XE_PATH_ . ssa_cfg('cache_dir') . 'feeds.json';
	$cache = is_file($file) ? json_decode(@file_get_contents($file), true) : null;
	if (!is_array($cache) || !isset($cache['time'])) $cache = array('time' => 0, 'youtube' => array(), 'blog' => array(), 'missing' => true);
	return $cache;
}

/* 외부 RSS 다시 받기 — 동시에 여러 요청이 와도 한 요청만 외부에 접속(flock). $force=false 면 신선할 때 건너뜀 */
function ssa_refresh_feeds($force) {
	$dir = ssa_cfg('cache_dir');
	$abs = _XE_PATH_ . $dir;
	if (!is_dir($abs)) @mkdir($abs, 0755, true);
	$cache = ssa_feed_cache();
	if (!$force && time() - $cache['time'] < ssa_cfg('cache_ttl')) return $cache;

	$lock = @fopen($abs . 'feeds.lock', 'c');
	if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return $cache;   // 다른 요청이 갱신 중 → 이전 캐시
	$cache = ssa_feed_cache();                                       // 잠금 사이에 갱신됐는지 다시 확인
	if (!$force && time() - $cache['time'] < ssa_cfg('cache_ttl')) { flock($lock, LOCK_UN); fclose($lock); return $cache; }
	$GLOBALS['ssa_thumb_budget'] = (int)ssa_cfg('list_count');   // 한 번 갱신에 블로그 이미지 전부(6장) 받기 (2026-12-21: 3장 제한으로 나머지가 24시간 기본 이미지로 남던 문제)
	$yt = ssa_youtube_items();
	$bl = ssa_remote('https://rss.blog.naver.com/' . ssa_cfg('blog_id') . '.xml');
	$bl = $bl ? ssa_parse_blog($bl, $dir) : null;
	$ok = ($yt !== null || $bl !== null);
	if ($yt) $cache['youtube'] = $yt;
	if ($bl) $cache['blog'] = $bl;
	unset($cache['missing']);
	// 실패하면 30분 뒤 다시 시도(외부 장애 때 매 요청 접속 방지)
	$cache['time'] = $ok ? time() : time() - ssa_cfg('cache_ttl') + ssa_cfg('retry_after');
	// 블로그 이미지 중 못 받은 것이 있으면 24시간이 아니라 30분 뒤 다시 시도(받아 둔 이미지는 다시 받지 않음)
	// 유튜브를 못 받았으면(빈 목록 포함) 24시간이 아니라 30분 뒤 다시 시도 — 2026-12-21: 서버의 유튜브 접속이 한 번 실패한 채 24시간 비어 있던 문제
	if ($ok && empty($yt)) $cache['time'] = time() - ssa_cfg('cache_ttl') + ssa_cfg('retry_after');
	if ($ok && $bl) { foreach ($bl as $b) { if ($b['thumb'] === SSA_PLACEHOLDER) { $cache['time'] = time() - ssa_cfg('cache_ttl') + ssa_cfg('retry_after'); break; } } }
	@file_put_contents($abs . 'feeds.json.tmp', json_encode($cache));
	@rename($abs . 'feeds.json.tmp', $abs . 'feeds.json');
	flock($lock, LOCK_UN); fclose($lock);
	return $cache;
}

/* 화면용: 신선하면 그대로, 24시간~6일이면 이전 캐시 + stale 표시(브라우저가 refresh.php 호출), 없거나 6일 넘으면 직접 갱신 */
function ssa_external_feeds() {
	$cache = ssa_feed_cache();
	$age = time() - $cache['time'];
	if ($age < ssa_cfg('cache_ttl')) return $cache;
	if (!empty($cache['missing']) || $age > ssa_cfg('cache_ttl') * 6) return ssa_refresh_feeds(false);
	$cache['stale'] = true;
	return $cache;
}

function ssa_feeds_json() {
	$col = ssa_cfg('cat_column'); $not = ssa_cfg('cat_notice');
	$ext = ssa_external_feeds();
	$feeds = array(
		'updatedAt' => date('Y-m-d'),
		'placeholder' => SSA_PLACEHOLDER,   // 이미지를 못 불러오면 js/news.js 가 이 기본 이미지로 바꿈
		'stale' => !empty($ext['stale']),
		'categories' => array(
			'column'  => array('label' => '칼럼', 'more' => ssa_url('column'), 'moreLabel' => '칼럼 더보기',
				'items' => $col ? ssa_doc_items($col, 0) : array()),
			'youtube' => array('label' => '유튜브', 'more' => ssa_cfg('youtube_more'), 'moreLabel' => '유튜브 더보기', 'items' => $ext['youtube']),
			'blog'    => array('label' => '블로그', 'more' => 'https://blog.naver.com/' . ssa_cfg('blog_id'), 'moreLabel' => '블로그 더보기', 'items' => $ext['blog']),
			// 분류를 만들기 전(cat_notice=0)에는 게시판 전체 최신 글, 만든 뒤에는 공지·이벤트 분류만
			'notice'  => array('label' => '공지사항', 'more' => ssa_url('notice'), 'moreLabel' => '공지사항 더보기',
				'items' => ssa_doc_items($not, $not ? 0 : $col)),
			'review'  => array('label' => '치료후기', 'more' => getUrl('', 'mid', 's_4_2'), 'moreLabel' => '치료후기 더보기',
				'items' => array(), 'empty' => '치료후기는 게시판에서 확인하실 수 있습니다.'),
		),
	);
	return ssa_json($feeds);
}
