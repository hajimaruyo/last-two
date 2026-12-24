# つかいかた: python3 tools/art/make.py → common/art/<id>.svg を 作りなおす（めいろの 絵は meiro/tools/make_art.py の ものを そのまま 使い回す）
from base import *
import importlib

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'common', 'art')
ALL = dict(MEIRO)
for m in ('animals', 'places', 'meibutsu', 'oukoku', 'usa', 'amida', 'hiragana', 'otona_moji', 'onaji', 'puzzle', 'puzzle2', 'kezuri', 'machi_meiro', 'iriguchi', 'camper1', 'camper2', 'camper3', 'camper4', 'chiisana'):
    if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), m + '.py')):
        ALL.update(importlib.import_module(m).N)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, (title, sw, body) in ALL.items():
        with open(os.path.join(OUT, k + '.svg'), 'w', encoding='utf-8') as f:
            f.write(svg(body, title, sw))
    print(len(ALL), 'まい')
