/* 2026-12-22 순수안 소식 글쓰기 — CKEditor 글쓰기 칸 안쪽(iframe)의 글꼴·줄 간격을 실제 글 상세 화면(17px · 1.85 · 본문 폭 960px)과 맞춤.
   보기용 스타일만 넣고 저장되는 HTML·에디터 설정·서버 검증은 그대로 */
(function () {
  var CSS = 'html{background:#fff}body{max-width:960px;margin:0 auto!important;padding:28px 32px 48px!important;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif!important;font-size:17px!important;line-height:1.85!important;color:#3c4855!important;word-break:keep-all;overflow-wrap:anywhere}img{max-width:100%;height:auto}@media(max-width:600px){body{padding:18px 16px 32px!important;font-size:16px!important;line-height:1.8!important}}';
  function apply(ed) {
    try {
      var doc = ed.document && ed.document.$;
      if (!doc || doc.getElementById('ssa-write-style')) return;
      var st = doc.createElement('style'); st.id = 'ssa-write-style'; st.appendChild(doc.createTextNode(CSS));
      (doc.head || doc.getElementsByTagName('head')[0]).appendChild(st);
    } catch (e) {}
  }
  function hook(ed) { ed.on('contentDom', function () { apply(ed); }); if (ed.status === 'ready') apply(ed); }
  function init() {
    if (!window.CKEDITOR) return false;
    for (var k in CKEDITOR.instances) if (CKEDITOR.instances.hasOwnProperty(k)) hook(CKEDITOR.instances[k]);
    CKEDITOR.on('instanceCreated', function (e) { hook(e.editor); });
    return true;
  }
  if (!init()) { var n = 0, t = setInterval(function () { if (init() || ++n > 40) clearInterval(t); }, 250); }
})();
