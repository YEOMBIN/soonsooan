<?php
/* 순수안 V2 — 유튜브·블로그 캐시 뒤에서 갱신 (브라우저가 캐시가 오래됐을 때만 따로 호출)
   XE 를 거치지 않는 가벼운 요청. 캐시가 신선하면 아무것도 하지 않고, 갱신 중이면 바로 끝남.
   개인정보·계정 없음. 응답 본문 없음(204) */
define('SSA_STANDALONE', true);
if (!defined('_XE_PATH_')) define('_XE_PATH_', str_replace('\\', '/', realpath(dirname(__FILE__) . '/../../..')) . '/');
if (!is_file(_XE_PATH_ . 'config/config.inc.php')) { header('HTTP/1.1 404 Not Found'); exit(); }   // XE 루트가 아니면 중단
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] !== 'POST') { header('HTTP/1.1 405 Method Not Allowed'); exit(); }
ignore_user_abort(true);
@set_time_limit(30);
require_once dirname(__FILE__) . '/ssa.php';
ssa_refresh_feeds(false);
header('HTTP/1.1 204 No Content');
header('Cache-Control: no-store');
