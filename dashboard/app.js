// Ledger Radar dashboard: evidence-first cover, ranked board, per-protocol detail,
// method view. No network: every figure comes from window.RADAR (data.js), which the
// entry program fitted from the sealed snapshot at run time.
(function () {
  var R = window.RADAR, app = document.getElementById('app');
  var A = R.accounting, V = R.validation;
  var state = { q: '', cat: 'all', verdict: 'all', watch: false, sort: 'rank', dir: 1 };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(x) {
    if (Math.abs(x) >= 1e9) return '$' + (x / 1e9).toFixed(2) + 'B';
    if (Math.abs(x) >= 1e6) return '$' + (x / 1e6).toFixed(1) + 'M';
    if (Math.abs(x) >= 1e3) return '$' + (x / 1e3).toFixed(1) + 'k';
    return '$' + Math.round(x);
  }
  function pct(x) { return Math.round(x * 100) + '%'; }
  function header(active) {
    return '<div class="wrap"><header class="top"><h1>Ledger <span class="gold">Radar</span></h1>' +
      '<span class="sub">pre-token protocols ranked by fitted value &times; peer odds &middot; model ' +
      esc(R.version) + ' &middot; snapshot ' + esc(R.as_of) + '</span>' +
      '<nav class="tabs">' +
      ['board', 'method'].map(function (t) {
        return '<button data-tab="' + t + '"' + (t === active ? ' class="on"' : '') + '>' +
          (t === 'board' ? 'Board' : 'Method &amp; evidence') + '</button>';
      }).join('') + '</nav></header>';
  }
  function strip() {
    var cards = [
      ['Accounted', A.total, A.ranked + ' ranked + ' + A.launched_peers + ' launched + ' + A.set_aside + ' set aside'],
      ['Ranked pre-token', A.ranked, 'watchlist ' + A.watchlist_covered + '/' + A.watchlist_total + ' covered'],
      ['Value model', 'slope ' + R.curve.b.toFixed(2), 'Huber size curve, ' + R.curve.peers + ' mcap peers'],
      ['Value held-out', 'x' + V.value_oof_median_ratio.toFixed(2), 'OOF median pred/actual; WF x' + V.value_wf_median_ratio.toFixed(2)],
      ['Odds held-out', 'AUC ' + V.odds_oof_auc.toFixed(3), 'Brier ' + V.odds_oof_brier.toFixed(3) + ' OOF; WF AUC ' + V.odds_wf_auc.toFixed(3)],
      ['Rank ranges', R.bootstrap_refits + ' refits', 'bootstrap p10-p90 per row'],
    ];
    return '<section class="strip">' + cards.map(function (c) {
      return '<div class="card"><div class="k">' + c[0] + '</div><div class="v">' + c[1] +
        '</div><div class="d">' + c[2] + '</div></div>';
    }).join('') + '</section>' +
      '<div class="integrity"><b>Integrity:</b> ' + A.total + ' protocols = ' + A.ranked + ' ranked + ' +
      A.launched_peers + ' launched peers + ' + A.set_aside + ' set aside (' +
      Object.keys(A.set_aside_reasons).map(function (k) { return k + ' ' + A.set_aside_reasons[k]; }).join(', ') +
      '). Every term below passed two held-out tests or was dropped; see Method.</div>';
  }
  function filtered() {
    var rows = R.rows.filter(function (r) {
      if (state.cat !== 'all' && (r.category || 'Uncategorized') !== state.cat) return false;
      if (state.verdict !== 'all' && r.farm.verdict !== state.verdict) return false;
      if (state.watch && !r.watchlist) return false;
      if (state.q && (r.name + ' ' + r.slug).toLowerCase().indexOf(state.q) < 0) return false;
      return true;
    });
    var key = { rank: 'rank', ev: 'implied_value_usd', value: 'value_if_launched_usd',
      odds: 'peer_odds', tvl: 'tvl_usd', net: null }[state.sort];
    rows.sort(function (x, y) {
      var xv = key ? x[key] : x.farm.net_per_hour, yv = key ? y[key] : y.farm.net_per_hour;
      return (xv - yv) * state.dir;
    });
    return rows;
  }
  function boardView() {
    var cats = {};
    R.rows.forEach(function (r) { cats[r.category || 'Uncategorized'] = 1; });
    var rows = filtered();
    var th = function (label, sort, left) {
      return '<th class="' + (left ? 'l' : '') + '" data-sort="' + sort + '">' + label +
        (state.sort === sort ? (state.dir > 0 ? ' &uarr;' : ' &darr;') : '') + '</th>';
    };
    var html = header('board') + strip() +
      '<div class="controls"><input id="q" type="search" placeholder="Search protocol" value="' + esc(state.q) + '">' +
      '<select id="cat"><option value="all">All categories</option>' +
      Object.keys(cats).sort().map(function (c) {
        return '<option' + (state.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>';
      }).join('') + '</select>' +
      '<select id="verdict">' + ['all', 'farm', 'watch', 'skip'].map(function (v) {
        return '<option value="' + v + '"' + (state.verdict === v ? ' selected' : '') + '>' +
          (v === 'all' ? 'All verdicts' : v) + '</option>';
      }).join('') + '</select>' +
      '<label><input type="checkbox" id="watch"' + (state.watch ? ' checked' : '') + '> watchlist only</label>' +
      '<span class="small">' + rows.length + ' of ' + R.rows.length + ' rows</span></div>' +
      '<table><thead><tr>' + th('#', 'rank') + th('Protocol', 'rank', true) + th('TVL', 'tvl') +
      th('Value if launched', 'value') + th('Peer odds', 'odds') + th('Expected value', 'ev') +
      '<th>Rank range p10-p90</th>' + th('Net $/h', 'net') + '<th>Verdict</th></tr></thead><tbody>';
    html += rows.map(function (r) {
      var lo = (r.rank_p10 / R.rows.length) * 100, hi = (r.rank_p90 / R.rows.length) * 100,
        mid = (r.rank / R.rows.length) * 100;
      return '<tr class="row" data-slug="' + esc(r.slug) + '"><td>' + r.rank + '</td>' +
        '<td class="l"><span class="name">' + esc(r.name) + '</span>' +
        (r.watchlist ? '<span class="wl">watchlist</span>' : '') +
        '<div class="cat">' + esc(r.category || 'Uncategorized') + ' &middot; ' + esc(r.chains.slice(0, 3).join(', ')) +
        (r.age_days != null ? ' &middot; ' + Math.round(r.age_days / 30) + ' mo no token' : '') + '</div></td>' +
        '<td>' + money(r.tvl_usd) + '</td><td>' + money(r.value_if_launched_usd) + '</td>' +
        '<td>' + pct(r.peer_odds) + '</td><td><b>' + money(r.implied_value_usd) + '</b></td>' +
        '<td><div class="whisker"><i style="left:' + lo + '%;width:' + Math.max(hi - lo, 1) + '%"></i>' +
        '<b style="left:' + mid + '%"></b></div><span class="cat">' + r.rank_p10 + '-' + r.rank_p90 + '</span></td>' +
        '<td class="' + (r.farm.net_per_hour >= 0 ? 'pos' : 'neg') + '">$' + r.farm.net_per_hour.toFixed(0) + '</td>' +
        '<td><span class="badge b-' + r.farm.verdict + '">' + r.farm.verdict + '</span></td></tr>';
    }).join('');
    html += '</tbody></table><p class="foot">Expected value = value if launched (Huber size curve on ' +
      R.curve.peers + ' launched mcap peers) &times; peer odds (logistic fit on ' + A.product_universe +
      ' product peers). Click a row for its costed farm plan. Source: ' + esc(R.source) + '.</p></div>';
    app.innerHTML = html;
    bindBoard();
  }
  function bindBoard() {
    app.querySelectorAll('nav.tabs button').forEach(function (b) {
      b.onclick = function () { location.hash = b.dataset.tab === 'method' ? '#method' : '#board'; };
    });
    var q = document.getElementById('q');
    if (q) q.oninput = function () { state.q = q.value.toLowerCase(); boardView();
      var nq = document.getElementById('q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); };
    var cat = document.getElementById('cat');
    if (cat) cat.onchange = function () { state.cat = cat.value; boardView(); };
    var vd = document.getElementById('verdict');
    if (vd) vd.onchange = function () { state.verdict = vd.value; boardView(); };
    var w = document.getElementById('watch');
    if (w) w.onchange = function () { state.watch = w.checked; boardView(); };
    app.querySelectorAll('th[data-sort]').forEach(function (t) {
      t.onclick = function () {
        if (state.sort === t.dataset.sort) state.dir *= -1;
        else { state.sort = t.dataset.sort; state.dir = t.dataset.sort === 'rank' ? 1 : -1; }
        boardView();
      };
    });
    app.querySelectorAll('tr.row').forEach(function (tr) {
      tr.onclick = function () { location.hash = '#detail/' + tr.dataset.slug; };
    });
  }
  function detailView(slug) {
    var r = R.rows.filter(function (x) { return x.slug === slug; })[0] || R.rows[0];
    var f = r.farm;
    var kv = [['Rank', '#' + r.rank + ' of ' + R.rows.length + ' (p10-p90 ' + r.rank_p10 + '-' + r.rank_p90 + ')'],
      ['TVL', money(r.tvl_usd) + (r.change_7d != null ? ' (' + (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '% 7d)' : '')],
      ['Value if launched', money(r.value_if_launched_usd)],
      ['Peer odds', pct(r.peer_odds)],
      ['Expected value', money(r.implied_value_usd)],
      ['Capital / gas', money(f.capital_usd) + ' / ' + money(f.gas_usd)],
      ['Expected reward', money(f.expected_reward_usd)],
      ['Net per hour', '$' + f.net_per_hour.toFixed(2) + ' (' + f.verdict + ')']];
    app.innerHTML = header('board') +
      '<p><a href="#board">&larr; back to board</a></p><h2>' + esc(r.name) +
      (r.watchlist ? '<span class="wl">watchlist</span>' : '') + '</h2>' +
      '<p class="sub">' + esc(r.category || 'Uncategorized') + ' &middot; ' + esc(r.chains.join(', ')) +
      (r.listed_at ? ' &middot; tracked since ' + esc(r.listed_at) + ', no token yet' : '') + '</p>' +
      '<div class="kv">' + kv.map(function (p) {
        return '<div class="card"><div class="k">' + p[0] + '</div><div class="v" style="font-size:17px">' + p[1] + '</div></div>';
      }).join('') + '</div>' +
      '<div class="grid2"><div class="card"><h3>Costed farm plan</h3><ol class="steps">' +
      f.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="card"><h3>Why this rank</h3><p>Size curve: log value = ' + R.curve.a.toFixed(2) + ' + ' +
      R.curve.b.toFixed(3) + ' &times; log TVL, fitted by Huber regression on ' + R.curve.peers +
      ' launched peers with a market cap. Extra terms (category offset, growth, age, chains) were tested ' +
      'held-out twice and dropped where they failed; see Method. Peer odds ' + pct(r.peer_odds) + ' from the logistic fit on ' + A.product_universe +
      ' product peers (OOF AUC ' + V.odds_oof_auc.toFixed(3) + '). EV = ' + money(r.value_if_launched_usd) +
      ' &times; ' + pct(r.peer_odds) + ' = ' + money(r.implied_value_usd) + '. Bootstrap rank range p10-p90: ' +
      r.rank_p10 + '-' + r.rank_p90 + ' over ' + R.bootstrap_refits + ' refits.</p>' +
      '<p class="small">Farm math assumes ' + pct(R.farm_assumptions.airdrop_share_of_ev) +
      ' of EV reaches farmers, competing farm capital is ' + pct(R.farm_assumptions.farm_pool_share_of_tvl) +
      ' of TVL, carry at the ' + (R.farm_assumptions.tbill_rate * 100).toFixed(1) + '% T-bill hurdle over ' +
      R.farm_assumptions.horizon_months + ' months. Assumptions, stated so they can be argued with.</p></div></div></div>';
    bindBoard();
  }
  function methodView() {
    var terms = V.terms.map(function (t) {
      return '<tr><td class="l">' + esc(t.name) + '</td><td>' + (t.kept ? '<span class="pos">kept</span>' : '<span class="neg">dropped</span>') +
        '</td><td>' + t.oof_delta.toFixed(3) + '</td><td>' + t.wf_delta.toFixed(3) + '</td><td>' +
        (t.kept && t.coef ? t.coef.toFixed(3) : '-') + '</td></tr>';
    }).join('');
    app.innerHTML = header('method') + strip() +
      '<h2>Method &amp; evidence</h2><div class="grid2"><div class="card"><h3>Value model</h3>' +
      '<p>Huber regression of log market cap on log TVL over ' + R.curve.peers + ' launched product peers: ' +
      'log value = ' + R.curve.a.toFixed(3) + ' + ' + R.curve.b.toFixed(3) + ' &times; log TVL. Slope below 1 means ' +
      'implied multiple falls with size; a constant multiple would overprice giants.</p>' +
      '<p>Held-out: 5-fold OOF median pred/actual x' + V.value_oof_median_ratio.toFixed(2) +
      ' (median |log err| ' + V.value_oof_median_log_err.toFixed(2) + '); walk-forward by listing date ' +
      '(train oldest 60%, test ' + V.value_wf_test_n + ') median x' + V.value_wf_median_ratio.toFixed(2) +
      ' (median |log err| ' + V.value_wf_median_log_err.toFixed(2) + ').</p>' +
      '<table><thead><tr><th class="l">Extra term</th><th>Verdict</th><th>OOF delta</th><th>WF delta</th><th>Coef</th></tr></thead>' +
      '<tbody>' + terms + '</tbody></table>' +
      '<p class="small">Delta = change in median |log error| when the term is added. Kept only if both tests improve.</p></div>' +
      '<div class="card"><h3>Peer odds</h3><p>Logistic regression of "already carries a token" on ' +
      A.product_universe + ' product peers (' + A.launched_peers + ' launched, ' + A.ranked +
      ' not yet): log TVL, log age, chains, 7d growth, category launch rate and interactions, L2-shrunk.</p>' +
      '<p>Held-out: 5-fold OOF AUC ' + V.odds_oof_auc.toFixed(3) + ', Brier ' + V.odds_oof_brier.toFixed(3) +
      '; walk-forward (test ' + V.odds_wf_test_n + ') AUC ' + V.odds_wf_auc.toFixed(3) + ', Brier ' +
      V.odds_wf_brier.toFixed(3) + '. Read odds as: share of lookalike peers that already carry a token, ' +
      'fitted, not a promise.</p>' +
      '<h3>Accounting</h3><p>' + A.total + ' = ' + A.ranked + ' ranked + ' + A.launched_peers +
      ' launched peers + ' + A.set_aside + ' set aside (' +
      Object.keys(A.set_aside_reasons).map(function (k) { return k + ' ' + A.set_aside_reasons[k]; }).join(', ') +
      '). Watchlist covered ' + A.watchlist_covered + '/' + A.watchlist_total + '.</p>' +
      '<h3>Farm economics</h3><p>Pro-rata: expected reward = EV &times; ' + pct(R.farm_assumptions.airdrop_share_of_ev) +
      ' farmer share &times; your capital / (' + pct(R.farm_assumptions.farm_pool_share_of_tvl) +
      ' of TVL pool), minus gas and carry at ' + (R.farm_assumptions.tbill_rate * 100).toFixed(1) +
      '% T-bill over ' + R.farm_assumptions.horizon_months + ' months, divided by hours. Verdict farm needs ' +
      'net &ge; $25/h and odds &ge; 25%.</p></div></div>' +
      '<p class="foot">All figures fitted at run time from the sealed snapshot (' + esc(R.source) +
      '); no hardcoded names, no network. Rank ranges: ' + R.bootstrap_refits + ' bootstrap refits of both models.</p></div>';
    bindBoard();
  }
  function route() {
    var h = location.hash || '#board';
    if (h.indexOf('#detail/') === 0) detailView(h.slice(8));
    else if (h === '#method') methodView();
    else if (h === '#filtered') { state.verdict = 'farm'; boardView(); }
    else boardView();
    app.removeAttribute('aria-busy');
  }
  window.addEventListener('hashchange', route);
  route();
})();
