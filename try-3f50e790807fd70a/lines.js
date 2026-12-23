// しりとり の 声の セリフ（画面と 声の 台本。a_ は おとな（シニア）用。無いときは こども用を 使う）
// w_<id> = ことば（words.js の v / en）、q_<音> = 「◯から はじまる ことばは どれ？」は ここで 作る。
// AI の声は この ファイルから 作る（docs/shiritori.md の「声の作り方」）。
(()=>{
const W=window.SHIRI_WORDS||[];
const BASE={
ja:{hello:'しりとり、はじめよう！',choose:'だれが あそぶか、えらんでね。',
  ok0:'つながった！',ok1:'いいね！',ok2:'すごい！',ng:'ちがうみたい。もう いちど さがしてね。',
  hint:'ひかってる カードを よく みてね。',small:'ちいさい 字は、大きい 字に して つなげるよ。',
  nend:'あっ、ん が ついた！ しりとり おしまい！',goal:'ゴール！ たくさん つながったね！',
  readall:'つないだ ことばを よんでみるね。',again:'もう いっかい あそぶ？',
  a_hello:'しりとりを、始めましょう。',
  a_ok0:'つながりましたね。',a_ok1:'お見事です。',a_ok2:'その調子です。',a_ng:'惜しいですね。もう一度どうぞ。',
  a_hint:'光っているカードを、ご覧ください。',a_small:'小さい字は、大きい字にして、つなげます。',
  a_nend:'ンが 付きました。これで、おしまいです。',a_goal:'ゴールです。よく、つながりましたね。',
  a_readall:'つないだ言葉を、読み上げます。',a_again:'もう一度、遊びますか。'},
en:{hello:"Let's play word chain!",choose:'Who is playing?',
  ok0:'It connects!',ok1:'Nice!',ok2:'Great job!',ng:'Not that one. Try again!',
  hint:'Look at the shining card.',goal:'Goal! What a long chain!',
  readall:"Let's read your chain.",again:'Play again?',
  a_hello:"Let's play word chain.",a_ok0:'Well done.',a_ok1:'Very good.',a_ok2:'Nicely done.',a_ng:'Not quite. Please try again.',
  a_hint:'Please look at the glowing card.',a_goal:'Goal. A fine long chain.',a_again:'Would you like to play again?'}
};
// かな → カタカナ（声で 1文字を はっきり 読ませるため）
const h2k=s=>s.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60));
const SMALL={'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お','ゃ':'や','ゅ':'ゆ','ょ':'よ','っ':'つ','ゎ':'わ'};
const VOW={'あ':'あ','い':'い','う':'う','え':'え','お':'お'};
// つなぎの 音（日本語）: 最後の字。小さい字は 大きく。「ー」は その前の 字の 母音（いまの ことばには ない）
function endJa(k){let c=k[k.length-1];if(c==='ー'){c=k[k.length-2];c=SMALL[c]||c;return vowelOf(c)}return SMALL[c]||c}
function vowelOf(c){const rows=['あかさたなはまやらわがざだばぱ','いきしちにひみりぎじぢびぴ','うくすつぬふむゆるぐずづぶぷ','えけせてねへめれげぜでべぺ','おこそとのほもよろをごぞどぼぽ'];const v='あいうえお';for(let i=0;i<5;i++)if(rows[i].includes(c))return v[i];return c}
const startJa=k=>k[0];
const endEn=e=>{const s=e.toLowerCase().replace(/[^a-z]/g,'');return s[s.length-1]};
const startEn=e=>e.toLowerCase().replace(/[^a-z]/g,'')[0];
const L={ja:Object.assign({},BASE.ja),en:Object.assign({},BASE.en)};
const jaEnds=new Set(),enEnds=new Set();
for(const w of W){L.ja['w_'+w.id]=w.v;L.en['w_'+w.id]=w.en.charAt(0).toUpperCase()+w.en.slice(1)+'.';const e=endJa(w.k);if(e!=='ん')jaEnds.add(e);enEnds.add(endEn(w.en))}
for(const s of jaEnds){const K=h2k(s);L.ja['q_'+s]=`${K} から はじまる ことばは どれかな？`;L.ja['a_q_'+s]=`${K}で始まる言葉は、どれでしょう。`}
// AI の声を作るときだけ使う 読み方（アクセント記号つきカナ。「カから」が 平らに なるのを ふせぐ）
const VV={};for(const s of jaEnds){const K=h2k(s);VV['q_'+s]=`@${K}'カラ/ハジマル'/コトバ'ワ/ド'レカナ？`;VV['a_q_'+s]=`@${K}'デ/ハジマル'/コトバ'ワ、ド'レデショオ`}
VV.ng='ちがうみたい。もう一度 さがしてね。';  // 2026-12-23「もう いちど」だと「いちどさが・してね」と 切れる
window.SHIRI_VV=VV;
for(const s of enEnds){L.en['q_'+s]=`Which word starts with ${s.toUpperCase()}?`;L.en['a_q_'+s]=`Which word begins with ${s.toUpperCase()}?`}
window.SHIRI_LINES=L;
window.SHIRI_RULE={endJa,startJa,endEn,startEn,SMALL};
})();
