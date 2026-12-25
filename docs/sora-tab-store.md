# そらタブ お店（Chrome ウェブストア）に出す準備

作成: 2026-12-07 ／ 更新: 2026-12-25（「いまの場所」で町の名前を出すのに合わせて、説明文と「集めるデータ」の理由を直した。出す時期を D-U-N-S の番号が届いたあとに変えた。プライバシーの説明ページを専用のフォルダに移した。12-23 に v0.3 に合わせて説明文と画像を直した）／ 書いた人: Claude ／ もとの記録: [sora-tab.md](sora-tab.md)

お店に出すときに入れる文と画像を、ここにまとめました。**まだ登録も提出もしていません。D-U-N-S（事業者の番号）が届くまで、登録・トレーダーの届け出・提出は始めません**（2026-12-25 つくり手が了承。番号は1月下旬以降、提出は2月以降の見込み）。登録（1回だけ 5ドル）と提出は つくり手がします。そのときは、この下の文をそのまま写してください。

## 置き場所（かくしURL・検索よけつき）

- プライバシーの説明ページ（日本語・英語）: https://games.hajimaruyo.com/sora-b38a187702cb7596/privacy/ （英語だけで見る: `?lang=en`）
- 画像: リポジトリの `tools-0d6093cfc0866af8/sora-tab-store/img/`
  - 画面の画像（1280×800、5枚ずつ）: `screen-ja-1.jpg`〜`screen-ja-5.jpg`、`screen-en-1.jpg`〜`screen-en-5.jpg`
  - 小さな宣伝画像（440×280、必須）: `promo-small-ja.jpg`・`promo-small-en.jpg`
  - 大きな宣伝画像（1400×560、なくてもよい）: `promo-marquee-ja.jpg`・`promo-marquee-en.jpg`
  - お店のアイコン（128×128）: `tools-0d6093cfc0866af8/sora-tab/icons/icon128.png`
- 出す zip（けしき8つの無料版）: https://games.hajimaruyo.com/tools-0d6093cfc0866af8/sora-tab-store.zip （⚠️ `sora-tab.zip` は お試し用で、有料の予定のけしきも入っている。お店には出さない）
- 画像の作り直し方は下の「技術メモ」。

## お店のページに入れる文

### 名前と短い説明（zip の中から自動で入る）

| | 日本語 | 英語 |
|---|---|---|
| 名前 | そらタブ - いまの空が見える新しいタブ | Sky Tab - live sky new tab |
| 短い説明（132字まで） | 新しいタブを開くたびに、いまの時刻と天気の空が見えます。空も景色もプログラムが描くので、AIも画像も使いません。 | Every new tab shows the sky as it is now: the time of day and your local weather, drawn by code. No AI, no images, no tracking. |

### くわしい説明（日本語）

```
新しいタブを開くたびに、いまの時刻と天気に合わせた空と景色が広がります。

朝は朝焼け、昼は青空、夕方は夕焼け、夜は星空。あなたの町が雨なら雨が、雪なら雪が降ります。空も景色も、写真ではなくプログラムがその場で描くので、毎日少しずつちがう空に出会えます。

■ できること
・大きな時計と日付、あいさつ（12時間表示もえらべます）
・いまの場所か、都市の名前で天気を表示（はれ・くもり・あめ・ゆき・きり・かみなり）
・けしきは8つ：やま、うみ、おか、まち、南の島、雪国、さばく、草原（「おまかせ」なら、あなたの町に合うものが日がわりで出ます）
・季節のかざり：春はさくら、夏は花火、秋は紅葉、冬は雪
・雲が流れ、雨や雪が降り、花びらや花火が動きます（動きは止められます）
・雨・波・風・虫などの音（最初は切ってあります）
・遠くの町を選んで、空の明るさをその町の時間に合わせることもできます
・その日の月の満ち欠け
・検索ボックス（ブラウザで設定している検索エンジンを使います）
・日本語と英語

■ 安心して使えるように
・アカウント登録はいりません。広告も、利用のようすを調べるしくみもありません。
・外に送るのは、天気と町の名前を出すための場所（約1kmにまるめたもの）と、都市をさがすときの名前だけです。天気を使わない設定にもできます。
・AIも画像ファイルも使っていません。

天気: Data from MET Norway（CC BY 4.0）／地名: © OpenStreetMap contributors
つくったのは「はじまるよ」です。
```

### くわしい説明（英語）

```
Every time you open a new tab, you see the sky as it is right now, matched to the time of day and your local weather.

Sunrise in the morning, blue sky at noon, sunset in the evening, stars at night. If it is raining where you are, it rains in your tab; if it is snowing, it snows. The sky and scenery are drawn live by code rather than photos, so the view is a little different every day.

FEATURES
- A large clock, the date and a greeting (12- or 24-hour)
- Weather for your location or any city: clear, cloudy, rain, snow, fog, thunderstorm
- 8 sceneries: mountains, sea, hills, city, tropical island, snow village, desert, savanna (or a daily change that fits your place)
- Seasonal touches: cherry blossoms in spring, fireworks in summer, autumn leaves, winter snow
- Drifting clouds, falling rain and snow, petals and fireworks (animation can be turned off)
- Optional sounds: rain, waves, wind, insects and more (off by default)
- Pick a faraway city and match the sky to its local time
- The real phase of the moon
- A search box that uses your browser's search engine
- English and Japanese

PRIVACY FIRST
- No account, no ads, no analytics.
- The only things sent out are your location, rounded to about 1 km, to get the weather and the name of your town, and a city name when you search for one. You can turn weather off entirely.
- No AI and no image files.

Weather: Data from MET Norway (CC BY 4.0) / Places: © OpenStreetMap contributors
Made by hajimaruyo.
```

### そのほかの欄

- カテゴリ（おすすめ）: 「仕事効率化（Productivity）」の中の「ツール」。新しいタブの拡張の多くがここ。
- 言語: 英語を基本（`default_locale` が en）にし、日本語のページも足す。
- 公式ウェブサイト: 空けておく（入口ページにはのせない決まりのため）。tools.〜 などを作ったら入れる。
- サポート用のメール: つくり手のお店用アドレス（このリポジトリには書かない）。

## 「プライバシー」の欄に入れる答え

お店の「プライバシーへの取り組み」のページで聞かれることと、そのまま入れる答え（英語の欄なので英語で書く）。

- **単一用途（Single purpose）**: `Replaces the new tab page with a live sky that matches the current time and local weather, with a clock and a search box.`
- **storage の権限の理由**: `Saves the user's settings (language, scenery, clock format, weather location) and the last weather result on the device.`
- **search の権限の理由**: `Sends text typed into the new tab's search box to the user's default search engine via chrome.search.`
- **ホストの権限**: なし（天気の取得は誰でも使える公開の天気・地名サービスへのふつうの通信で、ほかのサイトを読む権限はいらない）。
- **リモートコード（外のプログラムを読みこんで動かすか）**: いいえ（No）。
- **集めるデータ**: 「位置情報（Location）」だけにチェック。それ以外（個人を特定する情報、健康、お金、ログイン情報、個人的な連絡、閲覧履歴、利用状況、ウェブサイトの内容）はチェックしない。
  - 理由: 天気と、「いまの場所を使う」で町の名前を出すために、まるめた緯度・経度を外に送るため。（2026-12-25 に町の名前の分がふえたが、チェックは「位置情報」のままでよい）検索ボックスの文字は Chrome の検索エンジンに渡すだけで、そらタブは受けとらない。
- **3つの約束**（売らない／単一用途と関係ないことに使わない／信用の判断や貸付に使わない）: 3つともチェック。
- **プライバシーポリシーの URL**: https://games.hajimaruyo.com/sora-b38a187702cb7596/privacy/

## 出す前に つくり手に確かめてほしいこと

1. ✅ **中継サーバーのアドレスに名前が入っている件は、2026-12-25 に済んだ。** 天気の中継を屋号のアカウントに移し、`hajimaruyo-wx.hajimaruyo.workers.dev` に変えた。
2. ✅ **かくしフォルダの名前が お店のページに出る件は、2026-12-25 に済んだ。** プライバシーの説明ページだけを、そらタブ専用の新しいフォルダ `sora-b38a187702cb7596/` に移した（つくり手「ページを別の場所に移しましょう」）。お店で知られるのはこのフォルダだけで、中には説明ページとアイコンしかない。
3. **値段**: 最初は無料で出す（[tools-pricing.md](tools-pricing.md) のおすすめ）。有料パックは あとから（1パック 300円／$1.99、2つ両方で 500円／$3.49。2026-12-25 決定）。
4. **開発者登録**（1回 5ドル）と、お店用のメールアドレス。登録は D-U-N-S の番号が届いてから。
5. **トレーダー（事業として出す人）の届け出**: D-U-N-S の番号を使い、組織として届ける予定。**届ける前に、お店のページに何が表示されるかを確かめる**（Claude が公式の説明で調べ、つくり手に伝えてから進む）。

6. **天気の中継の貼り直し**（出す前に1回）: 町の名前をしらべる入口を足した `tools/wx-relay/worker.js` を、つくり手が Cloudflare（屋号のアカウント）に貼り直す。手順は [weather-relay.md](weather-relay.md) の「中継の貼り直し」。

番号を待つ間にすること: つくり手がそらタブを試して、感想をもとに直す。天気の中継と説明ページの引っこしは済んだ。

## これから（お店に出したあと）

- お店の URL をこの記録と [sora-tab.md](sora-tab.md) に書く。
- Edge のお店（無料で登録できる）にも同じ zip・文・画像で出す。

## 技術メモ

- **`sora-b38a187702cb7596/` は、お店に出したあとは名前を変えない・消さない**（お店のページからリンクされるため）。人に見られる前提の場所なので、ほかの試作や道具を置かず、元のかくしフォルダへのリンクや名前も書かない。アイコンは `privacy/` の中にコピーしてある（そらタブのアイコンを作り直したら、ここの `icon32.png`・`icon128.png` も入れかえる）。
- 2026-12-25 に確かめたこと: 説明ページ・zip の中身・お店用の画像・お店に入れる文のどれにも、元のかくしフォルダの名前は入っていない。
- お店の説明文に書くけしきの数は、無料のものだけにする（草原を足して8つ）。有料の予定のけしきは、売り始めるまで書かない。2026-12-25 に確かめて、説明文と画像のどれにも有料の予定の6つは入っていない。設定画面の画像（5）を撮り直すときは、お店用の zip の中身で撮る。
- 画面の画像は Playwright（ブラウザを自動で動かす道具）で `sora-tab/newtab.html` を 1280×800 で撮った。時刻・天気・けしきは URL（`?hour=&weather=&land=&lang=&still=1`）で決め、日付（季節）は時計を止めて決め、場所と気温は設定の保存場所に見本の値を入れた（東京 はれ 12° など）。外への通信は止めて撮った。
  - ja: 1 春の朝・やま／2 秋の夕方・おか／3 夏の夜・うみ・花火／4 冬・雪国・ゆき／5 くもりの昼・まち と 設定画面
  - en: 同じ順で、3 は 南の島。英語は12時間表示。
- 宣伝画像は `sora-tab-store/promo.html?size=small|marquee&lang=ja|en`（`moyou/engine.js` で 秋の夕方・おか を描き、アイコンと名前をのせる）を その大きさで撮った。
- お店は透明のない画像が必要なので、どれも JPEG（画質90）にした。
