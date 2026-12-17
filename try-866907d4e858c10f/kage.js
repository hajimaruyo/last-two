/* かげあて：問題を つくる（2026-12-17〜）
 * Kage.make(seed, {adult:bool}) → {qs:[{ans:絵, opts:[絵（こども4つ・シニア6つ）], lv:1|2|3, tw:''|'mirror'|'rot'|'part', rot, part}]}
 * 同じ seed なら いつも 同じ問題（毎日の問題は 日付から seed を作るので、だれが解いても 同じ）。
 * むずかしさ（lv）は「ほかの絵の かげが、答えの かげに どれだけ 似ているか」で 決める（kage-bank.js の KAGE_SIM。くわしくは 下の BANDS）。
 * SAME：かげは ちがっても 同じ物（うさぎの顔と うさぎ など）は いっしょに 出さない（どちらも「うさぎ」で 迷うため）。
 */
(function (root) {
  var SAME = [['🐰','🐇'],['🐱','🐈'],['🐴','🐎'],['🌲','🎄'],['🍎','🍏'],['🦊','🐺'],['🐥','🐓'],['🐦','🕊️'],['🌹','💐'],['🌷','💐'],['🍡','🍢'],['🖊️','🖍️'],['🌳','🌲'],['🍁','🍂']];
  /* むずかしさ（2026-12-17 つくり手「子供もシニアも問題が簡単すぎます」で 見なおし）
   *   lv1：ほかの絵も ぜんぶ すこし 似ている（重なり 0.45〜0.6）
   *   lv2：ぜんぶ 似ている（0.5〜0.7、1まいは 0.65 以上）
   *   lv3：ぜんぶ よく似ている（0.55〜0.8、1まいは 0.75 以上）
   *   どの 2まいも 0.85 より 似ていたら ならべない（見分けられないため）。
   * ひねり（tw）：mirror = かげを 左右反転、rot = 90度か 180度 回す、part = かげの 半分ちょっとだけ 見せる。 */
  var BANDS = [null, [9, 12, 0], [10, 14, 13], [11, 16, 15]]; // [下, 上, 1まいは これ以上]
  var MAXSIM = 16; // 17（0.85）以上は ならべない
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
  function one(r, pool, used, lv, nopt) {
    var band = BANDS[lv];
    for (var tries = 0; tries < 600; tries++) {
      var a = pool[Math.floor(r() * pool.length)];
      if (used[a]) continue;
      var cand = shuffle(pool, r).filter(function (x) { if (x === a || used[x] || !okPair(a, x)) return false; var s = sim(a, x); return s >= band[0] && s <= band[1]; });
      var top = cand.filter(function (x) { return sim(a, x) >= band[2]; });
      if (!top.length) continue;
      var picks = [top[0]];
      for (var k = 0; k < cand.length && picks.length < nopt - 1; k++) {
        var x = cand[k]; if (picks.indexOf(x) >= 0) continue;
        var ok = true; for (var m = 0; m < picks.length; m++) if (!okPair(x, picks[m])) ok = false;
        if (ok) picks.push(x);
      }
      if (picks.length < nopt - 1) continue;
      return { ans: KAGE_ITEMS[a], opts: shuffle([a].concat(picks), r).map(function (i) { return KAGE_ITEMS[i]; }), lv: lv };
    }
    return null;
  }
  // 1問ずつの [むずかしさ, ひねり]
  var PLAN_KID = [[1, ''], [2, ''], [2, 'mirror'], [3, ''], [1, 'part']];
  var PLAN_ADULT = [[2, ''], [3, ''], [2, 'rot'], [3, 'mirror'], [2, 'part']];
  function make(seed, opt) {
    opt = opt || {}; var adult = !!opt.adult, r = rng(seed);
    var plan = adult ? PLAN_ADULT : PLAN_KID, n = opt.n || plan.length, nopt = adult ? 6 : 4;
    var pool = []; for (var i = 0; i < (adult ? N : KAGE_KIDS); i++) pool.push(i);
    var used = {}, qs = [];
    for (var q = 0; q < n; q++) {
      var pl = plan[q % plan.length], x = null;
      for (var l = pl[0]; l >= 1 && !x; l--) x = one(r, pool, used, l, nopt);
      if (!x) { used = {}; x = one(r, pool, used, 1, nopt); }
      var tw = pl[1];
      x.tw = tw;
      if (tw === 'rot') x.rot = r() < 0.5 ? 90 : (r() < 0.5 ? 180 : 270);
      if (tw === 'part') x.part = ['l', 'r', 't', 'b'][Math.floor(r() * 4)]; // 見せる がわ
      used[IDX[x.ans]] = 1; x.opts.forEach(function (e) { used[IDX[e]] = 1; }); // 同じ組では 同じ絵を 2度 使わない
      qs.push(x);
    }
    return { qs: qs };
  }
  root.Kage = { make: make, hash: hash, sim: function (a, b) { return sim(IDX[a], IDX[b]); } };
})(this);
