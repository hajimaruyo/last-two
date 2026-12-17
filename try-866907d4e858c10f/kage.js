/* かげあて：問題を つくる（2026-12-17〜）
 * Kage.make(seed, {adult:bool, n:5}) → {qs:[{ans:絵, opts:[4つの絵], lv:0|1|2}]}
 * 同じ seed なら いつも 同じ問題（毎日の問題は 日付から seed を作るので、だれが解いても 同じ）。
 * むずかしさ（lv）は「ほかの 3まいの かげが、答えの かげに どれだけ 似ているか」で 決める（kage-bank.js の KAGE_SIM）。
 *   lv0 やさしい：どれも 似ていない（重なり 0.45 まで）
 *   lv1 ふつう　：1まいは すこし 似ている（いちばん 似ているのが 0.5〜0.6）
 *   lv2 むずかしめ：1まいは かなり 似ている（0.65〜0.75）
 *   どの 2まいも 0.8 以上 似ていたら 同じ問題に ならべない（見分けられないため）。
 * SAME：かげは ちがっても 同じ物（うさぎの顔と うさぎ など）は いっしょに 出さない（どちらも「うさぎ」で 迷うため）。
 */
(function (root) {
  var SAME = [['🐰','🐇'],['🐱','🐈'],['🐴','🐎'],['🌲','🎄'],['🍎','🍏'],['🦊','🐺'],['🐥','🐓'],['🐦','🕊️'],['🌹','💐'],['🌷','💐'],['🍡','🍢'],['🖊️','🖍️'],['🌳','🌲'],['🍁','🍂']];
  var BANDS = [[0, 9], [10, 12], [13, 15]]; // lv ごとの「いちばん 似ている 1まい」の はば（20段）
  var MAXSIM = 15;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var N = KAGE_ITEMS.length, IDX = {}, SAMEK = {};
  KAGE_ITEMS.forEach(function (e, i) { IDX[e] = i; });
  SAME.forEach(function (p) { if (p[0] in IDX && p[1] in IDX) { SAMEK[IDX[p[0]] + ' ' + IDX[p[1]]] = 1; SAMEK[IDX[p[1]] + ' ' + IDX[p[0]]] = 1; } });
  function sim(i, j) { // 0〜20
    if (i === j) return 20; if (i > j) { var t = i; i = j; j = t; }
    var k = i * N - (i * (i + 1)) / 2 + (j - i - 1);
    return parseInt(KAGE_SIM.charAt(k), 36);
  }
  function okPair(i, j) { return sim(i, j) <= MAXSIM && !SAMEK[i + ' ' + j]; }
  function one(r, pool, used, lv) {
    var band = BANDS[lv];
    for (var tries = 0; tries < 400; tries++) {
      var a = pool[Math.floor(r() * pool.length)];
      if (used[a]) continue;
      var cand = shuffle(pool, r).filter(function (x) { return x !== a && okPair(a, x); });
      var near = cand.filter(function (x) { var s = sim(a, x); return s >= band[0] && s <= band[1]; });
      if (!near.length) continue;
      var picks = [near[0]];
      for (var k = 0; k < cand.length && picks.length < 3; k++) {
        var x = cand[k]; if (picks.indexOf(x) >= 0) continue;
        if (sim(a, x) > band[1]) continue; // 答えに いちばん 似ているのは near[0] の はばまで
        if (lv > 0 && sim(a, x) >= band[0] && r() < 0.5) continue; // 似ている絵ばかりに ならないように
        var ok = true; for (var m = 0; m < picks.length; m++) if (!okPair(x, picks[m])) ok = false;
        if (ok) picks.push(x);
      }
      if (picks.length < 3) continue;
      return { ans: KAGE_ITEMS[a], opts: shuffle([a].concat(picks), r).map(function (i) { return KAGE_ITEMS[i]; }), lv: lv };
    }
    return null;
  }
  function make(seed, opt) {
    opt = opt || {}; var adult = !!opt.adult, n = opt.n || 5, r = rng(seed);
    var pool = []; for (var i = 0; i < (adult ? N : KAGE_KIDS); i++) pool.push(i);
    var plan = adult ? [0, 1, 1, 2, 2] : [0, 0, 1, 1, 2];
    var used = {}, qs = [];
    for (var q = 0; q < n; q++) {
      var lv = plan[Math.min(q, plan.length - 1)], x = null;
      for (var l = lv; l >= 0 && !x; l--) x = one(r, pool, used, l);
      used[IDX[x.ans]] = 1; x.opts.forEach(function (e) { used[IDX[e]] = 1; }); // 同じ組では 同じ絵を 2度 使わない
      qs.push(x);
    }
    return { qs: qs };
  }
  root.Kage = { make: make, hash: hash, sim: function (a, b) { return sim(IDX[a], IDX[b]); } };
})(this);
