/*
 * そらタブ（Sky Tab）— 新しいタブを開くたびに、いまの時刻と天気の空が見えるページ
 * 空と景色は engine.js（もよう・背景メーカーと同じ部品）でプログラムが描きます。
 * Chrome 拡張では chrome.storage と chrome.search を使い、ふつうのページでは localStorage と Google 検索に切りかえます。
 * テスト用: ?hour=18.5&weather=rain&land=sea&season=summer&lang=en（&still=1 で動きを止める、&moon=0.2 で月の形）
 * 音は sound.js（最初は切ってある）
 * 天気: ノルウェー気象局（MET Norway）。地名さがし: OpenStreetMap Nominatim（2026-12-04 に Open-Meteo から切りかえ）
 */
(function () {
  'use strict';
  var B = window.Backdrop;
  var hasChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  var KEY = 'soratab-v1';
  var T = {
    ja: {
      settings: 'せってい', place: '天気の場所', useHere: 'いまの場所を使う', noWeather: '天気を使わない', localSky: '空の明るさを、その場所の時間に合わせる（時計はそのまま）', local: '現地 {0}', cityPh: '都市の名前（例: 大阪）', find: 'さがす',
      scenery: 'けしき', display: '表示', h12: '12時間表示（午前・午後）', showSearch: '検索ボックスを出す', anim: '雲・雨・雪・花火などを動かす', sound: '音', soundOn: '雨・波・風などの音を鳴らす', volume: '大きさ', soundTip: '音を鳴らす', soundOff: '音を止める', soundWait: '画面を1回押すと、音が鳴ります', language: 'ことば',
      privacy: '天気を使うときだけ、場所（緯度・経度。約1kmにまるめたもの）を ノルウェー気象局（MET Norway）に送ります。「いまの場所を使う」を押したときは、町の名前を出すために、同じまるめた場所を OpenStreetMap の地名さがし（Nominatim）にも送ります。都市の名前でさがすときは、その名前を Nominatim に送ります。どれも はじまるよ の中継サーバーを通すことがあります。それ以外は、この端末の中だけで動きます。天気: Data from MET Norway（CC BY 4.0）／地名: © OpenStreetMap contributors',
      close: 'とじる', search: '検索', noPlace: '場所が決まっていません（天気なし）', notFound: '見つかりませんでした', geoFail: '場所がわかりませんでした。都市の名前でさがすこともできます。',
      here: 'いまの場所', near: '{0}のあたり', locating: '場所を調べています…', noTown: '場所は取れましたが、町の名前は出せませんでした。天気はこの場所のものです。',
      geoBlocked: 'ブラウザが、このページに場所を教えないようにしています。次のようにすると使えます。',
      geoStepsSite: ['アドレス欄の左はしの印を押す', '「位置情報」をオンにする（見あたらないときは「サイトの設定」を開き、「位置情報」を「許可する」に）', 'このページにもどり、もう一度「いまの場所を使う」を押す'],
      geoStepsExt: ['下の「許可の画面を開く」を押す', '「位置情報」を「許可する」に変える', 'このタブにもどり、もう一度「いまの場所を使う」を押す'],
      geoOpen: '許可の画面を開く', geoAsk: 'まだ許可されていません。もう一度「いまの場所を使う」を押し、ブラウザに聞かれたら許可を選んでください。',
      geoOs: { win: 'パソコンの位置情報が切れているかもしれません。Windows の「設定」→「プライバシーとセキュリティ」→「位置情報」で、「位置情報サービス」と、アプリ（デスクトップ アプリも）に位置情報を許可する項目をオンにしてください。', mac: 'パソコンの位置情報が切れているかもしれません。Mac の「システム設定」→「プライバシーとセキュリティ」→「位置情報サービス」で、使っているブラウザをオンにしてください。', other: '端末の位置情報が切れているかもしれません。端末の設定で、位置情報と、ブラウザへの許可をオンにしてください。' },
      geoCity: '都市の名前でさがすこともできます。',
      morning: 'おはようございます', day: 'こんにちは', evening: 'こんばんは', night: 'おやすみなさい',
      am: '午前', pm: '午後',
      w: { clear: 'はれ', cloudy: 'くもり', rain: 'あめ', snow: 'ゆき', fog: 'きり', storm: 'かみなり' },
      landPick: '自分で選ぶ（いつも同じ）', landFit: 'この場所に合うけしき（いつも同じ）', landOther: 'ほかのけしき（場所や季節に合わない）', landAuto: '選んだ場所に合うけしきが、日がわりで出ます。きょうは「{0}」です。', landAny: '14のけしきが、日がわりで出ます。きょうは「{0}」です。天気の場所を決めると、そこに合うけしきだけになります。',
      landFixed: 'いつも「{0}」が出ます。日がわりにしたいときは、一番上の「おまかせ」を選んでください。',
      landOdd: 'いつも「{0}」が出ます。選んだ場所や、いまの季節には合わないけしきです。合わせたいときは、「おまかせ」か「この場所に合うけしき」から選んでください。',
      l: { auto: 'おまかせ（場所に合わせて日がわり）', mountains: 'やま', sea: 'うみ', lake: 'みずうみ', paddy: '田んぼと里山', falls: '森と滝', flowers: '花畑', hills: 'おか', city: 'まち', oldtown: '古い町並み', island: '南の島', snowland: '雪国', desert: 'さばく', savanna: '草原', ice: '北の海と氷', none: 'そらだけ' }
    },
    en: {
      settings: 'Settings', place: 'Weather location', useHere: 'Use my location', noWeather: 'No weather', localSky: 'Match the sky to the local time there (the clock stays the same)', local: 'Local time {0}', cityPh: 'City name (e.g. Paris)', find: 'Search',
      scenery: 'Scenery', display: 'Display', h12: '12-hour clock', showSearch: 'Show search box', anim: 'Animate clouds, rain, snow and fireworks', sound: 'Sound', soundOn: 'Play rain, waves, wind and more', volume: 'Volume', soundTip: 'Turn sound on', soundOff: 'Turn sound off', soundWait: 'Click anywhere once to start the sound', language: 'Language',
      privacy: 'Only when weather is on, your location (latitude and longitude, rounded to about 1 km) is sent to MET Norway, the Norwegian Meteorological Institute. When you press "Use my location", the same rounded location is also sent to OpenStreetMap Nominatim to show the name of your town. A city name you search for is sent to Nominatim too. All of these may pass through a small hajimaruyo relay server. Everything else stays on this device. Weather: Data from MET Norway (CC BY 4.0) / Places: © OpenStreetMap contributors',
      close: 'Close', search: 'Search the web', noPlace: 'No location set (weather off)', notFound: 'No results', geoFail: 'Could not get your location. You can also search by city name.',
      here: 'My location', near: 'Near {0}', locating: 'Finding your location…', noTown: 'Got your location, but could not find the name of the town. The weather is for this location.',
      geoBlocked: 'Your browser is blocking location for this page. To allow it:',
      geoStepsSite: ['Click the icon at the left end of the address bar', 'Turn on "Location" (if you don\'t see it, open "Site settings" and set "Location" to "Allow")', 'Come back to this page and press "Use my location" again'],
      geoStepsExt: ['Press "Open permission settings" below', 'Change "Location" to "Allow"', 'Come back to this tab and press "Use my location" again'],
      geoOpen: 'Open permission settings', geoAsk: 'Location is not allowed yet. Press "Use my location" again and choose to allow it when the browser asks.',
      geoOs: { win: 'Location may be turned off on your computer. In Windows Settings > Privacy & security > Location, turn on "Location services" and the options that let apps (including desktop apps) access your location.', mac: 'Location may be turned off on your computer. In System Settings > Privacy & Security > Location Services, turn on your browser.', other: 'Location may be turned off on your device. In the device settings, turn on location and allow it for your browser.' },
      geoCity: 'You can also search by city name.',
      morning: 'Good morning', day: 'Good afternoon', evening: 'Good evening', night: 'Good night',
      am: 'AM', pm: 'PM',
      w: { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow', fog: 'Fog', storm: 'Thunderstorm' },
      landPick: 'Choose one (always the same)', landFit: 'Fits this place (always the same)', landOther: 'Others (do not fit the place or season)', landAuto: 'Scenery that fits your chosen place, changing every day. Today: {0}.', landAny: 'One of 14 sceneries, changing every day. Today: {0}. Set a weather location to see only the ones that fit it.',
      landFixed: 'Always shows {0}. For a daily change, choose "Automatic" at the top of the list.',
      landOdd: 'Always shows {0}, which does not fit the chosen place or the current season. To match them, choose "Automatic" or one under "Fits this place".',
      l: { auto: 'Automatic (fits the place, changes daily)', mountains: 'Mountains', sea: 'Sea', lake: 'Lake', paddy: 'Rice fields', falls: 'Forest waterfall', flowers: 'Flower fields', hills: 'Hills', city: 'City', oldtown: 'Old Japanese town', island: 'Tropical island', snowland: 'Snow village', desert: 'Desert', savanna: 'Savanna', ice: 'Northern sea ice', none: 'Sky only' }
    }
  };
  var q = new URLSearchParams(location.search);
  var cfg = { lang: 'auto', land: 'auto', h12: false, showSearch: true, anim: true, sound: false, vol: 0.5, localSky: false, place: null, wx: null };
  var $ = function (id) { return document.getElementById(id); };

  function L() {
    var l = q.get('lang') || cfg.lang;
    if (l === 'auto') l = /^ja/i.test(navigator.language || '') ? 'ja' : 'en';
    return T[l] ? T[l] : T.en;
  }
  function langCode() { return L() === T.ja ? 'ja' : 'en'; }

  // ---- 保存 ----
  function load(cb) {
    if (hasChrome) chrome.storage.local.get(KEY, function (r) { if (r && r[KEY]) merge(r[KEY]); cb(); });
    else { try { merge(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {} cb(); }
  }
  function merge(o) { for (var k in o) if (k in cfg) cfg[k] = o[k]; }
  function save() {
    if (hasChrome) { var o = {}; o[KEY] = cfg; chrome.storage.local.set(o); }
    else { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
  }

  // ---- 時刻と空 ----
  function nowHour() {
    if (q.get('hour')) return +q.get('hour');
    var z = cfg.localSky && zoneTime(); if (z) return z.h + z.m / 60;
    var d = new Date(); return d.getHours() + d.getMinutes() / 60;
  }
  function daySeed() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  // 選んだ場所の現地の時刻。時間帯は tz.js が端末の中で調べる（外には送らない）。わからなければ null
  var zone = { key: '', name: '' };
  function zoneTime() {
    var p = cfg.place; if (!p) return null;
    try {
      var key = p.lat + ',' + p.lon;
      if (zone.key !== key) zone = { key: key, name: tzlookup(p.lat, p.lon) };
      var o = {}, now = new Date();
      new Intl.DateTimeFormat('en-US', { timeZone: zone.name, hourCycle: 'h23', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).forEach(function (x) { o[x.type] = +x.value; });
      return { h: o.hour, m: o.minute, day: o.day, week: now.toLocaleDateString(langCode() === 'ja' ? 'ja-JP' : 'en-US', { timeZone: zone.name, weekday: 'short' }) };
    } catch (e) { return null; }
  }
  // 選んだ場所の気候（おおまかに）。DRY は乾いた砂漠のある所 [南, 北, 西, 東]
  var DRY = [[15, 32, -17, 36], [12, 33, 36, 60], [24, 32, 60, 73], [36, 45, 76, 108], [31, 37, -118, -106], [24, 31, -115, -103], [-29, -4, -82, -68], [-30, -17, 12, 22], [-31, -19, 116, 142]];
  // 田んぼと里山・古い町並みは 日本の家なので、九州〜北海道だけ。草原（サバンナ）は アフリカ・ブラジル高原・インド・オーストラリア北部
  var SATO = [[30, 41.5, 128.5, 142.5], [41.4, 45.6, 139.3, 146]], SAVANNA = [[-30, 15, -17, 45], [-24, -5, -60, -40], [10, 24, 73, 84], [-19, -11, 123, 146]];
  function inBox(l, n, e) { return l.some(function (b) { return n >= b[0] && n <= b[1] && e >= b[2] && e <= b[3]; }); }
  function climate(p) {
    var a = Math.abs(p.lat), n = p.lat, e = p.lon;
    // 冬に雪景色が似合う所。同じ緯度でも、日本のある東アジアは寒く、ヨーロッパと北米の西海岸は暖かい
    var snowLat = n < 0 ? 38 : e >= 100 && e <= 150 ? 34 : e >= -12 && e <= 45 ? 44 : e >= -130 && e <= -115 ? 45 : 38;
    // 冬に 流氷やオーロラが似合う所（北海道は だいたい札幌より北。ほかは もっと北・南）
    var iceLat = n < 0 ? 60 : e >= 130 ? 43 : e >= -12 && e <= 45 ? 59 : 50;
    return { dry: inBox(DRY, n, e), sato: inBox(SATO, n, e), savanna: inBox(SAVANNA, n, e), hot: a < 23.5, warm: a < 28, snow: a >= snowLat, ice: a >= iceLat };
  }
  // 季節。場所が決まっていれば場所に合わせる（南半球は半年ずらす。砂漠と熱帯は季節の飾りなし、沖縄のような暖かい所は冬の雪なし）
  function seasonNow() {
    if (q.get('season')) return q.get('season');
    var p = cfg.place; if (!p) return 'auto';
    var c = climate(p); if (c.dry || c.hot) return 'none';
    var m = (new Date().getMonth() + (p.lat < 0 ? 6 : 0)) % 12;
    var s = m >= 2 && m <= 4 ? 'spring' : m >= 5 && m <= 7 ? 'summer' : m >= 8 && m <= 10 ? 'autumn' : 'winter';
    return s === 'winter' && c.warm ? 'none' : s;
  }
  // あとから有料のパックにする予定のけしき（日本の景色・世界の景色）。お店に出す無料版（FREE_ONLY が true）では、一覧にも日がわりにも出さない。
  // お試しページと お試し用の zip では全部出す。true に変えるのは build.sh だけ
  var FREE_ONLY = false, PACKS = ['lake', 'paddy', 'oldtown', 'falls', 'ice', 'flowers'];
  function hasLand(k) { return !FREE_ONLY || PACKS.indexOf(k) < 0; }
  // 日がわりで出すけしき。場所が決まっていれば、そこに合うものだけ
  function landsFor(p) { return fitLands(p).filter(hasLand); }
  function fitLands(p) {
    if (!p) return ['mountains', 'sea', 'hills', 'city', 'lake', 'paddy', 'falls', 'flowers', 'oldtown', 'island', 'snowland', 'desert', 'savanna', 'ice'];
    var c = climate(p);
    if (c.dry) return ['desert', 'city', 'sea'];
    var l = ['mountains', 'sea', 'hills', 'city'];
    if (c.warm) l.push('island'); else { l.push('lake', 'falls'); if (!(c.snow && seasonNow() === 'winter')) l.push('flowers'); } // 雪の降る所の冬は 花畑を出さない
    // みずうみ・森と滝は もみの林なので、一年中暖かい所には出さない
    if (c.sato) l.push('paddy', 'oldtown');
    if (c.savanna) l.push('savanna');
    if (c.snow && seasonNow() === 'winter') l.push('snowland');
    if (c.ice && (seasonNow() === 'winter' || Math.abs(p.lat) >= 66)) l.push('ice');
    return l;
  }
  function landNow() {
    if (q.get('land') && hasLand(q.get('land'))) return q.get('land');
    if (!hasLand(cfg.land)) cfg.land = 'auto';
    if (cfg.land !== 'auto') return cfg.land;
    var lands = landsFor(cfg.place);
    return lands[daySeed() % lands.length];
  }
  function weatherNow() {
    if (q.get('weather')) return q.get('weather');
    return cfg.place && cfg.wx ? cfg.wx.kind : 'clear';
  }

  // 月の満ち欠け（0 新月、0.5 満月）。2000年1月6日の新月から数える
  function moonPhase() { return q.get('moon') ? +q.get('moon') : (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588) % 1 + 1) % 1; }
  var calmMq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function live() { return cfg.anim && !q.get('still') && !calmMq.matches; }
  var CLOUDS = daySeed() * 25 + new Date().getHours(); // 雲の形は タブを開いた時間でかわる（開いているあいだは同じ）

  var sky = $('sky'), fx = $('fx'), fb = $('fxBack'), ff = $('fxFire'), cl = $('clouds'), landC = $('ground'), lastSky = '';
  function drawSky(force) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    var hour = Math.round(nowHour() * 12) / 12; // 5分ごとに描きなおす
    var key = [w, h, hour, weatherNow(), landNow(), seasonNow(), live()].join('|');
    if (!force && key === lastSky) return;
    lastSky = key; landNote(); // 日付が変わると、おまかせのけしきも変わる
    sky.width = w; sky.height = h; fx.width = fb.width = ff.width = w; fx.height = fb.height = ff.height = h; landC.width = w; landC.height = h;
    // 空・雲・けしきを 3枚に分けて描き、雲だけ ゆっくり流す（雲は よこに つなぎ目なしで 2まい ならべる）
    var o = { type: 'sky', hour: hour, weather: weatherNow(), land: landNow(), seed: daySeed(), season: seasonNow(), calm: true, live: live(), moonPhase: moonPhase(), cloudSeed: CLOUDS };
    scene = o;
    o.layer = 'back'; B.render(sky, o);
    o.layer = 'front'; B.render(landC, o);
    var one = document.createElement('canvas'); one.width = w; one.height = h;
    o.layer = 'clouds'; B.render(one, o);
    cl.width = w * 2; cl.height = h;
    var cc = cl.getContext('2d'); cc.drawImage(one, 0, 0); cc.drawImage(one, w, 0);
    setDrift(); startFx(); sound();
    var k = B.skyAt(hour);
    document.body.style.background = k.top;
  }

  function setDrift() {
    cl.classList.toggle('drift', live());
    cl.style.setProperty('--drift', Math.round(innerWidth / 1.2) + 's'); // 1秒に 約1.2px
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function drawClock() {
    var d = new Date(), t = L(), hh = d.getHours(), mm = d.getMinutes();
    if (q.get('hour')) { var hq = +q.get('hour'); hh = Math.floor(hq); mm = Math.round((hq % 1) * 60); }
    var c = $('clock');
    if (cfg.h12) c.innerHTML = (hh % 12 || 12) + ':' + pad(mm) + '<small>' + (hh < 12 ? t.am : t.pm) + '</small>';
    else c.textContent = hh + ':' + pad(mm);
    $('greet').textContent = hh < 4 ? t.night : hh < 11 ? t.morning : hh < 17 ? t.day : hh < 23 ? t.evening : t.night;
    $('date').textContent = d.toLocaleDateString(langCode() === 'ja' ? 'ja-JP' : undefined, { month: 'long', day: 'numeric', weekday: 'long' });
    var wx = $('wx');
    if (cfg.place && (cfg.wx || cfg.localSky)) {
      wx.textContent = placeName() + (cfg.wx ? '  ' + t.w[cfg.wx.kind] + (cfg.wx.temp != null ? '  ' + Math.round(cfg.wx.temp) + '°' : '') : '');
      // 現地の時刻。手元の時計と同じときは出さない
      var z = cfg.localSky && zoneTime();
      if (z && (z.h !== d.getHours() || z.m !== d.getMinutes() || z.day !== d.getDate())) {
        var zt = cfg.h12 ? (langCode() === 'ja' ? (z.h < 12 ? t.am : t.pm) + (z.h % 12 || 12) + ':' + pad(z.m) : (z.h % 12 || 12) + ':' + pad(z.m) + ' ' + (z.h < 12 ? t.am : t.pm)) : z.h + ':' + pad(z.m);
        if (z.day !== d.getDate()) zt = langCode() === 'ja' ? z.day + '日（' + z.week + '）' + zt : z.week + ' ' + zt;
        var sm = document.createElement('small'); sm.textContent = t.local.replace('{0}', zt); wx.appendChild(sm);
      }
    } else if (q.get('weather')) wx.textContent = t.w[q.get('weather')] || '';
    else wx.textContent = '';
  }

  // ---- 天気（ノルウェー気象局 MET Norway の予報 Locationforecast 2.0。Data from MET Norway, CC BY 4.0） ----
  // WX_RELAY に中継（Cloudflare Worker、tools/wx-relay/worker.js）のアドレスを入れると、天気も地名さがしもそこを通す。空なら直接よぶ
  var WX_RELAY = 'https://hajimaruyo-wx.hajimaruyo.workers.dev';
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function viaRelay(path, direct) { return WX_RELAY ? getJSON(WX_RELAY + path).catch(function () { return getJSON(direct); }) : getJSON(direct); }
  // MET の天気の名前（symbol_code、例 partlycloudy_day）→ このタブの6種類
  function kindOfSym(sym, cloud) {
    var b = String(sym || '').replace(/_(day|night|polartwilight)$/, '');
    if (!b) return cloud >= 45 ? 'cloudy' : 'clear';
    if (/thunder/.test(b)) return 'storm';
    if (/snow|sleet/.test(b)) return 'snow';
    if (/rain/.test(b)) return 'rain';
    if (b === 'fog') return 'fog';
    if (b === 'partlycloudy' || b === 'cloudy') return 'cloudy';
    return 'clear';
  }
  function fetchWeather(force) {
    if (!cfg.place) return;
    if (!force && cfg.wx && Date.now() - cfg.wx.at < 30 * 60 * 1000) return;
    var q = 'lat=' + cfg.place.lat.toFixed(2) + '&lon=' + cfg.place.lon.toFixed(2);
    viaRelay('/wx?' + q, 'https://api.met.no/weatherapi/locationforecast/2.0/compact?' + q).then(function (j) {
      var ts = j && j.properties && j.properties.timeseries; if (!ts || !ts.length) return;
      var e = ts[0], now = Date.now();
      for (var i = 0; i < ts.length; i++) { if (Date.parse(ts[i].time) <= now) e = ts[i]; else break; }
      var d = e.data && e.data.instant && e.data.instant.details; if (!d) return;
      var s = (e.data.next_1_hours || e.data.next_6_hours || {}).summary;
      cfg.wx = { kind: kindOfSym(s && s.symbol_code, d.cloud_area_fraction || 0), temp: d.air_temperature, at: Date.now() };
      save(); drawSky(); drawClock();
    }).catch(function () {});
  }
  // 「いまの場所」は、町の名前がわかれば「大阪市のあたり」、わからなければ「いまの場所」と出す
  function placeName() {
    var p = cfg.place, t = L();
    return !p.here ? p.name : p.name ? t.near.replace('{0}', function () { return p.name; }) : t.here;
  }
  // 緯度・経度 → 町の名前（約1kmにまるめて送る。「いまの場所を使う」を押したときだけ）
  function townName(lat, lon) {
    var g = 'lat=' + lat.toFixed(2) + '&lon=' + lon.toFixed(2), lang = langCode();
    return (WX_RELAY ? getJSON(WX_RELAY + '/rev?' + g + '&lang=' + lang).catch(function () { return null; }) : Promise.resolve(null)).then(function (j) {
      return j || getJSON('https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=10&accept-language=' + lang + '&' + g).then(function (x) { return { name: townOf(x) }; });
    }).then(function (j) { return j.name || ''; });
  }
  // tools/wx-relay/worker.js の townOf と同じ
  function townOf(x) {
    var a = (x && x.address) || {};
    return a.city || a.town || a.village || a.municipality || a.county || a.state || a.province || '';
  }
  // 地名さがし（OpenStreetMap Nominatim）の答えを {name, admin1, country, latitude, longitude} にそろえる
  function nomi(list) {
    return { results: (list || []).map(function (x) {
      var a = x.address || {};
      return { name: x.name || (x.display_name || '').split(',')[0], admin1: a.state || a.province || a.region || '', country: a.country || '', latitude: +(+x.lat).toFixed(4), longitude: +(+x.lon).toFixed(4) };
    }) };
  }

  // ---- 動くもの（雨・雪・花びら・もみじ・水のきらめき ＝ 手前の fx、星のまたたき ＝ 雲の うしろの fxBack、花火 ＝ 雲の手前・けしきの うしろの fxFire） ----
  var scene = null, fxRaf = 0, fxRun = 0;
  function rand(a, b) { return a + Math.random() * (b - a); }
  function startFx() {
    var run = ++fxRun, ctx = fx.getContext('2d'), bc = fb.getContext('2d'), fc = ff.getContext('2d'), W = fx.width, H = fx.height, S = Math.sqrt(W * H) / 1000;
    cancelAnimationFrame(fxRaf); ctx.clearRect(0, 0, W, H); bc.clearRect(0, 0, W, H); fc.clearRect(0, 0, W, H);
    if (!scene || !live() || document.hidden) return;
    var w = scene.weather, I = B.skyInfo(W, H, scene), k = I.k.light, i, tint = (1 - k) * 0.45;
    var wet = w === 'rain' || w === 'storm', snow = w === 'snow', drops = [], flakes = [], bits = [], glints = [], flies = [], flock = [], dust = [], flits = [], fallW = [], stars = [], shows = [];
    if (wet) for (i = 0; i < (w === 'storm' ? 300 : 190); i++) drops.push({ x: Math.random() * W * 1.15, y: Math.random() * H, z: Math.random() });
    if (snow) for (i = 0; i < 190; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, z: Math.pow(Math.random(), 1.6), p: Math.random() * 6.28 });
    if (!wet && !snow && I.fall) {
      var sp = I.fall === 'spring', cols = sp ? ['#ffd3df', '#ffb9cd', '#ffe6ed'] : B.LEAVES;
      for (i = 0; i < (sp ? 46 : 20); i++) bits.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), r: Math.random() * 6.28, vr: rand(-0.022, 0.022), p: Math.random() * 6.28, c: B.rgba(B.mix(cols[i % cols.length], I.mid, tint), 0.92) });
    }
    // 水のきらめき。陸のある側（光の反対がわ）には出さない
    var L = I.light, right = L && L.x > W / 2, lit = (I.shine == null ? 1 : I.shine) * (I.sun ? 1 - I.wt[3] * 0.8 : 0.5 * (1 - I.wt[3]));
    if (I.water) for (i = 0; i < 64; i++) glints.push({ t: Math.random(), first: true });
    function newGlint(g) {
      var u = Math.pow(Math.random(), 1.4), near = L && lit > 0.1 && Math.random() < 0.6, x;
      g.y = I.water[0] + u * (I.water[1] - I.water[0]);
      if (near) x = L.x + (Math.random() + Math.random() - 1) * (16 + u * 120) * S;
      else x = scene.land === 'city' ? Math.random() * W : right ? rand(0.46, 1) * W : rand(0, 0.54) * W;
      if (scene.land === 'lake' || scene.land === 'falls') { var bank = 0.4 * Math.pow(u, 0.7); x = Math.max(bank * W, Math.min((1 - bank) * W, near ? x : rand(bank, 1 - bank) * W)); } // 左右の岸をよける
      g.x = x; g.len = (4 + u * 30) * S * rand(0.5, 1.2); g.th = (0.7 + u * 2) * S; g.a = near ? 0.85 * lit : 0.2 + 0.18 * k; g.sp = rand(0.006, 0.014);
      g.c = near ? B.mix(L.col, '#ffffff', 0.4) : B.mix(I.bottom, '#ffffff', 0.45);
    }
    if (I.night > 0.25) for (i = 0; i < 26; i++) stars.push({ x: Math.random() * W, y: Math.random() * I.horizon * 0.8, p: Math.random() * 6.28, v: rand(0.012, 0.035), r: rand(5, 11) * S });
    if (I.flies) for (i = 0; i < 28; i++) flies.push({ x: Math.random() * W, y: rand(0.755, 0.975) * H, p: Math.random() * 6.28, v: rand(0.016, 0.03), a: Math.random() * 6.28 });
    var bird = { x: rand(0.1, 0.5) * W, y: rand(0.42, 0.52) * H, d: Math.random() < 0.5 ? 1 : -1 }; // 草原・北の海・古い町の空を わたる鳥の群れ
    if (/^(savanna|ice|oldtown)$/.test(scene.land) && !wet && !snow && w !== 'fog' && I.night < 0.3) for (i = 0; i < (scene.land === 'savanna' ? 7 : scene.land === 'ice' ? 4 : 3); i++) { var side = i % 2 ? 1 : -1, n = Math.ceil(i / 2); flock.push({ x: -n * 24 * S + rand(-4, 4) * S, y: side * n * 9 * S + rand(-3, 3) * S, p: Math.random() * 6.28, r: rand(6.5, 8.5) * S }); }
    if (scene.land === 'ice' && w === 'clear' && I.night < 0.3) for (i = 0; i < 44; i++) dust.push({ x: Math.random() * W, y: rand(0.3, 1) * H, p: Math.random() * 6.28, v: rand(0.03, 0.07), z: Math.random() }); // 空気の中で光る 氷のつぶ
    if (scene.land === 'flowers' && !wet && !snow && w !== 'fog' && I.night < 0.3) for (i = 0; i < 6; i++) flits.push({ x: Math.random() * W, y: rand(0.78, 0.94) * H, a: Math.random() * 6.28, p: Math.random() * 6.28, c: ['#ffffff', '#ffe066', '#ffffff', '#8fc7ff', '#ffb45c', '#ffffff'][i] }); // ちょうちょ
    var D = I.drop; if (D) for (i = 0; i < 60; i++) fallW.push({ k: rand(-0.92, 0.92), t: Math.random(), z: Math.random() }); // 落ちる水のすじ
    var fire = I.fire, aur = I.aurora > 0.02, nextFire = 500, sky2 = stars.length || fire || aur;
    if (!drops.length && !flakes.length && !bits.length && !glints.length && !flies.length && !flock.length && !dust.length && !flits.length && !D && !sky2) return;
    var last = performance.now(), flash = 0, gust = 0, gushT = 0, aurT = Math.random() * 60, backWait = 0;

    // 花火の場所。月・時計・ほかの花火に 重ならず、画面からも はみ出さない所をさがす
    function place() {
      // 時計の文字にかからない所をえらぶ（英語の AM/PM やスマホの幅でも）
      var p, n = 0, m = I.moon, k = W / window.innerWidth, c = $('clock'), rg = document.createRange(); rg.selectNodeContents(c); var b = rg.getBoundingClientRect(), pad = 14;
      var hitsClock = function (o) { var dx = Math.max(b.left - pad - o.x / k, 0, o.x / k - b.right - pad), dy = Math.max(b.top - pad - o.y / k, 0, o.y / k - b.bottom - pad); return Math.hypot(dx, dy) < o.R / k; };
      do {
        p = { R: rand(0.62, 1) * Math.min(W * 0.14, H * 0.18) }; p.x = Math.random() < 0.5 ? rand(p.R * 1.05, W * 0.3) : rand(W * 0.7, W - p.R * 1.05); p.y = rand(p.R * 1.1, H * 0.46);
      } while (++n < 60 && (hitsClock(p) || (m && Math.hypot(p.x - m.x, p.y - m.y) < p.R + 40 * S) || shows.some(function (o) { return Math.hypot(p.x - o.x, p.y - o.y) < p.R + o.R; })));
      return p;
    }

    function step(now) {
      if (run !== fxRun) return;
      var ms = Math.min(50, now - last), dt = ms / 16.7; last = now; gust += 0.006 * dt;
      var wind = Math.sin(gust) * 0.6 + Math.sin(gust * 2.7) * 0.4;
      ctx.clearRect(0, 0, W, H);
      if (glints.length) glints.forEach(function (g) {
        if (g.first || g.t >= 1) { var t0 = g.first ? g.t : 0; newGlint(g); g.first = false; g.t = t0; }
        g.t += g.sp * dt; var a = Math.sin(Math.PI * Math.min(1, g.t)) * g.a; if (a <= 0.01) return;
        ctx.fillStyle = B.rgba(g.c, a); ctx.beginPath(); ctx.moveTo(g.x - g.len, g.y); ctx.quadraticCurveTo(g.x, g.y - g.th, g.x + g.len, g.y); ctx.quadraticCurveTo(g.x, g.y + g.th * 0.7, g.x - g.len, g.y); ctx.fill();
      });
      flies.forEach(function (o) { // ほたる。ゆっくり光って、ゆっくり消える
        o.p += o.v * dt; o.a += rand(-0.09, 0.09) * dt; o.x += Math.cos(o.a) * 0.32 * S * dt; o.y += Math.sin(o.a) * 0.16 * S * dt;
        if (o.y < H * 0.75 || o.y > H * 0.98) o.a = -o.a; o.y = Math.max(H * 0.75, Math.min(H * 0.98, o.y)); o.x = (o.x + W) % W;
        var a = Math.pow(Math.max(0, Math.sin(o.p)), 1.6); if (a > 0.03) B.firefly(ctx, o.x, o.y, S, a);
      });
      if (D) { // 滝。だんだん速く落ちる水のすじと、下の しぶき
        var hh = D.y1 - D.y0; ctx.lineCap = 'round';
        fallW.forEach(function (o) {
          o.t += (0.006 + 0.011 * Math.sqrt(o.t)) * dt; if (o.t >= 1) { o.t = 0; o.k = rand(-0.92, 0.92); }
          var y = D.y0 + o.t * hh, y2 = Math.min(D.y1, y + (0.05 + 0.1 * o.t) * hh), x = D.x + o.k * D.w / 2 * (0.86 + 0.42 * o.t), a = Math.min(1, o.t * 8) * (0.35 + 0.65 * k);
          ctx.strokeStyle = o.z < 0.3 ? B.rgba(B.mix('#6fa6c0', I.mid, 0.3), 0.3 * a) : B.rgba('#ffffff', (0.3 + 0.35 * o.z) * a); ctx.lineWidth = (0.9 + o.z * 2) * S; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(D.x + o.k * D.w / 2 * (0.86 + 0.42 * (y2 - D.y0) / hh), y2); ctx.stroke();
        });
        gushT += 0.012 * dt; for (var m = 0; m < 6; m++) { var gt = (gushT + m / 6) % 1, gx = D.x + Math.sin(m * 2.4) * D.w * 0.75; B.puff(ctx, gx + wind * gt * 14 * S, D.y1 - gt * 34 * S, D.w * (0.4 + gt * 0.5), (12 + gt * 18) * S, B.mix('#ffffff', I.mid, tint), 0.3 * Math.sin(Math.PI * gt) * (0.4 + 0.6 * k), 0); }
      }
      flits.forEach(function (o) {
        o.p += 0.26 * dt; o.a += rand(-0.14, 0.14) * dt; o.x += Math.cos(o.a) * 0.75 * S * dt; o.y += (Math.sin(o.a) * 0.4 + Math.sin(o.p * 0.5) * 0.5) * S * dt;
        if (o.y < H * 0.76 || o.y > H * 0.96) o.a = -o.a; o.y = Math.max(H * 0.76, Math.min(H * 0.96, o.y)); o.x = (o.x + W) % W;
        var r = (3.5 + (o.y / H - 0.76) * 22) * S, f = 0.25 + 0.75 * Math.abs(Math.sin(o.p)); ctx.fillStyle = B.rgba(B.mix(o.c, I.mid, tint), 0.95); ctx.beginPath();
        [-1, 1].forEach(function (d) { ctx.moveTo(o.x, o.y); ctx.bezierCurveTo(o.x + d * r * f * 0.4, o.y - r * 1.2, o.x + d * r * f * 1.5, o.y - r * 1.1, o.x + d * r * f * 1.1, o.y - r * 0.1); ctx.bezierCurveTo(o.x + d * r * f * 1.2, o.y + r * 0.7, o.x + d * r * f * 0.3, o.y + r * 0.8, o.x, o.y); }); ctx.fill();
        ctx.strokeStyle = 'rgba(60,45,40,0.8)'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.moveTo(o.x, o.y - r * 0.35); ctx.lineTo(o.x, o.y + r * 0.4); ctx.stroke();
      });
      dust.forEach(function (o) {
        o.p += o.v * dt; o.y += (0.12 + o.z * 0.2) * S * dt; o.x += (0.15 + wind * 0.2) * S * dt; if (o.y > H) { o.y = H * 0.3; o.x = Math.random() * W; } if (o.x > W) o.x = 0;
        var a = Math.pow(Math.max(0, Math.sin(o.p)), 8); if (a < 0.05) return; var r = (2 + o.z * 3) * S; ctx.strokeStyle = 'rgba(255,255,255,' + a * 0.9 + ')'; ctx.lineWidth = 1.1 * S; ctx.beginPath(); ctx.moveTo(o.x - r, o.y); ctx.lineTo(o.x + r, o.y); ctx.moveTo(o.x, o.y - r); ctx.lineTo(o.x, o.y + r); ctx.stroke();
      });
      if (flock.length) {
        bird.x += bird.d * 0.55 * S * dt; if (bird.d > 0 ? bird.x > W * 1.5 : bird.x < -W * 0.5) { bird.d = -bird.d; bird.y = rand(0.42, 0.52) * H; }
        ctx.strokeStyle = B.rgba(B.mix('#2e3442', I.mid, 0.25 + tint * 0.5), 0.8); ctx.lineWidth = 1.5 * S; ctx.lineCap = 'round'; ctx.beginPath();
        flock.forEach(function (o) {
          o.p += 0.11 * dt; var up = Math.sin(o.p) * 0.55, x = bird.x + o.x * bird.d, y = bird.y + o.y + Math.sin(o.p * 0.13) * 3 * S, r = o.r;
          ctx.moveTo(x - r, y - r * up); ctx.quadraticCurveTo(x - r * 0.45, y - r * (0.3 + up * 0.7), x, y); ctx.quadraticCurveTo(x + r * 0.45, y - r * (0.3 + up * 0.7), x + r, y - r * up);
        });
        ctx.stroke();
      }
      bits.forEach(function (o) {
        o.p += 0.028 * dt; o.r += o.vr * dt; o.y += (0.45 + o.z * 0.65) * S * dt * (sp ? 1 : 1.25); o.x += ((0.35 + wind * 0.5) * (0.5 + o.z) + Math.sin(o.p) * 0.75) * S * dt;
        if (o.y > H + 12 * S) { o.y = -12 * S; o.x = Math.random() * W; } if (o.x > W + 12 * S) o.x = -12 * S; else if (o.x < -12 * S) o.x = W + 12 * S;
        (sp ? B.petal : B.leaf)(ctx, o.x, o.y, (sp ? 3.2 + o.z * 4.6 : 6 + o.z * 6.5) * S, o.r + Math.sin(o.p) * 0.5, Math.sin(o.p * 0.9 + o.z * 5), o.c);
      });
      flakes.forEach(function (o) {
        o.p += (0.012 + 0.01 * o.z) * dt; o.y += (0.45 + o.z * 1.7) * S * dt; o.x += (Math.sin(o.p) * 0.5 + wind * 0.5 * (0.4 + o.z)) * S * dt;
        if (o.y > H + 6 * S) { o.y = -6 * S; o.x = Math.random() * W; } if (o.x > W + 6 * S) o.x = -6 * S; else if (o.x < -6 * S) o.x = W + 6 * S;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + o.z * 0.42) + ')'; ctx.beginPath(); ctx.arc(o.x, o.y, (0.9 + o.z * 3.4) * S, 0, 6.283); ctx.fill();
      });
      if (wet) for (var b = 0; b < 3; b++) { // 遠い雨は細く うすく、近い雨は長く はっきり
        ctx.strokeStyle = 'rgba(222,234,248,' + [0.2, 0.32, 0.46][b] + ')'; ctx.lineWidth = [0.8, 1.15, 1.7][b] * S; ctx.lineCap = 'round'; ctx.beginPath();
        drops.forEach(function (o) {
          if (Math.min(2, Math.floor(o.z * 3)) !== b) return;
          var v = (11 + o.z * 17) * S * dt, sl = 0.13 + 0.05 * wind + (w === 'storm' ? 0.12 : 0), len = (9 + o.z * 24) * S; o.y += v; o.x -= v * sl;
          if (o.y - len > H) { o.y = -Math.random() * 40 * S; o.x = Math.random() * W * 1.3; }
          ctx.moveTo(o.x, o.y); ctx.lineTo(o.x + len * sl, o.y - len);
        });
        ctx.stroke();
      }
      if (w === 'storm') {
        if (flash <= 0 && Math.random() < 0.0022 * dt) { flash = 1; if (window.SkySound) SkySound.thunder(rand(0.45, 1)); }
        if (flash > 0) { ctx.fillStyle = 'rgba(235,240,255,' + (flash * 0.3) + ')'; ctx.fillRect(0, 0, W, H); flash -= 0.045 * dt; }
      }
      backWait += ms;
      if (sky2 && backWait > 30) { // うしろの空は 1秒に30回まで
        bc.clearRect(0, 0, W, H);
        if (aur) { aurT += backWait / 1000; B.aurora(bc, W, H, aurT, I.aurora); }
        stars.forEach(function (o) { o.p += o.v * backWait / 16.7; var a = Math.pow(Math.max(0, Math.sin(o.p)), 6); if (a > 0.03) B.puff(bc, o.x, o.y, o.r, o.r, '#e8efff', a * 0.75 * I.night, 0.04); });
        if (fire) {
          fc.clearRect(0, 0, W, H);
          nextFire -= backWait;
          if (nextFire <= 0) { var c = B.FIRE[Math.floor(Math.random() * B.FIRE.length)]; var fw = place(); fw.c = c; fw.t = 0; fw.up = rand(1350, 1750); fw.boom = false; shows.push(fw); if (window.SkySound) SkySound.whistle(fw.x / W * 1.4 - 0.7, fw.up / 1000); nextFire = rand(1300, 3800); }
          shows = shows.filter(function (f) {
            f.t += backWait;
            if (f.t < f.up) { var e = 1 - Math.pow(1 - f.t / f.up, 2), y = I.horizon + (f.y - I.horizon) * e; B.puff(fc, f.x, y, 5 * S, 13 * S, '#ffdf9e', 0.9 * (1 - e * 0.5), 0.05); return true; }
            if (!f.boom) { f.boom = true; if (window.SkySound) SkySound.boom(f.x / W * 1.4 - 0.7); }
            var t = (f.t - f.up) / 2300; if (t >= 1) return false;
            B.firework(fc, f.x, f.y, f.R, f.c[0], f.c[1], t, S); return true;
          });
        }
        backWait = 0;
      }
      fxRaf = requestAnimationFrame(step);
    }
    fxRaf = requestAnimationFrame(step);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { fxRun++; cancelAnimationFrame(fxRaf); }
    else { drawSky(); drawClock(); fetchWeather(); startFx(); }
  });
  if (calmMq.addEventListener) calmMq.addEventListener('change', function () { drawSky(true); });

  // ---- 音 ----
  function sound() {
    if (!window.SkySound || !scene) return;
    SkySound.set({ weather: scene.weather, land: scene.land, season: B.skyInfo(100, 100, scene).season, night: B.skyAt(scene.hour).light < 0.3 }, cfg.sound, cfg.vol);
  }
  function soundUi(wait) {
    var t = L(), b = $('snd'); b.setAttribute('aria-pressed', String(!!cfg.sound)); b.classList.toggle('wait', !!wait);
    b.title = !cfg.sound ? t.soundTip : wait ? t.soundWait : t.soundOff; b.setAttribute('aria-label', b.title);
    $('soundOn').checked = cfg.sound; $('vol').value = Math.round(cfg.vol * 100); $('vol').disabled = !cfg.sound;
  }
  function setSound(v) { cfg.sound = v; save(); soundUi(); sound(); }
  if (window.SkySound) SkySound.onWaiting(soundUi);
  $('snd').onclick = function () { setSound(!cfg.sound); };
  $('soundOn').onchange = function (e) { setSound(e.target.checked); };
  $('vol').oninput = function (e) { cfg.vol = e.target.value / 100; sound(); };
  $('vol').onchange = save;

  // ---- 検索 ----
  $('search').addEventListener('submit', function (e) {
    e.preventDefault();
    var text = $('q').value.trim(); if (!text) return;
    if (typeof chrome !== 'undefined' && chrome.search && chrome.search.query) chrome.search.query({ text: text, disposition: 'CURRENT_TAB' });
    else location.href = 'https://www.google.com/search?q=' + encodeURIComponent(text);
  });

  // ---- せってい ----
  function texts() {
    var t = L();
    document.documentElement.lang = langCode();
    document.title = langCode() === 'ja' ? 'そらタブ' : 'Sky Tab';
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t[el.getAttribute('data-t')] || el.textContent; });
    document.querySelectorAll('[data-ph]').forEach(function (el) { el.placeholder = t[el.getAttribute('data-ph')] || ''; });
    $('q').placeholder = t.search;
    $('gear').title = t.settings; $('gear').setAttribute('aria-label', t.settings); $('vol').setAttribute('aria-label', t.volume); soundUi();
    var ls = $('land'); ls.innerHTML = '';
    // おまかせ ／ この場所に合うもの ／ ほか。場所が決まっていなければ、おまかせ ／ 自分で選ぶ
    var group = function (label) { var g = document.createElement('optgroup'); g.label = label; return g; };
    var fit = group(cfg.place ? t.landFit : t.landPick), other = group(t.landOther);
    if (!hasLand(cfg.land)) cfg.land = 'auto';
    Object.keys(t.l).filter(hasLand).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = t.l[k]; (k === 'auto' ? ls : landFits(k) ? fit : other).appendChild(o); });
    ls.appendChild(fit); if (other.children.length) ls.appendChild(other);
    ls.value = cfg.land; landNote();
    $('h12').checked = cfg.h12; $('showSearch').checked = cfg.showSearch; $('anim').checked = cfg.anim; $('langSel').value = cfg.lang; $('localSky').checked = cfg.localSky;
    $('search').style.display = cfg.showSearch ? '' : 'none';
    $('placeNow').textContent = cfg.place ? '📍 ' + placeName() : t.noPlace;
  }
  // 「そらだけ」は、どこにでも合う
  function landFits(k) { return k === 'none' || landsFor(cfg.place).indexOf(k) >= 0; }
  // けしきの欄の下の説明。いま何が出ていて、なぜそうなるか
  function landNote() {
    var t = L(), s = cfg.land !== 'auto' ? (landFits(cfg.land) ? t.landFixed : t.landOdd) : cfg.place ? t.landAuto : t.landAny;
    $('landNote').textContent = s.replace('{0}', t.l[landNow()] || '');
  }
  function setPlace(p) {
    geoRun++; cfg.place = p; cfg.wx = null; save(); texts(); drawClock();
    drawSky(); if (p) fetchWeather(true);
  }
  $('gear').onclick = function () { $('panel').classList.remove('hidden'); };
  $('close').onclick = function () { $('panel').classList.add('hidden'); };
  $('panel').addEventListener('click', function (e) { if (e.target === $('panel')) $('panel').classList.add('hidden'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('panel').classList.add('hidden'); });
  // いまの場所。geoRun は、待っているあいだに別の場所が選ばれたとき、古い答えを捨てるための番号
  var geoRun = 0;
  function say(tag, text) { var e = document.createElement(tag); e.textContent = text; $('cities').appendChild(e); return e; }
  function osText() {
    var u = navigator.userAgent, o = L().geoOs;
    return /Windows/.test(u) ? o.win : /Macintosh/.test(u) ? o.mac : o.other;
  }
  // 場所が取れなかった理由と、直し方を出す。code: 1 許可がない、2 わからない、3 時間切れ
  function geoHelp(code, state) {
    var t = L(), ext = location.protocol === 'chrome-extension:' && chrome.tabs;
    $('cities').textContent = '';
    if (code === 1 && state === 'denied') {
      say('p', t.geoBlocked);
      var ol = say('ol', '');
      (ext ? t.geoStepsExt : t.geoStepsSite).forEach(function (s) { var li = document.createElement('li'); li.textContent = s; ol.appendChild(li); });
      if (ext) {
        var b = say('button', t.geoOpen); b.className = 'btn';
        b.onclick = function () { chrome.tabs.create({ url: 'chrome://settings/content/siteDetails?site=' + encodeURIComponent(location.origin) }); };
      }
      say('p', t.geoCity);
    } else if (code === 1 && state === 'prompt') { say('p', t.geoAsk); say('p', osText()); }
    else { say('p', t.geoFail); say('p', osText()); }
  }
  function permission() {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve('');
    return navigator.permissions.query({ name: 'geolocation' }).then(function (s) { return s.state; }, function () { return ''; });
  }
  $('geo').onclick = function () {
    if (!navigator.geolocation) { $('cities').textContent = L().geoFail; return; }
    var run = ++geoRun; $('cities').textContent = L().locating;
    navigator.geolocation.getCurrentPosition(function (pos) {
      if (run !== geoRun) return;
      var p = { name: '', here: true, lat: pos.coords.latitude, lon: pos.coords.longitude };
      setPlace(p); $('cities').textContent = L().locating;
      townName(p.lat, p.lon).catch(function () { return ''; }).then(function (name) {
        if (cfg.place !== p) return;
        p.name = name; save(); texts(); drawClock();
        if (run + 1 === geoRun) $('cities').textContent = name ? '' : L().noTown;
      });
    }, function (err) {
      permission().then(function (state) { if (run === geoRun) geoHelp(err.code, state); });
    }, { timeout: 10000, maximumAge: 3600000 });
  };
  $('noWx').onclick = function () { setPlace(null); $('cities').textContent = ''; };
  $('cityForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('city').value.trim(); if (!name) return;
    geoRun++; var box = $('cities'); box.textContent = '…';
    var gq = 'q=' + encodeURIComponent(name) + '&lang=' + langCode();
    (WX_RELAY ? getJSON(WX_RELAY + '/geo?' + gq).catch(function () { return null; }) : Promise.resolve(null)).then(function (j) {
      return j || getJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=' + langCode() + '&q=' + encodeURIComponent(name)).then(nomi);
    }).then(function (j) {
        box.innerHTML = '';
        if (!j.results || !j.results.length) { box.textContent = L().notFound; return; }
        j.results.forEach(function (c) {
          var b = document.createElement('button'); b.className = 'btn';
          b.textContent = c.name + (c.admin1 ? ', ' + c.admin1 : '') + (c.country ? ', ' + c.country : '');
          b.onclick = function () { setPlace({ name: c.name, lat: c.latitude, lon: c.longitude }); box.innerHTML = ''; };
          box.appendChild(b);
        });
      }).catch(function () { box.textContent = L().notFound; });
  });
  $('localSky').onchange = function (e) { cfg.localSky = e.target.checked; save(); drawSky(); drawClock(); };
  $('land').onchange = function (e) { cfg.land = e.target.value; save(); landNote(); drawSky(true); };
  $('h12').onchange = function (e) { cfg.h12 = e.target.checked; save(); drawClock(); };
  $('showSearch').onchange = function (e) { cfg.showSearch = e.target.checked; save(); texts(); };
  $('anim').onchange = function (e) { cfg.anim = e.target.checked; save(); drawSky(true); };
  $('langSel').onchange = function (e) { cfg.lang = e.target.value; save(); texts(); drawClock(); };

  var rs = 0;
  window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { drawSky(true); }, 150); });

  load(function () {
    texts(); drawSky(true); drawClock(); fetchWeather();
    setInterval(function () { if (!document.hidden) { drawClock(); drawSky(); fetchWeather(); } }, 15000);
  });
})();
