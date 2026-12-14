/* 순수안 소식 목록 (2026-12-14)
   - 페이지 번호: 12개씩, 주소 ?page=N 유지(새로고침·뒤로가기 대응). 갤러리·목록 두 보기가 같은 페이지를 공유
   - 보기 방식: 갤러리(카드) / 목록(번호·제목·글쓴이·날짜·조회 수). 선택은 ?view=list 와 브라우저에 기억 */
(function () {
  var lists = [].slice.call(document.querySelectorAll('[data-pager]')), nav = document.querySelector('.snews__pager[data-per]');
  if (!lists.length || !nav) return;
  var root = document.querySelector('.snews') || document.body;
  var per = +nav.getAttribute('data-per') || 12;
  var count = lists[0].children.length, total = Math.max(1, Math.ceil(count / per));
  var KEY = 'ss-news-view';

  function q(name) { var m = location.search.match(new RegExp('[?&]' + name + '=([^&]+)')); return m ? decodeURIComponent(m[1]) : ''; }
  function cur() { return Math.min(total, Math.max(1, +q('page') || 1)); }
  function view() { var v = q('view'); if (!v) { try { v = localStorage.getItem(KEY) || ''; } catch (e) {} } return v === 'list' ? 'list' : 'gallery'; }
  function url(n, v) { var p = []; if (n > 1) p.push('page=' + n); if (v === 'list') p.push('view=list'); return location.pathname + (p.length ? '?' + p.join('&') : ''); }

  function setView(v) {
    root.classList.toggle('is-view-list', v === 'list');
    [].forEach.call(document.querySelectorAll('.snews__view [data-view]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
  }
  function render(n, scroll) {
    var v = view();
    lists.forEach(function (list) { [].forEach.call(list.children, function (el, i) { el.hidden = i < (n - 1) * per || i >= n * per; }); });
    var h = n > 1 ? '<a class="snews__dir" href="' + url(n - 1, v) + '" data-p="' + (n - 1) + '" aria-label="이전 페이지">‹</a>' : '<span class="snews__dir is-disabled" aria-hidden="true">‹</span>';
    for (var i = 1; i <= total; i++) h += i === n ? '<span class="is-current" aria-current="page">' + i + '</span>' : '<a href="' + url(i, v) + '" data-p="' + i + '">' + i + '</a>';
    h += n < total ? '<a class="snews__dir" href="' + url(n + 1, v) + '" data-p="' + (n + 1) + '" aria-label="다음 페이지">›</a>' : '<span class="snews__dir is-disabled" aria-hidden="true">›</span>';
    nav.innerHTML = h;
    setView(v);
    if (scroll) {
      var t = document.querySelector('.snews__toolbar') || lists[0];
      window.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + window.pageYOffset - 140), behavior: 'smooth' });
    }
  }
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-p]'); if (!a) return;
    e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); render(+a.getAttribute('data-p'), true);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.snews__view [data-view]'); if (!b) return;
    var v = b.getAttribute('data-view');
    try { localStorage.setItem(KEY, v); } catch (err) {}
    history.replaceState(null, '', url(cur(), v)); render(cur(), false);
  });
  window.addEventListener('popstate', function () { render(cur(), false); });
  render(cur(), false);
})();
