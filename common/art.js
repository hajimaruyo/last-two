/* 描いた絵（2026-12-23〜）: キューと おなじ 絵柄で 描いた、はじまるよの ゲームの 絵。いくつかの ゲームで おなじ 絵を 使い回す。
   絵は common/art/<id>.svg。作りかたは tools/art/make.py（めいろの 絵は meiro/tools/make_art.py が もと）。
   つかいかた: Art.url('🐶') … <img> 用の URL（絵が ないときは ''）、Art.byId('dog')、Art.id('🐶') … 'dog'、Art.has('🐶')
   ゲームの index.html に 書いてある 絵文字のぶんだけ、tools/make_app.cjs が オフラインの 一覧に 入れる */
(function () {
  var base = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/art\.js.*$/, 'art/') : '../common/art/'; })();
  var V = 1; // 絵を 直したら 上げる
  var MAP = /*MAP*/{
    '🐶': 'dog', '🐰': 'rabbit', '🐧': 'penguin', '🐝': 'bee', '🏠': 'house', '🌻': 'sunflower', '❄': 'snow',
    '🐿': 'squirrel', '🦊': 'fox', '🐻': 'bear', '🦔': 'hedgehog', '🐸': 'frog', '🦉': 'owl', '🐭': 'mouse', '🐱': 'cat', '🐹': 'hamster', '🧸': 'teddy', '🐥': 'chick', '🐼': 'panda', '🐨': 'koala', '🐷': 'pig',
    '🦀': 'crab', '🐙': 'octopus', '🐢': 'turtle', '🦭': 'seal', '🐠': 'clownfish', '🦦': 'otter', '🐳': 'whale', '🐻‍❄': 'polarbear', '🦌': 'deer', '🐺': 'wolf', '🦬': 'bison',
    '🦄': 'unicorn', '🐉': 'dragon', '🦖': 'trex', '👻': 'ghost', '🧚': 'fairy', '🤖': 'robot', '👽': 'alien', '🦕': 'sauropod', '🦁': 'lion', '🐵': 'monkey', '🐘': 'elephant',
    '🌳': 'tree', '🌲': 'conifer', '🪨': 'rock', '🍄': 'mushroom', '🪵': 'log', '🛋': 'sofa', '🪴': 'plant', '📦': 'box', '🛏': 'bed', '🧺': 'basket', '🪑': 'chair', '🎁': 'gift', '🗄': 'cabinet',
    '⛱': 'parasol', '🌴': 'palm', '🪸': 'coral', '🛟': 'ring', '🏰': 'sandcastle', '🪣': 'bucket', '⛄': 'snowman', '⛺': 'tent', '🛷': 'sled', '🎄': 'xmastree',
    '☁': 'cloud', '☀': 'sun', '🐦': 'bird', '🖼': 'picture', '🪟': 'window', '🕰': 'clock', '⛵': 'sailboat', '🏔': 'mountain', '🏖': 'beach', '🏅': 'medal',
    '🦋': 'butterfly', '🐞': 'ladybug', '🐛': 'caterpillar', '🐌': 'snail', '🍂': 'leaf', '🌸': 'blossom',
    '🐲': 'dragon', '🐤': 'chick', '🦝': 'tanuki', '🦢': 'swan', '🐬': 'dolphin', '🦒': 'giraffe', '🐚': 'shell', '🌊': 'wave', '⭐': 'star', '🐟': 'fish', '🦐': 'shrimp',
    '🍎': 'm_apple', '🍌': 'banana', '🍇': 'm_grape', '🍓': 'strawberry', '🍊': 'm_mikan', '🍑': 'm_peach', '🍒': 'm_cherry', '🍫': 'choco', '🥝': 'kiwi', '🍩': 'donut', '🌰': 'acorn',
    '⚽': 'ball', '🚗': 'car', '🎈': 'toyballoon', '🧩': 'puzzle', '🎲': 'dice', '✈': 'airplane', '🌵': 'cactus', '🔔': 'bell', '🕯': 'candle',
    '🥶': 'd_cold', '😷': 'd_throat', '🥱': 'd_sleepy', '🤤': 'd_hungry', '🤧': 'd_sneezy', '🧣': 'scarf', '🍵': 'tea', '🧻': 'tissue', '👓': 'glasses', '🔑': 'key', '🎩': 'tophat', '🧶': 'yarn', '✉': 'envelope', '📬': 'postbox',
    '🌱': 'sprout', '🌿': 'herb', '🌷': 'tulip', '🌹': 'rose', '🌼': 'daisy', '🌺': 'hibiscus', '💧': 'drop', '❤': 'heart', '💖': 'heart', '🍀': 'clover'
  }/*END*/;
  var id = function (e) { return MAP[String(e).replace(/\uFE0F/g, '')] || ''; };
  window.Art = { byId: function (k) { return base + k + '.svg?v=' + V; }, id: id, has: function (e) { return !!id(e); }, url: function (e) { var k = id(e); return k ? base + k + '.svg?v=' + V : ''; } };
})();
