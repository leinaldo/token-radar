/* Token Radar dashboard: renders window.RADAR, no network, no framework.
   Views are addressable for screenshots: ?view=board|live|how, ?detail=<slug>,
   ?cat=<category>, ?q=<text>, ?watch=1. */
(function () {
  var D = window.RADAR;
  if (!D) { document.body.textContent = 'No data.'; return; }
  var $ = function (id) { return document.getElementById(id); };
  var PAGE = 50;

  function money(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n) {
    if (n === null || n === undefined) return '—';
    var s = (n > 0 ? '+' : '') + n.toFixed(1) + '%';
    return '<span class="' + (n > 0 ? 'up' : n < 0 ? 'down' : '') + '">' + s + '</span>';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function age(n) { return n === null || n === undefined ? '—' : n + 'd'; }

  $('asof').textContent = 'Snapshot ' + D.as_of + ' · ' + D.board_size + ' protocols ranked · model ' + D.model_version;
  var top = D.rows[0];
  $('stats').innerHTML =
    '<div class="stat"><b>' + D.watchlist_size + '</b><span>on the watchlist</span></div>' +
    '<div class="stat"><b>' + D.board_size + '</b><span>protocols ranked</span></div>' +
    '<div class="stat"><b>' + D.early_size + '</b><span>early finds, off the watchlist</span></div>' +
    '<div class="stat"><b>' + money(top ? top.implied_value_usd : 0) + '</b><span>top implied value — ' + esc(top ? top.name : '') + '</span></div>';

  /* ---- tabs ---- */
  var tabs = document.querySelectorAll('#tabs button');
  function showTab(name) {
    tabs.forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); });
    ['board', 'live', 'how'].forEach(function (n) { $('view-' + n).hidden = n !== name; });
  }
  tabs.forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });

  /* ---- filter controls ---- */
  var cats = {}, chains = {};
  D.rows.forEach(function (r) {
    if (r.category) cats[r.category] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  Object.keys(cats).sort().forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c; $('cat').appendChild(o);
  });
  Object.keys(chains).sort().forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c; $('chain').appendChild(o);
  });

  var watchlist = new Set();
  /* The board ships only ranked rows; watchlist membership is recoverable from
     rank order only for the floor rows, so the server marks it in data.js. */
  var shown = 0;
  var maxImplied = top ? top.implied_value_usd : 1;

  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value, chain = $('chain').value, watch = $('watch').checked;
    var rows = D.rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      if (cat && r.category !== cat) return false;
      if (chain && r.chains.indexOf(chain) < 0) return false;
      if (watch && !r.on_watchlist) return false;
      return true;
    });
    var sort = $('sort').value;
    var key = sort === 'tvl' ? 'tvl_usd' : sort === 'growth' ? 'change_7d' : sort === 'age' ? 'age_days' : 'implied_value_usd';
    rows.sort(function (a, b) {
      var av = a[key], bv = b[key];
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      return bv - av;
    });
    return rows;
  }

  function renderBoard() {
    var rows = filtered();
    var list = rows.slice(0, shown);
    $('rows').innerHTML = list.map(function (r) {
      var w = Math.max(2, Math.round(r.implied_value_usd / maxImplied * 100));
      return '<tr data-slug="' + esc(r.slug) + '"><td class="num">' + r.rank + '</td>' +
        '<td><b>' + esc(r.name) + '</b> <span class="slug">' + esc(r.slug) + '</span>' +
        (r.on_watchlist ? ' <span class="pill">watchlist</span>' : '') + '</td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + r.chains.slice(0, 2).map(function (c) { return '<span class="pill">' + esc(c) + '</span>'; }).join('') +
        (r.chains.length > 2 ? '<span class="pill">+' + (r.chains.length - 2) + '</span>' : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + age(r.age_days) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td>' +
        '<td class="barcol"><div class="vbar"><i style="width:' + w + '%"></i></div></td></tr>';
    }).join('');
    $('count').textContent = list.length + ' of ' + rows.length + ' shown';
    $('more').style.display = rows.length > shown ? '' : 'none';
    document.querySelectorAll('#rows tr').forEach(function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.dataset.slug); });
    });
  }

  /* ---- detail ---- */
  function openDetail(slug) {
    var r = D.rows.find(function (x) { return x.slug === slug; });
    if (!r) return;
    var peerNote = r.peer_fallback
      ? 'overall median'
      : 'median of the live ' + esc(r.category || '') + ' tokens';
    var math = money(r.tvl_usd) + ' TVL × ' + r.peer_multiple.toFixed(3) + ' peer (' + peerNote + ')' +
      ' × ' + r.growth_multiplier.toFixed(2) + ' growth × ' + r.maturity_multiplier.toFixed(2) +
      ' maturity × ' + r.breadth_multiplier.toFixed(2) + ' breadth = <b>' + money(r.implied_value_usd) + '</b>';
    var steps = (r.farm_steps || []).map(function (s) {
      var m = s.match(/^(.*?) Cost: (.*?)\. Time: (.*?)\.?$/);
      if (!m) return '<li>' + esc(s) + '</li>';
      return '<li><b>Step.</b> ' + esc(m[1]) + ' <span class="ct">Cost: ' + esc(m[2]) + '. Time: ' + esc(m[3]) + '.</span></li>';
    }).join('');
    $('detail').innerHTML = '<div class="card"><button class="close" id="close-detail">Close</button>' +
      '<h2>#' + r.rank + ' · ' + esc(r.name) + '</h2>' +
      '<div class="meta">' + esc(r.slug) + ' · ' + esc(r.category || 'Uncategorized') + ' · ' + r.chains.map(esc).join(', ') +
      (r.on_watchlist ? ' · <span class="pill">on the watchlist</span>' : ' · early find') + '</div>' +
      '<div class="kv"><div><b>' + money(r.implied_value_usd) + '</b><span>implied value</span></div>' +
      '<div><b>' + money(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div><b>' + pct(r.change_7d) + '</b><span>7-day TVL change</span></div>' +
      '<div><b>' + age(r.age_days) + '</b><span>tracked since ' + esc(r.listed_at || 'unknown') + '</span></div></div>' +
      '<div class="math">' + math + '</div>' +
      '<h3>How to farm it</h3><ol class="steps">' + steps + '</ol></div>';
    $('close-detail').addEventListener('click', function () { $('detail').innerHTML = ''; });
    $('detail').scrollIntoView({ block: 'start' });
  }

  /* ---- live tab ---- */
  $('live-rows').innerHTML = D.live.map(function (p) {
    var ratio = p.mcap_usd && p.tvl_usd ? (p.mcap_usd / p.tvl_usd).toFixed(3) : '—';
    return '<tr><td><b>' + esc(p.name) + '</b> <span class="slug">' + esc(p.slug) + '</span></td>' +
      '<td>' + esc(p.category || '—') + '</td><td>' +
      p.chains.slice(0, 2).map(function (c) { return '<span class="pill">' + esc(c) + '</span>'; }).join('') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td><td class="num">' + money(p.mcap_usd) + '</td>' +
      '<td class="num">' + ratio + '</td></tr>';
  }).join('');

  /* ---- peer table ---- */
  $('peer-rows').innerHTML = D.peers.map(function (p) {
    return '<tr><td>' + esc(p.category) + '</td><td class="num">' + p.peers + '</td>' +
      '<td class="num">' + p.multiple.toFixed(3) + '</td><td>' + (p.fallback ? 'Overall median — too few live peers' : 'Category median') + '</td></tr>';
  }).join('') + '<tr><td><b>All live-token protocols</b></td><td class="num">—</td><td class="num">' +
    D.overall_multiple.toFixed(3) + '</td><td>Fallback multiple</td></tr>';

  /* ---- wiring ---- */
  ['q', 'cat', 'chain', 'sort', 'watch'].forEach(function (id) {
    $(id).addEventListener('input', function () { shown = PAGE; renderBoard(); });
  });
  $('more').addEventListener('click', function () { shown += PAGE; renderBoard(); });

  /* ---- deep links: ?view= & ?detail= & ?cat= & ?q= & ?watch= ---- */
  var params = new URLSearchParams(location.search);
  if (params.get('view')) showTab(params.get('view'));
  if (params.get('cat')) $('cat').value = params.get('cat');
  if (params.get('q')) $('q').value = params.get('q');
  if (params.get('watch')) $('watch').checked = true;
  shown = PAGE;
  renderBoard();
  if (params.get('detail')) openDetail(params.get('detail'));
})();
