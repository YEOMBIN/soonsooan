<?php
/* 순수안 V2 — 메인 「순수안 소식」 데이터 (js/news.js 의 window.SS_FEEDS 형식)
   - 칼럼·공지사항: XE 게시판(s_4_1)에서 매 요청 직접 읽음 → 글 등록·수정 즉시 반영. 썸네일 = 본문 첫 이미지(XE getThumbnail)
   - 유튜브·블로그: 공식 RSS 를 서버가 받아 files/ssa_v2/feeds.json 에 캐시(기본 1시간). 실패하면 이전 캐시 유지
   - 블로그 대표 이미지는 네이버 외부 표시 차단 때문에 서버에 내려받아(files/ssa_v2/) 사용 */
if (!defined('__XE__')) exit();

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
			$t = $doc->getThumbnail(400, 400, 'crop');
			$items[] = array(
				'title' => $doc->getTitleText(),
				'date'  => $doc->getRegdate('Y.m.d'),
				'url'   => $doc->getPermanentUrl(),
				'thumb' => $t ? $t : SSA_PLACEHOLDER,
			);
		}
	}
	return $items;
}

function ssa_remote($url) {
	$t = ssa_cfg('remote_timeout');
	if (class_exists('FileHandler') && method_exists('FileHandler', 'getRemoteResource')) {
		$body = FileHandler::getRemoteResource($url, null, $t, 'GET', null, array('User-Agent' => 'Mozilla/5.0 (compatible; SoonsooanSite/2.0)'));
		if ($body) return $body;
	}
	$ctx = stream_context_create(array('http' => array('timeout' => $t, 'header' => "User-Agent: Mozilla/5.0 (compatible; SoonsooanSite/2.0)\r\n")));
	$body = @file_get_contents($url, false, $ctx);
	return $body ? $body : null;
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
		$items[] = array(
			'title' => (string) $e->title,
			'date'  => date('Y.m.d', strtotime((string) $e->published)),
			'url'   => 'https://www.youtube.com/watch?v=' . $id,
			'thumb' => 'https://i.ytimg.com/vi/' . $id . '/hqdefault.jpg',
		);
	}
	return $items;
}

function ssa_blog_thumb($src, $dir) {
	$name = 'blog-' . substr(md5($src), 0, 16) . '.jpg';
	$file = _XE_PATH_ . $dir . $name;
	if (is_file($file)) return '/' . $dir . $name;
	$img = ssa_remote($src);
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
		$link = preg_replace('/\?.*$/', '', (string) $it->link);
		$thumb = null;
		if (preg_match('/<img[^>]+src=["\']([^"\']+)/i', (string) $it->description, $m)) $thumb = ssa_blog_thumb(html_entity_decode($m[1]), $dir);
		$items[] = array(
			'title' => html_entity_decode(strip_tags((string) $it->title), ENT_QUOTES, 'UTF-8'),
			'date'  => date('Y.m.d', strtotime((string) $it->pubDate)),
			'url'   => $link,
			'thumb' => $thumb ? $thumb : SSA_PLACEHOLDER,
		);
	}
	return $items;
}

/* 유튜브·블로그 캐시 — 동시에 여러 요청이 와도 한 요청만 외부에 접속(flock) */
function ssa_external_feeds() {
	$dir = ssa_cfg('cache_dir');
	$abs = _XE_PATH_ . $dir;
	if (!is_dir($abs)) @mkdir($abs, 0755, true);
	$cacheFile = $abs . 'feeds.json';
	$cache = is_file($cacheFile) ? json_decode(@file_get_contents($cacheFile), true) : null;
	if (!is_array($cache)) $cache = array('time' => 0, 'youtube' => array(), 'blog' => array());
	if (time() - $cache['time'] < ssa_cfg('cache_ttl')) return $cache;

	$lock = @fopen($abs . 'feeds.lock', 'c');
	if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) return $cache;   // 다른 요청이 갱신 중 → 이전 캐시
	$yt = ssa_remote('https://www.youtube.com/feeds/videos.xml?channel_id=' . ssa_cfg('youtube_channel'));
	$yt = $yt ? ssa_parse_youtube($yt) : null;
	$bl = ssa_remote('https://rss.blog.naver.com/' . ssa_cfg('blog_id') . '.xml');
	$bl = $bl ? ssa_parse_blog($bl, $dir) : null;
	$ok = ($yt !== null || $bl !== null);
	if ($yt) $cache['youtube'] = $yt;
	if ($bl) $cache['blog'] = $bl;
	// 실패하면 10분 뒤 다시 시도(외부 장애 때 매 요청 접속 방지)
	$cache['time'] = $ok ? time() : time() - ssa_cfg('cache_ttl') + 600;
	@file_put_contents($cacheFile . '.tmp', json_encode($cache));
	@rename($cacheFile . '.tmp', $cacheFile);
	flock($lock, LOCK_UN); fclose($lock);
	return $cache;
}

function ssa_feeds_json() {
	$col = ssa_cfg('cat_column'); $not = ssa_cfg('cat_notice');
	$ext = ssa_external_feeds();
	$feeds = array(
		'updatedAt' => date('Y-m-d'),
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
