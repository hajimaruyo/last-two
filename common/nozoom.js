/*
 * ピンチ（2本指）や 2回タップで 画面が拡大してしまうのを ふせぐ（全ゲーム共通、2026-12-13〜）
 *
 * なぜ要るか：
 *  - スマホでゲームの画面を拡大すると、ボタンが はみ出す・指の位置がずれる・ドラッグが止まる・
 *    縮めようとしても ゲームが指を受けとってしまい もどせない、などの不具合が起きる。
 *  - iPhone・iPad の Safari は、viewport の「user-scalable=no」を 無視するので、それだけでは止まらない。
 *
 * すること：
 *  1) viewport に maximum-scale=1 と user-scalable=no を そろえる（Android の Chrome はこれで止まる。
 *     iPhone では、字の小さい入力らんを押したときの 自動の拡大も止まる）
 *  2) iPhone の ピンチ（gesturestart / gesturechange）と、2本指の touchmove を止める
 *  3) 2回タップでの拡大を止める（touch-action: manipulation）
 *  4) data-onefinger を付けた要素（ドラッグで動かす画面など）では、最初に置いた指だけを使い、
 *     あとから来た指は その指を はなすまで わたさない（2本指で さわっても ドラッグが とぶ・止まる が起きない）。
 *     ほかの場所に 手のひらが のっていても、その要素の中の 最初の指は ちゃんと使える。
 *  5) もし拡大されてしまっていたら（入る前から拡大していた・設定で強制拡大 など）：
 *     - 拡大中は 止めるのを やめて、どこでも 2本指で 縮められるようにする
 *     - 指を はなしたら、自動で 元の大きさに もどす
 *
 * 使い方：各ゲームの <head> の viewport の すぐあとに
 *   <script src="../common/nozoom.js"></script>
 * （defer を付けない。早く動くほど よい）。入口ページ（games/ play/ など ふつうに読むページ）には入れない。
 * ゲームから もどしたいときは window.noZoom.reset() を呼ぶ。
 */
(function () {
  if (window.noZoom) return;
  var doc = document, root = doc.documentElement, vv = window.visualViewport;

  // 1) viewport をそろえる
  var meta = doc.querySelector('meta[name=viewport]');
  if (!meta) { meta = doc.createElement('meta'); meta.name = 'viewport'; meta.content = 'width=device-width,initial-scale=1'; doc.head.appendChild(meta); }
  var parts = meta.content.split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s && !/^(maximum-scale|minimum-scale|user-scalable)\s*=/i.test(s); });
  parts.push('maximum-scale=1', 'user-scalable=no');
  var base = parts.join(',');
  meta.content = base;

  function zoomed() { return !!(vv && vv.scale > 1.01); }

  // 3) 2回タップの拡大を止める。拡大中は どこでも 2本指で縮められるようにする（ゲームの touch-action:none より強く）
  var st = doc.createElement('style');
  st.textContent = 'html{touch-action:manipulation}html.nz-zoomed,html.nz-zoomed *{touch-action:auto!important}';
  (doc.head || root).appendChild(st);

  // 2) ピンチを止める（拡大中は止めない＝縮めて もどせるように）
  function stopPinch(e) { if (!zoomed()) e.preventDefault(); }
  doc.addEventListener('gesturestart', stopPinch, { passive: false });
  doc.addEventListener('gesturechange', stopPinch, { passive: false });
  doc.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length > 1 && !zoomed()) e.preventDefault();
  }, { passive: false });

  // 4) data-onefinger の中では 最初の指だけを使う
  var owner = {};   // 指の番号 → その指が もっている要素
  function hold(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-onefinger]') : null;
    if (!el) return;
    if (e.type === 'pointerdown') {
      if (el._nzFinger != null && el._nzFinger !== e.pointerId) { e.stopImmediatePropagation(); return; }
      el._nzFinger = e.pointerId; owner[e.pointerId] = el;
    } else if (el._nzFinger != null && el._nzFinger !== e.pointerId) e.stopImmediatePropagation();
  }
  function free(e) { var el = owner[e.pointerId]; if (el) { delete owner[e.pointerId]; if (el._nzFinger === e.pointerId) el._nzFinger = null; } }
  ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (type) { window.addEventListener(type, hold, true); });
  window.addEventListener('pointerup', free); window.addEventListener('pointercancel', free);
  // もしもの ため：指が 1本も なくなったら ぜんぶ ときはなつ
  doc.addEventListener('touchend', function (e) { if (e.touches && !e.touches.length) for (var k in owner) free({ pointerId: +k }); }, { passive: true });

  // 5) 拡大されていたら 元にもどす
  var fingers = 0, timer = 0;
  function reset() {
    if (!zoomed()) return;
    // viewport を ほんの少し変えて すぐ もどすと、ブラウザが 大きさを 1倍に もどす
    meta.content = base.replace('maximum-scale=1', 'maximum-scale=1.01');
    setTimeout(function () { meta.content = base; }, 60);
  }
  function later() { clearTimeout(timer); timer = setTimeout(function () { if (!fingers) reset(); }, 350); }
  function mark() { root.classList.toggle('nz-zoomed', zoomed()); }
  doc.addEventListener('touchstart', function (e) { fingers = e.touches ? e.touches.length : 1; }, { passive: true, capture: true });
  doc.addEventListener('touchend', function (e) { fingers = e.touches ? e.touches.length : 0; if (!fingers && zoomed()) later(); }, { passive: true, capture: true });
  doc.addEventListener('touchcancel', function (e) { fingers = e.touches ? e.touches.length : 0; }, { passive: true, capture: true });
  if (vv) vv.addEventListener('resize', function () { mark(); if (zoomed()) later(); });
  window.addEventListener('pageshow', function () { mark(); later(); });
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { mark(); later(); } });
  window.addEventListener('orientationchange', function () { setTimeout(function () { mark(); reset(); }, 400); });
  mark();

  window.noZoom = { reset: reset, zoomed: zoomed };
})();
