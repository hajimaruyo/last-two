/* えの なかまわけ：絵と 仲間の 一覧（2026-12-16〜）
 * ITEMS: [絵文字, 'たしかに この仲間', 'そうとも見える仲間（同じ問題に その仲間が あるときは 出さない）']
 *   どの絵も「答えが ひとつに 決まる」ように、迷いそうな仲間は 2つめの欄に 書いておく。
 *   絵は Twemoji（CC-BY 4.0）で そろえる（common/twemoji/）。
 * CATS: 仲間の 名前（ja=こども用の ひらがな、jaA=シニア用、en=英語）。
 *   lv 1 = こども用にも出す、2 = シニア用だけ。grp が 同じ 仲間どうしは 同じ問題に 入れない（境目が あいまいなため）。
 */
var CATS = {
  animal:  {ja:'どうぶつ', jaA:'動物', en:'Animals', lv:1, grp:'life'},
  bird:    {ja:'とり', jaA:'鳥', en:'Birds', lv:1, grp:'life2'},
  sea:     {ja:'うみの いきもの', jaA:'海の生き物', en:'Sea creatures', lv:1, grp:'life3'},
  bug:     {ja:'むし', jaA:'虫', en:'Bugs', lv:1, grp:'life4'},
  fruit:   {ja:'くだもの', jaA:'果物', en:'Fruit', lv:1, grp:'food1'},
  veg:     {ja:'やさい', jaA:'野菜', en:'Vegetables', lv:1, grp:'food2'},
  sweet:   {ja:'おかし', jaA:'甘いお菓子', en:'Sweets', lv:1, grp:'food3'},
  drink:   {ja:'のみもの', jaA:'飲み物', en:'Drinks', lv:1, grp:'food4'},
  vehicle: {ja:'のりもの', jaA:'乗り物', en:'Vehicles', lv:1, grp:'move'},
  flower:  {ja:'はな', jaA:'花', en:'Flowers', lv:1, grp:'plant'},
  weather: {ja:'おてんき', jaA:'お天気', en:'Weather', lv:1, grp:'sky'},
  wear:    {ja:'みに つける もの', jaA:'身につける物', en:'Things you wear', lv:1, grp:'wear'},
  music:   {ja:'がっき', jaA:'楽器', en:'Musical instruments', lv:1, grp:'music'},
  sport:   {ja:'スポーツの どうぐ', jaA:'運動の道具', en:'Sports gear', lv:1, grp:'sport'},
  school:  {ja:'ぶんぼうぐ', jaA:'文房具', en:'Stationery', lv:1, grp:'school'},
  kitchen: {ja:'だいどころの どうぐ', jaA:'台所の道具', en:'Kitchen tools', lv:2, grp:'kitchen'},
  flies:   {ja:'そらを とぶ', jaA:'空を飛ぶ物', en:'Things that fly', lv:1, grp:'flies'},
  wheels:  {ja:'タイヤが ある', jaA:'車輪がある物', en:'Things with wheels', lv:1, grp:'wheels'},
  japan:   {ja:'にほんの もの', jaA:'和の物', en:'Things from Japan', lv:2, grp:'japan'},
  winter:  {ja:'ふゆの もの', jaA:'冬の物', en:'Winter things', lv:2, grp:'season'},
  summer:  {ja:'なつの もの', jaA:'夏の物', en:'Summer things', lv:2, grp:'season'},
  autumn:  {ja:'あきの もの', jaA:'秋の物', en:'Autumn things', lv:2, grp:'season'},
  red:     {ja:'あかい もの', jaA:'赤い物', en:'Red things', lv:1, grp:'c-red'},
  yellow:  {ja:'きいろい もの', jaA:'黄色い物', en:'Yellow things', lv:1, grp:'c-yellow'},
  green:   {ja:'みどりの もの', jaA:'緑の物', en:'Green things', lv:1, grp:'c-green'},
  white:   {ja:'しろい もの', jaA:'白い物', en:'White things', lv:2, grp:'c-white'},
  pink:    {ja:'ピンクの もの', jaA:'桃色の物', en:'Pink things', lv:2, grp:'c-pink'},
  brown:   {ja:'ちゃいろの もの', jaA:'茶色い物', en:'Brown things', lv:2, grp:'c-brown'},
  purple:  {ja:'むらさきの もの', jaA:'紫の物', en:'Purple things', lv:2, grp:'c-purple'}
};
/* 色の となりどうし（赤と桃色など）は 見分けが あいまいなので 同じ問題に 入れない */
var CAT_CLASH = [['red','pink'],['red','brown'],['pink','purple'],['yellow','brown'],['white','pink'],['flies','bird'],['wheels','vehicle'],['japan','sweet'],['japan','drink'],['japan','kitchen']];

var ITEMS = [
  // 動物
  ['🐶','animal','brown'], ['🐱','animal','yellow'], ['🐭','animal','white'], ['🐰','animal','white pink'],
  ['🐻','animal brown',''], ['🐼','animal','white'], ['🐨','animal',''], ['🐯','animal','yellow'],
  ['🦁','animal','yellow brown'], ['🐮','animal','white pink'], ['🐷','animal pink',''], ['🐸','animal green','sea'],
  ['🐵','animal','brown'], ['🐘','animal',''], ['🦒','animal','yellow'], ['🦓','animal','white'],
  ['🦊','animal','brown red'], ['🐑','animal','white'], ['🐴','animal','brown'],
  // 鳥
  ['🐦','bird flies','red'], ['🦆','bird flies','sea brown'], ['🦉','bird flies','brown'], ['🐧','bird','sea winter white flies'],
  ['🐔','bird','white flies red'], ['🦅','bird flies','brown'], ['🕊️','bird flies white',''], ['🦜','bird flies','green red'],
  ['🦢','bird flies white','sea'], ['🦩','bird flies pink',''],
  // 海の生き物
  ['🐟','sea',''], ['🐠','sea','yellow'], ['🐙','sea','red pink purple'], ['🦀','sea red',''],
  ['🐬','sea','animal'], ['🐳','sea','animal'], ['🦈','sea',''], ['🦑','sea','pink white'], ['🐡','sea','yellow brown'],
  ['🦞','sea red',''],
  // 虫
  ['🐞','bug red','flies summer'], ['🦋','bug flies','summer'], ['🐝','bug flies','yellow summer'], ['🐜','bug',''],
  ['🐛','bug','green purple'], ['🦗','bug','autumn summer flies brown green'], ['🪲','bug','flies summer brown green purple'],
  // 果物
  ['🍎','fruit red','autumn'], ['🍏','fruit green',''], ['🍌','fruit yellow',''], ['🍇','fruit purple','autumn'],
  ['🍊','fruit','winter yellow'], ['🍋','fruit yellow',''], ['🍑','fruit','pink summer'], ['🍒','fruit red','summer'],
  ['🍍','fruit','yellow summer'], ['🥝','fruit','green brown'], ['🍐','fruit','green yellow autumn'], ['🥭','fruit','yellow red summer'],
  ['🍓','red','fruit veg'], ['🍉','summer','fruit veg green red'], ['🍈','','fruit veg green'], ['🍅','red','fruit veg'],
  // 野菜
  ['🥕','veg',''], ['🥦','veg green',''], ['🌽','veg yellow','summer'], ['🍆','veg purple','summer'],
  ['🥒','veg green','summer'], ['🥔','veg','brown'], ['🧅','veg','brown'], ['🫑','veg green',''],
  ['🌶️','veg red','fruit'], ['🥬','veg green',''], ['🧄','veg','white'],
  // お菓子
  ['🍰','sweet','white red'], ['🍩','sweet','brown pink'], ['🍪','sweet brown',''], ['🍫','sweet brown','red'],
  ['🍬','sweet','red pink'], ['🍭','sweet','red'], ['🍦','sweet','white summer'], ['🍮','sweet','yellow brown'],
  ['🍡','sweet japan','autumn pink'], ['🍧','sweet summer','japan white pink'], ['🎂','sweet','white pink'], ['🧁','sweet','pink'],
  ['🍨','sweet','summer white'],
  // 飲み物
  ['☕','drink','brown winter white'], ['🍵','drink japan','green'], ['🥛','drink white',''], ['🧃','drink',''],
  ['🍹','drink','summer red'], ['🥤','drink','red'], ['🧋','drink','sweet brown'], ['🍶','drink japan','white'],
  // 乗り物
  ['🚗','vehicle wheels red',''], ['🚕','vehicle wheels yellow',''], ['🚌','vehicle wheels',''], ['🚓','vehicle wheels','white'],
  ['🚑','vehicle wheels white','red'], ['🚒','vehicle wheels red',''], ['🚚','vehicle wheels','red'], ['🚜','vehicle wheels','green yellow'],
  ['🚲','vehicle wheels','red'], ['🛵','vehicle wheels','red'], ['🚂','vehicle wheels','red'], ['🚃','vehicle wheels','green'],
  ['✈️','vehicle flies','wheels white'], ['🚁','vehicle flies','wheels red'], ['🚀','vehicle flies','white red'],
  ['⛵','vehicle','white sea summer'], ['🚢','vehicle','sea'], ['🛶','vehicle','brown sea'],
  ['🎈','flies red','summer'], ['🪁','flies','japan red'],
  // 花
  ['🌸','flower pink japan',''], ['🌹','flower red',''], ['🌻','flower yellow summer',''], ['🌷','flower','red pink'],
  ['🌺','flower','pink red summer'], ['💐','flower','red pink'], ['🌼','flower yellow','white'],
  // 天気
  ['☀️','weather','yellow summer red'], ['☁️','weather white',''], ['☔','weather','purple summer'], ['⚡','weather yellow',''],
  ['🌈','weather',''], ['❄️','weather winter','white'], ['⛄','winter','weather white'], ['🌪️','weather',''],
  // 身につける物
  ['👕','wear','summer'], ['👖','wear',''], ['👗','wear',''], ['👒','wear','summer yellow'], ['🧢','wear','sport'],
  ['🎩','wear','purple'], ['🧣','wear winter','red'], ['🧤','wear winter','green'], ['🧦','wear','winter red'],
  ['👟','wear','sport red'], ['👢','wear','winter brown'], ['👘','wear japan',''], ['🧥','wear','winter brown'],
  ['🕶️','wear','summer'], ['🩴','wear','summer japan'],
  // 楽器
  ['🎸','music',''], ['🎹','music','white'], ['🥁','music','red'], ['🎺','music','yellow'], ['🎻','music','brown'],
  ['🪕','music','brown'], ['🎷','music','yellow'], ['🪘','music','brown'],
  // 運動の道具
  ['⚽','sport','white'], ['🏀','sport',''], ['⚾','sport white',''], ['🎾','sport','yellow green'], ['🏐','sport','white'],
  ['🏈','sport','brown'], ['🎳','sport','white'], ['🏓','sport','red'], ['🥊','sport red',''], ['⛳','sport','red'],
  ['🎿','sport winter',''], ['⛸️','sport winter','wear'], ['🛹','sport wheels','red'], ['🏸','sport','white'],
  // 台所の道具
  ['🍳','kitchen','yellow'], ['🔪','kitchen',''], ['🥄','kitchen',''], ['🍴','kitchen',''], ['🥢','kitchen','japan brown'],
  ['🫖','kitchen','japan white'], ['🥣','kitchen','white red'], ['🧂','kitchen','white'],
  // 文房具
  ['✏️','school','yellow'], ['📏','school','yellow'], ['📐','school',''], ['✂️','school','kitchen red'],
  ['🖍️','school','red'], ['📎','school',''], ['🎒','school','red'], ['📚','school',''], ['📌','school red',''], ['🖊️','school',''],
  // 和の物
  ['🍣','japan','red'], ['🍙','japan','white'], ['🍱','japan',''], ['🎎','japan',''], ['🏯','japan','white'],
  ['⛩️','japan red',''], ['🎍','japan','winter green'], ['🎏','japan','flies'], ['🎐','japan summer','green'],
  ['🍘','japan','sweet brown'], ['🍢','japan','winter'], ['🎋','japan','summer green red'],
  // 季節
  ['🏖️','summer','red'], ['👙','summer wear','purple'], ['🎆','summer','japan flies'], ['🍁','autumn red',''],
  ['🍂','autumn brown',''], ['🌰','autumn brown',''], ['🎃','autumn','veg'], ['🎄','winter green',''],
  ['🍄','autumn','red veg']
];
