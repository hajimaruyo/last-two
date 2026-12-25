/*
 * sound.js — そらタブの音（SkySound）
 * 雨・波・風・鳥・虫・街・かみなり・花火の音を、録音ファイルを使わず その場で計算して作ります。
 * 最初は切ってあり、画面の右下のボタンか せってい で入れたときだけ鳴ります。
 *
 *   SkySound.set({ weather, land, season, night }, true, 0.5)  // 場面、鳴らすか、大きさ（0〜1）
 *   SkySound.thunder(near) / SkySound.boom(pan)                // かみなり・花火（画面の動きに合わせてよぶ）
 */
(function (root) {
  'use strict';
  var RATE = 22050, cache = {};

  function rnd(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // くり返しても つなぎ目の出ない音を作る。同じ雑音を2周通し、2周めだけを使う（フィルターの状態が 始めと終わりでそろう）
  function bake(ctx, key, sec, make) {
    if (cache[key]) return cache[key];
    var n = Math.round(sec * RATE), buf = ctx.createBuffer(2, n, RATE);
    for (var ch = 0; ch < 2; ch++) {
      var r = rnd(key.length * 977 + ch * 131 + key.charCodeAt(0)), noise = new Float32Array(n), out = buf.getChannelData(ch), i;
      for (i = 0; i < n; i++) noise[i] = r() * 2 - 1;
      var step = make(n, r, ch);
      for (i = 0; i < n; i++) step(noise[i], i, null);
      for (i = 0; i < n; i++) out[i] = step(noise[i], i, null);
      if (step.after) step.after(out);
    }
    return cache[key] = buf;
  }
  function sin(i, n, times, ph) { return Math.sin(i / n * Math.PI * 2 * times + ph); }

  // かえるの声。のどの「ブッ」という短い息の粒（1声に10〜20粒）を、鳴き袋の響きに通して1声を作り、鳴き続ける組を重ねる。
  // f: 響きの高さ, pn: 粒の数, len: 1声の長さ(秒), rate: 1秒に鳴く回数, low: 低いほうの響き（f の何倍か）。df・pv・lv・rv は、そのゆらぎ
  var FROG = { f: 3080, df: 210, pn: 16, pv: 4, len: 0.105, lv: 0.03, rate: 3.7, rv: 1.1, low: 0.5 }; // アマガエル（論文の測定値: 高さ 約3080Hz、1声 約0.1秒、粒 15〜20）
  function croak(r, k, f, len, pn) { // 1声
    var n = Math.round((len + 0.03) * RATE), o = new Float32Array(n), ex = new Float32Array(n), t = 0.001, p, i, j, gap = len / pn;
    for (p = 0; p < pn; p++) { // 粒は だんだん強くなり、最後に すっと弱まる。間も強さも そろわない
      var u = p / (pn - 1), a = (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.08))) * (0.78 + r() * 0.4), s = Math.floor(t * RATE), w = 5 + Math.floor(r() * 7);
      for (j = 0; j < w && s + j + 1 < n; j++) { var h = a * ((r() * 2 - 1) * 0.5 + (j === 0 ? 1.6 : 0)); ex[s + j] += h; ex[s + j + 1] -= h * 0.9; }
      t += gap * (0.86 + r() * 0.28) * (1.08 - 0.16 * u);
    }
    [[k.low, 0.42, 150], [1, 1, 210], [1.46, 0.16, 420]].forEach(function (v) { // 響き3つ
      var y1 = 0, y2 = 0, R = Math.exp(-Math.PI * v[2] / RATE), fr = f * v[0]; if (fr > RATE * 0.45) return;
      for (var c = 0, w2 = Math.PI * 2 * fr / RATE, g = (1 - R) * 6 * v[1] * Math.sin(w2), y = i = 0; i < n; i++) { if (i % 64 === 0) c = 2 * R * Math.cos(w2 * (0.975 + 0.04 * Math.min(1, i / RATE / len))); y = g * ex[i] + c * y1 - R * R * y2; y2 = y1; y1 = y; o[i] += y; }
    });
    for (i = 0; i < 300; i++) o[n - 1 - i] *= i / 300;
    return o;
  }
  function pond(pairs, near0, near1, gain) { // 組の数（1組は2匹で、かわりばんこに鳴く）、近さの下と上（1=目の前）、大きさ
    return function (n, r0, ch) {
      var f = function () { return 0; };
      f.after = function (out) {
        var r = rnd(4242), sec = n / RATE, k = FROG;
        for (var g = 0; g < pairs; g++) {
          var rate = k.rate + (r() - 0.5) * k.rv, start = r() * sec, end = start + sec * (0.4 + r() * 0.38), base = near0 + (near1 - near0) * r();
          for (var m = 0; m < 2; m++) {
            var near = base * (0.75 + r() * 0.35), fr = k.f + (r() + r() - 1) * k.df * 1.6, len0 = k.len + (r() - 0.5) * k.lv, pan = r() * 1.7 - 0.85, lp = 0.28 + 0.62 * near, taps = [], q, t = start + (m ? 0.5 / rate + r() * 1.5 : 0), t1 = end - (m ? r() * 3 : 0), i0 = 0;
            var side = Math.sqrt((1 + (ch ? pan : -pan)) / 2), late = Math.max(0, ch ? -pan : pan) * 0.0006 * RATE, amp = gain * near * near;
            for (q = 0; q < 7; q++) taps.push([Math.floor((0.008 + Math.pow(r(), 1.4) * 0.16 + ch * 0.003 * (q % 3)) * RATE), (r() < 0.5 ? -1 : 1) * (0.1 + 0.42 * (1 - near)) * (1 - q * 0.09) * 0.7]);
            while (t < t1) {
              var swell = Math.min(1, 0.35 + i0 * 0.09) * Math.min(1, 0.3 + (t1 - t) * 0.5), c = croak(r, k, fr * (0.985 + r() * 0.03), len0 * (0.9 + r() * 0.2), Math.round(k.pn + (r() - 0.5) * k.pv)), at = Math.floor(t * RATE + late), a = amp * swell * (0.75 + r() * 0.35), z = 0, z2 = 0, i;
              for (i = 0; i < c.length; i++) { z += lp * (c[i] - z); z2 += lp * (z - z2); c[i] = z2 * a; out[(at + i) % n] += c[i] * side * (0.45 + 0.55 * near); }
              for (q = 0; q < 7; q++) { var d = at + taps[q][0], b = taps[q][1] * 0.7; for (i = 0; i < c.length; i++) out[(d + i) % n] += c[i] * b; }
              i0++; t += (1 / rate) * (0.93 + r() * 0.14); if (r() < 0.012) t += 0.4 + r() * 1.6; // ときどき ひと休み
            }
          }
        }
      };
      return f;
    };
  }

  var MAKE = {
    rain: [9, function (n, r) { // サーッという雨と、近くに落ちる しずく
      var lo = 0, hi = 0, b = 0, f = function (x, i) { hi += 0.44 * (x - hi); lo += 0.16 * (hi - lo); b += 0.035 * (x - b); return (hi - lo) * 0.38 * (1 + 0.12 * sin(i, n, 2, 1) + 0.07 * sin(i, n, 5, 4)) + b * 0.42; };
      f.after = function (out) {
        for (var d = 0; d < 420; d++) { var at = Math.floor(r() * n), fr = 650 + Math.pow(r(), 1.6) * 2600, a = 0.012 + Math.pow(r(), 3) * 0.1, len = RATE * (0.008 + r() * 0.03), up = 1 + r() * 0.5; for (var i = 0; i < len * 4; i++) out[(at + i) % n] += a * Math.sin(i / RATE * Math.PI * 2 * fr * (1 + up * 0.1 * i / len)) * Math.exp(-i / len) * Math.min(1, i / 12); }
      };
      return f;
    }],
    waves: [26, function (n, r, ch) { // 寄せて返す波。大きいほど 明るい音に
      var W = [[0.02, 1], [0.27, 0.72], [0.5, 0.95], [0.77, 0.62]], a = 0, b = 0, c = 0;
      return function (x, i) {
        var e = 0.05, u = i / n; W.forEach(function (w) { var t = ((u - w[0] + ch * 0.008) % 1 + 1) % 1 * 26; e += w[1] * (t < 2.6 ? Math.pow(t / 2.6, 2.4) : Math.exp(-(t - 2.6) / 1.9)); });
        var k = 0.03 + 0.34 * Math.min(1, e); a += k * (x - a); b += k * (a - b); c += 0.012 * (x - c); return b * (0.1 + e * 0.75) + c * 0.6 * (0.35 + e);
      };
    }],
    lake: [19, function (n, r, ch) { // 岸に ちゃぷんと寄せる 小さな波
      var laps = [], a = 0, b = 0, c = 0, q; for (q = 0; q < 15; q++) laps.push([(q + r() * 0.7) / 15, 0.35 + r() * 0.65, 0.22 + r() * 0.3, 0.10 + r() * 0.09]);
      return function (x, i) {
        var e = 0, k = 0.1, u = i / n; laps.forEach(function (w) { var t = ((u - w[0]) % 1 + 1) % 1 * 19, v; if (t > 2.4) return; v = w[1] * (t < 0.14 ? t / 0.14 : Math.exp(-(t - 0.14) / w[2])); if (v > e) { e = v; k = w[3] * (1 + 0.7 * Math.min(1, t * 2)); } });
        a += k * (x - a); b += k * (a - b); c += 0.02 * (x - c); return (b - c) * e * 1.5 + b * 0.05;
      };
    }],
    wind: [22, function (n, r, ch) { // 強くなったり弱くなったりする風
      var lo = 0, bd = 0;
      return function (x, i) { var g = 0.5 + 0.3 * sin(i, n, 1, 0.4) + 0.2 * sin(i, n, 3, 2 + ch * 0.3), f = 2 * Math.sin(Math.PI * (190 + 330 * g + 40 * sin(i, n, 7, ch)) / RATE), h = x - lo - 0.32 * bd; bd += f * h; lo += f * bd; return (bd * 0.27 + lo * 0.2) * (0.18 + g * g); };
    }],
    city: [12, function (n) { // 遠くの街の ざわめき
      var a = 0, b = 0; return function (x, i) { a += 0.045 * (x - a); b += 0.045 * (a - b); return b * 1.1 * (1 + 0.25 * sin(i, n, 2, 0) + 0.15 * sin(i, n, 5, 2)); };
    }],
    insects: [12, function (n, r, ch) { // すず虫のような リーンリーン と、こおろぎのような コロコロ
      return function (x, i) {
        var t = i / RATE, p = t % 1.5, q = (t + 0.4) % 2, rin = p < 1.05 ? Math.sin(Math.PI * p / 1.05) : 0, ko = q < 0.8 ? Math.sin(Math.PI * q / 0.8) : 0;
        var trem = 0.5 + 0.5 * Math.sin(Math.PI * 2 * 26 * t), tr2 = Math.pow(0.5 + 0.5 * Math.sin(Math.PI * 2 * 17 * t), 3);
        return 0.085 * rin * trem * Math.sin(Math.PI * 2 * 4100 * t) * (ch ? 0.4 : 1) + 0.065 * ko * tr2 * Math.sin(Math.PI * 2 * 3150 * t) * (ch ? 1 : 0.35);
      };
    }],
    falls: [14, function (n, r, ch) { // 滝の音。低い ゴー と、高い サー
      var a = 0, b = 0, c = 0, d = 0; return function (x, i) { a += 0.32 * (x - a); b += 0.1 * (a - b); c += 0.05 * (x - c); d += 0.05 * (c - d); return ((a - b) * 0.2 + d * 1.0) * (1 + 0.1 * sin(i, n, 2, ch) + 0.06 * sin(i, n, 7, 1 + ch)); };
    }],
    chime: [23, function (n, r) { // 風鈴。ときどき チリン
      var f = function () { return 0; }; f.after = function (out) { for (var d = 0; d < 6; d++) { var at = Math.floor((d + 0.15 + r() * 0.6) / 6 * n), k = 1 + Math.floor(r() * 3), base = 2350 * (1 + (r() - 0.5) * 0.02), j; for (j = 0; j < k; j++) { var a = 0.07 * (0.5 + r() * 0.5) / (1 + j * 0.5), s0 = at + Math.floor(j * RATE * (0.16 + r() * 0.14)), len = RATE * 0.75; for (var i = 0; i < len * 4; i++) out[(s0 + i) % n] += a * Math.min(1, i / 30) * Math.exp(-i / len) * (Math.sin(i / RATE * Math.PI * 2 * base) + 0.4 * Math.exp(-i / len * 1.5) * Math.sin(i / RATE * Math.PI * 2 * base * 2.42)); } } }; return f;
    }],
    frogs: [32, pond(13, 0.18, 0.42, 17.5)] // 田んぼの向こうの アマガエルの大合唱
  };

  // 場面ごとの音のまぜ方
  function mixOf(s) {
    var m = {}, wet = s.weather === 'rain' || s.weather === 'storm', calm = !wet && s.weather !== 'snow';
    if (wet) m.rain = s.weather === 'storm' ? 1.15 : 0.85;
    if (s.weather === 'storm') m.wind = 0.8;
    if (s.weather === 'snow') m.wind = 0.4;
    if (s.weather === 'fog') m.wind = 0.25;
    if (s.land === 'sea') m.waves = 0.9; else if (s.land === 'island') m.waves = 0.65;
    else if (s.land === 'lake') { m.lake = wet ? 0.35 : 0.6; m.wind = Math.max(m.wind || 0, 0.2); }
    else if (s.land === 'falls') { m.falls = wet ? 0.4 : 0.6; }
    else if (s.land === 'ice') { m.lake = 0.4; m.wind = Math.max(m.wind || 0, 0.55); }
    else if (s.land === 'city') m.city = wet ? 0.3 : 0.6;
    else if (s.land === 'desert') m.wind = Math.max(m.wind || 0, 0.7);
    else m.wind = Math.max(m.wind || 0, s.land === 'snowland' ? 0.5 : 0.35);
    if (calm && s.night && (s.season === 'summer' || s.season === 'autumn') && /mountains|hills|lake|paddy|falls|flowers|oldtown|none|city/.test(s.land)) m.insects = s.season === 'summer' ? (s.land === 'city' ? 0.05 : 0.09) : (s.land === 'city' ? 0.1 : 0.24); // 夏は花火があるので もっと小さく
    if (s.land === 'paddy' && s.night && (s.season === 'spring' || s.season === 'summer') && s.weather !== 'storm' && s.weather !== 'snow') m.frogs = wet ? 0.3 : 0.5;
    if (s.land === 'savanna' && calm && s.night) m.insects = 0.12;
    if (s.land === 'oldtown' && calm && s.season === 'summer') m.chime = 0.5;
    s.birds = calm && !s.night && s.season !== 'winter' && /mountains|hills|lake|paddy|falls|flowers|oldtown|savanna|island/.test(s.land);
    return m;
  }

  function chirp(ctx, out, at, r) { // 小鳥のさえずり
    var kind = r(), n = kind < 0.4 ? 2 + Math.floor(r() * 3) : 4 + Math.floor(r() * 5), base = 2500 + r() * 1700, t = at, far = 0.25 + r() * 0.75;
    var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, dst = out;
    if (pan) { pan.pan.value = r() * 1.6 - 0.8; pan.connect(out); dst = pan; }
    for (var i = 0; i < n; i++) {
      var o = ctx.createOscillator(), g = ctx.createGain(), len = kind < 0.4 ? 0.13 + r() * 0.1 : 0.05 + r() * 0.04, f0 = base * (0.92 + r() * 0.2), f1 = f0 * (r() < 0.5 ? 1.28 : 0.78);
      o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.6); o.frequency.exponentialRampToValueAtTime(f0 * 1.04, t + len);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * far, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0003, t + len);
      o.connect(g); g.connect(dst); o.start(t); o.stop(t + len + 0.02); t += len + (kind < 0.4 ? 0.09 + r() * 0.08 : 0.03);
    }
  }
  // 雑音の ひとかたまり（かみなり・花火）
  function burst(ctx, out, at, len, freq0, freq1, gain, attack, pan) {
    var n = Math.round(len * RATE), b = ctx.createBuffer(1, n, RATE), d = b.getChannelData(0), i, s = 0;
    for (i = 0; i < n; i++) { s += 0.35 * ((Math.random() * 2 - 1) - s); d[i] = s * 1.6; }
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = b;
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq0, at); f.frequency.exponentialRampToValueAtTime(freq1, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0004, at + len);
    src.connect(f); f.connect(g);
    if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    src.start(at); src.stop(at + len);
  }
  function thunderAt(ctx, out, at, near) {
    burst(ctx, out, at, 5.5, 420, 55, 0.6 * near, 0.12, 0); burst(ctx, out, at + 0.5 + Math.random() * 0.5, 4, 240, 50, 0.5 * near, 0.4, 0.3); burst(ctx, out, at + 1.5 + Math.random(), 4.5, 170, 45, 0.45 * near, 0.7, -0.3);
    if (near > 0.7) burst(ctx, out, at, 0.7, 3200, 300, 0.22, 0.01, 0);
  }
  function boomAt(ctx, out, at, pan) {
    burst(ctx, out, at, 1.9, 260, 50, 1.5, 0.01, pan); // おなかに ひびく ドーン
    burst(ctx, out, at, 0.75, 1500, 180, 1.1, 0.006, pan); // スマホの小さなスピーカーでも聞こえる高さの音
    burst(ctx, out, at + 0.28, 1.6, 700, 120, 0.32, 0.12, -pan); // 遠くの はね返り
    for (var i = 0; i < 34; i++) burst(ctx, out, at + 0.45 + Math.random() * 1.2, 0.05, 6500, 2500, 0.03 + 0.12 * Math.random(), 0.002, pan); // パラパラ
  }

  // 打ち上がる音。ポンと出て、息のような風の音が 少しずつ低くなりながら遠ざかり、開く前に消える。
  // 機械の笛のように聞こえないよう、音の高さは雑音を細くしぼって作り、毎回すこしずつ変える。
  function whistleAt(ctx, out, at, pan, len) {
    var n = Math.round(len * RATE), b = ctx.createBuffer(1, n, RATE), d = b.getChannelData(0), i, src = ctx.createBufferSource(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    src.buffer = b; if (p) { p.pan.value = pan; p.connect(out); }
    var hi = 1250 + Math.random() * 450, sing = Math.random() < 0.6 ? 1 : 0.35, lfo = ctx.createOscillator(), dep = ctx.createGain();
    lfo.frequency.setValueAtTime(9, at); lfo.frequency.linearRampToValueAtTime(6, at + len); dep.gain.setValueAtTime(8, at); dep.gain.linearRampToValueAtTime(38, at + len * 0.8); lfo.connect(dep); lfo.start(at); lfo.stop(at + len);
    [[1, 26, 0.34 * sing], [2.02, 22, 0.07 * sing], [1.25, 0.9, 0.045]].forEach(function (v) { // 笛の芯・その倍の高さ・風
      var f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = v[1];
      f.frequency.setValueAtTime(hi * v[0], at); f.frequency.exponentialRampToValueAtTime(hi * v[0] * 0.56, at + len); dep.connect(f.frequency);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v[2], at + len * 0.22); g.gain.linearRampToValueAtTime(v[2] * 0.55, at + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, at + len * 0.93);
      src.connect(f); f.connect(g); g.connect(p || out);
    });
    src.start(at); src.stop(at + len);
    burst(ctx, out, at, 0.4, 420, 80, 0.4, 0.008, pan); // 筒から出る ポン
  }

  function voice(ctx, out, name, gain, fade) {
    var m = MAKE[name], s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = bake(ctx, name, m[0], m[1]); s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + fade);
    s.connect(g); g.connect(out); s.start(t, fade ? Math.random() * m[0] : 0);
    return { src: s, g: g, gain: gain };
  }
  function chain(ctx) { var g = ctx.createGain(), c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 6; g.connect(c); c.connect(ctx.destination); return g; }

  var ac = null, master = null, on = false, scene = {}, playing = {}, vol = 0.5, birdT = 0, sleepT = 0, waiting = null;
  function level() { return on && !document.hidden ? Math.pow(vol, 1.6) * 1.5 : 0; }
  function ramp(g, v, sec) { var t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + sec); }
  function wake() { // ブラウザは、画面を1回さわるまで音を止めることがある
    if (!on || !ac || document.hidden) return;
    ac.resume().then(note, function () {});
    note();
  }
  function note() { if (waiting) waiting(on && ac && ac.state !== 'running'); }
  function birds() {
    clearTimeout(birdT);
    if (!on || !scene.birds) return;
    birdT = setTimeout(function () { if (ac && ac.state === 'running' && !document.hidden) chirp(ac, master, ac.currentTime + 0.05, Math.random); birds(); }, 1800 + Math.random() * 6500);
  }
  function apply() {
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    clearTimeout(sleepT);
    if (!on || document.hidden) {
      if (ac) { ramp(master.gain, 0, 0.5); sleepT = setTimeout(function () { if (ac && (!on || document.hidden)) ac.suspend(); }, 650); }
      clearTimeout(birdT); note(); return true;
    }
    if (!ac) { ac = new AC(); master = chain(ac); master.gain.value = 0; }
    var want = mixOf(scene), k;
    for (k in playing) if (!want[k]) { (function (v) { ramp(v.g.gain, 0, 2); v.src.stop(ac.currentTime + 2.2); })(playing[k]); delete playing[k]; }
    for (k in want) { if (!playing[k]) playing[k] = voice(ac, master, k, want[k], 2); else if (playing[k].gain !== want[k]) { playing[k].gain = want[k]; ramp(playing[k].g.gain, want[k], 2); } }
    ramp(master.gain, level(), 0.8); birds(); wake(); return true;
  }
  if (root.document) {
    ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, wake, true); });
    document.addEventListener('visibilitychange', function () { if (ac || on) apply(); });
  }

  root.SkySound = {
    set: function (s, isOn, v) { scene = s; on = !!isOn; vol = v == null ? vol : v; if (on || ac) apply(); else note(); },
    thunder: function (near) { if (on && ac && ac.state === 'running') thunderAt(ac, master, ac.currentTime + 0.4 + (1 - near) * 2.2, near); },
    boom: function (pan) { if (on && ac && ac.state === 'running') boomAt(ac, master, ac.currentTime + 0.12, pan); },
    whistle: function (pan, sec) { if (on && ac && ac.state === 'running') whistleAt(ac, master, ac.currentTime + 0.02, pan, sec); },
    onWaiting: function (fn) { waiting = fn; },
    state: function () { return { on: on, ctx: ac ? ac.state : 'none', playing: Object.keys(playing), birds: !!scene.birds, level: master ? master.gain.value : 0 }; },
    // 確かめ用: 場面の音を sec 秒ぶん計算して返す
    renderTest: function (s, sec, v) {
      cache = {}; var c = new OfflineAudioContext(2, sec * 44100, 44100), g = chain(c), m = mixOf(s), k; g.gain.value = Math.pow(v, 1.6) * 1.5;
      for (k in m) voice(c, g, k, m[k], 0);
      if (s.birds) for (var t = 0.5; t < sec - 1; t += 3) chirp(c, g, t, Math.random);
      if (s.weather === 'storm') thunderAt(c, g, 1, 1); if (s.boom) { whistleAt(c, g, 0.1, 0.4, 1.5); boomAt(c, g, 1.6, 0.4); }
      return c.startRendering().then(function (b) { cache = {}; return b; });
    }
  };
})(window);
