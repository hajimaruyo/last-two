#!/bin/sh
# 共通の描く部品をコピーして、Chrome に読みこめる zip を2つ作る
#   sora-tab.zip       … お試し用。けしき14ぜんぶ
#   sora-tab-store.zip … お店に出す無料版。有料にする予定のけしき6つを出さない（newtab.js の FREE_ONLY を true にする）
# 使い方: sh <かくしフォルダ>/sora-tab/build.sh
set -e
cd "$(dirname "$0")"
cp ../moyou/engine.js engine.js
rm -f ../sora-tab.zip ../sora-tab-store.zip
FILES="manifest.json newtab.html newtab.css newtab.js sound.js tz.js engine.js icons _locales"
zip -qr ../sora-tab.zip $FILES
OUT="$(cd .. && pwd)/sora-tab-store.zip"
T="$(mktemp -d)"
cp -R $FILES "$T"
sed 's/var FREE_ONLY = false/var FREE_ONLY = true/' newtab.js > "$T/newtab.js"
grep -q 'var FREE_ONLY = true' "$T/newtab.js"
(cd "$T" && zip -qr "$OUT" $FILES)
rm -r "$T"
echo "ok: sora-tab.zip（お試し用）と sora-tab-store.zip（お店用）"
