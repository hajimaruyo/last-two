/*
 * count.js — 遊ばれた回数を「数え係」（tools/count/worker.js）へ送る（2026-12-11）
 *
 * 送るのは「どのゲームで・何が起きたか（open 開いた／start 遊び始めた／finish 最後まで遊んだ）・来た元の印」だけ。
 * 名前・Cookie・端末を見分ける番号は送らない。答えも待たない（遊びのじゃまをしない）。
 *
 * 使い方: <script src="../common/count.js" data-game="machigai"></script>
 *   data-open="manual" を付けると、開いた は自動で送らず、ページが Count.ev('open', true) を呼んだときに送る。
 *   読みこむと 1回「open」を送る。ゲームの中で Count.ev('start') / Count.ev('finish') を呼ぶ。
 *
 * 来た元の印: 入口などを https://games.hajimaruyo.com/play/?from=x のように開くと、
 *   そのタブのあいだは「x」をいっしょに送る（SNS ごとの数を分けるため）。英数字20字まで。
 *
 * 送らないとき: COUNT_URL が空・games.hajimaruyo.com 以外（手元のテストなど）・
 *   ぜんぶ あそべる いりぐち（テスト用。hj-allplay）を開いた端末（つくり手が遊んだ分を数えないため）・
 *   ?from=test（test で始まる印）で開いたタブ（試しの分を数えないため。2026-12-14〜）。
 */
(function () {
  var COUNT_URL = 'https://hajimaruyo-count.kudo12711.workers.dev'; // 数え係のアドレス（2026-12-12 つくり手が作った）。空にすると何も送らない
  var me = document.currentScript;
  var game = (me && me.getAttribute('data-game')) || '';
  // シニア版（?ed=otona、2026-12-13〜）は べつに数える（machigai-otona など）
  try { if (game && new URLSearchParams(location.search).get('ed') === 'otona') game += '-otona'; } catch (e) {}
  var on = !!COUNT_URL && location.hostname === 'games.hajimaruyo.com';
  try { if (localStorage.getItem('hj-allplay') === '1') on = false; } catch (e) {}
  var src = '';
  try {
    var f = new URLSearchParams(location.search).get('from');
    if (f && /^[a-z0-9_-]{1,20}$/i.test(f)) sessionStorage.setItem('hj-from', f.toLowerCase());
    src = sessionStorage.getItem('hj-from') || '';
  } catch (e) {}
  // 試しの印（test・test1 など test で始まるもの）で開いたタブは数えない（2026-12-14 つくり手「除いてもらうことはできますか？」）
  if (/^test/.test(src)) on = false;
  var sent = {};
  function ev(name, once) {
    if (!on || !game) return;
    if (once) { if (sent[name]) return; sent[name] = 1; }
    try {
      fetch(COUNT_URL.replace(/\/$/, '') + '/c', { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: game + '|' + name + '|' + src });
    } catch (e) {}
  }
  window.Count = { ev: ev };
  // data-open="manual" のページは、開いた を自分で送る（入口と遊ぶ画面が同じページのとき。2026-12-21）
  if (!(me && me.getAttribute('data-open') === 'manual')) ev('open', true);
})();
