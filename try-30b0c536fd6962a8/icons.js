/*
 * icons.js — 名前から生まれるアイコン（NameIcon）
 *
 * 名前（どの言語でも）から 32bit の「たね」を作り、決まった描き方だけで SVG を作ります。
 * 乱数は使わないので、同じ名前・同じ設定なら、いつ・どの機器でも同じ絵になります。
 * ⚠️ 描き方（数値・順番）を変えると、同じ名前でも絵が変わります。変えるときは版を上げて記録すること。
 *
 *   NameIcon.svg({name:'たろう', style:'creature'|'flower'|'pattern'|'letter',
 *                 shape:'circle'|'rounded'|'square', variant:0, clear:false, size:512})
 *   いきもの だけ: kind（しゅるい。NameIcon.KINDS）と item（小物。NameIcon.ITEMS か 'none'）で えらべる。なければ名前で決まる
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
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function mix(a, b, t) {
    function p(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    var A = p(a), B = p(b);
    return '#' + A.map(function (v, i) { var x = Math.round(v + (B[i] - v) * t); return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  }
  // 色の組（地・主役・さし色・主役の濃い色・さし色の濃い色）。どの組も なじむように 1つずつ選んだもの
  var PALS = [
    ['#fde9df', '#f2785c', '#f7b84b', '#b8452f', '#d98a1e'], ['#def0fb', '#4a9fd8', '#ffb454', '#23618f', '#e07f2a'], ['#dff5ea', '#3fb58f', '#ff9aa2', '#1f7560', '#e0616e'],
    ['#fff4cf', '#f0b429', '#5aa9c7', '#a86f0d', '#2f7896'], ['#ece6fb', '#9479d9', '#ff9ecb', '#5a419c', '#d65f98'], ['#ffe8e0', '#ff9478', '#7cc4b8', '#c95a41', '#3f8c80'],
    ['#26345a', '#8fb6f2', '#ffd166', '#4b6cb0', '#e3a62b'], ['#24473f', '#8fcf9f', '#ffb37a', '#4a9070', '#e07c48'], ['#46284f', '#d99be0', '#ffc46b', '#965aa3', '#e0913c'],
    ['#fde4ec', '#ef6f96', '#8bbf6a', '#b43d64', '#5d8f3f'], ['#f6ecd9', '#c98f5a', '#5f9ea0', '#8a5a2e', '#37696b'], ['#d8f4f5', '#2fb3bf', '#ff8f6b', '#157680', '#d95b36'],
    ['#e6e4f7', '#6b6fc9', '#f7a64a', '#3f428f', '#cf7717'], ['#edf3da', '#8aae4f', '#e88aa0', '#557528', '#bd5069'], ['#e3ecf4', '#5b7fa6', '#f08a7a', '#34506f', '#c4574a'], ['#ffe9c9', '#e8743b', '#4c9fa3', '#a8461a', '#2b6e72']
  ];
  // 色：名前ごとに決まる。どの絵柄でも同じ色の組になる
  function colors(name, variant) {
    var p = pick(rng(seedOf(name, variant, 'c')), PALS);
    return { bg: p[0], main: p[1], accent: p[2], deep: p[3], accentDeep: p[4], ink: '#33262a', light: '#ffffff', blush: '#ff8f95', darkBg: parseInt(p[0].slice(1, 3), 16) < 0x80 };
  }

  // ---- いきもの（18しゅるい。顔と肩の絵） ----
  // 毛の色（地, おなか・口まわり, 耳の中や もよう）
  var FUR = {
    cat: [['#f3a559', '#fff1dc', '#d97f34'], ['#8c8f9c', '#f2f2f5', '#666977'], ['#fff6ea', '#ffffff', '#f0b98e'], ['#4b4650', '#efe8ea', '#6b6470'], ['#c99a6b', '#fbeedd', '#8d613b']],
    dog: [['#d9a066', '#fff0dc', '#a56a39'], ['#f7ead6', '#ffffff', '#c98d56'], ['#8a5f45', '#f3dfc8', '#5f3e2c'], ['#5b5660', '#f5efe9', '#3f3b45']],
    bear: [['#a8714a', '#f2d9b8', '#7f5233'], ['#d8a878', '#fff0da', '#b17d4e'], ['#f4f1ec', '#ffffff', '#d5cdc4'], ['#6f5143', '#dcbfa2', '#523a2f']],
    rabbit: [['#fffaf5', '#ffffff', '#ffc2c8'], ['#e6c8aa', '#fff5e8', '#f3a5a0'], ['#b9b4c2', '#f7f5fa', '#efb0bd'], ['#f7c9d0', '#fff3f4', '#ef8fa0']],
    fox: [['#ef7f3c', '#fff4e6', '#4a3230'], ['#d9672f', '#ffeedd', '#43292a'], ['#dfe6ee', '#ffffff', '#7d8a9c']],
    panda: [['#fdfaf6', '#ffffff', '#3b363c'], ['#fdf3e8', '#ffffff', '#7a4c3a']],
    koala: [['#a7b0bd', '#eef1f5', '#f3c5cb'], ['#bfa9a0', '#f7ece6', '#f0b9b2']],
    penguin: [['#3e5474', '#ffffff', '#ffb03b'], ['#4f4a5c', '#ffffff', '#ff9d45'], ['#6fa6cf', '#ffffff', '#ffb648']],
    chick: [['#ffd75a', '#fff0b3', '#f79a3e'], ['#ffe79a', '#fff8dc', '#f5934a'], ['#fff6e0', '#ffffff', '#f5a04a']],
    frog: [['#86c65a', '#eaf6cf', '#5a9a38'], ['#5fbf9a', '#dcf6ea', '#38916f'], ['#b8d65a', '#f5fbd6', '#86a632']],
    hedgehog: [['#f3d3ac', '#fff2df', '#8a6048'], ['#f7e0c8', '#fff8ee', '#6d5a63']],
    pig: [['#f9b8bd', '#ffdcdc', '#ee8f9b'], ['#f6cdb8', '#ffe6d8', '#e39a86']],
    sheep: [['#f6dcc4', '#ffeedd', '#fffdf8'], ['#6a5a5c', '#8a7779', '#fbf6ef'], ['#f7d9c6', '#ffeee2', '#f7cbd6']],
    lion: [['#f4bd62', '#fff0d2', '#c8702f'], ['#eccb92', '#fff6e4', '#a4633a']],
    owl: [['#a57c5b', '#f6e6cc', '#7c583d'], ['#8794ab', '#eef2f7', '#626f88'], ['#f4efe6', '#ffffff', '#c9b79e']],
    mouse: [['#b3b1bd', '#f2f1f6', '#f5b8c1'], ['#e7d3bd', '#fff6ea', '#f3a9a4']],
    dino: [['#7cc6a4', '#e6f7ea', '#ffb45e'], ['#8fb3ea', '#e9f1fd', '#ffd166'], ['#c7a3e6', '#f4eafb', '#ff9ecb']],
    ghost: [['#ffffff', '#ffffff', '#cfd6ea'], ['#efe6ff', '#fbf8ff', '#c9b6ee'], ['#e0f4f6', '#f7ffff', '#aad6da']]
  };
  var KINDS = Object.keys(FUR), ITEMS = ['ribbon', 'beanie', 'glasses', 'scarf', 'flower', 'crown', 'headphone', 'bowtie', 'star', 'straw', 'leaf'];

  function creature(C, r, o) {
    var out = [], kind = pick(r, KINDS), item = r() < 0.72 ? pick(r, ITEMS) : 'none', fr = r(), er = r(), mr = r(), xr = r(), bgr = r(), wr = r(), tr = r();
    if (o.kind && FUR[o.kind]) kind = o.kind;
    if (o.item && (o.item === 'none' || ITEMS.indexOf(o.item) >= 0)) item = o.item;
    var list = FUR[kind], F = list[Math.floor(fr * list.length)], fur = F[0], soft = F[1], sub = F[2], ink = C.ink;
    var dk = mix(fur, '#4a2c3c', 0.2), darkFur = parseInt(fur.slice(1, 3), 16) + parseInt(fur.slice(3, 5), 16) < 0xd8;
    var it = C.accent, itD = C.accentDeep, s, i;
    var rx = 29 + (wr - 0.5) * 4, ry = 25.5 + (wr < 0.5 ? 1 : -0.6), cx = 50, cy = 52, top = cy - ry; // 顔
    function add(x) { out.push(x); }
    function E(x, y, a, b, fill, more) { add('<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(a) + '" ry="' + f(b) + '" fill="' + fill + '"' + (more || '') + '/>'); }
    function P(d, fill, more) { add('<path d="' + d + '" fill="' + fill + '"' + (more || '') + '/>'); }
    function Ln(d, col, w, more) { add('<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more || '') + '/>'); }
    function pair(fn) { for (s = -1; s <= 1; s += 2) fn(s); }
    function rot(s, a, x, y) { return ' transform="rotate(' + f(s * a) + ' ' + f(x) + ' ' + f(y) + ')"'; }

    // うしろの飾り（背景なしのときは消える）
    var bgc = mix(C.bg, C.darkBg ? '#ffffff' : C.main, C.darkBg ? 0.1 : 0.2);
    if (bgr < 0.3) add('<circle class="ni-bgpart" cx="50" cy="54" r="41" fill="' + bgc + '" opacity=".75"/>');
    else if (bgr < 0.5) for (i = 0; i < 12; i++) add('<path class="ni-bgpart" d="M50,54 L' + f(50 + 90 * Math.cos(i * 0.5236)) + ',' + f(54 + 90 * Math.sin(i * 0.5236)) + ' L' + f(50 + 90 * Math.cos(i * 0.5236 + 0.26)) + ',' + f(54 + 90 * Math.sin(i * 0.5236 + 0.26)) + 'Z" fill="' + bgc + '" opacity=".6"/>');
    else if (bgr < 0.72) for (i = 0; i < 25; i++) add('<circle class="ni-bgpart" cx="' + f((i % 5) * 22 + (Math.floor(i / 5) % 2 ? 11 : 0)) + '" cy="' + f(Math.floor(i / 5) * 21 + 7) + '" r="2.6" fill="' + bgc + '"/>');

    // からだ（肩）
    if (kind === 'ghost') P('M23,52 C23,30 35,21 50,21 C65,21 77,30 77,52 L79,88 Q74,95 69,88 Q64.5,82 60,88 Q55,95 50,88 Q45,82 40,88 Q35.5,95 31,88 Q26,82 21,88Z', fur);
    else {
      if (kind === 'lion') { for (i = 0; i < 14; i++) E(cx + Math.cos(i / 14 * 6.283) * (rx + 3), cy + Math.sin(i / 14 * 6.283) * (ry + 4), 10, 10, i % 2 ? sub : mix(sub, '#3a1d18', 0.12)); }
      if (kind === 'hedgehog') { var hd = ''; for (i = 0; i <= 26; i++) { var ha = Math.PI * (0.93 + i / 26 * 1.14), hr = i % 2 ? 1.36 : 1.06; hd += (i ? 'L' : 'M') + f(cx + Math.cos(ha) * rx * hr) + ',' + f(cy + 2 + Math.sin(ha) * ry * hr) + ' '; } P(hd + 'Z', sub, ' stroke="' + sub + '" stroke-width="3" stroke-linejoin="round"'); }
      E(50, 102, 27, 27, kind === 'sheep' ? sub : kind === 'hedgehog' ? sub : fur); E(50, 105, 16.5, 23, kind === 'panda' ? sub : soft);
      if (kind === 'panda') { E(50, 102, 27, 27, sub); }
      if (kind === 'dino') for (i = 0; i < 3; i++) E(50, 86 + i * 6, 9 + i * 2, 1, mix(soft, fur, 0.55));
    }

    // 耳
    if (kind === 'cat') pair(function (s) { P('M' + f(cx + s * 27) + ',' + f(top + 18) + ' L' + f(cx + s * 25.5) + ',' + f(top - 9) + ' Q' + f(cx + s * 24.5) + ',' + f(top - 12) + ' ' + f(cx + s * 21.5) + ',' + f(top - 10) + ' L' + f(cx + s * 5) + ',' + f(top + 5) + 'Z', fur); P('M' + f(cx + s * 24) + ',' + f(top + 9) + ' L' + f(cx + s * 23) + ',' + f(top - 4.5) + ' L' + f(cx + s * 12) + ',' + f(top + 4) + 'Z', darkFur ? '#d98a96' : '#ffb3b0'); });
    else if (kind === 'fox') pair(function (s) { P('M' + f(cx + s * 28) + ',' + f(top + 17) + ' L' + f(cx + s * 27) + ',' + f(top - 13) + ' Q' + f(cx + s * 26) + ',' + f(top - 16) + ' ' + f(cx + s * 23) + ',' + f(top - 14) + ' L' + f(cx + s * 5) + ',' + f(top + 5) + 'Z', fur); P('M' + f(cx + s * 27.2) + ',' + f(top - 7) + ' L' + f(cx + s * 27) + ',' + f(top - 13) + ' Q' + f(cx + s * 26) + ',' + f(top - 16) + ' ' + f(cx + s * 23) + ',' + f(top - 14) + ' L' + f(cx + s * 16.5) + ',' + f(top - 7.5) + 'Z', sub); P('M' + f(cx + s * 24.5) + ',' + f(top + 9) + ' L' + f(cx + s * 24) + ',' + f(top - 4) + ' L' + f(cx + s * 13) + ',' + f(top + 4) + 'Z', soft); });
    else if (kind === 'dog') { if (er < 0.5) pair(function (s) { P('M' + f(cx + s * 13) + ',' + f(top + 2) + ' C' + f(cx + s * 24) + ',' + f(top - 7) + ' ' + f(cx + s * 38) + ',' + f(top + 4) + ' ' + f(cx + s * 37) + ',' + f(top + 25) + ' C' + f(cx + s * 36.5) + ',' + f(top + 36) + ' ' + f(cx + s * 26) + ',' + f(top + 34) + ' ' + f(cx + s * 24) + ',' + f(top + 20) + 'Z', sub); }); else pair(function (s) { P('M' + f(cx + s * 26) + ',' + f(top + 15) + ' L' + f(cx + s * 25) + ',' + f(top - 7) + ' Q' + f(cx + s * 23) + ',' + f(top - 10) + ' ' + f(cx + s * 20) + ',' + f(top - 7) + ' L' + f(cx + s * 7) + ',' + f(top + 4) + 'Z', sub); }); }
    else if (kind === 'bear' || kind === 'panda' || kind === 'lion') pair(function (s) { E(cx + s * 20.5, top + 4, 9.2, 9.2, kind === 'panda' ? sub : fur); E(cx + s * 20.5, top + 4.6, 4.9, 4.9, kind === 'panda' ? mix(sub, '#ffffff', 0.2) : kind === 'lion' ? soft : sub); });
    else if (kind === 'mouse') pair(function (s) { E(cx + s * 23, top + 1, 13.5, 13.5, fur); E(cx + s * 23, top + 1.8, 8.6, 8.6, sub); });
    else if (kind === 'koala') pair(function (s) { E(cx + s * 28, top + 10, 13, 12.5, fur); E(cx + s * 28, top + 11.5, 8, 7.8, sub); [-6, 0, 6].forEach(function (d) { E(cx + s * 30 + d * 0.6, top + 21, 3, 3.4, fur); }); });
    else if (kind === 'rabbit') { if (er < 0.65) pair(function (s) { var a = rot(s, 9, cx + s * 11, top + 6); E(cx + s * 11.5, top - 7, 7, 18, fur, a); E(cx + s * 11.5, top - 5, 3.4, 13, sub, a); }); else pair(function (s) { var a = rot(s, 118, cx + s * 13, top + 5); E(cx + s * 13, top - 11, 7, 17, dk, a); E(cx + s * 13, top - 9.5, 3.2, 11.5, sub, a); }); }
    else if (kind === 'pig') pair(function (s) { P('M' + f(cx + s * 27) + ',' + f(top + 14) + ' Q' + f(cx + s * 33) + ',' + f(top - 6) + ' ' + f(cx + s * 26) + ',' + f(top - 6) + ' Q' + f(cx + s * 16) + ',' + f(top - 5) + ' ' + f(cx + s * 9) + ',' + f(top + 3) + 'Z', sub); });
    else if (kind === 'sheep') pair(function (s) { E(cx + s * 31, cy - 5, 9, 5, dk, rot(s, 20, cx + s * 31, cy - 5)); E(cx + s * 31, cy - 4.6, 5.4, 2.6, '#f3a9a4', rot(s, 20, cx + s * 31, cy - 5)); });
    else if (kind === 'owl') pair(function (s) { P('M' + f(cx + s * 27) + ',' + f(top + 14) + ' Q' + f(cx + s * 28) + ',' + f(top - 2) + ' ' + f(cx + s * 25) + ',' + f(top - 8) + ' Q' + f(cx + s * 14) + ',' + f(top - 4) + ' ' + f(cx + s * 7) + ',' + f(top + 3) + 'Z', sub); });
    else if (kind === 'frog') pair(function (s) { E(cx + s * 15.5, top + 3, 11, 11, fur); });
    else if (kind === 'dino') { [[-13, 5.5], [-4.5, 7], [4.5, 7], [13, 5.5]].forEach(function (q) { P('M' + f(cx + q[0] - q[1]) + ',' + f(top + 4 + Math.abs(q[0]) * 0.16) + ' Q' + f(cx + q[0]) + ',' + f(top - 14 + Math.abs(q[0]) * 0.35) + ' ' + f(cx + q[0] + q[1]) + ',' + f(top + 4 + Math.abs(q[0]) * 0.16) + 'Z', sub); }); }
    else if (kind === 'chick') Ln('M50,' + f(top + 2) + ' Q47,' + f(top - 7) + ' 42,' + f(top - 6.5) + ' M50,' + f(top + 2) + ' Q50.5,' + f(top - 9) + ' 55,' + f(top - 10.5), dk, 2.8);
    else if (kind === 'hedgehog') pair(function (s) { E(cx + s * 22, top + 9, 6.2, 6.2, dk); E(cx + s * 22, top + 9.6, 3.3, 3.3, '#f3a9a4'); });

    // 顔の形
    if (kind !== 'ghost') {
      var fr2 = kind === 'pig' || kind === 'frog' ? 1.06 : kind === 'owl' || kind === 'penguin' ? 0.98 : 1;
      if (kind === 'fox') P('M' + f(cx - rx) + ',' + f(cy - 5) + ' C' + f(cx - rx) + ',' + f(top - 1) + ' ' + f(cx + rx) + ',' + f(top - 1) + ' ' + f(cx + rx) + ',' + f(cy - 5) + ' C' + f(cx + rx + 2) + ',' + f(cy + 12) + ' ' + f(cx + 14) + ',' + f(cy + ry + 1) + ' 50,' + f(cy + ry + 1) + ' C' + f(cx - 14) + ',' + f(cy + ry + 1) + ' ' + f(cx - rx - 2) + ',' + f(cy + 12) + ' ' + f(cx - rx) + ',' + f(cy - 5) + 'Z', fur);
      else E(cx, cy, rx * fr2, ry, fur);
    }
    // もよう
    if (kind === 'cat') {
      if (tr < 0.45) { [-7, 0, 7].forEach(function (d) { Ln('M' + f(cx + d) + ',' + f(top + 2.2) + ' L' + f(cx + d * 0.85) + ',' + f(top + (d ? 8 : 10)), sub, 3); }); pair(function (s) { Ln('M' + f(cx + s * (rx - 1.5)) + ',' + f(cy + 1) + ' L' + f(cx + s * (rx - 6.5)) + ',' + f(cy + 1.8) + ' M' + f(cx + s * (rx - 2.2)) + ',' + f(cy + 6.6) + ' L' + f(cx + s * (rx - 7)) + ',' + f(cy + 6.4), sub, 2.4); }); }
      else if (tr < 0.7) P('M' + f(cx + 2) + ',' + f(top + 0.2) + ' C' + f(cx + 4) + ',' + f(top + 14) + ' ' + f(cx + 14) + ',' + f(top + 21) + ' ' + f(cx + 27.5) + ',' + f(cy - 5) + ' C' + f(cx + 25) + ',' + f(top + 7) + ' ' + f(cx + 14) + ',' + f(top) + ' ' + f(cx + 2) + ',' + f(top + 0.2) + 'Z', sub);
    }
    if (kind === 'dog' && tr < 0.55) E(cx + 11.5, cy - 4, 9.5, 11, sub, ' opacity=".9"');
    if (kind === 'fox') pair(function (s) { P('M50,' + f(cy + ry + 1) + ' C' + f(cx + s * 13) + ',' + f(cy + ry + 1) + ' ' + f(cx + s * (rx + 1.4)) + ',' + f(cy + 13) + ' ' + f(cx + s * (rx + 0.2)) + ',' + f(cy - 1) + ' C' + f(cx + s * 20) + ',' + f(cy + 1) + ' ' + f(cx + s * 9) + ',' + f(cy + 5) + ' 50,' + f(cy + 6) + 'Z', soft); });
    if (kind === 'panda') pair(function (s) { E(cx + s * 12.5, cy + 0.6, 7.6, 9, sub, rot(s, 28, cx + s * 12.5, cy + 0.6)); });
    if (kind === 'penguin') P('M50,' + f(cy - 9) + ' C' + f(cx + 6) + ',' + f(cy - 20) + ' ' + f(cx + 24) + ',' + f(cy - 16) + ' ' + f(cx + 23.5) + ',' + f(cy + 3) + ' C' + f(cx + 23) + ',' + f(cy + 18) + ' ' + f(cx + 11) + ',' + f(cy + ry - 1) + ' 50,' + f(cy + ry - 1) + ' C' + f(cx - 11) + ',' + f(cy + ry - 1) + ' ' + f(cx - 23) + ',' + f(cy + 18) + ' ' + f(cx - 23.5) + ',' + f(cy + 3) + ' C' + f(cx - 24) + ',' + f(cy - 16) + ' ' + f(cx - 6) + ',' + f(cy - 20) + ' 50,' + f(cy - 9) + 'Z', soft);
    if (kind === 'owl') { pair(function (s) { E(cx + s * 11.5, cy, 13, 13.5, soft); }); E(cx, cy + 12, 11, 9, soft); }
    if (kind === 'hedgehog') P('M' + f(cx - rx) + ',' + f(cy - 2) + ' C' + f(cx - rx) + ',' + f(top - 1) + ' ' + f(cx + rx) + ',' + f(top - 1) + ' ' + f(cx + rx) + ',' + f(cy - 2) + ' L' + f(cx + 22) + ',' + f(cy - 11) + ' L' + f(cx + 15) + ',' + f(cy - 8.5) + ' L' + f(cx + 8) + ',' + f(cy - 14) + ' L' + f(cx) + ',' + f(cy - 9.5) + ' L' + f(cx - 8) + ',' + f(cy - 14) + ' L' + f(cx - 15) + ',' + f(cy - 8.5) + ' L' + f(cx - 22) + ',' + f(cy - 11) + 'Z', sub, ' stroke="' + sub + '" stroke-width="1.4" stroke-linejoin="round"');
    if (kind === 'sheep') [[-19, 9, 8.5], [-11, 2, 9.5], [0, -1, 10.5], [11, 2, 9.5], [19, 9, 8.5], [-6, 7, 7.5], [6, 7, 7.5]].forEach(function (q) { E(cx + q[0], top + q[1], q[2], q[2], sub); });
    if (kind === 'frog' || kind === 'dino') pair(function (s) { E(cx + s * 21, cy - (kind === 'frog' ? 3 : 9), 2.2, 1.7, sub, ' opacity=".55"'); E(cx + s * 17, cy - (kind === 'frog' ? 7 : 13), 1.5, 1.2, sub, ' opacity=".55"'); });
    if (kind === 'lion') P('M' + f(cx - 7) + ',' + f(top + 1.5) + ' Q50,' + f(top + 13) + ' ' + f(cx + 7) + ',' + f(top + 1.5) + 'Z', sub);
    if (kind !== 'ghost') P('M' + f(cx - rx * 0.86) + ',' + f(cy + ry * 0.5) + ' Q50,' + f(cy + ry * 1.32) + ' ' + f(cx + rx * 0.86) + ',' + f(cy + ry * 0.5) + ' Q50,' + f(cy + ry * 1.02) + ' ' + f(cx - rx * 0.86) + ',' + f(cy + ry * 0.5) + 'Z', '#3b2340', ' opacity=".08"'); // あごの影

    // 目
    var ey = cy - 1, dx = 12, eyes = ['dot', 'dot', 'big', 'big', 'happy', 'sleepy', 'wink', 'side'], eye = eyes[Math.floor(xr * eyes.length)];
    if (kind === 'frog') { ey = top + 3; dx = 15.5; pair(function (s) { E(cx + s * dx, ey, 7.6, 7.6, '#ffffff'); }); if (eye === 'happy' || eye === 'sleepy') eye = 'dot'; }
    if (kind === 'owl') { dx = 11.5; pair(function (s) { E(cx + s * dx, ey + 1, 8.2, 8.2, mix(C.accent, '#ffd166', 0.5)); }); ey += 1; if (eye === 'happy' || eye === 'sleepy' || eye === 'wink') eye = 'big'; }
    if (kind === 'ghost') { ey = cy - 4; dx = 10.5; }
    if (kind === 'penguin') dx = 11.5;
    var eInk = kind === 'panda' || (darkFur && !/penguin|sheep/.test(kind)) || kind === 'sheep' && darkFur ? '#ffffff' : ink, lite = eInk === '#ffffff';
    function oneEye(x, s, e) {
      if (e === 'happy') return Ln('M' + f(x - 4.4) + ',' + f(ey + 1.8) + ' Q' + f(x) + ',' + f(ey - 4.6) + ' ' + f(x + 4.4) + ',' + f(ey + 1.8), eInk, 2.6);
      if (e === 'sleepy') { Ln('M' + f(x - 4.4) + ',' + f(ey - 0.6) + ' Q' + f(x) + ',' + f(ey + 4) + ' ' + f(x + 4.4) + ',' + f(ey - 0.6), eInk, 2.6); return Ln('M' + f(x + s * 3.8) + ',' + f(ey + 1) + ' L' + f(x + s * 5.6) + ',' + f(ey + 2.6), eInk, 1.6); }
      var a = e === 'big' ? 4.7 : 3.9, b = e === 'big' ? 5.7 : 4.3;
      if (lite) { E(x, ey, a + 0.5, b + 0.5, '#ffffff'); a -= 0.9; b -= 0.9; }
      var ox = e === 'side' ? (tr < 0.5 ? -1.1 : 1.1) : 0; E(x + ox * (lite ? 0.6 : 0), ey, a, b, ink); E(x - a * 0.3 + ox * 0.9, ey - b * 0.36, a * 0.38, a * 0.38, '#ffffff'); E(x + a * 0.34 + ox * 0.5, ey + b * 0.4, a * 0.19, a * 0.19, '#ffffff', ' opacity=".85"');
    }
    oneEye(cx - dx, -1, eye === 'wink' ? 'dot' : eye); oneEye(cx + dx, 1, eye === 'wink' ? 'happy' : eye);
    if (kind === 'dog' && xr > 0.3 || kind === 'lion') pair(function (s) { Ln('M' + f(cx + s * 9.5) + ',' + f(ey - 9.6) + ' Q' + f(cx + s * 12.5) + ',' + f(ey - 11) + ' ' + f(cx + s * 15) + ',' + f(ey - 9), mix(sub, ink, 0.35), 1.9); });
    // ほっぺ
    if (kind !== 'panda' || tr < 0.6) pair(function (s) { E(cx + s * (kind === 'penguin' ? 17.5 : kind === 'owl' ? 21 : 20), cy + (kind === 'ghost' ? 3.5 : 7.8), 4.3, 2.8, darkFur ? '#e88a94' : C.blush, ' opacity=".62"'); });

    // 鼻と口
    var my = cy + 7.5, mk = ['smile', 'cat', 'open', 'smile', 'cat', 'tongue'][Math.floor(mr * 6)], mInk = darkFur && /sheep/.test(kind) ? '#fff3ea' : ink;
    function mouth(y, w) {
      if (mk === 'smile') Ln('M' + f(cx - w) + ',' + f(y) + ' Q50,' + f(y + w * 1.05) + ' ' + f(cx + w) + ',' + f(y), mInk, 2);
      else if (mk === 'cat') Ln('M' + f(cx - w * 1.15) + ',' + f(y + 0.6) + ' Q' + f(cx - w * 0.6) + ',' + f(y + 4.2) + ' 50,' + f(y) + ' Q' + f(cx + w * 0.6) + ',' + f(y + 4.2) + ' ' + f(cx + w * 1.15) + ',' + f(y + 0.6), mInk, 2);
      else { P('M' + f(cx - w) + ',' + f(y) + ' Q50,' + f(y - 0.8) + ' ' + f(cx + w) + ',' + f(y) + ' Q' + f(cx + w * 0.8) + ',' + f(y + 7) + ' 50,' + f(y + 7) + ' Q' + f(cx - w * 0.8) + ',' + f(y + 7) + ' ' + f(cx - w) + ',' + f(y) + 'Z', '#8a2f3c'); E(50, y + 5.2, w * 0.56, 1.8, '#ff8f95'); if (mk === 'tongue') P('M' + f(cx - 1.8) + ',' + f(y - 0.3) + ' h3.6 v1.6 q-1.8,1 -3.6,0Z', '#ffffff'); }
    }
    if (/^(cat|bear|dog|panda|lion|mouse|rabbit)$/.test(kind)) {
      if (kind !== 'rabbit') E(50, my + 3.4, kind === 'cat' || kind === 'mouse' ? 8.8 : 10.4, kind === 'cat' || kind === 'mouse' ? 6 : 7.8, soft);
      if (kind === 'cat' || kind === 'rabbit' || kind === 'mouse') P('M' + f(cx - 2.5) + ',' + f(my - 1.6) + ' Q50,' + f(my - 2.7) + ' ' + f(cx + 2.5) + ',' + f(my - 1.6) + ' Q' + f(cx + 1.6) + ',' + f(my + 1.3) + ' 50,' + f(my + 1.5) + ' Q' + f(cx - 1.6) + ',' + f(my + 1.3) + ' ' + f(cx - 2.5) + ',' + f(my - 1.6) + 'Z', '#ee7f8b');
      else { E(50, my - 0.4, 3.9, 2.8, ink); E(48.7, my - 1.3, 1.2, 0.7, '#ffffff', ' opacity=".6"'); }
      Ln('M50,' + f(my + 1.4) + ' L50,' + f(my + 3.2), mInk, 1.7); mouth(my + 3.4, 4);
      if (kind === 'rabbit' && mk !== 'open' && mk !== 'tongue') P('M' + f(cx - 2.3) + ',' + f(my + 4.7) + ' h4.6 v2.6 q-2.3,1.4 -4.6,0Z', '#ffffff', ' stroke="' + mix(soft, ink, 0.35) + '" stroke-width=".7"');
      if (kind === 'cat' || kind === 'mouse') pair(function (s) { Ln('M' + f(cx + s * 24) + ',' + f(cy + 10.5) + ' L' + f(cx + s * 34) + ',' + f(cy + 8.8) + ' M' + f(cx + s * 23) + ',' + f(cy + 14) + ' L' + f(cx + s * 32.5) + ',' + f(cy + 15.4), C.darkBg ? '#ffffff' : ink, 1, ' opacity=".45"'); });
    } else if (kind === 'fox') { E(50, my + 2.2, 3.4, 2.6, ink); E(48.9, my + 1.4, 1, 0.6, '#ffffff', ' opacity=".6"'); mouth(my + 6.6, 3.8); }
    else if (kind === 'koala') { E(50, my - 1.6, 5, 7, '#4b4650'); E(48.4, my - 5, 1.5, 2, '#ffffff', ' opacity=".4"'); mouth(my + 7.6, 3.4); }
    else if (kind === 'pig') { E(50, my + 1.4, 8.8, 6.3, sub); pair(function (s) { E(cx + s * 3.1, my + 1.4, 1.5, 2.3, mix(sub, '#6a2438', 0.5)); }); mouth(my + 10, 3.6); }
    else if (kind === 'penguin' || kind === 'chick' || kind === 'owl') { P('M' + f(cx - 5.4) + ',' + f(my - 1.4) + ' Q50,' + f(my - 6) + ' ' + f(cx + 5.4) + ',' + f(my - 1.4) + ' Q' + f(cx + 2) + ',' + f(my + 4.6) + ' 50,' + f(my + 5) + ' Q' + f(cx - 2) + ',' + f(my + 4.6) + ' ' + f(cx - 5.4) + ',' + f(my - 1.4) + 'Z', kind === 'owl' ? '#f0a040' : sub); Ln('M' + f(cx - 4.6) + ',' + f(my - 1) + ' Q50,' + f(my + 1.4) + ' ' + f(cx + 4.6) + ',' + f(my - 1), mix(kind === 'owl' ? '#f0a040' : sub, '#7a3a10', 0.45), 1.2); }
    else if (kind === 'frog') { Ln(mk === 'cat' ? 'M' + f(cx - 15) + ',' + f(cy + 3) + ' Q' + f(cx - 8) + ',' + f(cy + 12) + ' 50,' + f(cy + 6) + ' Q' + f(cx + 8) + ',' + f(cy + 12) + ' ' + f(cx + 15) + ',' + f(cy + 3) : 'M' + f(cx - 16) + ',' + f(cy + 3) + ' Q50,' + f(cy + 18) + ' ' + f(cx + 16) + ',' + f(cy + 3), ink, 2.3); pair(function (s) { E(cx + s * 2.6, cy - 2, 0.9, 1.1, mix(sub, ink, 0.4)); }); }
    else if (kind === 'dino') { pair(function (s) { E(cx + s * 3, my - 1, 1, 1.3, mix(fur, ink, 0.55)); }); mouth(my + 5, 6.4); }
    else if (kind === 'ghost') { if (mk === 'cat' || mk === 'smile') mouth(cy + 3.5, 3.8); else { E(50, cy + 7, 3.4, 4.4, '#6a4a6a'); E(50, cy + 9.4, 2, 1.6, '#ff8f95'); } }
    else if (kind === 'hedgehog') { E(50, my + 0.4, 3.6, 2.9, ink); E(48.8, my - 0.5, 1.1, 0.7, '#ffffff', ' opacity=".6"'); mouth(my + 5.4, 3.6); }
    else { P('M' + f(cx - 3) + ',' + f(my + 0.4) + ' Q50,' + f(my + 3.6) + ' ' + f(cx + 3) + ',' + f(my + 0.4), 'none', ' stroke="' + mInk + '" stroke-width="1.8" stroke-linecap="round"'); mouth(my + 5, 3.4); }

    // 小物
    var hy = kind === 'frog' ? top - (item === 'ribbon' || item === 'flower' || item === 'star' ? 3 : 15) : kind === 'ghost' ? 22 : top, side = tr < 0.5 ? -1 : 1, W = '#ffffff';
    if (item === 'ribbon') { var bx = cx + side * 15, by = hy + 3.5, tf = ' transform="rotate(' + side * 18 + ' ' + f(bx) + ' ' + f(by) + ')"'; add('<g' + tf + '>'); pair(function (s) { P('M' + f(bx) + ',' + f(by) + ' C' + f(bx + s * 4) + ',' + f(by - 9) + ' ' + f(bx + s * 13) + ',' + f(by - 9) + ' ' + f(bx + s * 12) + ',' + f(by) + ' C' + f(bx + s * 13) + ',' + f(by + 8) + ' ' + f(bx + s * 4) + ',' + f(by + 8) + ' ' + f(bx) + ',' + f(by) + 'Z', it); P('M' + f(bx + s * 2) + ',' + f(by) + ' L' + f(bx + s * 8) + ',' + f(by - 2.4) + ' L' + f(bx + s * 7.6) + ',' + f(by + 2.2) + 'Z', itD, ' opacity=".5"'); }); E(bx, by, 3.2, 3.6, itD); add('</g>'); }
    else if (item === 'beanie') { P('M' + f(cx - 23) + ',' + f(hy + 9) + ' C' + f(cx - 22) + ',' + f(hy - 13) + ' ' + f(cx + 22) + ',' + f(hy - 13) + ' ' + f(cx + 23) + ',' + f(hy + 9) + 'Z', it); [-12, -4, 4, 12].forEach(function (d) { Ln('M' + f(cx + d) + ',' + f(hy + 5) + ' Q' + f(cx + d * 0.9) + ',' + f(hy - 3) + ' ' + f(cx + d * 0.45) + ',' + f(hy - 7), itD, 1.4, ' opacity=".45"'); }); P('M' + f(cx - 25) + ',' + f(hy + 6) + ' Q50,' + f(hy - 0.5) + ' ' + f(cx + 25) + ',' + f(hy + 6) + ' Q' + f(cx + 27) + ',' + f(hy + 10) + ' ' + f(cx + 24.5) + ',' + f(hy + 12.4) + ' Q50,' + f(hy + 6) + ' ' + f(cx - 24.5) + ',' + f(hy + 12.4) + ' Q' + f(cx - 27) + ',' + f(hy + 10) + ' ' + f(cx - 25) + ',' + f(hy + 6) + 'Z', itD); E(50, hy - 9.5, 5.6, 5.6, W); E(51.5, hy - 8, 3.6, 3.6, mix('#ffffff', it, 0.2)); }
    else if (item === 'glasses') { var gx = dx, gc = C.darkBg ? mix(C.accentDeep, '#5a2c1c', 0.25) : C.deep, gr = kind === 'frog' || kind === 'owl' ? 9.2 : 8; pair(function (s) { add('<circle cx="' + f(cx + s * gx) + '" cy="' + f(ey) + '" r="' + gr + '" fill="#ffffff" fill-opacity=".2" stroke="' + gc + '" stroke-width="2.1"/>'); Ln('M' + f(cx + s * (gx + gr)) + ',' + f(ey - 1) + ' L' + f(cx + s * (rx - 0.5)) + ',' + f(ey - 2.4), gc, 1.9); }); if (gx - gr > 0.6) Ln('M' + f(cx - gx + gr) + ',' + f(ey - 0.8) + ' Q50,' + f(ey - 3) + ' ' + f(cx + gx - gr) + ',' + f(ey - 0.8), gc, 1.9); }
    else if (item === 'scarf') { P('M' + f(cx - 25) + ',' + f(cy + 21) + ' Q50,' + f(cy + 35) + ' ' + f(cx + 25) + ',' + f(cy + 21) + ' Q' + f(cx + 29) + ',' + f(cy + 27) + ' ' + f(cx + 25) + ',' + f(cy + 31) + ' Q50,' + f(cy + 45) + ' ' + f(cx - 25) + ',' + f(cy + 31) + ' Q' + f(cx - 29) + ',' + f(cy + 27) + ' ' + f(cx - 25) + ',' + f(cy + 21) + 'Z', it); P('M' + f(cx + side * 9) + ',' + f(cy + 34) + ' L' + f(cx + side * 20) + ',' + f(cy + 31) + ' L' + f(cx + side * 22) + ',' + f(cy + 50) + ' L' + f(cx + side * 11) + ',' + f(cy + 50) + 'Z', itD); [-17, -6, 5, 16].forEach(function (d) { Ln('M' + f(cx + d) + ',' + f(cy + 28.6 - Math.abs(d) * 0.16) + ' L' + f(cx + d) + ',' + f(cy + 37 - Math.abs(d) * 0.2), W, 1.8, ' opacity=".55"'); }); }
    else if (item === 'flower') { var fx = cx + side * 18, fy = hy + 6; for (i = 0; i < 5; i++) E(fx + Math.cos(i * 1.2566 - 1.57) * 4.9, fy + Math.sin(i * 1.2566 - 1.57) * 4.9, 4.1, 4.1, i % 2 ? it : mix(it, '#ffffff', 0.18)); E(fx, fy, 3.3, 3.3, parseInt(it.slice(1, 3), 16) > 0xe8 && parseInt(it.slice(3, 5), 16) > 0xa8 ? '#ffffff' : '#ffe08a'); P('M' + f(fx - side * 5) + ',' + f(fy + 5) + ' q' + -side * 7 + ',-1 ' + -side * 8 + ',4 q' + side * 5 + ',2 ' + side * 8 + ',-4Z', '#6fae5c'); }
    else if (item === 'crown') { P('M' + f(cx - 13) + ',' + f(hy + 4) + ' L' + f(cx - 15) + ',' + f(hy - 9) + ' L' + f(cx - 6.6) + ',' + f(hy - 3) + ' L50,' + f(hy - 12.5) + ' L' + f(cx + 6.6) + ',' + f(hy - 3) + ' L' + f(cx + 15) + ',' + f(hy - 9) + ' L' + f(cx + 13) + ',' + f(hy + 4) + ' Q50,' + f(hy) + ' ' + f(cx - 13) + ',' + f(hy + 4) + 'Z', '#ffcf4a', ' stroke="#ffcf4a" stroke-width="2" stroke-linejoin="round"'); P('M' + f(cx - 13.6) + ',' + f(hy + 1) + ' Q50,' + f(hy - 3) + ' ' + f(cx + 13.6) + ',' + f(hy + 1) + ' L' + f(cx + 13.2) + ',' + f(hy + 4.8) + ' Q50,' + f(hy + 0.8) + ' ' + f(cx - 13.2) + ',' + f(hy + 4.8) + 'Z', '#e8a92c'); E(50, hy - 4.6, 1.9, 1.9, '#ef6f7e'); pair(function (s) { E(cx + s * 9.4, hy - 2.4, 1.4, 1.4, '#6fb7e8'); }); }
    else if (item === 'headphone') { Ln('M' + f(cx - rx - 0.5) + ',' + f(cy) + ' C' + f(cx - rx - 1) + ',' + f(hy - 10) + ' ' + f(cx + rx + 1) + ',' + f(hy - 10) + ' ' + f(cx + rx + 0.5) + ',' + f(cy), itD, 4); pair(function (s) { add('<rect x="' + f(cx + s * (rx + 1) - 5) + '" y="' + f(cy - 8.5) + '" width="10" height="18" rx="5" fill="' + it + '"/>'); add('<rect x="' + f(cx + s * (rx - 2.5) - 2) + '" y="' + f(cy - 6.5) + '" width="4" height="14" rx="2" fill="' + itD + '"/>'); }); }
    else if (item === 'bowtie') { var ty = cy + 29; pair(function (s) { P('M50,' + f(ty) + ' L' + f(cx + s * 13) + ',' + f(ty - 6.6) + ' Q' + f(cx + s * 15.5) + ',' + f(ty) + ' ' + f(cx + s * 13) + ',' + f(ty + 6.6) + 'Z', it, ' stroke="' + it + '" stroke-width="1.6" stroke-linejoin="round"'); E(cx + s * 9.4, ty, 1.3, 1.3, W, ' opacity=".7"'); }); E(50, ty, 3.4, 3.7, itD); }
    else if (item === 'star') { var qx = cx + side * 17, qy = hy + 6, sd = ''; for (i = 0; i < 10; i++) { var qa = i * 0.62832 - 1.5708, qr = i % 2 ? 3.7 : 7.8; sd += (i ? 'L' : 'M') + f(qx + Math.cos(qa) * qr) + ',' + f(qy + Math.sin(qa) * qr) + ' '; } P(sd + 'Z', '#ffd24d', ' stroke="#ffd24d" stroke-width="2" stroke-linejoin="round"'); E(qx - 1.6, qy - 1.8, 1.3, 1, W, ' opacity=".7"'); }
    else if (item === 'straw') { E(50, hy + 5.5, 34, 6.6, '#e2b765'); P('M' + f(cx - 18) + ',' + f(hy + 4.5) + ' C' + f(cx - 17) + ',' + f(hy - 14) + ' ' + f(cx + 17) + ',' + f(hy - 14) + ' ' + f(cx + 18) + ',' + f(hy + 4.5) + ' Q50,' + f(hy + 9) + ' ' + f(cx - 18) + ',' + f(hy + 4.5) + 'Z', '#f2cf85'); P('M' + f(cx - 17.8) + ',' + f(hy + 0.4) + ' Q50,' + f(hy + 5) + ' ' + f(cx + 17.8) + ',' + f(hy + 0.4) + ' L' + f(cx + 18) + ',' + f(hy + 4.6) + ' Q50,' + f(hy + 9.2) + ' ' + f(cx - 18) + ',' + f(hy + 4.6) + 'Z', C.darkBg ? it : C.main); }
    else if (item === 'leaf') { Ln('M50,' + f(hy + 2) + ' Q49.4,' + f(hy - 4) + ' 50,' + f(hy - 7), '#4f8a45', 2.4); P('M50,' + f(hy - 6) + ' C43,' + f(hy - 17) + ' 33,' + f(hy - 13) + ' 32.5,' + f(hy - 8) + ' C38,' + f(hy - 3) + ' 46,' + f(hy - 3) + ' 50,' + f(hy - 6) + 'Z', '#7cc062'); P('M50,' + f(hy - 6) + ' C57,' + f(hy - 17) + ' 67,' + f(hy - 13) + ' 67.5,' + f(hy - 8) + ' C62,' + f(hy - 3) + ' 54,' + f(hy - 3) + ' 50,' + f(hy - 6) + 'Z', '#5fa84f'); }
    return out.join('');
  }

  // ---- はな（7しゅるい） ----
  function flower(C, r) {
    var out = [], kind = pick(r, ['sakura', 'daisy', 'dahlia', 'cosmos', 'camellia', 'sunflower', 'pansy']), rot0 = r() * 60 - 30, sw = r() < 0.4, bgr = r(), i, L;
    var A = sw ? C.accent : C.main, B = sw ? C.main : C.accent, Ad = sw ? C.accentDeep : C.deep, green = C.darkBg ? '#7dbb7a' : '#6fae6a', gd = C.darkBg ? '#5a9a62' : '#4f8f55';
    function petalD(len, wd, notch, tip) { // まんなか(50,50)から上へのびる花びら
      var y = 50 - len, n = notch * len;
      return 'M50,50 C' + f(50 - wd * 0.7) + ',' + f(50 - len * 0.25) + ' ' + f(50 - wd * 1.25) + ',' + f(y + len * 0.22) + ' ' + f(50 - (tip ? 0.6 : wd * 0.42)) + ',' + f(y) + (notch ? ' L50,' + f(y + n) + ' L' : tip ? ' L' : ' Q50,' + f(y - len * 0.05) + ' ') + f(50 + (tip ? 0.6 : wd * 0.42)) + ',' + f(y) + ' C' + f(50 + wd * 1.25) + ',' + f(y + len * 0.22) + ' ' + f(50 + wd * 0.7) + ',' + f(50 - len * 0.25) + ' 50,50Z';
    }
    function ring(n, len, wd, notch, tip, col, edge, off, vein) {
      for (var q = 0; q < n; q++) {
        var a = rot0 + off + q * 360 / n, t = ' transform="rotate(' + f(a) + ' 50 50)"';
        out.push('<path d="' + petalD(len, wd, notch, tip) + '" fill="' + (q % 2 ? mix(col, '#ffffff', 0.08) : col) + '" stroke="' + edge + '" stroke-width=".7" stroke-opacity=".5"' + t + '/>');
        if (vein) out.push('<path d="M50,' + f(50 - len * 0.3) + ' L50,' + f(50 - len * 0.74) + ' M' + f(50 - wd * 0.28) + ',' + f(50 - len * 0.34) + ' L' + f(50 - wd * 0.42) + ',' + f(50 - len * 0.64) + ' M' + f(50 + wd * 0.28) + ',' + f(50 - len * 0.34) + ' L' + f(50 + wd * 0.42) + ',' + f(50 - len * 0.64) + '" fill="none" stroke="' + edge + '" stroke-width="1" stroke-linecap="round" opacity=".42"' + t + '/>');
      }
    }
    function dot(x, y, q, c, op) { out.push('<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(q) + '" fill="' + c + '"' + (op ? ' opacity="' + op + '"' : '') + '/>'); }
    if (bgr < 0.4) out.push('<circle class="ni-bgpart" cx="50" cy="50" r="43" fill="' + mix(C.bg, C.darkBg ? '#ffffff' : C.main, 0.13) + '"/>');
    if (kind !== 'pansy' || r() < 2) for (i = 0; i < 3; i++) { var la = ' transform="rotate(' + f(rot0 + 40 + i * 120) + ' 50 50)"'; out.push('<path d="M50,24 C40,20 38,9 50,3.5 C62,9 60,20 50,24Z" fill="' + (i % 2 ? gd : green) + '"' + la + '/><path d="M50,24 L50,8" fill="none" stroke="' + (i % 2 ? green : gd) + '" stroke-width="1.2" stroke-linecap="round"' + la + '/>'); }
    var pale = mix(A, '#ffffff', 0.5), white = mix(A, '#ffffff', 0.86);
    if (kind === 'sakura') { ring(5, 35, 14.5, 0.14, false, pale, A, 0, true); for (i = 0; i < 10; i++) { var a1 = (rot0 + i * 36) * Math.PI / 180, ln = i % 2 ? 9 : 13; out.push('<path d="M50,50 L' + f(50 + Math.sin(a1) * ln) + ',' + f(50 - Math.cos(a1) * ln) + '" stroke="' + Ad + '" stroke-width="1" opacity=".7"/>'); dot(50 + Math.sin(a1) * ln, 50 - Math.cos(a1) * ln, 1.6, '#ffd05a'); } dot(50, 50, 3.6, Ad); }
    else if (kind === 'daisy') { ring(13, 35, 5.4, 0, false, mix(white, A, 0.22), A, 13.8, false); ring(13, 33.5, 5.4, 0, false, white, A, 0, false); dot(50, 50, 10, '#f7b733'); dot(50, 49, 8.4, '#ffd05a'); for (i = 0; i < 12; i++) dot(50 + Math.cos(i * 2.4) * Math.sqrt(i) * 2.1, 49.4 + Math.sin(i * 2.4) * Math.sqrt(i) * 2.1, 0.9, '#d98a1e', 0.7); }
    else if (kind === 'dahlia') { [[14, 36, 6.6, Ad], [12, 29.5, 6.4, mix(Ad, A, 0.55)], [10, 22.5, 5.8, A], [8, 15.5, 4.8, mix(A, '#ffffff', 0.28)], [6, 9, 3.6, mix(A, '#ffffff', 0.52)]].forEach(function (q, n) { ring(q[0], q[1], q[2], 0, true, q[3], Ad, n * 13, false); }); dot(50, 50, 2.6, B); }
    else if (kind === 'cosmos') { ring(8, 36, 10, 0.06, false, A, Ad, 0, true); for (i = 0; i < 8; i++) out.push('<path d="' + petalD(17, 4.6, 0, false) + '" fill="' + Ad + '" opacity=".38" transform="rotate(' + f(rot0 + i * 45) + ' 50 50)"/>'); dot(50, 50, 7, '#f7b733'); for (i = 0; i < 9; i++) dot(50 + Math.cos(i * 0.698) * 5.3, 50 + Math.sin(i * 0.698) * 5.3, 1.5, '#ffdf86'); }
    else if (kind === 'camellia') { ring(6, 35, 16, 0, false, Ad, mix(Ad, '#000000', 0.25), 30, false); ring(6, 30, 14, 0, false, A, Ad, 0, false); ring(5, 20, 10.5, 0, false, mix(A, '#ffffff', 0.2), Ad, 20, false); for (i = 0; i < 12; i++) { var a2 = i * 0.5236; out.push('<path d="M50,50 L' + f(50 + Math.cos(a2) * 7) + ',' + f(50 + Math.sin(a2) * 7) + '" stroke="#fff3cf" stroke-width="1.8" stroke-linecap="round"/>'); dot(50 + Math.cos(a2) * 7.6, 50 + Math.sin(a2) * 7.6, 1.5, '#ffc83d'); } dot(50, 50, 3, '#fff3cf'); }
    else if (kind === 'sunflower') { ring(16, 37, 6.4, 0, true, '#f09a2a', '#c96f12', 11.25, false); ring(16, 34, 6.4, 0, true, '#ffc93c', '#e08a1a', 0, false); dot(50, 50, 14.5, '#6a4027'); for (i = 0; i < 44; i++) dot(50 + Math.cos(i * 2.39996) * Math.sqrt(i) * 2, 50 + Math.sin(i * 2.39996) * Math.sqrt(i) * 2, 0.95, i > 26 ? '#a8713f' : '#8d5a34'); }
    else { // パンジー
      [[36, 28, 17, 15, Ad], [64, 28, 17, 15, Ad]].forEach(function (q) { out.push('<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="' + q[2] + '" ry="' + q[3] + '" fill="' + q[4] + '"/>'); });
      [[30, 49], [70, 49]].forEach(function (q) { out.push('<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="17.5" ry="15" fill="' + A + '"/><ellipse cx="' + (q[0] < 50 ? 37 : 63) + '" cy="51" rx="9" ry="7" fill="' + mix(Ad, '#1c1030', 0.45) + '" opacity=".75"/>'); });
      out.push('<path d="M50,50 C28,52 26,80 40,83 Q46,84 50,79 Q54,84 60,83 C74,80 72,52 50,50Z" fill="' + mix(A, '#ffffff', 0.4) + '"/><path d="M50,52 C41,56 40,68 44,69 L47,62 L50,71 L53,62 L56,69 C60,68 59,56 50,52Z" fill="' + mix(Ad, '#1c1030', 0.45) + '" opacity=".78"/>'); dot(50, 51.5, 4.2, '#ffd05a'); dot(50, 51.5, 1.8, '#e08a1a');
    }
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
    for (var t = 0; filled < half * n * 0.66 && t < 200; t++) {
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
    var col = clear ? C.deep : '#ffffff';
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
        defs = '<linearGradient id="' + id + 'g" gradientTransform="rotate(' + f(ang) + ' .5 .5)"><stop offset="0" stop-color="' + C.deep + '"/><stop offset="1" stop-color="' + mix(C.deep, C.main, 0.72) + '"/></linearGradient>';
        bg = '<rect width="100" height="100" fill="url(#' + id + 'g)"/>';
      }
      text = letterParts(C, r, name, o.clear);
      body = text.deco;
      if (!o.noText) body += '<text x="50" y="' + text.y + '" text-anchor="middle" font-family=\'' + FONT + '\' font-weight="900" font-size="' + text.fs + '" fill="' + text.color + '">' + esc(text.ch) + '</text>';
    } else {
      if (!o.clear) bg = '<rect width="100" height="100" fill="' + C.bg + '"/>';
      body = style === 'flower' ? flower(C, r) : style === 'pattern' ? pattern(C, r) : creature(C, r, o);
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

  root.NameIcon = { svg: svg, png: png, clean: clean, seed: seedOf, KINDS: KINDS, ITEMS: ITEMS, version: 2 };
})(typeof window !== 'undefined' ? window : this);
