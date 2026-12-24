// アプリ用の準備を作りなおす: node tools/make_app.cjs
//  1) アイコン（<dir>/app/icon-192.png, icon-512.png, icon-maskable-512.png）… 描いた絵（apps.json の art）
//  2) 名札（<dir>/manifest.webmanifest）
//  3) オフライン用のファイル一覧（<dir>/app-files.json）… アプリとして開いたときに まとめて保存するもの
//  4) 各ゲームの <head> に、名札・アイコン・common/app.js を読むタグを入れる（<!-- app --> 〜 <!-- /app --> の間。何度実行しても同じ）
// 設定は tools/apps.json。ゲームのファイルを足したり変えたりしたら、もう一度実行する（app-files.json が変わる）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const { apps } = JSON.parse(fs.readFileSync(path.join(__dirname, 'apps.json'), 'utf8'));
const onlyIcons = process.argv.includes('--no-icons') ? false : true;

function walk(dir, base, out) {
  for (const n of fs.readdirSync(dir)) {
    if (n.startsWith('.')) continue;
    const p = path.join(dir, n), rel = base ? base + '/' + n : n, st = fs.statSync(p);
    if (st.isDirectory()) { walk(p, rel, out); continue; }
    if (/\.(md|py|mjs|cjs|txt)$/.test(n) && !/^land\d*\.txt$/.test(n)) continue;
    if (n === 'app-files.json' || n === 'tv-test.html') continue;
    out.push(rel);
  }
  return out;
}

function fileList(app) {
  const dir = path.join(ROOT, app.dir);
  let files;
  if (app.dir === '.') files = ['index.html', 'manifest.webmanifest', 'app/icon-192.png'];
  else files = walk(dir, '', []).sort();
  // 共通のもの（../ はゲームのフォルダから見た場所）
  const up = app.dir === '.' ? '' : '../';
  // キュー（common/cue.js と その絵）は、それを読むゲームだけに足す
  const idx = path.join(dir, 'index.html');
  // （キャンピングカーは cue.js を使わず、窓辺のぬいぐるみの絵 cue_plush*.svg だけを使う）
  const src = fs.existsSync(idx) ? fs.readFileSync(idx, 'utf8') : '';
  const usesCue = src.includes('common/cue.js'), usesPlush = src.includes('cue_plush');
  const svgs = fs.readdirSync(path.join(ROOT, 'common/cue')).filter(f => f.endsWith('.svg')).sort();
  const cueFiles = (usesCue ? ['common/cue.js'] : []).concat(svgs.filter(f => f.startsWith('cue_plush') ? usesPlush : usesCue).map(f => 'common/cue/' + f));
  // そろえた絵（common/emoji.js と Twemoji の絵）は、それを読むゲームだけに足す
  const emoFiles = src.includes('common/emoji.js') ? ['common/emoji.js'].concat(fs.readdirSync(path.join(ROOT, 'common/twemoji')).filter(f => f.endsWith('.svg')).sort().map(f => 'common/twemoji/' + f)) : [];
  // 描いた絵（common/art.js）は、そのゲームの index.html に 書いてある 絵文字のぶんだけ 足す
  let artFiles = [];
  if (src.includes('common/art.js')) {
    const map = new Function('return ' + fs.readFileSync(path.join(ROOT, 'common/art.js'), 'utf8').match(/\/\*MAP\*\/([\s\S]*?)\/\*END\*\//)[1])();
    const flat = src.replace(/\uFE0F/g, '');
    artFiles = ['common/art.js'].concat([...new Set(Object.entries(map).filter(([e]) => src.includes('Art.url(') && flat.includes(e)).map(([, id]) => id).concat(((src.match(/const JP_ART = "([^"]+)"/) || [])[1] || '').split(' ').filter(Boolean), ((src.match(/const US_ART = "([^"]+)"/) || [])[1] || '').split(' ').filter(Boolean).map(x => x.split(':')[1]), ((src.match(/const GAME_ART = "([^"]+)"/) || [])[1] || '').split(' ').filter(Boolean), [...src.matchAll(/'@(\w+)'/g)].map(m => m[1]).filter(k => fs.existsSync(path.join(ROOT, 'common/art/' + k + '.svg'))), [...src.matchAll(/Art\.byId\("(\w+)"\)/g)].map(m => m[1])))].sort().map(id => 'common/art/' + id + '.svg'));
  }
  // 🏠 もどるボタン（common/home.js）は、それを読むゲームだけに足す
  const homeFiles = (src.includes('common/home.js') ? ['common/home.js'] : []).concat(src.includes('common/trial.js') ? ['common/trial.js'] : []);
  // ピンチ拡大どめ（common/nozoom.js）は、それを読むゲームだけに足す
  const zoomFiles = src.includes('common/nozoom.js') ? ['common/nozoom.js'] : [];
  const commonRel = ['common/kakin.js', 'common/app.js'].concat(cueFiles, emoFiles, artFiles, homeFiles, zoomFiles);
  const common = commonRel.map(c => up + c);
  const h = crypto.createHash('sha1');
  for (const f of files) h.update(f + '\0').update(fs.readFileSync(path.join(dir, f)));
  for (const c of commonRel) if (fs.existsSync(path.join(ROOT, c))) h.update(fs.readFileSync(path.join(ROOT, c)));
  const all = files.map(f => (f === 'index.html' ? './' : f)).concat(common);
  return { version: h.digest('hex').slice(0, 12), files: all };
}

function manifest(app) {
  return {
    name: app.name, short_name: app.short, description: app.desc, lang: app.lang || 'ja',
    id: './', start_url: './', scope: app.scope || './', display: 'standalone',
    background_color: app.theme, theme_color: app.theme,
    icons: [
      { src: 'app/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'app/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'app/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
}

function inject(app) {
  const f = path.join(ROOT, app.dir, 'index.html');
  let s = fs.readFileSync(f, 'utf8');
  const up = app.dir === '.' ? '' : '../';
  const hasIcon = /<link rel="icon"/.test(s.replace(/<!-- app -->[\s\S]*?<!-- \/app -->\n?/, ''));
  const tags = ['<!-- app -->',
    '<link rel="manifest" href="manifest.webmanifest">',
    hasIcon ? '' : '<link rel="icon" href="app/icon-192.png">',
    '<link rel="apple-touch-icon" href="app/icon-192.png">',
    app.noOffline ? '' : `<script src="${up}common/app.js" defer></script>`,
    '<!-- /app -->'].filter(Boolean).join('\n') + '\n';
  if (/<!-- app -->[\s\S]*?<!-- \/app -->\n?/.test(s)) s = s.replace(/<!-- app -->[\s\S]*?<!-- \/app -->\n?/, tags);
  else s = s.replace('</head>', tags + '</head>');
  fs.writeFileSync(f, s);
}

// 記録の おひっこし（common/hikkoshi.js）は 2026-11-30 にやめた（工藤さんの決定）。前に入れたタグが残っていれば外す
function removeHikkoshi(app) {
  const f = path.join(ROOT, app.dir, 'index.html');
  const s = fs.readFileSync(f, 'utf8');
  const t = s.replace(/<!-- hikkoshi -->.*?<!-- \/hikkoshi -->\n?/, '');
  if (t !== s) fs.writeFileSync(f, t);
}

// アイコンの絵は common/art/ の 描いた絵。どの色の 地でも ふちせんが とけないように、外に クリーム色の ふちを つける
function iconHtml(app, size, maskable) {
  const [a, b] = app.bg;
  const r = maskable ? 0 : size * 0.22;
  const art = fs.readFileSync(path.join(ROOT, 'common/art', app.art + '.svg')).toString('base64');
  const w = size * (maskable ? 0.54 : 0.7) * (app.scale || 1), k = size * 0.012, c = '#FFF8E6';
  const rim = [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, -k]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${c})`).join(' ');
  return `<html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;border-radius:${r}px;background:linear-gradient(160deg,${a},${b});display:flex;align-items:center;justify-content:center;overflow:hidden">
  <img style="width:${w}px;height:${w}px;filter:${rim} drop-shadow(0 ${size * 0.015}px ${size * 0.02}px rgba(0,0,0,.2))" src="data:image/svg+xml;base64,${art}"></div></body></html>`;
}

(async () => {
  let browser;
  if (onlyIcons) { browser = await require('playwright').chromium.launch(); }
  for (const app of apps) {
    const dir = path.join(ROOT, app.dir);
    fs.mkdirSync(path.join(dir, 'app'), { recursive: true });
    if (browser) {
      for (const [name, size, mask] of [['icon-192.png', 192, false], ['icon-512.png', 512, false], ['icon-maskable-512.png', 512, true]]) {
        const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
        await page.setContent(iconHtml(app, size, mask));
        await page.waitForTimeout(50);
        await page.screenshot({ path: path.join(dir, 'app', name), omitBackground: true });
        await page.close();
      }
    }
    fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), JSON.stringify(manifest(app), null, 2) + '\n');
    inject(app);
    removeHikkoshi(app);
  }
  // 一覧は名札とアイコンができてから作る（それも中に入るので）
  for (const app of apps) {
    if (app.noOffline) continue;
    fs.writeFileSync(path.join(ROOT, app.dir, 'app-files.json'), JSON.stringify(fileList(app)) + '\n');
  }
  if (browser) await browser.close();
  console.log('done', apps.length);
})();
