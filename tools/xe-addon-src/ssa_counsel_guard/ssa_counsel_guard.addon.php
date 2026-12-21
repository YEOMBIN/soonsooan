<?php
/* 순수안 빠른상담 보호 애드온 (ssa_counsel_guard) — XE 1.8, PHP 5.3 이상
 *
 * 빠른상담(counsel) 게시판은 비회원이 이름·연락처를 남기는 곳이라, 레이아웃·게시판 권한 설정이
 * 잘못되어 있어도 상담 글이 밖으로 보이지 않도록 서버에서 한 번 더 막는다.
 *
 *  1) 관리자(와 지정 그룹)가 아니면 counsel 게시판·글·댓글로 향하는 모든 요청을 거절한다.
 *     mid=counsel, module_srl, document_srl(주소 /글번호 포함), comment_srl 로 들어오는 경로 모두.
 *     비밀번호 확인(procBoardVerificationPassword)도 거절 → 예전 공통 비밀번호로 지난 상담 글을 열 수 없음.
 *  2) 비관리자에게 허용하는 것은 새 글 등록(procBoardInsertDocument, POST)뿐. 기존 글 수정 경로는 막는다.
 *  3) 등록 값은 서버에서 다시 정한다: 비밀글, 서버가 만든 무작위 비밀번호(아무도 모름), 공지 아님,
 *     제목·본문은 이름·연락처·내용으로 다시 만들어 HTML 을 걸러 낸다(기존 contact.js 와 같은 형식).
 *  4) 반복 접수 제한: 같은 세션 연속 접수 간격, 같은 내용 10분 내 재접수, 같은 IP 시간당 건수.
 *     IP 는 날짜가 섞인 해시로만 files/ssa_v2/counsel_rl/ 에 저장(이름·연락처는 저장하지 않음).
 *
 * 애드온은 before_module_init 에서 ModuleHandler->error 를 정해 요청 자체를 멈춘다
 * (XE 기본 captcha 애드온과 같은 방식. before_module_proc 의 stop() 은 액션 실행을 막지 못함).
 */
if(!defined('__XE__')) exit();

if(!class_exists('SsaCounselGuard', false))
{
	class SsaCounselGuard
	{
		var $mid = 'counsel';
		var $viewer_groups = array();
		var $min_interval = 30;
		var $per_hour = 10;
		var $dup_window = 600;
		var $rl_dir = '';
		var $now = 0;

		function __construct($addon_info = null)
		{
			$this->now = time();
			if($addon_info)
			{
				if(!empty($addon_info->counsel_mid)) $this->mid = trim($addon_info->counsel_mid);
				if(!empty($addon_info->viewer_groups))
				{
					foreach(explode(',', $addon_info->viewer_groups) as $g)
					{
						$g = (int)trim($g);
						if($g > 0) $this->viewer_groups[] = $g;
					}
				}
				if(isset($addon_info->min_interval) && $addon_info->min_interval !== '') $this->min_interval = max(0, (int)$addon_info->min_interval);
				if(isset($addon_info->per_hour) && $addon_info->per_hour !== '') $this->per_hour = max(0, (int)$addon_info->per_hour);
			}
			$this->rl_dir = _XE_PATH_ . 'files/ssa_v2/counsel_rl/';
		}

		/* 결과: null 이면 통과, 문자열이면 그 메시지로 요청 중단 */
		function check()
		{
			$oModuleModel = getModel('module');
			$info = $oModuleModel->getModuleInfoByMid($this->mid);
			if(!$info || empty($info->module_srl)) return null;   // 게시판이 없으면 아무것도 하지 않음
			$srl = (int)$info->module_srl;

			if(!$this->isTarget($srl)) return null;
			if($this->isViewer()) return null;

			$act = (string)Context::get('act');
			if($act !== 'procBoardInsertDocument') return 'msg_not_permitted';
			if(isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'GET') return 'msg_not_permitted';
			return $this->prepareInsert();
		}

		function isTarget($srl)
		{
			if((string)Context::get('mid') === $this->mid) return true;
			if((int)Context::get('module_srl') === $srl) return true;

			$doc = (int)Context::get('document_srl');
			if($doc > 0)
			{
				$oDocument = getModel('document')->getDocument($doc, false, false);
				if($oDocument && $oDocument->isExists() && (int)$oDocument->get('module_srl') === $srl) return true;
			}
			$cmt = (int)Context::get('comment_srl');
			if($cmt > 0)
			{
				$oComment = getModel('comment')->getComment($cmt, false, array('comment_srl', 'module_srl'));
				if($oComment && $oComment->isExists() && (int)$oComment->get('module_srl') === $srl) return true;
			}
			return false;
		}

		function isViewer()
		{
			$li = Context::get('logged_info');
			if(!$li || !Context::get('is_logged')) return false;
			if(isset($li->is_admin) && $li->is_admin == 'Y') return true;
			if($this->viewer_groups && isset($li->group_list) && is_array($li->group_list))
			{
				foreach($this->viewer_groups as $g)
				{
					if(isset($li->group_list[$g])) return true;
				}
			}
			return false;
		}

		function prepareInsert()
		{
			// 기존 글 수정·답글 경로 차단(비관리자는 새 글만)
			if((int)Context::get('document_srl') > 0 || (int)Context::get('parent_srl') > 0) return 'msg_not_permitted';
			// 사람에게 보이지 않는 칸에 값이 있으면 자동 입력으로 봄
			if(trim((string)Context::get('ssa_hp')) !== '') return 'msg_not_permitted';

			$name = $this->clean(Context::get('user_name'));
			$t1 = preg_replace('/\D/', '', (string)Context::get('tel'));
			$t2 = preg_replace('/\D/', '', (string)Context::get('tel2'));
			$t3 = preg_replace('/\D/', '', (string)Context::get('tel3'));
			$msg = $this->clean(Context::get('contents'), true);
			$digits = strlen($t1 . $t2 . $t3);
			if($name === '' || $this->len($name) > 20 || $digits < 9 || $digits > 12 || $msg === '' || $this->len($msg) > 2000)
			{
				return '이름, 연락처, 내용을 확인해 주세요.';
			}
			// 동의 칸: 기존 메인 폼(체크박스 값이 다를 수 있음)과 새 폼 모두 받도록 값이 있기만 하면 통과
			if(trim((string)Context::get('agree')) === '') return '개인정보수집에 동의해 주세요.';

			$wait = $this->rateLimit($name . '|' . $t1 . $t2 . $t3 . '|' . $msg);
			if($wait) return $wait;

			$e = 'htmlspecialchars';
			$content = '<br>이름 : ' . $e($name, ENT_QUOTES, 'UTF-8')
				. '<br>연락처 :' . $t1 . '-' . $t2 . '-' . $t3
				. '<br>진료내용 : ' . nl2br($e($msg, ENT_QUOTES, 'UTF-8'));

			$set = array(
				'password' => $this->randomHex(16),
				'is_secret' => 'Y',
				'status' => 'SECRET',
				'is_notice' => 'N',
				'nick_name' => $name,
				'user_name' => $name,
				'title' => $name . ' 님 상담',
				'content' => $content,
				'comment_status' => 'ALLOW',
				'notify_message' => 'N',
				'allow_trackback' => 'N',
			);
			foreach($set as $k => $v) Context::set($k, $v, true);
			// 요청으로 바꿀 수 없어야 하는 값은 비움
			foreach(array('document_srl', 'parent_srl', 'regdate', 'last_update', 'member_srl', 'user_id', 'email_address', 'homepage', 'tags', 'title_color', 'title_bold', 'category_srl', 'readed_count', 'voted_count', 'blamed_count', 'ipaddress', 'list_order', 'update_order', 'uploaded_count', 'use_html', 'extra_vars', 'ssa_hp') as $k)
			{
				Context::set($k, null, true);
			}
			return null;
		}

		/* 연속·중복 접수 제한. 통과하면 null */
		function rateLimit($key)
		{
			if(session_id() === '' && !headers_sent()) @session_start();
			$s = isset($_SESSION['ssa_counsel']) && is_array($_SESSION['ssa_counsel']) ? $_SESSION['ssa_counsel'] : array('last' => 0, 'hash' => array());
			$busy = '이미 접수되었습니다. 잠시 후에 다시 시도해 주세요. 급하시면 02-522-8975로 전화 주세요.';

			if($this->min_interval && $s['last'] && $this->now - $s['last'] < $this->min_interval) return $busy;
			$h = sha1('ssa|' . $key);
			foreach($s['hash'] as $k => $t) if($this->now - $t > $this->dup_window) unset($s['hash'][$k]);
			if(isset($s['hash'][$h])) return $busy;

			if($this->per_hour && !$this->ipAllowed()) return '접수가 많아 잠시 제한되었습니다. 02-522-8975로 전화 주시면 바로 안내드리겠습니다.';

			$s['last'] = $this->now;
			$s['hash'][$h] = $this->now;
			$_SESSION['ssa_counsel'] = $s;
			return null;
		}

		/* IP 시간당 건수: 날짜가 섞인 해시 파일에 접수 시각만 기록. 폴더를 못 쓰면 제한 없이 통과 */
		function ipAllowed()
		{
			$ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : '';
			if($ip === '') return true;
			if(!is_dir($this->rl_dir) && !@mkdir($this->rl_dir, 0707, true)) return true;
			if(!is_file($this->rl_dir . 'index.html')) @file_put_contents($this->rl_dir . 'index.html', '');
			$file = $this->rl_dir . sha1('ssa-rl|' . date('Ymd', $this->now) . '|' . $ip) . '.txt';
			$fp = @fopen($file, 'c+');
			if(!$fp) return true;
			@flock($fp, LOCK_EX);
			$list = array();
			foreach(explode("\n", (string)stream_get_contents($fp)) as $t)
			{
				$t = (int)$t;
				if($t && $this->now - $t < 3600) $list[] = $t;
			}
			$ok = count($list) < $this->per_hour;
			if($ok)
			{
				$list[] = $this->now;
				ftruncate($fp, 0);
				rewind($fp);
				fwrite($fp, implode("\n", $list));
			}
			@flock($fp, LOCK_UN);
			fclose($fp);
			if(mt_rand(1, 50) === 1) $this->cleanup();
			return $ok;
		}

		/* 이틀 지난 기록 파일 정리 */
		function cleanup()
		{
			$files = @glob($this->rl_dir . '*.txt');
			if(!$files) return;
			foreach($files as $f) if($this->now - @filemtime($f) > 172800) @unlink($f);
		}

		function clean($v, $multiline = false)
		{
			$v = strip_tags((string)$v);
			$v = str_replace(array("\r\n", "\r"), "\n", $v);
			if(!$multiline) $v = str_replace("\n", ' ', $v);
			$v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $v);
			return trim($v);
		}

		function len($v)
		{
			return function_exists('mb_strlen') ? mb_strlen($v, 'UTF-8') : strlen(utf8_decode($v));
		}

		function randomHex($bytes)
		{
			if(function_exists('random_bytes')) { try { return bin2hex(random_bytes($bytes)); } catch(Exception $e) { } }
			if(function_exists('openssl_random_pseudo_bytes'))
			{
				$strong = false;
				$b = openssl_random_pseudo_bytes($bytes, $strong);
				if($b !== false && $strong) return bin2hex($b);
			}
			$s = '';
			for($i = 0; $i < $bytes; $i++) $s .= sprintf('%02x', mt_rand(0, 255));
			return sha1($s . uniqid('', true) . microtime());
		}
	}
}

if($called_position == 'before_module_init')
{
	$ssaGuard = new SsaCounselGuard(isset($addon_info) ? $addon_info : null);
	$ssaError = $ssaGuard->check();
	if($ssaError !== null)
	{
		$this->error = $ssaError;
	}
	unset($ssaGuard, $ssaError);
}

/* End of file ssa_counsel_guard.addon.php */
