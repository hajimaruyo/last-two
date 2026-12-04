/*
 * home.js — ゲームの画面から「来た入口」へもどる 🏠 ボタンのしくみ（2026-12-04）
 *
 * 入口は2つあります。
 *   ・あそびのいりぐち（games/）… ぜんぶのゲームと ためし版
 *   ・おすすめだけの入口（PICK_DIR）… おすすめの4本だけ
 * ゲームを開いたとき、ひとつ前のページ（document.referrer）が どちらかの入口なら、
 * それを sessionStorage に覚えておき、🏠 を押すと そこへもどります。
 * どちらからも来ていない（Xのリンクなどから直接来た）ときは、おすすめだけの入口 へもどります（2026-12-04 つくり手の決定）。
 *
 * 使い方: <script src="../common/home.js"></script> のあと
 *   Home.url('ja' or 'en')  … もどり先のURL
 *   Home.go('ja' or 'en')   … もどる
 */
(function () {
  var PICK_DIR = 'play/'; // おすすめだけの入口（games.hajimaruyo.com/play/。2026-12-04 にかくしURL try-28652ea5e93a279b/ から移した）
  var KEY = 'hj-home';
  var me = document.currentScript && document.currentScript.src;
  var root = me ? me.replace(/common\/home\.js(\?.*)?$/, '') : new URL('../', location.href).href;
  var ALL_DIR = 'try-8fb443b4905eaf17/'; // ぜんぶ あそべる いりぐち（テスト用のかくしURL）
  var homes = [root + 'games/', root + PICK_DIR, root + ALL_DIR];
  var all = false; try { all = localStorage.getItem('hj-allplay') === '1'; } catch (e) {}

  function remember() {
    try {
      var r = document.referrer;
      if (!r) return;
      var u = new URL(r);
      var base = u.origin + u.pathname;
      for (var i = 0; i < homes.length; i++) {
        if (base === homes[i] || base === homes[i] + 'index.html') { sessionStorage.setItem(KEY, homes[i]); return; }
      }
    } catch (e) {}
  }
  remember();

  function url(lang) {
    var h = homes[all ? 2 : 1]; // ふだんは おすすめだけの入口（テスト用の いりぐちを開いた端末では そこ）。ほかの入口から来たときは そこへ
    try { var s = sessionStorage.getItem(KEY); if (s && homes.indexOf(s) >= 0) h = s; } catch (e) {}
    return h + (lang && lang !== 'ja' ? '?lang=' + lang : '');
  }

  window.Home = {
    url: url,
    go: function (lang) { location.href = url(lang); },
    isPick: function () { return url().indexOf(homes[1]) === 0; }
  };
})();
