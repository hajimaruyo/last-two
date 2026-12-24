/* まいにち パズルの 絵（2026-12-23〜）：問題の 記号（絵文字）→ 描きおろしの 絵 common/art/<id>.svg
 * bank.js・kage-bank.js では 絵を 絵文字で 書いておき、画面に 出すときだけ この 一覧で 描いた 絵に かえる。
 * 絵の 作りかたは tools/art/（この ゲームの ために 描いたものは puzzle.py・puzzle2.py の p_*）。絵を 足したら ここにも 足す。
 * かげの 形が かわるので、絵を かえたら tools/kage/make_bank.cjs も 走らせる。 */
(function (root) {
  var V = 1; // 絵を 直したら 上げる
  var MAP = {
    '🐶':'dog', '🐱':'cat', '🐭':'mouse', '🐰':'rabbit', '🐻':'bear', '🐼':'panda', '🐨':'koala', '🐯':'h_tiger', '🦁':'lion', '🐮':'u_cow',
    '🐷':'pig', '🐸':'frog', '🐵':'monkey', '🐘':'elephant', '🦒':'giraffe', '🦓':'k_zebra', '🦊':'fox', '🐑':'h_sheep', '🐴':'u_horse', '🐦':'bird',
    '🦆':'p_mallard', '🦉':'owl', '🐧':'penguin', '🐔':'h_hen', '🦅':'p_eagle', '🕊️':'p_dove', '🦜':'p_parrot', '🦢':'swan', '🦩':'p_flamingo', '🐟':'fish',
    '🐠':'clownfish', '🐙':'octopus', '🦀':'crab', '🐬':'dolphin', '🐳':'whale', '🦈':'k_shark', '🦑':'m_squid', '🐡':'m_fugu', '🦞':'u_lobster', '🐞':'ladybug',
    '🦋':'butterfly', '🐝':'bee', '🐜':'h_ant', '🐛':'caterpillar', '🦗':'p_cricket', '🪲':'p_beetle', '🍎':'m_apple', '🍏':'p_greenapple', '🍌':'banana', '🍇':'m_grape',
    '🍊':'m_mikan', '🍋':'p_lemon', '🍑':'m_peach', '🍒':'m_cherry', '🍍':'p_pineapple', '🥝':'kiwi', '🍐':'p_pear', '🥭':'m_mango', '🍓':'strawberry', '🍉':'m_suika',
    '🍈':'p_melon', '🍅':'h_tomato', '🥕':'carrot', '🥦':'p_broccoli', '🌽':'u_corn', '🍆':'p_eggplant', '🥒':'p_cucumber', '🥔':'u_potato', '🧅':'p_onion', '🫑':'p_piman',
    '🌶️':'p_chili', '🥬':'m_cabbage', '🧄':'p_garlic', '🍰':'a_cake', '🍩':'donut', '🍪':'a_cookie', '🍫':'choco', '🍬':'a_candy', '🍭':'lollipop', '🍦':'k_softcream',
    '🍮':'a_pudding', '🍡':'a_dango', '🍧':'p_kakigori', '🎂':'p_birthday', '🧁':'t_cupcake', '🍨':'p_icecup', '☕':'p_coffee', '🍵':'tea', '🥛':'m_milk', '🧃':'a_juice',
    '🍹':'p_tropical', '🥤':'p_soda', '🧋':'p_tapioca', '🍶':'p_tokkuri', '🚗':'car', '🚕':'p_taxi', '🚌':'k_bus', '🚓':'k_police', '🚑':'k_ambulance', '🚒':'k_firetruck',
    '🚚':'k_truck', '🚜':'u_tractor', '🚲':'k_bike', '🛵':'p_scooter', '🚂':'loco', '🚃':'o_densha', '✈️':'airplane', '🚁':'k_heli', '🚀':'rocket', '⛵':'sailboat',
    '🚢':'m_ship', '🛶':'p_canoe', '🎈':'toyballoon', '🪁':'h_kite', '🌸':'blossom', '🌹':'rose', '🌻':'sunflower', '🌷':'tulip', '🌺':'hibiscus', '💐':'p_bouquet',
    '🌼':'daisy', '☀️':'sun', '☁️':'cloud', '☔':'h_umbrella', '⚡':'p_thunder', '🌈':'h_rainbow', '❄️':'snow', '⛄':'snowman', '🌪️':'p_tornado', '👕':'a_shirt',
    '👖':'p_jeans', '👗':'p_dress', '👒':'p_strawhat', '🧢':'p_cap', '🎩':'tophat', '🧣':'scarf', '🧤':'p_gloves', '🧦':'p_socks', '👟':'a_shoes', '👢':'p_boots',
    '👘':'o_kimono', '🧥':'p_coat', '🕶️':'p_sunglasses', '🩴':'p_sandal', '🎸':'u_blues', '🎹':'p_piano', '🥁':'p_drum', '🎺':'u_trumpet', '🎻':'h_violin', '🪕':'p_banjo',
    '🎷':'p_sax', '🪘':'p_djembe', '⚽':'ball', '🏀':'p_basketball', '⚾':'p_baseball', '🎾':'p_tennis', '🏐':'p_volleyball', '🏈':'p_football', '🎳':'p_bowling', '🏓':'p_pingpong',
    '🥊':'p_boxing', '⛳':'p_golf', '🎿':'p_ski', '⛸️':'p_skate', '🛹':'p_skateboard', '🏸':'p_badminton', '🍳':'p_frypan', '🔪':'p_knife', '🥄':'p_spoon', '🍴':'p_cutlery',
    '🥢':'a_chopsticks', '🫖':'p_teapot', '🥣':'p_bowl', '🧂':'p_salt', '✏️':'h_pencil', '📏':'p_ruler', '📐':'p_triangle', '✂️':'p_scissors', '🖍️':'p_crayon', '📎':'p_clip',
    '🎒':'p_backpack', '📚':'p_books', '📌':'p_pin', '🖊️':'p_pen', '🍣':'o_sushi', '🍙':'a_onigiri', '🍱':'p_bento', '🎎':'m_hina', '🏯':'m_castle', '⛩️':'m_torii',
    '🎍':'p_kadomatsu', '🎏':'p_koinobori', '🎐':'p_furin', '🍘':'a_senbei', '🍢':'o_oden', '🎋':'p_sasa', '🏖️':'beach', '👙':'p_swimsuit', '🎆':'o_hanabi', '🍁':'p_momiji',
    '🍂':'p_ochiba', '🌰':'o_kuri', '🎃':'p_pumpkin', '🎄':'xmastree', '🍄':'mushroom', '🌙':'moon', '🌲':'conifer', '🌳':'tree', '🌴':'palm', '🍕':'k_pizza',
    '🏅':'medal', '🏠':'house', '🐄':'p_cowside', '🐇':'p_rabbitside', '🐈':'p_catside', '🐉':'dragon', '🐌':'snail', '🐒':'monkey', '🐓':'p_rooster', '🐕':'p_dogside',
    '🐖':'p_pigside', '🐢':'turtle', '🐥':'chick', '🐿️':'squirrel', '👻':'ghost', '🛏️':'bed', '🛟':'ring', '🦄':'unicorn', '🦌':'deer', '🦐':'shrimp',
    '🦕':'sauropod', '🦖':'trex', '🦭':'seal', '🧸':'teddy', '🪑':'chair', '🪴':'plant', '⛱️':'parasol', '🏔️':'mountain', '🐺':'wolf', '🕰️':'clock',
    '🚄':'k_shinkansen', '🛷':'sled', '🦬':'bison', '🧺':'basket', '🪣':'bucket'
  };
  root.Pic = { id: function (e) { return MAP[e] || ''; }, url: function (e) { return '../common/art/' + (MAP[e] || 'none') + '.svg?v=' + V; } };
})(this);
