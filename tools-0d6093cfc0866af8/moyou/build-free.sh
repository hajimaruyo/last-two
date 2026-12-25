#!/bin/sh
# もよう・背景メーカーの公開する無料版を作る（index.html の FREE_ONLY を true にして、要るファイルだけを入れる）
# 使い方: sh <かくしフォルダ>/moyou/build-free.sh <出す先のフォルダ>
# 検索よけ（noindex）は付いたまま。公開する日に、公開する場所で外す
set -e
[ -n "$1" ] || { echo "出す先のフォルダを書いてください"; exit 1; }
mkdir -p "$1"; OUT="$(cd "$1" && pwd)"
cd "$(dirname "$0")"
[ "$OUT" != "$(pwd)" ] || { echo "もとのフォルダには出せません"; exit 1; }
sed 's/var FREE_ONLY = false/var FREE_ONLY = true/' index.html > "$OUT/index.html"
grep -q 'var FREE_ONLY = true' "$OUT/index.html"
cp engine.js "$OUT/"; cp -R app "$OUT/"
echo "ok: 無料版 → $OUT"
