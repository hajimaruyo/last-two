/*
 * engine.js — プログラムで描く「背景・模様」の部品（Backdrop）
 *
 * 画像ファイルも AI も使わず、前もって書いた描き方だけで背景を作ります。
 * 同じ設定（種類・色・たね・こさ・大きさ…）なら、どの大きさで描いても同じ絵になります。
 * もよう・背景メーカー（moyou/）と、そらタブ（sora-tab/、Chrome の新しいタブ）で共通に使います。
 * sora-tab/engine.js はこのファイルのコピーです（sora-tab/build.sh でコピー）。
 *
 * 使い方:
 *   Backdrop.render(canvas, { type:'waves', palette:['#fff', ...5色], seed:123,
 *                             density:0.5, scale:0.5, soft:0.5, grain:0, tile:false })
 *   Backdrop.render(canvas, { type:'sky', hour:14.5, weather:'cloudy', land:'mountains', seed:1 })
 */
(function (root) {
  'use strict';

  // ---- 小さな道具 ----
  function rng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex2rgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgb2hex(c) {
    return '#' + c.map(function (v) {
      v = Math.max(0, Math.min(255, Math.round(v)));
      return (v < 16 ? '0' : '') + v.toString(16);
    }).join('');
  }
  function mix(a, b, t) {
    var A = hex2rgb(a), B = hex2rgb(b);
    return rgb2hex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
  }
  function rgba(h, a) { var c = hex2rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function lum(h) { var c = hex2rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sortByLum(p) { return p.slice().sort(function (a, b) { return lum(a) - lum(b); }); }

  // 端をまたぐ図形を反対側にも描く（つなぎ目なし＝タイル用）
  function wrap(E, x, y, rad, fn) {
    fn(x, y);
    if (!E.o.tile) return;
    var w = E.w, h = E.h, dx, dy;
    for (dx = -1; dx <= 1; dx++) for (dy = -1; dy <= 1; dy++) {
      if (!dx && !dy) continue;
      var nx = x + dx * w, ny = y + dy * h;
      if (nx + rad > 0 && nx - rad < w && ny + rad > 0 && ny - rad < h) fn(nx, ny);
    }
  }
  function vgrad(E, top, bottom) {
    var g = E.ctx.createLinearGradient(0, 0, 0, E.h);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    E.ctx.fillStyle = g; E.ctx.fillRect(0, 0, E.w, E.h);
  }
  function accents(p) { return p.length > 1 ? p.slice(1) : p; }

  // 三日月（円から少しずらした円をくりぬいた形）。パスだけで描くので SVG にもなる
  function crescent(ctx, x, y, r1, col) {
    var dx = r1 * 0.45, dy = -r1 * 0.2, r2 = r1 * 0.92, d = Math.sqrt(dx * dx + dy * dy);
    var a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), beta = Math.acos(clamp(a / r1, -1, 1)), phi = Math.atan2(dy, dx);
    var P1 = [Math.cos(phi + beta) * r1, Math.sin(phi + beta) * r1], P2 = [Math.cos(phi - beta) * r1, Math.sin(phi - beta) * r1];
    var g2 = Math.atan2(P2[1] - dy, P2[0] - dx), g1 = Math.atan2(P1[1] - dy, P1[0] - dx), TAU = Math.PI * 2;
    var sweep = ((g1 - g2) % TAU + TAU) % TAU, mid = g2 + sweep / 2, want = phi + Math.PI;
    var diff = Math.abs(((mid - want) % TAU + TAU + Math.PI) % TAU - Math.PI);
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.beginPath();
    ctx.arc(0, 0, r1, phi + beta, phi - beta + TAU, false);
    ctx.arc(dx, dy, r2, g2, g1, diff > Math.PI / 2);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // 幅や高さを ちょうど割り切れる大きさに（つなぎ目なしのため）
  function fitCell(len, cell, even) {
    var n = Math.max(1, Math.round(len / cell));
    if (even && n % 2) n++;
    return len / n;
  }

  // ---- 和柄 ----
  function seigaiha(E) { // 青海波
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var R0 = (22 + o.scale * 110) * S, cw = fitCell(w, R0 * 2), R = cw / 2, ph = fitCell(h, R), rh = ph / 2, ky = ph / R;
    var nr = 3 + Math.round(o.density * 4), lw = R * (0.03 + 0.05 * (1 - o.soft));
    var rows = Math.round(h / rh), cols = Math.round(w / cw);
    for (var j = -2; j <= rows + 2; j++) {
      var y = j * rh, xo = ((j % 2) + 2) % 2 ? R : 0;
      for (var i = -1; i <= cols + 1; i++) {
        ctx.save(); ctx.translate(i * cw + xo, y); ctx.scale(1, ky);
        for (var k = 0; k < nr; k++) {
          var rad = R * (1 - k / nr);
          ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.fillStyle = k % 2 ? p[0] : ac[(k / 2) % ac.length]; ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 0, R - lw / 2, 0, Math.PI * 2);
        ctx.strokeStyle = p[0]; ctx.lineWidth = lw; ctx.stroke();
        ctx.restore();
      }
    }
  }

  function asanoha(E) { // 麻の葉
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p), R3 = Math.sqrt(3);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var a = fitCell(w, (40 + o.scale * 170) * S), ph = fitCell(h, a * R3), th = ph / 2;
    var cols = Math.round(w / a), rows = Math.round(h / th);
    var k = 0.15 + o.density * 0.5, shades = [mix(p[0], ac[0], k * 0.35), mix(p[0], ac[0], k * 0.7), mix(p[0], ac[0], k)];
    var fills = [[], [], []], lines = [];
    function P(i, r) { return [i * a + ((((r % 2) + 2) % 2) ? a / 2 : 0), r * th]; }
    function tri(A, Bp, C) {
      var G = [(A[0] + Bp[0] + C[0]) / 3, (A[1] + Bp[1] + C[1]) / 3], V = [A, Bp, C];
      for (var e = 0; e < 3; e++) {
        var V0 = V[e], V1 = V[(e + 1) % 3], an = Math.atan2(V1[1] - V0[1], V1[0] - V0[0]);
        an = ((an % Math.PI) + Math.PI) % Math.PI;
        fills[Math.round(an / (Math.PI / 3)) % 3].push([G, V0, V1]);
        lines.push([V0, V1], [G, V0]);
      }
    }
    for (var r = -1; r <= rows + 1; r++) for (var i = -1; i <= cols + 1; i++) {
      if (((r % 2) + 2) % 2 === 0) { tri(P(i, r), P(i + 1, r), P(i, r + 1)); tri(P(i, r + 1), P(i + 1, r + 1), P(i + 1, r)); }
      else { tri(P(i, r), P(i + 1, r), P(i + 1, r + 1)); tri(P(i, r + 1), P(i + 1, r + 1), P(i, r)); }
    }
    fills.forEach(function (list, n) {
      ctx.beginPath();
      list.forEach(function (t) { ctx.moveTo(t[0][0], t[0][1]); ctx.lineTo(t[1][0], t[1][1]); ctx.lineTo(t[2][0], t[2][1]); ctx.closePath(); });
      ctx.fillStyle = shades[n]; ctx.fill();
    });
    ctx.beginPath();
    lines.forEach(function (l) { ctx.moveTo(l[0][0], l[0][1]); ctx.lineTo(l[1][0], l[1][1]); });
    ctx.strokeStyle = ac[0]; ctx.lineWidth = a * (0.008 + 0.025 * (1 - o.soft)); ctx.lineCap = 'round'; ctx.stroke();
  }

  function ichimatsu(E) { // 市松
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var c0 = (18 + o.scale * 170) * S, cw = fitCell(w, c0, true), ch = fitCell(h, c0, true);
    var cols = Math.round(w / cw), rows = Math.round(h / ch), two = o.density > 0.55 && ac.length > 1 && cols % 4 === 0 && rows % 4 === 0;
    var inset = Math.min(cw, ch) * 0.04 * (1 - o.soft);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      if ((i + j) % 2) continue;
      ctx.fillStyle = two && (Math.floor(i / 2) + Math.floor(j / 2)) % 2 ? ac[1] : ac[0];
      ctx.fillRect(i * cw + inset, j * ch + inset, cw - inset * 2 + 0.5, ch - inset * 2 + 0.5);
    }
  }

  function shippo(E) { // 七宝
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var r0 = (20 + o.scale * 110) * S, cw = fitCell(w, r0 * 2), ch = fitCell(h, r0 * 2), R = cw / 2, ky = ch / cw;
    var cols = Math.round(w / cw), rows = Math.round(h / ch), cs = [];
    for (var j = -1; j <= rows + 1; j++) for (var i = -1; i <= cols + 1; i++) { cs.push([i * cw, j * ch]); cs.push([i * cw + cw / 2, j * ch + ch / 2]); }
    // 円ごとに うすく塗ると、かさなりの花びらが こくなる
    ctx.fillStyle = rgba(ac[0], 0.12 + o.density * 0.25);
    cs.forEach(function (c) { ctx.beginPath(); ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, ky); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.restore(); ctx.fill(); });
    ctx.beginPath();
    cs.forEach(function (c) { ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, ky); ctx.moveTo(R, 0); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.restore(); });
    ctx.strokeStyle = ac[1 % ac.length]; ctx.lineWidth = R * (0.025 + 0.05 * (1 - o.soft)); ctx.stroke();
    ctx.fillStyle = ac[2 % ac.length]; ctx.beginPath();
    for (j = -1; j <= rows + 1; j++) for (i = -1; i <= cols + 1; i++) {
      [[i * cw + cw / 2, j * ch], [i * cw, j * ch + ch / 2]].forEach(function (q) { ctx.moveTo(q[0] + R * 0.12, q[1]); ctx.arc(q[0], q[1], R * 0.12, 0, Math.PI * 2); });
    }
    ctx.fill();
  }

  function yagasuri(E) { // 矢絣
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var cw = fitCell(w, (20 + o.scale * 110) * S, true), fh = fitCell(h, cw * (1.1 + (1 - o.density) * 1.2));
    var cols = Math.round(w / cw), rows = Math.round(h / fh), d = cw * 0.38;
    for (var i = 0; i < cols; i++) {
      var x0 = i * cw, x1 = x0 + cw, xm = x0 + cw / 2, off = i % 2 ? fh / 2 : 0;
      ctx.fillStyle = ac[(i % 2) % ac.length]; ctx.beginPath();
      for (var j = -1; j <= rows; j++) {
        var y0 = j * fh + off;
        ctx.moveTo(x0, y0); ctx.lineTo(xm, y0 + d); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + fh / 2); ctx.lineTo(xm, y0 + d + fh / 2); ctx.lineTo(x0, y0 + fh / 2); ctx.closePath();
      }
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(xm, 0); ctx.lineTo(xm, h); // 矢の軸
      ctx.strokeStyle = rgba(p[0], 0.85); ctx.lineWidth = cw * (0.03 + 0.04 * (1 - o.soft)); ctx.stroke();
    }
  }

  // ---- 質感（紙・布）。線と円だけで描くので、PNG と SVG で同じになる ----
  function texture(E) {
    var kind = E.o.texture; if (!kind || kind === 'none') return;
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, tr = rng(E.seed * 7 + 99), i;
    ctx.save();
    if (kind === 'paper') {
      for (i = 0; i < 40; i++) { // むら
        var x = tr() * w, y = tr() * h, rad = (80 + tr() * 260) * S, light = tr() < 0.5, al = 0.03 + tr() * 0.04;
        (function (rad, light, al) {
          wrap(E, x, y, rad, function (X, Y) {
            var g = ctx.createRadialGradient(X, Y, 0, X, Y, rad), c = light ? '#ffffff' : '#5a4a3a';
            g.addColorStop(0, rgba(c, al)); g.addColorStop(1, rgba(c, 0));
            ctx.fillStyle = g; ctx.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
          });
        })(rad, light, al);
      }
      var groups = [['rgba(255,255,255,0.22)', []], ['rgba(70,55,40,0.10)', []]];
      for (i = 0; i < 1400; i++) { // せんい
        var fx = tr() * w, fy = tr() * h, len = (8 + tr() * 30) * S, an = tr() * Math.PI, bend = (tr() - 0.5) * len * 0.6;
        groups[tr() < 0.55 ? 0 : 1][1].push([fx, fy, len, an, bend]);
      }
      groups.forEach(function (g) {
        ctx.beginPath();
        g[1].forEach(function (f) {
          wrap(E, f[0], f[1], f[2], function (X, Y) {
            var dx = Math.cos(f[3]) * f[2] / 2, dy = Math.sin(f[3]) * f[2] / 2;
            ctx.moveTo(X - dx, Y - dy); ctx.quadraticCurveTo(X - dy * f[4] / f[2], Y + dx * f[4] / f[2], X + dx, Y + dy);
          });
        });
        ctx.strokeStyle = g[0]; ctx.lineWidth = 0.9 * S; ctx.lineCap = 'round'; ctx.stroke();
      });
    } else if (kind === 'cloth') {
      var gx = fitCell(w, 5 * S), gy = fitCell(h, 5 * S), lvl = [['rgba(0,0,0,0.07)', []], ['rgba(0,0,0,0.13)', []], ['rgba(255,255,255,0.12)', []]];
      for (var yy = 0; yy < h - 0.5; yy += gy) lvl[Math.floor(tr() * 3)][1].push([0, yy + gy / 2, w, yy + gy / 2, gy]);
      for (var xx = 0; xx < w - 0.5; xx += gx) lvl[Math.floor(tr() * 3)][1].push([xx + gx / 2, 0, xx + gx / 2, h, gx]);
      lvl.forEach(function (L) {
        ctx.beginPath();
        L[1].forEach(function (l) { ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); });
        ctx.strokeStyle = L[0]; ctx.lineWidth = Math.min(gx, gy) * 0.45; ctx.stroke();
      });
    }
    ctx.restore();
  }

  // ---- 種類ごとの描き方 ----

  function waves(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    vgrad(E, mix(p[0], '#ffffff', 0.3), p[0]);
    var ac = accents(p), n = 3 + Math.round(o.density * 6);
    var amp0 = (18 + o.scale * 100) * S, TAU = Math.PI * 2;
    for (var i = 0; i < n; i++) {
      var t = (i + 1) / (n + 1), base = h * (0.08 + 0.92 * t);
      var col = ac[Math.min(ac.length - 1, Math.floor(i * ac.length / n))];
      var k1 = 1 + Math.floor(r() * 3), k2 = 2 + Math.floor(r() * 5), k3 = 5 + Math.floor(r() * 6);
      var p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU;
      var a1 = amp0 * (0.6 + r() * 0.6), a2 = amp0 * 0.4 * r(), a3 = amp0 * 0.12 * r();
      var yAt = function (x) {
        var u = x / w * TAU;
        return base + a1 * Math.sin(k1 * u + p1) + a2 * Math.sin(k2 * u + p2) + a3 * Math.sin(k3 * u + p3);
      };
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,' + (0.18 * o.soft) + ')';
      ctx.shadowBlur = 40 * S * o.soft; ctx.shadowOffsetY = -6 * S * o.soft;
      ctx.beginPath(); ctx.moveTo(0, h + 10);
      var step = Math.max(1, w / 400), x;
      for (x = 0; x <= w + step; x += step) ctx.lineTo(x, yAt(x));
      ctx.lineTo(w, h + 10); ctx.closePath();
      var g = ctx.createLinearGradient(0, base - a1, 0, h);
      g.addColorStop(0, col); g.addColorStop(1, mix(col, '#000000', 0.12));
      ctx.fillStyle = g; ctx.fill();
      ctx.restore();
      if (o.soft < 0.6) { // ふちの白い線
        ctx.beginPath();
        for (x = 0; x <= w + step; x += step) { var yy = yAt(x) + 3 * S; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 * (1 - o.soft)) + ')'; ctx.lineWidth = 3 * S; ctx.stroke();
      }
    }
  }

  function cloudShape(ctx, cx, cy, size, r, color, shade, soft, S) {
    var k = 5 + Math.floor(r() * 4), puffs = [], j;
    for (j = 0; j < k; j++) {
      var u = k === 1 ? 0.5 : j / (k - 1), arc = Math.sin(u * Math.PI);
      puffs.push([cx + (u - 0.5) * size * 2.3, cy - arc * size * 0.45 * (0.6 + r() * 0.7), size * (0.32 + 0.38 * arc) * (0.8 + r() * 0.4)]);
    }
    function draw(dy, col) {
      ctx.fillStyle = col; ctx.beginPath();
      puffs.forEach(function (q) { ctx.moveTo(q[0] + q[2], q[1] + dy); ctx.arc(q[0], q[1] + dy, q[2], 0, Math.PI * 2); });
      ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = size * 0.5 * soft + 2 * S;
    draw(size * 0.1, shade);
    draw(0, color);
    ctx.restore();
  }

  function clouds(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    var sp = sortByLum(p), dark = sp[0], mid = sp[Math.floor(sp.length / 2)];
    var top = lum(dark) > 0.75 ? mix(sp[0], '#000000', 0.25) : dark;
    vgrad(E, top, mix(mid, '#ffffff', 0.45));
    var n = 4 + Math.round(o.density * 16), list = [];
    for (var i = 0; i < n; i++) list.push({ x: r() * w, y: h * (0.08 + r() * 0.9), s: (35 + o.scale * 150) * S * (0.45 + r() * 0.9), rr: r() });
    list.sort(function (a, b) { return a.s - b.s; });
    var white = mix('#ffffff', sp[sp.length - 1], 0.25);
    list.forEach(function (c) {
      var col = mix(white, top, 0.35 * (1 - c.s / ((185) * S)));
      var shade = mix(col, top, 0.3);
      wrap(E, c.x, c.y, c.s * 1.6, function (x, y) { cloudShape(ctx, x, y, c.s, rng(Math.floor(c.rr * 1e9)), col, shade, o.soft, S); });
    });
  }

  function dots(E) {
    var ctx = E.ctx, S = E.S, r = E.r, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, E.w, E.h);
    var n = 30 + Math.round(o.density * 420);
    for (var i = 0; i < n; i++) {
      var x = r() * E.w, y = r() * E.h, q = r();
      var rad = (3 + o.scale * 36) * S * (0.3 + q * q * 1.8), col = ac[Math.floor(r() * ac.length)], ring = r() < 0.18;
      wrap(E, x, y, rad, function (X, Y) {
        ctx.beginPath(); ctx.arc(X, Y, rad, 0, Math.PI * 2);
        if (ring) { ctx.strokeStyle = col; ctx.lineWidth = rad * 0.35; ctx.stroke(); }
        else { ctx.fillStyle = col; ctx.fill(); }
      });
    }
  }

  function polka(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var sp = (24 + (1 - o.density) * 140) * S;
    var cols = Math.max(1, Math.round(w / sp)), rows = Math.max(2, Math.round(h / sp));
    if (rows % 2) rows++;
    var sx = w / cols, sy = h / rows, rad = Math.min(sx, sy) * (0.1 + o.scale * 0.32);
    var multi = E.r() < 0.5;
    for (var j = -1; j <= rows; j++) for (var i = -1; i <= cols; i++) {
      var x = (i + (j % 2 ? 0.5 : 0)) * sx + sx / 2, y = j * sy + sy / 2;
      var jj = ((j % rows) + rows) % rows;
      ctx.fillStyle = multi ? ac[((i + jj) % ac.length + ac.length) % ac.length] : ac[0];
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
  }

  function stripes(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    var angs = E.o.tile ? [0, 90] : [-45, 45, 0, 90, -30, 30];
    var ang = angs[Math.floor(r() * angs.length)] * Math.PI / 180;
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var L = Math.sqrt(w * w + h * h), base = (8 + o.scale * 70) * S;
    // 1周ぶんの しま（色と太さ）
    var unit = [], k = 2 + Math.round(o.density * 5), total = 0, i;
    for (i = 0; i < k; i++) { var bw = base * (0.4 + r() * 1.6); unit.push([bw, i % 2 ? p[0] : p[1 + Math.floor(r() * (p.length - 1))]]); total += bw; }
    if (E.o.tile) { // 幅で割り切れるように
      var span = Math.abs(Math.cos(ang)) > 0.5 ? h : w, reps = Math.max(1, Math.round(span / total)), f = span / reps / total;
      unit.forEach(function (u) { u[0] *= f; }); total *= f;
    }
    ctx.save();
    if (E.o.tile) { // 0度は横じま、90度は たてじま。0から はじめて ちょうど割り切る
      if (Math.abs(Math.cos(ang)) < 0.5) { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); }
      for (var y = 0, end = (Math.abs(Math.cos(ang)) > 0.5 ? h : w) - 0.5; y < end; )
        for (i = 0; i < unit.length; i++) { ctx.fillStyle = unit[i][1]; ctx.fillRect(-2, y, L + 4, unit[i][0] + 0.5); y += unit[i][0]; }
    } else {
      ctx.translate(w / 2, h / 2); ctx.rotate(ang);
      for (var y2 = -L; y2 < L; )
        for (i = 0; i < unit.length; i++) { ctx.fillStyle = unit[i][1]; ctx.fillRect(-L, y2, 2 * L, unit[i][0] + 0.5); y2 += unit[i][0]; }
    }
    ctx.restore();
  }

  function geometric(E) {
    var ctx = E.ctx, S = E.S, r = E.r, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, E.w, E.h);
    var n = 18 + Math.round(o.density * 130), kinds = ['circle', 'ring', 'tri', 'square', 'plus', 'zig', 'half', 'line', 'dots3'];
    for (var i = 0; i < n; i++) {
      var x = r() * E.w, y = r() * E.h, s = (8 + o.scale * 55) * S * (0.6 + r() * 0.9);
      var kind = kinds[Math.floor(r() * kinds.length)], rot = r() * Math.PI * 2, col = ac[Math.floor(r() * ac.length)];
      (function (kind, s, rot, col) {
        wrap(E, x, y, s * 1.6, function (X, Y) {
          ctx.save(); ctx.translate(X, Y); ctx.rotate(rot);
          ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = s * 0.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath();
          if (kind === 'circle') { ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2); ctx.fill(); }
          else if (kind === 'ring') { ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2); ctx.stroke(); }
          else if (kind === 'tri') { ctx.moveTo(0, -s * 0.7); ctx.lineTo(s * 0.65, s * 0.45); ctx.lineTo(-s * 0.65, s * 0.45); ctx.closePath(); ctx.fill(); }
          else if (kind === 'square') { ctx.rect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9); ctx.stroke(); }
          else if (kind === 'plus') { ctx.moveTo(-s * 0.55, 0); ctx.lineTo(s * 0.55, 0); ctx.moveTo(0, -s * 0.55); ctx.lineTo(0, s * 0.55); ctx.stroke(); }
          else if (kind === 'zig') { ctx.moveTo(-s, 0); for (var z = 1; z <= 6; z++) ctx.lineTo(-s + z * s / 3, z % 2 ? -s * 0.3 : s * 0.3); ctx.stroke(); }
          else if (kind === 'half') { ctx.arc(0, 0, s * 0.7, 0, Math.PI); ctx.closePath(); ctx.fill(); }
          else if (kind === 'line') { ctx.moveTo(-s * 0.8, 0); ctx.lineTo(s * 0.8, 0); ctx.stroke(); }
          else { for (var d = -1; d <= 1; d++) { ctx.moveTo(d * s * 0.5 + s * 0.14, 0); ctx.arc(d * s * 0.5, 0, s * 0.14, 0, Math.PI * 2); } ctx.fill(); }
          ctx.restore();
        });
      })(kind, s, rot, col);
    }
  }

  // 両はしが同じ高さになる でこぼこ（タイルでもつながる）
  function ridge(r, n, rough) {
    var N = 1 << n, a = new Array(N + 1), step, i, amp = 1;
    a[0] = a[N] = 0;
    for (step = N; step > 1; step >>= 1) {
      for (i = step / 2; i < N; i += step) a[i] = (a[i - step / 2] + a[i + step / 2]) / 2 + (r() * 2 - 1) * amp;
      amp *= rough;
    }
    return a;
  }

  function mountains(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    var sp = sortByLum(p), near = sp[0], skyTop = sp[Math.max(1, sp.length - 3)] || p[1], horizon = sp[sp.length - 1];
    vgrad(E, skyTop, horizon);
    // 太陽（または月）
    var sx = w * (0.15 + r() * 0.7), sy = h * (0.18 + r() * 0.25), sr = (25 + o.scale * 70) * S;
    var sunCol = mix(horizon, '#ffffff', 0.55);
    var g = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 4);
    g.addColorStop(0, rgba(sunCol, 0.55)); g.addColorStop(1, rgba(sunCol, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = sunCol; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    var n = 3 + Math.round(o.density * 4);
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? 1 : i / (n - 1), base = h * (0.42 + 0.48 * t);
      var col = mix(near, horizon, 0.78 * (1 - t));
      var hts = ridge(r, 8, 0.52 + 0.08 * (1 - o.soft)), amp = h * (0.07 + 0.1 * (1 - t)) * (0.6 + o.scale * 0.8);
      var mx = Math.max.apply(null, hts.map(Math.abs)) || 1;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (var k = 0; k < hts.length; k++) ctx.lineTo(k / (hts.length - 1) * w, base - hts[k] / mx * amp);
      ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      if (i < n - 1) { // もや
        var mg = ctx.createLinearGradient(0, base - amp * 0.2, 0, base + h * 0.12);
        mg.addColorStop(0, rgba(horizon, 0)); mg.addColorStop(1, rgba(horizon, 0.45 * o.soft + 0.1));
        ctx.fillStyle = mg; ctx.fillRect(0, base - amp * 0.2, w, h * 0.14 + amp * 0.2);
      }
    }
  }

  function stars(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    var sp = sortByLum(p), bg = mix(sp[0], '#000000', lum(sp[0]) > 0.3 ? 0.7 : 0.25);
    vgrad(E, bg, mix(sp[1] || bg, bg, 0.45));
    var tints = sp.slice(2);
    if (o.density > 0.25) { // 天の川
      var a = -0.5 + r(), cx = w / 2, cy = h / 2, ux = Math.cos(a), uy = Math.sin(a), L = Math.sqrt(w * w + h * h);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      var bg2 = ctx.createLinearGradient(0, -h * 0.25, 0, h * 0.25);
      var mc = tints[0] || '#a0b0ff';
      bg2.addColorStop(0, rgba(mc, 0)); bg2.addColorStop(0.5, rgba(mc, 0.18 * o.density)); bg2.addColorStop(1, rgba(mc, 0));
      ctx.fillStyle = bg2; ctx.fillRect(-L, -h * 0.25, 2 * L, h * 0.5); ctx.restore();
      var m = Math.round(800 * o.density);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (var i = 0; i < m; i++) {
        var d = (r() - 0.5) * L, off = (r() + r() + r() - 1.5) * h * 0.12;
        var x = cx + ux * d - uy * off, y = cy + uy * d + ux * off;
        ctx.fillRect(x, y, 1.1 * S, 1.1 * S);
      }
    }
    var n = 150 + Math.round(o.density * 1100);
    for (var j = 0; j < n; j++) {
      var X = r() * w, Y = r() * h, q = r(), rad = (0.4 + q * q * q * 2.2) * S * (0.6 + o.scale), col = tints.length && r() < 0.3 ? mix('#ffffff', tints[Math.floor(r() * tints.length)], 0.5) : '#ffffff';
      var bright = r() < 0.035;
      (function (rad, col, bright) {
        wrap(E, X, Y, rad * 8, function (x, y) {
          if (bright) {
            var gg = ctx.createRadialGradient(x, y, 0, x, y, rad * 7);
            gg.addColorStop(0, rgba(col, 0.6)); gg.addColorStop(1, rgba(col, 0));
            ctx.fillStyle = gg; ctx.fillRect(x - rad * 7, y - rad * 7, rad * 14, rad * 14);
            ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = rad * 0.35; ctx.beginPath();
            ctx.moveTo(x - rad * 6, y); ctx.lineTo(x + rad * 6, y); ctx.moveTo(x, y - rad * 6); ctx.lineTo(x, y + rad * 6); ctx.stroke();
          }
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
        });
      })(rad, col, bright);
    }
    if (r() < 0.6 && !o.tile) { // 三日月
      var mx = w * (0.15 + r() * 0.7), my = h * (0.15 + r() * 0.35), mr = (20 + o.scale * 50) * S;
      var gm = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.5);
      gm.addColorStop(0, 'rgba(255,250,220,0.25)'); gm.addColorStop(1, 'rgba(255,250,220,0)');
      ctx.fillStyle = gm; ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
      crescent(ctx, mx, my, mr, '#fff6d8');
    }
  }

  function bokeh(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    var sp = sortByLum(p), bg = mix(sp[0], '#000000', lum(sp[0]) > 0.3 ? 0.75 : 0.35);
    vgrad(E, bg, mix(sp[1] || bg, bg, 0.6));
    var ac = sp.slice(1), n = 14 + Math.round(o.density * 70);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (var i = 0; i < n; i++) {
      var x = r() * w, y = r() * h, rad = (8 + o.scale * 90) * S * (0.35 + r() * 0.9), col = ac[Math.floor(r() * ac.length)], al = 0.15 + r() * 0.35;
      (function (rad, col, al) {
        wrap(E, x, y, rad, function (X, Y) {
          var g = ctx.createRadialGradient(X, Y, 0, X, Y, rad);
          var edge = 1 - 0.25 * o.soft;
          g.addColorStop(0, rgba(col, al * 0.7)); g.addColorStop(edge * 0.85, rgba(col, al * 0.8));
          g.addColorStop(edge, rgba(col, al * (1.2 - o.soft * 0.6))); g.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, rad, 0, Math.PI * 2); ctx.fill();
        });
      })(rad, col, al);
    }
    ctx.restore();
  }

  function blobs(E) {
    var ctx = E.ctx, w = E.w, h = E.h, r = E.r, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var k = 3 + Math.round(o.density * 6), D = Math.sqrt(w * w + h * h);
    for (var i = 0; i < k; i++) {
      var x = r() * w, y = r() * h, rad = D * (0.18 + o.scale * 0.4) * (0.6 + r() * 0.6), col = ac[i % ac.length];
      var g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(col, 0.95)); g.addColorStop(0.35 + 0.4 * (1 - o.soft), rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
  }

  // ---- そら（時刻と天気で変わる空と景色） ----
  var SKY_KEYS = [ // 時刻, 上の色, 地平線の色, 明るさ
    [0, '#070b24', '#1a2148', 0.08], [4.5, '#0d1333', '#2a2c58', 0.1], [5.4, '#232a5c', '#7b5a86', 0.22],
    [6.2, '#4a69a8', '#f7b27a', 0.5], [7.5, '#5b9ad8', '#f4dcb6', 0.8], [10, '#3d8be0', '#bfe1f8', 1],
    [15.5, '#4089dc', '#c6e3f6', 1], [17.2, '#4d7fc0', '#f2cf9c', 0.85], [18.3, '#3d4c8c', '#f08758', 0.6],
    [19.2, '#272c60', '#9c5579', 0.32], [20.3, '#0f1538', '#2c2d5c', 0.12], [24, '#070b24', '#1a2148', 0.08]
  ];
  function skyAt(hour) {
    hour = ((hour % 24) + 24) % 24;
    for (var i = 0; i < SKY_KEYS.length - 1; i++) {
      var a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
      if (hour >= a[0] && hour <= b[0]) {
        var t = (hour - a[0]) / (b[0] - a[0] || 1);
        return { top: mix(a[1], b[1], t), bottom: mix(a[2], b[2], t), light: a[3] + (b[3] - a[3]) * t };
      }
    }
    return { top: SKY_KEYS[0][1], bottom: SKY_KEYS[0][2], light: 0.08 };
  }
  var WEATHER = { // 灰色にする量, 雲の数, 雲の暗さ
    clear: [0, 3, 0], cloudy: [0.5, 14, 0.25], rain: [0.7, 18, 0.5], snow: [0.55, 12, 0.1], fog: [0.65, 6, 0.15], storm: [0.85, 20, 0.7]
  };

  // 季節: o.season が 'auto' なら月から（3〜5月 はる、6〜8月 なつ、9〜11月 あき、ほか ふゆ）。指定がなければ季節の飾りなし
  function seasonOf(o) {
    var s = o.season || 'none';
    if (s !== 'auto') return s;
    var m = o.month != null ? o.month : new Date().getMonth();
    return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
  }
  var TREE = { none: '#2f6a3a', spring: '#f2a7bf', summer: '#2f7a3a', autumn: '#d9772f', winter: '#e9eef4' };

  // 空の雲（下が平らで、上がふくらみ、上から光が当たる）
  function skyCloud(ctx, cx, cy, size, rr, col, top, soft, S) {
    var k = 4 + Math.floor(rr() * 4), puffs = [], base = cy + size * 0.35, x0 = cx - size * 1.25, x1 = cx + size * 1.25, j;
    for (j = 0; j < k; j++) {
      var u = j / (k - 1), arc = Math.sin(u * Math.PI), pr = size * (0.26 + 0.42 * arc) * (0.82 + rr() * 0.3);
      puffs.push([x0 + size * 0.3 + u * (x1 - x0 - size * 0.6), base - pr - arc * size * 0.12 * rr(), pr]);
    }
    var mid = puffs[Math.floor(k / 2)];
    puffs.push([mid[0] + (rr() - 0.5) * size * 0.5, mid[1] - mid[2] * (0.35 + rr() * 0.25), mid[2] * (0.55 + rr() * 0.2)]);
    var hi = mix(col, '#ffffff', 0.55), shade = mix(col, top, 0.35);
    function shape(scale, dy) {
      ctx.beginPath();
      puffs.forEach(function (q) { var r2 = q[2] * scale; ctx.moveTo(q[0] + r2, q[1] + dy); ctx.arc(q[0], q[1] + dy, r2, 0, Math.PI * 2); });
    }
    ctx.save();
    var g = ctx.createLinearGradient(0, base - size * 1.15, 0, base);
    g.addColorStop(0, hi); g.addColorStop(0.55, col); g.addColorStop(1, shade);
    ctx.shadowColor = rgba(col, 0.55); ctx.shadowBlur = size * 0.22 * soft + 2 * S;
    shape(1, 0); ctx.rect(x0 + size * 0.3, base - size * 0.28, x1 - x0 - size * 0.6, size * 0.28);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    shape(0.62, -size * 0.12); ctx.fillStyle = rgba(hi, 0.35); ctx.fill();
  }

  function sky(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, o = E.o, layer = o.layer || 'all';
    var hour = o.hour == null ? 12 : o.hour, wt = WEATHER[o.weather] || WEATHER.clear, k = skyAt(hour), season = seasonOf(o);
    var gray = k.light > 0.4 ? '#9aa3ae' : '#2a2e38';
    if (o.weather === 'snow') gray = k.light > 0.4 ? '#c7cfd8' : '#3a4050';
    var top = mix(k.top, gray, wt[0]), bot = mix(k.bottom, gray, wt[0] * 0.8);
    var horizonY = h * 0.72, back = layer === 'all' || layer === 'back';
    if (back) vgrad(E, top, bot);
    // 星
    var night = clamp((0.35 - k.light) / 0.27, 0, 1) * (1 - wt[0]);
    if (back && night > 0.02) {
      var sr = rng(E.seed + 7);
      for (var i = 0; i < 350; i++) {
        var x = sr() * w, y = sr() * horizonY, q = sr();
        ctx.fillStyle = 'rgba(255,255,255,' + (night * (0.3 + q * 0.7)) + ')';
        var s = (0.5 + q * q * 1.8) * S; ctx.fillRect(x, y, s, s);
      }
    }
    // 夏の夜の花火
    if (back && season === 'summer' && night > 0.5 && wt[0] < 0.6) {
      var fr = rng(E.seed + 21), fc = ['#ff6b6b', '#ffd166', '#7bdff2', '#cdb4db', '#b9fbc0'];
      for (var f = 0; f < 3; f++) {
        var fx = w * (f % 2 ? 0.72 + fr() * 0.2 : 0.08 + fr() * 0.2), fy = h * (0.1 + fr() * 0.3), fR = (45 + fr() * 60) * S, c1 = fc[(f + Math.floor(fr() * 5)) % fc.length];
        var gg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fR * 1.4);
        gg.addColorStop(0, rgba(c1, 0.25)); gg.addColorStop(1, rgba(c1, 0));
        ctx.fillStyle = gg; ctx.fillRect(fx - fR * 1.5, fy - fR * 1.5, fR * 3, fR * 3);
        ctx.fillStyle = c1;
        for (var ray = 0; ray < 36; ray++) {
          var an = ray / 36 * Math.PI * 2;
          for (var dd = 0.35; dd <= 1; dd += 0.16) { ctx.beginPath(); ctx.arc(fx + Math.cos(an) * fR * dd, fy + Math.sin(an) * fR * dd + dd * dd * 8 * S, (1 + dd * 1.6) * S, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }
    // 太陽・月
    function body(t, isSun, draw) {
      var x = w * (0.08 + 0.84 * t), y = horizonY - Math.sin(Math.PI * t) * h * 0.58;
      var rad = (isSun ? 34 : 26) * S, warm = isSun ? clamp(1 - Math.sin(Math.PI * t) * 2.2, 0, 1) : 0;
      var col = isSun ? mix('#fff6d6', '#ff9a4d', warm) : '#f4f1e2';
      if (draw) {
        var vis = 1 - wt[0] * 0.85;
        var g = ctx.createRadialGradient(x, y, rad * 0.5, x, y, rad * (isSun ? 7 : 4));
        g.addColorStop(0, rgba(col, (isSun ? 0.55 : 0.25) * vis)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.fillRect(x - rad * 8, y - rad * 8, rad * 16, rad * 16);
        ctx.fillStyle = rgba(col, Math.max(0.15, vis)); ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      }
      return { x: x, y: y, col: col };
    }
    var sunT = (hour - 5.8) / 13, light = null;
    if (sunT > -0.02 && sunT < 1.02) light = body(clamp(sunT, 0, 1), true, back);
    var moonH = (hour + 24 - 18.5) % 24, moonT = moonH / 11;
    if (moonT >= 0 && moonT <= 1 && (sunT < 0 || sunT > 1)) body(moonT, false, back);
    // 雲（layer:'clouds' のときは よこに つなぎ目なし。そらタブで ゆっくり流すため）
    if (layer === 'all' || layer === 'clouds') {
      var cr = rng(E.seed * 13 + 3), cn = wt[1] + Math.floor(cr() * 3), cloudBase = mix('#ffffff', bot, 0.25 + 0.4 * (1 - k.light));
      cloudBase = mix(cloudBase, '#5d636e', wt[2] * k.light + (1 - k.light) * 0.6);
      var cs = [];
      for (var c = 0; c < cn; c++) {
        var q2 = { x: cr() * w, y: h * (0.1 + cr() * 0.46), s: (38 + cr() * 105) * S, rr: cr() };
        if (o.calm && Math.abs(q2.x - w / 2) < w * 0.24 + q2.s * 1.2 && q2.y > h * 0.12 && q2.y < h * 0.66) { // 時計のまわりは あける
          q2.s = Math.min(q2.s, w * 0.08); q2.x = q2.x < w / 2 ? Math.min(w * (0.02 + cr() * 0.2), w * 0.26 - q2.s * 1.2) : Math.max(w * (0.78 + cr() * 0.2), w * 0.74 + q2.s * 1.2);
        }
        cs.push(q2);
      }
      cs.sort(function (a, b) { return a.s - b.s; });
      cs.forEach(function (q) {
        var col = mix(cloudBase, top, 0.3 * (1 - q.s / (145 * S)));
        if (light && k.light < 0.85) col = mix(col, light.col, 0.3 * (1 - k.light));
        var xs = [q.x];
        if (layer === 'clouds') { if (q.x - q.s * 1.5 < 0) xs.push(q.x + w); if (q.x + q.s * 1.5 > w) xs.push(q.x - w); }
        xs.forEach(function (x) { skyCloud(ctx, x, q.y, q.s, rng(Math.floor(q.rr * 1e9)), col, top, 0.6, S); });
      });
    }
    if (layer === 'all' || layer === 'front') {
      drawLand(E, o.land || 'mountains', horizonY, k, top, bot, light, season);
      if (season === 'spring' && o.land !== 'none') { // はなびら
        var pr = rng(E.seed + 33);
        for (var pt = 0; pt < 60; pt++) {
          ctx.save(); ctx.translate(pr() * w, pr() * h); ctx.rotate(pr() * 6.28); ctx.scale(1, 0.55);
          ctx.fillStyle = rgba(mix('#ffc7d6', bot, 0.15 * (1 - k.light)), 0.85); ctx.beginPath(); ctx.arc(0, 0, (3 + pr() * 4) * S, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
      }
      if (o.weather === 'fog') {
        var fg = ctx.createLinearGradient(0, h * 0.3, 0, h);
        fg.addColorStop(0, rgba(bot, 0)); fg.addColorStop(0.5, rgba(mix(bot, '#ffffff', 0.3), 0.75)); fg.addColorStop(1, rgba(mix(bot, '#ffffff', 0.3), 0.55));
        ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
      }
    }
  }

  function drawLand(E, land, hy, k, top, bot, light, season) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, o = E.o, lr = rng(E.seed * 31 + 5);
    var dim = 0.25 + 0.75 * k.light, snowy = o.weather === 'snow' || season === 'winter' && land === 'snowland', dark = k.light < 0.45;
    var treeCol = snowy ? TREE.winter : TREE[season] || TREE.none;
    function shade(c) { return mix(mix('#0b0f1c', c, dim), bot, 0.12); }
    function curve(base, a1, f1, p1, f2, p2) { return function (x) { var u = x / w * Math.PI * 2; return base - a1 * Math.sin(f1 * u + p1) - a1 * 0.3 * Math.sin(f2 * u + p2); }; }
    function fillCurve(fn, col) { ctx.beginPath(); ctx.moveTo(0, h); for (var x = 0; x <= w + 1; x += w / 200) ctx.lineTo(x, fn(x)); ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
    function pine(x, y, s, col, cap) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - s * 2.3); ctx.lineTo(x + s * 0.85, y + 2 * S); ctx.lineTo(x - s * 0.85, y + 2 * S); ctx.closePath(); ctx.fill();
      if (cap) { ctx.fillStyle = cap; ctx.beginPath(); ctx.moveTo(x, y - s * 2.3); ctx.lineTo(x + s * 0.35, y - s * 1.35); ctx.lineTo(x - s * 0.35, y - s * 1.35); ctx.closePath(); ctx.fill(); }
    }
    function roundTree(x, y, s, col) {
      ctx.fillStyle = shade('#4a3a2c'); ctx.fillRect(x - s * 0.12, y - s * 0.9, s * 0.24, s * 0.95);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - s * 1.2, s * 0.75, 0, Math.PI * 2); ctx.arc(x - s * 0.45, y - s * 0.95, s * 0.5, 0, Math.PI * 2); ctx.arc(x + s * 0.45, y - s * 0.95, s * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    function window_(x, y, ww, hh) { ctx.fillStyle = 'rgba(255,214,140,' + (0.55 + lr() * 0.45) + ')'; ctx.fillRect(x, y, ww, hh); }
    function seaFn() {
      var sea = ctx.createLinearGradient(0, hy, 0, h);
      sea.addColorStop(0, mix(bot, '#1d4f73', 0.45)); sea.addColorStop(1, shade('#123a59'));
      ctx.fillStyle = sea; ctx.fillRect(0, hy, w, h - hy);
      ctx.strokeStyle = rgba(mix(bot, '#ffffff', 0.4), 0.35); ctx.lineWidth = 1.5 * S;
      for (var i = 0; i < 46; i++) {
        var y = hy + Math.pow(lr(), 1.6) * (h - hy), len = (20 + lr() * 60) * S * (1 + (y - hy) / (h - hy) * 2), x = lr() * w;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y - 2 * S, x + len, y); ctx.stroke();
      }
      if (light) { // 光の道
        var g = ctx.createLinearGradient(0, hy, 0, h);
        g.addColorStop(0, rgba(light.col, 0.6)); g.addColorStop(1, rgba(light.col, 0));
        ctx.fillStyle = g;
        for (var j = 0; j < 26; j++) { var yy = hy + j * (h - hy) / 26, ww = (10 + j * 6) * S * (0.5 + lr()); ctx.fillRect(light.x - ww / 2, yy, ww, 2 * S); }
      }
    }
    if (land === 'none') return;
    if (land === 'sea' || land === 'island') {
      if (land === 'sea') { // 遠くの島
        var ix = lr() * w, iw = (120 + lr() * 200) * S;
        ctx.fillStyle = mix(shade('#3d5a6a'), bot, 0.55); ctx.beginPath(); ctx.moveTo(ix - iw, hy + 1);
        ctx.quadraticCurveTo(ix - iw * 0.4, hy - 26 * S, ix, hy - 30 * S); ctx.quadraticCurveTo(ix + iw * 0.5, hy - 22 * S, ix + iw, hy + 1); ctx.closePath(); ctx.fill();
      }
      seaFn();
      if (land === 'island') { // 南の島とヤシの木
        var cx = w * (0.25 + lr() * 0.5), rw = Math.min(w * 0.32, 420 * S), cy = hy + (h - hy) * 0.45;
        ctx.fillStyle = shade('#e8d3a2'); ctx.beginPath(); ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.22); ctx.arc(0, 0, rw, Math.PI, 0); ctx.restore(); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade('#5d9a4a'); ctx.beginPath(); ctx.save(); ctx.translate(cx, cy - rw * 0.04); ctx.scale(1, 0.2); ctx.arc(0, 0, rw * 0.7, Math.PI, 0); ctx.restore(); ctx.closePath(); ctx.fill();
        for (var pT = 0; pT < 3; pT++) {
          var px = cx + (pT - 1) * rw * 0.35 + (lr() - 0.5) * rw * 0.1, py = cy - rw * 0.1, ph = (90 + lr() * 60) * S, lean = (lr() - 0.5) * 50 * S;
          ctx.strokeStyle = shade('#6b4a2e'); ctx.lineWidth = 7 * S; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + lean * 0.2, py - ph * 0.6, px + lean, py - ph); ctx.stroke();
          ctx.strokeStyle = shade('#2f7a3a'); ctx.lineWidth = 6 * S;
          for (var fr = 0; fr < 7; fr++) {
            var an = -Math.PI + fr / 6 * Math.PI, L = (38 + lr() * 18) * S, tx = px + lean, ty = py - ph;
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(an) * L * 0.6, ty + Math.sin(an) * L * 0.6 - 12 * S, tx + Math.cos(an) * L, ty + Math.abs(Math.sin(an)) * -L * 0.25 + 14 * S); ctx.stroke();
          }
        }
      }
      return;
    }
    if (land === 'city') {
      var far = mix(shade('#56657f'), bot, 0.45), x0;
      ctx.fillStyle = far;
      for (x0 = 0; x0 < w; ) { var bw = (22 + lr() * 46) * S, bh = (40 + lr() * 110) * S; ctx.fillRect(x0, hy - bh * 0.75, bw - 2 * S, h); if (lr() < 0.2) ctx.fillRect(x0 + bw * 0.45, hy - bh * 0.75 - 18 * S, 2 * S, 18 * S); x0 += bw; }
      var near = shade('#2a3346'), side = shade('#1f2737');
      for (var x1 = 0; x1 < w; ) {
        var bw2 = (40 + lr() * 75) * S, bh2 = (40 + lr() * 120) * S, by = hy - bh2 + 50 * S, kind = lr();
        ctx.fillStyle = near; ctx.fillRect(x1, by, bw2 - 3 * S, h - by);
        ctx.fillStyle = side; ctx.fillRect(x1 + (bw2 - 3 * S) * 0.72, by, (bw2 - 3 * S) * 0.28, h - by);
        ctx.fillStyle = near;
        if (kind < 0.25) { ctx.fillRect(x1 + bw2 * 0.2, by - 14 * S, bw2 * 0.45, 14 * S); } // 段
        else if (kind < 0.4) { ctx.beginPath(); ctx.moveTo(x1, by); ctx.lineTo(x1 + (bw2 - 3 * S) / 2, by - 20 * S); ctx.lineTo(x1 + bw2 - 3 * S, by); ctx.fill(); } // 三角屋根
        else if (kind < 0.55) { ctx.fillRect(x1 + bw2 * 0.5, by - 28 * S, 2.5 * S, 28 * S); } // アンテナ
        for (var wy = by + 9 * S; wy < h; wy += 13 * S) for (var wx = x1 + 6 * S; wx < x1 + bw2 - 10 * S; wx += 11 * S) {
          if (dark) { if (lr() < 0.35) window_(wx, wy, 5 * S, 6 * S); }
          else if (lr() < 0.7) { ctx.fillStyle = rgba(mix(bot, '#ffffff', 0.3), 0.16); ctx.fillRect(wx, wy, 5 * S, 6 * S); }
        }
        x1 += bw2;
      }
      return;
    }
    if (land === 'desert') {
      for (var dl = 0; dl < 3; dl++) {
        var fnD = curve(hy + dl * 45 * S, (14 + lr() * 18) * S, 1 + Math.floor(lr() * 2), lr() * 7, 2 + Math.floor(lr() * 3), lr() * 7);
        fillCurve(fnD, shade(mix('#e2b46b', bot, 0.45 - dl * 0.2)));
        if (dl === 2) for (var cc = 0; cc < 4; cc++) { // サボテン
          var cxx = lr() * w, cyy = fnD(cxx) + 6 * S, ch = (30 + lr() * 30) * S;
          ctx.strokeStyle = shade('#3f6a3a'); ctx.lineCap = 'round'; ctx.lineWidth = 9 * S;
          ctx.beginPath(); ctx.moveTo(cxx, cyy); ctx.lineTo(cxx, cyy - ch);
          ctx.moveTo(cxx, cyy - ch * 0.5); ctx.lineTo(cxx - 12 * S, cyy - ch * 0.5); ctx.lineTo(cxx - 12 * S, cyy - ch * 0.75);
          ctx.moveTo(cxx, cyy - ch * 0.6); ctx.lineTo(cxx + 11 * S, cyy - ch * 0.6); ctx.lineTo(cxx + 11 * S, cyy - ch * 0.85); ctx.stroke();
        }
      }
      return;
    }
    if (land === 'snowland') { // 雪国の村
      for (var sl = 0; sl < 3; sl++) {
        var fnS = curve(hy + sl * 38 * S, (12 + lr() * 20) * S, 1 + Math.floor(lr() * 3), lr() * 7, 3, lr() * 7);
        fillCurve(fnS, shade(mix('#eef3f8', bot, 0.4 - sl * 0.18)));
        if (sl === 1) for (var tt = 0; tt < 16; tt++) { var tx2 = lr() * w; pine(tx2, fnS(tx2) + 4 * S, (9 + lr() * 9) * S, shade('#2c4a3e'), shade('#f4f7fb')); }
        if (sl === 2) for (var hs = 0; hs < 4; hs++) {
          var hx = w * (0.1 + hs * 0.22 + lr() * 0.08), hb = fnS(hx) + 8 * S, hw = (34 + lr() * 18) * S, hh = hw * 0.6;
          ctx.fillStyle = shade('#7a5a44'); ctx.fillRect(hx - hw / 2, hb - hh, hw, hh);
          ctx.fillStyle = shade('#f5f8fc'); ctx.beginPath(); ctx.moveTo(hx - hw * 0.65, hb - hh); ctx.lineTo(hx, hb - hh - hw * 0.5); ctx.lineTo(hx + hw * 0.65, hb - hh); ctx.closePath(); ctx.fill();
          if (dark) window_(hx - hw * 0.15, hb - hh * 0.7, hw * 0.3, hh * 0.35);
          else { ctx.fillStyle = shade('#a8c0d6'); ctx.fillRect(hx - hw * 0.15, hb - hh * 0.7, hw * 0.3, hh * 0.35); }
        }
      }
      return;
    }
    if (land === 'hills') {
      for (var hl = 0; hl < 3; hl++) {
        var fnH = curve(hy + hl * 40 * S, (20 + lr() * 25) * S, 1 + Math.floor(lr() * 3), lr() * 7, 3 + Math.floor(lr() * 3), lr() * 7);
        var grass = snowy ? '#e8eef5' : season === 'autumn' ? '#9a9a4a' : '#5f9a4f';
        fillCurve(fnH, shade(mix(grass, bot, 0.45 - hl * 0.2)));
        if (hl === 2) for (var t = 0; t < 14; t++) {
          var tx = lr() * w, ty = fnH(tx), ts = (10 + lr() * 14) * S;
          if (lr() < 0.5) pine(tx, ty, ts, shade(snowy ? '#9fb2bf' : '#2f6a3a'), snowy ? shade('#f4f7fb') : null);
          else roundTree(tx, ty + 2 * S, ts, shade(treeCol));
        }
      }
      return;
    }
    // mountains
    for (var m = 0; m < 3; m++) {
      var base2 = hy + m * 45 * S, hts = ridge(lr, 7, 0.5), mx = Math.max.apply(null, hts.map(Math.abs)) || 1;
      var amp = (h * 0.16) * (1 - m * 0.25), col2 = shade(mix(snowy ? '#dfe7ef' : '#3f6a5a', bot, 0.55 - m * 0.25));
      var pts = hts.map(function (v, q) { return [q / (hts.length - 1) * w, base2 - (v / mx + 0.4) * amp * 0.75]; });
      ctx.beginPath(); ctx.moveTo(0, h); pts.forEach(function (pp) { ctx.lineTo(pp[0], pp[1]); }); ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = col2; ctx.fill();
      if (m === 0 && (season === 'winter' || season === 'spring' || snowy)) { // 雪の帽子
        var minY = Math.min.apply(null, pts.map(function (pp) { return pp[1]; })), thr = minY + amp * 0.22;
        ctx.beginPath(); pts.forEach(function (pp, n) { var y = Math.min(pp[1], thr); if (n) ctx.lineTo(pp[0], y); else ctx.moveTo(pp[0], y); });
        for (var pb = pts.length - 1; pb >= 0; pb--) { var yt = Math.min(pts[pb][1], thr); ctx.lineTo(pts[pb][0], Math.max(yt, Math.min(thr, pts[pb][1] + amp * 0.12 * (0.6 + 0.4 * Math.sin(pb * 1.7))))); }
        ctx.closePath();
        ctx.fillStyle = shade(mix('#f6f8fb', bot, 0.3)); ctx.fill();
      }
      if (m === 2) for (var tr2 = 0; tr2 < 26; tr2++) {
        var q3 = Math.floor(lr() * pts.length), p3 = pts[q3];
        pine(p3[0], p3[1] + 6 * S, (7 + lr() * 8) * S, shade(season === 'autumn' && lr() < 0.5 ? TREE.autumn : snowy ? '#9fb2bf' : '#2e5446'), snowy ? shade('#f4f7fb') : null);
      }
    }
  }

  // 粒（フィルムのざらざら）
  function grain(E) {
    if (!(E.o.grain > 0)) return;
    var ctx = E.ctx, img;
    try { img = ctx.getImageData(0, 0, E.w, E.h); } catch (e) { return; }
    var d = img.data, amt = E.o.grain * 50, a = 12345;
    for (var i = 0; i < d.length; i += 4) {
      a = (a * 1103515245 + 12345) & 0x7fffffff;
      var n = ((a >> 8) / 8388608 - 0.5) * amt;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
  }

  var TYPES = [
    { id: 'waves', ja: 'なみ', en: 'Waves', fn: waves, tile: 'x', pal: 'umi' },
    { id: 'clouds', ja: 'くも', en: 'Clouds', fn: clouds, tile: 'xy', pal: 'pastel' },
    { id: 'mountains', ja: 'やまなみ', en: 'Mountains', fn: mountains, tile: 'x', pal: 'yuyake' },
    { id: 'stars', ja: 'ほしぞら', en: 'Starry sky', fn: stars, tile: 'xy', pal: 'yozora' },
    { id: 'blobs', ja: 'グラデーション', en: 'Gradient', fn: blobs, tile: '', pal: 'sakura' },
    { id: 'bokeh', ja: 'ひかりの つぶ', en: 'Bokeh', fn: bokeh, tile: 'xy', pal: 'neon' },
    { id: 'dots', ja: 'つぶつぶ', en: 'Confetti', fn: dots, tile: 'xy', pal: 'vivid' },
    { id: 'polka', ja: 'みずたま', en: 'Polka dots', fn: polka, tile: 'xy', pal: 'kohaku' },
    { id: 'stripes', ja: 'しましま', en: 'Stripes', fn: stripes, tile: 'xy', pal: 'mint' },
    { id: 'geometric', ja: 'かたち', en: 'Shapes', fn: geometric, tile: 'xy', pal: 'vivid' },
    { id: 'sky', ja: 'そらと けしき', en: 'Sky & scenery', fn: sky, tile: '', pal: null },
    { id: 'seigaiha', ja: '青海波', en: 'Seigaiha waves', fn: seigaiha, tile: 'xy', pal: 'ai', wa: true },
    { id: 'asanoha', ja: '麻の葉', en: 'Asanoha leaves', fn: asanoha, tile: 'xy', pal: 'ai', wa: true },
    { id: 'shippo', ja: '七宝', en: 'Shippo circles', fn: shippo, tile: 'xy', pal: 'hajimaru', wa: true },
    { id: 'ichimatsu', ja: '市松', en: 'Ichimatsu checks', fn: ichimatsu, tile: 'xy', pal: 'beni', wa: true },
    { id: 'yagasuri', ja: '矢絣', en: 'Yagasuri arrows', fn: yagasuri, tile: 'xy', pal: 'beni', wa: true }
  ];
  var PALETTES = [
    { id: 'pastel', ja: 'パステル', en: 'Pastel', c: ['#fdf6ec', '#f7c6c7', '#c3e5e0', '#f9e3a3', '#cdb4db'] },
    { id: 'umi', ja: 'うみ', en: 'Ocean', c: ['#e8f6fb', '#8fd3e8', '#3aa0c8', '#1d6a96', '#0b3c5d'] },
    { id: 'yuyake', ja: 'ゆうやけ', en: 'Sunset', c: ['#2b1d3a', '#6a2c70', '#b83b5e', '#f08a5d', '#f9c784'] },
    { id: 'mori', ja: 'もり', en: 'Forest', c: ['#eef3e2', '#a3c585', '#5b8c51', '#2f5233', '#c9a66b'] },
    { id: 'yozora', ja: 'よぞら', en: 'Night', c: ['#0b1030', '#24305e', '#f8e9a1', '#a8d0e6', '#f76c6c'] },
    { id: 'mono', ja: 'モノクロ', en: 'Mono', c: ['#f5f5f5', '#d9d9d9', '#9e9e9e', '#5c5c5c', '#1f1f1f'] },
    { id: 'vivid', ja: 'ビビッド', en: 'Vivid', c: ['#fff8e7', '#ff5e5b', '#00cecb', '#ffed66', '#3d5a80'] },
    { id: 'kusumi', ja: 'くすみ', en: 'Muted', c: ['#f2ede4', '#c8b6a6', '#a4907c', '#8d7b68', '#e1d4bb'] },
    { id: 'sakura', ja: 'さくら', en: 'Blossom', c: ['#fff5f7', '#ffc2d1', '#ff8fab', '#fb6f92', '#b5e48c'] },
    { id: 'neon', ja: 'ネオン', en: 'Neon', c: ['#0d0221', '#ff2a6d', '#05d9e8', '#d1f7ff', '#7700a6'] },
    { id: 'kohaku', ja: 'こはく', en: 'Amber', c: ['#fffbf0', '#ffd166', '#ef8354', '#8a5a44', '#4f6d7a'] },
    { id: 'mint', ja: 'ミント', en: 'Mint', c: ['#f1faee', '#a8dadc', '#457b9d', '#1d3557', '#e63946'] },
    { id: 'hajimaru', ja: 'はじまるよ', en: 'Hajimaruyo', c: ['#fbf8f2', '#f26b33', '#4a8fd1', '#3b2a20', '#a9cdee'] },
    { id: 'ai', ja: '藍', en: 'Indigo', c: ['#f4efe4', '#1f3a68', '#3f6aa1', '#c9a227', '#8fb0d6'] },
    { id: 'beni', ja: '紅', en: 'Crimson', c: ['#fbf3ea', '#b7282e', '#2b2b2b', '#e8a598', '#d4a64a'] },
    { id: 'matcha', ja: '抹茶', en: 'Matcha', c: ['#f3f1e4', '#6b8e4e', '#c5d6a5', '#3e4a2f', '#d9b27c'] }
  ];

  function render(canvas, opts) {
    var ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    var o = {
      type: 'waves', palette: PALETTES[0].c, seed: 1, density: 0.5, scale: 0.5, soft: 0.5, grain: 0, tile: false, texture: 'none'
    };
    for (var key in opts) if (opts[key] !== undefined) o[key] = opts[key];
    var type = TYPES.filter(function (t) { return t.id === o.type; })[0] || TYPES[0];
    if (!type.tile) o.tile = false;
    var E = { ctx: ctx, w: w, h: h, S: Math.sqrt(w * h) / 1000, r: rng(o.seed * 2654435761 + 17), p: o.palette.slice(), o: o, seed: o.seed >>> 0 };
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    type.fn(E);
    ctx.restore();
    texture(E);
    grain(E);
    return canvas;
  }


  // ---- SVG で保存（拡大してもぼやけない） ----
  // canvas の描き方をそのまま記録して SVG の形にする「にせの canvas」。engine が使う命令だけを持つ。
  function parseColor(c) {
    c = String(c).trim();
    var m = /^rgba?\(([^)]+)\)$/i.exec(c);
    if (m) { var v = m[1].split(',').map(function (x) { return parseFloat(x); }); return [rgb2hex(v.slice(0, 3)), v.length > 3 ? v[3] : 1]; }
    return [c, 1];
  }
  function num(v) { return Math.round(v * 10) / 10; }
  function SvgCtx(w, h) {
    this.w = w; this.h = h; this.out = []; this.defs = []; this.ids = {}; this.n = 0; this.stack = [];
    this.m = [1, 0, 0, 1, 0, 0]; this.d = ''; this.cur = null; this.start = null;
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineCap = 'butt'; this.lineJoin = 'miter';
    this.globalAlpha = 1; this.shadowColor = 'rgba(0,0,0,0)'; this.shadowBlur = 0; this.shadowOffsetX = 0; this.shadowOffsetY = 0;
    this.globalCompositeOperation = 'source-over'; this.filter = 'none';
  }
  var KEYS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'globalCompositeOperation'];
  SvgCtx.prototype = {
    save: function () { var o = { m: this.m.slice() }, t = this; KEYS.forEach(function (k) { o[k] = t[k]; }); this.stack.push(o); },
    restore: function () { var o = this.stack.pop(); if (!o) return; var t = this; this.m = o.m; KEYS.forEach(function (k) { t[k] = o[k]; }); },
    transform: function (a, b, c, d, e, f) { var m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; },
    translate: function (x, y) { this.transform(1, 0, 0, 1, x, y); },
    scale: function (x, y) { this.transform(x, 0, 0, y, 0, 0); },
    rotate: function (a) { var c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); },
    setTransform: function (a, b, c, d, e, f) { this.m = [a, b, c, d, e, f]; },
    P: function (x, y) { var m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; },
    pt: function (q) { return num(q[0]) + ' ' + num(q[1]); },
    beginPath: function () { this.d = ''; this.cur = null; },
    moveTo: function (x, y) { this.cur = this.start = [x, y]; this.d += 'M' + this.pt(this.P(x, y)); },
    lineTo: function (x, y) { if (!this.cur) return this.moveTo(x, y); this.cur = [x, y]; this.d += 'L' + this.pt(this.P(x, y)); },
    closePath: function () { if (this.cur) { this.d += 'Z'; this.cur = this.start; } },
    quadraticCurveTo: function (cx, cy, x, y) { if (!this.cur) this.moveTo(cx, cy); this.cur = [x, y]; this.d += 'Q' + this.pt(this.P(cx, cy)) + ' ' + this.pt(this.P(x, y)); },
    bezierCurveTo: function (a, b, c, d, x, y) { if (!this.cur) this.moveTo(a, b); this.cur = [x, y]; this.d += 'C' + this.pt(this.P(a, b)) + ' ' + this.pt(this.P(c, d)) + ' ' + this.pt(this.P(x, y)); },
    arc: function (x, y, r, a0, a1, ccw) {
      var TAU = Math.PI * 2, sweep;
      if (!ccw) { sweep = a1 - a0; if (sweep >= TAU) sweep = TAU; else { while (sweep < 0) sweep += TAU; } }
      else { sweep = a1 - a0; if (sweep <= -TAU) sweep = -TAU; else { while (sweep > 0) sweep -= TAU; } }
      var sx = x + r * Math.cos(a0), sy = y + r * Math.sin(a0);
      if (this.cur) this.lineTo(sx, sy); else this.moveTo(sx, sy);
      var segs = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 2) - 1e-9)), da = sweep / segs, k = 4 / 3 * Math.tan(da / 4), a = a0;
      for (var i = 0; i < segs; i++) {
        var b = a + da, c0 = Math.cos(a), s0 = Math.sin(a), c1 = Math.cos(b), s1 = Math.sin(b);
        this.bezierCurveTo(x + r * (c0 - k * s0), y + r * (s0 + k * c0), x + r * (c1 + k * s1), y + r * (s1 - k * c1), x + r * c1, y + r * s1);
        a = b;
      }
    },
    rect: function (x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); },
    fillRect: function (x, y, w, h) { var d = this.d, c = this.cur; this.beginPath(); this.rect(x, y, w, h); this.fill(); this.d = d; this.cur = c; },
    clearRect: function () {},
    createLinearGradient: function (x0, y0, x1, y1) { return { t: 'linear', c: [x0, y0, x1, y1], s: [], addColorStop: function (o, c) { this.s.push([o, c]); } }; },
    createRadialGradient: function (x0, y0, r0, x1, y1, r1) { return { t: 'radial', c: [x0, y0, r0, x1, y1, r1], s: [], addColorStop: function (o, c) { this.s.push([o, c]); } }; },
    getImageData: function () { throw new Error('svg'); },
    putImageData: function () {},
    drawImage: function () {},
    def: function (key, body) { if (!this.ids[key]) { this.ids[key] = 'k' + (++this.n); this.defs.push(body.replace('@ID', this.ids[key])); } return this.ids[key]; },
    paint: function (style, kind) { // 戻り値: [属性の文字列]
      if (typeof style === 'string') { var pc = parseColor(style), a = pc[1] * this.globalAlpha; return kind + '="' + pc[0] + '"' + (a < 1 ? ' ' + kind + '-opacity="' + num(a * 1000) / 1000 + '"' : ''); }
      var g = style, m = this.m, gt = 'matrix(' + m.map(function (v) { return Math.round(v * 1e4) / 1e4; }).join(' ') + ')';
      var stops = g.s.map(function (q) { var c = parseColor(q[1]); return '<stop offset="' + q[0] + '" stop-color="' + c[0] + '"' + (c[1] < 1 ? ' stop-opacity="' + num(c[1] * 1000) / 1000 + '"' : '') + '/>'; }).join('');
      var body = g.t === 'linear'
        ? '<linearGradient id="@ID" gradientUnits="userSpaceOnUse" x1="' + num(g.c[0]) + '" y1="' + num(g.c[1]) + '" x2="' + num(g.c[2]) + '" y2="' + num(g.c[3]) + '" gradientTransform="' + gt + '">' + stops + '</linearGradient>'
        : '<radialGradient id="@ID" gradientUnits="userSpaceOnUse" fx="' + num(g.c[0]) + '" fy="' + num(g.c[1]) + '" fr="' + num(g.c[2]) + '" cx="' + num(g.c[3]) + '" cy="' + num(g.c[4]) + '" r="' + num(g.c[5]) + '" gradientTransform="' + gt + '">' + stops + '</radialGradient>';
      var id = this.def(body, body);
      return kind + '="url(#' + id + ')"' + (this.globalAlpha < 1 ? ' ' + kind + '-opacity="' + this.globalAlpha + '"' : '');
    },
    extra: function () {
      var s = '', sc = parseColor(this.shadowColor);
      if (sc[1] > 0 && (this.shadowBlur > 0 || this.shadowOffsetX || this.shadowOffsetY)) {
        var body = '<filter id="@ID" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="' + num(this.shadowOffsetX) + '" dy="' + num(this.shadowOffsetY) + '" stdDeviation="' + num(this.shadowBlur / 2) + '" flood-color="' + sc[0] + '" flood-opacity="' + num(sc[1] * 1000) / 1000 + '"/></filter>';
        s += ' filter="url(#' + this.def(body, body) + ')"';
      }
      if (this.globalCompositeOperation === 'screen' || this.globalCompositeOperation === 'lighter') s += ' style="mix-blend-mode:screen"';
      return s;
    },
    fill: function () { if (this.d) this.out.push('<path d="' + this.d + '" ' + this.paint(this.fillStyle, 'fill') + this.extra() + '/>'); },
    stroke: function () {
      if (!this.d) return;
      var m = this.m, k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
      this.out.push('<path d="' + this.d + '" fill="none" ' + this.paint(this.strokeStyle, 'stroke') + ' stroke-width="' + num(this.lineWidth * k * 100) / 100 + '"' +
        (this.lineCap !== 'butt' ? ' stroke-linecap="' + this.lineCap + '"' : '') + (this.lineJoin !== 'miter' ? ' stroke-linejoin="' + this.lineJoin + '"' : '') + this.extra() + '/>');
    }
  };
  function toSVG(w, h, opts) {
    var ctx = new SvgCtx(w, h), fake = { width: w, height: h, getContext: function () { return ctx; } };
    render(fake, opts);
    var g = opts && opts.grain > 0 ? opts.grain : 0, noise = '';
    if (g) { // ざらざらは SVG のノイズで近いものを
      var id = ctx.def('grain', '<filter id="@ID" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feColorMatrix type="saturate" values="0"/></filter>');
      noise = '<rect width="' + w + '" height="' + h + '" filter="url(#' + id + ')" opacity="' + num(g * 0.35 * 100) / 100 + '" style="mix-blend-mode:overlay"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<defs>' + ctx.defs.join('') + '</defs><g>' + ctx.out.join('') + '</g>' + noise + '</svg>';
  }

  root.Backdrop = { toSVG: toSVG, render: render, TYPES: TYPES, PALETTES: PALETTES, skyAt: skyAt, mix: mix, lum: lum, rng: rng, version: '0.2' };
})(typeof window !== 'undefined' ? window : this);
