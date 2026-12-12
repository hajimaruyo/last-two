# 数え係（遊ばれた回数を数える）

最終更新: 2026-12-12

ブラウザ版のゲームが「開かれた・遊び始めた・最後まで遊んだ」回数を、ゲームごと・日ごとに数えるしくみの記録と、つくり手向けの作り方です。

## なぜ要るのか

- 2026-12-11 まで、ゲームのサイト（games.hajimaruyo.com）が何回開かれたか・遊ばれたかは、まったく分からなかった（アクセス解析は入っていない。遊んだ記録は遊んだ人の端末の中だけ）。
- 紹介の投稿（12/19 ごろの予定）のあと、どのゲームが遊ばれ、最後まで遊ばれたかを知りたい。
- 2026-12-11 つくり手「数え係を入れて下さい」。外の会社の解析ではなく、天気の中継と同じ つくり手の Cloudflare に小さな数え係を置く形（案B2）に決まった。

- ✅ 2026-12-12 つくり手が Cloudflare で数え係を作った。アドレスは https://hajimaruyo-count.kudo12711.workers.dev（Worker 名・D1 名とも hajimaruyo-count）。`common/count.js` の `COUNT_URL` に入れ、数えはじめた。数は `/stats?key=合言葉` で見る（合言葉は つくり手だけが知っている）。

## 何を数えるか

| ゲーム（印） | 開いた（open） | 遊び始めた（start） | 最後まで（finish） |
|---|---|---|---|
| おすすめの入口 `play`・あそびのいりぐち `games` | ページを開いた | ― | ― |
| キャンピングカー `camper` | ページを開いた | 新しい旅を出発した | 世界一周した（1周ごと） |
| ぬけぬけリング `nukenuke` | ページを開いた | 面の1手目を打った | 面をクリアした |
| ラスト・ツー `lasttwo` | ページを開いた | 対戦を始めた | 勝ち負けが決まった |
| まちがいさがし `machigai` | ページを開いた | 新しい問題を出した | ぜんぶ見つけた |

- 回数です（人数ではありません）。同じ人が3回遊べば3と数えます。
- 来た元の印：入口やゲームを `https://games.hajimaruyo.com/play/?from=x` のように開くと、そのタブのあいだ「x」もいっしょに送る。SNS ごとに印を変えれば（`x`・`bsky`・`insta` など。英数字20字まで）、どこから来たかが分かる。
- 送らないとき：games.hajimaruyo.com 以外（手元のテスト）、ぜんぶ あそべる いりぐち（テスト用。hj-allplay）を開いたことのある端末（つくり手が遊んだ分を数えないため）。
- ほかのゲームは、まだ数えていない（必要になったら、1行足すだけで入れられる）。

## 守っていること（子ども向けなので）

- 名前・Cookie・端末を見分ける番号は使わない。IP アドレスも保存しない。
- 保存するのは「日付（日本時間）・ゲーム・できごと・来た元の印・回数」だけ。だれが遊んだかは分からない。
- 外の会社の読みこみはゲームに入れない。数はほかの会社へ渡さない。
- プライバシーポリシーの下書き（共有フォルダ `app/privacy-policy.md`）の「1. 集める情報」に、このことを書き足した（2026-12-11）。公開するときは、つくり手が言い回しを確かめる。

## つくり手にお願いする作業（スマホだけで15〜20分・無料）

天気の中継と同じ Cloudflare のアカウントで行います。スマホのブラウザで https://dash.cloudflare.com を開き、ログインしてください。英語の画面のときは（ ）の中の言葉をさがしてください。

1. **数をためる場所を作る**：メニュー（左上の ≡）→「ストレージとデータベース（Storage & databases）」→「D1 SQL データベース（D1 SQL Database）」→「作成（Create）」。名前に `hajimaruyo-count` と入れて「作成（Create）」。
2. **数え係を作る**：メニュー →「Workers & Pages」（「Compute (Workers)」のことも）→「作成（Create）」→「Hello World から始める（Start with Hello World）」。名前に `hajimaruyo-count` と入れて「デプロイ（Deploy）」。
3. **コードを貼る**：別のタブで https://games.hajimaruyo.com/tools/count/ を開き、「コードをコピー」を押す。Cloudflare に戻って「コードを編集（Edit code）」→ 左の中身を長押しして「すべて選択」→ 貼りつけ（前の中身と入れかわる）→ 右上の「デプロイ（Deploy）」。
4. **2つをつなぐ**：数え係の画面の「バインディング（Bindings）」→「バインディングを追加（Add binding）」→「D1 データベース（D1 database）」。変数名（Variable name）に `DB`、データベースに `hajimaruyo-count` を選んで「追加（Add）」。
5. **見るための合言葉を決める**：「設定（Settings）」→「変数とシークレット（Variables and Secrets）」→「追加（Add）」。種類は「シークレット（Secret）」、名前に `STATS_KEY`、値に好きな合言葉（英字と数字で12字以上。だれにも教えない）→「デプロイ（Deploy）」。
6. **アドレスを Claude に知らせる**：数え係の画面に出ているアドレス（`https://hajimaruyo-count.〇〇〇.workers.dev`）を送る。合言葉は送らなくてよい。
7. **数を見る**：`https://hajimaruyo-count.〇〇〇.workers.dev/stats?key=合言葉` をスマホのブックマークに入れておく。開くと、ゲームごと・日ごとの表が出る（`&days=30` を足すと30日分）。

- 手順3 でうまく貼れないときは、パソコンで同じことをしてもよい。
- Claude は、アドレスを受け取ったら `common/count.js` の `COUNT_URL` に入れて取りこむ（別の小さな直し）。それまでは何も送らない。

## 無料の範囲とお金

- Cloudflare Workers の無料プラン：1日10万回まで（天気の中継と合わせた回数）。
- D1（数をためる場所）の無料プラン：書きこみ 1日10万行・読みだし 1日500万行・保存 5GB まで（2026-12-11 の検索結果。https://developers.cloudflare.com/d1/platform/pricing/ ）。1回遊ぶと 1〜3回書くので、1日数万回遊ばれるまでは無料の見込み（見込みの確かさ：高い）。ためる量は1日 数十行なので、保存の上限には何年も届かない。
- 上限をこえた日は、その日の残りが数えられないだけで、ゲームは止まらない（送りっぱなしで答えを待たないため）。

## 技術メモ

- 数え係のコード：`tools/count/worker.js`（カギは入っていない。合言葉は Cloudflare のシークレット `STATS_KEY`）。コピー用のページ：`tools/count/index.html`（noindex）。
  - `POST /c` 本文 `game|ev|from` → 表 `c(day, game, ev, src, n)` に1足す（`ON CONFLICT … n = n + 1`）。表は最初の呼び出しで自動で作る。
  - 受けつけるのは Origin が games.hajimaruyo.com・hajimaruyo.github.io・localhost のときだけ。game は英小文字・数字・`-` 30字まで、ev は open/start/finish だけ。
  - `GET /stats?key=…&days=14` → 表の HTML（最大90日）。
- ゲームの側：`common/count.js`（`<script src="../common/count.js" data-game="印">`）。読みこむと open を1回送る。`Count.ev('start')`・`Count.ev('finish')`。送り方は `fetch(…, {method:'POST', mode:'no-cors', keepalive:true})` で、答えを待たない。
- キャンピングカーは共有フォルダの `camper/tools/`（`src.html`・`main.js`）にも同じ直しを入れた（ただし 12/11 の時点で、共有フォルダの部品は リポジトリの `camper/index.html` と すでに少しずれている。作り直すときは注意）。
- 確かめたこと（2026-12-11）：数え係を手元の SQLite で動かし、足し算・ことわり（ほかのサイト・へんな名前・ちがう合言葉）・表の出方を確かめた。ゲームの中のスクリプトの書きまちがいが無いことも確かめた。
