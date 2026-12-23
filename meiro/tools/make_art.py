# ゆびで めいろ の 絵（2026-12-22〜）
# 絵文字を やめて、キュー（common/cue/）や「けずって なにかな？」と おなじ 絵柄で 描いた、この ゲームだけの 絵
#   ・こげちゃの ふちせん（#3B2A20）、ぬりは べた、いきものの ほっぺは ピンク #F7A1A8、のりものは かおなし
#   ・めいろの 中では 23〜50px と 小さく出るので、ふちせんは「けずって」より ふとく（主役・ゴール 4、ひろうもの 5）、形は まるく 大きく
# つかいかた: python3 meiro/tools/make_art.py → meiro/art/<id>.svg を 作りなおす
import math, os

O = '#3B2A20'
CHEEK = '#F7A1A8'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art')


def svg(body, title, sw):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><title>{title}</title>'
            f'<g stroke="{O}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>\n')


def eye(x, y, r=4.6):
    return (f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r * 1.12:.1f}" fill="{O}" stroke="none"/>'
            f'<circle cx="{x + r * .32:.1f}" cy="{y - r * .4:.1f}" r="{r * .38:.1f}" fill="#fff" stroke="none"/>')


def cheeks(x1, x2, y, rx=5, ry=3.4):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{CHEEK}" stroke="none"/>' for x in (x1, x2))


def line(d, w, col=O):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}"/>'


def shape(d, fill, extra=''):
    return f'<path d="{d}" fill="{fill}" {extra}/>'


def flat(d, fill):  # ふちなしの ぬりわけ
    return f'<path d="{d}" fill="{fill}" stroke="none"/>'


HERO, GOAL, ITEM = 4, 4, 5


def rim(shapes, w):  # くらい 画面（うちゅう）で ふちせんが 夜空に とけないように、いちばん外に クリーム色の ふちを つける
    return f'<g stroke="#FFF8E6" stroke-width="{w}">{shapes}</g>{shapes}'


A = {}  # id: (なまえ, ふちの ふとさ, 絵)

# ================ しゅやく ================
A['dog'] = ('いぬ', HERO,
    # しっぽ・からだ・あし
    shape('M66 84 C80 86 85 78 83 69 C82 62 91 61 93 68 C96 82 84 95 66 93 Z', '#E9B77C')
    + shape('M34 60 C27 74 26 88 30 95 L70 95 C74 88 73 74 66 60 Z', '#E9B77C')
    + flat('M41 66 C38 78 40 88 50 88 C60 88 62 78 59 66 Z', '#FFF4E2')
    + '<ellipse cx="38" cy="92" rx="9" ry="5.5" fill="#FFF4E2"/><ellipse cx="62" cy="92" rx="9" ry="5.5" fill="#FFF4E2"/>'
    # くびわ
    + shape('M31 62 Q50 77 69 62 L69 69 Q50 84 31 69 Z', '#E8473B')
    + '<circle cx="50" cy="78" r="5" fill="#FFD23F" stroke-width="3"/>'
    # あたま
    + shape('M50 5 C73 5 84 20 84 38 C84 57 70 67 50 67 C30 67 16 57 16 38 C16 20 27 5 50 5 Z', '#E9B77C')
    + flat('M50 9 C55 9 55 18 56 27 C58 37 71 42 71 52 C71 60 62 65 50 65 C38 65 29 60 29 52 C29 42 42 37 44 27 C45 18 45 9 50 9 Z', '#FFF4E2')
    # みみ
    + shape('M31 9 C15 5 4 18 4 36 C4 51 9 57 15 55 C24 52 21 31 33 17 Z', '#9A5F38')
    + shape('M69 9 C85 5 96 18 96 36 C96 51 91 57 85 55 C76 52 79 31 67 17 Z', '#9A5F38')
    + eye(35.5, 36) + eye(64.5, 36) + cheeks(28.5, 71.5, 47.5)
    + shape('M44.5 54 Q50 66 55.5 54 Z', '#F07C8A', 'stroke-width="2.6"')
    + line('M40 52.5 Q45 57 50 52 Q55 57 60 52.5', 2.8)
    + f'<ellipse cx="50" cy="45.5" rx="6.5" ry="4.8" fill="{O}" stroke="none"/><ellipse cx="48" cy="44" rx="2" ry="1.1" fill="#fff" stroke="none"/>')

A['rabbit'] = ('うさぎ', HERO,
    '<circle cx="72" cy="86" r="7.5" fill="#fff"/>'
    + shape('M36 66 C28 78 27 89 31 95 L69 95 C73 89 72 78 64 66 Z', '#fff')
    + '<ellipse cx="39" cy="92.5" rx="9.5" ry="5" fill="#fff"/><ellipse cx="61" cy="92.5" rx="9.5" ry="5" fill="#fff"/>'
    # みみ（みぎは ぺこりと おれる）
    + shape('M31 42 C22 26 21 5 31 4 C42 3 46 22 45 38 Z', '#fff')
    + flat('M34 34 C29 23 28 11 32 10.5 C37 10 40 22 40 33 Z', '#FFB3C4')
    + shape('M54 38 C53 20 60 5 74 6 C90 7 98 23 96 37 C95 45 87 45 84 37 C82 30 78 26 74 28 C70 30 70 36 70 42 Z', '#fff')
    + flat('M77 12.5 C87 15 92 26 91 36 C90 39.5 88.5 38 87.5 35 C85 27 81 23 76 22 C72 21 72 12 77 12.5 Z', '#FFB3C4')
    # あたま
    + shape('M50 29 C71 29 82 39 82 52 C82 66 68 73 50 73 C32 73 18 66 18 52 C18 39 29 29 50 29 Z', '#fff')
    + eye(35.5, 49) + eye(64.5, 49) + cheeks(28, 72, 59, 5.6, 3.8)
    + shape('M46.5 54 L53.5 54 L50 58 Z', '#F07C8A', 'stroke-width="2.4"')
    + line('M43 61 Q46.5 65 50 60 Q53.5 65 57 61', 2.8)
    # リボン
    + shape('M50 77 L36 70 Q33 77 36 84 Z', '#4A8FD1') + shape('M50 77 L64 70 Q67 77 64 84 Z', '#4A8FD1')
    + '<circle cx="50" cy="77" r="4.6" fill="#A9CDEE"/>')

A['penguin'] = ('ペンギン', HERO,
    '<ellipse cx="36" cy="92" rx="12" ry="5.5" fill="#F6A33A"/><ellipse cx="64" cy="92" rx="12" ry="5.5" fill="#F6A33A"/>'
    # はね（みぎは「やあ」）
    + shape('M22 50 C10 58 5 71 8 80 C10 85 17 82 27 71 Z', '#3A4A74')
    + shape('M77 57 C88 53 95 42 95 33 C94 27 87 27 72 43 Z', '#3A4A74')
    + shape('M50 4 C73 4 83 22 83 48 C83 76 74 91 50 91 C26 91 17 76 17 48 C17 22 27 4 50 4 Z', '#3A4A74')
    # かおと おなか
    + flat('M50 26 C55 18 75 18 75 38 C75 47 72 51 74 62 C76 78 65 87 50 87 C35 87 24 78 26 62 C28 51 25 47 25 38 C25 18 45 18 50 26 Z', '#fff')
    + eye(37, 36) + eye(63, 36) + cheeks(31.5, 68.5, 46)
    + shape('M42 43 Q50 38 58 43 Q55 51 50 52 Q45 51 42 43 Z', '#F6A33A', 'stroke-width="3"')
    # マフラー
    + shape('M60 62 L73 62 L76 80 L64 82 Z', '#E8473B')
    + shape('M20 53 Q50 68 80 53 L81 62 Q50 78 19 62 Z', '#E8473B'))

A['bee'] = ('はち', HERO,
    # はね
    shape('M31 47 C10 48 1 34 4 22 C8 10 29 16 40 38 Z', '#DDF1FF')
    + shape('M69 47 C90 48 99 34 96 22 C92 10 71 16 60 38 Z', '#DDF1FF')
    + shape('M44 88 L50 98 L56 88 Z', O)
    # しょっかく
    + line('M41 19 C40 11 36 7 31 7', 4) + line('M59 19 C60 11 64 7 69 7', 4)
    + f'<circle cx="30" cy="7.5" r="4" fill="{O}" stroke="none"/><circle cx="70" cy="7.5" r="4" fill="{O}" stroke="none"/>'
    # からだと しま
    + flat('M50 16 C70 16 81 32 81 54 C81 76 67 91 50 91 C33 91 19 76 19 54 C19 32 30 16 50 16 Z', '#FFD23F')
    + flat('M19 57 Q50 68 81 57 C81 62 80 66 78.5 69.5 Q50 80 21.5 69.5 C20 66 19 62 19 57 Z', O)
    + flat('M28 80 Q50 88 72 80 Q63 91 50 91 Q37 91 28 80 Z', O)
    + shape('M50 16 C70 16 81 32 81 54 C81 76 67 91 50 91 C33 91 19 76 19 54 C19 32 30 16 50 16 Z', 'none')
    + eye(37, 38.5) + eye(63, 38.5) + cheeks(29.5, 70.5, 48.5) + line('M43 47 Q50 54.5 57 47', 3))

A['rocket'] = ('ロケット', HERO,
    '<g transform="rotate(38 50 50) translate(50 50) scale(.9) translate(-50 -49)">'
    + rim(shape('M38 80 C36 92 45 95 50 105 C55 95 64 92 62 80 Z', '#F6A33A')
    + shape('M31 50 C17 56 11 70 14 84 L35 76 Z', '#E8473B') + shape('M69 50 C83 56 89 70 86 84 L65 76 Z', '#E8473B')
    + shape('M50 -6 C69 9 75 30 73 52 C72 64 69 74 65 81 L35 81 C31 74 28 64 27 52 C25 30 31 9 50 -6 Z', '#fff'), 11)
    + flat('M44 83 C43 89 48 91 50 97 C52 91 57 89 56 83 Z', '#FFE27A')
    + shape('M50 -6 C61 3 68 13 71 25 Q50 33 29 25 C32 13 39 3 50 -6 Z', '#E8473B')
    + '<circle cx="50" cy="47" r="13" fill="#FFD23F"/><circle cx="50" cy="47" r="7.6" fill="#8CCBF2" stroke-width="3"/>'
    + shape('M31 70 Q50 77 69 70 L65 81 L35 81 Z', '#4A8FD1')
    + '</g>')

def wheel(x, y, r):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#574A41"/><circle cx="{x}" cy="{y}" r="{r * .45:.1f}" fill="#F3EEE6" stroke-width="3"/>')

A['car'] = ('くるま', HERO,
    # やねの にもつ
    shape('M34 9 L62 9 Q65 9 65 12 L65 23 L31 23 L31 12 Q31 9 34 9 Z', '#C98A4B') + line('M41 9 L41 23 M55 9 L55 23', 3)
    + shape('M22 50 L28 28 Q30 21 38 21 L60 21 Q67 21 71 27 L83 49 Z', '#E8473B')
    + shape('M30 47 L34 32 Q35 29 38 29 L46 29 L46 47 Z', '#BFE4FA', 'stroke-width="3.4"')
    + shape('M54 29 L60 29 Q64 29 66 32 L74 47 L54 47 Z', '#BFE4FA', 'stroke-width="3.4"')
    + shape('M12 47 L80 47 Q96 49 96 63 L96 72 Q96 77 91 77 L9 77 Q4 77 4 72 L4 56 Q4 47 12 47 Z', '#E8473B')
    + flat('M6 65 L94 65 L94 72 Q94 75 91 75 L9 75 Q6 75 6 72 Z', '#C23A30')
    + line('M50 49 L50 65', 3) + line('M55 56 L62 56', 3.6)
    + '<circle cx="88" cy="59" r="5" fill="#FFE27A" stroke-width="3"/>'
    + wheel(26, 78, 14) + wheel(74, 78, 14))

# ================ ゴール ================
A['house'] = ('おうち', GOAL,
    shape('M67 12 L80 12 L80 40 L67 30 Z', '#C98A4B')
    + shape('M16 46 L84 46 L84 93 L16 93 Z', '#FFF4E2')
    + shape('M50 7 Q53 7 56 10 L95 45 Q98 49 93 53 L7 53 Q2 49 5 45 L44 10 Q47 7 50 7 Z', '#E8473B')
    + '<circle cx="50" cy="34" r="8" fill="#FFE27A" stroke-width="3.4"/>'
    + shape('M40 93 L40 74 A12 12 0 0 1 64 74 L64 93 Z', '#A0673D')
    + f'<circle cx="58.5" cy="80" r="2.4" fill="#FFD23F" stroke="none"/>'
    + '<rect x="21.5" y="63" width="13" height="14" rx="2" fill="#8CCBF2" stroke-width="3.4"/>'
    + shape('M70 95 C65 95 64 86 70 85 C70 77 82 76 84 83 C92 81 97 95 88 95 Z', '#6DBB5A'))

A['carrot'] = ('にんじん', GOAL,
    '<g transform="translate(-1 3) rotate(38 50 50) translate(50 50) scale(.93) translate(-50 -48)">'
    + shape('M47 26 C30 22 24 6 31 -2 C43 0 50 12 50 26 Z', '#6DBB5A') + shape('M53 26 C70 22 76 6 69 -2 C57 0 50 12 50 26 Z', '#6DBB5A')
    + shape('M50 27 C39 14 41 -5 50 -11 C59 -5 61 14 50 27 Z', '#82CC6D')
    + shape('M50 23 C67 20 76 30 73 45 C70 66 60 92 53 105 Q50 109 47 105 C40 92 30 66 27 45 C24 30 33 20 50 23 Z', '#F78B2D')
    + line('M29 46 L41 48 M71 57 L58 59 M37 72 L46 73', 4, '#C9601A')
    + '</g>')

A['fish'] = ('さかな', GOAL,
    shape('M66 52 C76 40 84 27 93 27 C98 27 93 42 91 52 C93 62 98 77 93 77 C84 77 76 64 66 52 Z', '#4A8FD1')
    + shape('M34 27 C40 11 56 10 64 17 L62 33 Z', '#4A8FD1')
    + shape('M42 76 C44 88 54 91 60 87 L58 73 Z', '#4A8FD1')
    + shape('M4 52 C12 30 30 22 45 22 C61 22 72 38 77 52 C72 66 61 82 45 82 C30 82 12 74 4 52 Z', '#7CC0F0')
    + flat('M9 57 C17 73 32 80 45 80 C58 80 67 69 72 58 C56 68 28 70 9 57 Z', '#E9F6FF')
    + shape('M4 52 C12 30 30 22 45 22 C61 22 72 38 77 52 C72 66 61 82 45 82 C30 82 12 74 4 52 Z', 'none')
    + line('M54 38 Q60 43 54 49 M64 43 Q69 48 64 54', 3.4, '#4A8FD1')
    + eye(27, 44, 5.2) + '<ellipse cx="35" cy="56" rx="5" ry="3.4" fill="' + CHEEK + '" stroke="none"/>' + line('M12 56 Q17 61 22 57', 3))

def petals(cx, cy, n, r0, r1, w, fill, rot=0):
    s = ''
    for i in range(n):
        s += (f'<path transform="rotate({rot + i * 360 / n:.1f} {cx} {cy})" d="M{cx - w * .5} {cy - r0} C{cx - w * 1.3} {cy - r1 * .72:.1f} {cx - w * .5} {cy - r1} {cx} {cy - r1} '
              f'C{cx + w * .5} {cy - r1} {cx + w * 1.3} {cy - r1 * .72:.1f} {cx + w * .5} {cy - r0} Z" fill="{fill}"/>')
    return s

A['sunflower'] = ('ひまわり', GOAL,
    line('M50 70 L50 91', 11) + line('M50 70 L50 91', 4.5, '#6DBB5A')
    + shape('M50 95 C36 97 22 91 16 78 C32 74 47 82 50 95 Z', '#6DBB5A') + shape('M50 95 C64 97 78 91 84 78 C68 74 53 82 50 95 Z', '#6DBB5A')
    + petals(50, 42, 12, 14, 39, 9, '#FFC928', 15)
    + '<circle cx="50" cy="42" r="19" fill="#8A5530"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="2.3" fill="#5B3620" stroke="none"/>' for x, y in ((50, 42), (42, 36), (50, 31), (58, 36), (42, 48), (50, 53), (58, 48))))

A['moon'] = ('つき', GOAL,
    '<g transform="translate(50 50) scale(.93) translate(-50 -51)">'
    + rim(shape('M60 7 C34 2 6 22 6 51 C6 77 27 95 52 95 C74 95 90 82 94 64 C84 74 66 75 54 65 C38 52 41 22 60 7 Z', '#FFD95A') + shape('M77 17 Q79 30 91 32 Q79 34 77 47 Q75 34 63 32 Q75 30 77 17 Z', '#FFF3B8'), 11)
    + '<g transform="rotate(14 27 58)">' + line('M14 53 Q18.5 58 23 53', 3.4) + line('M33 53 Q37.5 58 42 53', 3.4) + line('M24 63 Q28 67 32 63', 3)
    + cheeks(15.5, 40.5, 62) + '</g></g>')

def flag():
    # なみうつ はた（よこ 4 × たて 3 の いちまつ）
    X0, X1, Y0, H = 22, 95, 11, 48
    def pt(u, v):
        return X0 + (X1 - X0) * u, Y0 + H * v + 6 * math.sin(u * math.pi * 2)
    def edge(u0, u1, v):
        return ' '.join('L%.1f %.1f' % pt(u0 + (u1 - u0) * k / 16, v) for k in range(17))
    def cell(u0, u1, v0, v1):
        return 'M' + (edge(u0, u1, v0) + ' ' + edge(u1, u0, v1))[1:] + ' Z'
    s = shape(cell(0, 1, 0, 1), '#fff')
    for i in range(4):
        for j in range(3):
            if (i + j) % 2 == 0:
                s += flat(cell(i / 4, (i + 1) / 4, j / 3, (j + 1) / 3), O)
    return s + shape(cell(0, 1, 0, 1), 'none')

A['flag'] = ('ゴールの はた', GOAL,
    '<ellipse cx="19" cy="93" rx="14" ry="4.5" fill="#6DBB5A"/>'
    + flag() + '<rect x="14.5" y="9" width="9" height="84" rx="4" fill="#E8473B"/><circle cx="19" cy="9" r="6.5" fill="#FFD23F"/>')

# ================ ひろうもの ================
A['bone'] = ('ほね', ITEM,
    '<g transform="rotate(-38 50 50)">'
    + shape('M27 40 L73 40 C70 27 86 22 91 32 C93 37 92 41 90 44 Q87 50 90 56 C92 59 93 63 91 68 C86 78 70 73 73 60 L27 60 '
            'C30 73 14 78 9 68 C7 63 8 59 10 56 Q13 50 10 44 C8 41 7 37 9 32 C14 22 30 27 27 40 Z', '#FFF4E2')
    + line('M33 47.5 L56 47.5', 4, '#fff') + '</g>')

A['strawberry'] = ('いちご', ITEM,
    shape('M50 26 C70 14 93 26 90 48 C87 70 66 90 50 95 C34 90 13 70 10 48 C7 26 30 14 50 26 Z', '#EF4B44')
    + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="2.7" ry="3.8" fill="#FFE27A" stroke="none"/>' for x, y in ((27, 48), (50, 52), (73, 48), (38, 66), (62, 66), (50, 80)))
    + line('M50 22 C50 14 53 9 58 6', 6)
    + shape('M50 19 Q61 11 77 17 Q74 29 63 30 Q58 41 50 41 Q42 41 37 30 Q26 29 23 17 Q39 11 50 19 Z', '#6DBB5A'))

def snow():
    arm = 'M50 50 L50 9 M50 24 L40 14 M50 24 L60 14'
    d = ''.join(f'<path transform="rotate({a} 50 50)" d="{arm}" fill="none"/>' for a in range(0, 360, 60))
    hexa = 'M50 36 L62 43 L62 57 L50 64 L38 57 L38 43 Z'
    return (f'<g stroke-width="15">{d}<path d="{hexa}"/></g><g stroke="#8FD6FF" stroke-width="7.5">{d}<path d="{hexa}" fill="#8FD6FF"/></g>'
            '<circle cx="50" cy="50" r="7" fill="#fff" stroke="none"/>')

A['snow'] = ('ゆきの けっしょう', ITEM, snow())

A['honey'] = ('はちみつ', ITEM,
    # すくう棒 → つぼ → 口の ふち → たれる はちみつ → はちの巣の 六角形（2026-12-23 描き直し: まえの 絵は つぼより 袋に 見えた）
    '<g transform="translate(50 97) scale(.9) translate(-54 -96)">'
    + line('M56 28 L70 11', 12) + line('M56 28 L70 11', 4.5, '#B87333')
    + '<g transform="rotate(40 77 5)">' + shape('M67 -5 Q77 -9 87 -5 Q91 5 87 15 Q77 19 67 15 Q63 5 67 -5 Z', '#FFD23F', 'stroke-width="4.5"')
    + line('M67 1.6 L87 1.6 M67 8.6 L87 8.6', 3.2) + '</g>'
    + shape('M27 38 C12 46 8 60 13 73 C17 84 24 95 32 95 L68 95 C76 95 83 84 87 73 C92 60 88 46 73 38 Z', '#D9843B')
    + shape('M22 25 L78 25 Q85 25 85 32 Q85 39 78 39 L22 39 Q15 39 15 32 Q15 25 22 25 Z', '#F0AE68')
    + shape('M23 25 L62 25 L62 41 C62 49 52 49 52 42 C52 37 46 37 46 42 L46 52 C46 60 35 60 35 52 L35 41 C35 37 23 40 23 32 Z', '#FFD23F', 'stroke-width="4"')
    + shape('M60 53 L73 60.5 L73 75.5 L60 83 L47 75.5 L47 60.5 Z', '#FFD23F', 'stroke-width="4"')
    + '</g>')

def star(cx, cy, R, r, k=.30):
    p = []
    for i in range(10):
        a = math.radians(-90 + 36 * i); q = R if i % 2 == 0 else r
        p.append((cx + q * math.cos(a), cy + q * math.sin(a)))
    d = ''
    for i in range(10):  # かどを まるく
        a, b, c = p[i - 1], p[i], p[(i + 1) % 10]
        t = k if i % 2 == 0 else k * .6
        s = (b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t); e = (b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t)
        d += f'{"M" if i == 0 else "L"}{s[0]:.1f} {s[1]:.1f} Q{b[0]:.1f} {b[1]:.1f} {e[0]:.1f} {e[1]:.1f} '
    return d + 'Z'

A['star'] = ('ほし', ITEM,
    rim(shape(star(50, 54, 50, 28), '#FFD23F'), 12) + eye(40, 51, 4.4) + eye(60, 51, 4.4) + cheeks(33, 67, 60, 4.6, 3.2) + line('M45 60 Q50 65.5 55 60', 3.2))

A['donut'] = ('ドーナツ', ITEM,
    '<path fill-rule="evenodd" d="M50 5 A45 45 0 1 1 49.9 5 Z M50 37 A13 13 0 1 0 50.1 37 Z" fill="#E0A45C"/>'
    '<path fill-rule="evenodd" d="M50 12 C62 9 71 14 76 21 C86 26 89 37 87 47 C89 58 82 66 75 69 C70 78 60 78 54 76 C46 82 36 80 31 73 C20 72 13 63 14 53 C9 43 13 31 21 27 C27 16 38 9 50 12 Z M50 35 A15 15 0 1 0 50.1 35 Z" fill="#FF9CBC" stroke-width="4"/>'
    + line('M31 34 L36 29', 5.5, '#fff') + line('M61 22 L67 26', 5.5, '#FFE27A') + line('M77 42 L77 49', 5.5, '#4A8FD1')
    + line('M63 68 L69 63', 5.5, '#fff') + line('M41 71 L47 73', 5.5, '#FFE27A') + line('M23 51 L25 58', 5.5, '#4A8FD1'))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, (title, sw, body) in A.items():
        with open(os.path.join(OUT, k + '.svg'), 'w', encoding='utf-8') as f:
            f.write(svg(body, title, sw))
    print(len(A), 'まい')
