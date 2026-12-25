/*
 * count.js — 使った人の めやすを数える（公開する無料版だけ。お試しページには入れない。2026-12-25）
 *
 * 送るのは「道具の名前」と「今月はじめて（m1）／今月2日目（m2）」だけ。作った絵・設定・名前・端末を見分ける番号は送らない。
 * どちらに当たるかは、この端末の中の記録（localStorage の tool-use-moyou = 月・日・回数）で決める。
 * 開いただけでは数えず、最初に何かをさわったときに数える。1つの端末から送るのは 1か月に多くて2回。
 *
 * 送らないとき: COUNT_URL が空・hajimaruyo.com 以外（手もとのテスト）・記録が使えないブラウザ・
 *   ?count=off で1回開いた端末（つくり手の分を除くため。?count=on で戻る）。
 */
(function () {
  'use strict';
  var COUNT_URL = 'https://hajimaruyo-tools-count.hajimaruyo.workers.dev'; // 実用ツールの数え係（tools/count-tools/worker.js）。空にすると何も送らない
  var TOOL = 'moyou', KEY = 'tool-use-' + TOOL, busy = false;
  if (!/(^|\.)hajimaruyo\.com$/.test(location.hostname)) return;
  try {
    var c = new URLSearchParams(location.search).get('count');
    if (c === 'off') localStorage.setItem('tool-count-off', '1');
    if (c === 'on') localStorage.removeItem('tool-count-off');
    if (localStorage.getItem('tool-count-off')) return;
  } catch (e) { return; }
  if (!COUNT_URL) return;

  function use() {
    if (busy) return;
    var day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10), month = day.slice(0, 7), was = null; // 日の区切りは日本時間
    try { was = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    var same = was && was.month === month;
    if (same && (was.day === day || was.n >= 2)) return;
    var n = same ? 2 : 1;
    busy = true;
    fetch(COUNT_URL + '/c', { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'text/plain' }, body: TOOL + '|m' + n }).then(function (r) {
      if (r.ok) localStorage.setItem(KEY, JSON.stringify({ month: month, day: day, n: n })); // 届いたときだけ記録する
      busy = !r.ok; // うまくいかない日は、このページでは送り直さない
    }).catch(function () {});
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button, input, select')) use(); });
  document.addEventListener('input', use);
})();
