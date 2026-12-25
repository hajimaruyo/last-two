# 実用ツール3つの値段しらべ（似た道具の料金から）

作成: 2026-12-04 ／ 書いた人: Claude ／ **どれも つくり手は まだ決めていません（Claude のおすすめ）**

対象: [もよう・背景メーカー](moyou.md)・[そらタブ](sora-tab.md)・[名前から生まれるアイコン](name-icon.md)
きっかけ: つくり手「あるのなら料金体系も参考になるのではないでしょうか」「販売形態は Google プレイではないのですか？」

## まず結論

| ツール | どこで売るか（おすすめ） | 値段のおすすめ（仮） |
|---|---|---|
| もよう・背景メーカー | ① ウェブ版（自前の支払い）→ ② Figma のプラグイン。Google Play は後回し | 基本は無料。**「プロ版」買い切り 1,200円／$9.99**（SVG・大きいサイズ・和柄ぜんぶ・自分の色の保存 無制限）。新しい柄を毎月足せるようになったら 年額 2,400円／$19.99 を足す |
| そらタブ | Chrome ウェブストア（と Edge）。支払いは ExtensionPay。**Google Play では売れない**（スマホの Chrome は拡張が使えないため） | 本体は無料。**けしき・季節のパック 買い切り 各 250円／$1.99、ぜんぶ入り 800円／$5.99**。月額はやめておく |
| 名前から生まれるアイコン | ① ウェブ版 → ② Google Play のアプリ（子ども向けゲームと同じ作り方） | 作るのは無料（いまの4えがら）。**「ぜんぶ版」買い切り 480円／$3.99**（えがら追加・着せかえ・SNS用まとめ保存・名札の印刷）。子ども向けゲームの「ぜんぶ版」と同じ値段にそろえる |

**2026-12-25 追記（つくり手の意向）**: そらタブのけしきは、無料8つ（やま・うみ・おか・まち・南の島・雪国・さばく・草原）、有料6つ（みずうみ・田んぼと里山・森と滝・北の海と氷・花畑・古い町並み）に分ける。値段とパックの組み方は、まだ決まっていない。

理由を一言で: 似た道具は「**無料でかなりできて、仕事で使う人だけ払う**」形がほとんど。うちの道具は1人で作る小さな道具なので、毎月払う形より「**1回買えばずっと**」のほうが、買う人も わかりやすく、こちらも約束（毎月の追加）に しばられない。

## 1. 売る場所ごとの決まりと手数料

| 売る場所 | 合うツール | 支払いのしくみ | 手数料（店の取り分） | 登録 |
|---|---|---|---|---|
| Google Play（アプリ） | 名前アイコン（もようも できなくはない） | Google Play の支払い | 2026-09-30 から日本も：年の売上 100万ドルまでは **10%＋支払い手数料 5%**（月額などの自動更新も同じ） | 組織アカウント（開業届 → D-U-N-S のあと。[app-plan.md](app-plan.md)） |
| Chrome ウェブストア | そらタブ | ストアに支払いは無い（2020年に終了）→ **ExtensionPay**（中身は Stripe） | ExtensionPay **5%**＋Stripe の手数料（日本のカードで約3.6%、要確認） | 開発者登録 1回 5ドル |
| Figma（プラグイン） | もよう | Figma の支払い（買い切り か 月額。年額の割引も可） | **15%**（税・支払い・返金の手間こみ）。最低 2ドル、ドル単位 | 審査に通った売り手だけ。いまは新しい売り手の受付を絞っている（ファイルは停止中と明記、プラグインは不明） |
| Canva（アプリ） | もよう | Canva の中では払えない。自分のサイトへのリンクで払ってもらうか、招待制の「Premium Apps」（Canva の有料会員が使うと分け前） | — | Canva の開発者登録 |
| 自分のウェブ（games.hajimaruyo.com など） | 3つとも | Stripe など | Stripe の手数料だけ（約3.6%、要確認） | Stripe の登録（屋号で可） |

つくり手の質問「Google Play ではないのですか？」への答え: **子ども向けゲームは Google Play で売る予定ですが、この3つは道具ごとに合う場所が違います。** そらタブは パソコンの Chrome の中で動くものなので Google Play には出せません。もようはデザインの仕事で使う人が多く、Figma や Canva の中で使えるのが一番の売りです。名前アイコンは スマホで使う人が多そうなので、Google Play が合います。

## 2. 似た道具の料金

### もよう・背景メーカー の仲間

| 道具 | 無料でできること | 有料 | 出典 |
|---|---|---|---|
| Haikei | 15種類の作り方、SVG・PNG 保存 無制限（PNG は中くらいの大きさまで） | Pro は「準備中・値段未定」（高画質 PNG、全種類、テンプレート40以上） | [haikei.app/pricing](https://haikei.app/pricing) |
| MagicPattern | 一部の作り方（CSS 模様・ブロブなど） | Basic 月10ドル／年120ドル、Pro 月20ドル／年240ドル、3か月券 49ドル・6か月券 79ドル（買い切り） | [magicpattern.design/pricing](https://www.magicpattern.design/pricing) |
| SVG Backgrounds | 一部の背景 | 個人 年払いで月10ドル（年120ドル）・月払い15ドル、チーム 年240ドル | [svgbackgrounds.com](https://www.design.svgbackgrounds.com/?p=192) |
| Snapattern（Framer のプラグイン） | 10回まで | 「コーヒー1杯の値段」で無制限（金額は非公開） | [Framer Marketplace](https://www.framer.com/marketplace/plugins/snapattern-seamless-pattern-generator/) |
| Canva Pro（素材の中に模様・背景が大量） | 無料版でも多い | 日本で 月 約1,650円・年 約18,000円（記事の推定。公式ページは読めず要確認） | [アプリ達人の記事](https://app-tatsujin.com/canva-2026-pricing-plan-comparison/) |

読み取れること（証拠）: 無料の範囲が広い（Haikei は SVG まで無料）。払うのは「仕事で毎日使う人」で、月10〜20ドルの月額が多い。買い切りの「◯か月券」もある。
見立て（結論）: うちの もよう は種類の数で負けるので、月10ドルは高すぎる。和柄・つなぎ目なし・印刷サイズという「すきま」に、1回 1,200円／$9.99 なら試しに買う人が出やすい。Figma は ドル単位なので $9。どの程度起こりうるか: 売れるかどうかは中〜低。まず無料で使う人が集まるかを見るのが先。

### そらタブ の仲間

| 道具 | 無料 | 有料 | 出典 |
|---|---|---|---|
| Momentum | 写真・時計・あいさつ など基本 | Momentum Plus **年 39.95ドル**（集中モード無制限、ToDo 連携、自分の写真、天気の詳細など。「仕事の道具」としての有料） | [momentumdash.com/plus](https://momentumdash.com/plus) |
| Bonjourr | ぜんぶ無料（作り手のプログラムは公開） | なし | [Chrome ウェブストア](https://chromewebstore.google.com/detail/bonjourr-·-minimalist-new/dlnejlppicbjfcfcedcflplfjajinajd) |
| Tabliss | ぜんぶ無料 | なし | [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/tabliss/) |
| Infinity New Tab (Pro) | 基本は無料 | 有料プランあり（金額は確かめられず） | [Chrome ウェブストア](https://chromewebstore.google.com/detail/infinity-new-tab-pro/nnnkddnnlpamobajfibfdgfnbcnkgngh) |

読み取れること（証拠）: 「新しいタブ」は無料の人気ものが多い。お金を取れているのは Momentum のように「仕事がはかどる機能」を足したものだけ。
見立て（結論）: そらタブは「見て気持ちいい」が売りなので、仕事の機能で月額を取る形は合わない。きれいな けしき・季節を「ほしい人が1回買う」パックが合う。どの程度起こりうるか: 売上は小さい見込み（無料の競争相手が強い）。はじまるよ を知ってもらう入口として無料で広める役が大きい。

### 名前から生まれるアイコン の仲間

| 道具 | 誰向け | 無料 | 有料 | 出典 |
|---|---|---|---|---|
| DiceBear | 開発者（自分のアプリに組みこむ） | プログラムは無料（有料プランなし）。公開 API は商用は不可 → 自分で置く | なし | [why-dicebear](https://www.dicebear.com/why-dicebear/)・[HTTP API](https://www.dicebear.com/how-to-use/http-api/) |
| Boring Avatars | 開発者 | プログラムは無料 | 公式 API 月4.99ドル〜（月10万回まで、上は Pro 50万回） | [Gumroad](https://boringdesigners.gumroad.com/l/boring-avatars-service) |
| Avatar Maker（スマホアプリ） | ふつうの人 | アプリは無料 | 週4.99ドル・月9.99ドル・年49.99ドル | [App Store](https://apps.apple.com/app/id1464246026) |
| Avatoon（スマホアプリ） | ふつうの人 | アプリは無料 | 月12.99ドル・年49.99〜59.99ドル、1つずつ 1.99ドル なども | [App Store](https://apps.apple.com/app/id1523627063) |

読み取れること（証拠）: 開発者向けは「無料が当たり前」。ふつうの人向けのアバターアプリは、週・月の高い月額で取る形が多い（評判を落としやすい形でもある）。
見立て（結論）: うちのは「名前を入れるだけで、いつも同じ自分の絵」というやさしさが売りなので、高い月額は合わない。子ども向けゲームと同じ **480円の買い切り** にそろえると、家族の名札やクラスの名前シールにも使ってもらいやすい。どの程度起こりうるか: 開発者向けに売るのは無料の相手が強く、見込み低。家族・学校向けの「名札・シール印刷」が一番売りになりそう（まだ作っていない）。

## 3. 決めるときの順番（おすすめ）

1. まず3つとも **無料で出して、使う人がいるか** を見る（売る準備＝支払いの登録は、そのあと）。
2. 支払いの入口を1つにまとめるなら **Stripe**（ウェブの もよう・名前アイコン と、ExtensionPay 経由の そらタブ が同じ口座に入る）。
3. 名前アイコンを Google Play に出すときは、子ども向けゲームのアプリと同じ組織アカウントで出せる。

## 4. つくり手に決めてほしいこと

- 3つとも「まず無料で出す」でよいか。
- 値段（上の表は仮）。とくに もよう を 買い切りにするか、月額・年額にするか。

## 5. 調べ方と注意

- 2026-12-04 にウェブで調べた。値段は変わるので、売り出す前にもう一度確かめる。
- Canva Pro の日本円は記事の推定（公式ページは この作業環境から読めなかった）。Stripe の日本の手数料（約3.6%）は Claude の知識で、この日は確かめていない。
- Google Play の手数料: [Google Play Console ヘルプ](https://support.google.com/googleplay/android-developer/answer/112622?hl=en)（日本は 2026-09-30 から新しい率）。Figma: [About selling Community resources](https://help.figma.com/hc/en-us/articles/12067637274519-About-selling-Community-resources)。Canva: [Monetization](https://www.canva.dev/docs/apps/monetization/)。ExtensionPay: [extensionpay.com](https://extensionpay.com/)。
