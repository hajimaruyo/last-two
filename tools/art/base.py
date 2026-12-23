# ゲームで 使い回す 絵の 道具（ふちせん・目・ほっぺ など）。決まりは meiro/tools/make_art.py と おなじ
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'meiro', 'tools'))
from make_art import O, CHEEK, svg, eye, cheeks, line, shape, flat, rim, petals, star, wheel, A as MEIRO  # noqa: F401


def E(cx, cy, rx, ry, fill, extra=''):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" {extra}/>'


def dot(cx, cy, r, fill, ry=None):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{r}" ry="{ry or r}" fill="{fill}" stroke="none"/>'


def R(x, y, w, h, r, fill, extra=''):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" {extra}/>'


def G(tf, s):
    return f'<g transform="{tf}">{s}</g>'


def mirror(s):  # まんなか（x=50）で うらがえし
    return G('translate(100 0) scale(-1 1)', s)


def both(s):
    return s + mirror(s)


def nose(x, y, rx=6, ry=4.4):
    return dot(x, y, rx, O, ry) + dot(x - rx * .3, y - ry * .3, rx * .3, '#fff', ry * .24)


def mouth(x, y, w=8, sw=2.8):  # w の かたちの くち
    return line(f'M{x - w} {y} Q{x - w / 2} {y + w * .55:.1f} {x} {y} Q{x + w / 2} {y + w * .55:.1f} {x + w} {y}', sw)


def tongue(x, y, w=5, h=11):
    return shape(f'M{x - w} {y} Q{x} {y + h} {x + w} {y} Z', '#F07C8A', 'stroke-width="2.6"')


def smile(x, y, w=6, sw=3):
    return line(f'M{x - w} {y} Q{x} {y + w * 1.1:.1f} {x + w} {y}', sw)


def sit(fill, belly=None, paw=None, w=0):  # すわった からだ（あたまは y=65 くらいまで かぶさる）
    s = shape(f'M{34 - w} 60 C{27 - w} 74 {26 - w} 88 {30 - w} 95 L{70 + w} 95 C{74 + w} 88 {73 + w} 74 {66 + w} 60 Z', fill)
    if belly:
        s += flat(f'M41 66 C37 78 {38 - w} 90 50 90 C{62 + w} 90 63 78 59 66 Z', belly)
    return s + E(38 - w, 92, 9, 5.5, paw or fill) + E(62 + w, 92, 9, 5.5, paw or fill)


def head(fill, w=34, top=8, bot=67, cx=50):  # まるい あたま
    m = (top + bot) / 2 + 2
    return shape(f'M{cx} {top} C{cx + w * .68:.1f} {top} {cx + w} {top + 13} {cx + w} {m} C{cx + w} {bot - 9} {cx + w * .6:.1f} {bot} {cx} {bot} '
                 f'C{cx - w * .6:.1f} {bot} {cx - w} {bot - 9} {cx - w} {m} C{cx - w} {top + 13} {cx - w * .68:.1f} {top} {cx} {top} Z', fill)
