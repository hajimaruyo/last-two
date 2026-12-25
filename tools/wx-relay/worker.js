// はじまるよ 天気の中継（Cloudflare Worker）
// キャンピングカー世界一周（camper/）とそらタブが使う。つくり手の Cloudflare アカウントに、このファイルをそのまま貼って使う。
// 手順は docs/weather-relay.md。カギやパスワードは要らない（ノルウェー気象局も OpenStreetMap も登録なしで使える）。
//
//   /wx?lat=35.68&lon=139.76   … ノルウェー気象局（MET Norway）Locationforecast 2.0 compact。答えの形は MET と同じ（はじめの数時間分だけに小さくする）
//   /geo?q=Osaka&lang=ja       … 地名さがし（OpenStreetMap Nominatim）。{ results: [{ name, admin1, country, latitude, longitude }] }
//   /rev?lat=34.69&lon=135.50&lang=ja … 緯度・経度から町の名前（Nominatim）。{ name }。そらタブの「いまの場所を使う」用
//
// MET Norway の決まり（https://api.met.no/doc/TermsOfService）を守るためのしかけ：
//   ・名乗り（User-Agent）にアプリ名と連絡先（ウェブサイト）を入れる
//   ・座標は小数2けた（約1km）にまるめる（決まりは4けたまで）。同じ場所の答えを みんなで使い回せる
//   ・答えについてくる Expires（使ってよい期限）までは、もう一度たずねない。期限がきたら If-Modified-Since で「変わった？」とだけ聞く
//   ・429（多すぎ）や 5xx のときは、手元の古い答えを返して、しばらく待つ
// Nominatim の決まり（https://operations.osmfoundation.org/policies/nominatim/）：1秒に1回まで・名乗り・答えを保存して使い回す。

const UA = 'hajimaruyo-games/1.0 https://hajimaruyo.com';
// この中継を使ってよいページ（ほかのサイトから使われて上限を食われないように）
const ALLOW = [/^https:\/\/games\.hajimaruyo\.com$/, /^https:\/\/hajimaruyo\.github\.io$/, /^chrome-extension:\/\/[a-p]{32}$/, /^http:\/\/localhost(:\d+)?$/];

const mem = new Map(); // この Worker が動いているあいだの手元の保存（すぐ消えることもある）
const MEM_MAX = 2000;
let lastNomi = 0;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const okOrigin = ALLOW.some(r => r.test(origin));
    const cors = okOrigin ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {};
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' } });
    if (req.method !== 'GET') return new Response('GET only', { status: 405 });
    if (origin && !okOrigin) return new Response('forbidden', { status: 403 });
    try {
      if (url.pathname === '/wx') return await wx(url, cors, ctx);
      if (url.pathname === '/geo') return await geo(url, cors, ctx);
      if (url.pathname === '/rev') return await rev(url, cors, ctx);
      return new Response('hajimaruyo weather relay. Weather: Data from MET Norway. Places: © OpenStreetMap contributors.', { headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } });
    } catch (e) {
      return json({ error: 'upstream' }, 502, cors, 60);
    }
  },
};

function json(obj, status, cors, maxAge) {
  return new Response(typeof obj === 'string' ? obj : JSON.stringify(obj), {
    status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${Math.max(0, maxAge | 0)}` },
  });
}

// 保存：まず手元（mem）、なければ Cloudflare のキャッシュ（自分のドメインにつないだときだけ効く。workers.dev では何もしない）
const cacheUrl = key => `https://wx-relay.cache/${encodeURIComponent(key)}`;
async function load(key) {
  if (mem.has(key)) return mem.get(key);
  try {
    if (typeof caches === 'undefined') return null;
    const r = await caches.default.match(cacheUrl(key)); if (!r) return null;
    const e = await r.json(); mem.set(key, e); return e;
  } catch (e) { return null; }
}
function store(key, e, ctx, keepSec) {
  if (mem.size >= MEM_MAX) mem.delete(mem.keys().next().value);
  mem.set(key, e);
  try {
    if (typeof caches === 'undefined') return;
    const p = caches.default.put(cacheUrl(key), new Response(JSON.stringify(e), { headers: { 'Cache-Control': `public, max-age=${keepSec}` } }));
    if (ctx && ctx.waitUntil) ctx.waitUntil(p);
  } catch (err) { }
}

// ---- 天気 ----
async function wx(url, cors, ctx) {
  const lat = +url.searchParams.get('lat'), lon = +url.searchParams.get('lon');
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return json({ error: 'lat/lon' }, 400, cors, 3600);
  const la = lat.toFixed(2), lo = lon.toFixed(2), key = `wx:${la},${lo}`, now = Date.now();
  const old = await load(key);
  if (old && now < old.exp) return json(old.body, 200, cors, (old.exp - now) / 1000);
  if (old && old.wait && now < old.wait) return json(old.body, 200, cors, 300); // 429 などのあと、しばらく待つ

  const headers = { 'User-Agent': UA, 'Accept-Encoding': 'gzip, deflate' };
  if (old && old.lm) headers['If-Modified-Since'] = old.lm;
  const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${la}&lon=${lo}`, { headers });
  const exp = Math.max(now + 5 * 60e3, Date.parse(r.headers.get('Expires') || '') || now + 30 * 60e3);
  if (r.status === 304 && old) {
    const e = { ...old, exp, wait: 0 }; store(key, e, ctx, 6 * 3600); return json(e.body, 200, cors, (exp - now) / 1000);
  }
  if (r.status === 200 || r.status === 203) { // 203 = この版はもうすぐ終わる（それでも答えは使える。docs に切りかえ方を書く）
    const j = await r.json();
    const body = JSON.stringify(trim(j));
    const e = { body, exp, lm: r.headers.get('Last-Modified') || '', wait: 0 };
    store(key, e, ctx, 6 * 3600);
    return json(body, 200, { ...cors, 'X-Met-Status': String(r.status) }, (exp - now) / 1000);
  }
  // 429（多すぎ）・403・5xx など：古い答えがあればそれを返し、10分は聞きにいかない
  if (old) { store(key, { ...old, wait: now + 10 * 60e3 }, ctx, 6 * 3600); return json(old.body, 200, cors, 300); }
  return json({ error: 'met', status: r.status }, 502, cors, 60);
}
// 答えを小さくする：いまから8時間分、使う項目だけ
function trim(j) {
  const ts = ((j && j.properties && j.properties.timeseries) || []).slice(0, 8).map(t => ({
    time: t.time,
    data: {
      instant: { details: t.data && t.data.instant ? t.data.instant.details : {} },
      ...(t.data && t.data.next_1_hours ? { next_1_hours: { summary: t.data.next_1_hours.summary, details: t.data.next_1_hours.details } } : {}),
      ...(t.data && t.data.next_6_hours ? { next_6_hours: { summary: t.data.next_6_hours.summary } } : {}),
    },
  }));
  return { type: 'Feature', properties: { meta: { updated_at: j && j.properties && j.properties.meta && j.properties.meta.updated_at, credit: 'Data from MET Norway' }, timeseries: ts } };
}

// ---- 地名さがし ----
// Nominatim をよぶ。1秒に1回まで（同時に来たら、順番に 1.1秒ずつ あとにずらす）
async function nominatim(path) {
  const now = Date.now(), at = Math.max(now, lastNomi + 1100); lastNomi = at;
  if (at > now) await new Promise(res => setTimeout(res, at - now));
  return fetch(`https://nominatim.openstreetmap.org/${path}`, { headers: { 'User-Agent': UA, 'Referer': 'https://games.hajimaruyo.com/' } });
}
async function geo(url, cors, ctx) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100), lang = (url.searchParams.get('lang') || 'en').replace(/[^a-zA-Z-]/g, '').slice(0, 10) || 'en';
  if (!q) return json({ results: [] }, 200, cors, 3600);
  const key = `geo:${lang}:${q.toLowerCase()}`;
  const old = await load(key);
  if (old) return json(old.body, 200, cors, 86400);
  const r = await nominatim(`search?format=jsonv2&addressdetails=1&limit=6&accept-language=${lang}&q=${encodeURIComponent(q)}`);
  if (!r.ok) return json({ error: 'geo', status: r.status }, 502, cors, 60);
  const list = await r.json();
  const body = JSON.stringify({ results: (list || []).map(x => { const a = x.address || {}; return { name: x.name || String(x.display_name || '').split(',')[0], admin1: a.state || a.province || a.region || '', country: a.country || '', latitude: +(+x.lat).toFixed(4), longitude: +(+x.lon).toFixed(4) }; }), credit: '© OpenStreetMap contributors' });
  store(key, { body }, ctx, 30 * 86400);
  return json(body, 200, cors, 86400);
}

// ---- 緯度・経度から町の名前 ----（座標は天気と同じく小数2けたにまるめる）
async function rev(url, cors, ctx) {
  const p = url.searchParams, lat = +p.get('lat'), lon = +p.get('lon');
  if (!p.get('lat') || !p.get('lon') || !(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return json({ error: 'lat/lon' }, 400, cors, 3600);
  const lang = (p.get('lang') || 'en').replace(/[^a-zA-Z-]/g, '').slice(0, 10) || 'en';
  const la = lat.toFixed(2), lo = lon.toFixed(2), key = `rev:${lang}:${la},${lo}`;
  const old = await load(key);
  if (old) return json(old.body, 200, cors, 86400);
  const r = await nominatim(`reverse?format=jsonv2&addressdetails=1&zoom=10&accept-language=${lang}&lat=${la}&lon=${lo}`);
  if (!r.ok) return json({ error: 'rev', status: r.status }, 502, cors, 60);
  const body = JSON.stringify({ name: townOf(await r.json()), credit: '© OpenStreetMap contributors' }); // 海の上などは name が空
  store(key, { body }, ctx, 30 * 86400);
  return json(body, 200, cors, 86400);
}
// そらタブの newtab.js の townOf と同じ
function townOf(x) {
  const a = (x && x.address) || {};
  return a.city || a.town || a.village || a.municipality || a.county || a.state || a.province || '';
}
