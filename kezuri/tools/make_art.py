# けずって なにかな？ の こたえの 絵（2026-12-04〜）
# 絵文字（Twemoji）を やめて、キュー（common/cue/）と おなじ 絵柄で 描いた 絵に かえた。
#   ・こげちゃの ふちせん（#3B2A20、ふとさ 3／100）、ぬりは べた。ほっぺは ピンク #F7A1A8
#   ・どうぶつは かお（＋からだ）で、まるい 目に ひかり。のりもの・たべものは かおなし
# つかいかた: python3 kezuri/tools/make_art.py → kezuri/art/<id>.svg を 作りなおす
import os, math

O = '#3B2A20'
CHEEK = '#F7A1A8'
OUT = os.path.join(os.path.dirname(__file__), '..', 'art')

def svg(body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><title>{title}</title>'
            f'<g stroke="{O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>\n')

def eye(x, y, r=3.4):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{O}" stroke="none"/><circle cx="{x + r * .32:.1f}" cy="{y - r * .35:.1f}" r="{r * .34:.1f}" fill="#fff" stroke="none"/>'

def eyes(x1, x2, y, r=3.4):
    return eye(x1, y, r) + eye(x2, y, r)

def cheeks(x1, x2, y, rx=4, ry=2.6):
    return ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{CHEEK}" stroke="none"/>' for x in (x1, x2))

def smile(x, y, w=4, sw=2.4):
    return f'<path d="M{x - w} {y} Q{x} {y + w * .9} {x + w} {y}" fill="none" stroke-width="{sw}"/>'

def happy(x, y, w=3.6, sw=2.6):  # キューの にっこり目（∩）
    return f'<path d="M{x - w} {y} Q{x} {y - w * 1.3} {x + w} {y}" fill="none" stroke-width="{sw}"/>'

def wheel(x, y, r=8):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="#4A4038"/><circle cx="{x}" cy="{y}" r="{r * .42:.1f}" fill="#D9DDE3" stroke-width="2"/>'

def petals(cx, cy, n, R, rx, ry, fill, rot0=0):
    s = ''
    for i in range(n):
        a = rot0 + i * 360 / n
        x = cx + R * math.cos(math.radians(a)); y = cy + R * math.sin(math.radians(a))
        s += f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx}" ry="{ry}" transform="rotate({a + 90:.0f} {x:.1f} {y:.1f})" fill="{fill}"/>'
    return s

A = {}

# ---------------- どうぶつ ----------------
A['dog'] = (
    '<ellipse cx="22" cy="46" rx="11" ry="21" transform="rotate(18 22 46)" fill="#A0673D"/>'
    '<ellipse cx="78" cy="46" rx="11" ry="21" transform="rotate(-18 78 46)" fill="#A0673D"/>'
    '<ellipse cx="50" cy="52" rx="29" ry="30" fill="#EBC28E"/>'
    '<ellipse cx="50" cy="66" rx="15" ry="12" fill="#FFF1DC"/>'
    + eyes(39, 61, 47) + cheeks(32, 68, 59) +
    '<ellipse cx="50" cy="60" rx="5.5" ry="4" fill="' + O + '"/>'
    '<path d="M50 64 L50 68 M44 69 Q50 74 56 69" fill="none" stroke-width="2.4"/>'
    '<path d="M47 71 Q50 79 53 71" fill="#F07C8A" stroke-width="2"/>'
)
A['cat'] = (
    '<path d="M20 44 L22 12 L44 28 Z" fill="#F6B26B"/><path d="M80 44 L78 12 L56 28 Z" fill="#F6B26B"/>'
    '<path d="M25 34 L26 20 L37 28 Z" fill="#F7A1A8" stroke="none"/><path d="M75 34 L74 20 L63 28 Z" fill="#F7A1A8" stroke="none"/>'
    '<ellipse cx="50" cy="56" rx="32" ry="28" fill="#F6B26B"/>'
    '<path d="M44 30 L45 38 M50 29 L50 38 M56 30 L55 38" fill="none" stroke="#D9822B" stroke-width="3"/>'
    + eyes(38, 62, 52) + cheeks(30, 70, 63) +
    '<path d="M47 60 L53 60 L50 64 Z" fill="#F07C8A" stroke-width="2"/>'
    '<path d="M42 66 Q46 70 50 65 Q54 70 58 66" fill="none" stroke-width="2.4"/>'
    '<path d="M8 54 L24 57 M8 64 L24 62 M92 54 L76 57 M92 64 L76 62" fill="none" stroke-width="2"/>'
)
mane = ''.join(f'<circle cx="{50 + 31 * math.cos(math.radians(a)):.1f}" cy="{52 + 31 * math.sin(math.radians(a)):.1f}" r="11" fill="#D9822B"/>' for a in range(0, 360, 30))
A['lion'] = (
    mane + '<circle cx="50" cy="52" r="31" fill="#D9822B" stroke="none"/>'
    '<circle cx="31" cy="32" r="7" fill="#F6C343"/><circle cx="69" cy="32" r="7" fill="#F6C343"/>'
    '<circle cx="50" cy="54" r="23" fill="#F6C343"/>'
    + eyes(41, 59, 49) + cheeks(35, 65, 60, 3.5, 2.3) +
    '<ellipse cx="50" cy="64" rx="10" ry="7" fill="#FFF1DC"/>'
    '<path d="M46 59 L54 59 L50 63 Z" fill="' + O + '" stroke-width="2"/>'
    '<path d="M50 63 L50 66 M45 67 Q50 71 55 67" fill="none" stroke-width="2.2"/>'
)
A['panda'] = (
    '<circle cx="25" cy="27" r="11" fill="' + O + '"/><circle cx="75" cy="27" r="11" fill="' + O + '"/>'
    '<ellipse cx="50" cy="54" rx="33" ry="30" fill="#fff"/>'
    '<ellipse cx="37" cy="51" rx="8" ry="10" transform="rotate(30 37 51)" fill="' + O + '"/>'
    '<ellipse cx="63" cy="51" rx="8" ry="10" transform="rotate(-30 63 51)" fill="' + O + '"/>'
    '<circle cx="38" cy="50" r="2.6" fill="#fff" stroke="none"/><circle cx="62" cy="50" r="2.6" fill="#fff" stroke="none"/>'
    + cheeks(29, 71, 64) +
    '<ellipse cx="50" cy="62" rx="5" ry="3.5" fill="' + O + '"/>'
    '<path d="M44 68 Q47 72 50 67 Q53 72 56 68" fill="none" stroke-width="2.4"/>'
)
A['rabbit'] = (
    '<ellipse cx="37" cy="28" rx="9" ry="22" transform="rotate(-10 37 28)" fill="#fff"/>'
    '<ellipse cx="63" cy="28" rx="9" ry="22" transform="rotate(10 63 28)" fill="#fff"/>'
    '<ellipse cx="37" cy="30" rx="4" ry="15" transform="rotate(-10 37 30)" fill="#F7A1A8" stroke="none"/>'
    '<ellipse cx="63" cy="30" rx="4" ry="15" transform="rotate(10 63 30)" fill="#F7A1A8" stroke="none"/>'
    '<ellipse cx="50" cy="64" rx="30" ry="26" fill="#fff"/>'
    + eyes(39, 61, 60) + cheeks(31, 69, 70) +
    '<path d="M47 68 L53 68 L50 71 Z" fill="#F07C8A" stroke-width="2"/>'
    '<path d="M50 71 L50 74 M45 75 Q50 79 55 75" fill="none" stroke-width="2.2"/>'
)
A['monkey'] = (
    '<circle cx="19" cy="52" r="11" fill="#A0673D"/><circle cx="81" cy="52" r="11" fill="#A0673D"/>'
    '<circle cx="19" cy="52" r="6" fill="#F4CFA6" stroke="none"/><circle cx="81" cy="52" r="6" fill="#F4CFA6" stroke="none"/>'
    '<circle cx="50" cy="50" r="31" fill="#A0673D"/>'
    '<path d="M50 40 C44 28 26 32 29 48 C24 58 30 76 50 78 C70 76 76 58 71 48 C74 32 56 28 50 40 Z" fill="#F4CFA6"/>'
    + eyes(41, 59, 47) + cheeks(34, 66, 60, 3.5, 2.3) +
    '<path d="M47 57 L48 59 M53 57 L52 59" fill="none" stroke-width="2.2"/>'
    '<path d="M40 64 Q50 73 60 64" fill="none" stroke-width="2.6"/>'
)
A['cow'] = (
    '<path d="M28 26 Q22 14 28 10 Q30 18 36 22 Z" fill="#FFF1DC"/><path d="M72 26 Q78 14 72 10 Q70 18 64 22 Z" fill="#FFF1DC"/>'
    '<ellipse cx="16" cy="36" rx="11" ry="6" transform="rotate(20 16 36)" fill="#fff"/><ellipse cx="84" cy="36" rx="11" ry="6" transform="rotate(-20 84 36)" fill="#fff"/>'
    '<path d="M24 28 Q50 16 76 28 Q82 52 74 64 L26 64 Q18 52 24 28 Z" fill="#fff"/>'
    '<path d="M27 30 Q38 24 44 32 Q42 44 30 44 Q24 38 27 30 Z" fill="' + O + '" stroke="none"/>'
    '<path d="M70 40 Q78 42 76 52 Q68 54 66 46 Z" fill="' + O + '" stroke="none"/>'
    + eyes(40, 60, 44) +
    '<ellipse cx="50" cy="70" rx="25" ry="16" fill="#F7B6C2"/>'
    '<ellipse cx="41" cy="70" rx="3.5" ry="5" fill="' + O + '" stroke="none"/><ellipse cx="59" cy="70" rx="3.5" ry="5" fill="' + O + '" stroke="none"/>'
)
A['pig'] = (
    '<path d="M22 40 L20 16 L42 28 Z" fill="#F4A6BE"/><path d="M78 40 L80 16 L58 28 Z" fill="#F4A6BE"/>'
    '<ellipse cx="50" cy="54" rx="34" ry="30" fill="#F9C3D2"/>'
    + eyes(37, 63, 46) + cheeks(26, 74, 58) +
    '<ellipse cx="50" cy="62" rx="14" ry="10" fill="#F4A6BE"/>'
    '<ellipse cx="45" cy="62" rx="2.6" ry="4" fill="' + O + '" stroke="none"/><ellipse cx="55" cy="62" rx="2.6" ry="4" fill="' + O + '" stroke="none"/>'
    '<path d="M44 76 Q50 80 56 76" fill="none" stroke-width="2.4"/>'
)
A['chicken'] = (
    '<path d="M70 52 Q86 36 84 22 Q92 40 90 52 Q94 46 94 40 Q98 60 80 70 Z" fill="#fff"/>'
    '<path d="M20 30 Q20 14 34 14 Q48 14 48 32 Q50 46 70 48 Q84 54 80 72 Q74 88 50 88 Q24 88 22 66 Q22 52 26 44 Q20 38 20 30 Z" fill="#fff"/>'
    '<circle cx="27" cy="12" r="5.5" fill="#E8463A"/><circle cx="35" cy="9" r="6" fill="#E8463A"/><circle cx="43" cy="13" r="5" fill="#E8463A"/>'
    '<path d="M20 26 L8 31 L20 35 Z" fill="#F6A33A"/>'
    '<path d="M21 37 Q16 46 22 48 Q27 46 24 37 Z" fill="#E8463A" stroke-width="2.2"/>'
    + eye(31, 25) + '<ellipse cx="36" cy="33" rx="3.5" ry="2.3" fill="' + CHEEK + '" stroke="none"/>'
    '<path d="M42 62 Q54 76 66 62" fill="none" stroke-width="2.4"/>'
    '<path d="M44 88 L44 96 M40 96 L48 96 M58 88 L58 96 M54 96 L62 96" fill="none" stroke="#F6A33A" stroke-width="3"/>'
)
A['penguin'] = (
    '<ellipse cx="22" cy="60" rx="7" ry="18" transform="rotate(22 22 60)" fill="#34405E"/>'
    '<ellipse cx="78" cy="60" rx="7" ry="18" transform="rotate(-22 78 60)" fill="#34405E"/>'
    '<ellipse cx="38" cy="90" rx="10" ry="5" fill="#F6A33A"/><ellipse cx="62" cy="90" rx="10" ry="5" fill="#F6A33A"/>'
    '<path d="M50 8 C76 8 80 40 78 60 C76 80 66 88 50 88 C34 88 24 80 22 60 C20 40 24 8 50 8 Z" fill="#34405E"/>'
    '<path d="M50 30 C40 22 30 28 31 42 C30 60 34 82 50 82 C66 82 70 60 69 42 C70 28 60 22 50 30 Z" fill="#fff"/>'
    + eyes(41, 59, 40) + cheeks(36, 64, 49, 3.5, 2.3) +
    '<path d="M44 46 L56 46 L50 53 Z" fill="#F6A33A" stroke-width="2.2"/>'
)
BODY = 'M14 52 Q14 36 40 36 Q66 36 72 48 Q74 68 46 68 Q14 68 14 52 Z'
NECK = 'M54 46 L66 18 Q70 9 80 11 L88 18 L76 52 Z'
def quadruped(fill, mane, leg, extra='', hoof='#3B2A20'):
    legs = ''.join(f'<rect x="{x}" y="58" width="9" height="30" rx="3" fill="{leg}"/><rect x="{x}" y="85" width="9" height="6" rx="2" fill="{hoof}" stroke-width="2.4"/>' for x in (18, 31, 52, 64))
    return (
        f'<path d="M16 48 Q6 52 6 64" fill="none" stroke-width="3"/><path d="M6 60 Q0 70 5 76 Q11 70 8 60 Z" fill="{mane}" stroke-width="2.4"/>'
        + legs +
        f'<path d="{NECK}" fill="{fill}"/>'
        f'<ellipse cx="84" cy="27" rx="15" ry="9.5" transform="rotate(52 84 27)" fill="{fill}"/>'
        f'<path d="{BODY}" fill="{fill}"/>'
        + extra +
        f'<path d="M64 13 Q54 26 50 44 L57 44 Q60 28 72 14 Z" fill="{mane}" stroke-width="2.4"/>'
        f'<path d="M72 13 L71 2 L79 9 Z" fill="{fill}" stroke-width="2.4"/>'
        + eye(80, 21, 2.8) + f'<ellipse cx="84" cy="29" rx="3" ry="2" fill="{CHEEK}" stroke="none"/>'
        f'<circle cx="90" cy="37" r="1.3" fill="{O}" stroke="none"/>'
    )
zst = ''.join(f'<path d="M{x} 34 Q{x + 3} 52 {x - 2} 70" fill="none" stroke="{O}" stroke-width="4.5"/>' for x in (26, 37, 48, 59))
zst2 = '<path d="M58 40 L80 36 M62 30 L84 26 M66 21 L84 18" fill="none" stroke-width="4"/>'
A['zebra'] = quadruped('#fff', O, '#fff',
    f'<clipPath id="zb"><path d="{BODY}"/></clipPath><clipPath id="zn"><path d="{NECK}"/></clipPath>'
    f'<g clip-path="url(#zn)">{zst2}</g><g clip-path="url(#zb)">{zst}</g><path d="{BODY}" fill="none"/>'
    + ''.join(f'<path d="M{x} 74 L{x + 9} 74 M{x} 80 L{x + 9} 80" fill="none" stroke-width="2.6"/>' for x in (18, 31, 52, 64)))
A['horse'] = quadruped('#C98A52', '#6B4226', '#C98A52')
A['bear'] = (
    '<circle cx="24" cy="26" r="12" fill="#A0673D"/><circle cx="76" cy="26" r="12" fill="#A0673D"/>'
    '<circle cx="24" cy="26" r="6" fill="#E3B48A" stroke="none"/><circle cx="76" cy="26" r="6" fill="#E3B48A" stroke="none"/>'
    '<circle cx="50" cy="54" r="33" fill="#A0673D"/>'
    '<ellipse cx="50" cy="66" rx="16" ry="12" fill="#E3B48A"/>'
    + eyes(38, 62, 48) + cheeks(29, 71, 60) +
    '<ellipse cx="50" cy="60" rx="6" ry="4" fill="' + O + '"/>'
    '<path d="M50 64 L50 68 M44 69 Q50 74 56 69" fill="none" stroke-width="2.4"/>'
)
A['frog'] = (
    '<ellipse cx="50" cy="60" rx="38" ry="28" fill="#7CC657"/>'
    '<circle cx="30" cy="34" r="13" fill="#7CC657"/><circle cx="70" cy="34" r="13" fill="#7CC657"/>'
    '<path d="M18 40 Q30 46 42 40 M58 40 Q70 46 82 40" fill="none" stroke="#7CC657" stroke-width="6"/>'
    '<circle cx="30" cy="33" r="7.5" fill="#fff"/><circle cx="70" cy="33" r="7.5" fill="#fff"/>'
    + eyes(31, 69, 34, 4) + cheeks(24, 76, 60, 5, 3) +
    '<path d="M32 58 Q50 76 68 58" fill="none" stroke-width="2.8"/>'
    '<ellipse cx="30" cy="86" rx="10" ry="5" fill="#5DAE45"/><ellipse cx="70" cy="86" rx="10" ry="5" fill="#5DAE45"/>'
)
A['elephant'] = (
    '<rect x="30" y="62" width="11" height="26" rx="4" fill="#9FB3C8"/><rect x="48" y="62" width="11" height="26" rx="4" fill="#9FB3C8"/>'
    '<rect x="64" y="60" width="11" height="28" rx="4" fill="#9FB3C8"/>'
    '<path d="M86 52 Q94 56 92 64" fill="none" stroke-width="3"/>'
    '<ellipse cx="58" cy="54" rx="30" ry="22" fill="#9FB3C8"/>'
    '<path d="M18 40 Q10 56 14 70 Q16 80 10 84 Q8 88 14 88 Q24 84 24 70 Q24 58 30 52 Z" fill="#9FB3C8"/>'
    '<circle cx="30" cy="40" r="20" fill="#9FB3C8"/>'
    '<path d="M38 26 Q60 22 58 44 Q56 60 40 58 Q34 46 38 26 Z" fill="#B8C8DA"/>'
    + eye(24, 38, 3.2) + '<ellipse cx="20" cy="47" rx="4" ry="2.6" fill="' + CHEEK + '" stroke="none"/>'
    '<path d="M30 54 Q34 58 38 55" fill="none" stroke-width="2.2"/>'
)
A['giraffe'] = (
    '<rect x="30" y="66" width="7" height="26" rx="3" fill="#F6C343"/><rect x="42" y="66" width="7" height="26" rx="3" fill="#F6C343"/>'
    '<rect x="62" y="66" width="7" height="26" rx="3" fill="#F6C343"/><rect x="74" y="64" width="7" height="28" rx="3" fill="#F6C343"/>'
    '<path d="M82 58 Q90 62 88 72" fill="none"/>'
    '<path d="M26 56 Q26 46 40 46 L44 46 L42 22 L56 22 L58 46 L72 46 Q84 46 84 58 Q84 72 70 72 L38 72 Q26 72 26 56 Z" fill="#F6C343"/>'
    '<circle cx="36" cy="58" r="4.5" fill="#C9772E" stroke="none"/><circle cx="52" cy="62" r="5" fill="#C9772E" stroke="none"/>'
    '<circle cx="68" cy="56" r="4.5" fill="#C9772E" stroke="none"/><circle cx="50" cy="34" r="3.5" fill="#C9772E" stroke="none"/>'
    '<circle cx="60" cy="66" r="3" fill="#C9772E" stroke="none"/><circle cx="76" cy="64" r="3" fill="#C9772E" stroke="none"/>'
    '<path d="M44 14 L42 4 M56 14 L58 4" fill="none"/><circle cx="42" cy="4" r="3" fill="#C9772E"/><circle cx="58" cy="4" r="3" fill="#C9772E"/>'
    '<ellipse cx="50" cy="18" rx="14" ry="11" fill="#F6C343"/>'
    '<ellipse cx="50" cy="24" rx="9" ry="5.5" fill="#FBE3A0" stroke-width="2.2"/>'
    + eyes(44, 56, 15, 2.6) + cheeks(39, 61, 21, 2.8, 1.8)
)

# ---------------- のりもの ----------------
A['car'] = (
    '<path d="M30 44 L38 26 Q40 22 46 22 L62 22 Q68 22 70 26 L78 44 Z" fill="#E8463A"/>'
    '<path d="M38 42 L43 29 L53 29 L53 42 Z M58 42 L58 29 L65 29 L71 42 Z" fill="#CDE6F7" stroke-width="2.4"/>'
    '<path d="M10 64 Q8 46 22 44 L84 44 Q94 46 92 64 Z" fill="#E8463A"/>'
    '<rect x="84" y="50" width="7" height="5" rx="2" fill="#F6D04D" stroke-width="2"/>'
    '<path d="M48 50 L56 50" fill="none" stroke-width="2.4"/>'
    + wheel(28, 64, 10) + wheel(74, 64, 10)
)
A['bus'] = (
    '<rect x="6" y="26" width="88" height="44" rx="8" fill="#F6C343"/>'
    '<path d="M6 54 L94 54" fill="none" stroke="#4A8FD1" stroke-width="5"/>'
    + ''.join(f'<rect x="{x}" y="33" width="13" height="13" rx="2" fill="#CDE6F7" stroke-width="2.4"/>' for x in (12, 29, 46, 63))
    + '<rect x="80" y="33" width="9" height="30" rx="2" fill="#CDE6F7" stroke-width="2.4"/>'
    '<rect x="88" y="62" width="6" height="4" rx="1.5" fill="#fff" stroke-width="2"/>'
    + wheel(24, 70, 9) + wheel(70, 70, 9)
)
A['firetruck'] = (
    '<rect x="8" y="22" width="56" height="6" rx="2" fill="#E6E9EE" stroke-width="2.4"/>'
    + ''.join(f'<path d="M{x} 22 L{x} 28" fill="none" stroke-width="2"/>' for x in range(16, 62, 8)) +
    '<path d="M64 34 L64 26 Q64 22 70 22 L80 22 Q86 22 90 32 L94 44 L94 68 L64 68 Z" fill="#E8463A"/>'
    '<rect x="64" y="17" width="8" height="5" rx="2" fill="#4A8FD1" stroke-width="2"/>'
    '<path d="M70 28 L80 28 Q84 28 86 36 L88 42 L70 42 Z" fill="#CDE6F7" stroke-width="2.4"/>'
    '<rect x="6" y="32" width="58" height="36" rx="4" fill="#E8463A"/>'
    '<path d="M6 54 L94 54" fill="none" stroke="#fff" stroke-width="4"/>'
    '<rect x="12" y="37" width="20" height="12" rx="2" fill="#B8322A" stroke-width="2"/><rect x="38" y="37" width="20" height="12" rx="2" fill="#B8322A" stroke-width="2"/>'
    + wheel(22, 68, 9) + wheel(78, 68, 9)
)
A['ambulance'] = (
    '<rect x="30" y="16" width="10" height="7" rx="3" fill="#E8463A" stroke-width="2.4"/>'
    '<path d="M8 26 Q8 22 14 22 L64 22 Q72 22 78 30 L90 44 Q94 48 94 54 L94 68 L8 68 Z" fill="#fff"/>'
    '<path d="M66 28 Q72 28 76 34 L84 44 L66 44 Z" fill="#CDE6F7" stroke-width="2.4"/>'
    '<path d="M8 56 L94 56" fill="none" stroke="#E8463A" stroke-width="5"/>'
    '<path d="M28 30 L36 30 L36 36 L42 36 L42 44 L36 44 L36 50 L28 50 L28 44 L22 44 L22 36 L28 36 Z" fill="#E8463A" stroke-width="2.2"/>'
    + wheel(24, 68, 9) + wheel(76, 68, 9)
)
A['police'] = (
    '<rect x="44" y="12" width="14" height="7" rx="3" fill="#E8463A" stroke-width="2.4"/>'
    '<path d="M28 44 L36 26 Q38 20 44 20 L60 20 Q66 20 68 26 L76 44 Z" fill="#fff"/>'
    '<path d="M36 42 L41 28 L51 28 L51 42 Z M56 42 L56 28 L63 28 L69 42 Z" fill="#CDE6F7" stroke-width="2.4"/>'
    '<path d="M8 66 Q6 46 20 44 L84 44 Q94 46 92 66 Z" fill="#fff"/>'
    '<path d="M7 56 L93 56 L92 66 L8 66 Z" fill="#3B3F4A"/>'
    '<path d="M44 46 L56 46" fill="none" stroke-width="2.4"/>'
    + wheel(26, 66, 10) + wheel(74, 66, 10)
)
A['train'] = (
    '<path d="M40 24 L48 12 L56 24 M44 12 L52 12" fill="none" stroke-width="2.4"/>'
    '<rect x="6" y="24" width="88" height="46" rx="8" fill="#7CC657"/>'
    '<path d="M6 52 L94 52" fill="none" stroke="#F6E7B8" stroke-width="6"/>'
    + ''.join(f'<rect x="{x}" y="31" width="13" height="13" rx="2" fill="#CDE6F7" stroke-width="2.4"/>' for x in (24, 43, 62))
    + '<rect x="10" y="31" width="9" height="29" rx="2" fill="#CDE6F7" stroke-width="2.4"/><rect x="81" y="31" width="9" height="29" rx="2" fill="#CDE6F7" stroke-width="2.4"/>'
    '<path d="M4 80 L96 80" fill="none" stroke-width="3"/>'
    + wheel(22, 72, 7) + wheel(36, 72, 7) + wheel(64, 72, 7) + wheel(78, 72, 7)
)
A['shinkansen'] = (
    '<path d="M4 34 Q4 28 10 28 L48 28 Q76 28 92 50 Q96 58 88 62 L4 62 Z" fill="#fff"/>'
    '<path d="M4 54 L90 54" fill="none" stroke="#3A6FC4" stroke-width="5"/>'
    '<path d="M60 32 Q72 34 80 44 L66 44 Z" fill="#34405E" stroke-width="2.4"/>'
    + ''.join(f'<rect x="{x}" y="36" width="8" height="8" rx="2" fill="#CDE6F7" stroke-width="2.2"/>' for x in (10, 22, 34, 46))
    + '<path d="M4 72 L96 72" fill="none" stroke-width="3"/>'
    '<path d="M4 62 L88 62" fill="none"/>'
    + wheel(16, 64, 6) + wheel(30, 64, 6) + wheel(60, 64, 6) + wheel(74, 64, 6)
)
A['plane'] = (
    '<path d="M16 30 L24 30 L36 46 L18 48 Z" fill="#4A8FD1"/>'
    '<path d="M44 52 L70 80 L80 80 L66 52 Z" fill="#4A8FD1"/>'
    '<path d="M10 50 Q8 40 18 40 L76 40 Q94 42 94 50 Q94 58 76 60 L18 60 Q10 60 10 50 Z" fill="#fff"/>'
    '<path d="M80 43 Q88 44 90 48 L82 48 Z" fill="#34405E" stroke-width="2"/>'
    + ''.join(f'<circle cx="{x}" cy="48" r="2.6" fill="#CDE6F7" stroke-width="2"/>' for x in (30, 40, 50, 60, 70))
    + '<path d="M44 48 L58 24 L68 24 L62 48 Z" fill="#4A8FD1"/>'
)
A['heli'] = (
    '<path d="M14 18 L86 18" fill="none" stroke-width="4"/><path d="M50 18 L50 28" fill="none" stroke-width="3"/>'
    '<path d="M54 50 L88 44 L88 52 L56 60 Z" fill="#F6C343"/>'
    '<path d="M84 34 L92 34 L92 50 L84 50 Z" fill="#F6C343" stroke-width="2.4"/>'
    '<ellipse cx="44" cy="50" rx="26" ry="22" fill="#F6C343"/>'
    '<path d="M24 48 Q24 32 40 30 L44 30 L44 50 Z" fill="#CDE6F7" stroke-width="2.4"/>'
    '<path d="M32 72 L30 82 M56 72 L58 82" fill="none"/>'
    '<path d="M18 82 L72 82" fill="none" stroke-width="4"/>'
)
A['rocket'] = (
    '<path d="M42 78 Q50 100 58 78 Z" fill="#F6A33A"/><path d="M46 78 Q50 92 54 78 Z" fill="#F6D04D" stroke="none"/>'
    '<path d="M34 58 L20 72 L22 80 L36 74 Z" fill="#E8463A"/><path d="M66 58 L80 72 L78 80 L64 74 Z" fill="#E8463A"/>'
    '<path d="M50 6 Q70 20 68 50 L66 78 L34 78 L32 50 Q30 20 50 6 Z" fill="#fff"/>'
    '<path d="M50 6 Q62 14 66 26 L34 26 Q38 14 50 6 Z" fill="#E8463A"/>'
    '<circle cx="50" cy="44" r="9" fill="#CDE6F7" stroke-width="3"/>'
    '<path d="M46 40 Q48 38 51 39" fill="none" stroke="#fff" stroke-width="2"/>'
    '<path d="M50 62 L50 78" fill="none" stroke-width="2.4"/>'
)
A['bike'] = (
    '<circle cx="24" cy="62" r="17" fill="none" stroke-width="4"/><circle cx="76" cy="62" r="17" fill="none" stroke-width="4"/>'
    '<circle cx="24" cy="62" r="3" fill="' + O + '"/><circle cx="76" cy="62" r="3" fill="' + O + '"/>'
    '<path d="M24 62 L40 36 L68 36 L50 62 Z M40 36 L36 26 M68 36 L76 62 M68 36 L64 22" fill="none" stroke="#2F8FD8" stroke-width="4"/>'
    '<path d="M28 26 L42 26" fill="none" stroke-width="5"/><path d="M58 22 L70 22" fill="none" stroke-width="4"/>'
    '<circle cx="50" cy="62" r="4" fill="#fff" stroke-width="2.4"/>'
)
A['tractor'] = (
    '<path d="M70 14 L70 34" fill="none" stroke-width="4"/>'
    '<rect x="26" y="18" width="30" height="30" rx="3" fill="#CDE6F7"/>'
    '<path d="M24 16 L58 16 L58 20 L24 20 Z" fill="#7CC657" stroke-width="2.4"/>'
    '<path d="M24 20 L24 66 L90 66 L90 46 Q90 38 82 38 L58 38 L58 20" fill="#7CC657"/>'
    '<rect x="62" y="44" width="22" height="4" rx="2" fill="#4E9E45" stroke="none"/>'
    '<rect x="62" y="52" width="22" height="4" rx="2" fill="#4E9E45" stroke="none"/>'
    '<circle cx="34" cy="66" r="20" fill="#4A4038"/><circle cx="34" cy="66" r="9" fill="#F6C343" stroke-width="2.4"/>'
    '<circle cx="78" cy="74" r="12" fill="#4A4038"/><circle cx="78" cy="74" r="5" fill="#F6C343" stroke-width="2.2"/>'
)
A['ship'] = (
    '<rect x="44" y="18" width="12" height="18" rx="2" fill="#E8463A"/><path d="M44 24 L56 24" fill="none" stroke="#fff" stroke-width="3"/>'
    '<rect x="28" y="34" width="44" height="18" rx="3" fill="#fff"/>'
    + ''.join(f'<circle cx="{x}" cy="43" r="3" fill="#CDE6F7" stroke-width="2"/>' for x in (38, 50, 62)) +
    '<path d="M8 52 L92 52 L82 74 L18 74 Z" fill="#2F6FB8"/>'
    '<path d="M10 56 L90 56" fill="none" stroke="#fff" stroke-width="3"/>'
    '<path d="M4 80 Q12 74 20 80 Q28 86 36 80 Q44 74 52 80 Q60 86 68 80 Q76 74 84 80 Q92 86 96 80" fill="none" stroke="#4AA8E0" stroke-width="4"/>'
)
A['truck'] = (
    '<rect x="6" y="20" width="58" height="44" rx="4" fill="#fff"/>'
    '<path d="M6 54 L64 54" fill="none" stroke="#F6A33A" stroke-width="5"/>'
    '<path d="M64 30 L80 30 Q86 30 90 40 L94 48 L94 66 L64 66 Z" fill="#4A8FD1"/>'
    '<path d="M70 36 L80 36 Q84 36 86 42 L88 46 L70 46 Z" fill="#CDE6F7" stroke-width="2.4"/>'
    '<rect x="88" y="56" width="6" height="5" rx="2" fill="#F6D04D" stroke-width="2"/>'
    + wheel(22, 66, 9) + wheel(48, 66, 9) + wheel(80, 66, 9)
)

# ---------------- たべもの ----------------
A['apple'] = (
    '<path d="M50 24 Q48 14 54 8" fill="none" stroke="#7A4A2A" stroke-width="4"/>'
    '<path d="M52 18 Q64 6 76 14 Q66 26 52 18 Z" fill="#6DBE5A"/>'
    '<path d="M50 28 C36 18 12 24 14 52 C16 76 34 92 50 84 C66 92 84 76 86 52 C88 24 64 18 50 28 Z" fill="#E8463A"/>'
    '<ellipse cx="30" cy="44" rx="5" ry="9" transform="rotate(25 30 44)" fill="#fff" stroke="none" opacity=".7"/>'
)
A['banana'] = (
    '<path d="M70 14 L76 10 L80 16 L74 20 Z" fill="#6B4A2A" stroke-width="2.4"/>'
    '<path d="M74 18 Q90 40 76 64 Q60 88 26 86 Q14 84 18 78 Q48 76 62 56 Q74 38 70 20 Z" fill="#F6D04D"/>'
    '<path d="M70 26 Q78 46 64 66 Q52 80 30 82" fill="none" stroke="#E0B030" stroke-width="2.4"/>'
    '<path d="M18 78 L12 80 L16 86 L22 84" fill="#6B4A2A" stroke-width="2.2"/>'
)
seeds = ''.join(f'<ellipse cx="{x}" cy="{y}" rx="1.6" ry="2.4" fill="#FFE27A" stroke="none"/>' for x, y in [(36, 40), (50, 38), (64, 40), (30, 54), (44, 52), (58, 52), (70, 54), (38, 66), (52, 66), (64, 64), (46, 78), (56, 76)])
A['strawberry'] = (
    '<path d="M50 26 C30 20 12 30 16 50 C20 70 40 90 50 92 C60 90 80 70 84 50 C88 30 70 20 50 26 Z" fill="#E8463A"/>'
    + seeds +
    '<path d="M50 30 L36 22 L44 20 L38 12 L50 18 L62 12 L56 20 L64 22 Z" fill="#6DBE5A"/>'
    '<path d="M50 18 L50 8" fill="none" stroke="#4E9E45" stroke-width="3"/>'
)
A['watermelon'] = (
    '<path d="M6 34 L94 34 A44 44 0 0 1 6 34 Z" fill="#4E9E45"/>'
    '<path d="M12 34 L88 34 A38 38 0 0 1 12 34 Z" fill="#FFF8E8" stroke="none"/>'
    '<path d="M15 34 L85 34 A35 35 0 0 1 15 34 Z" fill="#F0525B" stroke="none"/>'
    '<path d="M6 34 L94 34" fill="none"/>'
    '<path d="M10 48 Q14 46 16 50 M84 50 Q86 46 90 48" fill="none" stroke="#2F7A35" stroke-width="2"/>'
    + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="2" ry="3" fill="{O}" stroke="none"/>' for x, y in [(30, 44), (44, 48), (58, 48), (72, 44), (38, 58), (52, 62), (64, 58)])
)
gr = [(38, 34), (52, 34), (66, 34), (31, 47), (45, 47), (59, 47), (73, 47), (38, 60), (52, 60), (66, 60), (45, 73), (59, 73), (52, 86)]
A['grapes'] = (
    '<path d="M52 22 Q50 12 56 6" fill="none" stroke="#7A4A2A" stroke-width="4"/>'
    '<path d="M56 16 Q70 6 82 14 Q74 26 56 16 Z" fill="#6DBE5A"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="8" fill="#8E5CC4"/><circle cx="{x - 2.5}" cy="{y - 2.5}" r="2" fill="#fff" stroke="none" opacity=".6"/>' for x, y in gr)
)
A['onigiri'] = (
    '<path d="M50 10 C58 10 92 62 88 76 C86 86 76 88 50 88 C24 88 14 86 12 76 C8 62 42 10 50 10 Z" fill="#fff"/>'
    '<path d="M36 62 L64 62 L64 88 L36 88 Z" fill="#2E3B33"/>'
    '<path d="M38 66 L62 66" fill="none" stroke="#4E5F52" stroke-width="2" />'
    '<circle cx="40" cy="36" r="1.4" fill="#EDE6D6" stroke="none"/><circle cx="62" cy="46" r="1.4" fill="#EDE6D6" stroke="none"/><circle cx="28" cy="70" r="1.4" fill="#EDE6D6" stroke="none"/>'
)
A['bread'] = (
    '<path d="M18 88 L18 46 Q8 42 10 30 Q14 14 34 18 Q40 10 50 12 Q60 10 66 18 Q86 14 90 30 Q92 42 82 46 L82 88 Z" fill="#C98A44"/>'
    '<path d="M25 82 L25 42 Q17 38 18 31 Q22 22 36 26 Q42 18 50 20 Q58 18 64 26 Q78 22 82 31 Q83 38 75 42 L75 82 Z" fill="#FFF1D6" stroke="none"/>'
    '<path d="M18 88 L82 88" fill="none"/>'
)
A['cake'] = (
    '<path d="M12 46 L74 30 L90 48 L90 82 L12 82 Z" fill="#FFF6E6"/>'
    '<path d="M12 46 L74 30 L90 48 Z" fill="#fff"/>'
    '<path d="M12 46 L90 48" fill="none"/>'
    '<path d="M12 62 L90 62" fill="none" stroke="#F0A0B0" stroke-width="4"/>'
    '<circle cx="22" cy="62" r="3" fill="#E8463A" stroke="none"/><circle cx="40" cy="62" r="3" fill="#E8463A" stroke="none"/><circle cx="58" cy="62" r="3" fill="#E8463A" stroke="none"/><circle cx="76" cy="62" r="3" fill="#E8463A" stroke="none"/>'
    '<path d="M12 82 L90 82" fill="none"/>'
    '<path d="M54 36 Q58 28 66 30 Q70 22 76 30 Q80 36 74 40 Z" fill="#fff" stroke-width="2.4"/>'
    '<path d="M64 32 C58 22 66 12 70 14 C76 12 80 22 72 32 Z" fill="#E8463A" stroke-width="2.4"/>'
    '<path d="M70 14 L68 8 M70 14 L74 9" fill="none" stroke="#4E9E45" stroke-width="2.6"/>'
)
A['icecream'] = (
    '<path d="M32 52 L50 94 L68 52 Z" fill="#E7AE62"/>'
    '<path d="M38 60 L60 72 M36 54 L64 64 M42 76 L56 64 M46 84 L62 58" fill="none" stroke="#B9783A" stroke-width="2"/>'
    '<path d="M26 52 Q22 44 32 42 L68 42 Q78 44 74 52 Z" fill="#FFFDF6"/>'
    '<path d="M32 42 Q28 32 40 30 L60 30 Q72 32 68 42 Z" fill="#FFFDF6"/>'
    '<path d="M40 30 Q38 20 50 16 Q60 18 60 30 Z" fill="#FFFDF6"/>'
    '<path d="M50 16 Q50 8 56 6" fill="none" stroke-width="3"/>'
)
spr = [(36, 30, '#E8463A'), (60, 28, '#4A8FD1'), (70, 46, '#F6D04D'), (66, 66, '#6DBE5A'), (36, 70, '#4A8FD1'), (26, 48, '#6DBE5A'), (48, 24, '#F6D04D'), (52, 76, '#E8463A')]
A['donut'] = (
    '<circle cx="50" cy="50" r="40" fill="#D9A15E"/>'
    '<path d="M50 14 Q60 12 66 18 Q78 18 80 30 Q90 38 84 50 Q88 64 78 70 Q74 82 62 82 Q54 90 44 84 Q30 86 26 76 Q14 72 16 60 Q8 50 16 40 Q16 26 28 24 Q36 12 50 14 Z" fill="#F7A6C1"/>'
    '<circle cx="50" cy="50" r="13" fill="#fff"/>'
    + ''.join(f'<rect x="{x - 3}" y="{y - 1.2}" width="6" height="2.4" rx="1.2" transform="rotate({(x * 7) % 180} {x} {y})" fill="{c}" stroke="none"/>' for x, y, c in spr)
)
A['carrot'] = (
    '<path d="M66 30 Q60 10 66 4 Q72 14 72 26 Z" fill="#6DBE5A"/><path d="M70 30 Q78 10 90 10 Q86 24 74 34 Z" fill="#6DBE5A"/><path d="M72 32 Q88 26 96 34 Q84 40 74 38 Z" fill="#6DBE5A"/>'
    '<path d="M60 28 Q72 26 74 40 L22 92 Q14 94 14 86 Z" fill="#F58A2E"/>'
    '<path d="M44 46 L50 50 M34 62 L42 66 M28 76 L34 78 M54 40 L58 42" fill="none" stroke="#C9601C" stroke-width="2.4"/>'
)
A['pizza'] = (
    '<path d="M12 22 Q50 6 88 22 L50 94 Z" fill="#F6D04D"/>'
    '<path d="M12 22 Q50 6 88 22 L84 30 Q50 16 16 30 Z" fill="#D9934A"/>'
    '<circle cx="40" cy="40" r="7" fill="#D8433A"/><circle cx="62" cy="42" r="7" fill="#D8433A"/><circle cx="50" cy="62" r="6" fill="#D8433A"/>'
    '<path d="M54 54 Q58 52 60 56 M34 54 Q38 52 40 56" fill="none" stroke="#4E9E45" stroke-width="3"/>'
)
A['peach'] = (
    '<path d="M48 22 Q34 10 22 16 Q30 30 48 24 Z" fill="#6DBE5A"/><path d="M52 22 Q62 8 76 12 Q70 28 52 24 Z" fill="#6DBE5A"/>'
    '<path d="M50 24 C26 20 12 40 16 60 C20 80 38 90 50 90 C62 90 80 80 84 60 C88 40 74 20 50 24 Z" fill="#FBB4A5"/>'
    '<path d="M50 24 C60 40 62 66 50 90" fill="none" stroke="#E98A88" stroke-width="2.6"/>'
    '<ellipse cx="32" cy="54" rx="7" ry="12" transform="rotate(20 32 54)" fill="#FFD3C2" stroke="none"/>'
)
kern = ''.join(f'<path d="M{x} 14 L{x} 80" fill="none" stroke="#E0B030" stroke-width="2"/>' for x in (42, 50, 58))
kern += ''.join(f'<path d="M36 {y} L64 {y}" fill="none" stroke="#E0B030" stroke-width="2"/>' for y in range(22, 82, 8))
A['corn'] = (
    '<clipPath id="cb"><path d="M50 8 C66 8 66 40 64 64 L36 64 C34 40 34 8 50 8 Z M36 60 L64 60 L62 84 L38 84 Z"/></clipPath>'
    '<path d="M50 8 C66 8 66 40 64 64 L62 84 L38 84 L36 64 C34 40 34 8 50 8 Z" fill="#F6D04D"/>'
    '<g clip-path="url(#cb)">' + kern + '</g>'
    '<path d="M50 8 C66 8 66 40 64 64 L62 84 L38 84 L36 64 C34 40 34 8 50 8 Z" fill="none"/>'
    '<path d="M50 94 Q20 80 24 40 Q34 56 42 82 Z" fill="#6DBE5A"/><path d="M50 94 Q80 80 76 40 Q66 56 58 82 Z" fill="#6DBE5A"/>'
    '<path d="M50 94 L44 82 L56 82 Z" fill="#4E9E45"/>'
)

# ---------------- うみ ----------------
A['fish'] = (
    '<path d="M74 50 L94 30 L92 70 Z" fill="#4A8FD1"/>'
    '<path d="M44 30 Q52 18 64 32 Z" fill="#4A8FD1"/>'
    '<path d="M8 50 Q24 26 50 26 Q72 26 80 50 Q72 74 50 74 Q24 74 8 50 Z" fill="#7DB8EC"/>'
    '<path d="M34 34 Q28 50 34 66" fill="none" stroke-width="2.4"/>'
    '<path d="M18 58 Q40 70 70 56" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>'
    + eye(24, 45, 3.4) + '<path d="M10 54 Q14 56 16 52" fill="none" stroke-width="2.2"/>'
)
A['octopus'] = (
    ''.join(f'<path d="M{x} 56 Q{x + d * 6} 76 {x + d * 12} 82 Q{x + d * 16} 86 {x + d * 10} 90 Q{x - d * 2} 86 {x - d * 4} 70 Z" fill="#F0525B"/>' for x, d in [(22, -1), (36, -1), (64, 1), (78, 1)]) +
    '<path d="M18 52 Q14 6 50 8 Q86 6 82 52 Q82 66 50 66 Q18 66 18 52 Z" fill="#F0525B"/>'
    '<ellipse cx="34" cy="24" rx="6" ry="9" transform="rotate(30 34 24)" fill="#fff" stroke="none" opacity=".45"/>'
    + eyes(38, 62, 42, 3.6) + cheeks(30, 70, 52) +
    '<ellipse cx="50" cy="54" rx="6" ry="5" fill="#F0525B"/><ellipse cx="50" cy="54" rx="2.6" ry="2" fill="' + O + '" stroke="none"/>'
)
A['crab'] = (
    ''.join(f'<path d="M{24 if s < 0 else 76} {y} L{8 if s < 0 else 92} {y + 10}" fill="none" stroke-width="3.5"/>' for s in (-1, 1) for y in (58, 66, 74)) +
    '<path d="M30 46 L22 30 M70 46 L78 30" fill="none" stroke-width="3.5"/>'
    '<path d="M22 32 C6 30 6 10 18 8 L22 18 L28 8 C36 12 34 30 22 32 Z" fill="#E8463A"/>'
    '<path d="M78 32 C94 30 94 10 82 8 L78 18 L72 8 C64 12 66 30 78 32 Z" fill="#E8463A"/>'
    '<path d="M40 44 L40 34 M60 44 L60 34" fill="none"/>'
    '<ellipse cx="50" cy="62" rx="30" ry="20" fill="#E8463A"/>'
    '<circle cx="40" cy="32" r="5" fill="#fff"/><circle cx="60" cy="32" r="5" fill="#fff"/>'
    + eyes(40, 60, 32, 2.6) + cheeks(34, 66, 62) + smile(50, 64, 5)
)
A['dolphin'] = (
    '<path d="M78 64 L94 56 L92 76 Z" fill="#6E9CC8"/>'
    '<path d="M48 26 Q56 10 66 14 Q60 22 62 30 Z" fill="#6E9CC8"/>'
    '<path d="M6 46 Q8 40 18 40 Q34 24 58 28 Q80 34 84 66 Q76 52 60 50 Q44 52 28 56 Q14 58 14 52 Q8 52 6 46 Z" fill="#7FAEDB"/>'
    '<path d="M18 52 Q36 54 56 46 Q72 44 80 56" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>'
    '<path d="M46 50 Q50 60 44 66 Q40 58 40 52 Z" fill="#6E9CC8" stroke-width="2.4"/>'
    + eye(26, 39, 3) + '<path d="M8 47 Q12 50 18 47" fill="none" stroke-width="2.2"/>'
    '<ellipse cx="32" cy="46" rx="3.5" ry="2.2" fill="' + CHEEK + '" stroke="none"/>'
)
A['whale'] = (
    '<path d="M50 24 Q46 12 38 14 M50 24 Q54 12 62 14 M50 24 L50 10" fill="none" stroke="#4AA8E0" stroke-width="3.5"/>'
    '<path d="M76 56 Q86 40 94 30 Q96 44 90 50 Q98 52 94 62 Q86 62 80 66 Z" fill="#3F7FC0"/>'
    '<path d="M8 62 Q6 30 42 28 Q74 28 84 62 Q84 82 50 84 Q12 84 8 62 Z" fill="#3F7FC0"/>'
    '<path d="M10 66 Q40 72 82 66 Q78 82 50 82 Q16 82 10 66 Z" fill="#CDE6F7"/>'
    '<path d="M22 72 L74 72 M28 77 L68 77" fill="none" stroke="#9CC4E6" stroke-width="2"/>'
    + eye(26, 52, 3.4) + '<ellipse cx="34" cy="60" rx="4" ry="2.4" fill="' + CHEEK + '" stroke="none"/>'
    '<path d="M44 58 Q52 64 50 72 Q44 68 42 62 Z" fill="#3F7FC0" stroke-width="2.4"/>'
)
A['shark'] = (
    '<path d="M76 50 L94 26 L90 52 L94 76 Z" fill="#8C9BAB"/>'
    '<path d="M38 34 L52 10 L60 34 Z" fill="#8C9BAB"/>'
    '<path d="M4 54 Q12 32 42 30 Q72 30 82 50 Q72 70 42 70 Q12 70 4 54 Z" fill="#9FB0C2"/>'
    '<path d="M8 56 Q30 72 60 66 Q76 62 80 54 Q72 70 42 70 Q14 70 8 56 Z" fill="#fff" stroke="none"/>'
    '<path d="M4 54 Q12 32 42 30 Q72 30 82 50 Q72 70 42 70 Q12 70 4 54 Z" fill="none"/>'
    '<path d="M38 66 L48 82 L50 66 Z" fill="#8C9BAB" stroke-width="2.4"/>'
    + eye(20, 46, 3) +
    '<path d="M8 58 Q16 62 24 58" fill="none" stroke-width="2.2"/><path d="M10 59 L12 62 L14 60 L16 62 L18 60 L20 62 L22 59" fill="#fff" stroke-width="1.4"/>'
    '<path d="M32 46 Q30 52 32 58 M37 46 Q35 52 37 58" fill="none" stroke-width="2"/>'
)
A['turtle'] = (
    '<ellipse cx="26" cy="74" rx="9" ry="7" fill="#9ED36F"/><ellipse cx="72" cy="74" rx="9" ry="7" fill="#9ED36F"/>'
    '<path d="M84 66 L94 68 L86 72 Z" fill="#9ED36F" stroke-width="2.4"/>'
    '<ellipse cx="14" cy="56" rx="12" ry="11" fill="#9ED36F"/>'
    + eye(12, 53, 2.8) + '<path d="M6 60 Q9 62 12 60" fill="none" stroke-width="2"/>'
    '<ellipse cx="18" cy="60" rx="3" ry="1.8" fill="' + CHEEK + '" stroke="none"/>'
    '<path d="M22 70 Q20 30 52 28 Q84 30 86 70 Z" fill="#4E9E45"/>'
    '<path d="M44 40 L60 40 L66 52 L60 64 L44 64 L38 52 Z" fill="#7CC657" stroke-width="2.4"/>'
    '<path d="M44 40 L36 32 M60 40 L66 32 M66 52 L80 52 M38 52 L26 54 M44 64 L40 70 M60 64 L64 70" fill="none" stroke-width="2.4"/>'
    '<path d="M18 70 L90 70" fill="none" stroke="' + O + '" stroke-width="3"/><path d="M20 70 Q54 80 88 70" fill="#C9E08A" stroke-width="2.4"/>'
)
A['squid'] = (
    ''.join(f'<path d="M{x} 62 Q{x + o} 80 {x + o * 1.4} 92" fill="none" stroke="{O}" stroke-width="7"/><path d="M{x} 62 Q{x + o} 80 {x + o * 1.4} 92" fill="none" stroke="#F7E3EA" stroke-width="3.2"/>' for x, o in [(34, -6), (42, -2), (50, 0), (58, 2), (66, 6)]) +
    '<path d="M50 4 L74 34 L64 34 L64 60 Q64 66 50 66 Q36 66 36 60 L36 34 L26 34 Z" fill="#F7E3EA"/>'
    '<path d="M36 34 L64 34" fill="none" stroke-width="2.4"/>'
    + eyes(43, 57, 48, 3.2) + cheeks(39, 61, 56, 3.2, 2) +
    '<path d="M47 58 Q50 61 53 58" fill="none" stroke-width="2.2"/>'
)
A['tropical'] = (
    '<path d="M74 50 L92 34 L90 66 Z" fill="#4A8FD1"/>'
    '<path d="M30 30 Q50 2 66 32 Z" fill="#F6D04D"/><path d="M30 70 Q50 98 66 68 Z" fill="#F6D04D"/>'
    '<clipPath id="tf"><path d="M10 50 Q24 24 50 24 Q74 26 80 50 Q74 74 50 76 Q24 76 10 50 Z"/></clipPath>'
    '<path d="M10 50 Q24 24 50 24 Q74 26 80 50 Q74 74 50 76 Q24 76 10 50 Z" fill="#F6D04D"/>'
    '<g clip-path="url(#tf)"><path d="M36 20 Q30 50 36 80 M58 20 Q52 50 58 80" fill="none" stroke="#3F7FC0" stroke-width="9"/></g>'
    '<path d="M10 50 Q24 24 50 24 Q74 26 80 50 Q74 74 50 76 Q24 76 10 50 Z" fill="none"/>'
    + eye(24, 46, 3.2) + '<path d="M11 54 Q14 56 17 53" fill="none" stroke-width="2.2"/>'
)
spikes = ''.join(f'<path d="M{50 + 30 * math.cos(math.radians(a)):.1f} {50 + 30 * math.sin(math.radians(a)):.1f} L{50 + 40 * math.cos(math.radians(a)):.1f} {50 + 40 * math.sin(math.radians(a)):.1f}" fill="none" stroke-width="3"/>' for a in range(-150, 160, 30) if not (-20 < a < 20))
A['puffer'] = (
    spikes +
    '<path d="M80 50 L94 40 L94 60 Z" fill="#F2B84B"/>'
    '<circle cx="50" cy="50" r="33" fill="#F6D97A"/>'
    '<path d="M22 58 Q50 86 78 58 Q74 80 50 83 Q26 80 22 58 Z" fill="#FFF6DA" stroke="none"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="2.2" fill="#C9963A" stroke="none"/>' for x, y in [(42, 28), (56, 26), (66, 36), (36, 38), (52, 38)]) +
    '<path d="M60 52 Q72 46 74 58 Q66 62 60 52 Z" fill="#F2B84B" stroke-width="2.4"/>'
    + eyes(32, 48, 48, 3.6) + cheeks(26, 52, 58, 3.5, 2.2) +
    '<circle cx="22" cy="58" r="3.8" fill="#F07C8A" stroke-width="2.2"/>'
)
seg = ''.join(f'<path d="M{50 + 30 * math.cos(math.radians(a)):.1f} {50 + 30 * math.sin(math.radians(a)):.1f} L{50 + 14 * math.cos(math.radians(a)):.1f} {50 + 14 * math.sin(math.radians(a)):.1f}" fill="none" stroke-width="2.2"/>' for a in (-40, 0, 40, 80))
A['shrimp'] = (
    '<path d="M24 30 Q30 10 60 6 M26 34 Q20 18 40 8" fill="none" stroke-width="2.2"/>'
    '<path d="M30 78 L18 92 L32 90 L40 96 L42 82 Z" fill="#F58A5E"/>'
    '<path d="M20 36 Q40 18 66 26 Q86 36 84 58 Q80 80 56 84 Q42 86 36 80 L44 70 Q56 72 64 62 Q70 50 62 42 Q48 34 30 46 Z" fill="#F58A5E"/>'
    + '<path d="M70 29 L60 40 M82 46 L66 50 M80 68 L64 62 M62 82 L54 70" fill="none" stroke="#C9603C" stroke-width="2.4"/>'
    + eye(30, 38, 3)
)
A['shell'] = (
    '<path d="M40 82 L36 92 L64 92 L60 82 Z" fill="#F7C9B0"/>'
    '<path d="M50 84 L12 54 Q8 18 50 10 Q92 18 88 54 Z" fill="#FAD6C4"/>'
    + ''.join(f'<path d="M50 84 L{x} {y}" fill="none" stroke="#E79C86" stroke-width="2.6"/>' for x, y in [(18, 40), (28, 22), (40, 13), (50, 11), (60, 13), (72, 22), (82, 40)])
    + '<path d="M50 84 L12 54 Q8 18 50 10 Q92 18 88 54 Z" fill="none"/>'
)

# ---------------- しぜん・むし ----------------
A['butterfly'] = (
    '<path d="M48 30 Q20 0 10 20 Q4 40 46 48 Z" fill="#F6A33A"/><path d="M52 30 Q80 0 90 20 Q96 40 54 48 Z" fill="#F6A33A"/>'
    '<path d="M46 52 Q14 54 18 76 Q26 92 48 62 Z" fill="#F7A1A8"/><path d="M54 52 Q86 54 82 76 Q74 92 52 62 Z" fill="#F7A1A8"/>'
    '<circle cx="26" cy="24" r="5" fill="#fff" stroke-width="2.2"/><circle cx="74" cy="24" r="5" fill="#fff" stroke-width="2.2"/>'
    '<circle cx="30" cy="70" r="3.5" fill="#fff" stroke-width="2"/><circle cx="70" cy="70" r="3.5" fill="#fff" stroke-width="2"/>'
    '<path d="M48 24 Q42 12 36 10 M52 24 Q58 12 64 10" fill="none" stroke-width="2.4"/>'
    '<ellipse cx="50" cy="50" rx="6" ry="26" fill="#6B4A3A"/>'
)
A['ladybug'] = (
    '<path d="M44 22 Q38 10 30 10 M56 22 Q62 10 70 10" fill="none" stroke-width="2.6"/>'
    + ''.join(f'<path d="M{x} {y} L{x + d * 10} {y + 4}" fill="none" stroke-width="3"/>' for x, y, d in [(18, 50, -1), (18, 66, -1), (82, 50, 1), (82, 66, 1)]) +
    '<path d="M26 34 Q30 16 50 16 Q70 16 74 34 Z" fill="' + O + '"/>'
    + eyes(40, 60, 26, 2.6).replace(f'fill="{O}"', 'fill="#fff"', 2) +
    '<ellipse cx="50" cy="58" rx="34" ry="30" fill="#E8463A"/>'
    '<path d="M50 28 L50 88" fill="none"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="5.5" fill="{O}" stroke="none"/>' for x, y in [(34, 46), (66, 46), (28, 64), (72, 64), (40, 78), (60, 78)])
)
A['bee'] = (
    '<ellipse cx="38" cy="26" rx="12" ry="16" transform="rotate(-20 38 26)" fill="#E3F2FB"/><ellipse cx="62" cy="26" rx="12" ry="16" transform="rotate(20 62 26)" fill="#E3F2FB"/>'
    '<path d="M86 60 L96 60 L86 66 Z" fill="' + O + '"/>'
    '<clipPath id="bb"><ellipse cx="54" cy="60" rx="34" ry="24"/></clipPath>'
    '<ellipse cx="54" cy="60" rx="34" ry="24" fill="#F6D04D"/>'
    '<g clip-path="url(#bb)"><path d="M52 30 L52 90 M68 30 L68 90 M82 30 L82 90" fill="none" stroke="' + O + '" stroke-width="7"/></g>'
    '<ellipse cx="54" cy="60" rx="34" ry="24" fill="none"/>'
    '<circle cx="28" cy="56" r="17" fill="#F6D04D"/>'
    '<path d="M22 42 Q18 30 12 28 M30 40 Q32 28 38 24" fill="none" stroke-width="2.4"/>'
    + eyes(22, 34, 54, 3) + cheeks(18, 38, 62, 3, 2) + smile(28, 63, 3.5, 2.2)
)
A['snail'] = (
    '<path d="M14 40 L12 26 M24 40 L28 26" fill="none" stroke-width="2.8"/><circle cx="12" cy="25" r="3" fill="#D6E9A2"/><circle cx="28" cy="25" r="3" fill="#D6E9A2"/>'
    '<path d="M10 82 Q8 50 20 40 Q30 40 32 60 L86 70 Q92 82 80 84 Z" fill="#D6E9A2"/>'
    + eye(18, 50, 2.8) + '<ellipse cx="24" cy="58" rx="3.5" ry="2.2" fill="' + CHEEK + '" stroke="none"/>'
    '<circle cx="58" cy="50" r="28" fill="#E59A4C"/>'
    '<path d="M58 50 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -18 0 a16 16 0 1 1 30 0 a22 22 0 1 1 -42 0" fill="none" stroke-width="3"/>'
)
A['caterpillar'] = (
    ''.join(f'<circle cx="{x}" cy="{y}" r="12" fill="{c}"/>' for x, y, c in [(84, 72, '#9ED36F'), (70, 64, '#7CC657'), (56, 68, '#9ED36F'), (42, 62, '#7CC657')]) +
    ''.join(f'<path d="M{x - 3} {y + 11} L{x - 4} {y + 16} M{x + 3} {y + 11} L{x + 4} {y + 16}" fill="none" stroke-width="2.4"/>' for x, y in [(84, 72), (70, 64), (56, 68), (42, 62)]) +
    '<path d="M18 30 L12 16 M30 28 L34 14" fill="none" stroke-width="2.6"/><circle cx="12" cy="15" r="3" fill="#F6D04D"/><circle cx="34" cy="13" r="3" fill="#F6D04D"/>'
    '<circle cx="24" cy="46" r="18" fill="#9ED36F"/>'
    + eyes(18, 30, 43, 3.2) + cheeks(13, 35, 51, 3.2, 2) + smile(24, 51, 4, 2.2)
)
A['ant'] = (
    '<path d="M24 36 Q18 20 10 18 M30 34 Q30 18 24 10" fill="none" stroke-width="2.6"/>'
    + ''.join(f'<path d="M{x} 58 L{x + dx} 72 L{x + dx * 1.6} 84" fill="none" stroke-width="3"/>' for x, dx in [(44, -6), (50, 0), (56, 6)]) +
    '<path d="M44 54 L40 40 L34 34 M56 54 L60 40 L66 36" fill="none" stroke-width="3"/>'
    '<ellipse cx="76" cy="58" rx="18" ry="15" fill="#8B3A2B"/>'
    '<ellipse cx="50" cy="56" rx="10" ry="8" fill="#8B3A2B"/>'
    '<circle cx="26" cy="48" r="14" fill="#8B3A2B"/>'
    + eyes(21, 32, 46, 2.8).replace(f'fill="{O}"', 'fill="#fff"', 2).replace('fill="#fff" stroke="none"/>', f'fill="{O}" stroke="none"/>', 2) +
    smile(26, 54, 3.4, 2.2).replace('stroke-width', 'stroke="#fff" stroke-width')
)
A['sunflower'] = (
    '<path d="M50 60 L50 98" fill="none" stroke="#4E9E45" stroke-width="5"/>'
    '<path d="M50 84 Q30 70 20 78 Q32 92 50 86 Z" fill="#6DBE5A"/><path d="M50 78 Q70 64 82 72 Q70 86 50 80 Z" fill="#6DBE5A"/>'
    + petals(50, 40, 14, 22, 6, 12, '#F6C343') +
    '<circle cx="50" cy="40" r="17" fill="#8B5A2B"/>'
    + ''.join(f'<circle cx="{50 + r * math.cos(a):.1f}" cy="{40 + r * math.sin(a):.1f}" r="1.6" fill="#5A3A1E" stroke="none"/>' for r, n in [(6, 6), (11, 10)] for a in [i * 2 * math.pi / n for i in range(n)])
)
A['tulip'] = (
    '<path d="M50 50 L50 96" fill="none" stroke="#4E9E45" stroke-width="5"/>'
    '<path d="M48 92 Q20 84 20 54 Q40 62 48 80 Z" fill="#6DBE5A"/><path d="M52 90 Q80 82 80 58 Q60 66 52 80 Z" fill="#6DBE5A"/>'
    '<path d="M26 18 L38 30 L50 10 L62 30 L74 18 Q80 52 50 58 Q20 52 26 18 Z" fill="#E8463A"/>'
    '<path d="M38 30 Q42 46 50 56 M62 30 Q58 46 50 56" fill="none" stroke="#B8322A" stroke-width="2.4"/>'
)
rb = ['#E8463A', '#F6A33A', '#F6D04D', '#7CC657', '#4A8FD1', '#8E5CC4']
A['rainbow'] = (
    ''.join(f'<path d="M{8 + i * 6} 74 A{42 - i * 6} {42 - i * 6} 0 0 1 {92 - i * 6} 74" fill="none" stroke="{c}" stroke-width="6.5"/>' for i, c in enumerate(rb)) +
    '<path d="M2 82 Q0 70 10 70 Q12 60 22 64 Q30 60 32 70 Q40 72 36 82 Z" fill="#fff"/>'
    '<path d="M64 82 Q60 72 68 70 Q72 60 80 64 Q90 60 92 70 Q100 74 98 82 Z" fill="#fff"/>'
)
rays = ''.join(f'<path d="M{50 + 33 * math.cos(math.radians(a)):.1f} {50 + 33 * math.sin(math.radians(a)):.1f} L{50 + 46 * math.cos(math.radians(a)):.1f} {50 + 46 * math.sin(math.radians(a)):.1f}" fill="none" stroke="{O}" stroke-width="9"/><path d="M{50 + 33 * math.cos(math.radians(a)):.1f} {50 + 33 * math.sin(math.radians(a)):.1f} L{50 + 46 * math.cos(math.radians(a)):.1f} {50 + 46 * math.sin(math.radians(a)):.1f}" fill="none" stroke="#F6A33A" stroke-width="3.5"/>' for a in range(0, 360, 30))
A['sun'] = (
    rays + '<circle cx="50" cy="50" r="29" fill="#F6C343"/>'
    + happy(41, 48) + happy(59, 48) + cheeks(35, 65, 56) + smile(50, 58, 6, 2.6)
)
A['moon'] = (
    '<path d="M60 8 A42 42 0 1 0 92 66 A34 34 0 1 1 60 8 Z" fill="#F6D04D"/>'
    '<path d="M34 50 Q38 54 42 50" fill="none" stroke-width="2.6"/>'
    '<ellipse cx="34" cy="60" rx="4" ry="2.5" fill="' + CHEEK + '" stroke="none"/>'
    '<path d="M38 66 Q42 69 46 66" fill="none" stroke-width="2.4"/>'
    '<path d="M78 18 L80 24 L86 26 L80 28 L78 34 L76 28 L70 26 L76 24 Z" fill="#FFF3B0" stroke-width="2"/>'
)
A['snowman'] = (
    '<path d="M24 66 L8 56 M12 60 L6 62 M76 66 L92 56 M88 60 L94 62" fill="none" stroke="#7A4A2A" stroke-width="3"/>'
    '<circle cx="50" cy="70" r="25" fill="#fff"/>'
    '<circle cx="50" cy="36" r="19" fill="#fff"/>'
    '<path d="M36 22 L40 6 L60 6 L64 22 Z" fill="#E8463A"/>'
    '<path d="M32 52 Q50 60 68 52 L66 46 Q50 54 34 46 Z" fill="#4A8FD1"/><path d="M60 52 L64 66 L56 64 Z" fill="#4A8FD1" stroke-width="2.4"/>'
    + eyes(43, 57, 34, 3) + cheeks(38, 62, 41, 3.2, 2) + smile(50, 41, 3.5, 2.2) +
    '<circle cx="50" cy="66" r="2.6" fill="' + O + '" stroke="none"/><circle cx="50" cy="78" r="2.6" fill="' + O + '" stroke="none"/>'
)
A['tree'] = (
    '<path d="M42 92 L44 58 L56 58 L58 92 Z" fill="#A0673D"/>'
    '<path d="M50 70 L38 58 M50 66 L62 56" fill="none" stroke="#A0673D" stroke-width="4"/>'
    '<path d="M24 62 Q8 58 12 42 Q8 26 24 22 Q30 6 50 8 Q70 6 76 22 Q92 26 88 42 Q92 58 76 62 Q64 70 50 64 Q36 70 24 62 Z" fill="#6DBE5A"/>'
    '<circle cx="34" cy="36" r="3.5" fill="#E8463A"/><circle cx="62" cy="28" r="3.5" fill="#E8463A"/><circle cx="68" cy="48" r="3.5" fill="#E8463A"/><circle cx="44" cy="52" r="3.5" fill="#E8463A"/>'
    '<path d="M30 22 Q36 16 44 18" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>'
)
A['mushroom'] = (
    '<path d="M38 52 Q34 86 40 90 L60 90 Q66 86 62 52 Z" fill="#FFF1DC"/>'
    + eyes(44, 56, 70, 2.8) + cheeks(40, 60, 76, 3, 1.8) + smile(50, 76, 3, 2.2) +
    '<path d="M8 54 Q8 12 50 10 Q92 12 92 54 Q74 60 50 58 Q26 60 8 54 Z" fill="#E8463A"/>'
    '<circle cx="30" cy="30" r="7" fill="#fff" stroke="none"/><circle cx="56" cy="22" r="6" fill="#fff" stroke="none"/><circle cx="74" cy="38" r="7" fill="#fff" stroke="none"/><circle cx="48" cy="44" r="5" fill="#fff" stroke="none"/><circle cx="18" cy="46" r="4" fill="#fff" stroke="none"/>'
)

NAMES = {}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for k, body in A.items():
        with open(os.path.join(OUT, k + '.svg'), 'w') as f:
            f.write(svg(body, k))
    print(len(A), 'files')
