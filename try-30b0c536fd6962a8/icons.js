/*
 * icons.js — 名前から生まれるアイコン（NameIcon）
 *
 * 名前（どの言語でも）から 32bit の「たね」を作り、決まった描き方だけで SVG を作ります。
 * 乱数は使わないので、同じ名前・同じ設定なら、いつ・どの機器でも同じ絵になります。
 * ⚠️ 描き方（数値・順番）を変えると、同じ名前でも絵が変わります。変えるときは版を上げて記録すること。
 *
 *   NameIcon.svg({name:'たろう', style:'creature'|'flower'|'pattern'|'letter',
 *                 shape:'circle'|'rounded'|'square', variant:0, clear:false, size:512})
 *   NameIcon.png(opts, 512) → Promise<Blob>
 */
(function (root) {
  'use strict';

  function clean(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) s = s.normalize('NFKC');
    return s.replace(/\s+/g, ' ').trim();
  }
  function hash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57, i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return ((h1 ^ h2) >>> 0) || 1;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seedOf(name, variant, salt) {
    var key = clean(name).toLowerCase();
    return hash(key + (variant ? '#' + variant : '') + (salt || ''));
  }
  function pick(r, a) { return a[Math.floor(r() * a.length) % a.length]; }
  function between(r, a, b) { return a + (b - a) * r(); }
  function f(n) { return Math.round(n * 100) / 100; }
  function hsl(h, s, l) { return 'hsl(' + f(((h % 360) + 360) % 360) + ',' + f(s) + '%,' + f(l) + '%)'; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  // 色：名前ごとに決まる。どの絵柄でも同じ色の組になる
  function colors(name, variant) {
    var r = rng(seedOf(name, variant, 'c'));
    var h = r() * 360;
    var scheme = pick(r, [30, -30, 150, 180, 210, 120, 45]);
    var darkBg = r() < 0.18;
    return {
      h: h,
      main: hsl(h, between(r, 55, 75), between(r, 56, 66)),
      accent: hsl(h + scheme, between(r, 70, 88), between(r, 60, 70)),
      bg: darkBg ? hsl(h + scheme / 2, between(r, 30, 45), between(r, 20, 28))
                 : hsl(h + pick(r, [0, scheme / 2, -40, 60]), between(r, 55, 85), between(r, 87, 93)),
      deep: hsl(h, between(r, 45, 65), between(r, 38, 46)),
      accentDeep: hsl(h + scheme, between(r, 55, 70), between(r, 42, 50)),
      ink: hsl(h, 30, 17),
      light: '#ffffff',
      blush: hsl(pick(r, [345, 355, 5, 15]), 90, 76),
      darkBg: darkBg
    };
  }

  // ---- いきもの ----
  function smoothBlob(cx, cy, rx, ry, r) {
    var n = 8, k = pick(r, [2, 3, 4]), amp = between(r, 0.03, 0.08), ph = r() * 6.28, pts = [], i;
    for (i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, m = 1 + amp * Math.sin(k * a + ph);
      pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]);
    }
    var d = 'M' + f((pts[0][0] + pts[1][0]) / 2) + ',' + f((pts[0][1] + pts[1][1]) / 2);
    for (i = 1; i <= n; i++) {
      var p = pts[i % n], q = pts[(i + 1) % n];
      d += ' Q' + f(p[0]) + ',' + f(p[1]) + ' ' + f((p[0] + q[0]) / 2) + ',' + f((p[1] + q[1]) / 2);
    }
    return d + 'Z';
  }
  function creature(C, r) {
    var out = [], bodyType = pick(r, ['round', 'round', 'wide', 'tall', 'drop', 'blob', 'blob']);
    var cx = 50, cy, rx, ry, body;
    if (bodyType === 'round') { cy = 57; rx = ry = 29; }
    else if (bodyType === 'wide') { cy = 60; rx = 34; ry = 26; }
    else if (bodyType === 'tall') { cy = 57; rx = 25; ry = 32; }
    else if (bodyType === 'drop') { cy = 60; rx = 30; ry = 28; }
    else { cy = 58; rx = between(r, 27, 32); ry = between(r, 26, 30); }
    var top = cy - ry;
    if (bodyType === 'drop') {
      top = 30;
      body = '<path d="M50,30 C60,30 82,56 81,70 C80,82 68,88 50,88 C32,88 20,82 19,70 C18,56 40,30 50,30Z"';
    } else if (bodyType === 'blob') {
      body = '<path d="' + smoothBlob(cx, cy, rx, ry, r) + '"';
    } else {
      body = '<ellipse cx="' + cx + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '"';
    }
    // 影
    out.push('<ellipse class="ni-bgpart" cx="50" cy="' + f(cy + ry + 3) + '" rx="' + f(rx * 0.8) + '" ry="3.2" fill="' + C.ink + '" opacity=".13"/>');
    // 耳など
    var ears = bodyType === 'drop' ? pick(r, ['none', 'sprout', 'antenna']) : pick(r, ['none', 'cat', 'bear', 'bunny', 'antenna', 'sprout', 'cat', 'bear']);
    var ex = Math.min(rx * 0.62, 19), i, s;
    if (ears === 'cat') {
      for (s = -1; s <= 1; s += 2) {
        var bx = cx + s * ex;
        out.push('<path d="M' + f(bx - 10) + ',' + f(top + 12) + ' L' + f(bx + s * 3) + ',' + f(top - 9) + ' L' + f(bx + 10) + ',' + f(top + 12) + 'Z" fill="' + C.main + '" stroke="' + C.main + '" stroke-width="4" stroke-linejoin="round"/>');
        out.push('<path d="M' + f(bx - 5) + ',' + f(top + 9) + ' L' + f(bx + s * 2) + ',' + f(top - 3) + ' L' + f(bx + 5) + ',' + f(top + 9) + 'Z" fill="' + C.accent + '" stroke="' + C.accent + '" stroke-width="2" stroke-linejoin="round"/>');
      }
    } else if (ears === 'bear') {
      for (s = -1; s <= 1; s += 2) {
        out.push('<circle cx="' + f(cx + s * (ex + 2)) + '" cy="' + f(top + 5) + '" r="9" fill="' + C.main + '"/>');
        out.push('<circle cx="' + f(cx + s * (ex + 2)) + '" cy="' + f(top + 5) + '" r="4.6" fill="' + C.accent + '"/>');
      }
    } else if (ears === 'bunny') {
      var len = Math.min(15, top / 2 + 4);
      for (s = -1; s <= 1; s += 2) {
        var tr = ' transform="rotate(' + (s * 12) + ' ' + f(cx + s * 10) + ' ' + f(top + 4) + ')"';
        out.push('<ellipse cx="' + f(cx + s * 10) + '" cy="' + f(top - len + 6) + '" rx="6.5" ry="' + f(len) + '" fill="' + C.main + '"' + tr + '/>');
        out.push('<ellipse cx="' + f(cx + s * 10) + '" cy="' + f(top - len + 7) + '" rx="3" ry="' + f(len - 5) + '" fill="' + C.accent + '"' + tr + '/>');
      }
    } else if (ears === 'antenna') {
      var one = r() < 0.4;
      for (s = -1; s <= 1; s += 2) {
        if (one && s > 0) break;
        var ax = one ? cx : cx + s * 8, tx = one ? cx + 3 : cx + s * 15, ty = top - 11;
        out.push('<path d="M' + f(ax) + ',' + f(top + 4) + ' Q' + f(ax) + ',' + f(ty + 4) + ' ' + f(tx) + ',' + f(ty) + '" fill="none" stroke="' + C.ink + '" stroke-width="2.4" stroke-linecap="round"/>');
        out.push('<circle cx="' + f(tx) + '" cy="' + f(ty) + '" r="4" fill="' + C.accent + '"/>');
      }
    } else if (ears === 'sprout') {
      out.push('<path d="M50,' + f(top + 3) + ' L50,' + f(top - 6) + '" stroke="' + C.deep + '" stroke-width="2.4" stroke-linecap="round"/>');
      out.push('<path d="M50,' + f(top - 6) + ' C44,' + f(top - 16) + ' 36,' + f(top - 10) + ' 37,' + f(top - 6) + ' C42,' + f(top - 3) + ' 48,' + f(top - 4) + ' 50,' + f(top - 6) + 'Z" fill="' + C.accent + '"/>');
      out.push('<path d="M50,' + f(top - 6) + ' C56,' + f(top - 16) + ' 64,' + f(top - 10) + ' 63,' + f(top - 6) + ' C58,' + f(top - 3) + ' 52,' + f(top - 4) + ' 50,' + f(top - 6) + 'Z" fill="' + C.accent + '"/>');
    }
    // 体
    out.push(body + ' fill="' + C.main + '"/>');
    // 模様
    var pat = r();
    if (pat < 0.4) {
      out.push('<ellipse cx="50" cy="' + f(cy + ry * 0.42) + '" rx="' + f(rx * 0.52) + '" ry="' + f(ry * 0.36) + '" fill="#fff" opacity=".5"/>');
    } else if (pat < 0.62) {
      for (i = 0; i < 3; i++) {
        var a = between(r, -0.4, 0.4) + (i === 1 ? Math.PI : 0) + (i === 2 ? 1.2 : 0);
        out.push('<circle cx="' + f(cx + Math.cos(a) * rx * 0.66) + '" cy="' + f(cy + Math.sin(a) * ry * 0.5 + 6) + '" r="' + f(between(r, 3, 5)) + '" fill="' + C.deep + '" opacity=".35"/>');
      }
    }
    // 目
    var ey = cy - ry * 0.12, dx = Math.min(between(r, 8.5, 12.5), rx * 0.48);
    var eye = pick(r, ['dot', 'dot', 'big', 'happy', 'sleepy', 'ring', 'big', 'mono']);
    function oneEye(x, kind) {
      if (kind === 'dot') return '<circle cx="' + f(x) + '" cy="' + f(ey) + '" r="3.6" fill="' + C.ink + '"/><circle cx="' + f(x - 1.1) + '" cy="' + f(ey - 1.2) + '" r="1.2" fill="#fff"/>';
      if (kind === 'big') return '<ellipse cx="' + f(x) + '" cy="' + f(ey) + '" rx="4.4" ry="5.6" fill="' + C.ink + '"/><circle cx="' + f(x - 1.4) + '" cy="' + f(ey - 2) + '" r="1.8" fill="#fff"/><circle cx="' + f(x + 1.5) + '" cy="' + f(ey + 2) + '" r=".8" fill="#fff"/>';
      if (kind === 'happy') return '<path d="M' + f(x - 4) + ',' + f(ey + 1.5) + ' Q' + f(x) + ',' + f(ey - 4) + ' ' + f(x + 4) + ',' + f(ey + 1.5) + '" fill="none" stroke="' + C.ink + '" stroke-width="2.4" stroke-linecap="round"/>';
      if (kind === 'sleepy') return '<path d="M' + f(x - 4) + ',' + f(ey - 0.5) + ' Q' + f(x) + ',' + f(ey + 3.5) + ' ' + f(x + 4) + ',' + f(ey - 0.5) + '" fill="none" stroke="' + C.ink + '" stroke-width="2.4" stroke-linecap="round"/>';
      return '<circle cx="' + f(x) + '" cy="' + f(ey) + '" r="5.4" fill="#fff" stroke="' + C.ink + '" stroke-width="1.6"/><circle cx="' + f(x + 0.8) + '" cy="' + f(ey + 0.6) + '" r="2.6" fill="' + C.ink + '"/>';
    }
    if (eye === 'mono') {
      out.push('<circle cx="50" cy="' + f(ey) + '" r="8.5" fill="#fff" stroke="' + C.ink + '" stroke-width="1.8"/><circle cx="51" cy="' + f(ey + 1) + '" r="4.2" fill="' + C.ink + '"/><circle cx="49.4" cy="' + f(ey - 0.8) + '" r="1.4" fill="#fff"/>');
    } else {
      out.push(oneEye(50 - dx, eye) + oneEye(50 + dx, eye));
    }
    // ほっぺ
    if (r() < 0.65) {
      var chx = eye === 'mono' ? 13 : dx + 5.5;
      out.push('<ellipse cx="' + f(50 - chx) + '" cy="' + f(ey + 6.5) + '" rx="4.2" ry="2.6" fill="' + C.blush + '" opacity=".75"/>');
      out.push('<ellipse cx="' + f(50 + chx) + '" cy="' + f(ey + 6.5) + '" rx="4.2" ry="2.6" fill="' + C.blush + '" opacity=".75"/>');
    }
    // 口
    var my = ey + (eye === 'mono' ? 13 : 8.5), mouth = pick(r, ['smile', 'smile', 'cat', 'open', 'o', 'tooth', 'beak']);
    var st = '" fill="none" stroke="' + C.ink + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
    if (mouth === 'smile') out.push('<path d="M45.5,' + f(my) + ' Q50,' + f(my + 4.5) + ' 54.5,' + f(my) + st);
    else if (mouth === 'cat') out.push('<path d="M44.5,' + f(my) + ' Q47.25,' + f(my + 3.4) + ' 50,' + f(my) + ' Q52.75,' + f(my + 3.4) + ' 55.5,' + f(my) + st);
    else if (mouth === 'open') out.push('<path d="M45,' + f(my - 0.5) + ' Q50,' + f(my + 8) + ' 55,' + f(my - 0.5) + 'Z" fill="' + C.ink + '" stroke="' + C.ink + '" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="50" cy="' + f(my + 3.6) + '" rx="2.6" ry="1.5" fill="' + C.blush + '"/>');
    else if (mouth === 'o') out.push('<ellipse cx="50" cy="' + f(my + 1.2) + '" rx="2.2" ry="2.6" fill="' + C.ink + '"/>');
    else if (mouth === 'tooth') out.push('<path d="M45,' + f(my) + ' Q50,' + f(my + 5) + ' 55,' + f(my) + st + '<rect x="48.3" y="' + f(my + 1.6) + '" width="3.4" height="3" rx=".8" fill="#fff" stroke="' + C.ink + '" stroke-width="1"/>');
    else out.push('<path d="M46,' + f(my - 1) + ' L54,' + f(my - 1) + ' L50,' + f(my + 4) + 'Z" fill="hsl(38,95%,58%)" stroke="' + C.ink + '" stroke-width="1.4" stroke-linejoin="round"/>');
    return out.join('');
  }

  // ---- はな（まわりに花びらが並ぶ） ----
  function flower(C, r) {
    var out = [], n = pick(r, [5, 6, 6, 7, 8, 8, 9, 10, 12]), layers = pick(r, [2, 2, 3]);
    var shape = pick(r, ['ellipse', 'drop', 'round', 'heart']), cols = [C.main, C.accent, C.light];
    if (r() < 0.5) cols = [C.accent, C.main, C.light];
    var ring = r() < 0.45;
    if (ring) out.push('<circle class="ni-bgpart" cx="50" cy="50" r="41" fill="none" stroke="' + C.main + '" stroke-width="1.6" stroke-dasharray="2 4" stroke-linecap="round" opacity=".6"/>');
    var rot0 = r() * 360 / n;
    for (var L = 0; L < layers; L++) {
      var R = 36 - L * (layers === 3 ? 9 : 12), w = Math.min(R * Math.sin(Math.PI / n) * 1.05, R * 0.42), len = R * 0.55;
      var col = cols[L % 3], rot = rot0 + (L % 2 ? 180 / n : 0);
      for (var i = 0; i < n; i++) {
        var a = rot + i * 360 / n, ccy = 50 - R + len, p;
        if (shape === 'ellipse') p = '<ellipse cx="50" cy="' + f(ccy) + '" rx="' + f(w) + '" ry="' + f(len) + '"';
        else if (shape === 'round') p = '<circle cx="50" cy="' + f(50 - R + w) + '" r="' + f(w) + '"';
        else if (shape === 'drop') p = '<path d="M50,' + f(50 - R) + ' C' + f(50 + w * 1.3) + ',' + f(50 - R + len) + ' ' + f(50 + w) + ',' + f(50 - R + len * 1.8) + ' 50,' + f(50 - R + len * 1.9) + ' C' + f(50 - w) + ',' + f(50 - R + len * 1.8) + ' ' + f(50 - w * 1.3) + ',' + f(50 - R + len) + ' 50,' + f(50 - R) + 'Z"';
        else p = '<path d="M50,' + f(50 - R + len * 1.9) + ' C' + f(50 - w * 1.6) + ',' + f(50 - R + len) + ' ' + f(50 - w) + ',' + f(50 - R - 1) + ' 50,' + f(50 - R + len * 0.45) + ' C' + f(50 + w) + ',' + f(50 - R - 1) + ' ' + f(50 + w * 1.6) + ',' + f(50 - R + len) + ' 50,' + f(50 - R + len * 1.9) + 'Z"';
        out.push(p + ' fill="' + col + '" transform="rotate(' + f(a) + ' 50 50)"' + (col === C.light ? ' opacity=".9"' : '') + '/>');
      }
    }
    var cr = between(r, 6.5, 9.5);
    out.push('<circle cx="50" cy="50" r="' + f(cr) + '" fill="' + C.deep + '"/>');
    var dots = pick(r, [0, 5, 6, 8]);
    for (var d = 0; d < dots; d++) {
      var aa = d / dots * Math.PI * 2;
      out.push('<circle cx="' + f(50 + Math.cos(aa) * cr * 0.55) + '" cy="' + f(50 + Math.sin(aa) * cr * 0.55) + '" r="1" fill="#fff" opacity=".8"/>');
    }
    if (!dots) out.push('<circle cx="' + f(50 - cr * 0.3) + '" cy="' + f(50 - cr * 0.3) + '" r="' + f(cr * 0.28) + '" fill="#fff" opacity=".55"/>');
    return out.join('');
  }

  // ---- もよう（左右対称のタイル） ----
  function pattern(C, r) {
    var out = [], n = pick(r, [4, 5, 5, 6]), m = 14, cell = (100 - m * 2) / n, half = Math.ceil(n / 2);
    var kinds = [pick(r, ['sq', 'dot', 'dia', 'leaf']), pick(r, ['sq', 'dot', 'quarter', 'tri', 'leaf'])];
    var filled = 0, grid = [], x, y;
    for (y = 0; y < n; y++) {
      grid.push([]);
      for (x = 0; x < half; x++) {
        var dc = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
        var on = r() < 0.9 - dc * 0.45;
        grid[y].push(on ? { k: kinds[r() < 0.7 ? 0 : 1], c: r() < 0.28 ? C.accent : (r() < 0.12 ? C.deep : C.main), o: Math.floor(r() * 4) } : null);
        if (on) filled++;
      }
    }
    // すかすかなら、まん中寄りから埋める
    for (var t = 0; filled < half * n * 0.5 && t < 200; t++) {
      var yy = Math.floor(r() * n), xx = Math.floor(r() * half);
      if (!grid[yy][xx]) { grid[yy][xx] = { k: kinds[0], c: r() < 0.3 ? C.accent : C.main, o: Math.floor(r() * 4) }; filled++; }
    }
    function cellSvg(c, px, py, mirror) {
      var s = cell * 0.88, g = (cell - s) / 2, X = px + g, Y = py + g, o = mirror ? [1, 0, 3, 2][c.o] : c.o;
      if (c.k === 'sq') return '<rect x="' + f(X) + '" y="' + f(Y) + '" width="' + f(s) + '" height="' + f(s) + '" rx="' + f(s * 0.22) + '" fill="' + c.c + '"/>';
      if (c.k === 'dot') return '<circle cx="' + f(px + cell / 2) + '" cy="' + f(py + cell / 2) + '" r="' + f(s / 2) + '" fill="' + c.c + '"/>';
      if (c.k === 'dia') return '<path d="M' + f(px + cell / 2) + ',' + f(Y) + ' L' + f(X + s) + ',' + f(py + cell / 2) + ' L' + f(px + cell / 2) + ',' + f(Y + s) + ' L' + f(X) + ',' + f(py + cell / 2) + 'Z" fill="' + c.c + '"/>';
      var cx = [X, X + s, X + s, X][o], cy = [Y, Y, Y + s, Y + s][o], ox = [X + s, X, X, X + s][o], oy = [Y + s, Y + s, Y, Y][o];
      if (c.k === 'quarter') return '<path d="M' + f(cx) + ',' + f(cy) + ' L' + f(ox) + ',' + f(cy) + ' A' + f(s) + ',' + f(s) + ' 0 0 ' + ((o === 0 || o === 2) ? 1 : 0) + ' ' + f(cx) + ',' + f(oy) + 'Z" fill="' + c.c + '"/>';
      if (c.k === 'tri') return '<path d="M' + f(cx) + ',' + f(cy) + ' L' + f(ox) + ',' + f(cy) + ' L' + f(cx) + ',' + f(oy) + 'Z" fill="' + c.c + '"/>';
      // leaf：向かい合う2つの角が丸い
      var rr = s * 0.5, d;
      if (o % 2 === 0) d = 'M' + f(X + rr) + ',' + f(Y) + ' L' + f(X + s) + ',' + f(Y) + ' L' + f(X + s) + ',' + f(Y + s - rr) + ' A' + f(rr) + ',' + f(rr) + ' 0 0 1 ' + f(X + s - rr) + ',' + f(Y + s) + ' L' + f(X) + ',' + f(Y + s) + ' L' + f(X) + ',' + f(Y + rr) + ' A' + f(rr) + ',' + f(rr) + ' 0 0 1 ' + f(X + rr) + ',' + f(Y) + 'Z';
      else d = 'M' + f(X) + ',' + f(Y) + ' L' + f(X + s - rr) + ',' + f(Y) + ' A' + f(rr) + ',' + f(rr) + ' 0 0 1 ' + f(X + s) + ',' + f(Y + rr) + ' L' + f(X + s) + ',' + f(Y + s) + ' L' + f(X + rr) + ',' + f(Y + s) + ' A' + f(rr) + ',' + f(rr) + ' 0 0 1 ' + f(X) + ',' + f(Y + s - rr) + 'Z';
      return '<path d="' + d + '" fill="' + c.c + '"/>';
    }
    for (y = 0; y < n; y++) for (x = 0; x < half; x++) {
      var c = grid[y][x];
      if (!c) continue;
      out.push(cellSvg(c, m + x * cell, m + y * cell, false));
      var mx = n - 1 - x;
      if (mx !== x) out.push(cellSvg(c, m + mx * cell, m + y * cell, true));
    }
    return out.join('');
  }

  // ---- もじ（名前の最初の1文字） ----
  function firstChar(name) {
    name = clean(name);
    if (!name) return '?';
    try {
      if (root.Intl && Intl.Segmenter) {
        var it = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(name)[Symbol.iterator]().next();
        if (!it.done) name = it.value.segment;
      } else name = Array.from(name)[0];
    } catch (e) { name = Array.from(name)[0]; }
    return name.toUpperCase();
  }
  var FONT = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic","Noto Sans JP",system-ui,sans-serif';
  function letterParts(C, r, name, clear) {
    var out = [], ch = firstChar(name), deco = pick(r, ['ring', 'band', 'dots', 'arc', 'none']);
    var col = clear ? C.deep : '#fff';
    if (!clear) {
      if (deco === 'ring') out.push('<circle cx="' + f(between(r, 20, 80)) + '" cy="' + f(between(r, 15, 35)) + '" r="' + f(between(r, 18, 28)) + '" fill="none" stroke="#fff" stroke-width="6" opacity=".22"/>');
      else if (deco === 'band') out.push('<rect x="-20" y="' + f(between(r, 55, 70)) + '" width="140" height="' + f(between(r, 12, 20)) + '" fill="#fff" opacity=".18" transform="rotate(' + f(between(r, -30, -15)) + ' 50 50)"/>');
      else if (deco === 'dots') for (var i = 0; i < 6; i++) out.push('<circle cx="' + f(between(r, 8, 92)) + '" cy="' + f(between(r, 8, 92)) + '" r="' + f(between(r, 2, 5)) + '" fill="#fff" opacity=".25"/>');
      else if (deco === 'arc') out.push('<circle cx="' + pick(r, [0, 100]) + '" cy="100" r="' + f(between(r, 38, 52)) + '" fill="#fff" opacity=".16"/>');
    }
    var latin = /^[\x20-\x7eÀ-ɏ]$/.test(ch);
    var fs = latin ? 58 : 52, y = latin ? 70 : 68;
    return { deco: out.join(''), ch: ch, color: col, fs: fs, y: y };
  }

  function shapePath(shape) {
    if (shape === 'circle') return '<circle cx="50" cy="50" r="50"/>';
    if (shape === 'rounded') return '<rect width="100" height="100" rx="22"/>';
    return '<rect width="100" height="100"/>';
  }

  // opts.noText: PNG 用に文字だけ抜く（文字は canvas で描く）
  function build(o) {
    var name = clean(o.name) || '?', style = o.style || 'creature', variant = o.variant | 0;
    var C = colors(name, variant), r = rng(seedOf(name, variant, style));
    var id = 'ni' + seedOf(name, variant, style + (o.shape || '')).toString(36);
    var body = '', bg = '', defs = '', text = null;
    if (style === 'letter') {
      var ang = r() * 360;
      if (!o.clear) {
        defs = '<linearGradient id="' + id + 'g" gradientTransform="rotate(' + f(ang) + ' .5 .5)"><stop offset="0" stop-color="' + C.deep + '"/><stop offset="1" stop-color="' + C.accentDeep + '"/></linearGradient>';
        bg = '<rect width="100" height="100" fill="url(#' + id + 'g)"/>';
      }
      text = letterParts(C, r, name, o.clear);
      body = text.deco;
      if (!o.noText) body += '<text x="50" y="' + text.y + '" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" font-size="' + text.fs + '" fill="' + text.color + '">' + esc(text.ch) + '</text>';
    } else {
      if (!o.clear) bg = '<rect width="100" height="100" fill="' + C.bg + '"/>';
      body = style === 'flower' ? flower(C, r) : style === 'pattern' ? pattern(C, r) : creature(C, r);
      if (o.clear) body = body.replace(/<[^>]*class="ni-bgpart"[^>]*\/>/g, '');
    }
    var size = o.size || 100;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" role="img" aria-label="' + esc(name) + '">' +
      '<defs><clipPath id="' + id + 'c">' + shapePath(o.shape || 'circle') + '</clipPath>' + defs + '</defs>' +
      '<g clip-path="url(#' + id + 'c)">' + bg + body + '</g></svg>';
    return { svg: svg, text: text, shape: o.shape || 'circle' };
  }
  function svg(o) { return build(o).svg; }

  function png(o, px) {
    px = px || 512;
    var b = build(Object.assign({}, o, { noText: true, size: px }));
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        var cv = document.createElement('canvas'); cv.width = cv.height = px;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, px, px);
        var done = function () { cv.toBlob(function (bl) { bl ? res(bl) : rej(new Error('png')); }, 'image/png'); };
        if (!b.text) return done();
        var t = b.text, k = px / 100;
        var draw = function () {
          ctx.save();
          ctx.beginPath();
          if (b.shape === 'circle') ctx.arc(50 * k, 50 * k, 50 * k, 0, Math.PI * 2);
          else if (b.shape === 'rounded' && ctx.roundRect) ctx.roundRect(0, 0, px, px, 22 * k);
          else ctx.rect(0, 0, px, px);
          ctx.clip();
          ctx.fillStyle = t.color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.font = '900 ' + (t.fs * k) + 'px ' + FONT;
          ctx.fillText(t.ch, 50 * k, t.y * k);
          ctx.restore();
          done();
        };
        if (document.fonts && document.fonts.load) document.fonts.load('900 40px "Zen Maru Gothic"', t.ch).then(draw, draw);
        else draw();
      };
      img.onerror = rej;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.svg);
    });
  }

  root.NameIcon = { svg: svg, png: png, clean: clean, seed: seedOf, version: 1 };
})(typeof window !== 'undefined' ? window : this);
