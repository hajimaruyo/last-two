/*
 * trial.js — ブラウザ版（おためし版）で 遊べる はんい（2026-12-04 つくり手の決定）
 *
 * ブラウザ版は、のちの Google Play 版の むりょうの部分より 少なめに 遊べる「おためし版」。
 * 数を かえたいときは、ここだけ 直せば よい（ゲームの中には 数を 書かない）。
 * on を false にすると、どのゲームも 制限なしに もどる（アプリ版など）。
 *
 * 「ここまで」の画面には 値段・買うボタンを 出さない（common/kakin.js も 同じ）。
 */
// ぜんぶ あそべる いりぐち（テスト用のかくしURL）を開いた端末では、制限なし（hj-allplay）
var HJ_ALL = false; try { HJ_ALL = localStorage.getItem('hj-allplay') === '1'; } catch (e) {}
window.TRIAL = {
  on: !HJ_ALL,
  // キャンピングカー世界一周: ふつうのルートで 世界一周 何周まで。追加ルートは 出さない
  camper: { laps: 1, extraRoutes: false },
  // ぬけぬけリング: ワールド いくつまで（1ワールド10面）、つめぬけ 何問まで（入門から）。今日のステージは そのまま
  nukenuke: { worlds: 3, tsume: 10 },
  // ラスト・ツー: CPU・友だち対戦は そのまま。ショップ（きせかえを買う）と シーズンパスを 出すか
  lasttwo: { shop: false },
  // まちがいさがし: 遊べる 題材、ちがいの数、写真で遊ぶのは 1日 何まいまで
  machigai: { themes: ['field'], counts: [3, 5], photosPerDay: 1 },
  // いつも つかう ことば
  text: {
    ja: { title: 'おためし版は ここまで', sub: 'おためし版です。お金は かかりません。広告も ありません。' },
    en: { title: 'That\'s all in the trial', sub: 'This is a trial version. It\'s free, with no ads.' }
  }
};
