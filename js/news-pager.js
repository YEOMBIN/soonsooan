/* 순수안 소식 목록 페이지 번호 (2026-12-14) — 카드 12개씩, 주소 ?page=N 유지(새로고침·뒤로가기 대응) */
(function () {
  var list = document.querySelector('[data-pager]'), nav = document.querySelector('.snews__pager[data-per]');
  if (!list || !nav) return;
  var items = [].slice.call(list.children), per = +nav.getAttribute('data-per') || 12;
  var total = Math.max(1, Math.ceil(items.length / per));
  function cur() { var m = location.search.match(/[?&]page=(\d+)/); return Math.min(total, Math.max(1, m ? +m[1] : 1)); }
  function url(n) { return location.pathname + (n > 1 ? '?page=' + n : ''); }
  function render(n, scroll) {
    items.forEach(function (li, i) { li.hidden = i < (n - 1) * per || i >= n * per; });
    var h = n > 1 ? '<a class="snews__dir" href="' + url(n - 1) + '" data-p="' + (n - 1) + '" aria-label="이전 페이지">‹</a>' : '<span class="snews__dir is-disabled" aria-hidden="true">‹</span>';
    for (var i = 1; i <= total; i++) h += i === n ? '<span class="is-current" aria-current="page">' + i + '</span>' : '<a href="' + url(i) + '" data-p="' + i + '">' + i + '</a>';
    h += n < total ? '<a class="snews__dir" href="' + url(n + 1) + '" data-p="' + (n + 1) + '" aria-label="다음 페이지">›</a>' : '<span class="snews__dir is-disabled" aria-hidden="true">›</span>';
    nav.innerHTML = h;
    if (scroll) { var top = list.getBoundingClientRect().top + window.pageYOffset - 160; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
  }
  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-p]'); if (!a) return;
    e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); render(+a.getAttribute('data-p'), true);
  });
  window.addEventListener('popstate', function () { render(cur(), false); });
  render(cur(), false);
})();
