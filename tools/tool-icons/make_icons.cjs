// もよう・背景メーカー と そらタブ のアイコンを作る（SVG を書いて PNG にする）
// 使い方: node tools/tool-icons/make_icons.cjs <hidden-folder>
// 色は はじまるよ の色（朱 #F26B33・青 #4A8FD1・水色 #A9CDEE・クリーム #FBF8F2・こげ茶の線 #3B2A20）
// ストアのアイコンにはキューを使わない（2026-12-02 くどうさんの決定）ので、道具の中身だけを描く。
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const C = { ink: '#3B2A20', cream: '#FBF8F2', ver: '#F26B33', blue: '#4A8FD1', sky: '#A9CDEE', pink: '#F7A1A8', butter: '#FFE3A3', navy: '#2F5E9E' };

// pad: 外側の透明な余白（0〜1、全体に対する割合）。simple: 小さいサイズ用に細部を減らす
function moyou({ pad = 0.06, simple = false, full = false, tiny = false } = {}) {
  const s = 512, p = full ? 0 : s * pad, w = s - 2 * p, r = full ? 0 : w * 0.22, sw = tiny ? 40 : simple ? 26 : 16, isw = tiny ? 0 : sw;
  const x0 = p, y0 = p;
  const X = v => x0 + v * w, Y = v => y0 + v * w;
  const wave = (y, amp, ph, n = 2) => {
    let d = `M${X(-0.1)} ${Y(y)}`;
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      d += ` L${X(-0.1 + t * 1.2).toFixed(1)} ${Y(y + amp * Math.sin((t * n + ph) * Math.PI * 2)).toFixed(1)}`;
    }
    return d + ` L${X(1.1)} ${Y(1.1)} L${X(-0.1)} ${Y(1.1)} Z`;
  };
  const dots = simple ? '' : [[0.22, 0.2, 0.055], [0.42, 0.13, 0.035], [0.7, 0.2, 0.06], [0.86, 0.11, 0.03]]
    .map(([a, b, c]) => `<circle cx="${X(a)}" cy="${Y(b)}" r="${c * w}" fill="${C.ver}"/>`).join('');
  const sparkle = simple ? '' : [[0.3, 0.82], [0.55, 0.88], [0.8, 0.8]].map(([a, b]) => `<circle cx="${X(a)}" cy="${Y(b)}" r="${0.022 * w}" fill="${C.cream}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
<defs><clipPath id="c"><rect x="${x0}" y="${y0}" width="${w}" height="${w}" rx="${r}"/></clipPath></defs>
<g clip-path="url(#c)">
<rect x="${x0}" y="${y0}" width="${w}" height="${w}" fill="${C.cream}"/>
${dots}
<path d="${wave(simple ? 0.36 : 0.38, 0.05, 0.1)}" fill="${C.sky}" stroke="${C.ink}" stroke-width="${isw}" stroke-linejoin="round"/>
<path d="${wave(simple ? 0.58 : 0.56, 0.055, 0.45)}" fill="${C.blue}" stroke="${C.ink}" stroke-width="${isw}" stroke-linejoin="round"/>
${simple ? '' : `<path d="${wave(0.74, 0.05, 0.8)}" fill="${C.ver}" stroke="${C.ink}" stroke-width="${isw}" stroke-linejoin="round"/>`}
${simple ? `<path d="${wave(0.78, 0.05, 0.8)}" fill="${C.ver}" stroke="${C.ink}" stroke-width="${isw}" stroke-linejoin="round"/>` : ''}
${sparkle}
</g>
${full ? '' : `<rect x="${x0 + sw / 2}" y="${y0 + sw / 2}" width="${w - sw}" height="${w - sw}" rx="${r - sw / 2}" fill="none" stroke="${C.ink}" stroke-width="${sw}"/>`}
</svg>`;
}

function sora({ pad = 0.06, simple = false, full = false, tiny = false } = {}) {
  const s = 512, p = full ? 0 : s * pad, w = s - 2 * p, sw = tiny ? 40 : simple ? 26 : 16, isw = tiny ? 0 : sw;
  const X = v => p + v * w, Y = v => p + v * w;
  // 窓（新しいタブ）の形: 上にタブの出っぱり、下は角丸の四角
  const tabTop = simple ? 0 : 0.0, bodyTop = simple ? 0 : 0.14, r = w * (simple ? 0.22 : 0.16);
  const outline = simple || full
    ? `<rect x="${X(0)}" y="${Y(0)}" width="${w}" height="${w}" rx="${full ? 0 : w * 0.22}"/>`
    : `<path d="M${X(0)} ${Y(bodyTop) + r} Q${X(0)} ${Y(bodyTop)} ${X(0) + r} ${Y(bodyTop)}
         L${X(0.06)} ${Y(bodyTop)} L${X(0.1)} ${Y(tabTop) + w * 0.05} Q${X(0.11)} ${Y(tabTop)} ${X(0.16)} ${Y(tabTop)}
         L${X(0.5)} ${Y(tabTop)} Q${X(0.55)} ${Y(tabTop)} ${X(0.56)} ${Y(tabTop) + w * 0.05} L${X(0.6)} ${Y(bodyTop)}
         L${X(1) - r} ${Y(bodyTop)} Q${X(1)} ${Y(bodyTop)} ${X(1)} ${Y(bodyTop) + r}
         L${X(1)} ${Y(1) - r} Q${X(1)} ${Y(1)} ${X(1) - r} ${Y(1)} L${X(0) + r} ${Y(1)} Q${X(0)} ${Y(1)} ${X(0)} ${Y(1) - r} Z"/>`;
  const hill = (y, amp, ph) => {
    let d = `M${X(-0.1)} ${Y(1.1)}`;
    for (let i = 0; i <= 40; i++) { const t = i / 40; d += ` L${X(-0.1 + t * 1.2).toFixed(1)} ${Y(y - amp * Math.sin((t * 1.1 + ph) * Math.PI)).toFixed(1)}`; }
    return d + ` L${X(1.1)} ${Y(1.1)} Z`;
  };
  const sunY = simple ? 0.6 : 0.62, sunR = simple ? 0.21 : 0.17;
  const stars = simple ? '' : [[0.18, 0.32], [0.3, 0.24], [0.84, 0.3]].map(([a, b]) => `<circle cx="${X(a)}" cy="${Y(b)}" r="${0.018 * w}" fill="${C.cream}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.navy}"/><stop offset="0.35" stop-color="${C.blue}"/><stop offset="0.62" stop-color="${C.pink}"/><stop offset="1" stop-color="${C.butter}"/></linearGradient>
<clipPath id="c">${outline}</clipPath></defs>
<g clip-path="url(#c)">
<rect x="0" y="0" width="${s}" height="${s}" fill="url(#g)"/>
${stars}
${simple ? '' : `<rect x="${X(0.06)}" y="${Y(0)}" width="${w * 0.54}" height="${w * 0.14}" fill="${C.cream}"/>`}
<circle cx="${X(0.62)}" cy="${Y(sunY)}" r="${sunR * w}" fill="${C.ver}" stroke="${C.ink}" stroke-width="${isw}"/>
<path d="${hill(simple ? 0.8 : 0.78, simple ? 0.1 : 0.12, 0.05)}" fill="${C.sky}" stroke="${C.ink}" stroke-width="${isw}" stroke-linejoin="round"/>
${simple ? '' : `<path d="${hill(0.88, 0.07, 0.75)}" fill="${C.blue}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>`}
</g>
${full ? '' : `<g fill="none" stroke="${C.ink}" stroke-width="${sw * 2}" stroke-linejoin="round" clip-path="url(#c)">${outline}</g>`}
${simple || full ? '' : `<line x1="${X(0)}" y1="${Y(0.14)}" x2="${X(1)}" y2="${Y(0.14)}" stroke="${C.ink}" stroke-width="${sw}" clip-path="url(#c)"/>`}
</svg>`;
}

// maskable: 背景を全面に塗り、中身を真ん中80%に
function maskable(fn, bg) {
  const inner = fn({ pad: 0.12 });
  return inner.replace('<defs>', `<rect width="512" height="512" fill="${bg}"/><defs>`);
}

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error('出力フォルダを指定してください');
  const jobs = [
    // もよう・背景メーカー（ウェブアプリ・のちに Figma / Canva）
    ['moyou/app/icon.svg', moyou(), 0],
    ['moyou/app/favicon-16.png', moyou({ pad: 0, simple: true, tiny: true }), 16],
    ['moyou/app/favicon-32.png', moyou({ pad: 0.02, simple: true }), 32],
    ['moyou/app/apple-touch-icon.png', moyou({ full: true }), 180],
    ['moyou/app/icon-128.png', moyou(), 128],
    ['moyou/app/icon-192.png', moyou(), 192],
    ['moyou/app/icon-512.png', moyou(), 512],
    ['moyou/app/icon-maskable-512.png', maskable(moyou, C.cream), 512],
    // そらタブ（Chrome 拡張: 16/32/48/128。128 は 96 の絵＋まわり16の余白が Chrome の決まり）
    ['sora-tab/icons/icon.svg', sora(), 0],
    ['sora-tab/icons/icon16.png', sora({ pad: 0, simple: true, tiny: true }), 16],
    ['sora-tab/icons/icon32.png', sora({ pad: 0.02, simple: true }), 32],
    ['sora-tab/icons/icon48.png', sora({ pad: 0.04 }), 48],
    ['sora-tab/icons/icon128.png', sora({ pad: 16 / 128 }), 128],
    ['sora-tab/icons/icon512.png', sora(), 512],
  ];
  const b = await chromium.launch();
  const page = await b.newPage();
  for (const [rel, svg, size] of jobs) {
    const f = path.join(out, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    if (!size) { fs.writeFileSync(f, svg); continue; }
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: f, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  await b.close();
  console.log('ok', jobs.length);
}
main();
