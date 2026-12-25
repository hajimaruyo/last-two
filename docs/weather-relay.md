# 天気の中継サーバー（Cloudflare Worker）

最終更新: 2026-12-25

キャンピングカー世界一周とそらタブの天気を、**ノルウェー気象局（MET Norway）** から取るための、小さな中継サーバーの記録と作り方です。

## なぜ要るのか

- 2026-12-04、つくり手が天気サービスを Open-Meteo から MET Norway に切りかえると決めた（比べた表は [weather-api.md](weather-api.md)）。Open-Meteo の無料版は、お金をとるアプリでは使えないため。
- MET Norway は無料で、有料アプリでも使える（公式の FAQ に「Yes」とある）。そのかわり決まりがきびしい。
  - 名乗り（アプリ名と連絡先）をつけて呼ぶ。
  - 同じ答えを「使ってよい期限（Expires）」までは使い回し、それまで聞き直さない。
  - 座標は小数4けたまで。
  - 全体で1秒20回まで。利用者が多いアプリは、端末から直接ではなく中継サーバーを通すこと。
- そこで、つくり手の Cloudflare（無料）に小さな中継サーバー（Worker）を置き、みんなの問い合わせをまとめて使い回す。
- ✅ 2026-12-07 につくり手が作った。アドレスは https://hajimaruyo-wx.kudo12711.workers.dev（Worker 名 hajimaruyo-wx）。キャンピングカーとそらタブの `WX_RELAY` に入れた。中継がつながらないときは、各端末から MET Norway を直接よぶ。
- ✅ 2026-12-25 天気の中継だけを、屋号の名前の別の Cloudflare アカウント（hajimaruyo）に移した。いまのアドレスは **https://hajimaruyo-wx.hajimaruyo.workers.dev**（コードは同じ `worker.js`）。お店に出すそらタブの中身から、個人の名前を消すため。もとのアカウントのサブドメインは、数え係やほかのページも使っているので変えていない。前の中継は、前の版を使っている端末のためにしばらく残す。
- 中継が無くてもゲームは動く。いまは各端末から MET Norway を直接よんでいる（利用者が少ないうちは決まりの上でも問題ない）。中継ができたら、ゲームの1行（`WX_RELAY`）にアドレスを入れて切りかえる。

## 中継がすること

コードは `tools/wx-relay/worker.js`（1ファイル。カギやパスワードは入っていないので、公開の場所にあってよい）。

| 入口 | 何をするか | 使い回す時間 |
|---|---|---|
| `/wx?lat=..&lon=..` | MET Norway の天気予報（Locationforecast 2.0 compact）。座標は小数2けた（約1km）にまるめ、はじめの8時間分だけにして返す | MET が言う期限まで（ふつう30分ほど）。期限のあとは「変わった？」とだけ聞く |
| `/geo?q=..&lang=..` | 地名さがし（OpenStreetMap の Nominatim）。そらタブの「都市の名前でさがす」用 | 30日（Nominatim は1秒1回まで。中継で待ち合わせる） |

- 名乗りは `hajimaruyo-games/1.0 https://hajimaruyo.com`（個人のメールは入れない）。
- 使ってよいページは games.hajimaruyo.com・hajimaruyo.github.io・Chrome の拡張機能・テスト用の localhost だけ（ほかのサイトに使われて上限を食われないように）。
- MET Norway が「多すぎ（429）」や不調のときは、手元の古い答えを返して10分待つ。
- 表示の決まり: 「Data from MET Norway」（CC BY 4.0）。キャンピングカーは 設定 →「天気について」、そらタブは 設定のいちばん下に書いた。地名は「© OpenStreetMap contributors」。

## つくり手にお願いする作業（15分ほど・無料）

1. https://dash.cloudflare.com/sign-up で Cloudflare のアカウントを作る（メールアドレスとパスワードだけ。カードは要らない）。
2. ログインしたら、左のメニューの「Workers & Pages」（「Compute (Workers)」と出ることもある）を開き、「作成（Create）」を押す。
3. 「Hello World から始める（Start with Hello World）」を選び、名前に `hajimaruyo-wx` と入れて「デプロイ（Deploy）」を押す。
4. 「コードを編集（Edit code）」を押す。左に出ている中身をぜんぶ消し、`tools/wx-relay/worker.js` の中身をそのまま貼りつけて、右上の「デプロイ（Deploy）」を押す。
   - 中身は GitHub の https://github.com/hajimaruyo/last-two/blob/main/tools/wx-relay/worker.js の「Raw」から、ぜんぶ選んでコピーできる（マージのあと）。
5. 画面に出るアドレス（`https://hajimaruyo-wx.〇〇〇.workers.dev`）をコピーする。
6. ためし: ブラウザでそのアドレスのうしろに `/wx?lat=35.68&lon=139.77` をつけて開く。英語と数字がずらっと出ればOK。
7. そのアドレスを Claude に知らせる。Claude がキャンピングカーとそらタブの `WX_RELAY` に入れて切りかえる。

### 無料の範囲とお金

- Cloudflare Workers の無料プランは 1日10万回まで（2026-12-04 時点の公式の説明。変わることがある）。
- キャンピングカーは1人1日10回ほど、テレビでつけっぱなしだと1日最大144回ほど呼ぶ。ただしブラウザが答えを期限まで覚えるので、実際に中継まで届くのはもっと少ない。数百人までは無料の範囲に収まる見込み（見込みの確かさ：中くらい）。
- こえそうになったら、月5ドルの有料プラン（1か月1000万回）にするか、`hajimaruyo.com` を Cloudflare につないで「wx.hajimaruyo.com」のような自分のアドレスにする（そうすると Cloudflare の保存のしくみも効いて、中継の手間がさらに減る）。

## あとで気をつけること

- MET Norway の答えに「203」がついたら、その版はもうすぐ終わる合図（ふつう1か月ほどで止まる）。新しい版のアドレスに直す。
- 利用者がとても多くなり、1秒20回に近づくなら、MET Norway に連絡して相談する（決まりにそう書いてある）。
- Nominatim（地名さがし）は寄付で動いている無料のサーバーで、たくさん使うのは断られる。そらタブの利用者が大きくふえたら、別の地名サービスを考える。
