# おなじ？ ちがう？の シール。子ども版は ほかの ゲームと おなじ 絵柄（顔つき・あかるい色）、
# 大人版「集めた品」（w_*）は 顔なし・ほそめの 墨色の ふち・落ちついた 和の色
from base import *
import meibutsu, oukoku, places

H = 4
N = {}


def ring(cx, cy, r0, turns, r1=0, steps=16):  # うずまき（まんなかから そとへ）
    n = int(turns * steps)
    p = [(cx + (r1 + (r0 - r1) * i / n) * math.cos(i * 2 * math.pi / steps), cy + (r1 + (r0 - r1) * i / n) * math.sin(i * 2 * math.pi / steps)) for i in range(n + 1)]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in p)


# ================ 子ども版 ================
# とら（h_tiger）と にじ（h_rainbow）は ひらがな あそびの 絵を 使い回す
wheel_ = lambda x, y, r: E(x, y, r, r, '#4A5560') + E(x, y, r * .5, r * .5, '#FFD23F', 'stroke-width="3"')
N['loco'] = ('きかんしゃ', H,
    ''.join(E(x, y, r, r * .85, '#fff') for x, y, r in ((52, 9, 6), (38, 10, 7.5), (22, 14, 10)))
    + shape('M15 34 L27 34 L25 52 L17 52 Z', O) + shape('M12 25 L30 25 L28 35 L14 35 Z', '#E8473B')
    + shape('M38 46 C38 36 52 36 52 46 Z', '#FFD23F') + shape('M10 46 L62 46 L62 74 L10 74 Q5 74 5 69 L5 51 Q5 46 10 46 Z', '#4A8FD1') + line('M24 47 L24 73 M46 47 L46 73', 4, '#FFD23F') + line('M12 53 L18 53', 4, '#A9D3F5')
    + shape('M58 30 L92 30 L92 76 L58 76 Z', '#E8473B') + shape('M53 20 L97 20 L97 31 L53 31 Z', '#4A8FD1') + R(66, 38, 18, 16, 2.5, '#CFEBFC') + line('M70 49 L75 43', 3, '#fff')
    + shape('M2 74 L94 74 L94 82 L10 82 L0 90 Z', '#8A949E') + wheel_(22, 85, 10.5) + wheel_(46, 85, 10.5) + wheel_(76, 82, 14) + line('M22 85 L76 85', 4.6))
N['lollipop'] = ('ぺろぺろキャンディ', H,
    line('M50 60 L50 97', 9.6) + line('M50 60 L50 97', 3.4, '#fff') + E(50, 36, 33, 33, '#FF8FB4') + line(ring(50, 36, 29, 2.6), 7, '#FFF3F7') + line('M27 26 Q31 17 39 13', 4, '#fff') + E(50, 36, 33, 33, 'none')
    + shape('M50 76 L33 66 Q29 76 33 87 Z', '#4FB6E8') + shape('M50 76 L67 66 Q71 76 67 87 Z', '#4FB6E8') + E(50, 76, 6, 6, '#8AD4F5'))
N['trophy'] = ('トロフィー', H,
    line('M26 20 C4 14 6 48 32 50 M74 20 C96 14 94 48 68 50', 12) + line('M26 20 C4 14 6 48 32 50 M74 20 C96 14 94 48 68 50', 4.4, '#F2B01E')
    + shape('M44 58 L56 58 L58 76 L42 76 Z', '#F2B01E') + shape('M22 8 L78 8 C79 38 70 62 50 62 C30 62 21 38 22 8 Z', '#FFD23F') + line('M31 18 C31 30 34 40 40 47', 5, '#FFF3B8') + shape(star(53, 32, 14, 6.2), '#fff', 'stroke-width="3.2"')
    + R(32, 74, 36, 9, 3, '#FFD23F') + R(24, 82, 52, 14, 3, '#9A5A34') + R(38, 86, 24, 6, 1.5, '#FFE9A8', 'stroke-width="2.4"'))

# ================ 大人版「集めた品」 ================
W = 3
SUMI, AI, AIL, MOE, MATSU, SHU, ENJI, KIN, SAK, KINA, CHA, DAI, SORA = '#46382F', '#3F5F86', '#8FAAC4', '#A3B56B', '#56734F', '#CB5C44', '#A2434A', '#DDB65C', '#EFC6CB', '#F8F1E2', '#9A7650', '#E0964C', '#D3E3E8'
sw = lambda w: f'stroke-width="{w}"'


def put(k, title, body, w=W):
    N[k] = (title, w, G('translate(50 50) scale(.96) translate(-50 -50)', body.replace(O, SUMI)).replace('<g ', f'<g stroke="{SUMI}" ', 1))


def calm(src, k, title, colors, w=W):  # もう ある 絵を 落ちついた 色に
    b = src[2]
    for a, c in colors.items():
        assert a in b, (k, a)
        b = b.replace(a, c)
    put(k, title, b, w)


put('w_yunomi', '湯のみ',
    line('M38 24 C33 18 43 13 38 5 M52 24 C47 18 57 13 52 5 M66 24 C61 18 71 13 66 5', 3, '#B9AFA2')
    + E(50, 88, 38, 8, CHA) + E(50, 85.5, 26, 4.5, '#7C5C3C', 'stroke="none"') + shape('M24 34 L76 34 C77 54 75 72 68 86 Q50 91 32 86 C25 72 23 54 24 34 Z', AI)
    + flat('M25.6 56 L74.4 56 C74 64 73 70 71 76 L29 76 C27 70 26 64 25.6 56 Z', KINA) + line('M27 70 Q31 60 35 70 T43 70 T51 70 T59 70 T67 70 M27.5 64 Q35 57 43 64 T59 64 T72 64', 2, AI) + E(50, 34, 26, 7, KINA) + E(50, 35, 20.5, 4.6, MOE, 'stroke="none"') + line('M32 45 L32 51', 3, AIL))
put('w_dango', 'お団子',
    E(50, 84, 45, 11, AI) + E(50, 81.5, 36, 7, AIL, sw(2)) + ''.join(
        G(f'translate({dx} {dy})', line('M6 78 L94 40', 6) + line('M6 78 L94 40', 2, '#D9B783') + E(36, 65, 13.5, 13, MOE) + E(56, 56, 13.5, 13, KINA) + E(76, 47, 13.5, 13, SAK)
          + line('M28 60 Q31 55 36 55 M48 51 Q51 46 56 46 M68 42 Q71 37 76 37', 2.4, '#fff')) for dx, dy in ((-4, -20), (4, 6))))
put('w_onigiri', 'おにぎり',
    shape('M4 84 C18 70 40 74 52 82 C66 72 86 72 97 82 C84 96 62 96 50 89 C36 97 16 96 4 84 Z', MATSU) + line('M12 85 Q32 80 46 86 M56 86 Q72 80 90 84', 2, '#86A07C')
    + shape('M50 9 C58 9 63 15 68 24 L85 57 C93 73 88 84 75 84 L25 84 C12 84 7 73 15 57 L32 24 C37 15 42 9 50 9 Z', '#FFFDF7') + shape('M35 54 L65 54 L67 84 L33 84 Z', '#3D4A40') + line('M41 60 L40 79 M50 60 L50 79 M59 60 L60 79', 1.8, '#5F6F62')
    + line('M34 34 l4 -2 M46 24 l4 1 M58 33 l4 2 M43 42 l5 -1 M56 44 l4 1 M24 62 l4 -2 M74 64 l3 3 M24 73 l4 1 M71 53 l3 2', 2.2, '#D8D0C2'))
put('w_senbei', 'おせんべい',
    E(63, 38, 32, 31, '#C98A4B') + line('M50 18 Q60 12 72 14', 3, '#E8BD85') + ''.join(E(x, y, 2.4, 1.6, '#3D342C', f'stroke="none" transform="rotate({a} {x} {y})"') for x, y, a in ((60, 24, 20), (74, 26, -30), (82, 38, 60), (70, 18, 0), (86, 48, 10), (50, 26, -40)))
    + E(39, 60, 34, 33, '#D9A05C') + line('M13 52 Q18 38 32 33', 3.4, '#F0CB96') + line('M60 78 Q66 72 67 63 M14 72 Q18 80 25 84', 2.6, '#A8713C') + shape('M26 40 L54 40 L55 84 Q40 90 25 84 Z', '#3D4A40') + line('M33 46 L32.5 80 M40 46 L40 82 M47 46 L47.5 80', 2, '#5F6F62'))
put('w_tokkuri', 'とっくりとおちょこ',
    shape('M30 8 Q42 4 54 8 L51 14 C50 26 52 31 60 40 C68 50 68 78 62 91 Q42 97 22 91 C16 78 16 50 24 40 C32 31 34 26 33 14 Z', KINA) + E(42, 8.5, 12, 3.8, '#D8CDB8') + line('M34.5 25 L49.5 25', 3.4, AI) + line('M18.6 58 Q42 65 65.4 58 M18.4 80 Q42 87 65 80', 3, AI)
    + flat('M41 64 C35 64 31 68 31 72 L53 72 C53 68 49 64 45 64 Z', 'none') + ''.join(shape(f'M{42 + 8 * math.sin(a) - 3.4:.1f} {71 - 7 * math.cos(a):.1f} a3.4 3.4 0 1 0 6.8 0 a3.4 3.4 0 1 0 -6.8 0 Z', SHU, 'stroke="none"') for a in [i * 2 * math.pi / 5 for i in range(5)]) + dot(42.2, 71, 2.6, KIN)
    + shape('M66 70 L98 70 C98 82 93 91 88 92 L76 92 C71 91 66 82 66 70 Z', KINA) + E(82, 70, 16, 4.6, '#E9F0EE') + line('M68.6 80 L95.4 80', 2.8, AI) + line('M26 50 Q24 56 24.5 62', 3, '#fff'))
calm(meibutsu.N['m_hina'], 'w_hina', 'ひな人形', {'#E8473B': ENJI, '#4A6FB5': AI, '#F2647F': '#C9727C', '#FFD23F': KIN, CHEEK: '#F6DCC8', '#E0A868': '#C9A06A', '#FFEBD9': '#FBEBDC'})


def koi(y, s, body, scale, belly='#F8F1E2'):
    g = shape('M4 6 C22 -4 52 -2 68 6 L88 -2 Q82 12 88 26 L68 19 C52 27 22 28 4 19 Z', body) + flat('M7 16.5 C24 25 52 24 66 17.6 C48 19 24 18 7 13 Z', belly)
    g += ''.join(line(f'M{x} 3.4 Q{x + 6} 8 {x} 13 M{x} 12 Q{x + 5} 16 {x} 20', 2.2, scale) for x in (30, 41, 52)) + E(4.5, 12.5, 3.2, 6.8, KINA) + E(16, 9, 4.6, 4.6, '#fff', sw(2)) + dot(16.4, 9, 2.2, O) + line('M71 8 L83 4 M71 12.5 L82 12.5 M71 17 L83 21', 2, scale)
    return G(f'translate(14 {y}) scale({s})', g)
put('w_koinobori', 'こいのぼり',
    line('M12 12 L12 98', 6.4) + line('M12 12 L12 98', 1.8, '#C9A06A') + E(12, 7, 5, 5, KIN) + ''.join(shape(f'M14 {y} C32 {y - 4} 50 {y + 5} 70 {y} Q80 {y - 2} 90 {y + 2} L84 {y + 5} L88 {y + 9} C70 {y + 7} 50 {y + 11} 14 {y + 6} Z', c, sw(2.4)) for y, c in ((15, '#8C7BA6'),))
    + koi(32, .92, '#4B5560', '#A9B3BC') + koi(62, .76, SHU, '#F3C2B4'))
put('w_furin', '風鈴',
    line('M50 12 L50 3', 3) + E(50, 5, 3.4, 3.4, SHU, sw(2.4)) + line('M50 44 L50 62', 2.4) + shape('M22 48 C14 34 24 12 50 12 C76 12 86 34 78 48 Q50 56 22 48 Z', '#DCEBEE') + line('M27 32 Q30 22 40 18', 3.4, '#fff')
    + line('M22 44 Q50 52 78 44', 3.4, AIL) + G('translate(56 32) rotate(-14)', shape('M-13 0 C-8 -7 4 -7 9 0 C4 7 -8 7 -13 0 Z', SHU, sw(2)) + shape('M8 0 C14 -8 20 -8 19 -3 C18 0 18 1 20 4 C18 8 12 7 8 0 Z', '#E08A73', sw(2)) + dot(-8, -1, 1.4, O)) + line('M33 40 Q36 34 33 29 M37 42 Q41 37 38 32', 2.4, MATSU)
    + E(50, 57, 5, 5, AIL, sw(2.4)) + G('rotate(7 50 62)', R(41, 63, 18, 34, 1.5, KINA) + line('M50 69 L50 82', 2.6, AI) + shape('M46 88 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0 Z', SHU, 'stroke="none"')))
put('w_chochin', 'ちょうちん',
    line('M36 10 Q50 -3 64 10', 3) + shape('M50 90 L46 98 M50 90 L54 98 M50 90 L50 99', 'none', f'stroke="{ENJI}" {sw(3)}') + shape('M32 18 C10 26 10 74 32 82 L68 82 C90 74 90 26 68 18 Z', SHU) + flat('M34 20 C18 28 17 70 34 80 C25 68 25 32 34 20 Z', '#E08A73')
    + line('M20.5 32 Q50 39 79.5 32 M16.6 44 Q50 51 83.4 44 M16.6 57 Q50 64 83.4 57 M20.5 69 Q50 76 79.5 69', 2, '#8E3A2B') + E(50, 50, 15, 17, KINA, sw(2.4)) + ''.join(dot(50 + 7 * math.sin(a), 50 - 7.4 * math.cos(a), 4, '#D98C96') for a in [i * 2 * math.pi / 5 for i in range(5)]) + dot(50, 50, 3, KIN)
    + R(30, 9, 40, 10, 2.5, '#4B4039') + R(30, 81, 40, 10, 2.5, '#4B4039'))


def pol(r, a, cx=50, cy=84):
    return f'{cx + r * math.sin(math.radians(a)):.1f} {cy - r * math.cos(math.radians(a)):.1f}'
def sensu():
    A_ = [-68 + 136 * i / 8 for i in range(9)]
    s = ''.join(line(f'M50 84 L{pol(34, a)}', 5.4) + line(f'M50 84 L{pol(34, a)}', 1.8, '#C9A06A') for a in A_)
    s += shape(f'M{pol(28, -70)} L{pol(68, -70)} A68 68 0 0 1 {pol(68, 70)} L{pol(28, 70)} A28 28 0 0 0 {pol(28, -70)} Z', KINA)
    s += flat(f'M{pol(29.5, -68)} L{pol(44, -68.8)} Q{pol(56, -40)} {pol(44, -18)} Q{pol(36, 8)} {pol(50, 30)} Q{pol(60, 52)} {pol(50, 69)} L{pol(29.5, 68)} A29.5 29.5 0 0 0 {pol(29.5, -68)} Z', AIL) + dot(69, 34, 7, SHU)
    s += ''.join(line(f'M{pol(29, a)} L{pol(67, a)}', 1.3, '#BFB19A') for a in A_[1:-1]) + shape(f'M{pol(28, -70)} L{pol(68, -70)} A68 68 0 0 1 {pol(68, 70)} L{pol(28, 70)} A28 28 0 0 0 {pol(28, -70)} Z', 'none')
    s += line(f'M34 40 q5 -5 9 0 q4 -5 9 0', 2.4) + line(f'M24 53 q4 -4 7 0 q3 -4 7 0', 2)
    return s + E(50, 84, 4.6, 4.6, KIN, sw(2.4)) + line('M50 89 C44 94 56 96 50 100', 2.4, SHU)
put('w_sensu', '扇子', G('translate(50 53) scale(.74) translate(-50 -53)', sensu()))


def take(x, top, w, bot=72):
    s = shape(f'M{x} {top + 13} L{x + w} {top} L{x + w} {bot} L{x} {bot} Z', '#8FAE6B') + shape(f'M{x} {top + 13} Q{x + w * .3} {top + 1} {x + w} {top} Q{x + w * .8} {top + 11} {x} {top + 13} Z', '#EFE8C4', sw(2.4))
    return s + ''.join(line(f'M{x} {y} L{x + w} {y}', 2.6) for y in range(top + 27, bot, 18)) + line(f'M{x + 4.5} {top + 19} L{x + 4.5} {top + 23}', 2.4, '#C3D6A6')
def matsu(x, y, r, rot=0):
    return G(f'translate({x} {y}) rotate({rot})', ''.join(line(f'M0 0 L{r * math.sin(math.radians(a)):.1f} {-r * math.cos(math.radians(a)):.1f}', w, c) for w, c in ((6, O), (2.8, '#5F8A58')) for a in range(-80, 81, 20)))
ume = lambda x, y, r, c: ''.join(E(round(x + r * .62 * math.sin(a), 1), round(y - r * .62 * math.cos(a), 1), round(r * .5, 1), round(r * .5, 1), c, sw(2)) for a in [i * 2 * math.pi / 5 for i in range(5)]) + dot(x, y, r * .5, c) + dot(x, y, r * .26, KIN)
put('w_kadomatsu', '門松',
    take(24, 20, 17) + take(60, 26, 17) + take(41, 3, 19) + matsu(22, 68, 21, -28) + matsu(78, 68, 21, 28) + matsu(50, 70, 20)
    + shape('M22 68 L78 68 L75 96 L25 96 Z', '#D9B87C') + line('M32 70 L33 94 M41 70 L41.5 94 M59 70 L58.5 94 M68 70 L67 94', 1.8, '#B08E54') + line('M23 78 L77 78 M24.4 88 L75.6 88', 5.6) + line('M23.6 78 L76.4 78 M25 88 L75 88', 2, KINA) + ume(41, 69, 9, SHU) + ume(59, 69, 9, '#FFFDF7'))


def sasaha(x, y, rot, l=22):
    return G(f'translate({x} {y}) rotate({rot})', shape(f'M0 0 C{l * .3:.1f} -6 {l * .7:.1f} -5 {l} 0 C{l * .7:.1f} 5 {l * .3:.1f} 6 0 0 Z', '#7E9E62', sw(2.4)) + line(f'M4 0 L{l - 6} 0', 1.4, '#B4C99A'))
def tanzaku(x, y, c, rot):
    return G(f'translate({x} {y}) rotate({rot})', line('M0 -8 L0 1', 1.8) + R(-6.5, 0, 13, 31, 1, c, sw(2.6)) + dot(0, 3.6, 1.3, O) + line('M0 9 L0 24', 2, SUMI))
put('w_sasa', '七夕の笹', G('translate(50 98) scale(.92) translate(-50 -98)',
    line('M30 98 C32 66 38 34 66 8', 7.6) + line('M30 98 C32 66 38 34 66 8', 2.8, '#8FAE6B') + line('M34 62 L16 44 M42 40 L78 34 M54 21 L36 10', 3)
    + sasaha(66, 8, -28, 24) + sasaha(66, 9, 22, 24) + sasaha(36, 10, 196, 22) + sasaha(38, 12, 158, 20) + sasaha(16, 44, 206, 15) + sasaha(18, 45, 150, 17) + sasaha(32, 78, 200, 24) + sasaha(33, 74, -14, 22) + sasaha(76, 34, -22, 21) + sasaha(44, 38, -52, 18)
    + tanzaku(20, 56, '#D98C96', 6) + tanzaku(50, 47, '#EAD9A0', -4) + tanzaku(68, 45, AIL, -4) + tanzaku(86, 42, KINA, -6)))
calm(places.N['blossom'], 'w_sakura', '桜', {'#FFB9CC': '#F2CBD1', '#FFD23F': KIN})


def momiji(cx, cy, R0, c, vein, rot=0):
    lobes = [(-124, .52), (-82, .82), (-41, .96), (0, 1.08), (41, .96), (82, .82), (124, .52)]
    pt = lambda r, a: (cx + R0 * r * math.sin(math.radians(a)), cy - R0 * r * math.cos(math.radians(a)))
    P = [pt(.12, 180)]
    for i, (a, l) in enumerate(lobes):
        if i:
            P.append(pt(.3, (a + lobes[i - 1][0]) / 2))
        P += [pt(l * .56, a - 16), pt(l * .6, a - 12), pt(l * .78, a - 8), pt(l, a), pt(l * .78, a + 8), pt(l * .6, a + 12), pt(l * .56, a + 16)]
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in P) + ' Z'
    return G(f'rotate({rot} {cx} {cy})', line(f'M{cx} {cy} L{cx + 1} {cy + R0 * .85:.1f}', 5) + shape(d, c) + line(' '.join(f'M{cx} {cy} L{pt(l * .72, a)[0]:.1f} {pt(l * .72, a)[1]:.1f}' for a, l in lobes), 1.8, vein))
put('w_momiji', 'もみじ', momiji(71, 68, 31, '#E0A04C', '#B87A2C', 24) + momiji(41, 44, 43, '#C8503A', '#8E3324', -14))
put('w_mangetsu', '満月とすすき',
    E(50, 50, 46, 46, '#3D4F6E') + dot(56, 42, 25, '#F6E3A1') + dot(48, 36, 4.4, '#E8CF84') + dot(64, 49, 5.6, '#E8CF84', 4.6) + dot(62, 32, 3, '#E8CF84') + flat('M50 62 C56 54 66 58 68 62 C76 58 88 62 90 68 L46 68 C42 68 43 62 50 62 Z', '#8C9BB3')
    + line('M30 94 C28 70 26 52 14 38 M36 95 C37 70 38 50 32 26 M44 95.5 C46 78 50 66 60 56', 2.4, '#C9B57A') + ''.join(line(f'M{x} {y} l{a} {b} M{x + 2} {y + 6} l{a} {b} M{x + 4} {y + 12} l{a} {b} M{x + 3} {y + 7} l{-a * .4:.1f} {b * 1.1:.1f} M{x + 5} {y + 13} l{-a * .4:.1f} {b * 1.1:.1f}', 2.6, '#EFE2BC') for x, y, a, b in ((14, 38, -5, 7), (32, 27, -5, 8)))
    + line('M60 56 l7 5 M56 60 l7 5 M53 64 l7 5 M58 58 l-2 -5 M54 63 l-3 -5', 2.6, '#EFE2BC') + E(50, 50, 46, 46, 'none'))
calm(meibutsu.N['m_fuji'], 'w_fuji', '富士山', {'#F2785C': SHU, '#4A8FD1': '#5B7FA8'})
calm(meibutsu.N['m_torii'], 'w_torii', '鳥居', {'#E8473B': SHU, '#FFD23F': KIN})
calm(meibutsu.N['m_castle'], 'w_shiro', 'お城', {'#6E7F9C': '#5F7389', '#fff': '#FBF7EC', '#E0A11E': KIN})


def hana(cx, cy, a, l, w, c):
    return G(f'rotate({a} {cx} {cy})', shape(f'M{cx} {cy} C{cx - w} {cy - l * .35:.1f} {cx - w * .8:.1f} {cy - l * .78:.1f} {cx} {cy - l} C{cx + w * .8:.1f} {cy - l * .78:.1f} {cx + w} {cy - l * .35:.1f} {cx} {cy} Z', c) + line(f'M{cx} {cy - l + 7} L{cx} {cy - l * .5:.1f}', 1.6, '#D99AA6'))
put('w_hasu', 'はすの花',
    E(50, 82, 46, 13, '#6E8F63') + line('M50 80 L14 78 M50 80 L30 91 M50 80 L70 91 M50 80 L86 78', 2, '#A3BD93')
    + ''.join(hana(50, 76, a, l, 14, c) for a, l, c in ((-72, 44, '#E9B4BE'), (72, 44, '#E9B4BE'), (-26, 62, '#EFC3CB'), (26, 62, '#EFC3CB'), (0, 66, '#F3D0D6'), (-50, 54, '#F3D0D6'), (50, 54, '#F3D0D6'), (-20, 46, '#FAE4E7'), (20, 46, '#FAE4E7'), (0, 40, '#FFF3F3'))))
calm(meibutsu.N['m_mikan'], 'w_mikan', 'みかん', {'#FF9F2E': DAI, '#6DBB5A': '#7E9E62', '#FFD08A': '#F3C48C', '#FFB347': '#EBB06A'})
put('w_tai', '鯛',
    shape('M76 50 C84 42 88 32 98 26 C94 40 94 58 98 74 C88 68 84 60 76 54 Z', '#D9705C') + line('M84 46 L93 36 M85 52 L93 52 M84 57 L93 66', 1.8, '#A8432F') + shape('M26 32 C36 12 62 12 74 38 Z', '#D9705C') + line('M36 28 L40 20 M46 26 L49 17.6 M56 27 L59 21', 1.8, '#A8432F') + shape('M42 72 L50 84 L60 71 Z', '#D9705C')
    + shape('M3 56 C10 34 30 24 48 26 C64 28 74 40 80 51 C72 66 58 76 40 76 C22 76 8 68 3 56 Z', '#E08A73') + flat('M6 58.6 C18 62 48 64 71 60.6 C62 70 52 74 40 74 C24 74 12 68 6 58.6 Z', '#FBE9DD')
    + line('M33 30 Q42 50 32 72', 2.6) + ''.join(line(f'M{x} {y} q4 4 0 8', 1.8, '#B5543F') for x, y in ((46, 34), (55, 36), (64, 42), (50, 45), (59, 47), (68, 50), (45, 54), (55, 56))) + shape('M37 52 C46 48 52 52 53 58 C46 62 40 60 37 57 Z', '#D9705C', sw(2.4)) + E(21, 45, 5.4, 5.4, '#fff', sw(2.2)) + dot(21.4, 45, 2.7, O) + line('M4 57 Q10 59 14 56', 2.4))
_s = oukoku.N['swan']
calm((_s[0], _s[1], _s[2].replace(dot(39, 28, 4, CHEEK, 2.8), '')), 'w_swan', '白鳥', {'#F5963C': DAI, '#E8F2FB': '#E3E8EA'})


def ho(pts, side):  # いなほ：えだに そって つぶを ならべる
    s = ''
    for i, (x, y, a) in enumerate(pts):
        for d in (-1, 1):
            s += E(0, -5.6, 3.6, 6, '#E3BC62' if (i + d) % 3 else '#CFA145', f'stroke-width="2.2" transform="translate({x} {y}) rotate({a + d * 32})"')
    return s
def inaho():
    s = shape('M50 96 C48 84 48 78 50 70 C40 66 18 62 6 70 C20 70 36 74 44 86 Z', '#8FA65A', sw(2.4)) + shape('M50 90 C54 76 72 64 95 72 C80 74 66 80 56 92 Z', '#8FA65A', sw(2.4))
    stems, grains = '', ''
    for m, k in ((-1, 1), (1, 1), (-1, .62), (1, .8)):
        n = 8
        P = []
        for i in range(n):
            t = .34 + .66 * i / (n - 1)
            f = lambda t: (50 + m * k * (4 * t + 38 * t ** 3.0), 92 - (150 if k == 1 else 158) * t + (98 if k == 1 else 84 + 10 * k) * t * t)
            x, y = f(t); x2, y2 = f(t + .02)
            P.append((round(x, 1), round(y, 1), round(math.degrees(math.atan2(x2 - x, -(y2 - y))), 1)))
        stems += line('M50 92 L' + ' L'.join(f'{x} {y}' for x, y, _ in P), 2.6, '#8A7434')
        grains += ho(P, m)
    return s + stems + grains + line('M50 98 L50 80', 9) + line('M50 97 L50 81', 4, '#B9A24E') + R(43, 80, 14, 7, 2.5, SHU, sw(2.4))
put('w_inaho', '稲穂', G('translate(50 98) scale(.86 .98) translate(-50 -98)', inaho()))
put('w_matsutake', '松茸',
    ''.join(sasaha(x, y, a, l) for x, y, a, l in ((50, 88, 176, 44), (50, 88, 4, 44)))
    + G('rotate(16 68 70)', shape('M58 44 L78 44 C76 60 80 78 82 90 Q69 96 56 90 C58 78 60 60 58 44 Z', '#EBD9BC') + line('M63 60 l5 2 M71 68 l5 -1 M62 76 l6 2 M72 82 l4 0', 2, '#B08E62') + shape('M44 48 C44 30 56 24 68 24 C80 24 92 30 92 48 Q68 58 44 48 Z', '#A87A50') + line('M54 40 Q58 33 64 31', 3, '#D0A67A'))
    + G('rotate(-10 34 60)', shape('M23 34 L47 34 C45 56 49 76 51 90 Q35 97 19 90 C21 76 25 56 23 34 Z', '#F2E4CB') + line('M29 52 l6 2 M38 62 l6 -1 M27 72 l7 2 M39 80 l6 0', 2, '#B08E62') + shape('M6 38 C6 16 20 8 35 8 C50 8 64 16 64 38 Q35 50 6 38 Z', '#8A5F3C') + line('M18 27 Q22 18 31 15', 3.4, '#C0936A') + line('M40 20 l6 3 M46 31 l7 0 M28 32 l6 2', 2.2, '#64432A')))
calm(N['trophy'], 'w_trophy', 'トロフィー', {'#FFD23F': KIN, '#F2B01E': '#C09A44', '#FFF3B8': '#F6E9C0', '#9A5A34': '#7C5C3C', '#FFE9A8': '#F0E2B8'})

# はしが 切れない ように、すこし 小さく
for k, f in {'loco': .93, 'lollipop': .94, 'w_shiro': .96, 'w_torii': .97, 'w_hina': .97, 'w_inaho': .97, 'w_kadomatsu': .96, 'w_momiji': .95}.items():
    t, w, b = N[k]
    N[k] = (t, w, G(f'translate(50 50) scale({f}) translate(-50 -50)', b))
