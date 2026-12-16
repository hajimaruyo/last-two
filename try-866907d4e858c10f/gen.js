/* えの なかまわけ：問題を つくる（2026-12-16〜）
 * Nakama.make(seed, {groups:3|4, adult:bool}) → {groups:[{cat, items:[4つ]}], tiles:[ぜんぶの絵を まぜた順]}
 * 同じ seed なら いつも 同じ問題（毎日の問題は 日付から seed を作るので、だれが解いても 同じ）。
 * 答えが ひとつに決まるように：ある仲間の絵は、ほかに選んだ仲間には「たしか」にも「そうとも見える」にも 入らない ものだけを使う。
 */
(function (root) {
  var KIND = {animal:1,bird:1,sea:1,bug:1,fruit:1,veg:1,sweet:1,drink:1,vehicle:1,flower:1,weather:1,wear:1,music:1,sport:1,school:1,kitchen:1};
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var DATA = null;
  function prep() {
    if (DATA) return DATA;
    DATA = ITEMS.map(function (it) {
      var yes = {}, may = {};
      it[1].split(' ').forEach(function (t) { if (t) yes[t] = 1; });
      it[2].split(' ').forEach(function (t) { if (t) may[t] = 1; });
      return { e: it[0], yes: yes, may: may };
    });
    return DATA;
  }
  function clash(a, b) {
    if (CATS[a].grp === CATS[b].grp) return true;
    for (var i = 0; i < CAT_CLASH.length; i++) { var c = CAT_CLASH[i]; if ((c[0] === a && c[1] === b) || (c[0] === b && c[1] === a)) return true; }
    return false;
  }
  function make(seed, opt) {
    opt = opt || {}; var n = opt.groups || 4, adult = !!opt.adult;
    var r = rng(seed), items = prep();
    var pool = Object.keys(CATS).filter(function (k) { return adult || CATS[k].lv === 1; });
    for (var tries = 0; tries < 3000; tries++) {
      var cats = shuffle(pool, r).slice(0, n), ok = true;
      for (var i = 0; i < n && ok; i++) for (var j = i + 1; j < n && ok; j++) if (clash(cats[i], cats[j])) ok = false;
      if (!ok) continue;
      var other = cats.filter(function (c) { return !KIND[c]; }).length;
      // こども用：ほとんどを「〜の なかま」（どうぶつ・くだもの など）に。シニア用：色や季節などの 仲間を 1〜2つ 入れる
      if (adult ? (other < 1 || other > 2) : other > 1) continue;
      var groups = [];
      for (i = 0; i < n && ok; i++) {
        var c = cats[i];
        var el = items.filter(function (it) {
          if (!it.yes[c]) return false;
          for (var k = 0; k < n; k++) if (k !== i && (it.yes[cats[k]] || it.may[cats[k]])) return false;
          return true;
        });
        if (el.length < 4) ok = false; else groups.push({ cat: c, items: shuffle(el, r).slice(0, 4).map(function (x) { return x.e; }) });
      }
      if (!ok) continue;
      var tiles = [];
      groups.forEach(function (g) { tiles = tiles.concat(g.items); });
      return { groups: groups, tiles: shuffle(tiles, r) };
    }
    return null;
  }
  root.Nakama = { make: make, hash: hash };
})(this);
