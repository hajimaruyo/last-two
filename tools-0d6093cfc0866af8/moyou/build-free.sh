#!/bin/sh
# もよう・背景メーカーの公開する無料版を作る。お試しページとのちがいは3つ
#   ・けしき6つを外す（index.html の FREE_ONLY を true にする）
#   ・使った人の めやすを数える count.js を入れる（docs/count-tools.md）
#   ・画面の下の文の最後を、数えていることに合わせて変える
# 使い方: sh <かくしフォルダ>/moyou/build-free.sh <出す先のフォルダ>
# 検索よけ（noindex）は付いたまま。公開する日に、公開する場所で外す
set -e
[ -n "$1" ] || { echo "出す先のフォルダを書いてください"; exit 1; }
mkdir -p "$1"; OUT="$(cd "$1" && pwd)"
cd "$(dirname "$0")"
[ "$OUT" != "$(pwd)" ] || { echo "もとのフォルダには出せません"; exit 1; }
sed -e 's/var FREE_ONLY = false/var FREE_ONLY = true/' \
  -e 's/作業は すべてこの端末の中で行われ、どこにも送られません。/絵や設定は送りません。使われた回数だけを数えています。/' \
  -e 's/Everything happens on your device and nothing is uploaded\./Your images and settings are never sent. We only count how many times this tool is used./' \
  -e 's#^<script src="engine.js"></script>$#&<script src="count.js" defer></script>#' index.html > "$OUT/index.html"
has() { grep -q "$1" "$OUT/index.html" || { echo "直せていない所があります: $1"; exit 1; }; }
has 'var FREE_ONLY = true'; has 'src="count.js"'; has 'We only count'
[ "$(grep -c '使われた回数だけを数えています' "$OUT/index.html")" = 2 ] || { echo "画面の下の文が直せていません"; exit 1; }
if grep -q 'どこにも送\|nothing is uploaded' "$OUT/index.html"; then echo "前の文が残っています"; exit 1; fi
cp engine.js count.js "$OUT/"; cp -R app "$OUT/"
echo "ok: 無料版 → $OUT"
