/* 순수안 V2 — 메인 「빠른상담신청」 접수 (운영 전용)
   리디자인 폼(이름·연락처·내용) 값을 기존 main_layout 빠른상담과 같은 항목으로 옮겨
   기존 함수 submit_request(→ procFilter, insert 필터)로 counsel 게시판에 비밀글 등록.
   접수 완료 알림·이동은 기존 completeDocumentInserted 가 처리 */
(function () {
  'use strict';
  function splitTel(v) {
    var d = String(v || '').replace(/\D/g, '');
    var m = d.match(/^(02)(\d{3,4})(\d{4})$/) || d.match(/^(0\d{2})(\d{3,4})(\d{4})$/);
    return m ? [m[1], m[2], m[3]] : [d, '', ''];
  }
  window.SSA_submitConsult = function (form, notice) {
    var f = document.getElementById('ssa-xe-consult');
    if (!f || typeof window.submit_request !== 'function' || typeof window.procFilter !== 'function' || typeof window.insert === 'undefined') {
      notice.textContent = '일시적으로 온라인 접수가 어렵습니다. 02-522-8975로 전화 주시면 바로 안내드리겠습니다.';
      return;
    }
    var t = splitTel(form.querySelector('[name=tel]').value);
    f.user_name.value = form.querySelector('[name=name]').value.trim();
    f.tel.value = t[0]; f.tel2.value = t[1]; f.tel3.value = t[2];
    f.contents.value = form.querySelector('[name=message]').value.trim();
    f.agree.checked = true;
    notice.textContent = '접수 중입니다…';
    window.submit_request(f);
  };
})();
