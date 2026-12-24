# 入口ページ（games/・play/・ぜんぶ あそべる いりぐち）の ゲームの 印（2026-12-24〜）
# 子ども用（i_*）は ほかの ゲームと おなじ 絵柄。シニア用（w_*）は onaji.py の「集めた品」と おなじ、ほそめの 墨色の ふち・落ちついた 和の色
# もう ある 絵（あしあと・えんぴつ・プレゼント など）は、描き直さずに そのまま 使う
from base import *
import animals, hiragana, meibutsu, onaji
from onaji import SUMI, AI, AIL, MOE, MATSU, SHU, KIN, KINA, CHA, SORA, W, calm as _calm

H = 4
N = {}


def calm(src, k, title, colors):
    before = set(onaji.N)
    _calm(src, k, title, colors)
    N[k] = onaji.N[k]
    if k not in before:
        del onaji.N[k]


# --- まちがいさがし：虫めがね ---
N['i_magnifier'] = ('虫めがね', H,
    line('M62 62 L86 86', 19) + line('M66 66 L86 86', 11, '#F2785C') + line('M69 66 L84 81', 3, '#FFC2AE')
    + E(41, 41, 34, 34, '#FFD23F') + E(41, 41, 25, 25, '#D8F1FF') + line('M25 41 C25 32 31 26 39 25', 5, '#fff') + line('M27 51 L28 52', 5, '#fff'))

# --- ちいさな おうこく：かんむり ---
N['i_crown'] = ('かんむり', H,
    shape('M16 78 L9 34 L30 52 L50 18 L70 52 L91 34 L84 78 Z', '#FFD23F') + line('M22 64 L19 48', 4.4, '#FFF1A8')
    + shape('M15 74 Q50 84 85 74 L83 90 Q50 100 17 90 Z', '#F2A93B')
    + E(9, 31, 6, 6, '#FF8FB1') + E(50, 15, 7, 7, '#E8473B') + E(91, 31, 6, 6, '#FF8FB1') + dot(48, 13, 2, '#fff')
    + shape('M50 47 L59 59 L50 71 L41 59 Z', '#4FA8E0', 'stroke-width="3"') + line('M47 57 L50 53', 2.6, '#fff')
    + dot(31, 85.4, 4, '#fff') + dot(50, 87.6, 4.4, '#E8473B') + dot(69, 85.4, 4, '#fff'))

# --- ひらがな あそび：「あ」と「A」の つみき ---
N['i_abc'] = ('もじの つみき', H,
    G('rotate(-7 34 37)', R(6, 9, 55, 55, 9, '#FFF8E6') + R(12.5, 15.5, 42, 42, 5, '#FFD9E3', 'stroke="none"')
      + line('M21 26.5 L47 25 M33 19.5 C32 32 33 42 37 50 M43 31 C39 44 30 52 23.5 50 C17 47 23 36 35 35 C49 34 51 47 39 52.5', 5, '#E0486A'))
    + G('rotate(6 69 69)', R(45, 45, 49, 49, 8, '#FFF8E6') + R(51, 51, 37, 37, 5, '#CFEBFC', 'stroke="none"') + line('M59 82 L69.5 57 L80 82 M63 74 L76 74', 6, '#2F7FC1')))

# --- ラスト・ツー：ババの ふだ（ピエロ）と、うしろに もう1まい ---
N['i_joker'] = ('ババの ふだ', H,
    G('rotate(-12 38 60)', R(13, 17, 50, 72, 7, '#A33A4A') + R(20, 24, 36, 58, 4, 'none', 'stroke="#F0C36A" stroke-width="3"'))
    + G('translate(2 0) rotate(9 60 52)', R(32, 10, 57, 81, 8, '#FFF8E6')
        + shape('M41 50 C33 44 34 30 42 27 C48 27 53 33 55 38 C56 28 60 20 66 19 C72 21 72 30 69 39 C73 35 79 35 83 40 C86 47 82 52 79 53 Q60 41 41 50 Z', '#8E63C9', 'stroke-width="3.2"')
        + shape('M55 38 C56 28 60 20 66 19 C72 21 72 30 69 39 L67 45 Q60 43.4 54 45 Z', '#F2A93B', 'stroke-width="3.2"')
        + E(41, 27, 4, 4, '#FFD23F', 'stroke-width="2.6"') + E(66, 18.6, 4, 4, '#FFD23F', 'stroke-width="2.6"') + E(83, 41, 4, 4, '#FFD23F', 'stroke-width="2.6"')
        + shape('M42 51 Q60 41 78 53 C80 70 72 80 60 80 C48 80 40 70 42 51 Z', '#fff', 'stroke-width="3.2"')
        + dot(51.5, 58, 3.4, O, 4) + dot(68.5, 58, 3.4, O, 4) + dot(60, 63.5, 4, '#E8473B') + shape('M50 68 Q60 71.5 70 68 Q67 77 60 77 Q53 77 50 68 Z', '#E8473B', 'stroke-width="2.4"') + dot(47.5, 65, 3, CHEEK, 2.2) + dot(72.5, 65, 3, CHEEK, 2.2)))


# --- ぬけぬけリング：5色の 玉が つながった 輪（ゲームの 5つの 手札の 色） ---
def ring5(cs, band, hi):
    p = [(50 + 33 * math.sin(math.radians(a)), 52 - 33 * math.cos(math.radians(a))) for a in range(0, 360, 72)]
    return (f'<circle cx="50" cy="52" r="33" fill="none" stroke="{O}" stroke-width="16"/><circle cx="50" cy="52" r="33" fill="none" stroke="{band}" stroke-width="8"/>'
            + ''.join(E(f'{x:.1f}', f'{y:.1f}', 14, 14, c) + line(f'M{x - 7.5:.1f} {y - 1:.1f} Q{x - 6:.1f} {y - 7:.1f} {x:.1f} {y - 7.6:.1f}', 3.4, hi) for (x, y), c in zip(p, cs)))


N['i_ring5'] = ('5色の 輪', H, ring5(('#FF6B7D', '#FFC94D', '#4FCB9A', '#5BB4F5', '#B98AF2'), '#FFF8E6', '#fff'))

# --- 都道府県パズル：日本地図（ゲームの 地図 JP_SHAPES から、地方ごとに かたちを 大まかに した もの。沖縄は ゲームと おなじで 左上の わく） ---
JP = {
    'hokkaido': 'M53.5 19.0 L53.0 22.5 L54.3 24.0 L53.9 26.4 L55.1 27.9 L61.3 25.3 L61.6 24.1 L60.6 22.4 L62.6 20.9 L70.6 24.7 L72.1 21.3 L73.8 19.5 L78.6 18.8 L81.6 17.4 L83.2 15.9 L82.4 13.7 L83.7 11.9 L88.2 10.3 L91.7 7.5 L97.1 4.9 L97.7 2.7 L96.3 1.7 L93.7 2.9 L91.8 2.5 L86.4 8.2 L83.5 7.8 L81.6 9.5 L79.7 8.9 L76.7 11.2 L71.7 9.1 L65.0 2.3 L63.5 2.1 L61.3 4.4 L62.3 8.3 L61.6 11.4 L60.2 13.1 L60.2 14.8 L56.0 14.9 L55.5 17.5 Z',
    'tohoku': 'M50.6 50.5 L50.7 53.4 L51.4 54.2 L55.0 53.3 L57.5 55.1 L60.7 53.4 L60.7 46.5 L63.3 45.6 L63.5 43.0 L65.0 41.1 L65.9 38.2 L64.7 33.5 L62.9 31.1 L63.0 27.4 L62.4 26.5 L59.1 25.8 L57.9 27.3 L56.1 27.7 L55.5 29.8 L54.0 31.3 L54.2 34.1 L52.8 35.8 L54.4 38.5 L52.1 43.7 L52.9 45.3 L52.5 48.3 Z',
    'honshu': 'M11.2 68.9 L12.0 71.3 L13.9 71.8 L16.0 71.2 L18.5 72.1 L22.0 69.4 L28.3 67.7 L32.8 73.5 L35.4 74.3 L38.7 70.0 L41.0 69.6 L41.9 67.9 L46.6 67.8 L48.0 67.0 L49.8 67.8 L52.2 65.1 L54.6 66.1 L57.2 64.5 L58.0 61.9 L59.9 60.4 L58.7 57.4 L59.6 53.4 L54.1 50.7 L55.5 45.3 L54.3 43.4 L52.6 43.0 L51.1 46.1 L49.0 47.3 L46.4 50.8 L43.8 51.7 L43.4 49.4 L42.5 48.8 L39.1 50.0 L38.4 51.9 L38.7 53.7 L36.0 56.8 L34.7 59.9 L32.6 59.0 L27.2 60.4 L22.3 60.1 L20.2 61.0 L14.1 66.8 L11.7 67.5 Z',
    'shikoku': 'M19.1 75.0 L20.8 80.2 L22.9 80.4 L26.1 76.3 L28.2 77.6 L29.2 77.3 L31.9 73.9 L31.4 71.1 L27.7 69.5 L24.8 71.0 L22.7 70.2 Z',
    'kyushu': 'M3.1 76.2 L6.8 83.5 L7.1 88.3 L9.9 90.1 L12.0 89.3 L14.3 87.2 L15.7 81.0 L17.2 78.7 L15.6 73.3 L13.1 72.7 L12.0 71.2 L9.9 71.3 L3.8 74.9 Z',
}


def japan(cs, okw):
    return ''.join(shape(JP[k], c) for k, c in zip(('hokkaido', 'tohoku', 'honshu', 'shikoku', 'kyushu'), cs)) + shape('M8 43 L13 34 L21 26 L25 29 L18 38 L13 46 Z', cs[5]) + line('M4 54 L22 54 L35 40 L35 20', 2.6, okw)


N['i_japan'] = ('日本地図', 2.6, japan(('#7CC8F0', '#8FD694', '#FFD23F', '#FFA45C', '#FF8FA0', '#B98AF2'), '#8A7568'))

# --- キャンピングカー世界一周 ---
N['i_camper'] = ('キャンピングカー', H,
    R(24, 13, 26, 8, 3, '#C9D3DC') + shape('M6 76 L6 29 Q6 20 15 20 L74 20 Q84 20 86 30 L87 41 L70 42 L70 48 L80 49 Q85 50 88 56 L95 64 Q97 67 97 71 L97 76 Z', '#FFF8E6')
    + flat('M8 58 L95 62.5 Q95 67 95 74 L8 74 Z', '#F2785C') + line('M8 58 L70 58', 3, '#F9B233')
    + R(14, 29, 21, 17, 4, '#A9DDF7', 'stroke-width="3.4"') + line('M18.5 37 L23 33', 3, '#fff') + shape('M12 29 L37 29 L35 24.5 L14 24.5 Z', '#4FB59A', 'stroke-width="2.8"')
    + R(43, 30, 18, 46, 4, '#FFE3B0', 'stroke-width="3.4"') + R(47, 35, 10, 12, 2.5, '#A9DDF7', 'stroke-width="2.6"') + dot(56.5, 57, 2, O)
    + shape('M71 49 L78 49 Q82 50 85 55 L88 61 L71 61 Z', '#A9DDF7', 'stroke-width="3.2"') + E(93.5, 69, 2.6, 3, '#FFD23F', 'stroke-width="2"')
    + ''.join(E(x, 78, 11, 11, '#4A3B38') + E(x, 78, 4.6, 4.6, '#DDE4EA', 'stroke="none"') for x in (25, 79)))

# --- ふしぎな いきもの ずかん：もようの ある たまご ---
EGG = 'M50 6 C70 6 86 38 86 60 C86 82 70 95 50 95 C30 95 14 82 14 60 C14 38 30 6 50 6 Z'
N['i_egg'] = ('ふしぎな たまご', H,
    shape(EGG, '#FFF4DC') + flat('M35.6 13.8 C44 21 56 21 64.4 13.8 C60 9 55 8 50 8 C45 8 40 9 35.6 13.8 Z', '#8FD6C4')
    + flat('M17 47 L28 57 L39 46 L50 57 L61 46 L72 57 L83 47 C84.5 53 84.6 60 84 65 L72 74 L61 64 L50 74 L39 64 L28 74 L16 65 C15.4 60 15.5 53 17 47 Z', '#FF9CBC')
    + dot(34, 33, 4.6, '#FFC94D') + dot(52, 36, 5.4, '#8AB8F2') + dot(68, 32, 4.2, '#FFC94D') + dot(38, 84, 4.4, '#8AB8F2') + dot(61, 85, 4.8, '#8FD6C4')
    + line('M23 46 C25 37 28 30 32 24', 4.4, '#fff') + shape(EGG, 'none'))

# --- わんにゃん おせわ：いぬと ねこ ---
_d, _c = N.get('dog') or MEIRO['dog'], animals.N['cat']
N['i_wannyan'] = ('こいぬと こねこ', 5, G('translate(41 25) scale(.58)', _c[2]) + G('translate(1 28) scale(.68)', _d[2]))

# ================ シニア用 ================
calm(N['i_magnifier'], 'w_mushimegane', '虫めがね', {'#F2785C': CHA, '#FFC2AE': '#C4A57F', '#FFD23F': KIN, '#D8F1FF': '#E3EDEE'})
calm(hiragana.N['h_pencil'], 'w_enpitsu', '鉛筆', {'#4FA8E0': AI, '#F58FB0': '#C98B84', '#C9D3DC': '#C3C7C8', '#FFD23F': KIN, '#E09B1E': '#B98F3A', '#FFE4C4': '#F1DEC4'})
calm(N['i_japan'], 'w_nihonchizu', '日本地図', {'#7CC8F0': AIL, '#8FD694': MOE, '#FFD23F': KIN, '#FFA45C': '#E0964C', '#FF8FA0': '#CF8A80', '#B98AF2': '#A493B8'})
calm(N['i_camper'], 'w_camper', 'キャンピングカー', {'#F2785C': MATSU, '#F9B233': KIN, '#A9DDF7': SORA, '#4FB59A': SHU, '#FFE3B0': '#EBD9B8', '#FFF8E6': '#FBF7EC'})
calm(N['i_ring5'], 'w_wa', '5色の輪', {'#FF6B7D': SHU, '#FFC94D': KIN, '#4FCB9A': MATSU, '#5BB4F5': AI, '#B98AF2': '#8B7AA3'})
calm(meibutsu.N['m_udon'], 'w_udon', 'うどん', {'#E8473B': SHU, '#F0C888': '#E6C896', '#4A6FB5': AI, '#6DBB5A': '#7E9E62', '#9DB8E6': AIL, '#FFD0DA': '#EBC3C4'})


def put(k, title, body):
    onaji.put(k, title, body)
    N[k] = onaji.N.pop(k)


# 花札（すすきと 月）
put('w_hanafuda', '花札', G('rotate(-12 34 56)', R(12, 18, 44, 68, 5, '#3F4A46') + R(17, 23, 34, 58, 3, '#A2434A', 'stroke="none"'))
    + G('rotate(8 60 50)', R(34, 10, 50, 78, 5, '#3F4A46') + R(39, 15, 40, 68, 2.5, SHU, 'stroke="none"') + dot(60, 36, 14.5, '#FBF7EC')
        + flat('M39 64 C48 52 68 50 79 60 L79 80.5 Q79 83 76.5 83 L41.5 83 Q39 83 39 80.5 Z', '#3F4A46')
        + line('M50 62 C49 54 46 49 42 46 M58 58 C58 50 56 45 52 41 M67 58 C68 50 71 46 75 43', 2.6, '#3F4A46') + line('M46 76 L49 65 M56 77 L58 63 M66 77 L67 63 M74 77 L74 66', 2, '#8F9C8A')))
# 巻物
put('w_makimono', '巻物', R(18, 20, 64, 58, 2, '#FBF3E0') + line('M66 32 L66 64 M56 32 L56 58 M46 32 L46 66 M36 32 L36 52', 4, '#6E625A') + R(31, 58, 9, 9, 1.5, SHU, 'stroke="none"')
    + ''.join(R(x - 3, 6, 6, 88, 3, CHA) + R(x - 7.5, 14, 15, 70, 4, AI) + line(f'M{x - 3} 21 L{x - 3} 77', 2.4, AIL) + R(x - 7.5, 45, 15, 8, 0, KIN) for x in (16, 84)))
# くさり（ことばを つなぐ）
_l = lambda c: '<rect x="-24" y="-14" width="48" height="28" rx="14" fill="none" stroke-width="15"/>' + f'<rect x="-24" y="-14" width="48" height="28" rx="14" fill="none" stroke="{c}" stroke-width="9"/>'
_a = 'M{} -14 L10 -14 A14 14 0 0 1 24 {}'
_arc = lambda c: f'<g stroke-linecap="butt">{line(_a.format(2, -1), 15)}{line(_a.format(0, 1), 9, c)}</g>'
put('w_kusari', 'つながった輪', G('translate(34 64) rotate(-42)', _l(AI)) + G('translate(65 37) rotate(-42)', _l(KIN)) + G('translate(34 64) rotate(-42)', _arc(AI)))
