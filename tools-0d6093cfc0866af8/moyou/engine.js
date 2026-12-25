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
  function mix1(a, b, t) { return a + (b - a) * t; }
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

  // ---- やわらかさ ----
  // 「やわらかさ」40 を まんなか（もとの絵）として、下げた分 hard と 上げた分 mild（どちらも 0〜1）に分ける
  function hardOf(o) { return clamp((0.4 - o.soft) / 0.4, 0, 1); }
  function mildOf(o) { return clamp((o.soft - 0.4) / 0.6, 0, 1); }
  // ふちを ぼかす: 広い形から せまい形へ、うすい色を重ねる（ctx.filter を使わないので SVG でも同じ）。fn(広がり 1〜-1)
  function feather(ctx, n, fn) {
    var base = ctx.globalAlpha, before = 0;
    for (var k = 1; k <= n; k++) {
      var t = k / n, c = t * t * (3 - 2 * t);
      ctx.globalAlpha = base * (c - before) / (1 - before); before = c;
      fn(1 - 2 * (k - 0.5) / n);
    }
    ctx.globalAlpha = base;
  }
  // 丸。soft 0 で くっきり、1 で ふんわり
  function disc(ctx, x, y, rad, col, soft) {
    if (soft > 0) { var R = rad * (1 + 0.55 * soft); puff(ctx, x, y, R, R, col, 1, (1 - soft) * rad / R); return; }
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
  }

  // いまのパスを線で描く。soft 0 で くっきり、1 で ふんわり
  function softLine(ctx, width, soft) {
    if (!(soft > 0)) { ctx.lineWidth = width; ctx.stroke(); return; }
    feather(ctx, 12, function (k) { ctx.lineWidth = width * Math.max(0.08, 1 + k * 2.2 * soft); ctx.stroke(); });
  }

  // ---- 和柄 ----
  function seigaiha(E) { // 青海波
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, p = E.p, o = E.o, ac = accents(p);
    ctx.fillStyle = p[0]; ctx.fillRect(0, 0, w, h);
    var R0 = (22 + o.scale * 110) * S, cw = fitCell(w, R0 * 2), R = cw / 2, ph = fitCell(h, R), rh = ph / 2, ky = ph / R;
    var nr = 3 + Math.round(o.density * 4), lw = R * (0.03 + 0.05 * (1 - o.soft) + 0.08 * hardOf(o)), mild = mildOf(o);
    var rows = Math.round(h / rh), cols = Math.round(w / cw);
    for (var j = -2; j <= rows + 2; j++) {
      var y = j * rh, xo = ((j % 2) + 2) % 2 ? R : 0;
      for (var i = -1; i <= cols + 1; i++) {
        ctx.save(); ctx.translate(i * cw + xo, y); ctx.scale(1, ky);
        if (mild > 0) { // 輪の さかいめを とけあわせる
          var rg = ctx.createRadialGradient(0, 0, 0, 0, 0, R), half = mild * 0.5 / nr;
          for (var q = nr - 1; q >= 0; q--) {
            var qc = q % 2 ? p[0] : ac[(q / 2) % ac.length], q0 = 1 - (q + 1) / nr, q1 = 1 - q / nr;
            rg.addColorStop(q === nr - 1 ? 0 : q0 + half, qc); rg.addColorStop(q ? q1 - half : 1, qc);
          }
          ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fillStyle = rg; ctx.fill();
        } else for (var k = 0; k < nr; k++) {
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
    // こさ・数: 50 が まんなか。下げると ますの色が うすく、上げると あいだの ますにも 2つ目の色が入る
    var pale = clamp((0.5 - o.density) * 2, 0, 1) * 0.8, second = clamp((o.density - 0.5) * 2, 0, 1) * 0.85;
    ctx.fillStyle = second && ac.length > 1 ? mix(p[0], ac[1], second) : p[0]; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = pale ? mix(ac[0], p[0], pale) : ac[0];
    var c0 = (18 + o.scale * 170) * S, cw = fitCell(w, c0, true), ch = fitCell(h, c0, true);
    var cols = Math.round(w / cw), rows = Math.round(h / ch);
    var m = Math.min(cw, ch), inset = m * (0.04 * (1 - o.soft) + 0.07 * hardOf(o)), round = m * 0.42 * mildOf(o);
    for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
      if ((i + j) % 2) continue;
      var X = i * cw + inset, Y = j * ch + inset, W = cw - inset * 2 + 0.5, H = ch - inset * 2 + 0.5;
      if (!round) { ctx.fillRect(X, Y, W, H); continue; }
      ctx.beginPath(); // やわらかいほど 角が丸い
      ctx.arc(X + round, Y + round, round, Math.PI, Math.PI * 1.5); ctx.arc(X + W - round, Y + round, round, Math.PI * 1.5, Math.PI * 2);
      ctx.arc(X + W - round, Y + H - round, round, 0, Math.PI * 0.5); ctx.arc(X + round, Y + H - round, round, Math.PI * 0.5, Math.PI);
      ctx.closePath(); ctx.fill();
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
    var cols = Math.round(w / cw), rows = Math.round(h / fh), d = cw * 0.38, blur = fh * 0.2 * mildOf(o);
    for (var i = 0; i < cols; i++) {
      var x0 = i * cw, x1 = x0 + cw, xm = x0 + cw / 2, off = i % 2 ? fh / 2 : 0;
      ctx.fillStyle = ac[(i % 2) % ac.length];
      var blades = function (e) { // e = 矢羽を 上下に広げる長さ
        ctx.beginPath();
        for (var j = -1; j <= rows; j++) {
          var y0 = j * fh + off - e, y1 = j * fh + off + fh / 2 + e;
          ctx.moveTo(x0, y0); ctx.lineTo(xm, y0 + d); ctx.lineTo(x1, y0); ctx.lineTo(x1, y1); ctx.lineTo(xm, y1 + d); ctx.lineTo(x0, y1); ctx.closePath();
        }
        ctx.fill();
      };
      if (blur) feather(ctx, 14, function (k) { blades(k * blur); }); else blades(0); // 絣らしい かすれ
      ctx.beginPath(); ctx.moveTo(xm, 0); ctx.lineTo(xm, h); // 矢の軸
      ctx.strokeStyle = rgba(p[0], 0.85); ctx.lineWidth = cw * (0.03 + 0.04 * (1 - o.soft) + 0.09 * hardOf(o)); ctx.stroke();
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
    var amp0 = (18 + o.scale * 100) * S, TAU = Math.PI * 2, hard = hardOf(o), mild = mildOf(o), ripple = 1 + hard * 0.9 - mild * 0.85;
    for (var i = 0; i < n; i++) {
      var t = (i + 1) / (n + 1), base = h * (0.08 + 0.92 * t);
      var col = ac[Math.min(ac.length - 1, Math.floor(i * ac.length / n))];
      var k1 = 1 + Math.floor(r() * 3), k2 = 2 + Math.floor(r() * 5), k3 = 5 + Math.floor(r() * 6);
      var p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU;
      var a1 = amp0 * (0.6 + r() * 0.6), a2 = amp0 * 0.4 * r(), a3 = amp0 * 0.12 * r();
      var yAt = function (x) {
        var u = x / w * TAU;
        return base + a1 * Math.sin(k1 * u + p1) + ripple * (a2 * Math.sin(k2 * u + p2) + a3 * Math.sin(k3 * u + p3));
      };
      var step = Math.max(1, w / 400), x;
      var body = function (up, bottom) {
        ctx.beginPath(); ctx.moveTo(0, bottom);
        for (x = 0; x <= w + step; x += step) ctx.lineTo(x, yAt(x) - up);
        ctx.lineTo(w, bottom); ctx.closePath(); ctx.fill();
      };
      var g = ctx.createLinearGradient(0, base - a1, 0, h);
      g.addColorStop(0, col); g.addColorStop(1, mix(col, '#000000', 0.12));
      ctx.save(); ctx.fillStyle = g;
      if (mild > 0) { // ふちが とけあう。うすい層は ふちの近くだけ塗る（下は最後の body(…, h + 10) が うめる）
        var edge = mild * 60 * S, deep = Math.min(h + 10, base + a1 + a2 + a3 + edge * 2);
        feather(ctx, 24, function (k) { body(k * edge, k * edge < -edge * 0.95 ? h + 10 : deep); });
      }
      else {
        ctx.shadowColor = 'rgba(0,0,0,' + (0.18 * o.soft) + ')';
        ctx.shadowBlur = 40 * S * o.soft; ctx.shadowOffsetY = -6 * S * o.soft;
        body(0, h + 10);
      }
      ctx.restore();
      if (!mild) { // ふちの白い線。かたいほど 太く はっきり
        ctx.beginPath();
        for (x = 0; x <= w + step; x += step) { var yy = yAt(x) + 3 * S; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 * (1 - o.soft) + 0.55 * hard) + ')'; ctx.lineWidth = (3 + 3 * hard) * S; ctx.stroke();
      }
    }
  }

  function clouds(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o;
    var sp = sortByLum(p), dark = sp[0], mid = sp[Math.floor(sp.length / 2)];
    var top = lum(dark) > 0.75 ? mix(sp[0], '#1c2f66', 0.12) : dark, low = mix(mid, '#ffffff', 0.45);
    if (o.tile) { ctx.fillStyle = mix(top, low, 0.4); ctx.fillRect(0, 0, w, h); } else vgrad(E, top, low);
    var n = 4 + Math.round(o.density * 14), list = [], i, bg = mix(top, low, 0.4);
    for (i = 0; i < Math.round(6 + o.density * 10); i++) { // うすい雲の もや
      var hx = r() * w, hy = r() * h, hr = w * (0.12 + r() * 0.16), ha = 0.1 + r() * 0.16;
      (function (hr, ha) { wrap(E, hx, hy, hr, function (x, y) { puff(ctx, x, y, hr, hr * 0.28, '#ffffff', ha, 0); }); })(hr, ha);
    }
    for (i = 0; i < n; i++) { var f = r(); list.push({ x: r() * w, y: h * (o.tile ? r() : 0.1 + r() * 0.85), s: (30 + o.scale * 140) * S * (1.15 - 0.85 * f), f: f, rr: r() }); }
    list.sort(function (a, b) { return b.f - a.f; });
    var hi = mix('#ffffff', sp[sp.length - 1], 0.12), body = mix('#ffffff', mix(sp[sp.length - 1], low, 0.4), 0.5), lo = mix(mix(top, '#ffffff', 0.42), mid, 0.35);
    list.forEach(function (c) {
      var here = o.tile ? bg : mix(top, low, c.y / h), d = 0.5 * c.f, col = { hi: mix(hi, here, d * 0.7), mid: mix(body, here, d), lo: mix(lo, here, d) };
      wrap(E, c.x, c.y, c.s * 2.3, function (x, y) { puffCloud(ctx, x, y, c.s, rng(Math.floor(c.rr * 1e9)), col, -0.5, -0.8, o.soft, hardOf(o), mildOf(o)); });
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
        if (!ring) { disc(ctx, X, Y, rad, col, o.soft); return; }
        ctx.beginPath(); ctx.arc(X, Y, rad, 0, Math.PI * 2); ctx.strokeStyle = col; softLine(ctx, rad * 0.35, o.soft);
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
      disc(ctx, x, y, rad, multi ? ac[((i + jj) % ac.length + ac.length) % ac.length] : ac[0], o.soft);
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
    // 1周ぶんを y から描く。やわらかいほど となりの色と とけあう
    var period = function (x, y, len) {
      if (!(o.soft > 0)) { for (var i = 0; i < unit.length; i++) { ctx.fillStyle = unit[i][1]; ctx.fillRect(x, y, len, unit[i][0] + 0.5); y += unit[i][0]; } return; }
      var g = ctx.createLinearGradient(0, y, 0, y + total), at = 0, m = unit.length, edge = mix(unit[m - 1][1], unit[0][1], 0.5);
      g.addColorStop(0, edge);
      for (var j = 0; j < m; j++) {
        var prev = unit[(j + m - 1) % m][0], next = unit[(j + 1) % m][0], b = unit[j][0], k = o.soft * 0.5;
        g.addColorStop(clamp((at + Math.min(prev, b) * k) / total, 0, 1), unit[j][1]);
        g.addColorStop(clamp((at + b - Math.min(next, b) * k) / total, 0, 1), unit[j][1]);
        at += b;
      }
      g.addColorStop(1, edge);
      ctx.fillStyle = g; ctx.fillRect(x, y, len, total + 0.5);
    };
    ctx.save();
    if (E.o.tile) { // 0度は横じま、90度は たてじま。0から はじめて ちょうど割り切る
      if (Math.abs(Math.cos(ang)) < 0.5) { ctx.translate(w, 0); ctx.rotate(Math.PI / 2); }
      for (var y = 0, end = (Math.abs(Math.cos(ang)) > 0.5 ? h : w) - 0.5; y < end; y += total) period(-2, y, L + 4);
    } else {
      ctx.translate(w / 2, h / 2); ctx.rotate(ang);
      for (var y2 = -L; y2 < L; y2 += total) period(-L, y2, 2 * L);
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
          var line = function () { softLine(ctx, s * 0.2, o.soft); };
          var solid = function (cy, path) { // cy = 広げるときの中心の高さ
            if (!(o.soft > 0)) { ctx.beginPath(); path(); ctx.fill(); return; }
            feather(ctx, 12, function (k) { var z = 1 + k * 0.75 * o.soft; ctx.save(); ctx.translate(0, cy * (1 - z)); ctx.scale(z, z); ctx.beginPath(); path(); ctx.fill(); ctx.restore(); });
          };
          ctx.beginPath();
          if (kind === 'circle') disc(ctx, 0, 0, s * 0.6, col, o.soft);
          else if (kind === 'ring') { ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2); line(); }
          else if (kind === 'tri') solid(s * 0.07, function () { ctx.moveTo(0, -s * 0.7); ctx.lineTo(s * 0.65, s * 0.45); ctx.lineTo(-s * 0.65, s * 0.45); ctx.closePath(); });
          else if (kind === 'square') { ctx.rect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9); line(); }
          else if (kind === 'plus') { ctx.moveTo(-s * 0.55, 0); ctx.lineTo(s * 0.55, 0); ctx.moveTo(0, -s * 0.55); ctx.lineTo(0, s * 0.55); line(); }
          else if (kind === 'zig') { ctx.moveTo(-s, 0); for (var z = 1; z <= 6; z++) ctx.lineTo(-s + z * s / 3, z % 2 ? -s * 0.3 : s * 0.3); line(); }
          else if (kind === 'half') solid(s * 0.3, function () { ctx.arc(0, 0, s * 0.7, 0, Math.PI); ctx.closePath(); });
          else if (kind === 'line') { ctx.moveTo(-s * 0.8, 0); ctx.lineTo(s * 0.8, 0); line(); }
          else for (var d = -1; d <= 1; d++) disc(ctx, d * s * 0.5, 0, s * 0.14, col, o.soft);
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
    var n = 3 + Math.round(o.density * 4), mild = mildOf(o);
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? 1 : i / (n - 1), base = h * (0.42 + 0.48 * t);
      var col = mix(near, horizon, 0.78 * (1 - t));
      var hts = ridge(r, 8, 0.52 + 0.08 * (1 - o.soft) + 0.07 * hardOf(o) - 0.17 * mild), amp = h * (0.07 + 0.1 * (1 - t)) * (0.6 + o.scale * 0.8);
      var mx = Math.max.apply(null, hts.map(Math.abs)) || 1;
      var body = function (up) {
        ctx.beginPath(); ctx.moveTo(0, h);
        for (var k = 0; k < hts.length; k++) ctx.lineTo(k / (hts.length - 1) * w, base - hts[k] / mx * amp - up);
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
      };
      ctx.fillStyle = col;
      if (mild) feather(ctx, 16, function (e) { body(e * mild * 22 * S); }); else body(0);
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
      bg2.addColorStop(0, rgba(mc, 0)); bg2.addColorStop(0.5, rgba(mc, 0.18 * o.density * (1 + 1.4 * o.soft))); bg2.addColorStop(1, rgba(mc, 0));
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
      (function (rad, col, bright, glow) {
        wrap(E, X, Y, rad * 9, function (x, y) {
          if (bright) {
            var gg = ctx.createRadialGradient(x, y, 0, x, y, rad * 7);
            gg.addColorStop(0, rgba(col, 0.6)); gg.addColorStop(1, rgba(col, 0));
            ctx.fillStyle = gg; ctx.fillRect(x - rad * 7, y - rad * 7, rad * 14, rad * 14);
            ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = rad * 0.35; ctx.beginPath();
            ctx.moveTo(x - rad * 6, y); ctx.lineTo(x + rad * 6, y); ctx.moveTo(x, y - rad * 6); ctx.lineTo(x, y + rad * 6); ctx.stroke();
          }
          if (o.soft > 0 && glow) puff(ctx, x, y, rad * (4 + 5 * o.soft), rad * (4 + 5 * o.soft), col, 0.5 * o.soft, 0); // にじむ光
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
        });
      })(rad, col, bright, q > 0.45);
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
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, r = E.r, p = E.p, o = E.o, i;
    var sp = sortByLum(p), bg = mix(sp[0], '#000000', lum(sp[0]) > 0.3 ? 0.78 : 0.45), ac = sp.slice(1), hard = hardOf(o), mild = mildOf(o);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (i = 0; i < 7; i++) { // 奥の ぼんやりした あかり
      var gx = r() * w, gy = r() * h, gr = (300 + r() * 380) * S, gc = ac[i % ac.length], ga = (0.2 + r() * 0.22) * (1.15 - lum(gc) * 0.85);
      (function (gr, gc, ga) { wrap(E, gx, gy, gr, function (X, Y) { puff(ctx, X, Y, gr, gr, gc, ga, 0); }); })(gr, gc, ga);
    }
    var n = 16 + Math.round(o.density * 74), ax = r() * w, ay = r() * h, an = (r() - 0.5) * 1.2, list = [];
    for (i = 0; i < n; i++) { // 光の帯にそって あつまる玉。奥は大きく ぼけ、手前は小さく くっきり
      var z = r(), along = (r() - 0.5) * Math.max(w, h) * 1.6, off = (r() + r() + r() - 1.5) * Math.min(w, h) * 0.55, free = r() < 0.35;
      var x = free ? r() * w : ax + Math.cos(an) * along - Math.sin(an) * off, y = free ? r() * h : ay + Math.sin(an) * along + Math.cos(an) * off;
      x = ((x % w) + w) % w; y = ((y % h) + h) % h;
      list.push([x, y, (7 + o.scale * 84) * S * (0.22 + z * z * 1.15), ac[Math.floor(r() * ac.length)], 0.42 + r() * 0.5, z]);
    }
    list.sort(function (a, b) { return b[5] - a[5]; });
    list.forEach(function (b) {
      var rad = b[2], col = b[3], al = b[4] * (1 - 0.45 * b[5]), blur = clamp(0.06 + 0.5 * o.soft * b[5] + 0.12 * o.soft, 0.05, 0.6), hot = mix(col, '#ffffff', 0.18 + 0.5 * hard);
      blur = mix1(mix1(blur, 0.03, hard), 0.96, mild); rad *= 1 + 0.3 * mild;
      wrap(E, b[0], b[1], rad * 1.6, function (X, Y) {
        puff(ctx, X, Y, rad * 1.6, rad * 1.6, col, al * 0.22, 0);
        var g = ctx.createRadialGradient(X - rad * 0.15, Y - rad * 0.15, 0, X, Y, rad), e = 1 - blur;
        g.addColorStop(0, rgba(col, al * 0.62)); g.addColorStop(e * 0.72, rgba(col, al * 0.8)); g.addColorStop(e * 0.94, rgba(hot, al * (1.02 - 0.15 * o.soft))); g.addColorStop(e, rgba(hot, al * (0.9 - 0.2 * o.soft))); g.addColorStop(e + blur * 0.5, rgba(col, al * 0.28)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X, Y, rad, 0, TAU); ctx.fill();
      });
    });
    for (i = 0; i < Math.round(20 + o.density * 60); i++) { // 小さな きらめき
      var kx = r() * w, ky = r() * h, kr = (0.8 + r() * 2) * S, ka = 0.35 + r() * 0.6, kc = mix(ac[Math.floor(r() * ac.length)], '#ffffff', 0.6);
      (function (kr, ka, kc) { wrap(E, kx, ky, kr * 6, function (X, Y) { puff(ctx, X, Y, kr * 6, kr * 6, kc, ka * 0.4, 0); ctx.fillStyle = rgba(kc, ka); ctx.beginPath(); ctx.arc(X, Y, kr, 0, TAU); ctx.fill(); }); })(kr, ka, kc);
    }
    ctx.restore();
  }

  // 色が とけあう グラデーション。色ごとの大きな光を なめらかな減り方で重ね、さいごに 光と影の帯をのせる
  function blobs(E) {
    var ctx = E.ctx, w = E.w, h = E.h, r = E.r, p = E.p, o = E.o, D = Math.sqrt(w * w + h * h), i;
    var bg = ctx.createLinearGradient(0, 0, w, h); bg.addColorStop(0, p[0]); bg.addColorStop(1, mix(p[0], p[1 % p.length], 0.5));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    var k = 5 + Math.round(o.density * 7), a0 = r() * TAU, order = accents(p).concat([p[0]]);
    for (i = 0; i < k; i++) {
      var an = a0 + i * 2.39996, d = Math.sqrt((i + 0.6) / k) * 0.62, x = w * (0.5 + Math.cos(an) * d * (0.85 + r() * 0.3)), y = h * (0.5 + Math.sin(an) * d * (0.85 + r() * 0.3));
      var rad = D * (0.26 + o.scale * 0.42) * (0.75 + r() * 0.5), sq = 0.38 + r() * 0.55, rot = r() * Math.PI, col = order[i % order.length];
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, sq);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad), n = 10, sharp = 1 + Math.pow(1 - o.soft, 2) * 3;
      for (var s = 0; s <= n; s++) { var t = s / n, u = clamp((t - 0.5) * sharp + 0.5, 0, 1), e = 1 - u * u * u * (u * (u * 6 - 15) + 10); g.addColorStop(t, rgba(col, 0.92 * (s === n ? 0 : e))); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.fill(); ctx.restore();
    }
    var sh = r() * TAU; // やわらかい光と影
    puff(ctx, w * (0.5 + Math.cos(sh) * 0.42), h * (0.5 + Math.sin(sh) * 0.42), D * 0.42, D * 0.24, '#ffffff', 0.24, 0);
    puff(ctx, w * (0.5 - Math.cos(sh) * 0.48), h * (0.5 - Math.sin(sh) * 0.48), D * 0.45, D * 0.28, sortByLum(p)[0], 0.22, 0);
  }

  // ---- そら（時刻と天気で変わる空と景色） ----
  var TAU = Math.PI * 2;
  var SKY_KEYS = [ // 時刻, 上の色, まんなかの色, 地平線の色, 明るさ
    [0, '#050a1f', '#0f1a3f', '#22305c', 0.06], [4.4, '#0b1433', '#1d2a58', '#3b3f72', 0.09], [5.3, '#1c2a5c', '#5a4f86', '#c98a8e', 0.24],
    [6.1, '#3f68ab', '#b79bb4', '#ffc38a', 0.5], [7.3, '#4f93d6', '#a9cdea', '#fbe3c2', 0.8], [10, '#2f7fd6', '#78b6ec', '#d3ebf8', 1],
    [15, '#3383d8', '#7fbaec', '#d9edf7', 1], [17, '#3f79bd', '#a3bfd8', '#fbdcae', 0.86], [18.1, '#35508f', '#c58a93', '#ffab66', 0.62],
    [18.9, '#2a3470', '#8d5c8c', '#f0826a', 0.38], [19.7, '#151f4b', '#3b3a72', '#8a5f86', 0.18], [20.6, '#070d26', '#121d44', '#26345f', 0.07],
    [24, '#050a1f', '#0f1a3f', '#22305c', 0.06]
  ];
  function skyAt(hour) {
    hour = ((hour % 24) + 24) % 24;
    for (var i = 0; i < SKY_KEYS.length - 1; i++) {
      var a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
      if (hour >= a[0] && hour <= b[0]) {
        var t = (hour - a[0]) / (b[0] - a[0] || 1);
        return { top: mix(a[1], b[1], t), mid: mix(a[2], b[2], t), bottom: mix(a[3], b[3], t), light: a[4] + (b[4] - a[4]) * t };
      }
    }
    return { top: SKY_KEYS[0][1], mid: SKY_KEYS[0][2], bottom: SKY_KEYS[0][3], light: 0.06 };
  }
  var WEATHER = { // 灰色にする量, 雲の数, 雲の暗さ, 空をおおう雲（0〜1）
    clear: [0, 4, 0, 0], cloudy: [0.5, 9, 0.14, 0.55], rain: [0.78, 0, 0.42, 1], snow: [0.6, 0, 0.06, 0.8], fog: [0.65, 3, 0.1, 0.4], storm: [0.9, 0, 0.66, 1]
  };

  // 季節: o.season が 'auto' なら月から（3〜5月 はる、6〜8月 なつ、9〜11月 あき、ほか ふゆ）。指定がなければ季節の飾りなし
  function seasonOf(o) {
    var s = o.season || 'none';
    if (s !== 'auto') return s;
    var m = o.month != null ? o.month : new Date().getMonth();
    return m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
  }

  // だ円の道すじ（SVG でも使えるよう arc と拡大だけで作る）
  function ell(ctx, x, y, rx, ry) { ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.moveTo(rx, 0); ctx.arc(0, 0, rx, 0, TAU); ctx.restore(); }
  // ふちが なめらかに消える ひとかたまり
  function puff(ctx, x, y, rx, ry, col, a, core) {
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx), c = core == null ? 0.4 : core, d = 1 - c;
    g.addColorStop(0, rgba(col, a)); g.addColorStop(c, rgba(col, a)); g.addColorStop(c + d * 0.3, rgba(col, a * 0.78));
    g.addColorStop(c + d * 0.6, rgba(col, a * 0.3)); g.addColorStop(c + d * 0.82, rgba(col, a * 0.07)); g.addColorStop(1, rgba(col, 0));
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); ctx.restore();
  }

  // もくもくした雲。小さな丸い かたまりを 奥から手前へ重ね、1つずつに 光と影をつける
  // c = {hi, mid, lo}（光・地・影の色）、lx,ly = 光のくる向き
  function puffCloud(ctx, cx, cy, size, rr, c, lx, ly, soft, hard, mild) {
    hard = hard || 0; mild = mild || 0; // もよう の「やわらかさ」。そらの雲では使わない
    var lobes = [], n = 3 + Math.floor(rr() * 3), i, W = size * (1.25 + rr() * 0.5), base = cy + size * 0.42, main = Math.floor(rr() * (n - 1)) + 0.5;
    for (i = 0; i < n; i++) {
      var u = n === 1 ? 0 : (i / (n - 1) * 2 - 1) * 0.66, near = 1 - Math.min(1, Math.abs(i - main) / n * 1.3);
      lobes.push([u + (rr() - 0.5) * 0.14, size * (0.42 + 0.62 * near) * (0.85 + rr() * 0.3), 0.34 + rr() * 0.12]);
    }
    function topAt(u) {
      var t = size * 0.16 * Math.sqrt(Math.max(0, 1 - u * u));
      lobes.forEach(function (l) { var d = (u - l[0]) / l[2]; if (Math.abs(d) < 1) t = Math.max(t, l[1] * Math.sqrt(1 - d * d)); });
      return t;
    }
    var ps = [], N = 40;
    for (i = 0; i < N; i++) {
      var pu = (i + rr()) / N * 2 - 1, v = Math.pow(rr(), 0.7), t2 = topAt(pu * 0.95), big = rr();
      var pr = Math.min(size * (0.15 + big * big * 0.3), size * 0.09 + t2 * 0.46);
      ps.push([cx + pu * W * 0.9, base - pr * 0.6 - v * Math.max(0, t2 - pr * 0.55), pr, v]);
    }
    ps.sort(function (a, b) { return b[3] - a[3]; });
    var core = (0.58 - 0.42 * soft + 0.34 * hard) * (1 - mild), thin = 1 - 0.72 * mild, wide = 1 + 0.35 * mild;
    // 全体をつなぐ下地 → 影 → 光 の順に、まとめて重ねる（1つずつ 玉に見えないように）
    puff(ctx, cx, base - size * 0.12, W * 1.02, size * 0.28, c.lo, 0.7, 0.35);
    ps.forEach(function (p) { puff(ctx, p[0] - lx * p[2] * 0.12, p[1] - ly * p[2] * 0.12, p[2] * 1.25 * wide, p[2] * 1.15 * wide, mix(c.lo, c.mid, 0.3 + p[3] * 0.6), 0.9 * thin, core); });
    ps.forEach(function (p, n) {
      var x = p[0], y = p[1], r = p[2], up = p[3];
      if (n % 3 === 0) puff(ctx, x - lx * r * 0.5, y - ly * r * 0.55, r * 0.95, r * 0.7, mix(c.lo, c.mid, 0.25 + up * 0.4), 0.42, 0);
      puff(ctx, x + lx * r * 0.2, y + ly * r * 0.22, r * 0.98, r * 0.9, mix(c.mid, c.hi, 0.15 + up * 0.75), (0.36 + 0.4 * up) * thin, core * (0.55 + 0.4 * hard));
    });
    ps.forEach(function (p) { if (p[3] > 0.45) puff(ctx, p[0] + lx * p[2] * 0.42, p[1] + ly * p[2] * 0.42, p[2] * 0.62, p[2] * 0.52, c.hi, 0.55 * p[3] * (1 - 0.5 * mild), 0.1 + 0.6 * hard); });
    puff(ctx, cx, base + size * 0.02, W * 0.85, size * 0.16, c.lo, 0.4, 0.2);
  }

  // 太陽と月の場所など（絵を描くときと、そらタブで波や花火を動かすときに使う）
  function skyInfo(w, h, o) {
    var hour = o.hour == null ? 12 : o.hour, wt = WEATHER[o.weather] || WEATHER.clear, k = skyAt(hour), hy = h * 0.72;
    var gray = k.light > 0.4 ? '#98a2af' : '#1f2431';
    if (o.weather === 'snow') gray = k.light > 0.4 ? '#c4ced9' : '#353c4e';
    if (o.weather === 'storm') gray = k.light > 0.4 ? '#6b7583' : '#181c27';
    var info = { k: k, wt: wt, horizon: hy, gray: gray, season: seasonOf(o),
      top: mix(k.top, gray, wt[0]), mid: mix(k.mid, gray, wt[0]), bottom: mix(k.bottom, mix(gray, '#ffffff', 0.18 * k.light), wt[0] * 0.88),
      night: clamp((0.35 - k.light) / 0.27, 0, 1) * (1 - wt[3]), sun: null, moon: null };
    function at(t) { return [w * (0.1 + 0.8 * t), hy - Math.sin(Math.PI * t) * h * 0.6]; }
    var sunT = (hour - 5.6) / 13.3, moonT = ((hour + 24 - 18.6) % 24) / 11;
    if (sunT >= 0 && sunT <= 1) { var s = at(sunT), warm = clamp(1 - Math.sin(Math.PI * sunT) * 2, 0, 1); info.sun = { x: s[0], y: s[1], warm: warm, col: mix('#fffbe8', '#ffb067', warm) }; }
    else if (moonT <= 1) { var m = at(moonT); info.moon = { x: m[0], y: m[1], col: '#f3efdc' }; }
    info.light = info.sun || info.moon;
    var land = o.land || 'mountains';
    if (land === 'sea' || land === 'island') info.water = [hy + h * 0.012, h];
    else if (land === 'city') info.water = [h * 0.885, h];
    else if (land === 'lake') { // 山の かげに入った太陽・月は 水に光らない
      info.water = [h * 0.745, h];
      info.shine = info.light ? clamp((h * 0.6 - info.light.y) / (h * 0.1), 0, 1) : 0;
    }
    else if (land === 'falls') { // 滝の場所（光と反対がわ。時計と検索らんを よける）
      var sd = info.light && info.light.x > w / 2 ? 0 : 1, fu = h > w ? 0.3 : 0.165;
      info.water = [h * 0.79, h]; info.shine = info.light ? 0.5 * clamp((h * 0.55 - info.light.y) / (h * 0.1), 0, 1) : 0;
      info.drop = { side: sd, x: sd ? w * (1 - fu) : w * fu, y0: h * 0.47, y1: h * 0.79, w: Math.min(w * 0.1, 0.058 * Math.sqrt(w * h)) };
    }
    // 花火・花びらと落ち葉・ほたる を出すか（草原には 日本の季節の飾りを出さない。田んぼの夏の夜は 花火のかわりに ほたる）
    var sn = info.season, warmNight = sn === 'summer' && info.night > 0.5 && info.wt[0] < 0.6;
    info.fire = warmNight && !/^(paddy|savanna|falls|ice)$/.test(land);
    info.flies = warmNight && (land === 'paddy' || land === 'falls');
    info.aurora = land === 'ice' && info.night > 0.3 ? info.night * (1 - Math.min(1, info.wt[3] * 1.3)) : 0;
    info.fall = !/^(none|savanna|ice|flowers)$/.test(land) && (sn === 'spring' || sn === 'autumn') ? sn : null;
    return info;
  }

  // 花火1つ（t = 0〜1 で ひらいて消える）。どの輪も 同じ間かく・同じ長さで、まん丸に ひらく
  function firework(ctx, x, y, R, col, col2, t, S) {
    var open = 1 - Math.pow(1 - Math.min(1, t * 1.6), 3), fade = t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5), cy = y + t * t * R * 0.16, i, ring, a;
    puff(ctx, x, cy, R * 1.45, R * 1.45, col, 0.2 * fade, 0);
    var N = 32, rings = [[1, col, 1.9], [0.8, col, 1.6], [0.6, col2, 1.5], [0.4, col2, 1.3], [0.2, '#fff6dc', 1.2]];
    ctx.lineCap = 'round'; ctx.lineWidth = 1.2 * S; // 尾
    var tail = ctx.createRadialGradient(x, cy, R * open * 0.12, x, cy, Math.max(1, R * open)); tail.addColorStop(0, rgba(col2, 0)); tail.addColorStop(0.55, rgba(col2, 0.3 * fade)); tail.addColorStop(1, rgba(col, 0.75 * fade));
    ctx.strokeStyle = tail; ctx.beginPath();
    for (i = 0; i < N; i++) { a = i / N * TAU; ctx.moveTo(x + Math.cos(a) * R * open * 0.16, cy + Math.sin(a) * R * open * 0.16); ctx.lineTo(x + Math.cos(a) * R * open, cy + Math.sin(a) * R * open); }
    ctx.stroke();
    for (ring = 0; ring < rings.length; ring++) { // 星（光の玉）
      var q = rings[ring], n = ring === 4 ? N / 4 : ring === 3 ? N / 2 : N, off = ring % 2 ? 0.5 : 0;
      ctx.fillStyle = rgba(mix(q[1], '#ffffff', 0.4), fade); ctx.beginPath();
      for (i = 0; i < n; i++) { a = (i + off) / n * TAU; var px = x + Math.cos(a) * R * open * q[0], py = cy + Math.sin(a) * R * open * q[0], pr = q[2] * S * (1 - 0.35 * t); ctx.moveTo(px + pr, py); ctx.arc(px, py, pr, 0, TAU); }
      ctx.fill();
    }
  }
  // オーロラ。t = 時間（秒）。ゆれる光の幕を たての すじで描く
  function aurora(ctx, w, h, t, a) {
    [[0.44, 0.30, '#5dffb0', '#7a7dff', 1, 0.0], [0.31, 0.22, '#7dffcf', '#c07bff', 0.62, 2.4], [0.53, 0.2, '#4fe6a2', '#4aa8ff', 0.5, 4.6]].forEach(function (b, n) {
      var N = 220;
      for (var i = 0; i < N; i++) {
        var u = (i + 0.5) / N, p = b[5], y = h * (b[0] + 0.055 * Math.sin(u * 5.2 + p + t * 0.11) + 0.03 * Math.sin(u * 11.7 - t * 0.17 + p * 2) - 0.12 * (u - 0.5) * (n % 2 ? -1 : 1));
        var ray = 0.5 + 0.2 * Math.sin(u * 37 + t * 0.55 + p) + 0.14 * Math.sin(u * 83 - t * 0.38 + p * 3) + 0.1 * Math.sin(u * 141 + t * 0.7), env = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.7) * (0.55 + 0.45 * Math.sin(u * 4.1 + p * 1.7 + t * 0.13)), al = a * b[4] * Math.max(0, ray) * Math.max(0, env) * 0.95; if (al < 0.012) continue;
        var hh = h * b[1] * (0.7 + 0.5 * ray), g = ctx.createLinearGradient(0, y - hh, 0, y + h * 0.018); g.addColorStop(0, rgba(b[3], 0)); g.addColorStop(0.45, rgba(mix(b[3], b[2], 0.4), al * 0.35)); g.addColorStop(0.86, rgba(b[2], al)); g.addColorStop(1, rgba(b[2], 0));
        var x0 = Math.round(i * w / N); ctx.fillStyle = g; ctx.fillRect(x0, y - hh, Math.round((i + 1) * w / N) - x0, hh + h * 0.018);
      }
    });
  }
  function firefly(ctx, x, y, S, a) { puff(ctx, x, y, 11 * S, 11 * S, '#c8f56a', 0.55 * a, 0); puff(ctx, x, y, 3 * S, 3 * S, '#fbffd0', a, 0.4); }
  var FIRE = [['#ff7a6b', '#ffd98a'], ['#ffd166', '#ff9f6b'], ['#7bdff2', '#d6f6ff'], ['#d7a6ff', '#ffc4e6'], ['#a9f5b5', '#fff2a8']];
  // さくらの花びら・落ち葉（まんなかが 0,0）
  function petal(ctx, x, y, s, rot, flip, col) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, 0.35 + 0.65 * Math.abs(flip));
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -s); ctx.bezierCurveTo(s * 0.95, -s * 0.7, s * 0.8, s * 0.6, s * 0.16, s); ctx.lineTo(0, s * 0.74); ctx.lineTo(-s * 0.16, s);
    ctx.bezierCurveTo(-s * 0.8, s * 0.6, -s * 0.95, -s * 0.7, 0, -s); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function leaf(ctx, x, y, s, rot, flip, col) { // もみじ
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(0.35 + 0.65 * Math.abs(flip), 1);
    ctx.fillStyle = col; ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + (i - 2) * 0.86, L = s * [0.85, 1.12, 1.3, 1.12, 0.85][i], b = a + 0.43, a0 = a - 0.43;
      if (!i) ctx.moveTo(Math.cos(a0) * s * 0.42, Math.sin(a0) * s * 0.42);
      ctx.lineTo(Math.cos(a - 0.22) * L * 0.6, Math.sin(a - 0.22) * L * 0.6); ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L); ctx.lineTo(Math.cos(a + 0.22) * L * 0.6, Math.sin(a + 0.22) * L * 0.6);
      ctx.lineTo(Math.cos(b) * s * 0.42, Math.sin(b) * s * 0.42);
    }
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, s * 0.95); ctx.stroke(); ctx.restore();
  }
  var LEAVES = ['#d8452e', '#e8742c', '#f0a636', '#b83a2c'];

  // 月の満ち欠け（phase: 0 新月, 0.25 上弦, 0.5 満月, 0.75 下弦）
  function moonFace(ctx, x, y, r, phase, col, a) {
    ctx.fillStyle = rgba('#8d95b8', 0.16 * a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    var p = ((phase % 1) + 1) % 1, right = p < 0.5, f = Math.cos(p * TAU), sgn = right ? 1 : -1, k = Math.max(0.02, Math.abs(f)); // f: 1 新月 → -1 満月
    ctx.save(); ctx.translate(x, y); ctx.scale(sgn, 1);
    var g = ctx.createRadialGradient(r * 0.2, -r * 0.2, 0, 0, 0, r * 1.05); g.addColorStop(0, rgba('#fffdf2', a)); g.addColorStop(1, rgba(mix(col, '#cfc9ad', 0.35), a));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
    ctx.save(); ctx.scale(k, 1); if (f > 0) ctx.arc(0, 0, r, Math.PI / 2, -Math.PI / 2, true); else ctx.arc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false); ctx.restore();
    ctx.closePath(); ctx.fill(); ctx.restore();
    if (f < -0.3) [[-0.3, -0.25, 0.24], [0.2, 0.1, 0.17], [-0.12, 0.38, 0.2], [0.36, -0.34, 0.12]].forEach(function (q) { ctx.fillStyle = rgba('#a9a48c', 0.22 * a); ctx.beginPath(); ctx.arc(x + q[0] * r, y + q[1] * r, q[2] * r, 0, TAU); ctx.fill(); });
  }

  function sky(E) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, o = E.o, layer = o.layer || 'all';
    var I = skyInfo(w, h, o), k = I.k, wt = I.wt, hy = I.horizon, back = layer === 'all' || layer === 'back', i;
    if (back) {
      var bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, I.top); bg.addColorStop(0.2, mix(I.top, I.mid, 0.42)); bg.addColorStop(0.43, I.mid); bg.addColorStop(0.6, mix(I.mid, I.bottom, 0.6)); bg.addColorStop(0.74, I.bottom); bg.addColorStop(1, I.bottom);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      if (I.night > 0.02) { // 天の川と星
        var sr = rng(E.seed + 7), ma = -0.42 - sr() * 0.3, mx = w * (0.35 + sr() * 0.3), my = h * 0.3, n = I.night;
        for (i = 0; i < 26; i++) { var md = (i / 25 - 0.5) * w * 1.3; puff(ctx, mx + Math.cos(ma) * md, my + Math.sin(ma) * md, (90 + sr() * 110) * S, (50 + sr() * 60) * S, sr() < 0.3 ? '#8f86c9' : '#7f9bd8', 0.05 * n, 0); }
        for (i = 0; i < 620; i++) {
          var q = sr(), x, y;
          if (i < 260) { var dd = (sr() - 0.5) * w * 1.3, of = (sr() + sr() + sr() - 1.5) * h * 0.14; x = mx + Math.cos(ma) * dd - Math.sin(ma) * of; y = my + Math.sin(ma) * dd + Math.cos(ma) * of; q *= 0.55; }
          else { x = sr() * w; y = sr() * hy; }
          var tone = sr(), sc = tone < 0.15 ? '#ffd9b8' : tone < 0.4 ? '#bcd4ff' : '#ffffff', fa = n * (0.25 + q * 0.75) * clamp((hy - y) / (h * 0.18), 0, 1);
          if (fa <= 0.01) continue;
          ctx.fillStyle = rgba(sc, fa); ctx.beginPath(); ctx.arc(x, y, (0.45 + q * q * q * 1.25) * S, 0, TAU); ctx.fill();
          if (q > 0.965) puff(ctx, x, y, 8 * S, 8 * S, sc, 0.4 * fa, 0);
        }
      }
      if (I.sun) { // 太陽と、まわりの光
        var su = I.sun, vis = clamp(1 - wt[3] * 2, 0, 1), gl = 1 - wt[3] * 0.75;
        puff(ctx, su.x, Math.min(su.y, hy), w * 0.62, h * (0.3 + 0.12 * su.warm), mix('#fff3d6', '#ff9a5a', su.warm), (0.16 + 0.34 * su.warm) * gl, 0);
        puff(ctx, su.x, su.y, 250 * S, 250 * S, mix('#fffdf0', '#ffc27d', su.warm), 0.5 * gl, 0);
        if (vis > 0.05) {
          puff(ctx, su.x, su.y, 84 * S, 84 * S, '#fff8e2', 0.75 * vis, 0.12);
          ctx.fillStyle = rgba(mix('#fffef6', '#ffe3b0', su.warm), Math.min(1, vis * 1.2)); ctx.beginPath(); ctx.arc(su.x, su.y, 29 * S, 0, TAU); ctx.fill();
        }
      } else if (I.moon) {
        var mo = I.moon, mv = clamp(1 - wt[3] * 1.6, 0, 1), ph = o.moonPhase == null ? 0.5 : o.moonPhase, full = 0.5 - 0.5 * Math.cos(ph * TAU);
        puff(ctx, mo.x, mo.y, 260 * S, 260 * S, '#9fb4e8', (0.08 + 0.16 * full) * (1 - wt[3] * 0.6), 0);
        if (mv > 0.05) { puff(ctx, mo.x, mo.y, 80 * S, 80 * S, '#e9ecff', (0.1 + 0.3 * full) * mv, 0.1); moonFace(ctx, mo.x, mo.y, 27 * S, ph, mo.col, mv); }
      }
    }
    if (I.aurora > 0.02 && !o.live && (layer === 'all' || layer === 'back')) aurora(ctx, w, h, E.seed % 50, I.aurora);
    if (layer === 'all' || layer === 'clouds') skyClouds(E, I);
    if (layer === 'all' || layer === 'front') {
      if (I.fire && !o.live) { // 夏の夜の花火（動かさないとき）。雲に かくれないよう 雲より手前
        var fr = rng(E.seed + 21), fR = Math.min(w * 0.13, h * 0.17), mr = I.moon && I.moon.x > w / 2;
        [[mr ? 0.15 : 0.85, 0.2, 1], [mr ? 0.31 : 0.69, 0.13, 0.62], [mr ? 0.88 : 0.12, 0.46, 0.7]].forEach(function (p, n) { var fc = FIRE[(n + Math.floor(fr() * 5)) % 5]; firework(ctx, w * p[0], h * p[1], fR * p[2], fc[0], fc[1], 0.4, S); });
      }
      drawLand(E, o.land || 'mountains', I);
      if (!o.live && I.flies) for (var fl = rng(E.seed + 47), fi = 0; fi < 26; fi++) firefly(ctx, fl() * w, h * (0.755 + fl() * 0.22), S, 0.35 + fl() * 0.65);
      if (!o.live && I.fall) { // 花びら・もみじ（動かさないとき）
        var pr = rng(E.seed + 33), sp = I.season === 'spring';
        for (i = 0; i < (sp ? 60 : 26); i++) {
          var px = pr() * w, py = pr() * h, ps = (sp ? 3.5 + pr() * 4 : 5 + pr() * 5) * S, tint = (1 - k.light) * 0.45;
          (sp ? petal : leaf)(ctx, px, py, ps, pr() * TAU, pr(), rgba(mix(sp ? (pr() < 0.5 ? '#ffd3df' : '#ffb9cd') : LEAVES[Math.floor(pr() * 4)], I.mid, tint), 0.9));
        }
      }
      if (o.weather === 'fog') {
        var fc2 = mix(I.bottom, '#ffffff', 0.3 * k.light), fg = ctx.createLinearGradient(0, h * 0.3, 0, h), fr2 = rng(E.seed + 5);
        fg.addColorStop(0, rgba(fc2, 0)); fg.addColorStop(0.5, rgba(fc2, 0.6)); fg.addColorStop(1, rgba(fc2, 0.5));
        ctx.fillStyle = fg; ctx.fillRect(0, 0, w, h);
        for (i = 0; i < 14; i++) puff(ctx, fr2() * w, h * (0.58 + fr2() * 0.36), w * (0.2 + fr2() * 0.2), h * (0.03 + fr2() * 0.05), fc2, 0.4, 0);
      }
    }
  }

  // 空の雲（layer:'clouds' のときは よこに つなぎ目なし。そらタブで ゆっくり流すため）
  function skyClouds(E, I) {
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, o = E.o, k = I.k, wt = I.wt, seam = o.layer === 'clouds', L = I.light;
    var cr = rng((o.cloudSeed || E.seed) * 13 + 3), day = clamp(k.light * 1.15, 0, 1), warm = I.sun ? I.sun.warm * (1 - wt[3]) : 0, i;
    function each(x, half, fn) { fn(x); if (seam) { if (x - half < 0) fn(x + w); if (x + half > w) fn(x - w); } }
    var hi = mix(mix('#4a5680', '#ffffff', day), '#ffd9a8', warm * 0.75), mid = mix(mix('#2c3560', '#eef4fb', day), '#f3a98c', warm * 0.6), lo = mix(mix('#1a2145', mix('#a9bfd8', I.mid, 0.3), day), '#8b6a96', warm * 0.7);
    var dk = wt[2]; hi = mix(hi, day > 0.4 ? '#7f8996' : '#2b3143', dk); mid = mix(mid, day > 0.4 ? '#6a7482' : '#202534', dk); lo = mix(lo, day > 0.4 ? '#4c5665' : '#151926', dk);
    // 空をおおう雲（くもり・あめ・ゆき・かみなり）
    if (wt[3] > 0) {
      var nD = Math.round(70 * wt[3]), list = [];
      for (i = 0; i < nD; i++) list.push([cr() * w, h * (-0.06 + Math.pow(cr(), 1.3) * 0.52), w * (0.09 + cr() * 0.13), h * (0.045 + cr() * 0.06), cr()]);
      list.sort(function (a, b) { return b[1] - a[1]; });
      list.forEach(function (d) {
        var tone = d[4] < 0.45 ? mix(lo, mid, 0.35) : d[4] < 0.8 ? mid : mix(mid, hi, 0.6), al = (0.34 + 0.3 * wt[3]) * (1 - clamp(d[1] / (h * 0.62), 0, 0.75));
        each(d[0], d[2], function (x) { puff(ctx, x, d[1] + d[3] * 0.4, d[2], d[3], lo, al * 0.8, 0.1); puff(ctx, x, d[1], d[2] * 0.95, d[3] * 0.85, tone, al, 0.1); });
      });
    } else for (i = 0; i < 7; i++) { // 高いところの うすい すじ雲
      var sx = cr() * w, sy = h * (0.06 + cr() * 0.34), sw = w * (0.08 + cr() * 0.14), al2 = (0.1 + cr() * 0.14) * (0.35 + 0.65 * day), rows = 3 + Math.floor(cr() * 3), jx = [];
      for (var b = 0; b < rows; b++) jx.push([(cr() - 0.5) * sw, (b - rows / 2) * h * 0.011 + (cr() - 0.5) * h * 0.006, 0.5 + cr() * 0.6]);
      each(sx, sw * 1.7, function (x) { jx.forEach(function (j) { puff(ctx, x + j[0], sy + j[1], sw * j[2], h * 0.0075, hi, al2, 0); }); });
    }
    var n = wt[1] + (wt[3] > 0.7 ? 0 : Math.floor(cr() * 3)), cs = [];
    for (i = 0; i < n; i++) {
      var far = cr(), c = { x: (i + 0.15 + cr() * 0.7) / n * w, y: h * (0.12 + cr() * 0.2 + far * 0.26), s: (100 - far * 66) * S * (0.75 + cr() * 0.45), rr: cr(), far: far };
      if (o.calm) { // 時計のまわりは あける
        var hw = c.s * 1.8;
        if (c.y > h * 0.08 && c.y < h * 0.64 && Math.abs(c.x - w / 2) < w * 0.24 + hw * 0.7) c.x = c.x < w / 2 ? Math.min(c.x, w * 0.24 - hw * 0.7) : Math.max(c.x, w * 0.76 + hw * 0.7);
      }
      cs.push(c);
    }
    cs.sort(function (a, b) { return b.far - a.far; });
    cs.forEach(function (c) {
      var hz = 0.1 + 0.38 * c.far, col = { hi: mix(hi, I.bottom, hz * 0.7), mid: mix(mid, I.bottom, hz), lo: mix(lo, I.bottom, hz) };
      each(c.x, c.s * 2.4, function (x) {
        var dx = L ? L.x - c.x : -1, dy = L ? L.y - c.y - c.s : -1, d = Math.sqrt(dx * dx + dy * dy) || 1;
        puffCloud(ctx, x, c.y, c.s, rng(Math.floor(c.rr * 1e9)), col, dx / d * 0.8, Math.min(-0.25, dy / d), 0.35);
      });
    });
  }

  function drawLand(E, land, I) {
    if (land === 'none') return;
    var ctx = E.ctx, w = E.w, h = E.h, S = E.S, o = E.o, k = I.k, season = I.season, lr = rng(E.seed * 31 + 5), hy = I.horizon, bot = I.bottom, L = I.light, i, j;
    var snowy = o.weather === 'snow' || season === 'winter' && (land === 'snowland' || land === 'mountains' || land === 'lake' || land === 'paddy' || land === 'falls' || land === 'oldtown') || land === 'ice', dark = k.light < 0.45, dim = 0.17 + 0.83 * Math.pow(k.light, 0.8), warm = I.sun ? I.sun.warm * (1 - I.wt[3]) : 0;
    var lxs = L && L.x > w / 2 ? 1 : -1; // 光のくる側（1 = 右）
    var night = mix('#0a1024', bot, 0.12), flat = I.wt[0] * 0.3;
    // 時刻と天気に合わせた色。d = 遠さ（空の色にとける量）
    function C(c, d) { c = mix(c, '#5c7fd0', (1 - dim) * 0.5); return mix(mix(night, mix(mix(c, '#ff9a62', warm * 0.16), I.gray, flat), dim + (1 - dim) * 0.38 * lum(c) * lum(c)), mix(bot, I.mid, 0.4), d || 0); }
    function poly(pts, col, col2, y0, y1) {
      ctx.beginPath(); pts.forEach(function (p, n) { if (n) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath();
      if (col2) { var g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, col); g.addColorStop(1, col2); ctx.fillStyle = g; } else ctx.fillStyle = col;
      ctx.fill();
    }
    function curve(base, a1, f1, p1, f2, p2) { return function (x) { var u = x / w * TAU; return base - a1 * Math.sin(f1 * u + p1) - a1 * 0.34 * Math.sin(f2 * u + p2); }; }
    function hill(fn, col, col2, depth) {
      var pts = [[0, h + 2]], top = h; for (var x = 0; x <= w + 1; x += w / 160) { var y = fn(x); top = Math.min(top, y); pts.push([x, y]); } pts.push([w + 2, h + 2]);
      poly(pts, col, col2, top, top + (depth || h * 0.2));
    }
    function mist(y, hh, a) { var g = ctx.createLinearGradient(0, y - hh, 0, y + hh); g.addColorStop(0, rgba(bot, 0)); g.addColorStop(0.55, rgba(bot, a)); g.addColorStop(1, rgba(bot, 0)); ctx.fillStyle = g; ctx.fillRect(0, y - hh, w, hh * 2); }
    // もみの木（段々の葉）
    function pine(x, y, s, col, snow) {
      var ht = s * 2.7, wd = s * 0.78, T = 5, t, side;
      ctx.fillStyle = C('#4a382b', 0.05); ctx.fillRect(x - s * 0.07, y - s * 0.3, s * 0.14, s * 0.36);
      function body(from, to) {
        ctx.beginPath(); ctx.moveTo(x, y - ht);
        for (side = 1; side >= -1; side -= 2) for (var q = 0; q < T; q++) {
          t = side > 0 ? q : T - 1 - q;
          var yy = y - ht + (t + 1) / T * ht * 0.9, ww = wd * (0.24 + 0.76 * (t + 1) / T), inn = ww * 0.5;
          if (side > 0) { ctx.lineTo(x + ww * to, yy); ctx.lineTo(x + inn * to, yy - s * 0.09); }
          else { ctx.lineTo(x - inn * from, yy - s * 0.09); ctx.lineTo(x - ww * from, yy); }
        }
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = col; body(1, 1);
      ctx.fillStyle = rgba(lxs > 0 ? '#ffffff' : '#000000', lxs > 0 ? 0.09 * dim : 0.16); body(0, 1);
      if (snow) for (t = 0; t < T; t++) {
        var sy = y - ht + (t + 1) / T * ht * 0.9, sw = wd * (0.24 + 0.76 * (t + 1) / T);
        ctx.fillStyle = snow; ctx.beginPath(); ctx.moveTo(x, sy - ht / T * 0.98); ctx.quadraticCurveTo(x + sw * 0.5, sy - s * 0.3, x + sw * 0.94, sy - s * 0.02); ctx.quadraticCurveTo(x + sw * 0.4, sy - s * 0.2, x, sy - s * 0.24); ctx.quadraticCurveTo(x - sw * 0.4, sy - s * 0.2, x - sw * 0.94, sy - s * 0.02); ctx.quadraticCurveTo(x - sw * 0.5, sy - s * 0.3, x, sy - ht / T * 0.98); ctx.fill();
      }
    }
    // まるい木（葉のかたまりに 光と影）
    function tree(x, y, s, base, rr) {
      ctx.strokeStyle = C('#54402f'); ctx.lineCap = 'round'; ctx.lineWidth = s * 0.15; ctx.beginPath(); ctx.moveTo(x, y + s * 0.05); ctx.lineTo(x, y - s * 0.9); ctx.stroke();
      ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(x, y - s * 0.55); ctx.lineTo(x + s * 0.32, y - s * 0.95); ctx.moveTo(x, y - s * 0.65); ctx.lineTo(x - s * 0.3, y - s); ctx.stroke();
      var bl = [[0, -1.5, 0.52], [-0.45, -1.18, 0.42], [0.46, -1.2, 0.42], [-0.2, -1.05, 0.4], [0.22, -1.02, 0.4], [-0.28, -1.55, 0.36], [0.3, -1.6, 0.34]].map(function (b) { return [x + (b[0] + (rr() - 0.5) * 0.12) * s, y + (b[1] + (rr() - 0.5) * 0.1) * s, b[2] * s]; });
      [[mix(base, '#1b2a3a', 0.36), 0, 1], [base, 0.09, 0.84], [mix(base, '#fff3c4', 0.3), 0.2, 0.46]].forEach(function (p) {
        ctx.fillStyle = C(p[0]); ctx.beginPath(); bl.forEach(function (b, n) { if (p[1] === 0.2 && (n === 3 || n === 4)) return; var bx = b[0] + lxs * b[2] * p[1], by = b[1] - b[2] * p[1] * 1.2, r = b[2] * p[2]; ctx.moveTo(bx + r, by); ctx.arc(bx, by, r, 0, TAU); }); ctx.fill();
      });
    }
    function glowWin(x, y, ww, hh) { puff(ctx, x + ww / 2, y + hh / 2, ww * 2.6, ww * 2.6, '#ffc46b', 0.35, 0); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(x, y, ww, hh); }
    function house(x, y, s, wall, roof, smoke) {
      var bw = s, bh = s * 0.55, sd = lxs;
      ctx.fillStyle = C(mix(wall, '#000000', 0.18)); ctx.fillRect(x - bw / 2, y - bh, bw, bh + s * 0.05);
      ctx.fillStyle = C(wall); ctx.fillRect(sd > 0 ? x - bw * 0.1 : x - bw / 2, y - bh, bw * 0.6, bh + s * 0.05);
      ctx.fillStyle = C(mix(roof, '#33404f', 0.35)); ctx.fillRect(x + s * 0.2, y - bh - s * 0.52, s * 0.12, s * 0.35);
      poly([[x - bw * 0.62, y - bh + s * 0.04], [x - bw * 0.36, y - bh - s * 0.44], [x + bw * 0.36, y - bh - s * 0.44], [x + bw * 0.62, y - bh + s * 0.04]], C(roof), C(mix(roof, '#25303f', 0.22)), y - bh - s * 0.44, y - bh);
      [-0.3, 0.12].forEach(function (u) { if (dark) glowWin(x + u * bw, y - bh * 0.72, bw * 0.18, bh * 0.36); else { ctx.fillStyle = C('#8fb3cc'); ctx.fillRect(x + u * bw, y - bh * 0.72, bw * 0.18, bh * 0.36); } });
      if (smoke) for (var q = 0; q < 6; q++) puff(ctx, x + s * 0.26 + q * q * s * 0.035, y - bh - s * (0.62 + q * 0.2), s * (0.1 + q * 0.045), s * (0.1 + q * 0.04), mix(bot, '#ffffff', dark ? 0.2 : 0.6), 0.32 - q * 0.045, 0.1);
    }
    // 水面。遠くは細かく、近くは大きい波。太陽・月の下に 光の道
    function water(y0, deep, shallow) {
      var g = ctx.createLinearGradient(0, y0, 0, h); var wm = 0.45 * warm; g.addColorStop(0, mix(C(shallow, 0.55), I.bottom, wm)); g.addColorStop(0.22, mix(C(shallow, 0.28), I.mid, 0.12 + wm)); g.addColorStop(1, mix(C(deep, 0.04), I.top, 0.1 + wm));
      ctx.fillStyle = g; ctx.fillRect(0, y0, w, h - y0 + 1);
      function lens(x, y, len, th) { ctx.moveTo(x - len, y); ctx.quadraticCurveTo(x, y - th, x + len, y); ctx.quadraticCurveTo(x, y + th * 0.6, x - len, y); }
      [[mix(bot, '#ffffff', 0.25), 0.26, 150], [C(deep, 0), 0.28, 120]].forEach(function (p) {
        for (var b = 0; b < 3; b++) { ctx.fillStyle = rgba(p[0], p[1] * (0.6 + b * 0.25)); ctx.beginPath(); for (var n = 0; n < p[2] / 3; n++) { var t = Math.pow((b + lr()) / 3, 1.7), y = y0 + t * (h - y0); lens(lr() * w, y, (6 + t * 62) * S * (0.5 + lr()), (0.5 + t * 3.2) * S); } ctx.fill(); }
      });
      glitter(y0, lens);
      ctx.fillStyle = rgba(mix(bot, '#ffffff', 0.4), 0.4); ctx.fillRect(0, y0, w, 1.2 * S);
    }
    function glitter(y0, lens) { // 太陽・月の下の 光の道
      if (L) {
        var a = (I.shine == null ? 1 : I.shine) * (I.sun ? 0.75 * (1 - I.wt[3] * 0.85) : 0.42 * (1 - I.wt[3]) * (0.35 + 0.65 * (0.5 - 0.5 * Math.cos((o.moonPhase == null ? 0.5 : o.moonPhase) * TAU)))), lc = mix(L.col, '#ffffff', 0.25), low = I.sun ? 0.45 + 0.55 * I.sun.warm : 0.7;
        if (a > 0.03) {
          puff(ctx, L.x, y0 + (h - y0) * 0.35, w * 0.16, (h - y0) * 0.8 > (h - y0) * 0.34 ? (h - y0) * 0.34 : 1, L.col, 0.3 * a * low, 0);
          for (var bb = 0; bb < 4; bb++) { ctx.fillStyle = rgba(lc, a * low * (0.95 - bb * 0.17)); ctx.beginPath(); for (var m = 0; m < 34; m++) { var tt = Math.pow((bb + lr()) / 4, 1.5), yy = y0 + tt * (h - y0), sp = (14 + tt * 105) * S; lens(L.x + (lr() + lr() - 1) * sp, yy, (4 + tt * 26) * S * (0.4 + lr() * 0.8), (0.6 + tt * 2) * S); } ctx.fill(); }
        }
      }
    }
    // 山なみ。1つずつ独立した山を 奥（高い）から手前（低い）へ重ねる。
    // すそへ なだらかに広がる輪かく → 雪 → 尾根で分かれた影 → 小さな尾根の光と影 の順に描く
    function range(base, amp, count, col, d, snowA, seedShift, soft) {
      var r = rng(E.seed * 17 + seedShift), list = [], q, hero = 0.24 + r() * 0.1 + (r() < 0.5 ? 0.42 : 0), M = 28, rough = soft ? 0.03 : 0.075;
      function noise(n) { var a = ridge(r, n, 0.56), m = 0.0001; a.forEach(function (v) { m = Math.max(m, Math.abs(v)); }); return a.map(function (v) { return v / m; }); }
      amp = Math.min(amp, w * 0.42);
      if (!soft) list.push([hero * w, amp]);
      for (q = 0; q < count; q++) { var ux = (q + 0.5 + (r() - 0.5) * 0.55) / count; if (!soft && Math.abs(ux - hero) < 0.1) ux += ux < hero ? -0.09 : 0.09; list.push([ux * w, amp * (soft ? 0.55 + r() * 0.45 : 0.42 + r() * 0.34)]); }
      list.sort(function (a, b) { return b[1] - a[1]; });
      list.forEach(function (m) {
        var X = m[0], H = m[1], Y = base - H, wide = soft ? 2.5 : 1.75, wl = H * (wide + r() * 0.5), wr = H * (wide + r() * 0.5), low = base + amp * 0.3, i2, sil = [], nl = noise(5), nr = noise(5), pw = soft ? 1.1 : 1.32;
        function side(sg, wd, nz) { var o2 = []; for (var z = 0; z <= M; z++) { var t = z / M, k2 = z / M * 32, z0 = Math.floor(k2), nv = nz[z0] + ((nz[z0 + 1] || 0) - nz[z0]) * (k2 - z0); o2.push([X + sg * wd * t, Y + H * (soft ? 0.5 - 0.5 * Math.cos(Math.PI * t) : 1 - Math.pow(1 - t, pw)) + nv * H * rough * Math.min(1, t * 5) * (1 - t * 0.5)]); } return o2; }
        var lft = side(-1, wl, nl), rgt = side(1, wr, nr); sil = lft.slice().reverse().concat(rgt.slice(1));
        poly(sil.concat([[X + wr, low], [X - wl, low]]), C(col, d), C(col, Math.min(0.97, d + 0.42)), Y, base);
        function yAt(x) { var u = x < X ? (X - x) / wl : (x - X) / wr, sd = x < X ? lft : rgt, k3 = Math.min(M - 0.001, Math.max(0, u * M)), z = Math.floor(k3); return sd[z][1] + (sd[z + 1][1] - sd[z][1]) * (k3 - z); }
        // 雪: 谷すじに そって 長さのちがう すじで とける
        if (snowA > 0) {
          var line = Y + H * snowA, top2 = sil.filter(function (p) { return p[1] < line; });
          if (top2.length > 2) {
            var xa = top2[0][0], xb = top2[top2.length - 1][0], edge = [], en = ridge(r, 5, 0.82), em = 0.0001, gl = ridge(r, 4, 0.9), gm = 0.0001;
            en.forEach(function (v) { em = Math.max(em, Math.abs(v)); }); gl.forEach(function (v) { gm = Math.max(gm, Math.abs(v)); });
            for (i2 = 31; i2 > 0; i2--) { var eu = i2 / 32, ex = xa + (xb - xa) * eu, mid = Math.sin(Math.PI * eu), ev = en[i2] / em * 0.09 + gl[Math.floor(i2 / 2)] / gm * 0.12 + (i2 % 2 ? 0.03 : -0.03); edge.push([ex, Math.max(yAt(ex) + H * 0.004, line - H * 0.04 + H * ev * (0.25 + mid))]); }
            poly(top2.concat(edge), C('#fbfdff', d * 0.62), C('#eef4fc', Math.min(0.9, d + 0.1)), Y, line + H * 0.15);
          }
        }
        // 大きな尾根。山頂から 光の側へ少し寄りながら、折れ曲がって下りる
        var aw = -lxs, far = lxs > 0 ? lft : rgt, sp = [], jag = noise(4), SN = 16, dirS = lxs * (0.1 + r() * 0.16);
        for (i2 = 0; i2 <= SN; i2++) { var ts = i2 / SN; sp.push([X + H * (dirS * ts * (1 + ts) + jag[i2] * 0.075 * Math.min(1, ts * 4)), Y + H * 1.05 * ts]); }
        var sc = C(mix(col, '#22355f', 0.62), d * 0.75), sg2 = ctx.createLinearGradient(0, Y, 0, base); sg2.addColorStop(0, rgba(sc, soft ? 0.34 : 0.5)); sg2.addColorStop(0.55, rgba(sc, soft ? 0.2 : 0.32)); sg2.addColorStop(1, rgba(sc, 0));
        poly(far.concat([[far[M][0], base]], sp.slice().reverse()), sg2);
        // 小さな尾根: 影の側に 光のすじ、光の側に 影のすじ
        var lit = snowA > 0.3 ? C('#fbfdff', d * 0.62) : C(mix(col, '#fff4dc', 0.4), d * 0.8);
        for (i2 = 0; i2 < (soft ? 4 : 9); i2++) {
          var dark2 = i2 % 2 === 0, dr = dark2 ? lxs : aw, si = 1 + Math.floor(r() * 9), P0 = sp[si], ln = H * (0.2 + r() * 0.26), sl = 0.5 + r() * 0.45, th = H * (0.05 + r() * 0.05);
          var P1 = [P0[0] + dr * ln * sl, P0[1] + ln], P2 = [P0[0] + dr * (ln * sl * 0.45 - th * 0.35), P0[1] + ln * 0.72 + th], Pm = [P0[0] + dr * ln * sl * 0.52, P0[1] + ln * 0.42];
          if (yAt(P1[0]) > P1[1] - 1 || yAt(Pm[0]) > Pm[1] - 1) continue;
          var fg2 = ctx.createLinearGradient(0, P0[1], 0, P1[1] + th), c2 = dark2 ? sc : lit, al = (dark2 ? 0.42 : 0.5) * (soft ? 0.6 : 1) * clamp((base - P0[1]) / H, 0, 1); fg2.addColorStop(0, rgba(c2, al)); fg2.addColorStop(1, rgba(c2, 0));
          poly([P0, Pm, P1, [P0[0] + dr * ln * sl * 0.72, P0[1] + ln * 0.92], P2, [P0[0] + dr * ln * sl * 0.2, P0[1] + ln * 0.5]], fg2);
        }
      });
    }
    function grassTufts(fn, n, y0) { ctx.beginPath(); for (var q = 0; q < n; q++) { var gx = lr() * w, gy = fn(gx) + Math.pow(lr(), 0.8) * (h - fn(gx)), s = (3 + (gy - y0) / (h - y0) * 7) * S; ctx.moveTo(gx - s * 0.5, gy); ctx.lineTo(gx - s * 0.7, gy - s); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - s * 1.3); ctx.moveTo(gx + s * 0.5, gy); ctx.lineTo(gx + s * 0.8, gy - s * 0.9); } ctx.strokeStyle = rgba(C(snowy ? '#b9c8da' : season === 'autumn' ? '#c4a24a' : '#9cc46a'), 0.45); ctx.lineWidth = 1.1 * S; ctx.lineCap = 'round'; ctx.stroke(); }
    function flowers(fn, n, cols) { for (var q = 0; q < n; q++) { var fx = lr() * w, y0 = fn(fx), t = Math.pow(lr(), 0.7), fy = y0 + (h - y0) * (0.12 + 0.88 * t); ctx.fillStyle = C(cols[q % cols.length]); ctx.beginPath(); ctx.arc(fx, fy, (0.9 + t * 1.9) * S, 0, TAU); ctx.fill(); } }
    // ---- みずうみ・田んぼ などで使う部品 ----
    // まんなかが低く、左右へ高くなる丘の線
    function rise(y0, mid, edge, low, ph) { return function (x) { var u = x / w, d = Math.min(1, Math.abs(u - mid) / 0.5); return y0 - h * (low + (edge - low) * Math.pow(d, 1.5)) - (Math.sin(u * 9 + ph) * 5 + Math.sin(u * 23 + ph * 2) * 3) * S; }; }
    function slope(y0, fn, c1, c2) { var pts = [[-2, y0]], top = y0, x; for (x = 0; x <= w + 1; x += w / 120) { var y = fn(x); top = Math.min(top, y); pts.push([x, y]); } pts.push([w + 2, y0]); poly(pts, c1, c2, top, y0); }
    function wood(y0, fn, n, size, d, deep) { // 斜面の林。奥（上）から手前（下）へ
      var ts = [], q; n = Math.round(n * w / (S * 1265));
      for (q = 0; q < n; q++) { var x = (q + lr()) / n * w, t = deep ? Math.pow(lr(), 0.8) : 0; ts.push([x, fn(x) + t * (y0 - 3 * S - fn(x)), size * S * (0.7 + lr() * 0.6) * (0.85 + 0.3 * t), lr(), lr()]); }
      ts.sort(function (a, b) { return a[1] - b[1]; });
      ts.forEach(function (t) {
        if (season === 'autumn' && t[3] < 0.5 || season === 'spring' && t[3] < 0.14) tree(t[0], t[1], t[2] * 1.05, leafCol(), lr);
        else pine(t[0], t[1], t[2], C(mix('#2c5a4a', '#47785a', t[4]), d), snowy ? C('#f4f8fd', d) : null);
      });
    }
    function bank(side, bw, bh, trees, dry) { // dry = 水ぎわでない岸（石と水の線なし）
      var q;
      var X = function (u) { return side ? w - u * bw : u * bw; }, ph = lr() * 7, top = function (u) { return h - bh * Math.pow(Math.max(0, 1 - Math.pow(u, 1.7)), 0.75) - Math.sin(u * 8 + ph) * 3 * S * (1 - u); };
      function shape(dy, c1, c2) { var pts = [[X(-0.02), h + 4], [X(-0.02), top(0) + dy]], z; for (z = 0; z <= 30; z++) pts.push([X(z / 30), top(z / 30) + dy]); pts.push([X(1.02), h + 4]); poly(pts, c1, c2, h - bh, h); }
      if (!dry) shape(-1 * S, rgba(mix(I.mid, '#ffffff', 0.3), 0.35), rgba(mix(I.mid, '#ffffff', 0.3), 0.35));
      shape(2 * S, C(snowy ? '#c3d2e3' : '#8a7a60'), C(snowy ? '#a9bdd4' : '#5d5140'));
      shape(8 * S, C(snowy ? '#f8fbff' : season === 'autumn' ? '#a3924a' : season === 'spring' ? '#7fb862' : '#6aa452'), C(snowy ? '#c4d4e8' : season === 'autumn' ? '#6f6a35' : '#3f7a42'));
      if (!dry) for (q = 0; q < 7; q++) { var su = 0.35 + lr() * 0.55, sr = (5 + lr() * 9) * S, sx = X(su), sy = top(su) + 7 * S + lr() * 6 * S; ctx.fillStyle = C('#77787c'); ctx.beginPath(); ell(ctx, sx, sy, sr, sr * 0.6); ctx.fill(); ctx.fillStyle = C(snowy ? '#f4f8fd' : '#a6a7a8'); ctx.beginPath(); ell(ctx, sx + lxs * sr * 0.12, sy - sr * 0.2, sr * 0.72, sr * 0.34); ctx.fill(); }
      // 草は 岸の上だけ
      ctx.strokeStyle = rgba(C(snowy ? '#b9c8da' : season === 'autumn' ? '#d0ac52' : '#a5cc70'), 0.6); ctx.lineWidth = 1.3 * S; ctx.lineCap = 'round'; ctx.beginPath();
      for (q = 0; q < 110 * bw / (420 * S); q++) { var gu = lr() * 0.93, gt = top(gu) + 12 * S, gy = gt + lr() * Math.max(0, h - gt), gs = (5 + (gy - gt) / bh * 6) * S, gx = X(gu); ctx.moveTo(gx - gs * 0.4, gy); ctx.lineTo(gx - gs * 0.7, gy - gs); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - gs * 1.4); ctx.moveTo(gx + gs * 0.4, gy); ctx.lineTo(gx + gs * 0.8, gy - gs * 0.9); }
      ctx.stroke();
      if (!snowy && season !== 'autumn') for (q = 0; q < 34 * bw / (420 * S); q++) { var fu = lr() * 0.88, ft = top(fu) + 14 * S, fy = ft + lr() * Math.max(0, h - ft); ctx.fillStyle = C((season === 'spring' ? ['#ffd6e2', '#ffffff', '#ffe27a'] : ['#ffffff', '#cfd8ff', '#ffe27a'])[q % 3]); ctx.beginPath(); ctx.arc(X(fu), fy, (1.4 + lr() * 1.4) * S, 0, TAU); ctx.fill(); }
      trees.forEach(function (t) { // [横, 奥ゆき 0〜1, 大きさ, まるい木か]
        var tx = X(t[0]), tt = top(t[0]) + 12 * S, ty = tt + Math.max(t[1] * (h - tt), 20 * S), ts = t[2] * S * (0.92 + lr() * 0.16);
        puff(ctx, tx - lxs * ts * 0.5, ty + 1 * S, ts * 0.95, ts * 0.13, snowy ? C('#7f9abf') : C('#1f3a2a'), 0.45, 0.2);
        if (t[3] && !snowy) tree(tx, ty, ts, season === 'spring' || season === 'autumn' ? leafCol() : '#5c9a4c', lr); else pine(tx, ty, ts, C('#2a5644'), snowy ? C('#f4f8fd') : null);
      });
      return { X: X, top: top };
    }
    // みずうみ。向こう岸（山・林・小屋）を 上下さかさに1回、そのまま1回描いて、水に映す
    function lake() {
      var y0 = I.water[0], wide = w / (S * 1265), mid = 0.5 + (lr() - 0.5) * 0.12, seedA = E.seed * 41 + 9, p1 = lr() * 7, p2 = lr() * 7, i, j;
      var f1 = rise(y0, mid, 0.15, 0.045, p1), f2 = rise(y0, mid, 0.085, 0.018, p2);
      var cabin = w * (lxs > 0 ? 0.31 : 0.69);
      function shoreFar() {
        lr = rng(seedA);
        range(y0 - h * 0.07, h * 0.22, 4, '#6f8fb4', 0.4, season === 'winter' || snowy ? 0.74 : season === 'spring' ? 0.42 : 0.2, 61);
        mist(y0 - h * 0.075, h * 0.07, 0.5);
        slope(y0, f1, C(snowy ? '#e6eef7' : season === 'autumn' ? '#a08a4a' : '#5d8f74', 0.32), C(snowy ? '#b9cbe0' : '#47785f', 0.36)); wood(y0, f1, 210, 10, 0.3, true);
        slope(y0, f2, C(snowy ? '#f0f5fb' : season === 'autumn' ? '#a89447' : '#5f965c', 0.14), C(snowy ? '#c6d5e6' : '#4a7f4c', 0.12)); wood(y0, f2, 150, 14, 0.12, true);
        house(cabin, y0 - 5 * S, 34 * S, '#a2745a', snowy ? '#f6f9fd' : '#7a4a3a', true);
      }
      // 水: 空の色を映す
      var g = ctx.createLinearGradient(0, y0, 0, h), wd = C('#2f6d8c', 0);
      g.addColorStop(0, mix(I.bottom, wd, 0.2)); g.addColorStop(0.45, mix(I.mid, wd, 0.36)); g.addColorStop(1, mix(I.top, wd, 0.5));
      ctx.fillStyle = g; ctx.fillRect(0, y0 - 1, w, h - y0 + 2);
      ctx.save(); ctx.translate(0, y0 * 1.86); ctx.scale(1, -0.86); shoreFar(); ctx.restore();
      var calm = 1 - 0.55 * I.wt[3], ov = ctx.createLinearGradient(0, y0, 0, h); // 手前ほど うすく映る。雨・くもりは ぼんやり
      ov.addColorStop(0, rgba(mix(I.bottom, wd, 0.45), 0.5 - 0.26 * calm)); ov.addColorStop(0.5, rgba(mix(I.mid, wd, 0.5), 0.72 - 0.3 * calm)); ov.addColorStop(1, rgba(mix(I.top, wd, 0.6), 0.9 - 0.12 * calm));
      ctx.fillStyle = ov; ctx.fillRect(0, y0 - 1, w, h - y0 + 2);
      lr = rng(seedA + 1);
      function lens(x, y, len, th) { ctx.moveTo(x - len, y); ctx.quadraticCurveTo(x, y - th, x + len, y); ctx.quadraticCurveTo(x, y + th * 0.6, x - len, y); }
      [[mix(I.bottom, '#ffffff', 0.25), 0.2], [mix(I.mid, wd, 0.7), 0.26]].forEach(function (c) {
        for (var b = 0; b < 3; b++) { ctx.fillStyle = rgba(c[0], c[1] * (0.7 + b * 0.2)); ctx.beginPath(); for (var n = 0; n < 60 * wide; n++) { var t = Math.pow((b + lr()) / 3, 1.5); lens(lr() * w, y0 + t * (h - y0), (10 + t * 80) * S * (0.5 + lr()), (0.5 + t * 2.4) * S); } ctx.fill(); }
      });
      glitter(y0, lens);
      shoreFar();
      ctx.fillStyle = C(snowy ? '#eef4fb' : '#b9a988', 0.15); ctx.beginPath(); // 向こう岸の 水ぎわ
      ctx.moveTo(0, y0 - 3 * S); for (j = 0; j <= 60; j++) ctx.lineTo(j / 60 * w, y0 - (2.5 + 1.5 * Math.sin(j * 1.7) + lr()) * S); for (j = 60; j >= 0; j--) ctx.lineTo(j / 60 * w, y0 + (1 + lr() * 1.4) * S); ctx.closePath(); ctx.fill();
      ctx.fillStyle = rgba(mix(I.bottom, '#ffffff', 0.5), 0.35); ctx.fillRect(0, y0 + 2.2 * S, w, 1 * S);
      near(lens);
    }
    // 手前の岸（左右の すみ。光と反対がわが 大きい）と、桟橋・小舟
    function near(lens) {
      var big = lxs > 0 ? 0 : 1, i, j, q;
      var cap = Math.min(w * 0.4, 520 * S), cs = Math.min(w * 0.27, 330 * S);
      // 桟橋（大きい岸から 湖のまんなかへ）
      var dr = big ? -1 : 1, bx = big ? w - cap * 0.72 : cap * 0.72, by = h - h * 0.062, dl = Math.min(150 * S, w * 0.2), dh = 13 * S, ex = bx + dr * dl;
      ctx.fillStyle = rgba(C('#14323f'), 0.34); ctx.beginPath(); ell(ctx, (bx + ex) / 2, by + dh + 13 * S, dl * 0.6, 7 * S); ctx.fill();
      ctx.fillStyle = C('#4f3c2d'); for (i = 0; i < 4; i++) { var px = bx + dr * dl * (0.1 + i * 0.29); ctx.fillRect(px - 2 * S, by, 4 * S, dh + 13 * S); }
      poly([[bx - dr * 40 * S, by - 2 * S], [ex - dr * 10 * S, by - 2 * S], [ex, by + dh], [bx - dr * 40 * S, by + dh]], C(snowy ? '#eef3fa' : '#b08a62'), C(snowy ? '#cfdcea' : '#96714d'), by, by + dh);
      ctx.fillStyle = C('#6d5038'); ctx.fillRect(Math.min(bx - dr * 40 * S, ex), by + dh, Math.abs(ex - bx + dr * 40 * S), 3.5 * S);
      ctx.strokeStyle = rgba(C('#5f4631'), snowy ? 0.2 : 0.6); ctx.lineWidth = 1 * S; ctx.beginPath(); for (i = 0; i < 17; i++) { var lx = bx + dr * (dl * i / 17 - 20 * S); ctx.moveTo(lx, by - 1 * S); ctx.lineTo(lx + dr * 5 * S, by + dh); } ctx.stroke();
      // 小舟
      var ox = ex + dr * 62 * S, oy = by + 3 * S, bs = 42 * S;
      ctx.fillStyle = rgba(C('#14323f'), 0.4); ctx.beginPath(); ell(ctx, ox, oy + bs * 0.34, bs * 0.98, bs * 0.14); ctx.fill();
      ctx.fillStyle = C('#5b3a2a'); ctx.beginPath(); ell(ctx, ox, oy, bs * 0.95, bs * 0.15); ctx.fill();
      ctx.fillStyle = C(snowy ? '#f2f6fc' : '#c79a6c'); [-0.35, 0.3].forEach(function (u) { ctx.fillRect(ox + u * bs - 4 * S, oy - bs * 0.1, 8 * S, bs * 0.22); });
      ctx.fillStyle = C('#c65a3e'); ctx.beginPath(); ctx.moveTo(ox - bs, oy - bs * 0.05); ctx.quadraticCurveTo(ox, oy + bs * 0.32, ox + bs, oy - bs * 0.05); ctx.quadraticCurveTo(ox + bs * 0.86, oy + bs * 0.32, ox + bs * 0.55, oy + bs * 0.34); ctx.lineTo(ox - bs * 0.55, oy + bs * 0.34); ctx.quadraticCurveTo(ox - bs * 0.86, oy + bs * 0.32, ox - bs, oy - bs * 0.05); ctx.fill();
      ctx.strokeStyle = C('#f3e3cc'); ctx.lineWidth = 2 * S; ctx.beginPath(); ctx.moveTo(ox - bs, oy - bs * 0.05); ctx.quadraticCurveTo(ox, oy + bs * 0.32, ox + bs, oy - bs * 0.05); ctx.stroke();
      bank(big, cap, h * 0.15, [[0.42, 0.24, 27, 0], [0.24, 0.06, 40, 0], [0.33, 0.42, 34, 1], [0.08, 0.4, 56, 0]]);
      bank(1 - big, cs, h * 0.095, [[0.42, 0.3, 26, 1], [0.17, 0.32, 46, 0]]);
    }
    // 田んぼと里山。奥から 山・里の林・農家・田（春は水、夏は緑、秋は金色、冬は雪）
    function paddy() {
      var scares = 0, y0 = h * 0.735, mid = 0.5 + (lr() - 0.5) * 0.16, i, j, q, k2, sum = !snowy && season !== 'spring' && season !== 'autumn', gd = h - y0, vx = w * (0.5 + (lr() - 0.5) * 0.1);
      range(y0 - h * 0.05, h * 0.15, 5, '#6d8fa8', 0.48, snowy ? 0.6 : 0, 71, true);
      mist(y0 - h * 0.07, h * 0.07, 0.5);
      var f1 = rise(y0, mid, 0.13, 0.035, lr() * 7), f2 = rise(y0, mid + 0.06, 0.07, 0.014, lr() * 7);
      slope(y0, f1, C(snowy ? '#e6eef7' : season === 'autumn' ? '#a08a4a' : '#5d8f74', 0.34), C(snowy ? '#b9cbe0' : '#47785f', 0.38)); wood(y0, f1, 190, 10, 0.32, true);
      slope(y0, f2, C(snowy ? '#f0f5fb' : season === 'autumn' ? '#a89447' : '#5f965c', 0.16), C(snowy ? '#c6d5e6' : '#4a7f4c', 0.14)); wood(y0, f2, 110, 14, 0.14, true);
      // あぜ（田の間の道）の色で 下地をぬる
      var rg = ctx.createLinearGradient(0, y0, 0, h), rc = snowy ? ['#dfe9f4', '#c9d7e8'] : season === 'autumn' ? ['#a39a55', '#8b8240'] : ['#78a65c', '#5d9348'];
      rg.addColorStop(0, C(rc[0], 0.16)); rg.addColorStop(1, C(rc[1])); ctx.fillStyle = rg; ctx.fillRect(0, y0 - 1, w, gd + 2);
      // 田。奥ほど小さく、たての線は 1点（vx, y0）へ集まる
      var zs = [0.045, 0.1, 0.18, 0.3, 0.48, 0.74, 1.12], W0 = Math.max(w * 0.42, 400 * S);
      function X(u, s) { return vx + u * W0 * s; }
      for (i = 0; i < zs.length - 1; i++) {
        var a = zs[i], b = zs[i + 1], off = lr(), gap = 0.06, sa = a + (b - a) * 0.07, sb = b - (b - a) * 0.04, n = Math.ceil(w / (W0 * a) / 2) + 1, edges = [];
        for (k2 = -n; k2 <= n + 1; k2++) edges.push(k2 + off + (lr() - 0.5) * 0.35);
        for (k2 = 0; k2 < edges.length - 1; k2++) {
          var u0 = edges[k2] + gap / 2, u1 = edges[k2 + 1] - gap / 2, ya = y0 + sa * gd, yb = y0 + sb * gd, cut = lr() < 0.3 && i > 0 && season === 'autumn', tone = lr(), rack = lr();
          if (Math.max(X(u1, sa), X(u1, sb)) < 0 || Math.min(X(u0, sa), X(u0, sb)) > w) continue;
          var quad = [[X(u0, sa), ya], [X(u1, sa), ya], [X(u1, sb), yb], [X(u0, sb), yb]], d = 0.2 * (1 - Math.min(1, b * 1.6)), lip = (1 + 7 * b) * S;
          if (season === 'spring' && !snowy) {
            // 水を張った田。上のふちに あぜの影、空の色
            poly(quad.map(function (p, m) { return [p[0], p[1] - (m < 2 ? lip * 0.4 : -lip * 0.3)]; }), C('#6d5a43', d));
            poly(quad, mix(mix(I.bottom, I.mid, Math.min(1, a * 1.2)), C('#4f7f86'), 0.16), mix(mix(I.bottom, I.mid, Math.min(1, b * 1.2 + 0.1)), C('#4f7f86'), 0.24), ya, yb);
            if (i < 2) poly([quad[0], quad[1], [X(u1, sa + (sb - sa) * 0.6), ya + (yb - ya) * 0.6], [X(u0, sa + (sb - sa) * 0.6), ya + (yb - ya) * 0.6]], rgba(C('#3f6f5c', 0.2), 0.42));
          } else if (snowy) poly(quad, C('#fbfdff', d), C('#e3ecf6', d), ya, yb);
          else if (season === 'autumn' && cut) poly(quad, C('#c0a468', d), C('#a88a50', d), ya, yb);
          else {
            var gc = season === 'autumn' ? mix('#e2b647', '#cfa437', tone) : mix('#7cbf4e', '#5fae48', tone), side = (3 + 16 * b) * S * (season === 'autumn' ? 0.9 : 0.7);
            poly([[X(u0, sb), yb], [X(u1, sb), yb], [X(u1, sb), yb - side], [X(u0, sb), yb - side]], C(mix(gc, '#2c4a2a', 0.5), d)); // 稲の手前の面
            poly([[quad[0][0], ya - side * 0.5], [quad[1][0], ya - side * 0.5], [X(u1, sb), yb - side * 0.7], [X(u0, sb), yb - side * 0.7]], C(mix(gc, '#fff2b0', 0.16), d), C(gc, d), ya, yb);
          }
          // 稲の列（春は苗、夏は葉、秋は穂や切り株）
          var young = season === 'spring' && !snowy, rows = (young ? [0, 2, 3, 4, 5, 6] : [2, 3, 5, 7, 9, 12])[i], cols = (young ? [0, 8, 10, 12, 13, 14] : [5, 9, 13, 17, 19, 22])[i];
          for (var pass = 0; pass < (young || cut || snowy ? 1 : 2); pass++) {
            ctx.beginPath();
            for (j = 0; j < rows; j++) { var sj = sa + (sb - sa) * (j + 0.6) / rows, yj = y0 + sj * gd, sz = (2 + 13 * sj) * S * (young ? 0.75 : cut || snowy ? 0.35 : 1.15); for (q = 0; q < cols; q++) { if (snowy && lr() < 0.55) continue; var uq = u0 + (u1 - u0) * (q + 0.5 + (pass ? 0.5 : 0) + (young ? 0 : (lr() - 0.5) * 0.5)) / (cols + (pass ? 0.5 : 0)), xq = X(uq, sj); if (xq < -9 || xq > w + 9) continue;
              ctx.moveTo(xq, yj); ctx.lineTo(xq, yj - sz * 1.1); if (i > 1) { ctx.moveTo(xq, yj); ctx.quadraticCurveTo(xq - sz * 0.1, yj - sz * 0.7, xq - sz * 0.5, yj - sz * 0.85); ctx.moveTo(xq, yj); ctx.quadraticCurveTo(xq + sz * 0.1, yj - sz * 0.8, xq + sz * 0.55, yj - sz * (season === 'autumn' && !cut ? 0.6 : 0.9)); } } }
            ctx.strokeStyle = rgba(C(snowy ? '#a8a08c' : young ? '#5f9f3f' : cut ? '#8a6c3a' : season === 'autumn' ? (pass ? '#f3d47a' : '#b08426') : (pass ? '#a5d86c' : '#3f8a3a'), d), young ? 0.95 : 0.62); ctx.lineWidth = Math.max(0.6, (0.6 + 1.5 * b)) * S; ctx.lineCap = 'round'; ctx.stroke();
          }
          if (season === 'autumn' && cut && !snowy && i > 1 && rack < 0.75) hasa((X(u0, sb * 0.8 + sa * 0.2) + X(u1, sb * 0.8 + sa * 0.2)) / 2, y0 + (sb * 0.5 + sa * 0.5) * gd, 150 * b * S);
          if (!snowy && season !== 'spring' && !cut && i === 4 && !scares && Math.abs(X((u0 + u1) / 2, sa) / w - 0.5) < 0.3 && ++scares) scare(X(u0 + (u1 - u0) * 0.5, sa + 0.06), y0 + (sa + 0.06) * gd, 34 * S);
        }
      }
      // 稲を干す さお
      function hasa(x, y, L2) {
        var hh = L2 * 0.3, n = 9, z; ctx.strokeStyle = C('#5a4028'); ctx.lineWidth = L2 * 0.022; ctx.beginPath(); [-0.48, 0, 0.48].forEach(function (u) { ctx.moveTo(x + u * L2 - hh * 0.2, y); ctx.lineTo(x + u * L2 + hh * 0.05, y - hh * 1.1); ctx.moveTo(x + u * L2 + hh * 0.2, y); ctx.lineTo(x + u * L2 - hh * 0.05, y - hh * 1.1); }); ctx.stroke();
        for (z = 0; z < n; z++) { var bx = x + ((z + 0.5) / n - 0.5) * L2 * 0.98, bw = L2 / n * 0.56; poly([[bx - bw * 0.7, y - hh * 1.04], [bx + bw * 0.7, y - hh * 1.04], [bx + bw * 1.05, y - hh * 0.28], [bx - bw * 1.05, y - hh * 0.28]], C(z % 2 ? '#d9b35c' : '#c79c45'), C('#a67c33'), y - hh, y - hh * 0.25); }
        ctx.strokeStyle = C('#6d4f32'); ctx.lineWidth = L2 * 0.024; ctx.beginPath(); ctx.moveTo(x - L2 * 0.54, y - hh * 1.03); ctx.lineTo(x + L2 * 0.54, y - hh * 1.03); ctx.stroke();
      }
      function scare(x, y, s2) { // かかし
        ctx.strokeStyle = C('#6d4f32'); ctx.lineCap = 'round'; ctx.lineWidth = s2 * 0.07; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s2 * 1.5); ctx.moveTo(x - s2 * 0.62, y - s2 * 1.12); ctx.lineTo(x + s2 * 0.62, y - s2 * 1.12); ctx.stroke();
        poly([[x - s2 * 0.5, y - s2 * 1.2], [x + s2 * 0.5, y - s2 * 1.2], [x + s2 * 0.5, y - s2 * 0.95], [x + s2 * 0.2, y - s2 * 0.95], [x + s2 * 0.26, y - s2 * 0.45], [x - s2 * 0.26, y - s2 * 0.45], [x - s2 * 0.2, y - s2 * 0.95], [x - s2 * 0.5, y - s2 * 0.95]], C('#4a6fa0'), C('#35507a'), y - s2 * 1.2, y - s2 * 0.45);
        ctx.fillStyle = C('#f1dfc0'); ctx.beginPath(); ctx.arc(x, y - s2 * 1.4, s2 * 0.18, 0, TAU); ctx.fill(); poly([[x - s2 * 0.36, y - s2 * 1.46], [x, y - s2 * 1.76], [x + s2 * 0.36, y - s2 * 1.46]], C('#d9b35c'));
      }
      // 農家（かやぶき屋根）と まわりの木
      function minka(x, y, s2) {
        puff(ctx, x, y + 1 * S, s2 * 1.1, s2 * 0.1, dark ? '#ffbf6e' : C('#33502f'), 0.4, 0.2);
        ctx.fillStyle = C('#e9dfcb'); ctx.fillRect(x - s2 * 0.62, y - s2 * 0.42, s2 * 1.24, s2 * 0.44); ctx.fillStyle = C('#6a4d36'); [-0.62, -0.2, 0.2, 0.57].forEach(function (u) { ctx.fillRect(x + u * s2, y - s2 * 0.42, s2 * 0.05, s2 * 0.44); }); ctx.fillRect(x - s2 * 0.62, y - s2 * 0.13, s2 * 1.24, s2 * 0.04);
        [-0.1, 0.28].forEach(function (u) { if (dark) glowWin(x + u * s2, y - s2 * 0.33, s2 * 0.22, s2 * 0.18); else { ctx.fillStyle = C('#fbf6e8'); ctx.fillRect(x + u * s2, y - s2 * 0.33, s2 * 0.22, s2 * 0.18); } });
        var rf = snowy ? '#f6f9fd' : '#8c7550'; poly([[x - s2 * 0.86, y - s2 * 0.34], [x - s2 * 0.42, y - s2 * 0.98], [x + s2 * 0.42, y - s2 * 0.98], [x + s2 * 0.86, y - s2 * 0.34], [x + s2 * 0.7, y - s2 * 0.38], [x - s2 * 0.7, y - s2 * 0.38]], C(mix(rf, '#fff3d0', 0.12)), C(mix(rf, '#33301f', snowy ? 0.12 : 0.3)), y - s2, y - s2 * 0.34);
        poly(lxs > 0 ? [[x - s2 * 0.86, y - s2 * 0.34], [x - s2 * 0.42, y - s2 * 0.98], [x - s2 * 0.3, y - s2 * 0.98], [x - s2 * 0.5, y - s2 * 0.38]] : [[x + s2 * 0.86, y - s2 * 0.34], [x + s2 * 0.42, y - s2 * 0.98], [x + s2 * 0.3, y - s2 * 0.98], [x + s2 * 0.5, y - s2 * 0.38]], 'rgba(20,24,40,0.2)');
        ctx.fillStyle = C(snowy ? '#ffffff' : '#5d4a33'); ctx.fillRect(x - s2 * 0.46, y - s2 * 1.04, s2 * 0.92, s2 * 0.09);
        for (var z = 0; z < 6; z++) puff(ctx, x + s2 * 0.2 + z * z * s2 * 0.03, y - s2 * (1.12 + z * 0.17), s2 * (0.08 + z * 0.04), s2 * (0.08 + z * 0.035), mix(bot, '#ffffff', dark ? 0.2 : 0.6), 0.3 - z * 0.045, 0.1);
      }
      [[lxs > 0 ? 0.2 : 0.8, 46], [lxs > 0 ? 0.36 : 0.64, 34], [lxs > 0 ? 0.83 : 0.17, 38]].forEach(function (m, n) {
        var mx = w * m[0], my = y0 + (6 + n) * S; if (snowy) pine(mx + m[1] * 1.2 * S, my, 20 * S, C('#2f5f4e', 0.08), C('#f4f8fd', 0.06)); else tree(mx + m[1] * 1.2 * S, my, 24 * S, leafCol(), lr);
        minka(mx, my, m[1] * S);
      });
      // 手前の土手。光と反対がわに 大きな木、もう一方は 草と花だけ
      var bs = lxs > 0 ? 0 : 1, bw1 = Math.min(w * 0.3, 380 * S), A = bank(bs, bw1, h * 0.105, [[0.3, 0.3, 30, 1], [0.1, 0.35, 58, 1]], true), B2 = bank(1 - bs, Math.min(w * 0.2, 260 * S), h * 0.055, [], true);
      if (season === 'autumn' && !snowy) [[A, 26], [B2, 14]].forEach(function (e) { for (q = 0; q < e[1]; q++) { var u = 0.15 + 0.75 * lr(), fx = e[0].X(u), fy = Math.min(h - 2, e[0].top(u) + (14 + lr() * 26) * S), fs = (5 + lr() * 3) * S; // ひがんばな
        ctx.strokeStyle = C('#5f8a3f'); ctx.lineWidth = 1.2 * S; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - fs * 2.6); ctx.stroke(); ctx.strokeStyle = C('#d8352c'); ctx.beginPath(); for (var z = 0; z < 9; z++) { var an = -Math.PI * (0.02 + 0.96 * z / 8); ctx.moveTo(fx, fy - fs * 2.6); ctx.quadraticCurveTo(fx + Math.cos(an) * fs * 0.9, fy - fs * 2.7 + Math.sin(an) * fs * 0.4, fx + Math.cos(an) * fs, fy - fs * 2.6 + Math.sin(an) * fs); } ctx.stroke(); } });
    }
    // 草原（サバンナ）。遠くの大きな山、アカシアの木、動物の影
    function savanna() {
      var y0 = h * 0.735, i, j, q, green = season === 'spring' || season === 'summer', dryC = green ? ['#a9b45c', '#9fae52', '#8ea346', '#7a933c'] : ['#d9bd72', '#d3b05f', '#c69c4b', '#b0873c'];
      if (snowy) dryC = ['#eef3f9', '#f1f5fa', '#f5f8fc', '#fafcff'];
      // すそ野の広い、頂上のたいらな山
      var mx = w * (lxs > 0 ? 0.27 : 0.73), mw = Math.min(w * 0.62, 640 * S), mh = Math.min(h * 0.19, mw * 0.36), pr = [], nz = ridge(lr, 5, 0.6), z;
      function mtop(u) { var au = Math.abs(u), hh = au < 0.13 ? 1 - 0.035 * Math.cos(au / 0.13 * Math.PI / 2) : Math.pow(1 - (au - 0.13) / 0.87, 1.75); return y0 - mh * hh; }
      for (z = 0; z <= 48; z++) { var u = z / 24 - 1; pr.push([mx + u * mw, mtop(u)]); }
      poly(pr.concat([[mx + mw, y0], [mx - mw, y0]]), C('#7388ab', 0.42), C('#8fa0b8', 0.82), y0 - mh, y0);
      // 光と反対がわの斜面を 暗く。すそへ行くほど うすく消える
      var sh = [], ds = -lxs; for (z = 0; z <= 24; z++) sh.push([mx + ds * (0.05 + 0.95 * z / 24) * mw, mtop(0.05 + 0.95 * z / 24)]);
      var rg = []; for (z = 10; z >= 0; z--) rg.push([mx + ds * (0.05 + 0.17 * z / 10 + (z && z < 10 ? nz[z] * 0.022 : 0)) * mw, mtop(0.05) + (y0 - mtop(0.05)) * z / 10]);
      poly(rg.concat(sh), rgba(C('#41557f', 0.4), 0.26), rgba(C('#41557f', 0.6), 0), y0 - mh, y0 - mh * 0.1);
      // 雪。谷にそって 指のように下へのびる
      var cap = [], low = [], N = 60, cu = -0.29, dn = 0; for (z = 0; z <= N; z++) cap.push([mx + (z / N * 2 - 1) * 0.29 * mw, mtop((z / N * 2 - 1) * 0.29) - 0.5]);
      while (cu < 0.29) { low.unshift([mx + cu * mw, mtop(cu) + mh * ((dn = !dn) ? 0.03 + 0.05 * lr() : 0.08 + 0.15 * lr() * lr() + 0.03) * Math.pow(1 - Math.pow(cu / 0.29, 2), 0.7)]); cu += 0.012 + lr() * 0.026; }
      poly(cap.concat(low), C('#fbfdff', 0.22), C('#eef4fc', 0.36), y0 - mh, y0 - mh * 0.7);
      mist(y0 - h * 0.01, h * 0.06, 0.55);
      function acacia(x, y, s2, d) { // 傘の形の木
        var lean = (lr() - 0.5) * 0.5, cy = y - s2 * 1.5, bl = [], t;
        puff(ctx, x - lxs * s2 * 0.4, y, s2 * 1.35, s2 * 0.1, C('#6b5426', d), 0.45, 0.2);
        ctx.strokeStyle = C('#4e3a29', d); ctx.lineCap = 'round';
        ctx.lineWidth = s2 * 0.13; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * s2 * 0.1, y - s2 * 0.5, x + lean * s2 * 0.4, y - s2 * 0.8); ctx.stroke();
        ctx.lineWidth = s2 * 0.06; ctx.beginPath(); [-0.95, -0.45, 0.1, 0.55, 1].forEach(function (u) { var fx = x + lean * s2 * 0.4; ctx.moveTo(fx, y - s2 * 0.76); ctx.quadraticCurveTo(fx + u * s2 * 0.3, y - s2 * 1.1, x + (u + lean * 0.3) * s2 * 0.92, cy + s2 * 0.05); }); ctx.stroke();
        for (t = 0; t < 15; t++) { var u2 = t / 14 * 2 - 1; bl.push([x + (u2 * 1.22 + lean * 0.3 + (lr() - 0.5) * 0.1) * s2, cy - (0.2 * (1 - u2 * u2) + lr() * 0.07) * s2, (0.2 + 0.12 * (1 - u2 * u2) + lr() * 0.06) * s2]); }
        var gb = snowy ? '#dfe8f2' : green ? '#5f8a3f' : '#6f8440';
        [[mix(gb, '#1b2a2a', 0.42), 0.1, 1], [gb, -0.05, 0.86], [mix(gb, '#ffe9a8', 0.32), -0.2, 0.5]].forEach(function (c, n) { ctx.fillStyle = C(c[0], d); ctx.beginPath(); bl.forEach(function (b) { var bx = b[0] + (n ? lxs * b[2] * 0.12 * n : 0), by = b[1] + c[1] * b[2], rr = b[2] * c[2]; ell(ctx, bx, by, rr * 1.25, rr * 0.6); }); ctx.fill(); });
      }
      function legs(x, y, s2, list, lw) { ctx.lineWidth = lw * s2; ctx.lineCap = 'butt'; ctx.beginPath(); list.forEach(function (l) { ctx.moveTo(x + l[0] * s2, y - l[1] * s2); ctx.lineTo(x + l[2] * s2, y); }); ctx.stroke(); }
      function elephant(x, y, s2, f, d) { // f = 向き（1 = 右）
        var c = C('#6f6a6c', d), c2 = C('#5a5558', d); ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
        ctx.strokeStyle = c2; legs(0, 0, s2, [[-0.32, 0.5, -0.28], [0.3, 0.5, 0.34]], 0.17); ctx.strokeStyle = c; legs(0, 0, s2, [[-0.46, 0.5, -0.46], [0.18, 0.5, 0.16]], 0.18);
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-0.6 * s2, -0.4 * s2); ctx.bezierCurveTo(-0.68 * s2, -0.95 * s2, -0.2 * s2, -1.08 * s2, 0.1 * s2, -0.98 * s2); ctx.bezierCurveTo(0.35 * s2, -1.14 * s2, 0.72 * s2, -1.08 * s2, 0.76 * s2, -0.8 * s2); ctx.bezierCurveTo(0.8 * s2, -0.55 * s2, 0.86 * s2, -0.3 * s2, 0.8 * s2, -0.1 * s2); ctx.lineTo(0.72 * s2, -0.1 * s2); ctx.bezierCurveTo(0.74 * s2, -0.3 * s2, 0.66 * s2, -0.46 * s2, 0.58 * s2, -0.54 * s2); ctx.bezierCurveTo(0.45 * s2, -0.5 * s2, 0.4 * s2, -0.4 * s2, 0.28 * s2, -0.36 * s2); ctx.bezierCurveTo(0, -0.28 * s2, -0.3 * s2, -0.28 * s2, -0.6 * s2, -0.4 * s2); ctx.fill();
        ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(0.36 * s2, -0.98 * s2); ctx.bezierCurveTo(0.08 * s2, -1.02 * s2, 0.02 * s2, -0.7 * s2, 0.22 * s2, -0.5 * s2); ctx.bezierCurveTo(0.36 * s2, -0.52 * s2, 0.46 * s2, -0.8 * s2, 0.36 * s2, -0.98 * s2); ctx.fill();
        ctx.strokeStyle = C('#f3ead6', d); ctx.lineWidth = 0.05 * s2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0.62 * s2, -0.56 * s2); ctx.quadraticCurveTo(0.7 * s2, -0.4 * s2, 0.92 * s2, -0.42 * s2); ctx.stroke();
        ctx.strokeStyle = c2; ctx.lineWidth = 0.035 * s2; ctx.beginPath(); ctx.moveTo(-0.6 * s2, -0.72 * s2); ctx.quadraticCurveTo(-0.7 * s2, -0.6 * s2, -0.68 * s2, -0.4 * s2); ctx.stroke(); ctx.restore();
      }
      function giraffe(x, y, s2, f, d) {
        var c = C('#d29a4e', d), c2 = C('#8a5a2c', d); ctx.save(); ctx.translate(x, y); ctx.scale(f, 1);
        ctx.strokeStyle = C('#a97a3e', d); legs(0, 0, s2, [[-0.2, 0.85, -0.16], [0.2, 0.85, 0.26]], 0.06); ctx.strokeStyle = c; legs(0, 0, s2, [[-0.29, 0.85, -0.3], [0.13, 0.85, 0.12]], 0.07);
        poly([[-0.36, 0.95], [-0.3, 1.1], [0.08, 1.28], [0.42, 2.02], [0.44, 2.14], [0.52, 2.16], [0.74, 2.0], [0.72, 1.94], [0.54, 1.96], [0.34, 1.2], [0.26, 0.86], [0, 0.78], [-0.3, 0.8]].map(function (p) { return [p[0] * s2, -p[1] * s2]; }), c);
        ctx.fillStyle = rgba(c2, 0.8); [[-0.22, 0.98], [-0.08, 1.06], [0.06, 1.1], [0.16, 0.96], [-0.04, 0.9], [-0.2, 0.86], [0.2, 1.24], [0.28, 1.42], [0.33, 1.6], [0.4, 1.76], [0.44, 1.92], [0.1, 0.86]].forEach(function (p, n) { ctx.beginPath(); ell(ctx, p[0] * s2, -p[1] * s2, (n > 5 && n < 11 ? 0.04 : 0.058) * s2, 0.045 * s2); ctx.fill(); });
        ctx.strokeStyle = c2; ctx.lineWidth = 0.035 * s2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0.46 * s2, -2.12 * s2); ctx.lineTo(0.44 * s2, -2.25 * s2); ctx.moveTo(0.52 * s2, -2.14 * s2); ctx.lineTo(0.52 * s2, -2.26 * s2); ctx.moveTo(-0.35 * s2, -1.02 * s2); ctx.quadraticCurveTo(-0.44 * s2, -0.9 * s2, -0.42 * s2, -0.66 * s2); ctx.stroke(); ctx.restore();
      }
      var fs = lxs > 0 ? 1 : -1, sideE = lxs > 0 ? 0.68 : 0.32, sideG = lxs > 0 ? 0.28 : 0.7;
      for (i = 0; i < 4; i++) {
        var dp = [0.42, 0.24, 0.1, 0][i], fn = curve(y0 + [-6, 20, 60, 124][i] * S, [5, 8, 12, 13][i] * S, 1 + (i % 2), lr() * 7, 3, lr() * 7);
        hill(fn, C(mix(dryC[i], '#fff0c0', snowy ? 0 : 0.18), dp), C(mix(dryC[i], '#5b4a22', snowy ? 0.05 : 0.26), dp), h * 0.16);
        if (i === 0) for (j = 0; j < 34; j++) { var bx = lr() * w; puff(ctx, bx, fn(bx) + 1 * S, (8 + lr() * 14) * S, (3 + lr() * 3) * S, C('#6d7d45', 0.4), 0.8, 0.5); } // 遠くの やぶ
        // 草むら。手前ほど 大きい
        for (var pass = 0; pass < 2; pass++) { var ng = Math.round([150, 260, 340, 420][i] * w / (S * 1265)); ctx.beginPath(); for (q = 0; q < ng; q++) { var gx = lr() * w, gy = fn(gx) + Math.pow(lr(), 0.9) * [20, 40, 66, h - fn(gx)][i] * (i < 3 ? S : 1), gs = ([3, 5, 9, 14][i] + (i === 3 ? (gy - y0) / (h - y0) * 12 : 0)) * S * (0.7 + lr() * 0.6), ln = (lr() - 0.4) * 0.5; ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + ln * gs * 0.3, gy - gs * 0.7, gx + ln * gs, gy - gs); if (i > 1) { ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx - gs * 0.1, gy - gs * 0.5, gx - gs * 0.4, gy - gs * 0.8); } } ctx.strokeStyle = rgba(C(snowy ? '#b9a882' : pass ? mix(dryC[i], '#fff3c0', 0.45) : mix(dryC[i], '#5a4418', 0.45), dp), 0.6); ctx.lineWidth = [0.8, 1, 1.4, 1.8][i] * S; ctx.lineCap = 'round'; ctx.stroke(); }
        if (i < 3) { var nA = [7, 4, 2][i], P = i === 2 ? [0.08, 0.92] : null; for (j = 0; j < nA; j++) { var ax = P ? w * (P[j] + (lr() - 0.5) * 0.06) : (j + 0.2 + lr() * 0.6) / nA * w; var ed = Math.min(Math.abs(ax / w - 0.08), Math.abs(ax / w - 0.92)) * w / S; if (i === 1 && (Math.abs(ax / w - sideE) < 0.09 || ed < 105) || !i && ed < 60) continue; acacia(ax, fn(ax) + [2, 5, 14][i] * S, [13, 26, 58][i] * S * (0.85 + lr() * 0.3) * (P && j === (lxs > 0 ? 1 : 0) ? 0.72 : 1), dp); } }
        if (i === 1) { [[0, 32, 1], [-0.055, 25, 1], [0.05, 15, 1]].forEach(function (e) { var ex = w * sideE + e[0] * Math.max(w, 900 * S) * fs; elephant(ex, fn(ex) + 12 * S, e[1] * S, fs, 0.16); }); }
        if (i === 1) { [[0, 27], [0.045, 22]].forEach(function (e) { var ex = w * sideG + e[0] * Math.max(w, 900 * S); giraffe(ex, fn(ex) + 14 * S, e[1] * S, -fs, 0.16); }); }
      }
    }
    // 森と滝。奥の山と林、片側に 岩のがけと滝、手前に 滝つぼの水と 岸
    function falls() {
      var D = I.drop, sd = D.side, y1 = D.y1, i, j, q, t, X = function (u) { return sd ? w - u * w : u * w; }, tall = h > w;
      var mid = sd ? 0.36 : 0.64, p1 = lr() * 7, p2 = lr() * 7, ends = tall ? 0.6 : 0.42;
      range(y1 - h * 0.12, h * 0.2, 4, '#6f8fae', 0.5, snowy ? 0.8 : 0, 83, !snowy);
      mist(y1 - h * 0.14, h * 0.07, 0.6);
      // 森。もみと まるい木を まぜる
      function forest(fn, base, n, size, d, u0, u1) {
        var ts = []; n = Math.round(n * w / (S * 1265)); for (q = 0; q < n; q++) { var x = X(u0 + (u1 - u0) * (q + lr()) / n), tt = Math.pow(lr(), 0.8), top = fn(x); ts.push([x, top + tt * Math.max(0, base - 3 * S - top), size * S * (0.75 + lr() * 0.5) * (0.85 + 0.35 * tt), lr(), lr()]); }
        ts.sort(function (a, b) { return a[1] - b[1]; });
        ts.forEach(function (a) { if (!snowy && a[3] < 0.55) tree(a[0], a[1], a[2] * 1.1, mix(season === 'autumn' ? leafCol() : season === 'spring' && a[4] < 0.3 ? '#f3adc4' : mix('#4f8f4a', '#7fae55', a[4]), mix(bot, I.mid, 0.4), d * 0.7), lr); else pine(a[0], a[1], a[2], C(mix('#2a5745', '#46775a', a[4]), d), snowy ? C('#f4f8fd', d) : null); });
      }
      var f1 = rise(y1, mid, 0.27, 0.1, p1), f2 = rise(y1, mid, 0.17, 0.035, p2);
      slope(y1, f1, C(snowy ? '#e2ebf5' : season === 'autumn' ? '#97834a' : '#57886c', 0.36), C(snowy ? '#b9cbe0' : '#44735c', 0.3)); forest(f1, y1 - h * 0.05, 190, 13, 0.34, 0, 1);
      mist(y1 - h * 0.075, h * 0.05, 0.35);
      slope(y1, f2, C(snowy ? '#eef4fa' : season === 'autumn' ? '#9c8743' : '#558a55', 0.14), C(snowy ? '#c2d2e4' : '#3f7046', 0.1)); forest(f2, y1, 150, 19, 0.12, ends - 0.08, 1.02);
      // がけ。u = 画面のはしからの長さ（0〜ends）
      var ux = D.x / w; if (sd) ux = 1 - ux; var hw = D.w / w / 2, lip = D.y0, J = ridge(rng(E.seed * 7 + 3), 6, 0.7);
      function topAt(u) {
        var y = lip - h * 0.045 + h * 0.012 * Math.sin(u * 21 + p1) + J[Math.min(64, Math.max(0, Math.round(u / ends * 60)))] * h * 0.008, k = Math.abs(u - ux) / hw;
        if (k < 2.2) y += (lip - y) * (k < 1.15 ? 1 : (2.2 - k) / 1.05);
        var e = clamp((u - ends * 0.62) / (ends * 0.38), 0, 1); return y + (y1 - y) * (e * e * 0.55 + e * 0.45) * (e < 1 ? 1 : 1) + (e > 0 && e < 1 ? (Math.floor(e * 6) % 2 ? -1 : 1) * h * 0.008 : 0);
      }
      // がけの上の林（奥の列）
      function crown(n, size, dy, d) { var ts = []; n = Math.round(n * (tall ? 0.7 : 1)); for (q = 0; q < n; q++) { var u = (q + 0.2 + lr() * 0.6) / n * ends * 0.93; if (Math.abs(u - ux) < hw * 1.7 + size * 0.5 * S / w) continue; ts.push([X(u), topAt(u) + dy, size * S * (0.75 + lr() * 0.5), lr(), lr()]); } ts.sort(function (a, b) { return a[1] - b[1]; }); ts.forEach(function (a) { if (!snowy && a[3] < 0.5) tree(a[0], a[1], a[2] * 1.05, season === 'autumn' ? leafCol() : season === 'spring' && a[4] < 0.35 ? '#f3adc4' : mix('#4c8a45', '#78a850', a[4]), lr); else pine(a[0], a[1], a[2], C(mix('#28533f', '#427357', a[4]), d), snowy ? C('#f4f8fd', d) : null); }); }
      // 滝の川が流れてくる 奥の高台
      var bt = function (u) { return lip - h * (0.062 + 0.016 * Math.sin(u * 13 + p2)) + Math.max(0, (u - ends * 0.5) / (ends * 0.2)) * h * 0.1; }, bk = []; for (i = 0; i <= 30; i++) bk.push([X(i / 30 * ends * 0.7), Math.min(lip + h * 0.05, bt(i / 30 * ends * 0.7))]);
      poly(bk.concat([[X(ends * 0.7), lip + h * 0.05], [X(0), lip + h * 0.05]]), C(snowy ? '#dfe9f4' : season === 'autumn' ? '#97834a' : '#55866a', 0.3), C(snowy ? '#c2d2e4' : '#416f58', 0.2), lip - h * 0.08, lip + h * 0.02);
      forest(function (x) { return bt((sd ? w - x : x) / w); }, lip - h * 0.012, tall ? 90 : 46, 14, 0.26, 0, ends * 0.62);
      crown(17, 24, 3 * S, 0.12);
      var N = 90, face = [], u; for (i = 0; i <= N; i++) { u = i / N * ends; face.push([X(u), topAt(u)]); }
      var rock = snowy ? '#7d8796' : '#85807a';
      poly([[X(-0.01), y1 + 2 * S], [X(-0.01), face[0][1]]].concat(face, [[X(ends), y1 + 2 * S]]), C(mix(rock, '#ffffff', 0.12), 0.06), C(mix(rock, '#2c3440', 0.38), 0.02), lip - h * 0.05, y1);
      // 岩の面: たての柱のような岩。光の側を明るく、反対側を暗く
      var cu = 0; while (cu < ends * 0.99) {
        var cw = (0.012 + lr() * 0.022) * (tall ? 2.2 : 1), a0 = topAt(cu), a1 = topAt(cu + cw), yb = y1, seg = 2 + Math.floor(lr() * 3), ya = Math.max(a0, a1) - 1, lean = (lr() - 0.5) * 0.006, z;
        for (z = 0; z < seg; z++) {
          var s0 = ya + (yb - ya) * z / seg, s1 = ya + (yb - ya) * (z + 0.75 + lr() * 0.25) / seg, xa = X(cu + lean * z), xb = X(Math.min(ends, cu + cw * 0.96) + lean * z), xm = X(cu + cw * (0.35 + lr() * 0.3) + lean * z); if (s1 - s0 < 5 * S) continue;
          var li = (xb > xa) === (lxs > 0) ? [xm, xb] : [xa, xm], dk = li[0] === xm ? [xa, xm] : [xm, xb];
          poly([[li[0], s0 + 3 * S], [li[1], s0 + 6 * S], [li[1], s1 - 5 * S], [li[0], s1]], rgba(C('#e6ddcf', 0.04), 0.1 + lr() * 0.14));
          poly([[dk[0], s0 + 5 * S], [dk[1], s0 + 3 * S], [dk[1], s1], [dk[0], s1 - 4 * S]], rgba(C('#262b38'), 0.12 + lr() * 0.16));
          if (lr() < 0.62 && yb - ya > h * 0.09) { var mx = (xa + xb) / 2, mw = Math.abs(xb - xa) * (0.6 + lr() * 0.4); ctx.fillStyle = C(snowy ? '#f6f9fd' : season === 'autumn' ? '#8f8a3f' : '#5f8f45', 0.04); ctx.beginPath(); ctx.moveTo(mx - mw, s0 + 6 * S); ctx.quadraticCurveTo(mx - mw * 0.4, s0 - 3 * S, mx, s0 - 1 * S); ctx.quadraticCurveTo(mx + mw * 0.6, s0 - 3 * S, mx + mw, s0 + 6 * S); ctx.quadraticCurveTo(mx + mw * 0.4, s0 + 13 * S, mx, s0 + 8 * S); ctx.quadraticCurveTo(mx - mw * 0.5, s0 + 14 * S, mx - mw, s0 + 6 * S); ctx.fill(); } // 岩だなの こけ・雪
        }
        cu += cw;
      }
      // がけのふちの草
      ctx.fillStyle = C(snowy ? '#f8fbff' : season === 'autumn' ? '#a5923f' : '#6a9f4b', 0.05); ctx.beginPath(); face.forEach(function (p, n) { if (n) ctx.lineTo(p[0], p[1] - 3 * S); else ctx.moveTo(p[0], p[1] - 3 * S); }); for (i = N; i >= 0; i--) ctx.lineTo(face[i][0], face[i][1] + (4 + 5 * Math.abs(Math.sin(i * 1.9)) + 2 * lr()) * S); ctx.closePath(); ctx.fill();
      // 水面
      var wd = C('#2c6f7c', 0), g = ctx.createLinearGradient(0, y1, 0, h); g.addColorStop(0, mix(mix(I.bottom, C('#3d6f55', 0.1), 0.45), wd, 0.3)); g.addColorStop(0.5, mix(I.mid, wd, 0.5)); g.addColorStop(1, mix(I.top, wd, 0.62)); ctx.fillStyle = g; ctx.fillRect(0, y1 - 1, w, h - y1 + 2);
      function lens(x, y, len, th) { ctx.moveTo(x - len, y); ctx.quadraticCurveTo(x, y - th, x + len, y); ctx.quadraticCurveTo(x, y + th * 0.6, x - len, y); }
      var rg = ctx.createLinearGradient(0, y1, 0, y1 + (h - y1) * 0.55), fc = C(snowy ? '#8fa5bd' : season === 'autumn' ? '#7d6a35' : '#2f5f42', 0.05); rg.addColorStop(0, rgba(fc, 0.6)); rg.addColorStop(1, rgba(fc, 0)); ctx.fillStyle = rg; ctx.fillRect(0, y1, w, (h - y1) * 0.55); // 森の うつりこみ
      [[mix(I.bottom, '#ffffff', 0.35), 0.24], [mix(I.mid, wd, 0.8), 0.3]].forEach(function (c) { for (var b = 0; b < 3; b++) { ctx.fillStyle = rgba(c[0], c[1] * (0.7 + b * 0.2)); ctx.beginPath(); for (var n = 0; n < 50 * w / (S * 1265); n++) { var t2 = Math.pow((b + lr()) / 3, 1.4); lens(lr() * w, y1 + t2 * (h - y1), (8 + t2 * 60) * S * (0.5 + lr()), (0.5 + t2 * 2.4) * S); } ctx.fill(); } });
      glitter(y1, lens);
      // 滝
      var white = C(mix('#f4fafd', bot, 0.12)), fw = D.w, wv = function (y, k) { var v = (y - lip) / (y1 - lip); return D.x + k * fw / 2 * (0.86 + 0.42 * v) + Math.sin(v * 9 + k * 2 + p2) * 1.6 * S; }, L0 = [], R0 = [];
      puff(ctx, D.x, y1 - (y1 - lip) * 0.4, fw * 1.5, (y1 - lip) * 0.62, C('#20303a'), 0.35, 0.1); // ぬれた岩
      for (i = 0; i <= 20; i++) { var yy = lip - 3 * S + (y1 + 5 * S - lip) * i / 20; L0.push([wv(yy, -1), yy]); R0.unshift([wv(yy, 1), yy]); }
      poly(L0.concat(R0), white, C(mix('#cfe4ee', bot, 0.1)), lip, y1);
      for (i = 0; i < 46; i++) { // 水のすじ
        var k = lr() * 1.9 - 0.95, ys = lip + Math.pow(lr(), 1.2) * (y1 - lip) * 0.8, ye = Math.min(y1, ys + (0.12 + lr() * 0.4) * (y1 - lip)); ctx.strokeStyle = i % 3 ? rgba(C('#7fb0c6'), 0.2 + lr() * 0.25) : rgba(C('#ffffff'), 0.75); ctx.lineWidth = (0.8 + lr() * 2.2) * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(wv(ys, k), ys); ctx.quadraticCurveTo(wv((ys + ye) / 2, k), (ys + ye) / 2, wv(ye, k), ye); ctx.stroke();
      }
      [-1, 1].forEach(function (m) { stone(D.x + m * fw * 0.56, lip + 1 * S, 11 * S); }); stone(D.x + fw * 0.12, lip - 2 * S, 7 * S);
      // 滝つぼの あわ と しぶき
      for (i = 0; i < 22; i++) { q = (lr() + lr() - 1); ctx.fillStyle = rgba(C('#ffffff'), 0.4 + lr() * 0.35); ctx.beginPath(); lens(D.x + q * fw * 1.9, y1 + (3 + (1 - Math.abs(q)) * lr() * 26) * S, (9 + lr() * 24) * S, (1.4 + lr() * 2.4) * S); ctx.fill(); }
      for (i = 0; i < 9; i++) puff(ctx, D.x + (lr() - 0.5) * fw * 2, y1 - lr() * 22 * S, fw * (0.5 + lr() * 0.5), (14 + lr() * 20) * S, C('#ffffff', 0.12), 0.34, 0);
      // 水ぎわの 岩と しげみ
      var rocks = []; for (i = 0; i < 30; i++) { u = (i + lr()) / 30; if (Math.abs(u - ux) < hw * 1.9) continue; rocks.push([X(u), y1 + (1 + lr() * 7) * S, (7 + lr() * 13) * S]); } [-1, 1].forEach(function (m) { rocks.push([D.x + m * fw * 1.15, y1 + 8 * S, 19 * S], [D.x + m * fw * 1.75, y1 + 13 * S, 14 * S]); }); rocks.sort(function (a, b) { return a[1] - b[1]; });
      rocks.forEach(function (r) { stone(r[0], r[1], r[2]); });
      var bs = 1 - sd, B1 = bank(bs, Math.min(w * 0.44, 540 * S), h * 0.125, [[0.46, 0.2, 30, 1], [0.27, 0.12, 42, 0], [0.34, 0.45, 34, 1], [0.08, 0.38, 60, 0]]);
      bank(sd, Math.min(w * 0.3, 330 * S), h * 0.06, tall ? [] : [[0.12, 0.3, 24, 1]]);
      // 流れの中の 石
      [[0.42, 0.42, 20], [0.5, 0.6, 27], [0.37, 0.72, 23], [0.55, 0.35, 14]].forEach(function (r) { stone(X(r[0] + (lr() - 0.5) * 0.03), y1 + r[1] * (h - y1), r[2] * S, true); });
      function stone(x, y, s2, wet) {
        if (wet) { ctx.fillStyle = rgba(C('#12303a'), 0.35); ctx.beginPath(); ell(ctx, x, y + s2 * 0.28, s2 * 1.25, s2 * 0.26); ctx.fill(); }
        var a = [[-1, 0.25], [-0.82, -0.22], [-0.35, -0.6], [0.25, -0.62], [0.78, -0.25], [1, 0.25], [0.5, 0.38], [-0.5, 0.38]].map(function (p) { return [x + p[0] * s2 * (0.92 + lr() * 0.16), y + p[1] * s2 * (0.85 + lr() * 0.3)]; }); poly(a, C(mix(rock, '#ffffff', 0.08)), C(mix(rock, '#20262f', 0.42)), y - s2 * 0.6, y + s2 * 0.4);
        poly(lxs > 0 ? [a[2], a[3], a[4], [x + s2 * 0.3, y - s2 * 0.12]] : [a[3], a[2], a[1], [x - s2 * 0.3, y - s2 * 0.12]], rgba(C('#f4ead9'), 0.3));
        ctx.fillStyle = C(snowy ? '#fafcff' : season === 'autumn' ? '#8f8c42' : '#669a4a'); ctx.beginPath(); ctx.moveTo(a[1][0], a[1][1]); ctx.quadraticCurveTo(a[2][0], a[2][1] - s2 * 0.12, (a[2][0] + a[3][0]) / 2, a[2][1] - s2 * 0.08); ctx.quadraticCurveTo(a[3][0], a[3][1] - s2 * 0.1, a[4][0], a[4][1]); ctx.quadraticCurveTo(x + s2 * 0.3, y - s2 * 0.4, x, y - s2 * 0.3); ctx.quadraticCurveTo(x - s2 * 0.4, y - s2 * 0.42, a[1][0], a[1][1]); ctx.fill();
        if (wet) { ctx.fillStyle = rgba(C('#ffffff'), 0.6); ctx.beginPath(); lens(x, y + s2 * 0.4, s2 * 1.15, 1.8 * S); ctx.fill(); }
      }
    }
    // 北の海と氷。雪の山・流氷・赤い船・あざらし。夜は オーロラ（空の部品の aurora）
    function ice() {
      var y0 = hy, i, j, q, z, wide = w / (S * 1265);
      range(y0 + 1 * S, h * 0.2, 5, '#7494bd', 0.36, 0.78, 97);
      mist(y0 - h * 0.004, h * 0.035, 0.6);
      water(y0, '#0c3350', '#3f86a6');
      // 船（遠く）
      var sx = w * (lxs > 0 ? 0.3 : 0.7), sy = y0 + 13 * S, s2 = 30 * S, f = lxs;
      function P(a) { return a.map(function (p) { return [sx + f * p[0] * s2, sy - p[1] * s2]; }); }
      ctx.fillStyle = rgba(C('#0c2436'), 0.35); ctx.beginPath(); ell(ctx, sx, sy + 1 * S, s2 * 1.15, s2 * 0.1); ctx.fill();
      poly(P([[-1, 0.42], [-0.95, 0], [0.8, 0], [1.12, 0.52], [0.7, 0.42]]), C('#d8432f', 0.12), C('#9c2a20', 0.1), sy - s2 * 0.5, sy);
      poly(P([[-0.72, 0.42], [-0.72, 0.74], [0.42, 0.74], [0.5, 0.42]]), C('#f7f7f4', 0.1)); poly(P([[-0.35, 0.74], [-0.35, 1], [0.24, 1], [0.34, 0.74]]), C('#ffffff', 0.08)); poly(P([[-0.62, 0.74], [-0.62, 1.04], [-0.44, 1.04], [-0.44, 0.74]]), C('#d8432f', 0.12));
      ctx.strokeStyle = C('#5a6068', 0.2); ctx.lineWidth = 1.2 * S; ctx.beginPath(); ctx.moveTo(sx + f * 0.02 * s2, sy - s2); ctx.lineTo(sx + f * 0.02 * s2, sy - s2 * 1.42); ctx.stroke();
      for (i = 0; i < 5; i++) { var wx = sx + f * (-0.6 + i * 0.22) * s2; if (dark) { ctx.fillStyle = '#ffe0a0'; ctx.fillRect(wx - 1.6 * S, sy - s2 * 0.64, 3.2 * S, 3 * S); } else { ctx.fillStyle = C('#4d7088', 0.1); ctx.fillRect(wx - 1.6 * S, sy - s2 * 0.64, 3.2 * S, 3 * S); } } if (dark) puff(ctx, sx, sy - s2 * 0.6, s2 * 1.5, s2, '#ffc46b', 0.3, 0);
      // 流氷。遠くは びっしり、近くは 大きい板が はなれて うかぶ
      var top1 = C('#f4f9fd'), top2 = C('#cfe0ee'), sideC = C('#7fb9d3'), sideD = C('#3f7d9c'), rows = 17, used = [], big = [w * (lxs > 0 ? 0.66 : 0.34), y0 + (h - y0) * 0.4, 92 * S, 21 * S];
      used.push(big, [sx, sy, s2 * 1.3, 9 * S]);
      for (i = 0; i < rows; i++) {
        var t = Math.pow((i + 0.6) / rows, 1.85), y = y0 + 5 * S + t * (h - y0) * 1.02, sz = (7 + t * 118) * S, n = Math.ceil(w / (sz * 2.35)) + 1, off = lr();
        for (j = -1; j <= n; j++) {
          if (lr() < 0.04 + 0.1 * t) continue;
          var rx = sz * (0.62 + lr() * 0.6); floe((j + off + (lr() - 0.5) * 0.4) * sz * 2.35, y + (lr() - 0.5) * sz * 0.3, rx, rx * (0.2 + 0.1 * t), t);
        }
        if (big && y > big[1] - 12 * S) { var B0 = big; big = null; used.shift(); floe(B0[0], B0[1], B0[2], B0[3], 0.36, true); seal(B0[0] - lxs * 26 * S, B0[1] + 3 * S, 23 * S, lxs, '#6c747e'); seal(B0[0] + lxs * 44 * S, B0[1] + 8 * S, 15 * S, -lxs, '#aab0b5'); }
      }
      function floe(cx, cy, rx, ry, t, flat) {
        if (used.some(function (u) { var a = (cx - u[0]) / (rx + u[2]), b = (cy - u[1]) / (ry + u[3] + 5 * t * S); return a * a + b * b < 0.76; })) return;
        used.push([cx, cy, rx, ry]);
        var M = 10 + Math.floor(lr() * 5), pt = [], ph = lr() * TAU, th = (1.2 + t * 11) * S, rr = 1, z, q;
        for (z = 0; z < M; z++) { var an = ph + (z + (lr() - 0.5) * 0.7) / M * TAU; rr = rr * 0.35 + (0.76 + lr() * 0.36) * 0.65; pt.push([cx + Math.cos(an) * rx * rr, cy + Math.sin(an) * ry * rr]); }
        var dp = 0.4 * Math.pow(1 - t, 3), mv = function (dy) { return pt.map(function (p) { return [p[0], p[1] + dy]; }); };
        if (t > 0.05) poly(mv(th * 1.9), rgba(C('#3f93ad', dp), 0.4)); // 水の下の氷
        hull(pt, th, mix(sideC, bot, dp), mix(sideD, bot, dp), cy - ry, cy + ry + th);
        poly(pt, mix(mix(top1, top2, lr() * 0.5), bot, dp), mix(top2, bot, dp), cy - ry, cy + ry * 1.3);
        if (t > 0.03) { ctx.strokeStyle = rgba(C('#ffffff', dp), 0.8); ctx.lineWidth = Math.max(0.6, 1.5 * t + 0.4) * S; ctx.lineJoin = 'round'; ctx.beginPath(); pt.forEach(function (p, n2) { if (n2) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.stroke(); }
        if (flat || t < 0.04) return;
        for (q = 0; q < 2; q++) { var dx = (lr() - 0.5) * rx, dy = (lr() - 0.4) * ry * 0.9, dl = rx * (0.14 + lr() * 0.2); ctx.fillStyle = rgba(C('#a9c9df', dp), 0.5); ctx.beginPath(); ctx.moveTo(cx + dx - dl, cy + dy); ctx.quadraticCurveTo(cx + dx, cy + dy - dl * 0.1, cx + dx + dl, cy + dy); ctx.quadraticCurveTo(cx + dx + dl * 0.2, cy + dy + dl * 0.13, cx + dx - dl, cy + dy); ctx.fill(); } // 雪のくぼみ
        if (lr() < 0.4) { // ぶつかって もり上がった ふち
          var K = 9, bw = rx * (0.22 + lr() * 0.2), bx = cx + (lr() - 0.5) * rx * 0.7, by = cy + (lr() - 0.5) * ry * 0.7, up = [], lo = []; for (z = 0; z <= K; z++) { var v = z / K * 2 - 1, e = 1 - v * v; up.push([bx + v * bw, by - e * bw * (z % 2 ? 0.1 + 0.12 * lr() : 0.2 + 0.2 * lr())]); lo.unshift([bx + v * bw, by + e * bw * 0.08]); }
          poly(up.concat(lo), C('#ffffff', dp), C('#b5d2e5', dp), by - bw * 0.4, by + bw * 0.06);
          for (z = 1; z < K; z++) if (z % 2 === 0) poly([up[z], up[z - lxs] || up[z], [up[z][0] - lxs * bw * 0.12, by + bw * 0.03]], rgba(C('#7fb0cf', dp), 0.55));
        }
      }
      function hull(pt, th, c1, c2, a, b) { for (var n = 0; n < pt.length; n++) { var p = pt[n], p2 = pt[(n + 1) % pt.length]; poly([p, p2, [p2[0], p2[1] + th], [p[0], p[1] + th]], c1, c2, a, b); } }
      function seal(x, y, s, f2, col) { // よこになった あざらし
        ctx.save(); ctx.translate(x, y); ctx.scale(f2, 1); ctx.fillStyle = rgba(C('#6f9dbd'), 0.4); ctx.beginPath(); ell(ctx, 0, s * 0.06, s * 1.5, s * 0.14); ctx.fill();
        ctx.fillStyle = C(col); ctx.beginPath(); ctx.moveTo(-1.42 * s, -0.3 * s); ctx.quadraticCurveTo(-1.3 * s, -0.12 * s, -1.05 * s, -0.12 * s); ctx.bezierCurveTo(-0.7 * s, -0.5 * s, -0.1 * s, -0.72 * s, 0.4 * s, -0.62 * s); ctx.bezierCurveTo(0.6 * s, -0.78 * s, 0.78 * s, -0.95 * s, 1 * s, -0.92 * s); ctx.bezierCurveTo(1.2 * s, -0.9 * s, 1.32 * s, -0.76 * s, 1.3 * s, -0.62 * s); ctx.bezierCurveTo(1.26 * s, -0.5 * s, 1.1 * s, -0.48 * s, 1.02 * s, -0.4 * s); ctx.bezierCurveTo(0.95 * s, -0.1 * s, 0.7 * s, 0.06 * s, 0.3 * s, 0.06 * s); ctx.lineTo(-0.7 * s, 0.06 * s); ctx.bezierCurveTo(-1 * s, 0.06 * s, -1.3 * s, 0.1 * s, -1.46 * s, 0.02 * s); ctx.quadraticCurveTo(-1.3 * s, -0.06 * s, -1.42 * s, -0.3 * s); ctx.fill();
        ctx.fillStyle = rgba(C('#ffffff'), 0.2); ctx.beginPath(); ell(ctx, 0.1 * s, -0.12 * s, 0.75 * s, 0.13 * s); ctx.fill(); ctx.fillStyle = rgba(C('#2f353d'), 0.5); [[-0.3, -0.36], [0, -0.48], [0.25, -0.36], [-0.55, -0.2], [0.45, -0.46]].forEach(function (p) { ctx.beginPath(); ell(ctx, p[0] * s, p[1] * s, 0.055 * s, 0.04 * s); ctx.fill(); });
        ctx.fillStyle = C(mix(col, '#20262e', 0.35)); ctx.beginPath(); ctx.moveTo(0.5 * s, -0.2 * s); ctx.quadraticCurveTo(0.42 * s, 0.1 * s, 0.72 * s, 0.12 * s); ctx.quadraticCurveTo(0.74 * s, -0.05 * s, 0.68 * s, -0.2 * s); ctx.fill(); ctx.fillStyle = C('#15181d'); ctx.beginPath(); ctx.arc(1.12 * s, -0.74 * s, 0.05 * s, 0, TAU); ctx.arc(1.3 * s, -0.68 * s, 0.045 * s, 0, TAU); ctx.fill(); ctx.restore();
      }
      bank(lxs > 0 ? 0 : 1, Math.min(w * 0.34, 400 * S), h * 0.1, [[0.4, 0.3, 27, 0], [0.24, 0.16, 38, 0], [0.09, 0.4, 56, 0]], true);
      if (I.aurora) { var ag = ctx.createLinearGradient(0, y0, 0, h); ag.addColorStop(0, rgba('#5dffb0', 0.13 * I.aurora)); ag.addColorStop(1, rgba('#5dffb0', 0.03 * I.aurora)); ctx.fillStyle = ag; ctx.fillRect(0, y0, w, h - y0); } // 氷に うつる オーロラの光
    }
    // 花畑。遠くの山・丘のしま模様・農家、手前へ広がる 花のうね。春はチューリップ、夏はラベンダーと ひまわり、秋はコスモス、冬は すいせんと菜の花
    function bloom() {
      var yF = h * 0.735, vy = h * 0.655, vx = w * (lxs > 0 ? 0.6 : 0.4), i, j, q, n, x, y;
      var K = snowy ? 'snow' : season === 'spring' ? 'tulip' : season === 'autumn' ? 'cosmos' : season === 'winter' ? 'nano' : 'lav';
      var cols = { tulip: ['#e8413a', '#ffd23e', '#f48fb1', '#fff6ee', '#ff8f3a', '#b45ac0'], lav: ['#8d6bd1', '#a583e0', '#7a5bc4', '#f7f3ff', '#9a77d8', '#f29ac0'], cosmos: ['#f08bb8', '#fff2f7', '#d9437f', '#f6b3cf', '#ffffff', '#e5679c'], nano: ['#ffd92e', '#fff7d6', '#ffe04a', '#ffffff', '#f7c91f', '#fff3b0'], snow: ['#f3f7fc', '#e6eef8', '#f8fbff', '#e9f0f9', '#f3f7fc', '#e4ecf7'] }[K], leafC = snowy ? '#dfe8f3' : season === 'autumn' ? '#6f9a4a' : '#5a9a4a';
      range(yF - h * 0.045, h * 0.2, 5, '#7090b8', 0.42, snowy || season === 'winter' ? 0.72 : season === 'spring' ? 0.4 : 0, 113, !(snowy || season === 'winter' || season === 'spring'));
      mist(yF - h * 0.06, h * 0.05, 0.55);
      // しま模様の丘（遠くの畑）
      function stripeHill(fn, base, d, off, dir) {
        slope(base, fn, C(snowy ? '#edf3fa' : '#79ad5e', d), C(snowy ? '#cddaea' : '#5b9350', d)); if (snowy) return;
        for (i = 0; i < 9; i++) { var a = (i + off) / 9 - 0.06, b = a + 0.055; for (var part = 0; part < 1; part++) { var up = [], dn = []; for (j = 0; j <= 10; j++) { var t = j / 10, xa = (a + dir * 0.1 * t) * w, xb = (b + dir * 0.13 * t) * w; up.push([xa, fn(xa) + (base - fn(xa)) * t + 1]); dn.unshift([xb, fn(xb) + (base - fn(xb)) * t + 1]); } poly(up.concat(dn), rgba(C(cols[(i * 2 + 1) % 6], d), 0.75)); } }
      }
      var h1 = rise(yF, lxs > 0 ? 0.7 : 0.3, 0.12, 0.03, lr() * 7), h2 = rise(yF, lxs > 0 ? 0.42 : 0.58, 0.06, 0.012, lr() * 7);
      stripeHill(h1, yF, 0.3, lr(), 1); wood(yF, h1, 34, 9, 0.28);
      stripeHill(h2, yF, 0.14, lr(), -1);
      // 並木と農家
      var hx = w * (lxs > 0 ? 0.24 : 0.76); [-1, 1].forEach(function (sd) { for (i = 0; i < 7; i++) { x = hx + sd * (62 + i * 21) * S; if (x < 0 || x > w) continue; var ps = (13 + lr() * 4) * S, py = yF + 1 * S; ctx.fillStyle = C('#54402f', 0.1); ctx.fillRect(x - 1.2 * S, py - ps, 2.4 * S, ps); [[mix(snowy ? '#dde7f2' : season === 'autumn' ? '#d9a33a' : '#4c8a48', '#1b2a3a', 0.22), 0, 1], [snowy ? '#f6f9fd' : season === 'autumn' ? '#e8bb4c' : '#6aa656', 0.24, 0.62]].forEach(function (c) { ctx.fillStyle = C(c[0], 0.1); ctx.beginPath(); ell(ctx, x + lxs * c[1] * ps * 0.4, py - ps * 1.75, ps * 0.42 * c[2], ps * 1.35 * c[2]); ctx.fill(); }); } }); // ポプラ
      house(hx, yF + 1 * S, 42 * S, '#f1e6d2', snowy ? '#f6f9fd' : '#c0503a', true); house(hx + lxs * 40 * S, yF + 3 * S, 26 * S, '#b5533f', snowy ? '#f6f9fd' : '#7a4a3a');
      // 手前の花のうね（奥の1点へ 集まる）
      var g = ctx.createLinearGradient(0, yF, 0, h); g.addColorStop(0, C(leafC, 0.14)); g.addColorStop(1, C(mix(leafC, '#1f3a22', snowy ? 0.05 : 0.3))); ctx.fillStyle = g; ctx.fillRect(0, yF, w, h - yF + 2);
      var SW = 120 * S, bend = (lr() - 0.5) * 60 * S;
      function U(u, y) { var t = (y - vy) / (h - vy); return vx + u * SW * t + Math.sin((y - yF) / (h - yF) * 2.6) * bend * (1 - t); }
      var u0 = Math.floor(-vx / SW / ((yF - vy) / (h - vy))) - 1, u1 = Math.ceil((w - vx) / SW / ((yF - vy) / (h - vy))) + 1, seedU = Math.floor(lr() * 6);
      for (i = u0; i <= u1; i++) { var Lp = [], Rp = []; for (j = 0; j <= 8; j++) { y = yF + (h - yF) * j / 8; Lp.push([U(i + 0.07, y), y]); Rp.unshift([U(i + 0.93, y), y]); } var cc = cols[((i + seedU) % 6 + 6) % 6]; poly(Lp.concat(Rp), C(mix(cc, leafC, 0.12), 0.16), C(mix(cc, mix(leafC, '#24402a', 0.3), snowy ? 0.1 : 0.42)), yF, h); }
      if (snowy) { ctx.strokeStyle = rgba(C('#a9bcd6'), 0.45); ctx.lineWidth = 1.4 * S; ctx.beginPath(); for (i = u0; i <= u1; i++) { ctx.moveTo(U(i, yF), yF); for (j = 1; j <= 8; j++) { y = yF + (h - yF) * j / 8; ctx.lineTo(U(i, y), y); } } ctx.stroke(); }
      else {
        var R = 26; for (n = 0; n < R; n++) {
          var tt = Math.pow((n + 0.7) / R, 1.75); y = yF + tt * (h - yF) * 1.03; var fs = (1.7 + tt * 11) * S, dp = 0.16 * (1 - tt), by = [[], [], [], [], [], []];
          for (i = u0; i <= u1; i++) { var xa = U(i + 0.09, y), xb = U(i + 0.91, y); if (xb < -20 || xa > w + 20) continue; var cnt = Math.max(1, Math.round((xb - xa) / (fs * 1.45))); for (q = 0; q < cnt; q++) by[((i + seedU) % 6 + 6) % 6].push([xa + (q + 0.2 + lr() * 0.6) / cnt * (xb - xa), y + (lr() - 0.5) * fs * 1.1, fs * (0.8 + lr() * 0.4)]); }
          by.forEach(function (l, c) {
            if (!l.length) return; var col = cols[c];
            if (fs > 3 * S) { ctx.strokeStyle = C(mix(leafC, '#2c5a30', 0.25), dp); ctx.lineWidth = Math.max(0.8 * S, fs * 0.13); ctx.lineCap = 'round'; ctx.beginPath(); l.forEach(function (f) { ctx.moveTo(f[0], f[1] + f[2] * 1.1); ctx.lineTo(f[0], f[1] - f[2] * 0.3); if (K === 'tulip') { ctx.moveTo(f[0], f[1] + f[2]); ctx.lineTo(f[0] - f[2] * 0.5, f[1] + f[2] * 0.1); ctx.moveTo(f[0], f[1] + f[2]); ctx.lineTo(f[0] + f[2] * 0.5, f[1] + f[2] * 0.2); } }); ctx.stroke(); }
            [[mix(col, '#40204a', 0.2), 0, 1], [mix(col, '#ffffff', 0.16), 0.16, 0.72]].forEach(function (p) {
              ctx.fillStyle = C(p[0], dp); ctx.beginPath();
              l.forEach(function (f) {
                var X = f[0] + lxs * p[1] * f[2] * 0.4, Y = f[1] - f[2] * 0.35 - p[1] * f[2] * 0.4, s = f[2] * p[2];
                if (K === 'lav') { ell(ctx, X, Y, s * 0.27, s * 0.85); if (fs > 4 * S) { ell(ctx, X - s * 0.38, Y + s * 0.25, s * 0.2, s * 0.6); ell(ctx, X + s * 0.38, Y + s * 0.2, s * 0.2, s * 0.62); } }
                else if (K === 'tulip') { if (fs < 4 * S) ell(ctx, X, Y, s * 0.42, s * 0.5); else { ctx.moveTo(X - s * 0.4, Y - s * 0.45); ctx.quadraticCurveTo(X - s * 0.2, Y - s * 0.3, X - s * 0.13, Y - s * 0.22); ctx.lineTo(X, Y - s * 0.56); ctx.lineTo(X + s * 0.13, Y - s * 0.22); ctx.quadraticCurveTo(X + s * 0.2, Y - s * 0.3, X + s * 0.4, Y - s * 0.45); ctx.bezierCurveTo(X + s * 0.55, Y + s * 0.2, X + s * 0.25, Y + s * 0.45, X, Y + s * 0.45); ctx.bezierCurveTo(X - s * 0.25, Y + s * 0.45, X - s * 0.55, Y + s * 0.2, X - s * 0.4, Y - s * 0.45); } }
                else if (fs < 4 * S || K === 'nano' && c % 2 === 0) { ell(ctx, X, Y, s * 0.4, s * 0.36); ell(ctx, X - s * 0.3, Y + s * 0.3, s * 0.26, s * 0.22); ell(ctx, X + s * 0.32, Y + s * 0.22, s * 0.26, s * 0.22); }
                else for (var z = 0; z < 6; z++) { var an = z / 6 * TAU + f[0], ex = X + Math.cos(an) * s * 0.34, ey = Y + Math.sin(an) * s * 0.24; ell(ctx, ex, ey, s * 0.22, s * 0.18); }
              }); ctx.fill();
            });
            if ((K === 'cosmos' || K === 'nano' && c % 2) && fs > 4 * S) { ctx.fillStyle = C('#f5b92e', dp); ctx.beginPath(); l.forEach(function (f) { ell(ctx, f[0], f[1] - f[2] * 0.38, f[2] * 0.14, f[2] * 0.11); }); ctx.fill(); }
          });
        }
      }
      // 手前のすみ。夏は ひまわり、ほかの季節は 木のある土手
      var sd = lxs > 0 ? 0 : 1;
      if (K !== 'lav') { bank(sd, Math.min(w * 0.3, 360 * S), h * 0.1, [[0.34, 0.3, 30, 1], [0.11, 0.36, 58, 1]], true); return; }
      var B = bank(sd, Math.min(w * 0.36, 430 * S), h * 0.06, [], true), sf = []; for (i = 0; i < 10; i++) { var uu = 0.03 + i / 10 * 0.86, big = (1 - uu) * 52 + (i % 2 ? 92 : 62); sf.push([B.X(uu) + (lr() - 0.5) * 12 * S, h + (4 + lr() * 14) * S, big * S * (0.86 + lr() * 0.24), lr()]); }
      sf.sort(function (a, b) { return (a[3] > 0.5) - (b[3] > 0.5) || b[2] - a[2]; });
      sf.forEach(function (f) { // ひまわり
        var X = f[0], ty = f[1] - f[2], r = f[2] * 0.19, z; ctx.strokeStyle = C('#4d8238'); ctx.lineCap = 'round'; ctx.lineWidth = 4 * S; ctx.beginPath(); ctx.moveTo(X, f[1]); ctx.quadraticCurveTo(X - lxs * 5 * S, (f[1] + ty) / 2, X, ty); ctx.stroke();
        [[-1, 0.42, 0.2], [1, 0.56, 0.18], [-1, 0.68, 0.14]].forEach(function (l) { var ly = f[1] - f[2] * l[1], ln = f[2] * l[2] * 1.3; ctx.fillStyle = C(l[0] === lxs ? '#6fae4a' : '#4f8c3c'); ctx.beginPath(); ctx.moveTo(X, ly); ctx.quadraticCurveTo(X + l[0] * ln * 0.4, ly - ln * 0.7, X + l[0] * ln, ly - ln * 0.05); ctx.quadraticCurveTo(X + l[0] * ln * 0.5, ly + ln * 0.35, X, ly); ctx.fill(); });
        var cx = X + lxs * r * 0.12; [['#e79a1c', 0, 1.02, 0.3], ['#ffcb2e', 0.5, 0.92, 0.26]].forEach(function (p) { ctx.fillStyle = C(p[0]); ctx.beginPath(); for (z = 0; z < 15; z++) { var a = (z + p[1]) / 15 * TAU + f[3], ca = Math.cos(a), sa = Math.sin(a), R1 = r * 1.0 * p[2] * 1.45, wd = r * p[3]; ctx.moveTo(cx + ca * r * 0.4 - sa * wd * 0.6, ty + sa * r * 0.4 + ca * wd * 0.6); ctx.quadraticCurveTo(cx + ca * R1 * 0.75 - sa * wd, ty + sa * R1 * 0.75 + ca * wd, cx + ca * R1, ty + sa * R1); ctx.quadraticCurveTo(cx + ca * R1 * 0.75 + sa * wd, ty + sa * R1 * 0.75 - ca * wd, cx + ca * r * 0.4 + sa * wd * 0.6, ty + sa * r * 0.4 - ca * wd * 0.6); } ctx.fill(); });
        ctx.fillStyle = C('#5a3a1e'); ctx.beginPath(); ctx.arc(cx, ty, r * 0.62, 0, TAU); ctx.fill(); ctx.fillStyle = C('#7d5428'); ctx.beginPath(); ctx.arc(cx, ty, r * 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = C('#b5863a'); ctx.beginPath(); for (z = 0; z < 18; z++) { var a2 = z * 2.4, r2 = r * 0.56 * Math.sqrt((z + 1) / 18); ctx.moveTo(cx + Math.cos(a2) * r2 + r * 0.05, ty + Math.sin(a2) * r2); ctx.arc(cx + Math.cos(a2) * r2, ty + Math.sin(a2) * r2, r * 0.05, 0, TAU); } ctx.fill();
      });
    }
    // 古い町並み。山・かさなる瓦屋根・五重の塔、町家の列、石だたみの道。夜は 窓とちょうちんに明かり
    function oldtown() {
      var tall = h > w, yB = h * 0.815, Z = S * (tall ? 1.5 : 1.12), i, j, q, z, x, tile = snowy ? '#eef3f9' : '#59636f', eave = '#444c57';
      range(yB - h * 0.16, h * 0.19, 5, '#6f8fae', 0.45, snowy ? 0.7 : 0, 127, !snowy);
      mist(yB - h * 0.17, h * 0.05, 0.5);
      var hf = rise(yB, 0.5, 0.235, 0.15, lr() * 7); slope(yB, hf, C(snowy ? '#e4ecf5' : season === 'autumn' ? '#97834a' : '#5a8b6c', 0.28), C(snowy ? '#c2d0e2' : '#47785f', 0.2)); wood(yB - h * 0.09, hf, 150, 13, 0.26, true);
      // 屋根1つ（平入り）。x = 左はし、w1 = 軒の長さ、y = 軒の高さ、rh = 屋根の高さ
      function roof(x, y, w1, rh, d, inset, ends) {
        var a = [[x, y], [x + inset, y - rh], [x + w1 - inset, y - rh], [x + w1, y]], n = Math.max(4, Math.round(w1 / (7 * Z))), u;
        poly(a, C(mix(tile, '#ffffff', snowy ? 0.3 : 0.1), d), C(mix(tile, '#232a35', snowy ? 0.06 : 0.22), d), y - rh, y);
        if (rh > 9 * Z) { ctx.strokeStyle = rgba(C(snowy ? '#b9c7da' : '#2c343f', d), snowy ? 0.35 : 0.5); ctx.lineWidth = 1 * Z; ctx.beginPath(); for (u = 1; u < n; u++) { ctx.moveTo(x + inset + (w1 - inset * 2) * u / n, y - rh); ctx.lineTo(x + w1 * u / n, y); } ctx.stroke(); if (!snowy) { ctx.strokeStyle = rgba(C('#aab4c0', d), 0.28); ctx.beginPath(); for (u = 1; u < n; u++) { ctx.moveTo(x + inset + (w1 - inset * 2) * u / n + lxs * 1.6 * Z, y - rh); ctx.lineTo(x + w1 * u / n + lxs * 1.8 * Z, y); } ctx.stroke(); } }
        ctx.fillStyle = C(snowy ? '#fbfdff' : mix(tile, '#20262f', 0.35), d); ctx.fillRect(x + inset - 2 * Z, y - rh - 3 * Z, w1 - inset * 2 + 4 * Z, 4.2 * Z); // むね
        if (ends) { ctx.fillRect(x + inset - 4 * Z, y - rh - 5.5 * Z, 6 * Z, 7 * Z); ctx.fillRect(x + w1 - inset - 2 * Z, y - rh - 5.5 * Z, 6 * Z, 7 * Z); }
        ctx.fillStyle = C(snowy ? '#cfdbe9' : eave, d); ctx.fillRect(x - 1 * Z, y - 1.4 * Z, w1 + 2 * Z, 3.6 * Z); // のき先
        if (rh > 9 * Z && !snowy) { ctx.fillStyle = C('#8e98a4', d); ctx.beginPath(); for (u = 0; u <= n; u++) { ctx.moveTo(x + w1 * u / n + 1.7 * Z, y + 0.4 * Z); ctx.arc(x + w1 * u / n, y + 0.4 * Z, 1.7 * Z, 0, TAU); } ctx.fill(); }
      }
      function lamp(x, y, a, r) { if (dark) { puff(ctx, x, y, r * Z, r * Z, '#ffb45a', a, 0); } }
      // 五重の塔
      var tx = w * (lxs > 0 ? 0.86 : 0.14), th = h * (tall ? 0.19 : 0.27), tb = yB - h * (tall ? 0.15 : 0.19), d5 = 0.16, fl = th * 0.145; if (tall) tx = w * (lxs > 0 ? 0.8 : 0.2);
      ctx.strokeStyle = C('#6b5a40', d5); ctx.lineWidth = 2.2 * Z; ctx.beginPath(); ctx.moveTo(tx, tb - fl * 5); ctx.lineTo(tx, tb - th); ctx.stroke(); for (i = 0; i < 6; i++) { ctx.fillStyle = C('#8a7348', d5); ctx.fillRect(tx - (4.4 - i * 0.35) * Z, tb - fl * 5.35 - i * th * 0.025, (8.8 - i * 0.7) * Z, 1.5 * Z); }
      for (i = 0; i < 5; i++) {
        var bw = th * (0.155 - i * 0.012), rw = bw * 2.35, ry = tb - fl * (i + 1) + fl * 0.32, by = tb - fl * i;
        ctx.fillStyle = C('#8e4a35', d5); ctx.fillRect(tx - bw / 2 - bw * 0.12, ry, bw * 1.24, by - ry); ctx.fillStyle = C('#e9dfcc', d5); for (j = 0; j < 3; j++) ctx.fillRect(tx - bw * 0.46 + j * bw * 0.33, ry + fl * 0.16, bw * 0.24, fl * 0.3); if (dark) { ctx.fillStyle = 'rgba(255,205,120,0.75)'; ctx.fillRect(tx - bw * 0.13, ry + fl * 0.16, bw * 0.24, fl * 0.3); }
        ctx.fillStyle = C('#6d3a2b', d5); ctx.fillRect(tx - bw * 0.72, by - fl * 0.2, bw * 1.44, fl * 0.07);
        ctx.fillStyle = C(snowy ? '#f4f8fd' : '#4e5864', d5); ctx.beginPath(); ctx.moveTo(tx - rw / 2, ry + fl * 0.02); ctx.quadraticCurveTo(tx - bw * 0.55, ry - fl * 0.05, tx - bw * 0.42, ry - fl * 0.36); ctx.lineTo(tx + bw * 0.42, ry - fl * 0.36); ctx.quadraticCurveTo(tx + bw * 0.55, ry - fl * 0.05, tx + rw / 2, ry + fl * 0.02); ctx.lineTo(tx + rw / 2 - fl * 0.12, ry + fl * 0.12); ctx.lineTo(tx - rw / 2 + fl * 0.12, ry + fl * 0.12); ctx.closePath(); ctx.fill();
        ctx.fillStyle = rgba(C('#1d2430', d5), 0.35); ctx.fillRect(tx - rw / 2 + fl * 0.12, ry + fl * 0.06, rw - fl * 0.24, fl * 0.07);
      }
      // 奥の家なみ（屋根のかさなり）
      [[0.115, 0.2, 62, 13], [0.075, 0.1, 78, 17]].forEach(function (r, n) {
        for (x = -lr() * 60 * Z; x < w + 10; ) { var bw2 = r[2] * Z * (0.8 + lr() * 0.6), y = yB - h * r[0] - lr() * 9 * Z; ctx.fillStyle = C(lr() < 0.35 ? '#e6dccb' : '#7a6350', r[1]); ctx.fillRect(x + 5 * Z, y, bw2 - 10 * Z, h * 0.12); if (dark && lr() < 0.6) { ctx.fillStyle = '#ffd890'; ctx.fillRect(x + bw2 * (0.25 + lr() * 0.4), y + 6 * Z, 8 * Z, 6 * Z); } roof(x, y, bw2, r[3] * Z, r[1], 7 * Z); x += bw2 * (0.86 + lr() * 0.16); }
      });
      // 手前の木（家のあいだから見える）
      for (i = 0; i < Math.ceil(5 * w / (S * 1265)) + 1; i++) { x = (i + 0.2 + lr() * 0.6) / Math.ceil(5 * w / (S * 1265)) * w; if (snowy) pine(x, yB - h * 0.02, 40 * Z, C('#2f5f4e', 0.1), C('#f4f8fd', 0.06)); else tree(x, yB - h * 0.02, 46 * Z, leafCol(), lr); }
      // 町家の列
      var NOREN = ['#2f4d7c', '#a63d35', '#4a6b4a', '#7a4a78', '#c08a35'], hx = -lr() * 70 * Z, k = Math.floor(lr() * 5);
      while (hx < w + 5) {
        var ww = (118 + lr() * 58) * Z, kura = lr() < 0.2 && ww < 150 * Z, h1 = (44 + lr() * 3) * Z, h2 = (27 + lr() * 9) * Z, y1 = yB - h1, y2 = y1 - 13 * Z - h2, wood1 = ['#6a4a35', '#5b4233', '#7a563c', '#4f3b30'][k % 4]; k++;
        if (kura) { // 白い土蔵
          var kw = ww * 0.86, kx = hx + ww * 0.07, kt = yB - 76 * Z, pk = kt - 30 * Z;
          poly([[kx, yB], [kx, kt], [kx + kw / 2, pk], [kx + kw, kt], [kx + kw, yB]], C('#f2ece0'), C('#d9d0c0'), pk, yB); ctx.fillStyle = C('#4a515c'); ctx.fillRect(kx, yB - 26 * Z, kw, 26 * Z); ctx.strokeStyle = C('#e6e0d4'); ctx.lineWidth = 1.6 * Z; ctx.beginPath(); for (q = -4; q < kw / (9 * Z) + 4; q++) for (z = 0; z < 2; z++) { var nx = kx + q * 13 * Z, a0 = Math.max(kx, Math.min(kx + kw, nx + z * 13 * Z)), a1 = Math.max(kx, Math.min(kx + kw, nx + (1 - z) * 13 * Z)); if (Math.abs(a0 - a1) > 12 * Z) { ctx.moveTo(a0, yB - 26 * Z); ctx.lineTo(a1, yB - 13 * Z); ctx.lineTo(a0, yB); } } ctx.stroke();
          ctx.fillStyle = C('#3b3230'); ctx.fillRect(kx + kw / 2 - 9 * Z, kt + 2 * Z, 18 * Z, 17 * Z); ctx.fillStyle = dark ? '#ffd890' : C('#7d8a96'); ctx.fillRect(kx + kw / 2 - 6 * Z, kt + 5 * Z, 12 * Z, 11 * Z); lamp(kx + kw / 2, kt + 10 * Z, 0.3, 26); ctx.strokeStyle = C('#3b3230'); ctx.lineWidth = 1.4 * Z; ctx.beginPath(); for (q = 0; q < 3; q++) { ctx.moveTo(kx + kw / 2 + (q - 1) * 4 * Z, kt + 5 * Z); ctx.lineTo(kx + kw / 2 + (q - 1) * 4 * Z, kt + 16 * Z); } ctx.stroke();
          ctx.lineWidth = 8 * Z; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.strokeStyle = C(snowy ? '#f8fbff' : '#525c68'); ctx.beginPath(); ctx.moveTo(kx - 8 * Z, kt + 4 * Z); ctx.lineTo(kx + kw / 2, pk - 1 * Z); ctx.lineTo(kx + kw + 8 * Z, kt + 4 * Z); ctx.stroke(); hx += ww; continue;
        }
        // 2階
        var plaster = lr() < 0.45; ctx.fillStyle = C(plaster ? '#e9dfcb' : mix(wood1, '#c9a882', 0.18)); ctx.fillRect(hx + 3 * Z, y2, ww - 6 * Z, h2 + 14 * Z); ctx.fillStyle = rgba(C('#241a16'), 0.34); ctx.fillRect(hx + 3 * Z, y2, ww - 6 * Z, 6 * Z); // のきの影
        var nw = plaster ? 2 : 3, lit2 = dark && lr() < 0.75; for (q = 0; q < nw; q++) { var wx = hx + ww * (q + 0.5) / nw - ww * 0.3 / nw * 1.1, wl = ww * 0.66 / nw, wy = y2 + h2 * 0.32, wh = h2 * 0.52; ctx.fillStyle = lit2 ? '#ffd68c' : C('#4a4a4c'); ctx.fillRect(wx, wy, wl, wh); if (lit2) lamp(wx + wl / 2, wy + wh / 2, 0.22, 30); ctx.fillStyle = C(plaster ? '#e9dfcb' : '#3d2c22'); for (z = 0; z <= wl / (4 * Z); z++) ctx.fillRect(wx + z * 4 * Z, wy - 1 * Z, 1.7 * Z, wh + 2 * Z); }
        roof(hx - 5 * Z, y2, ww + 10 * Z, (24 + lr() * 6) * Z, 0, 10 * Z, true);
        // 1階
        ctx.fillStyle = C(wood1); ctx.fillRect(hx + 2 * Z, y1, ww - 4 * Z, h1); var dr = lr() < 0.5 ? 0.12 : 0.6, dx = hx + ww * dr, dw = ww * 0.28; 
        [[0.05, 0.05 + 0.9 * 1]].forEach(function () { [[hx + ww * 0.05, dx - 3 * Z], [dx + dw + 3 * Z, hx + ww * 0.95]].forEach(function (g) { var gl = g[1] - g[0]; if (gl < 10 * Z) return; ctx.fillStyle = dark ? '#f5bd6a' : C('#a58a68'); ctx.fillRect(g[0], y1 + 9 * Z, gl, h1 - 20 * Z); if (dark) lamp((g[0] + g[1]) / 2, y1 + h1 * 0.45, 0.26, 46); ctx.fillStyle = C(mix(wood1, '#1c1412', 0.35)); for (z = 0; z <= gl / (4.6 * Z); z++) ctx.fillRect(g[0] + z * 4.6 * Z, y1 + 8 * Z, 2.1 * Z, h1 - 18 * Z); ctx.fillRect(g[0], y1 + h1 * 0.36, gl, 1.8 * Z); }); }); // こうし
        ctx.fillStyle = dark ? '#ffcf80' : C('#cdb48c'); ctx.fillRect(dx, y1 + 8 * Z, dw, h1 - 8 * Z); ctx.strokeStyle = C('#4a3527'); ctx.lineWidth = 1.5 * Z; ctx.beginPath(); for (q = 0; q <= 4; q++) { ctx.moveTo(dx + dw * q / 4, y1 + 8 * Z); ctx.lineTo(dx + dw * q / 4, yB); } ctx.moveTo(dx, y1 + h1 * 0.62); ctx.lineTo(dx + dw, y1 + h1 * 0.62); ctx.stroke(); if (dark) { lamp(dx + dw / 2, yB - h1 * 0.4, 0.34, 48); ctx.save(); ctx.restore(); }
        var nc = NOREN[Math.floor(lr() * 5)]; for (q = 0; q < 3; q++) { ctx.fillStyle = C(nc); ctx.fillRect(dx + dw * q / 3 + 0.5 * Z, y1 + 9 * Z, dw / 3 - 1 * Z, 16 * Z); } ctx.fillStyle = C('#f6efe2'); ctx.beginPath(); ctx.arc(dx + dw / 2, y1 + 16.5 * Z, 4 * Z, 0, TAU); ctx.fill(); ctx.fillStyle = C(nc); ctx.beginPath(); ctx.arc(dx + dw / 2, y1 + 16.5 * Z, 2 * Z, 0, TAU); ctx.fill(); // のれん
        ctx.fillStyle = rgba(C('#1c1412'), 0.36); ctx.fillRect(hx + 2 * Z, y1, ww - 4 * Z, 7 * Z);
        roof(hx - 3 * Z, y1 + 1 * Z, ww + 6 * Z, 14 * Z, 0, 3 * Z);
        // ちょうちん
        if (lr() < 0.7) { var cx = dx + (dr < 0.5 ? dw + 9 * Z : -9 * Z), cy = y1 + 15 * Z; lamp(cx, cy, 0.55, 40); ctx.fillStyle = dark ? '#ff9d5c' : C('#d8483a'); ctx.beginPath(); ell(ctx, cx, cy, 5.2 * Z, 7 * Z); ctx.fill(); ctx.strokeStyle = 'rgba(70,20,15,0.35)'; ctx.lineWidth = 0.8 * Z; ctx.beginPath(); for (q = -1; q <= 1; q++) { ctx.moveTo(cx - 5 * Z, cy + q * 3 * Z); ctx.lineTo(cx + 5 * Z, cy + q * 3 * Z); } ctx.stroke(); ctx.fillStyle = C('#2f2622'); ctx.fillRect(cx - 3 * Z, cy - 8.2 * Z, 6 * Z, 1.8 * Z); ctx.fillRect(cx - 3 * Z, cy + 6.4 * Z, 6 * Z, 1.8 * Z); }
        ctx.fillStyle = C('#8b8680'); ctx.fillRect(hx, yB - 3 * Z, ww, 5 * Z); hx += ww;
      }
      // 石だたみの道
      var g = ctx.createLinearGradient(0, yB, 0, h); g.addColorStop(0, C(snowy ? '#dfe8f2' : '#8a8784')); g.addColorStop(1, C(snowy ? '#f2f6fb' : '#77746f')); ctx.fillStyle = g; ctx.fillRect(0, yB, w, h - yB + 2);
      ctx.fillStyle = C(snowy ? '#b7c6d8' : '#55534f'); ctx.fillRect(0, yB + 1 * Z, w, 4 * Z); // みぞ
      var vy = yB - h * 0.2, R = 9; for (i = 0; i < R; i++) { var t0 = Math.pow(i / R, 1.45), t1 = Math.pow((i + 1) / R, 1.45), ya = yB + 6 * Z + t0 * (h - yB), yb = yB + 6 * Z + t1 * (h - yB) * 1.02, sa = (ya - vy) / (h - vy), sb = (yb - vy) / (h - vy), cw = 118 * S * (tall ? 1.2 : 1), n0 = Math.ceil(w / 2 / (cw * sa)) + 1, off = i % 2 ? 0.5 : 0; for (j = -n0; j <= n0; j++) { var ga = 0.025, gy = (yb - ya) * 0.07, l0 = j + off + ga, l1 = j + off + 1 - ga, sh = lr(); poly([[w / 2 + l0 * cw * sa, ya + gy], [w / 2 + l1 * cw * sa, ya + gy], [w / 2 + l1 * cw * sb, yb - gy], [w / 2 + l0 * cw * sb, yb - gy]], snowy ? rgba(C('#ffffff'), 0.25 + sh * 0.35) : rgba(C(mix(['#b3aea6', '#a29d96', '#beb7ab', '#979aa0'][Math.floor(sh * 4)], '#ffffff', lr() * 0.12)), 0.85)); } }
      if (o.weather === 'rain' || o.weather === 'storm') { ctx.fillStyle = rgba(mix(I.mid, '#ffffff', 0.25), 0.2); ctx.fillRect(0, yB, w, h - yB); }
      if (dark) for (i = 0; i < 7 * w / (S * 1265); i++) puff(ctx, (i + 0.3 + lr() * 0.4) / (7 * w / (S * 1265)) * w, yB + 12 * Z, 92 * Z, 26 * Z, '#ffb863', 0.3, 0); // 道にうつる明かり
      // あんどん（足もとの灯り）と ねこ
      for (i = 0; i < Math.ceil(w / (190 * Z)); i++) andon((i + 0.5) / Math.ceil(w / (190 * Z)), yB + 17 * Z, 9.5 * Z);
      function andon(u, ay, as) { var ax = w * u; ctx.fillStyle = rgba(C('#1f2126'), 0.3); ctx.beginPath(); ell(ctx, ax, ay, as * 0.95, as * 0.2); ctx.fill(); if (dark) puff(ctx, ax, ay - as * 0.9, as * 5, as * 3.4, '#ffb45a', 0.42, 0); ctx.fillStyle = dark ? '#ffe2a6' : C('#f4ecda'); ctx.fillRect(ax - as * 0.5, ay - as * 1.75, as, as * 1.5); ctx.fillStyle = C('#3f2f26'); ctx.fillRect(ax - as * 0.62, ay - as * 1.95, as * 1.24, as * 0.24); ctx.fillRect(ax - as * 0.62, ay - as * 0.3, as * 1.24, as * 0.28); [-0.56, -0.05, 0.44].forEach(function (v) { ctx.fillRect(ax + v * as, ay - as * 1.8, as * 0.11, as * 1.6); }); ctx.fillRect(ax - as * 0.5, ay - as * 1.08, as, as * 0.09); if (snowy) { ctx.fillStyle = C('#ffffff'); ctx.beginPath(); ell(ctx, ax, ay - as * 1.98, as * 0.62, as * 0.2); ctx.fill(); } }
      // 茶店の 赤い傘と 縁台
      var ux = w * (lxs > 0 ? 0.62 : 0.38), uy = yB + (h - yB) * 0.52, us = 30 * S * (tall ? 1.2 : 1.1), fx = lxs > 0 ? 1 : -1; ctx.fillStyle = rgba(C('#1f2126'), 0.26); ctx.beginPath(); ell(ctx, ux + fx * us * 0.5, uy + us * 0.04, us * 2.1, us * 0.24); ctx.fill();
      ctx.strokeStyle = C('#4a3326'); ctx.lineWidth = us * 0.08; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ux + fx * us * 0.35, uy); ctx.lineTo(ux + fx * us * 0.35, uy - us * 2.75); ctx.stroke(); var px = ux + fx * us * 0.35, pt = uy - us * 2.7, pr = us * 1.75;
      poly([[px - pr, pt + us * 0.72], [px, pt], [px + pr, pt + us * 0.72], [px + pr * 0.5, pt + us * 0.84], [px, pt + us * 0.88], [px - pr * 0.5, pt + us * 0.84]], C(snowy ? '#fbfdff' : '#d9402e'), C(snowy ? '#e3ebf5' : '#b52f22'), pt, pt + us * 0.85); poly(lxs > 0 ? [[px, pt], [px - pr, pt + us * 0.72], [px - pr * 0.5, pt + us * 0.84]] : [[px, pt], [px + pr, pt + us * 0.72], [px + pr * 0.5, pt + us * 0.84]], 'rgba(40,10,20,0.2)');
      ctx.strokeStyle = rgba(C(snowy ? '#c9d6e6' : '#8f231a'), 0.7); ctx.lineWidth = 1 * S; ctx.beginPath(); [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].forEach(function (v) { ctx.moveTo(px, pt); ctx.lineTo(px + pr * v, pt + us * (0.88 - 0.16 * Math.abs(v) * Math.abs(v) * 1.4)); }); ctx.stroke(); poly([[px - pr, pt + us * 0.72], [px - pr * 0.5, pt + us * 0.84], [px, pt + us * 0.88], [px + pr * 0.5, pt + us * 0.84], [px + pr, pt + us * 0.72], [px + pr, pt + us * 0.8], [px + pr * 0.5, pt + us * 0.94], [px, pt + us * 0.98], [px - pr * 0.5, pt + us * 0.94], [px - pr, pt + us * 0.8]], C(snowy ? '#d9402e' : '#f0dcc0'));
      ctx.fillStyle = C('#5b4030'); [-0.55, 1.55].forEach(function (v) { ctx.fillRect(ux + fx * us * v - us * 0.05, uy - us * 0.5, us * 0.1, us * 0.52); }); poly([[ux - fx * us * 0.75, uy - us * 0.68], [ux + fx * us * 1.75, uy - us * 0.68], [ux + fx * us * 1.85, uy - us * 0.5], [ux - fx * us * 0.85, uy - us * 0.5]], C('#d8432f')); ctx.fillStyle = C('#a52f22'); ctx.fillRect(Math.min(ux - fx * us * 0.85, ux + fx * us * 1.85), uy - us * 0.5, us * 2.7, us * 0.2);
      cat(w * (tall ? (lxs > 0 ? 0.42 : 0.66) : lxs > 0 ? 0.8 : 0.2), h - h * 0.055, 15 * S * (tall ? 1.25 : 1.1), lxs > 0 ? -1 : 1);
      function cat(x, y, s, f) {
        ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.fillStyle = rgba(C('#1f2126'), 0.28); ctx.beginPath(); ell(ctx, 0, 0, s * 0.95, s * 0.17); ctx.fill(); ctx.strokeStyle = C('#d88a3e'); ctx.lineWidth = s * 0.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.1); ctx.bezierCurveTo(-s * 1.05, 0, -s * 1.05, -s * 0.55, -s * 0.8, -s * 0.7); ctx.stroke();
        ctx.fillStyle = C('#e39a4c'); ctx.beginPath(); ctx.moveTo(-s * 0.55, 0); ctx.bezierCurveTo(-s * 0.7, -s * 0.8, -s * 0.1, -s * 1.1, s * 0.15, -s * 1.15); ctx.bezierCurveTo(s * 0.45, -s * 0.9, s * 0.4, -s * 0.4, s * 0.45, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ell(ctx, s * 0.2, -s * 1.28, s * 0.4, s * 0.34); ctx.fill(); poly([[-s * 0.16, -s * 1.42], [-s * 0.12, -s * 1.86], [s * 0.14, -s * 1.6]], C('#e39a4c')); poly([[s * 0.26, -s * 1.6], [s * 0.5, -s * 1.86], [s * 0.56, -s * 1.42]], C('#e39a4c'));
        ctx.fillStyle = C('#fbf3e6'); ctx.beginPath(); ell(ctx, s * 0.26, -s * 0.6, s * 0.17, s * 0.36); ell(ctx, s * 0.3, -s * 1.17, s * 0.18, s * 0.13); ell(ctx, s * 0.32, -s * 0.05, s * 0.15, s * 0.08); ctx.fill(); ctx.fillStyle = C('#2a211c'); ctx.beginPath(); ctx.arc(s * 0.1, -s * 1.32, s * 0.045, 0, TAU); ctx.arc(s * 0.42, -s * 1.32, s * 0.045, 0, TAU); ctx.arc(s * 0.29, -s * 1.22, s * 0.035, 0, TAU); ctx.fill(); ctx.restore();
      }
      bank(lxs > 0 ? 0 : 1, Math.min(w * 0.23, 270 * S), h * 0.075, [[0.2, 0.3, 56, 1]], true);
    }
    var LEAF = season === 'spring' ? '#f3adc4' : season === 'autumn' ? null : '#5c9a4c';
    function leafCol() { if (snowy) return '#dfe8f2'; if (LEAF) return LEAF; return ['#d9662f', '#e59a35', '#c4472f', '#8d9a44'][Math.floor(lr() * 4)]; }

    if (land === 'sea' || land === 'island') {
      if (land === 'sea') { // 遠くの島
        for (i = 0; i < 2; i++) {
          var ix = w * (i ? 0.66 + lr() * 0.3 : 0.05 + lr() * 0.25), iw = (150 + lr() * 170) * S, ih = (26 + lr() * 22) * S, ip = [[ix - iw, hy + 2]];
          for (j = 1; j < 14; j++) { var iu = j / 14; ip.push([ix - iw + iu * iw * 2, hy + 2 - Math.pow(Math.sin(Math.PI * iu), 0.9) * ih * (0.75 + lr() * 0.3)]); } ip.push([ix + iw, hy + 2]);
          poly(ip, C('#476a7d', 0.55 - i * 0.08), C('#476a7d', 0.75), hy - ih, hy);
        }
      }
      water(hy, land === 'island' ? '#0d5f8a' : '#0f3f66', land === 'island' ? '#4fb9c9' : '#4a94bd');
      if (land === 'sea') {
        // ヨット
        var yx = w * (lxs > 0 ? 0.2 : 0.8), yy0 = hy + 20 * S, ys = 24 * S;
        ctx.fillStyle = rgba(C('#ffffff', 0.1), 0.22); ctx.beginPath(); ell(ctx, yx, yy0 + ys * 0.42, ys * 0.8, ys * 0.12); ctx.fill();
        poly([[yx - 1 * S, yy0 - ys * 1.75], [yx - 1 * S, yy0 - ys * 0.08], [yx - ys * 0.72, yy0 - ys * 0.08]], C('#ffffff', 0.05)); poly([[yx + 2 * S, yy0 - ys * 1.5], [yx + 2 * S, yy0 - ys * 0.08], [yx + ys * 0.5, yy0 - ys * 0.08]], C('#e8dccb', 0.08));
        poly([[yx - ys * 0.8, yy0], [yx + ys * 0.72, yy0], [yx + ys * 0.45, yy0 + ys * 0.3], [yx - ys * 0.55, yy0 + ys * 0.3]], C('#b5472f'));
        // 岬と灯台（光と反対がわ）
        var sd = lxs > 0 ? 0 : w, dr = lxs > 0 ? 1 : -1, cw = Math.min(w * 0.24, 330 * S), P = function (u, v) { return [sd + dr * u * cw, h - v * h]; };
        poly([P(-0.02, 0), P(-0.02, 0.27), P(0.16, 0.275), P(0.34, 0.262), P(0.5, 0.235), P(0.58, 0.19), P(0.7, 0.165), P(0.76, 0.12), P(0.88, 0.085), P(0.94, 0.04), P(1.02, 0)], C('#8a7a68'), C('#4d463f'), h * 0.72, h);
        poly([P(-0.02, 0.27), P(0.16, 0.275), P(0.34, 0.262), P(0.5, 0.235), P(0.58, 0.19), P(0.46, 0.2), P(0.36, 0.222), P(0.2, 0.226), P(0.08, 0.215), P(-0.02, 0.22)], C(snowy ? '#eef3f8' : season === 'autumn' ? '#a99a4c' : '#6fa353'), C(snowy ? '#cfdbe8' : '#4d7f43'), h * 0.72, h * 0.8);
        for (i = 0; i < 9; i++) { var ru = 0.05 + lr() * 0.75, rv = 0.02 + lr() * 0.12 * (1 - ru * 0.7), rp = P(ru, rv), rs = (10 + lr() * 18) * S; poly([[rp[0] - rs, rp[1] + rs * 0.5], [rp[0] - rs * 0.4, rp[1] - rs * 0.5], [rp[0] + rs * 0.5, rp[1] - rs * 0.35], [rp[0] + rs, rp[1] + rs * 0.5]], rgba(C(i % 2 ? '#a3917c' : '#3f3933'), 0.55)); }
        var lb = P(0.27, 0.262), lh = 86 * S, lw = 13 * S;
        poly([[lb[0] - lw, lb[1]], [lb[0] - lw * 0.66, lb[1] - lh], [lb[0] + lw * 0.66, lb[1] - lh], [lb[0] + lw, lb[1]]], C('#f7f3ea'));
        [0.18, 0.55].forEach(function (u) { var a0 = lw * (1 - 0.34 * u), a1 = lw * (1 - 0.34 * (u + 0.17)); poly([[lb[0] - a0, lb[1] - lh * u], [lb[0] - a1, lb[1] - lh * (u + 0.17)], [lb[0] + a1, lb[1] - lh * (u + 0.17)], [lb[0] + a0, lb[1] - lh * u]], C('#d2553c')); });
        poly([[lb[0] - lxs * lw, lb[1]], [lb[0] - lxs * lw * 0.66, lb[1] - lh], [lb[0] - lxs * lw * 0.15, lb[1] - lh], [lb[0] - lxs * lw * 0.2, lb[1]]], 'rgba(20,28,50,0.2)');
        ctx.fillStyle = C('#4a4a55'); ctx.fillRect(lb[0] - lw * 0.95, lb[1] - lh - 3 * S, lw * 1.9, 3.5 * S); ctx.fillStyle = dark ? '#fff1b8' : C('#bcd7e6'); ctx.fillRect(lb[0] - lw * 0.45, lb[1] - lh - 14 * S, lw * 0.9, 11 * S);
        poly([[lb[0] - lw * 0.7, lb[1] - lh - 14 * S], [lb[0], lb[1] - lh - 25 * S], [lb[0] + lw * 0.7, lb[1] - lh - 14 * S]], C('#c24a34'));
        if (dark) { puff(ctx, lb[0], lb[1] - lh - 9 * S, 70 * S, 70 * S, '#ffe9a8', 0.55, 0.03); var bx = lb[0], by = lb[1] - lh - 9 * S, bg = ctx.createLinearGradient(bx, 0, bx + dr * w * 0.42, 0); bg.addColorStop(0, 'rgba(255,240,190,0.34)'); bg.addColorStop(1, 'rgba(255,240,190,0)'); poly([[bx, by - 2 * S], [bx + dr * w * 0.42, by - 34 * S], [bx + dr * w * 0.42, by + 22 * S], [bx, by + 2 * S]], bg); }
      } else { // 南の島
        var cx = w * (lxs > 0 ? 0.2 + lr() * 0.04 : 0.76 + lr() * 0.04), rw = Math.min(w * 0.2, 300 * S), cy = hy + (h - hy) * 0.42;
        puff(ctx, cx, cy + rw * 0.03, rw * 1.75, rw * 0.36, C('#8fe3dc'), 0.75, 0.45); puff(ctx, cx, cy + rw * 0.015, rw * 1.22, rw * 0.2, C('#ffffff'), 0.55, 0.72);
        var sand = ctx.createLinearGradient(0, cy - rw * 0.2, 0, cy + rw * 0.17); sand.addColorStop(0, C('#fbe9c0')); sand.addColorStop(1, C('#d9b882'));
        ctx.fillStyle = sand; ctx.beginPath(); ctx.moveTo(cx - rw, cy); ctx.bezierCurveTo(cx - rw * 0.62, cy - rw * 0.29, cx + rw * 0.62, cy - rw * 0.29, cx + rw, cy); ctx.bezierCurveTo(cx + rw * 0.6, cy + rw * 0.2, cx - rw * 0.6, cy + rw * 0.2, cx - rw, cy); ctx.fill();
        // 草むらを奥・中・手前の3列に分け、ヤシは列の間（島の内側）から生やす。根もとは手前の草にかくれ、まわりは ぐるりと砂浜。
        var bush = function (oy, hw, gr0, dk, lt) {
          var bs = []; for (i = 0; i < 12; i++) { var gu = i / 11 * 2 - 1; bs.push([cx + (gu * hw + (lr() - 0.5) * 0.03) * rw, cy + (oy + gu * gu * (oy < -0.1 ? 0.045 : oy < -0.06 ? 0.015 : -0.03)) * rw, gr0 * (0.55 + 0.6 * (1 - gu * gu) + lr() * 0.25) * rw]); }
          [[dk, 0, 1], [lt, -0.22, 0.84]].forEach(function (g2) { ctx.fillStyle = C(g2[0]); ctx.beginPath(); bs.forEach(function (o) { ctx.moveTo(o[0] + o[2] * g2[2], o[1] + g2[1] * o[2]); ctx.arc(o[0], o[1] + g2[1] * o[2], o[2] * g2[2], 0, TAU); }); ctx.fill(); });
        };
        var palms = [[-0.13, 0.44, -0.08, -0.105], [0.19, 0.46, 0.09, -0.105], [-0.32, 0.35, -0.15, -0.06], [0.35, 0.33, 0.17, -0.06], [0.03, 0.56, 0.02, -0.05]]; // 横の位置・高さ・かたむき・根もとの奥ゆき
        bush(-0.115, 0.36, 0.05, '#2b6340', '#3f8447');
        for (var pT = 0; pT < 5; pT++) {
          if (pT === 2) bush(-0.07, 0.46, 0.055, '#2d6841', '#478f4a');
          var px = cx + palms[pT][0] * rw, py = cy + palms[pT][3] * rw, ph = palms[pT][1] * rw, lean = palms[pT][2] * rw, U = rw / 300, tx = px + lean, ty = py - ph, fl = [lr(), lr(), lr(), lr(), lr()];
          poly([[px - 5 * U, py]].concat([0.25, 0.5, 0.75, 1].map(function (t) { return [px + lean * t * t - 5 * U * (1 - t * 0.5), py - ph * t]; }), [1, 0.75, 0.5, 0.25].map(function (t) { return [px + lean * t * t + 5 * U * (1 - t * 0.5), py - ph * t]; }), [[px + 6 * U, py]]), C('#9a7350'), C('#6a4c34'), ty, py);
          for (var fr = 0; fr < 19; fr++) { // 葉は奥に8まい（暗い色）、手前に11まい
            var bk = fr < 8, fn = bk ? 8 : 11, fk = (bk ? fr : fr - 8) - (fn - 1) / 2, fa = Math.abs(fk) / ((fn - 1) / 2), an = -Math.PI * 0.5 + fk / ((fn - 1) / 2) * (bk ? 1.75 : 2.05) + (fk ? 0 : 0.2), FL = (bk ? 58 : 62) * (0.94 + fl[Math.floor(Math.abs(fk)) % 5] * 0.16) * U, ex = tx + Math.cos(an) * FL, ey = ty + Math.sin(an) * FL * 0.58 + fa * (bk ? 19 : 25) * U, mx = tx + Math.cos(an) * FL * 0.55, my = ty + Math.sin(an) * FL * 0.62 - 9 * U;
            ctx.fillStyle = C(bk ? (fr % 2 ? '#256a3b' : '#2c7543') : (fr % 2 ? '#3a8c4a' : '#5cab55')); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my - 5 * U, ex, ey);
            for (var z = 5; z >= 1; z--) { var t = z / 6, qx = (1 - t) * (1 - t) * tx + 2 * t * (1 - t) * mx + t * t * ex, qy = (1 - t) * (1 - t) * ty + 2 * t * (1 - t) * my + t * t * ey; ctx.lineTo(qx - Math.cos(an) * 2 * U, qy + (10 * Math.sin(Math.PI * (0.15 + t * 0.8))) * U); ctx.lineTo(qx - Math.cos(an) * 4 * U, qy + 2 * U); }
            ctx.closePath(); ctx.fill();
          }
          ctx.fillStyle = C('#6b4526'); [[-4, 3], [4, 4], [0, 7]].forEach(function (c) { ctx.beginPath(); ctx.arc(tx + c[0] * U, ty + c[1] * U, 4 * U, 0, TAU); ctx.fill(); });
        }
        bush(-0.02, 0.42, 0.05, '#2f6b41', '#559f50');
      }
      return;
    }
    if (land === 'lake') { lake(); return; }
    if (land === 'paddy') { paddy(); return; }
    if (land === 'savanna') { savanna(); return; }
    if (land === 'falls') { falls(); return; }
    if (land === 'flowers') { bloom(); return; }
    if (land === 'oldtown') { oldtown(); return; }
    if (land === 'ice') { ice(); return; }
    if (land === 'city') {
      var wy0 = h * 0.885, lay, warmW = ['#ffd58a', '#ffe7b8', '#ffc56e', '#cfe4ff'];
      if (dark) puff(ctx, w / 2, hy + h * 0.08, w * 0.75, h * 0.3, '#e0935f', 0.22, 0);
      for (lay = 0; lay < 3; lay++) {
        var dep = [0.62, 0.36, 0.06][lay], x0 = -10 * S, col = ['#7189a8', '#546a88', '#3b4a63'][lay];
        while (x0 < w) {
          var bw = [44, 58, 74][lay] * (0.6 + lr() * 0.9) * S, mid = Math.abs((x0 + bw / 2) / w - 0.5) * 2, bh = h * ([0.2, 0.17, 0.12][lay] * (0.35 + lr() * 0.85) * (0.72 + 0.4 * mid) + 0.09), by = wy0 - bh, kd = lr(), gap = [0, 2, 5][lay] * S;
          var shadeC = mix(col, ['#8a6f6a', '#6a7f8c', '#40506e', '#59607a'][Math.floor(lr() * 4)], 0.35);
          poly([[x0, wy0], [x0, by], [x0 + bw - gap, by], [x0 + bw - gap, wy0]], C(shadeC, dep), C(shadeC, Math.min(0.9, dep + 0.22)), by, wy0);
          var lw2 = (bw - gap) * 0.3, lx0 = lxs > 0 ? x0 + bw - gap - lw2 : x0; // 光のあたる面
          ctx.fillStyle = rgba(mix('#ffffff', '#ffb47a', warm), (0.05 + 0.13 * k.light) * (1 - I.wt[0] * 0.6)); ctx.fillRect(lx0, by, lw2, bh);
          ctx.fillStyle = C(shadeC, dep);
          if (kd < 0.25) ctx.fillRect(x0 + bw * 0.18, by - 13 * S, (bw - gap) * 0.6, 13.5 * S); else if (kd < 0.38) { ctx.fillRect(x0 + bw * 0.25, by - 12 * S, bw * 0.4, 12.5 * S); ctx.fillRect(x0 + bw * 0.44, by - 36 * S, 2 * S, 25 * S); if (dark) { ctx.fillStyle = '#ff6a5a'; ctx.beginPath(); ctx.arc(x0 + bw * 0.44 + 1 * S, by - 36 * S, 1.9 * S, 0, TAU); ctx.fill(); } } else if (kd < 0.5 && lay) poly([[x0, by + 0.5], [x0 + (bw - gap) * (lxs > 0 ? 0.25 : 0.75), by - 20 * S], [x0 + bw - gap, by + 0.5]], C(shadeC, dep));
          var gx2 = [7, 9, 11][lay] * S, gy2 = [9, 11, 13][lay] * S, ww = [3, 4, 5][lay] * S, wh = [4, 5, 6.5][lay] * S, nx = Math.floor((bw - gap - 6 * S) / gx2), x1 = x0 + (bw - gap - nx * gx2 + gx2 - ww) / 2, busy = 0.2 + lr() * 0.5;
          for (var ry = by + 8 * S; ry < wy0 - 14 * S; ry += gy2) { var rowOn = lr() < 0.85; for (var rx = 0; rx < nx; rx++) {
            if (dark) { if (rowOn && lr() < busy) { ctx.fillStyle = rgba(warmW[Math.floor(lr() * 4)], (0.5 + lr() * 0.5) * (1 - dep * 0.7)); ctx.fillRect(x1 + rx * gx2, ry, ww, wh); } }
            else if (lr() < 0.86) { ctx.fillStyle = rgba(lr() < 0.12 ? '#ffffff' : C('#22344f', dep), lr() < 0.12 ? 0.35 : 0.3 * (1 - dep * 0.6)); ctx.fillRect(x1 + rx * gx2, ry, ww, wh); }
          } }
          x0 += bw;
        }
        if (lay < 2) mist(wy0 - h * 0.06, h * 0.1, 0.3);
      }
      // 岸の木と 川
      for (i = 0; i < 46; i++) { var kx = (i + lr()) / 46 * w, kr = (7 + lr() * 9) * S; ctx.fillStyle = C(mix(leafCol(), '#1d3a35', 0.35)); ctx.beginPath(); ctx.arc(kx, wy0 - kr * 0.5, kr, 0, TAU); ctx.arc(kx + kr * 0.8, wy0 - kr * 0.3, kr * 0.75, 0, TAU); ctx.fill(); }
      water(wy0, '#17324f', '#5d86a6');
      ctx.fillStyle = C('#8d8f94', 0.1); ctx.fillRect(0, wy0 - 3 * S, w, 4 * S);
      for (i = 0; i < 24; i++) { // 街あかり と 水に うつる光
        var sx = (i + 0.5) / 24 * w; ctx.fillStyle = C('#3a3f4a'); ctx.fillRect(sx - 0.7 * S, wy0 - 17 * S, 1.4 * S, 15 * S);
        if (!dark) continue; puff(ctx, sx, wy0 - 18 * S, 17 * S, 17 * S, '#ffd48a', 0.6, 0.06); var rg = ctx.createLinearGradient(0, wy0, 0, h); rg.addColorStop(0, 'rgba(255,205,130,0.55)'); rg.addColorStop(1, 'rgba(255,205,130,0)'); ctx.fillStyle = rg; ctx.beginPath(); for (j = 0; j < 9; j++) { var rl = (2 + lr() * 5) * S, ryy = wy0 + (j + 0.6) / 9 * (h - wy0); ell(ctx, sx + (lr() - 0.5) * 3 * S, ryy, rl, 1.3 * S); } ctx.fill();
      }
      return;
    }
    if (land === 'desert') {
      range(hy + 6 * S, h * 0.1, 5, '#b07a5e', 0.55, 0, 41, true);
      // するどい稜線の砂丘。光の当たる面と 影の面
      for (i = 0; i < 4; i++) {
        var dbase = hy + [4, 30, 78, 150][i] * S, da = [16, 30, 44, 52][i] * S, dep2 = [0.5, 0.32, 0.14, 0][i], nP = [4, 3, 2, 2][i], off = lr(), crest = [], x;
        var fnD = (function (b, a, n, o2) { return function (x) { var u = ((x / w * n + o2) % 1 + 1) % 1, p = lxs > 0 ? 0.62 : 0.38, t = u < p ? u / p : (1 - u) / (1 - p); return b - a * (Math.pow(t, 1.5) * 1.5 - 0.5); }; })(dbase, da, nP, off);
        hill(fnD, C('#f2c98a', dep2), C('#d59a5c', dep2), da * 3 + 40 * S);
        for (j = -1; j <= nP; j++) { // 影の面
          var pk = (j + (lxs > 0 ? 0.62 : 0.38) - off + 1) / nP * w, wd2 = w / nP * 0.62 * -lxs, py2 = dbase - da, pts2 = [[pk, py2]];
          for (var z3 = 1; z3 <= 14; z3++) { x = pk + wd2 * z3 / 14; pts2.push([x, fnD(x)]); }
          pts2.push([pk + wd2 * 0.9, dbase + da * 0.9]);
          ctx.beginPath(); pts2.forEach(function (p, n) { if (n) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.bezierCurveTo(pk + wd2 * 0.62, dbase + da * 1.5, pk + wd2 * 0.05, dbase + da * 0.5, pk + wd2 * 0.16, dbase - da * 0.15); ctx.quadraticCurveTo(pk + wd2 * 0.16, dbase - da * 0.7, pk, py2); ctx.closePath();
          var dg = ctx.createLinearGradient(0, py2, 0, dbase + da * 1.3); dg.addColorStop(0, rgba(C('#a8623f', dep2), 0.85)); dg.addColorStop(1, rgba(C('#b8744a', dep2), 0.1)); ctx.fillStyle = dg; ctx.fill();
        }
        if (i === 3) { ctx.strokeStyle = rgba(C('#b57a48'), 0.28); ctx.lineWidth = 1.2 * S; ctx.beginPath(); for (j = 0; j < 60; j++) { var rx2 = lr() * w, ry2 = fnD(rx2) + da * 0.8 + lr() * (h - fnD(rx2) - da), rl2 = (30 + lr() * 70) * S; ctx.moveTo(rx2, ry2); ctx.quadraticCurveTo(rx2 + rl2 / 2, ry2 - 5 * S, rx2 + rl2, ry2 + 1 * S); } ctx.stroke(); }
        if (i >= 1) for (j = 0; j < (i === 3 ? 3 : 2); j++) { // サボテン
          var sx2 = w * (i === 3 ? [0.1, 0.8, 0.93][j] : [0.3, 0.66][j] + (i - 1.5) * 0.09) + (lr() - 0.5) * w * 0.05, sy2 = fnD(sx2) + 8 * S, ch = (i === 3 ? 74 : 20 + i * 10) * S * (0.8 + lr() * 0.35), cw2 = ch * 0.17;
          puff(ctx, sx2 - lxs * ch * 0.45, sy2, ch * 0.7, ch * 0.07, C('#7d4a30'), 0.5, 0.2);
          [[C('#2f5b3c', dep2), 0, 1], [C('#62935a', dep2), lxs * 0.18, 0.46]].forEach(function (cc) { ctx.strokeStyle = cc[0]; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; var dx = cc[1] * cw2; ctx.lineWidth = cw2 * cc[2]; ctx.beginPath(); ctx.moveTo(sx2 + dx, sy2 - cw2 * 0.4); ctx.lineTo(sx2 + dx, sy2 - ch); ctx.stroke(); ctx.lineWidth = cw2 * 0.72 * cc[2]; ctx.beginPath(); ctx.moveTo(sx2 + dx, sy2 - ch * 0.42); ctx.quadraticCurveTo(sx2 - ch * 0.27 + dx, sy2 - ch * 0.4, sx2 - ch * 0.27 + dx, sy2 - ch * 0.7); ctx.moveTo(sx2 + dx, sy2 - ch * 0.55); ctx.quadraticCurveTo(sx2 + ch * 0.25 + dx, sy2 - ch * 0.54, sx2 + ch * 0.25 + dx, sy2 - ch * 0.84); ctx.stroke(); });
        }
      }
      return;
    }
    if (land === 'snowland') { // 雪国の村
      range(hy + 8 * S, h * 0.2, 5, '#6f88ab', 0.42, 0.66, 51);
      mist(hy, h * 0.06, 0.5);
      for (i = 0; i < 3; i++) {
        var fnS = curve(hy + [14, 52, 106][i] * S, [14, 20, 22][i] * S, 1 + Math.floor(lr() * 2), lr() * 7, 3, lr() * 7);
        hill(fnS, C('#f8fbff', [0.34, 0.16, 0][i]), C('#b9cde6', [0.34, 0.16, 0.02][i]), h * 0.22);
        var nt = [34, 20, 9][i];
        for (j = 0; j < nt; j++) { var tx2 = (j + lr()) / nt * w, mids = Math.abs(tx2 / w - 0.5); if (i === 2 && mids < 0.2) continue; pine(tx2, fnS(tx2) + [3, 6, 16][i] * S, [9, 15, 32][i] * S * (0.75 + lr() * 0.5), C('#35574f', [0.36, 0.15, 0][i]), C('#f4f8fd', [0.3, 0.1, 0][i])); }
        if (i === 1) for (j = 0; j < 5; j++) { var hx = w * (0.13 + j * 0.185 + lr() * 0.05), hs = (38 + lr() * 14) * S, hb = fnS(hx) + 26 * S; puff(ctx, hx, hb + 3 * S, hs * 1.1, hs * 0.14, dark ? '#ffbf6e' : C('#8ea6c6'), dark ? 0.35 : 0.5, 0.2); house(hx, hb, hs, '#a2745a', '#f6f9fd', true); }
      }
      return;
    }
    if (land === 'hills') {
      hill(curve(hy - 12 * S, 16 * S, 2, lr() * 7, 5, lr() * 7), C('#6f97a3', 0.62), C('#6f97a3', 0.8), h * 0.1);
      var gr = snowy ? ['#eef4fa', '#f3f7fc', '#fafcff', '#ffffff'] : season === 'autumn' ? ['#a9a35a', '#b9a24c', '#a08f42', '#8c8a3e'] : season === 'spring' ? ['#8fbe74', '#94c56a', '#7db45a', '#6aa850'] : ['#7fae6c', '#82b45f', '#6aa452', '#569446'];
      for (i = 0; i < 4; i++) {
        var fnH = curve(hy + [8, 34, 74, 128][i] * S, [16, 24, 28, 24][i] * S, 1 + (i + Math.floor(lr() * 2)) % 2, lr() * 7, 3 + Math.floor(lr() * 2), lr() * 7), dp = [0.42, 0.24, 0.1, 0][i];
        hill(fnH, C(mix(gr[i], '#fff2b0', snowy ? 0 : 0.2), dp), C(mix(gr[i], '#1f4a3c', snowy ? 0.12 : 0.34), dp), h * 0.2);
        if (i === 1 && !snowy) { ctx.strokeStyle = rgba(C(season === 'spring' ? '#f7c9d8' : '#d9d27a', 0.15), 0.4); ctx.lineWidth = 2 * S; ctx.beginPath(); for (j = 1; j < 6; j++) { for (x = w * 0.52; x <= w * 0.8; x += w * 0.02) { var yq = fnH(x) + j * 7 * S; if (x === w * 0.52) ctx.moveTo(x, yq); else ctx.lineTo(x, yq); } } ctx.stroke(); } // 畑
        if (i === 2) house(w * (lxs > 0 ? 0.24 : 0.74), fnH(w * (lxs > 0 ? 0.24 : 0.74)) + 10 * S, 46 * S, '#f1e4cf', snowy ? '#f6f9fd' : '#c65a3e', true);
        var nT = [26, 16, 11, 5][i];
        for (j = 0; j < nT; j++) { var hx2 = (j + lr()) / nT * w, sz = [8, 14, 23, 46][i] * S * (0.75 + lr() * 0.5); if (i === 3 && Math.abs(hx2 / w - 0.5) < 0.26) continue; if (i === 2 && Math.abs(hx2 / w - (lxs > 0 ? 0.24 : 0.74)) < 0.05) continue;
          if (lr() < 0.28) pine(hx2, fnH(hx2) + sz * 0.15, sz * 0.8, C('#35694a', dp), snowy ? C('#f4f8fd', dp) : null); else tree(hx2, fnH(hx2) + sz * 0.15, sz, mix(leafCol(), gr[i], dp * 0.8), lr); }
        if (i === 3) { grassTufts(fnH, 240, hy); if (!snowy && season !== 'autumn') flowers(fnH, 90, season === 'spring' ? ['#ffd6e2', '#ffffff', '#ffe27a'] : ['#ffffff', '#ffe27a', '#ffb0a0']); }
      }
      return;
    }
    // mountains
    range(hy + 4 * S, h * 0.27, 5, '#6f8fb4', 0.42, snowy || season === 'winter' ? 0.72 : season === 'spring' ? 0.4 : 0.2, 11);
    mist(hy, h * 0.09, 0.55);
    range(hy + 26 * S, h * 0.12, 6, snowy ? '#9fb4c8' : season === 'autumn' ? '#8a7f5e' : '#5f8a7c', 0.3, snowy ? 0.55 : 0, 23, true);
    mist(hy + 34 * S, h * 0.06, 0.4);
    for (i = 0; i < 3; i++) {
      var fnM = curve(hy + [40, 76, 132][i] * S, [14, 20, 20][i] * S, 1 + (i % 2), lr() * 7, 3 + i, lr() * 7), dm = [0.24, 0.1, 0][i];
      hill(fnM, C(snowy ? '#eef4fb' : season === 'autumn' ? '#a4964c' : ['#5f9270', '#5f9a5e', '#6ea654'][i], dm), C(snowy ? '#b7cae0' : ['#3f6f5a', '#3a6b48', '#3f7a42'][i], dm), h * 0.2);
      var nM = [70, 44, 12][i];
      for (j = 0; j < nM; j++) { var mx2 = (j + lr()) / nM * w, ms = [10, 17, 38][i] * S * (0.7 + lr() * 0.6); if (i === 2 && Math.abs(mx2 / w - 0.5) < 0.24) continue; if (i === 1 && lr() < 0.3) continue;
        if (season === 'autumn' && lr() < 0.4 || season === 'spring' && lr() < 0.22) tree(mx2, fnM(mx2) + ms * 0.15, ms * 1.05, leafCol(), lr); else pine(mx2, fnM(mx2) + ms * 0.15, ms, C(['#3f6f62', '#2f5f4e', '#2a5644'][i], dm), snowy ? C('#f4f8fd', dm) : null); }
      if (i === 2) { grassTufts(fnM, 220, hy); if (!snowy && season !== 'autumn') flowers(fnM, 70, season === 'spring' ? ['#ffd6e2', '#ffffff', '#ffe27a'] : ['#ffffff', '#cfd8ff', '#ffe27a']); }
    }
  }

  // 粒（フィルムのざらざら）。粒の大きさは絵の大きさに合わせるので、画面でも 4K で保存しても 同じ見え方になる
  function grain(E) {
    if (!(E.o.grain > 0)) return;
    var ctx = E.ctx, w = E.w, h = E.h, img;
    try { img = ctx.getImageData(0, 0, w, h); } catch (e) { return; }
    var d = img.data, amt = E.o.grain * GRAIN, r = rng(12345), a = 12345, x, y, i = 0;
    var nx = Math.max(2, Math.round(w / (1.8 * E.S))), ny = Math.max(2, Math.round(h / (1.8 * E.S))), cell = new Float32Array(nx * ny);
    for (x = 0; x < cell.length; x++) cell[x] = r() * 2 - 1;
    var x0 = new Int32Array(w), x1 = new Int32Array(w), fx = new Float32Array(w);
    for (x = 0; x < w; x++) { var u = x * nx / w; x0[x] = Math.floor(u); x1[x] = (x0[x] + 1) % nx; fx[x] = u - x0[x]; }
    for (y = 0; y < h; y++) {
      var v = y * ny / h, yf = Math.floor(v), fy = v - yf, A = yf * nx, B = ((yf + 1) % ny) * nx;
      for (x = 0; x < w; x++, i += 4) {
        var p = cell[A + x0[x]], q = cell[B + x0[x]];
        p += (cell[A + x1[x]] - p) * fx[x]; q += (cell[B + x1[x]] - q) * fx[x];
        a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
        var n = (p + (q - p) * fy + ((a >> 8) / 4194304 - 1) * 0.3) * amt;
        d[i] += n; d[i + 1] += n; d[i + 2] += n;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  var GRAIN = 85; // ざらざら 100 のときの 明るさのゆれ

  // soft0 = はじめの やわらかさ（書いていないものは 0.4）
  var TYPES = [
    { id: 'waves', ja: 'なみ', en: 'Waves', fn: waves, tile: 'x', pal: 'umi' },
    { id: 'clouds', ja: 'くも', en: 'Clouds', fn: clouds, tile: 'xy', pal: 'pastel' },
    { id: 'mountains', ja: 'やまなみ', en: 'Mountains', fn: mountains, tile: 'x', pal: 'yuyake' },
    { id: 'stars', ja: 'ほしぞら', en: 'Starry sky', fn: stars, tile: 'xy', pal: 'yozora', soft0: 0 },
    { id: 'blobs', ja: 'グラデーション', en: 'Gradient', fn: blobs, tile: '', pal: 'sakura' },
    { id: 'bokeh', ja: 'ひかりの つぶ', en: 'Bokeh', fn: bokeh, tile: 'xy', pal: 'neon' },
    { id: 'dots', ja: 'つぶつぶ', en: 'Confetti', fn: dots, tile: 'xy', pal: 'vivid', soft0: 0 },
    { id: 'polka', ja: 'みずたま', en: 'Polka dots', fn: polka, tile: 'xy', pal: 'kohaku', soft0: 0 },
    { id: 'stripes', ja: 'しましま', en: 'Stripes', fn: stripes, tile: 'xy', pal: 'mint', soft0: 0 },
    { id: 'geometric', ja: 'かたち', en: 'Shapes', fn: geometric, tile: 'xy', pal: 'vivid', soft0: 0 },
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
    if (!opts || opts.soft === undefined) o.soft = type.soft0 === undefined ? 0.5 : type.soft0;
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
      var c = num(g * 88) / 100, off = num((0.5 - c / 2) * 100) / 100, row = c + ' 0 0 0 ' + off + ' ', f = Math.round(45 / Math.sqrt(w * h) * 1e4) / 1e2;
      var id = ctx.def('grain', '<filter id="@ID" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="' + Math.min(0.9, f) + '" numOctaves="2" seed="3"/><feColorMatrix values="' + row + row + row + '0 0 0 0 1"/></filter>');
      noise = '<rect width="' + w + '" height="' + h + '" filter="url(#' + id + ')" style="mix-blend-mode:hard-light"/>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<defs>' + ctx.defs.join('') + '</defs><g>' + ctx.out.join('') + '</g>' + noise + '</svg>';
  }

  root.Backdrop = { toSVG: toSVG, render: render, TYPES: TYPES, PALETTES: PALETTES, skyAt: skyAt, skyInfo: skyInfo, firework: firework, firefly: firefly, aurora: aurora, petal: petal, leaf: leaf, puff: puff, FIRE: FIRE, LEAVES: LEAVES, mix: mix, lum: lum, rgba: rgba, rng: rng, version: '0.4' };
})(typeof window !== 'undefined' ? window : this);
