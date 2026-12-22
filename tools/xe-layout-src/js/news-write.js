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

/* 2026-12-22 제목 색 팔레트 — XE 기본 jPicker(큰 색상판) 대신 브랜드 색 위주 견본 + 직접 선택.
   값은 같은 입력칸(#title_color)에 6자리 16진수(# 없이)로 넣음: XE 는 출력 때 "color:#"+값 을 붙이므로
   jPicker 가 넣던 "#2e8fd6" 은 "color:##2e8fd6" 이 되어 색이 안 나오던 문제도 함께 해결. 서버 저장 방식은 그대로 */
(function () {
  var input = document.getElementById('title_color');
  if (!input || !document.querySelector('.snews--write')) return;
  var wrap = input.closest('.color_wrp') || input.parentNode;
  var title = document.getElementById('postTitle');
  var bold = document.getElementById('title_bold');
  var COLORS = [
    ['', '기본'], ['0b2547', '네이비'], ['144895', '블루'], ['2e8fd6', '스카이'],
    ['d64545', '레드'], ['e0782f', '오렌지'], ['2f8f6a', '그린'], ['6b7785', '그레이']
  ];
  function norm(v) { v = String(v || '').trim().replace(/^#+/, '').toLowerCase(); return /^[0-9a-f]{6}$/.test(v) ? v : ''; }
  function nameOf(v) { for (var i = 0; i < COLORS.length; i++) if (COLORS[i][0] === v) return COLORS[i][1]; return v ? '#' + v.toUpperCase() : '기본'; }

  var box = document.createElement('div'); box.className = 'ssa-tc';
  box.innerHTML = '<button type="button" class="ssa-tc__trigger" aria-haspopup="true" aria-expanded="false"><span class="ssa-tc__dot" aria-hidden="true"></span><span class="ssa-tc__label">제목 색</span><span class="ssa-tc__name"></span></button>'
    + '<div class="ssa-tc__panel" role="dialog" aria-label="제목 색 선택" hidden><p class="ssa-tc__head">제목 색</p><div class="ssa-tc__grid"></div>'
    + '<label class="ssa-tc__custom"><span>직접 선택</span><input type="color" class="ssa-tc__picker" value="#144895"></label>'
    + '<p class="ssa-tc__note">목록·글 상세의 제목 글자색으로 쓰입니다. 강조가 필요한 공지에만 쓰는 것을 권장해요.</p></div>';
  wrap.appendChild(box);
  wrap.classList.add('has-ssa-tc');
  var trig = box.querySelector('.ssa-tc__trigger'), panel = box.querySelector('.ssa-tc__panel'), grid = box.querySelector('.ssa-tc__grid'), pick = box.querySelector('.ssa-tc__picker');
  COLORS.forEach(function (c) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ssa-tc__sw' + (c[0] ? '' : ' is-none'); b.setAttribute('data-v', c[0]);
    b.innerHTML = '<span class="ssa-tc__chip" aria-hidden="true"' + (c[0] ? ' style="background:#' + c[0] + '"' : '') + '></span><span class="ssa-tc__nm">' + c[1] + '</span>';
    b.setAttribute('aria-label', c[1] + (c[0] ? ' #' + c[0].toUpperCase() : ' (색 없음)'));
    grid.appendChild(b);
  });
  function set(v) {
    v = norm(v);
    input.value = v;                                   // 저장되는 값(# 없이)
    box.style.setProperty('--tc', v ? '#' + v : 'transparent');
    box.classList.toggle('is-empty', !v);
    box.querySelector('.ssa-tc__name').textContent = nameOf(v);
    [].forEach.call(grid.children, function (b) { var on = b.getAttribute('data-v') === v; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (v) pick.value = '#' + v;
    if (title) title.style.color = v ? '#' + v : '';   // 제목 칸에서 바로 미리보기
  }
  function open(o) { panel.hidden = !o; trig.setAttribute('aria-expanded', o ? 'true' : 'false'); box.classList.toggle('is-open', o); if (o) { var on = grid.querySelector('.is-on') || grid.firstChild; on && on.focus(); } }
  trig.addEventListener('click', function () { open(panel.hidden); });
  grid.addEventListener('click', function (e) { var b = e.target.closest('.ssa-tc__sw'); if (!b) return; set(b.getAttribute('data-v')); open(false); trig.focus(); });
  pick.addEventListener('input', function () { set(pick.value); });
  pick.addEventListener('change', function () { set(pick.value); });
  document.addEventListener('click', function (e) { if (!panel.hidden && !box.contains(e.target)) open(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); trig.focus(); } });
  if (bold && title) { var fb = function () { title.style.fontWeight = bold.checked ? '800' : ''; }; bold.addEventListener('change', fb); fb(); }
  set(input.value);                                    // 수정 화면: 기존 값(# 포함 값도) 정리해서 표시
  // jPicker 가 페이지 준비 뒤 값을 다시 쓰는 경우 대비: 준비 직후 한 번 더, 그리고 등록·임시 저장 직전에 항상 # 없는 6자리로 정리
  var keep = input.value;
  window.addEventListener('load', function () { set(keep || input.value); });
  function fix() { input.value = norm(input.value); }
  document.addEventListener('submit', fix, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.regist')) fix(); }, true);
})();
