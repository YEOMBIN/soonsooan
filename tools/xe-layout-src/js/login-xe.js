/* 순수안 V2 — 로그인 화면 제목을 리디자인 시안처럼 바꿈 (XE 회원 스킨 파일은 수정하지 않음)
   「로그인」 → 영문 보조 문구 + 「순수안피부과 로그인」 */
(function () {
  'use strict';
  var h = document.querySelector('.xm .login-header h1');
  if (!h || h.querySelector('.login-brandname')) return;
  var eb = document.createElement('p'); eb.className = 'login-eyebrow'; eb.textContent = 'SOONSOOAN DERMATOLOGY';
  h.parentNode.insertBefore(eb, h);
  var ico = h.querySelector('i'); h.textContent = '';
  if (ico) { h.appendChild(ico); h.appendChild(document.createTextNode(' ')); }
  var b = document.createElement('span'); b.className = 'login-brandname'; b.textContent = '순수안피부과';
  h.appendChild(b); h.appendChild(document.createTextNode(' 로그인'));
})();
