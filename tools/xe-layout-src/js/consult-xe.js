/* 순수안 V2 — 메인 「빠른상담신청」 접수 (운영 전용)
   리디자인 폼(이름·연락처·내용)을 XE 기본 JSON 요청(exec_json 과 같은 방식)으로 counsel 게시판에 등록.
   - 공통 비밀번호를 페이지에 두지 않음: 글마다 무작위 값을 만들어 보내고, 서버 애드온(ssa_counsel_guard)이
     다시 서버 무작위 값으로 바꿔 비밀글로 저장함. 상담 글 열람은 애드온이 관리자만 허용.
   - 보내는 동안 버튼 잠금(중복 접수 방지), 실패해도 입력값을 화면·콘솔·주소에 남기지 않음 */
(function () {
  'use strict';
  var busy = false;
  var PHONE = '02-522-8975';

  function splitTel(v) {
    var d = String(v || '').replace(/\D/g, '');
    var m = d.match(/^(02)(\d{3,4})(\d{4})$/) || d.match(/^(0\d{2})(\d{3,4})(\d{4})$/);
    return m ? [m[1], m[2], m[3]] : [d, '', ''];
  }
  function randomHex() {
    var c = window.crypto || window.msCrypto, a = [], i;
    if (c && c.getRandomValues) {
      var b = new Uint8Array(16); c.getRandomValues(b);
      for (i = 0; i < b.length; i++) a.push(('0' + b[i].toString(16)).slice(-2));
      return a.join('');
    }
    for (i = 0; i < 4; i++) a.push(Math.random().toString(36).slice(2, 10));
    return a.join('');
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;';
    });
  }
  /* 서버 메시지는 정해 둔 한국어 안내만 그대로 보여 주고, 나머지는 공통 안내로 바꿈 */
  function safeMessage(msg) {
    msg = String(msg || '');
    if (/^(이미 접수|접수가 많아|이름, 연락처|개인정보수집)/.test(msg)) return msg;
    return '접수하지 못했습니다. ' + PHONE + '로 전화 주시면 바로 안내드리겠습니다.';
  }

  window.SSA_submitConsult = function (form, notice) {
    if (busy) return;
    var $ = window.jQuery;
    var btn = form.querySelector('[type=submit]');
    if (!$ || !$.ajax || typeof window.request_uri === 'undefined') {
      notice.textContent = '일시적으로 온라인 접수가 어렵습니다. ' + PHONE + '로 전화 주시면 바로 안내드리겠습니다.';
      return;
    }
    function unlock() { busy = false; if (btn) btn.disabled = false; form.removeAttribute('aria-busy'); }
    try {
      var name = form.querySelector('[name=name]').value.trim();
      var t = splitTel(form.querySelector('[name=tel]').value);
      var msg = form.querySelector('[name=message]').value.trim();
      var hp = form.querySelector('[name=ssa_hp]');
      var data = {
        module: 'board', act: 'procBoardInsertDocument', mid: 'counsel',
        user_name: name, nick_name: name, tel: t[0], tel2: t[1], tel3: t[2], contents: msg, agree: 'Y',
        title: name + ' 님 상담', is_secret: 'Y', comment_status: 'ALLOW', password: randomHex(),
        content: '<br>이름 : ' + esc(name) + '<br>연락처 :' + t.join('-') + '<br>진료내용 : ' + esc(msg).replace(/\n/g, '<br>'),
        ssa_hp: hp ? hp.value : ''
      };
      if (typeof window.xeVid !== 'undefined' && window.xeVid) data.vid = window.xeVid;
      busy = true; if (btn) btn.disabled = true; form.setAttribute('aria-busy', 'true');
      notice.textContent = '접수 중입니다…';
      $.ajax({
        type: 'POST', url: window.request_uri, dataType: 'json', timeout: 20000,
        contentType: 'application/json', data: $.param(data)
      }).done(function (r) {
        if (r && String(r.error) === '0') {
          form.reset();
          notice.textContent = '상담 신청이 접수되었습니다. 확인 후 연락드리겠습니다. 감사합니다.';
          setTimeout(unlock, 30000);   // 같은 내용을 곧바로 다시 보내지 않도록 잠시 잠금
        } else {
          notice.textContent = safeMessage(r && r.message);
          unlock();
        }
      }).fail(function () {
        notice.textContent = '접수 중 연결이 끊겼습니다. 접수됐는지 확인이 필요하시면 ' + PHONE + '로 전화 주세요.';
        setTimeout(unlock, 5000);
      });
    } catch (e) {
      notice.textContent = '일시적으로 온라인 접수가 어렵습니다. ' + PHONE + '로 전화 주시면 바로 안내드리겠습니다.';
      unlock();
    }
  };
})();
