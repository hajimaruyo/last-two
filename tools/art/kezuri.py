# けずって なにかな？の 絵。子ども版で 足りなかった 16まい（k_*）と、大人版の 21まい（w_*、onaji.py の「集めた品」と おなじ 感じ）
# けずると 一部だけ 見える 遊びなので、画面いっぱいに 大きく、どこが 見えても 手がかりに なるように 描く（しまもよう・まど・タイヤ など）
import colorsys, re
from base import *
from onaji import put, sw, SUMI, AI, SHU, ENJI, KIN, KINA, CHA
import animals, places, meibutsu, oukoku, usa, hiragana, otona_moji
from make_art import A as MEIRO_

M = 4
N = {}
GLASS = '#BFE4FA'
tire = lambda x, y, r: E(x, y, r, r, '#4A4038') + E(x, y, round(r * .42, 1), round(r * .42, 1), '#F3EEE6', 'stroke-width="3"')

# ---- どうぶつ・うみ ----
ZB = 'M36 58 C44 48 66 46 77 54 C85 62 83 80 81 96 L68 96 L66 81 L49 81 L47 96 L34 96 C32 82 31 70 36 58 Z'
ZN = 'M34 14 C52 10 62 22 64 38 C66 50 68 58 70 64 C62 74 44 72 36 66 C38 58 34 46 34 40 Z'
ZH = 'M34 12 C50 10 57 23 56 37 C55 48 50 55 43 57 C38 55 34 54 28 56 C18 60 6 58 5 48 C5 38 18 30 24 20 Z'
N['k_zebra'] = ('しまうま', M,
    f'<clipPath id="a"><path d="{ZB}"/></clipPath><clipPath id="b"><path d="{ZN}"/></clipPath><clipPath id="c"><path d="{ZH}"/></clipPath>'
    + line('M78 56 C88 58 91 66 90 76', 7) + line('M78 56 C88 58 91 66 90 76', 2, '#fff') + shape('M86 74 L94 74 C97 82 95 88 90 92 C85 88 84 82 86 74 Z', O)
    + shape(ZB, '#fff') + '<g clip-path="url(#a)">' + line('M45 60 C47 68 46 74 44 79 M57 60 C55 68 56 76 59 84 M69 58 C67 66 68 74 71 80 M79 56 C77 62 78 68 85 73 M30 87 L50 86 M64 88 L86 87', 5) + flat('M30 93 L50 93 L50 99 L30 99 Z M64 93 L86 93 L86 99 L64 99 Z', O) + '</g>' + shape(ZB, 'none')
    + shape('M36 13 C40 4 52 2 60 10 C70 18 74 32 74 44 C75 52 76 58 76 62 L66 58 C64 40 56 22 36 13 Z', '#fff') + line('M52 8 L49 14 M66 18 L59 24 M73 33 L65 36 M75 48 L68 49', 5.6)
    + shape(ZN, '#fff') + '<g clip-path="url(#b)">' + line('M57 41 L70 37 M50 55 Q60 56 72 50', 5) + '</g>' + shape(ZN, 'none')
    + shape('M33 15 L34 3 L45 12 Z', '#fff') + shape(ZH, '#fff') + '<g clip-path="url(#c)">' + line('M42 9 L39 18 M53 17 L46 24 M58 31 L49 33 M55 47 L47 43', 4.4) + flat('M2 46 C8 36 15 34 19 35 C25 40 27 48 25 60 L2 62 Z', '#6B6570') + '</g>' + shape(ZH, 'none')
    + dot(12, 45, 1.9, O) + line('M9 53 Q15 54 19 50', 2.8) + eye(34, 31, 4.6) + dot(35, 44, 4.6, CHEEK, 3.2))
N['k_shark'] = ('さめ', M,
    shape('M44 30 C48 14 58 5 68 5 C64 14 66 24 70 34 Z', '#6F8AA6') + shape('M78 50 C84 36 90 24 99 20 C97 34 94 44 92 52 C96 60 98 68 97 78 C88 74 82 66 77 58 Z', '#6F8AA6')
    + shape('M2 52 C10 34 32 25 50 27 C68 29 80 42 86 53 C76 66 60 78 40 78 C22 78 10 70 8 62 C4 60 1 56 2 52 Z', '#8FAAC6') + flat('M10 61.4 C24 66 62 66 81 55 C72 66 57 76 40 76 C24 76 13 69 10 61.4 Z', '#F4F8FB')
    + shape('M44 60 C40 76 44 88 54 95 C60 84 62 72 62 60 Z', '#6F8AA6') + line('M52 43 q-4 7 0 14 M59 44 q-4 7 0 13 M66 46 q-3 5 0 10', 3)
    + shape('M8 61 Q20 66 34 60 Q28 74 17 72 Q10 68 8 61 Z', '#C23A44', 'stroke-width="3"') + flat('M11 62.8 L15 68 L18 64 L22 69 L25 63.4 L29 66 L31.5 61.6 Q20 66 11 62.8 Z', '#fff') + line('M8 61 Q20 66 34 60', 3)
    + eye(25, 46, 5) + dot(36, 54, 4.8, CHEEK, 3.2) + line('M18 38 L28 38.6', 3))
N['k_squid'] = ('いか', M,
    ''.join(line(d, 9.4) + line(d, 3.6, '#FBE3DC') for d in ('M38 68 C36 80 28 82 26 92', 'M62 68 C64 80 72 82 74 92', 'M45 70 C45 82 40 86 40 95', 'M55 70 C55 82 60 86 60 95', 'M31 64 C22 72 12 72 9 82', 'M69 64 C78 72 88 72 91 82'))
    + shape('M9 78 C2 82 2 92 9 95 C15 92 16 84 9 78 Z', '#F4B9AC', 'stroke-width="3.2"') + shape('M91 78 C98 82 98 92 91 95 C85 92 84 84 91 78 Z', '#F4B9AC', 'stroke-width="3.2"')
    + shape('M50 3 C66 10 82 24 84 38 C76 42 68 40 64 36 L36 36 C32 40 24 42 16 38 C18 24 34 10 50 3 Z', '#F4B9AC')
    + shape('M50 3 C60 12 70 30 71 50 C72 66 64 74 50 74 C36 74 28 66 29 50 C30 30 40 12 50 3 Z', '#FFF1EC') + line('M40 26 l3 -5 M50 20 l0 -4 M59 27 l-3 -5 M46 32 l1 -4 M54 32 l-1 -4', 3, '#F4B9AC')
    + eye(41, 50, 5) + eye(59, 50, 5) + cheeks(34.5, 65.5, 60) + smile(50, 58.5, 5))

N['k_turtle'] = ('かめ', M,  # よこむき（まえむきの turtle は かげに すると かめに 見えにくい）
    shape('M88 70 C94 70 99 74 100 79 C94 82 86 80 82 77 Z', '#8FCB6B') + shape('M30 72 L50 74 C50 84 48 92 42 94 L32 94 Q26 94 27 88 Z', '#8FCB6B') + shape('M68 74 L88 72 C90 82 90 90 86 94 L76 94 Q70 94 70 88 Z', '#8FCB6B')
    + shape('M34 74 C24 76 14 72 8 64 C0 54 2 36 16 34 C30 32 36 44 34 56 Z', '#A5D97F') + eye(17, 48, 4.8) + dot(23, 59, 4.8, CHEEK, 3.2) + line('M6 57 Q11 63 17 60', 3)
    + shape('M28 72 C26 40 40 16 61 16 C82 16 96 40 95 72 Z', '#4E9A5B') + shape('M50 36 L72 36 L79 53 L70 66 L52 66 L43 53 Z', '#7CC47A', 'stroke-width="3.4"') + line('M50 36 L44 24 M72 36 L79 24 M79 53 L93 54 M43 53 L30 54 M52 66 L50 72 M70 66 L72 72', 3.4) + line('M55 43 L63 43', 4, '#B7E3AE')
    + shape('M27 68 L96 68 Q99 68 99 72 Q99 79 92 79 L31 79 Q24 79 24 72 Q24 68 27 68 Z', '#F2E3A6'))

# ---- のりもの（みぎむき） ----
N['k_bus'] = ('バス', M,
    R(24, 13, 34, 8, 3, '#E8E3DA') + R(3, 19, 94, 60, 9, '#FFC93C') + flat('M5 58 L95 58 L95 70 Q95 77 88 77 L12 77 Q5 77 5 70 Z', '#F2A02B') + line('M5 58 L95 58', 3.6, '#fff')
    + ''.join(R(x, 28, 16, 20, 3, GLASS, 'stroke-width="3.4"') + line(f'M{x + 4} 42 L{x + 9} 33', 2.8, '#fff') for x in (10, 30, 50)) + R(71, 28, 11, 45, 2, GLASS, 'stroke-width="3.4"') + line('M76.5 28 L76.5 73', 2.6)
    + shape('M87 28 L97 28 L97 50 L87 50 Z', GLASS, 'stroke-width="3.4"') + E(93, 63, 3.4, 4.4, '#FFF3B8', 'stroke-width="2.8"') + tire(25, 80, 12) + tire(59, 80, 12))
N['k_firetruck'] = ('しょうぼうしゃ', M,
    R(2, 26, 64, 52, 5, '#E8473B') + shape('M62 30 L82 30 Q88 30 90 36 L96 52 L97 70 Q97 78 90 78 L62 78 Z', '#E8473B') + shape('M71 37 L82 37 L88 53 L71 53 Z', GLASS, 'stroke-width="3.4"') + line('M75 49 L79 41', 2.8, '#fff')
    + R(72, 20, 13, 10, 3, '#4FA8E0') + G('rotate(-6 6 22)', R(4, 9, 74, 11, 2, '#E9EEF3', 'stroke-width="3.4"') + line('M15 9 L15 20 M26 9 L26 20 M37 9 L37 20 M48 9 L48 20 M59 9 L59 20 M69 9 L69 20', 3)) + line('M14 26 L14 20', 5)
    + flat('M4 60 L95 60 L95 67 L4 67 Z', '#fff') + R(9, 34, 21, 19, 2.5, '#C9D3DC', 'stroke-width="3.2"') + line('M13 40 L26 40 M13 46.6 L26 46.6', 2.8, '#7C8AA0') + E(47, 44, 11, 11, '#FFD23F', 'stroke-width="3.4"') + E(47, 44, 4.4, 4.4, '#E8473B', 'stroke-width="2.8"') + E(93, 71, 2.8, 3.4, '#FFF3B8', 'stroke-width="2.6"')
    + tire(21, 80, 12) + tire(77, 80, 12))
N['k_ambulance'] = ('きゅうきゅうしゃ', M,
    R(68, 12, 14, 10, 3.5, '#E8473B') + R(12, 12, 14, 10, 3.5, '#E8473B') + shape('M10 20 L74 20 Q80 20 83 26 L92 48 Q97 50 97 56 L97 72 Q97 79 90 79 L10 79 Q3 79 3 72 L3 27 Q3 20 10 20 Z', '#fff') + flat('M5 57 L95 57 L95 66 L5 66 Z', '#E8473B')
    + shape('M66 28 L75 28 L84 48 L66 48 Z', GLASS, 'stroke-width="3.4"') + line('M70 44 L74 34', 2.8, '#fff') + line('M59 22 L59 77', 3) + line('M65 70 L71 70', 3.4)
    + shape('M32 53 C22 46 15 41 15 34 C15 27 27 24 32 33 C37 24 49 27 49 34 C49 41 42 46 32 53 Z', '#E8473B', 'stroke-width="3.2"') + line('M20 39 L27 39 L30 33 L34 45 L37 39 L44 39', 2.8, '#fff') + E(93, 72, 2.8, 3.2, '#FFF3B8', 'stroke-width="2.6"')
    + tire(23, 80, 12) + tire(77, 80, 12))
N['k_police'] = ('パトカー', M,
    R(36, 12, 24, 11, 4, '#E8473B') + line('M48 13 L48 22', 2.8) + shape('M18 50 L27 29 Q30 22 38 22 L60 22 Q67 22 71 28 L84 50 Z', '#fff') + shape('M27 48 L33 33 Q35 30 38 30 L46 30 L46 48 Z', GLASS, 'stroke-width="3.4"') + shape('M54 30 L60 30 Q64 30 66 33 L75 48 L54 48 Z', GLASS, 'stroke-width="3.4"') + line('M37 44 L41 35 M60 44 L63 36', 2.8, '#fff')
    + shape('M11 48 L82 48 Q97 50 97 64 L97 72 Q97 78 91 78 L9 78 Q3 78 3 72 L3 57 Q3 48 11 48 Z', '#fff') + flat('M5 60 L95 60 Q95.4 62 95 72 Q95 76 91 76 L9 76 Q5 76 5 72 Z', '#3D4452') + line('M50 50 L50 76', 3) + line('M56 55 L63 55', 3.4) + shape(star(39, 63, 9, 4), '#FFD23F', 'stroke-width="2.6"')
    + E(93, 57, 3, 3.6, '#FFF3B8', 'stroke-width="2.6"') + E(7, 57, 2.6, 3.4, '#E8473B', 'stroke-width="2.6"') + tire(24, 78, 13) + tire(76, 78, 13))
N['k_shinkansen'] = ('しんかんせん', M,
    line('M2 91 L98 91', 5) + line('M12 91 L10 97 M32 91 L30 97 M52 91 L50 97 M72 91 L70 97 M92 91 L90 97', 4) + R(8, 76, 30, 11, 3, '#574A41') + R(52, 76, 28, 11, 3, '#574A41')
    + shape('M6 22 L44 22 C62 22 74 34 84 48 C92 58 99 64 98 72 C97 79 90 81 82 81 L6 81 Q2 81 2 77 L2 26 Q2 22 6 22 Z', '#fff') + flat('M4 57 L89 57 C94 62 96.6 66 96 70 L4 66 Z', '#2F6FC4') + line('M4 72 L94 75', 2.8, '#2F6FC4')
    + shape('M52 30 C62 32 69 40 74 48 L58 48 Q53 48 52.6 43 Z', '#3D4F6E', 'stroke-width="3.4"') + line('M58 36 Q63 39 66 44', 2.8, '#A9D3F5') + ''.join(R(x, 34, 9, 12, 2.5, GLASS, 'stroke-width="3"') for x in (8, 22, 36)) + line('M80 62 Q86 63 90 67', 5.4) + line('M80 62 Q86 63 90 67', 2, '#FFE27A'))
N['k_heli'] = ('ヘリコプター', M,
    line('M58 24 L58 12', 6) + line('M16 11 L98 11', 7.6) + line('M17 11 L97 11', 2, '#C9D3DC') + E(58, 11, 5, 4.4, '#E8473B', 'stroke-width="3"')
    + shape('M42 38 L12 41 L8 28 L1 28 L4 54 L42 60 Z', '#F2A02B') + E(8, 36, 10, 10, '#fff', 'stroke-width="3.4"') + line('M8 27 L8 45 M-1 36 L17 36', 3) + E(8, 36, 2.4, 2.4, O)
    + line('M46 74 L42 90 M72 74 L76 90', 5) + line('M26 92 L88 92 Q95 92 96 85', 6)
    + shape('M56 24 C82 24 97 38 97 54 C97 70 84 78 62 78 C42 78 32 68 32 54 C32 36 40 24 56 24 Z', '#FFC93C') + flat('M34.4 60 C48 64 82 64 95.8 60 C93 70 82 76 62 76 C44 76 36.4 70 34.4 60 Z', '#E8473B')
    + shape('M68 30 C82 32 92 42 93 54 Q93 57 90 57 L70 57 Q67 57 67 54 L67 32 Q67 30 68 30 Z', GLASS, 'stroke-width="3.4"') + line('M74 50 L80 39', 3.2, '#fff') + R(42, 34, 17, 20, 4, GLASS, 'stroke-width="3.4"') + line('M47 48 L52 40', 2.8, '#fff'))
def spokes(x, y, r):
    return ''.join(line(f'M{x} {y} L{x + r * math.cos(math.radians(a)):.1f} {y + r * math.sin(math.radians(a)):.1f}', 1.8, '#9AA5B1') for a in range(0, 360, 45))
FR = 'M21 70 L36 40 L66 38 L47 70 L21 70 M47 70 L33 32 M64 24 L78 70'
N['k_bike'] = ('じてんしゃ', M,
    ''.join(E(x, 70, 20, 20, 'none', 'stroke-width="7"') + spokes(x, 70, 16) + E(x, 70, 3.6, 3.6, '#fff', 'stroke-width="3"') for x in (22, 78))
    + line(FR, 9.6) + line(FR, 3.8, '#3E9BE8') + shape('M20 27 Q32 22 44 27 Q44 33 34 33 Q24 34 20 27 Z', '#8A5530') + line('M64 26 L60 18 L50 18', 6) + line('M52 18 L48 18', 7, '#E8473B')
    + shape('M68 24 L94 24 L90 44 L73 44 Z', '#E9C08A', 'stroke-width="3.4"') + line('M76 25 L78 43 M85 25 L84 43 M70 34 L92 34', 2.6) + E(47, 70, 7, 7, '#FFD23F', 'stroke-width="3.4"') + line('M47 70 L52 84 M47 84 L57 84', 4.6))
N['k_truck'] = ('トラック', M,
    R(2, 14, 60, 62, 4, '#fff') + flat('M4 52 L60 52 L60 62 L4 62 Z', '#6CC46A') + line('M12 24 L12 44 M22 24 L22 44 M32 24 L32 44 M42 24 L42 44 M52 24 L52 44', 3, '#D3DCE4')
    + shape('M62 32 L80 32 Q86 32 88 38 L94 54 Q98 56 98 62 L98 78 L62 78 Z', '#3E9BE8') + shape('M70 40 L80 40 L86 54 L70 54 Z', GLASS, 'stroke-width="3.4"') + line('M74 50 L78 43', 2.8, '#fff') + line('M69 62 L75 62', 3.4) + R(2, 72, 96, 9, 2, '#8A949E') + E(94, 66, 2.8, 3.6, '#FFF3B8', 'stroke-width="2.6"')
    + tire(18, 82, 12) + tire(43, 82, 12) + tire(80, 82, 12))

# ---- たべもの（かおなし） ----
N['k_bread'] = ('しょくパン', M,
    shape('M34 8 C48 2 78 2 88 10 C98 18 96 34 90 39 L90 84 Q90 88 86 89 L62 94 L30 30 Z', '#B9753A') + line('M84 16 Q90 22 86 32', 3.4, '#DB9C5C')
    + shape('M20 12 C34 4 60 4 70 12 C82 20 80 38 74 43 L74 90 Q74 95 69 95 L15 95 Q10 95 10 90 L10 43 C4 38 4 20 20 12 Z', '#D08B47') + shape('M23 19 C35 12 56 12 65 19 C74 26 71 36 66 40 L66 84 Q66 87 63 87 L21 87 Q18 87 18 84 L18 40 C13 36 14 26 23 19 Z', '#FFF0D0', 'stroke="none"')
    + line('M28 34 l4 -2 M50 28 l5 1 M36 52 l5 0 M54 58 l4 -2 M28 70 l4 2 M46 76 l5 -1 M57 42 l3 2', 3.2, '#EBCD98'))
N['k_softcream'] = ('ソフトクリーム', M,
    shape('M30 62 L70 62 L55 95 Q50 100 45 95 Z', '#EDB86C') + line('M37 65 L57 91 M50 65 L62 80 M63 65 L43 91 M50 65 L38 80', 2.8, '#B9793A')
    + shape('M22 58 C10 54 14 40 26 41 L74 41 C86 40 90 54 78 58 Q50 66 22 58 Z', '#FFFBF0') + shape('M31 43 C20 40 22 27 33 27 L67 27 C78 27 80 40 69 43 Q50 48 31 43 Z', '#FFFBF0') + shape('M38 29 C30 27 31 17 40 16 C48 15 50 9 46 2 C60 3 68 12 66 20 C66 26 64 28 62 29 Q50 33 38 29 Z', '#FFFBF0')
    + line('M28 51 Q46 57 66 52 M37 36 Q48 39.6 60 37 M43 23 Q52 25 58 19', 3.4, '#EAD9BA') + shape('M26 58 L74 58 L71 70 L29 70 Z', '#D99A50'))
N['k_pizza'] = ('ピザ', M,
    shape('M8 26 C32 12 68 12 92 26 L56 92 Q50 99 44 92 Z', '#FFD04A') + shape('M72 62 L70 74 Q67 80 64 75 L64 66 Z', '#FFD04A', 'stroke-width="3.4"') + flat('M58 60 L71.6 61 L65 72 L58 74 Z', '#FFD04A')
    + shape('M4 26 C2 18 6 14 12 12 C36 2 64 2 88 12 C94 14 98 18 96 26 C94 31 90 31 86 29 C64 19 36 19 14 29 C10 31 6 31 4 26 Z', '#D98E45') + line('M16 18 Q34 10 54 10.6', 3.4, '#F3BE82')
    + ''.join(E(x, y, r, r, '#E2503C', 'stroke-width="3.4"') + dot(x - r * .35, y - r * .3, r * .22, '#FF9A82') + dot(x + r * .3, y + r * .3, r * .16, '#A8301F') for x, y, r in ((33, 40, 9.5), (62, 37, 9.5), (50, 63, 9.5)))
    + shape('M44 32 C46 26 54 28 53 34 C49 38 44 37 44 32 Z', '#5DB04A', 'stroke-width="2.8"') + shape('M66 54 C68 48 75 50 73 56 C70 60 66 59 66 54 Z', '#5DB04A', 'stroke-width="2.8"') + shape('M46 82 C48 77 55 78 54 83 C51 87 47 86 46 82 Z', '#5DB04A', 'stroke-width="2.8"') + dot(47, 47, 2, '#fff') + dot(77, 35, 2, '#fff') + dot(36, 56, 2, '#fff'))
N['k_onigiri'] = ('おにぎり', M,
    shape('M50 6 C60 6 66 14 72 26 L92 66 C100 82 92 92 78 92 L22 92 C8 92 0 82 8 66 L28 26 C34 14 40 6 50 6 Z', '#fff') + shape('M31 56 L69 56 L70 92 L30 92 Z', '#3E4A3C') + line('M38 63 L37.6 85 M46 63 L46 85 M54 63 L54 85 M62 63 L62.4 85', 2.6, '#5F6F5C')
    + line('M44 18 l5 -2 M36 32 l3 -4 M53 28 l5 2 M44 42 l6 -1 M62 42 l4 3 M26 50 l4 -4 M20 66 l5 -2 M76 58 l3 4 M16 80 l5 1 M80 76 l4 -2 M32 46 l2 3', 3.4, '#D9E1E6'))

# ================ 大人版 ================
def soft(src, k, title, tone=(.66, 1), w=3, thin=.84):  # もう ある 絵を、いろを おちつかせて ふちを ほそく（onaji.py の calm は 色を ひとつずつ えらぶ。こちらは まとめて）
    def col(m):
        h = m.group(0)
        if h == O:
            return h
        v = h[1:] if len(h) == 7 else ''.join(c * 2 for c in h[1:])
        hh, l, s = colorsys.rgb_to_hls(*(int(v[i:i + 2], 16) / 255 for i in (0, 2, 4)))
        l = min(l * tone[1], .965)
        r = colorsys.hls_to_rgb(hh, l, s * tone[0])
        return '#%02X%02X%02X' % tuple(round(x * 255) for x in r)
    b = re.sub(r'(?<!url\()#[0-9A-Fa-f]{6}\b|(?<!url\()#[0-9A-Fa-f]{3}\b(?!\))', col, src[2])
    b = re.sub(r'stroke-width="([\d.]+)"', lambda m: f'stroke-width="{max(1.6, float(m.group(1)) * thin):.1f}"', b)
    put(k, title, b, w)
    import onaji
    N[k] = onaji.N.pop(k)


def new(k, title, body, w=3):
    import onaji
    put(k, title, body, w)
    N[k] = onaji.N.pop(k)


new('w_daruma', 'だるま',
    shape('M50 5 C72 5 84 20 87 42 C92 60 90 80 78 90 Q50 100 22 90 C10 80 8 60 13 42 C16 20 28 5 50 5 Z', SHU) + flat('M20 44 C21 24 31 11 44 8.4 C34 18 28 30 27 46 C22 60 22 76 30 90 C16 84 13 64 20 44 Z', '#DB7D67')
    + shape('M50 22 C58 17 74 20 77 34 C80 50 70 63 50 63 C30 63 20 50 23 34 C26 20 42 17 50 22 Z', '#F6E3CC', sw(2.8)) + E(37, 41, 7.6, 7.6, '#fff', sw(2.6)) + E(63, 41, 7.6, 7.6, '#fff', sw(2.6)) + dot(38, 41.6, 3.8, SUMI)
    + line('M28 31 C32 25 40 25 45 31 M72 31 C68 25 60 25 55 31', 5) + shape('M47 47 Q50 44 53 47 Q53 51 50 51 Q47 51 47 47 Z', '#E9C3A6', sw(2)) + line('M44 57 Q50 54.6 56 57', 2.6) + line('M31 52 C28 54 28 57 31 59 M69 52 C72 54 72 57 69 59 M35 55 C33 57 34 59 36 60 M65 55 C67 57 66 59 64 60', 2.2)
    + line('M50 71 L50 91 M42 71 C41 80 44 87 50 91 C56 87 59 80 58 71', 3, KIN) + line('M22 66 C28 70 32 78 32 86 M78 66 C72 70 68 78 68 86 M16 72 C21 76 24 81 25 87 M84 72 C79 76 76 81 75 87', 2.8, KIN))


def kasa():  # じゃのめ傘を ななめ うえから。ひろげた 円
    c = (50, 44); p = lambda r, a: (c[0] + r * math.cos(math.radians(a)), c[1] + r * .80 * math.sin(math.radians(a)))
    n = 16; s = ''
    a0 = [i * 360 / n for i in range(n)]
    d = f'M{p(47, 0)[0]:.1f} {p(47, 0)[1]:.1f}' + ''.join(' Q%.1f %.1f %.1f %.1f' % (*p(44.6, a + 180 / n), *p(47, a + 360 / n)) for a in a0) + ' Z'
    s = line('M56 60 L72 97', 8) + line('M56 60 L72 97', 3, '#C9A06A') + line('M67 85 L72 97', 8.6) + line('M67.4 86 L71.6 96', 4, ENJI)
    s += shape(d, ENJI) + f'<ellipse cx="50" cy="44" rx="31" ry="24.8" fill="none" stroke="{KINA}" stroke-width="9"/>'
    s += ''.join(line('M50 44 L%.1f %.1f' % p(46, a), 1.6, '#6E2C33') for a in a0) + shape(d, 'none') + E(50, 44, 8, 6.4, '#4B4039', sw(2.4)) + E(50, 42, 3.4, 2.8, KIN, sw(2))
    return s
new('w_kasa', '和傘', kasa())

for k, src, t in (
    ('w_himawari', MEIRO_['sunflower'], 'ひまわり'), ('w_tulip', None, 'チューリップ'), ('w_niji', hiragana.N['h_rainbow'], '虹'), ('w_ki', None, '木'),
    ('w_ringo', meibutsu.N['m_apple'], 'りんご'), ('w_momo', meibutsu.N['m_peach'], '桃'), ('w_budo', meibutsu.N['m_grape'], 'ぶどう'), ('w_suika', meibutsu.N['m_suika'], 'すいか'),
    ('w_ichigo', None, 'いちご'), ('w_banana', None, 'バナナ'), ('w_morokoshi', usa.N['u_corn'], 'とうもろこし'),
    ('w_shinkansen', N['k_shinkansen'], '新幹線'), ('w_densha', otona_moji.N['o_densha'], '電車'), ('w_bus', N['k_bus'], 'バス'), ('w_hikoki', oukoku.N['airplane'], '飛行機'),
    ('w_fune', meibutsu.N['m_ship'], '船'), ('w_jitensha', N['k_bike'], '自転車'), ('w_shobosha', N['k_firetruck'], '消防車'), ('w_tractor', usa.N['u_tractor'], 'トラクター')):
    if src is None:
        j = {'w_tulip': 'tulip', 'w_ki': 'tree', 'w_ichigo': 'strawberry', 'w_banana': 'banana'}[k]
        src = next(d[j] for d in (MEIRO_, animals.N, places.N, oukoku.N, meibutsu.N) if j in d)
    soft(src, k, t, thin=1 if k == 'w_niji' else .84)

# はしが 切れない ように、すこし 小さく
for k, f, cx, cy in (('k_heli', .93, 58, 50), ('k_bike', .93, 50, 60), ('k_zebra', .96, 50, 98), ('k_turtle', .95, 50, 60)):
    t, w, b = N[k]
    N[k] = (t, w, G(f'translate({cx} {cy}) scale({f}) translate({-cx} {-cy})', b))
