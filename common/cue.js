/*
 * cue.js — 子ども向けゲームに出てくる小鳥「キュー」（英語 Cue）の共通の部品
 *
 * キューは「はじまりの合図」の係。遊びの じゃまをしない約束:
 *   ・出るのは はじまり（あいさつ）と ごほうび（やったね）だけ。2〜3秒で自分から消え、タップで すぐ消せる。
 *   ・キューが消えるのを待たないと進めない、という形にしない（画面の ほかの場所は ふつうに さわれる）。
 *   ・声なし（文字の吹き出しだけ）。点滅・画面のゆれは使わない。動きは ゆっくり（「動きを減らす」設定なら 動かさない）。
 *   ・お金の画面（kakin.js の ぜんぶ版・ファミリーパス・おとなの確認）が開いているときは 出さない。
 *   ・おうちの人が「キューを出さない」にできる（Cue.toggle() の チェックボックス）。
 *   ・あいさつは その端末で その日の最初の1回だけ。夜（20時〜朝5時）は おやすみの顔で しずかに。
 *
 * 絵は common/cue/ の SVG（形・色は かえない。表情の絵は 左右反転しない）。
 * 設定と「きょう あいさつしたか」は localStorage の cue-v1（同じサイトの ゲームどうしで共有）。
 *
 * ゲーム側の使い方:
 *   <script src="../common/cue.js"></script>
 *   Cue.hello({ lang: 'ja' })   … タイトル（入口）で。その日の最初の1回だけ出る
 *   Cue.yatta({ lang: 'ja' })   … 新しいシール・新記録・ぜんぶクリア のときだけ呼ぶ（1問ごとには呼ばない）
 *   Cue.icon(32)                … 動かない小さなアイコン（<img>）。クレジットや おうちの人のページの すみに
 *   Cue.toggle({ lang: 'ja' })  … 「キューを出す」のチェックボックス（<label>）。おうちの人のページに置く
 *   Cue.off()                   … 出さない設定なら true
 */
(function () {
  'use strict';
  var KEY = 'cue-v1';
  var BASE = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/[^\/]*$/, '') + 'cue/' : '../common/cue/';
  })();
  var IMG = {
    closed: 'cue_house_closed.svg', peek: 'cue_3_nozoku.svg', start: 'cue_1_hajimaruyo.svg',
    night: 'cue_4_oyasumi.svg', yatta: 'cue_8_yatta.svg', sorry: 'cue_7_gomen.svg', icon: 'cue_icon_nikkori.svg'
  };
  var TEXT = {
    ja: { start: 'よーい、スタート！', night: 'こんばんは', yatta: 'やったね！', sorry: 'ごめんね', toggle: 'キュー（あいさつの小鳥）を出す', alt: 'キュー' },
    en: { start: 'Ready, set, go!', night: 'Good evening', yatta: 'You did it!', sorry: 'Sorry', toggle: 'Show Cue (the little greeting bird)', alt: 'Cue' }
  };

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function lang(o) {
    var l = (o && (typeof o.lang === 'function' ? o.lang() : o.lang)) || document.documentElement.lang || 'ja';
    return String(l).slice(0, 2) === 'ja' ? 'ja' : 'en';
  }
  function reduced() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function busy() { return !!document.querySelector('.kk-ov'); } // お金の画面が開いている

  var css = false;
  function injectCss() {
    if (css) return; css = true;
    var st = document.createElement('style');
    st.textContent =
      '.cue-pop{position:fixed;z-index:9000;display:flex;align-items:flex-end;gap:6px;cursor:pointer;' +
      'opacity:0;transform:translateY(16px);transition:opacity .45s ease,transform .6s ease;-webkit-tap-highlight-color:transparent;' +
      'bottom:calc(14px + env(safe-area-inset-bottom,0px));}' +
      '.cue-pop.on{opacity:1;transform:none}' +
      '.cue-pop.r{right:calc(12px + env(safe-area-inset-right,0px));flex-direction:row-reverse}' +
      '.cue-pop.l{left:calc(12px + env(safe-area-inset-left,0px))}' +
      '.cue-pop img{display:block;width:var(--cue-w,96px);height:auto;pointer-events:none;user-select:none;-webkit-user-drag:none}' +
      '.cue-bub{background:#fff;color:#3B2A20;border:3px solid #3B2A20;border-radius:16px;padding:6px 12px;' +
      'font:700 16px/1.3 system-ui,-apple-system,"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;white-space:nowrap;' +
      'margin-bottom:calc(var(--cue-w,96px) * .55);box-shadow:0 2px 0 rgba(0,0,0,.12)}' +
      '.cue-pop.still,.cue-pop.still.on{transition:opacity .3s linear;transform:none}' +
      '.cue-tg{display:inline-flex;align-items:center;gap:8px;font-size:14px;cursor:pointer}' +
      '.cue-tg input{width:20px;height:20px;margin:0}' +
      '.cue-ic{display:inline-block;vertical-align:middle;border-radius:50%}';
    document.head.appendChild(st);
  }

  var cur = null;
  function close(el) {
    if (!el || !el.parentNode) return;
    el.classList.remove('on');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 500);
    if (cur === el) cur = null;
  }

  // frames: [[絵のキー, 何ミリ秒], ...]  最後の絵で 吹き出しを出す
  function show(frames, text, side, width, o) {
    if (off() || busy()) return null;
    injectCss();
    if (cur) close(cur);
    var still = reduced();
    var el = document.createElement('div');
    el.className = 'cue-pop ' + side + (still ? ' still' : '');
    el.style.setProperty('--cue-w', width + 'px');
    el.setAttribute('role', 'status');
    var img = document.createElement('img');
    img.alt = TEXT[lang(o)].alt; img.decoding = 'async';
    var bub = document.createElement('div'); bub.className = 'cue-bub'; bub.textContent = text; bub.style.visibility = 'hidden';
    el.appendChild(img); el.appendChild(bub);
    if (still) frames = frames.slice(-1);
    // 絵を先に読んでおく（切りかえで ちらつかないように）
    frames.forEach(function (f) { new Image().src = BASE + IMG[f[0]]; });
    var timers = [];
    function stop() { timers.forEach(clearTimeout); close(el); }
    el.addEventListener('click', function (e) { e.stopPropagation(); stop(); });
    el.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    img.src = BASE + IMG[frames[0][0]];
    document.body.appendChild(el);
    cur = el;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
    var t = 0;
    frames.forEach(function (f, i) {
      if (i > 0) timers.push(setTimeout(function () { img.src = BASE + IMG[f[0]]; }, t));
      t += f[1];
    });
    var last = t - frames[frames.length - 1][1];
    timers.push(setTimeout(function () { bub.style.visibility = 'visible'; }, last));
    timers.push(setTimeout(stop, t));
    return el;
  }

  function off() { return !!load().off; }
  function setOff(v) { var s = load(); s.off = !!v; save(s); if (v && cur) close(cur); }

  function hello(o) {
    o = o || {};
    var s = load(), d = today();
    if (s.hello === d && !o.force) return null;
    if (off() || busy()) return null;
    var hr = new Date().getHours(), night = hr >= 20 || hr < 5;
    var t = TEXT[lang(o)];
    var el = night
      ? show([['night', 2800]], t.night, 'r', o.width || 110, o)
      : show([['closed', 450], ['peek', 550], ['start', 2000]], t.start, 'r', o.width || 110, o);
    if (el) { s = load(); s.hello = d; save(s); }
    return el;
  }
  function yatta(o) {
    o = o || {};
    return show([['yatta', 2400]], TEXT[lang(o)].yatta, 'l', o.width || 92, o);
  }
  function sorry(o) {
    o = o || {};
    return show([['sorry', 2600]], TEXT[lang(o)].sorry, 'l', o.width || 92, o);
  }
  function icon(px, o) {
    injectCss();
    var i = document.createElement('img');
    i.src = BASE + IMG.icon; i.alt = TEXT[lang(o)].alt; i.width = i.height = px || 28; i.className = 'cue-ic';
    return i;
  }
  function toggle(o) {
    injectCss();
    var l = document.createElement('label'); l.className = 'cue-tg';
    var c = document.createElement('input'); c.type = 'checkbox'; c.checked = !off();
    c.onchange = function () { setOff(!c.checked); };
    l.appendChild(c); l.appendChild(icon(24, o));
    l.appendChild(document.createTextNode(TEXT[lang(o)].toggle));
    return l;
  }

  window.Cue = { hello: hello, yatta: yatta, sorry: sorry, icon: icon, toggle: toggle, off: off, setOff: setOff };
})();
