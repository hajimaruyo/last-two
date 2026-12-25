// はじまるよ 実用ツールの数え係（Cloudflare Worker + D1）
// 道具（もよう・背景メーカーなど）を使った人の めやすを数える。ゲームの数え係（tools/count/）とは別のもの。
// 屋号の Cloudflare アカウントに、このファイルをそのまま貼って使う。手順は docs/count-tools.md。
//
// 守っていること：
//   ・名前・メール・Cookie・端末を見分ける番号は受け取らない。作った絵や設定も受け取らない。IP アドレスは保存しない
//   ・保存するのは「日付（日本時間）・道具・できごと・回数」だけ
//   ・できごとは2つ。m1 = その端末で今月はじめて使った、m2 = 今月2日目に使った。どちらかは端末の中で決めて送ってくる
//   ・Cloudflare の「ログ」には アクセスした人の IP アドレスが残るので、設定で切っておく（手順書の6）
//
//   POST /c   本文 "道具|できごと"（例 "moyou|m1"）… 1 足す
//   GET  /stats?key=合言葉  … 月ごとの表（合言葉は Cloudflare のシークレット STATS_KEY。このファイルには書かない）
//
// Cloudflare 側でつなぐもの：D1 データベースを「DB」という名前でつなぐ。シークレット STATS_KEY。

const ALLOW = /^https:\/\/([a-z0-9-]+\.)?hajimaruyo\.com$/;
const TOOLS = { moyou: 'もよう・背景メーカー', icon: '名前から生まれるアイコン' };
const EVS = ['m1', 'm2'];
const GOAL = { people: 500, again: 20 }; // 有料版を作り始めるめやす（2026-12-25）
const text = (s, status = 200, more = {}) => new Response(s, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...more } });
const jstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
let ready = false;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.DB) return text('まだ途中です：D1 データベースが「DB」の名前でつながっていません（手順4）', 500);
    if (!ready) {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS c (day TEXT, tool TEXT, ev TEXT, n INTEGER, PRIMARY KEY (day, tool, ev))').run();
      ready = true;
    }
    if (url.pathname === '/c' && req.method === 'POST') return count(req, env);
    if (url.pathname === '/stats') return stats(url, env);
    if (!env.STATS_KEY) return text('まだ途中です：合言葉 STATS_KEY が入っていません（手順5）', 500);
    return text('OK：数え係は動いています');
  },
};

async function count(req, env) {
  const origin = req.headers.get('Origin') || '';
  if (!ALLOW.test(origin)) return text('', 403);
  const cors = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' };
  const [tool, ev, rest] = (await req.text()).slice(0, 60).split('|');
  if (!Object.hasOwn(TOOLS, tool) || !EVS.includes(ev) || rest !== undefined) return text('', 400, cors);
  await env.DB.prepare('INSERT INTO c (day, tool, ev, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, tool, ev) DO UPDATE SET n = n + 1').bind(jstDay(), tool, ev).run();
  return new Response(null, { status: 204, headers: cors });
}

async function stats(url, env) {
  if (!env.STATS_KEY || url.searchParams.get('key') !== env.STATS_KEY) return text('合言葉がちがいます', 403);
  const { results } = await env.DB.prepare('SELECT substr(day, 1, 7) AS month, tool, ev, SUM(n) AS n FROM c GROUP BY month, tool, ev ORDER BY month DESC').all();
  const rows = {};
  for (const r of results) (rows[r.month + '|' + r.tool] ||= { m1: 0, m2: 0 })[r.ev] = r.n;
  const line = ([k, o]) => {
    const [month, tool] = k.split('|'), again = o.m1 ? Math.round(o.m2 / o.m1 * 100) : 0, ok = o.m1 >= GOAL.people && again >= GOAL.again;
    return `<tr><td>${month}</td><td>${TOOLS[tool] || ''}</td><td>${o.m1}</td><td>${o.m2}</td><td>${again}%${ok ? ' ✅' : ''}</td></tr>`;
  };
  const body = Object.entries(rows).map(line).join('') || '<tr><td colspan="5">まだありません</td></tr>';
  return new Response(`<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>道具を使った人の めやす</title>
<style>body{font-family:sans-serif;margin:20px;color:#333;line-height:1.6}table{border-collapse:collapse}th,td{border:1px solid #ccc;padding:6px 12px;text-align:right}td:nth-child(-n+2),th{text-align:left}th{background:#f3efe6}</style>
<h1 style="font-size:20px">道具を使った人の めやす</h1>
<table><tr><th>月</th><th>道具</th><th>使った人</th><th>2日以上 使った人</th><th>くり返しの割合</th></tr>${body}</table>
<p>有料版を作り始めるめやす：使った人 ${GOAL.people}、くり返し ${GOAL.again}%（とどくと ✅）。<br>端末とブラウザごとに数えています。スマホとパソコンの両方で使った人は 2人になります。</p></html>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
}
