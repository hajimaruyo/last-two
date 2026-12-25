#!/bin/sh
# 共通の描く部品をコピーして、Chrome に読みこめる zip を作る
# 使い方: sh <かくしフォルダ>/sora-tab/build.sh
set -e
cd "$(dirname "$0")"
cp ../moyou/engine.js engine.js
rm -f ../sora-tab.zip
zip -qr ../sora-tab.zip manifest.json newtab.html newtab.css newtab.js sound.js tz.js engine.js icons _locales
echo "ok: sora-tab.zip（ひとつ上のフォルダ）"
