# 大人の けずって なにかな？（2026-12-13、シニア向け）の こたえの 絵。make_art.py と おなじ 絵柄（こげちゃの ふちせん、べたぬり）
# つかいかた: python3 kezuri/tools/make_art_otona.py → kezuri/art/o_<id>.svg
import os, math, sys
sys.path.insert(0, os.path.dirname(__file__))
from make_art import svg, petals, O, OUT

A = {}
A['o_fuji'] = (
    '<path d="M4 86 L38 22 Q50 14 62 22 L96 86 Z" fill="#5E7FA8"/>'
    '<path d="M28 41 L38 22 Q50 14 62 22 L72 41 L64 36 L57 44 L50 36 L43 44 L36 36 Z" fill="#fff"/>'
    '<path d="M0 86 Q50 78 100 86 L100 96 L0 96 Z" fill="#9ED36F"/>'
    '<circle cx="82" cy="18" r="8" fill="#E8463A" stroke="none"/>'
)
A['o_torii'] = (
    '<path d="M6 18 Q50 26 94 18 L92 28 Q50 34 8 28 Z" fill="#D9472F"/>'
    '<path d="M16 40 L84 40 L84 47 L16 47 Z" fill="#D9472F"/>'
    '<path d="M24 28 L30 28 L32 94 L22 94 Z" fill="#D9472F"/><path d="M70 28 L76 28 L78 94 L68 94 Z" fill="#D9472F"/>'
    '<path d="M44 33 L56 33 L56 40 L44 40 Z" fill="#3B2A20"/>'
    '<path d="M4 16 Q50 24 96 16" fill="none" stroke-width="4"/>'
)
A['o_daruma'] = (
    '<path d="M50 8 Q82 8 84 52 Q86 94 50 94 Q14 94 16 52 Q18 8 50 8 Z" fill="#D9472F"/>'
    '<path d="M50 26 Q70 26 70 48 Q70 66 50 66 Q30 66 30 48 Q30 26 50 26 Z" fill="#FBE7D3"/>'
    '<circle cx="42" cy="44" r="5" fill="#fff"/><circle cx="42" cy="44" r="2.6" fill="' + O + '" stroke="none"/>'
    '<circle cx="58" cy="44" r="5" fill="#fff"/>'
    '<path d="M36 36 Q42 32 46 36 M54 36 Q58 32 64 36" fill="none" stroke-width="2.6"/>'
    '<path d="M44 57 Q50 61 56 57" fill="none" stroke-width="2.4"/>'
    '<path d="M38 76 Q50 70 62 76" fill="none" stroke="#F6C343" stroke-width="4"/>'
)
A['o_furin'] = (
    '<path d="M50 4 L50 14" fill="none" stroke-width="2.4"/>'
    '<path d="M28 44 Q28 14 50 14 Q72 14 72 44 Z" fill="#E3F2FB"/>'
    '<path d="M34 30 Q40 26 44 32 Q48 38 54 30" fill="none" stroke="#E8463A" stroke-width="2.6"/>'
    '<circle cx="62" cy="30" r="3" fill="#4A8FD1" stroke="none"/>'
    '<path d="M50 44 L50 60" fill="none" stroke-width="2"/>'
    '<path d="M42 60 L58 60 L56 92 L44 92 Z" fill="#F6D04D"/>'
    '<path d="M46 70 L54 70 M46 78 L54 78" fill="none" stroke="#B8862A" stroke-width="2"/>'
)
A['o_chochin'] = (
    '<path d="M38 8 L62 8 L62 16 L38 16 Z" fill="#3B2A20"/><path d="M38 84 L62 84 L62 92 L38 92 Z" fill="#3B2A20"/>'
    '<path d="M38 16 Q14 50 38 84 L62 84 Q86 50 62 16 Z" fill="#E8463A"/>'
    + ''.join(f'<path d="M{50 - w} {y} L{50 + w} {y}" fill="none" stroke="#B8322A" stroke-width="2"/>' for y, w in [(26, 17), (38, 22), (50, 24), (62, 22), (74, 17)]) +
    '<circle cx="50" cy="50" r="9" fill="#FBE7D3" stroke-width="2"/>'
)
A['o_yunomi'] = (
    '<ellipse cx="50" cy="88" rx="34" ry="7" fill="#A0673D"/>'
    '<path d="M30 30 L70 30 L66 84 Q50 90 34 84 Z" fill="#5E7FA8"/>'
    '<ellipse cx="50" cy="30" rx="20" ry="5" fill="#9ED36F"/>'
    '<path d="M36 50 q3 -5 6 0 q3 5 6 0 q3 -5 6 0 q3 5 6 0 M36 64 q3 -5 6 0 q3 5 6 0 q3 -5 6 0 q3 5 6 0" fill="none" stroke="#fff" stroke-width="2.4"/>'
    '<path d="M44 20 q-4 -6 0 -12 M56 20 q-4 -6 0 -12" fill="none" stroke="#B9B0A3" stroke-width="2.6"/>'
)
A['o_dango'] = (
    '<path d="M50 4 L50 96" fill="none" stroke="#C9A77A" stroke-width="4"/>'
    '<circle cx="50" cy="26" r="14" fill="#F2A7B8"/><circle cx="50" cy="52" r="14" fill="#FFF8EC"/><circle cx="50" cy="78" r="14" fill="#9ED36F"/>'
    '<circle cx="45" cy="21" r="3" fill="#fff" stroke="none" opacity=".7"/><circle cx="45" cy="47" r="3" fill="#fff" stroke="none"/><circle cx="45" cy="73" r="3" fill="#fff" stroke="none" opacity=".7"/>'
)
fold = ''.join(f'<path d="M50 84 L{50 + 42 * math.cos(math.radians(a)):.1f} {84 - 42 * math.sin(math.radians(a)):.1f}" fill="none" stroke="#C9A77A" stroke-width="1.8"/>' for a in range(25, 160, 13))
A['o_sensu'] = (
    '<path d="M50 84 L12 66 A42 42 0 0 1 88 66 Z" fill="#F6E7C8"/>'
    '<path d="M22 58 A32 32 0 0 1 78 58" fill="none" stroke="#E8463A" stroke-width="6" opacity=".85"/>'
    '<circle cx="50" cy="52" r="7" fill="#E8463A" stroke="none"/>'
    + fold +
    '<path d="M50 84 L12 66 A42 42 0 0 1 88 66 Z" fill="none"/>'
    '<circle cx="50" cy="84" r="3" fill="' + O + '"/>'
)
A['o_koinobori'] = (
    '<path d="M12 6 L12 96" fill="none" stroke="#A0673D" stroke-width="4"/>'
    '<path d="M12 16 L80 16 L70 26 L80 36 L12 36 Z" fill="#3D5A8A"/>'
    '<circle cx="22" cy="24" r="5" fill="#fff"/><circle cx="22" cy="24" r="2.4" fill="' + O + '" stroke="none"/>'
    '<path d="M34 22 q5 4 10 0 q5 4 10 0 M34 30 q5 4 10 0 q5 4 10 0" fill="none" stroke="#fff" stroke-width="2"/>'
    '<path d="M12 46 L74 46 L64 56 L74 66 L12 66 Z" fill="#E8463A"/>'
    '<circle cx="22" cy="54" r="5" fill="#fff"/><circle cx="22" cy="54" r="2.4" fill="' + O + '" stroke="none"/>'
    '<path d="M34 52 q5 4 10 0 q5 4 10 0 M34 60 q5 4 10 0" fill="none" stroke="#fff" stroke-width="2"/>'
)
A['o_kasa'] = (
    '<path d="M8 46 Q50 -2 92 46 Z" fill="#8B3A5A"/>'
    + ''.join(f'<path d="M50 16 L{x} 46" fill="none" stroke="#5A2238" stroke-width="1.8"/>' for x in [22, 36, 50, 64, 78]) +
    '<path d="M30 42 Q50 22 70 42" fill="none" stroke="#fff" stroke-width="3"/>'
    '<path d="M50 46 L50 92 Q50 96 46 94" fill="none" stroke="#A0673D" stroke-width="4"/>'
    '<path d="M8 46 Q50 -2 92 46 Z" fill="none"/>'
)
A['o_sakura'] = (
    '<path d="M20 96 Q30 70 52 60 Q70 52 92 30" fill="none" stroke="#6B4A3A" stroke-width="5"/>'
    + ''.join(petals(cx, cy, 5, 9, 6, 8, '#F7C6D2', -90) + f'<circle cx="{cx}" cy="{cy}" r="3" fill="#E8708A" stroke="none"/>' for cx, cy in [(38, 40), (66, 26), (70, 62)])
)
leaf = 'M50 92 L50 70 L26 78 L32 66 L10 58 L22 52 L12 32 L32 38 L36 18 L46 34 L50 8 L54 34 L64 18 L68 38 L88 32 L78 52 L90 58 L68 66 L74 78 L50 70 Z'
A['o_momiji'] = (
    f'<path d="{leaf}" fill="#E25A2C"/>'
    '<path d="M50 70 L50 20 M50 60 L22 40 M50 60 L78 40 M50 66 L20 60 M50 66 L80 60" fill="none" stroke="#B83E1A" stroke-width="1.8"/>'
)
if __name__ == '__main__':
    for k, body in A.items():
        with open(os.path.join(OUT, k + '.svg'), 'w') as f:
            f.write(svg(body, k))
    print(len(A), 'files')
