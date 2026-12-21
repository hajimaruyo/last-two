// はじまるよ 数え係（Cloudflare Worker + D1）
// ブラウザ版のゲームが「開かれた・遊び始めた・最後まで遊んだ」回数を、ゲームごと・日ごとに数えるだけ。
// つくり手の Cloudflare アカウントに、このファイルをそのまま貼って使う。手順は docs/count.md。
//
// 守っていること（子ども向けのゲームなので）：
//   ・名前・Cookie・端末を見分ける番号は受け取らない。IP アドレスも保存しない
//   ・保存するのは「日付（日本時間）・ゲーム・できごと・来た元の印（?from=x）・回数」だけ
//   ・ほかの会社へは何も渡さない
//
//   POST /c   本文 "game|ev|from"（例 "machigai|finish|x"）… 1 足す。答えは中身なし（204）
//   GET  /stats?key=見るためのカギ  … 数の表（カギは Cloudflare の「変数」STATS_KEY に入れる。このファイルには書かない）
//   GET  /api   見出し "Authorization: Bearer 読む専用のカギ"  … 機械が読む形（JSON）。2026-12-17〜
//        カギは Cloudflare のシークレット API_KEY（本番用）と API_KEY_TEST（試し用）。どちらか片方だけでもよい
//        ?days=N（1〜90。ふつうは 7）で、日ごとの数も N 日分つく。項目は docs/count.md
//
// Cloudflare 側でつなぐもの：D1 データベースを「DB」という名前でつなぐ。変数 STATS_KEY（見るためのカギ）。
// JSON を使うときだけ、シークレット API_KEY・API_KEY_TEST も足す。

const ALLOW = [/^https:\/\/games\.hajimaruyo\.com$/, /^https:\/\/hajimaruyo\.github\.io$/, /^http:\/\/localhost(:\d+)?$/];
const EVS = ['open', 'start', 'finish'];
const NAME = { play: 'おすすめの入口', games: 'あそびのいりぐち', camper: 'キャンピングカー', nukenuke: 'ぬけぬけリング', lasttwo: 'ラスト・ツー', machigai: 'まちがいさがし', nakama: 'えの なかまわけ', kage: 'かげあて' };
// シニア版（〜-otona）は もとの名前に「（大人版）」を付けて出す（2026-12-21）
function gameName(g) { if (NAME[g]) return NAME[g]; const m = /^(.+)-otona$/.exec(g); return m && NAME[m[1]] ? NAME[m[1]] + '（大人版）' : g; }
let ready = false;

async function setup(db) {
  if (ready) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS c (day TEXT, game TEXT, ev TEXT, src TEXT, n INTEGER, PRIMARY KEY (day, game, ev, src))').run();
  ready = true;
}
const jstDay = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.DB) return new Response('D1 データベースが「DB」の名前でつながっていません（docs/count.md の手順 4）', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    await setup(env.DB);
    if (url.pathname === '/c' && req.method === 'POST') return count(req, env);
    if (url.pathname === '/stats') return stats(url, env);
    if (url.pathname === '/api') return api(req, url, env);
    return new Response('hajimaruyo counter', { headers: { 'Content-Type': 'text/plain' } });
  },
};

async function count(req, env) {
  const origin = req.headers.get('Origin') || '';
  if (!ALLOW.some(r => r.test(origin))) return new Response(null, { status: 403 });
  const body = (await req.text()).slice(0, 100);
  const [game = '', ev = '', src = ''] = body.split('|');
  if (!/^[a-z0-9-]{1,30}$/.test(game) || !EVS.includes(ev)) return new Response(null, { status: 400 });
  const from = /^[a-z0-9_-]{1,20}$/.test(src) ? src : '';
  await env.DB.prepare('INSERT INTO c (day, game, ev, src, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT (day, game, ev, src) DO UPDATE SET n = n + 1')
    .bind(jstDay(), game, ev, from).run();
  return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': origin } });
}

async function stats(url, env) {
  if (!env.STATS_KEY || url.searchParams.get('key') !== env.STATS_KEY) return new Response('カギがちがいます', { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const days = Math.min(+url.searchParams.get('days') || 14, 90);
  const since = jstDay(Date.now() - (days - 1) * 86400e3);
  const { results: rows } = await env.DB.prepare('SELECT day, game, ev, src, n FROM c WHERE day >= ? ORDER BY day DESC').bind(since).all();
  const EVN = { open: '開いた', start: '遊び始めた', finish: '最後まで' };
  const sum = {}, byDay = {}, bySrc = {};
  for (const r of rows) {
    (sum[r.game] ||= { open: 0, start: 0, finish: 0 })[r.ev] += r.n;
    ((byDay[r.day] ||= {})[r.game] ||= { open: 0, start: 0, finish: 0 })[r.ev] += r.n;
    if (r.src && r.ev === 'open') bySrc[r.src] = (bySrc[r.src] || 0) + r.n;
  }
  const games = Object.keys(sum).sort((a, b) => sum[b].open - sum[a].open);
  const head = `<tr><th>ゲーム</th>${EVS.map(e => `<th>${EVN[e]}</th>`).join('')}</tr>`;
  const line = (g, o) => `<tr><td>${esc(gameName(g))}</td>${EVS.map(e => `<td>${o[e] || 0}</td>`).join('')}</tr>`;
  let h = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>遊ばれた数</title>
<style>body{font-family:sans-serif;margin:12px;color:#333}table{border-collapse:collapse;margin:6px 0 18px;width:100%}th,td{border:1px solid #ccc;padding:5px 6px;text-align:right;font-size:14px}th:first-child,td:first-child{text-align:left}th{background:#f3efe6}h2{font-size:16px;margin:14px 0 4px}small{color:#777}</style>
<h1 style="font-size:19px">遊ばれた数（最近${days}日・日本時間）</h1><small>回数です（人数ではありません）。日数を変えるときは、アドレスの最後に &amp;days=30 などを足す。</small>
<h2>合計</h2><table>${head}${games.map(g => line(g, sum[g])).join('') || '<tr><td colspan=4>まだありません</td></tr>'}</table>`;
  if (Object.keys(bySrc).length) h += `<h2>どこから来たか（?from= の印・入口やゲームを開いた回数）</h2><table><tr><th>印</th><th>回数</th></tr>${Object.entries(bySrc).sort((a, b) => b[1] - a[1]).map(([s, n]) => `<tr><td>${esc(s)}</td><td>${n}</td></tr>`).join('')}</table>`;
  for (const d of Object.keys(byDay).sort().reverse()) h += `<h2>${d}</h2><table>${head}${Object.keys(byDay[d]).sort().map(g => line(g, byDay[d][g])).join('')}</table>`;
  return new Response(h, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

// ---- 機械が読む形（JSON）2026-12-17 ----
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
function same(a, b) { // 長さと中身を、時間の差が出にくい形で比べる
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const zero = () => ({ open: 0, start: 0, finish: 0 });
function bucket(date, rows) {
  const b = Object.assign(date ? { date } : {}, { total: zero(), games: {}, sources: {} });
  for (const r of rows) {
    b.total[r.ev] += r.n;
    (b.games[r.game] ||= zero())[r.ev] += r.n;
    if (r.src) (b.sources[r.src] ||= zero())[r.ev] += r.n;
  }
  return b;
}
async function api(req, url, env) {
  if (req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.get('Authorization') || '');
  const got = m ? m[1] : '';
  const key = got && env.API_KEY && same(got, env.API_KEY) ? 'main' : got && env.API_KEY_TEST && same(got, env.API_KEY_TEST) ? 'test' : '';
  if (!key) return json({ error: 'unauthorized' }, 401);
  const days = Math.max(1, Math.min(Math.floor(+url.searchParams.get('days')) || 7, 90));
  const now = Date.now();
  const today = jstDay(now), yesterday = jstDay(now - 86400e3), from7 = jstDay(now - 6 * 86400e3), fromN = jstDay(now - (days - 1) * 86400e3);
  const since = fromN < from7 ? fromN : from7;
  const { results: rows } = await env.DB.prepare('SELECT day, game, ev, src, n FROM c WHERE day >= ?').bind(since).all();
  const on = d => rows.filter(r => r.day === d);
  const last7 = bucket(null, rows.filter(r => r.day >= from7));
  const daily = [];
  for (let i = 0; i < days; i++) { const d = jstDay(now - i * 86400e3); daily.push(bucket(d, on(d))); }
  return json({
    version: 1,
    timezone: 'Asia/Tokyo',
    generated_at: new Date(now).toISOString(),
    key,
    events: EVS,
    game_names: Object.assign({}, NAME, Object.fromEntries(rows.map(r => [r.game, gameName(r.game)]))),
    today: bucket(today, on(today)),
    yesterday: bucket(yesterday, on(yesterday)),
    last7days: Object.assign({ from: from7, to: today }, last7),
    daily,
  });
}
