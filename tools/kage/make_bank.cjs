/* かげあて：絵の一覧と「かげの にかより」表を作る（2026-12-17）
 * 使い方: node tools/kage/make_bank.cjs  → try-866907d4e858c10f/kage-bank.js を書き出す
 * 各絵を 48x48 で かげ（不透明な所＝黒）にして、2つの かげの 重なり具合（IoU、上下左右2ずらしの最大）を はかる。
 * 0〜1 を 20段（0〜20）にして、絵の組ごとに 1文字（36進）で しまう。
 *   17以上（0.85〜）= 見分けにくい → 同じ問題に ならべない。問題の むずかしさは この値で 決める（kage.js）。
 * 絵を足すときは KID（こども用にも出す）か ADULT（シニア用だけ）に足して、もう一度 走らせる。
 * 絵は pics.js の 一覧で 描きおろしの 絵（common/art/）に かえて はかる。絵を 描き直したら もう一度 走らせる（2026-12-23）。
 * 丸や四角だけの かげ（ボール・ピザの丸 など）は 当てられないので 入れない。
 */
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const vm=require('vm');
const ROOT=path.join(__dirname,'..','..');
const KID='🌙 🌲 🌳 🌴 🌷 🌹 🌻 🍁 🍄 🍇 🍉 🍌 🍍 🍎 🍐 🍒 🍕 🍙 🍦 🍭 🍰 🍴 🎃 🎄 🎈 🎩 🎷 🎸 🎺 🎻 🏅 🏓 🏠 🏸 🐄 🐇 🐈 🐉 🐌 🐑 🐒 🐓 🐕 🐖 🐘 🐙 🐛 🐜 🐝 🐞 🐟 🐠 🐢 🐥 🐦 🐧 🐬 🐰 🐱 🐳 🐴 🐿️ 👒 👕 👖 👗 👟 👢 👻 📌 📎 📐 🕊️ 🕶️ 🚀 🚁 🚂 🚌 🚒 🚚 🚜 🚢 🚲 🛟 🛵 🛹 🥄 🥕 🥦 🦀 🦁 🦄 🦆 🦈 🦉 🦋 🦌 🦐 🦒 🦕 🦖 🦗 🦜 🦞 🦢 🦩 🦭 🧃 🧢 🧣 🧤 🧥 🧦 🧸 🩴 🪁 🪑 🪕 🪲 🪴 🫖 ☀️ ☁️ ☔ ⚡ ⛄ ⛱️ ⛳ ⛵ ⛸️ ✂️ ✈️ ❄️'.split(' ');
const ADULT='🌪️ 🌰 🌶️ 🍂 🍏 🍡 🍢 🍶 🍹 🎋 🎍 🎎 🎏 🎳 🏈 🏔️ 🏯 🐡 🐨 🐭 🐺 👘 💐 🕰️ 🖊️ 🖍️ 🚄 🛷 🥊 🥒 🥢 🥤 🦊 🦑 🦬 🧂 🧄 🧺 🪣 🫑 ☕ ⛩️'.split(' ');
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(ROOT,'try-866907d4e858c10f','pics.js'),'utf8'),ctx); // 絵文字 → common/art/ の id
(async()=>{
  const all=KID.concat(ADULT);const data=all.map(e=>{const f=path.join(ROOT,'common','art',ctx.Pic.id(e)+'.svg');return 'data:image/svg+xml;base64,'+fs.readFileSync(f).toString('base64')});
  const b=await chromium.launch();const p=await b.newPage();
  const sims=await p.evaluate(async(data)=>{const N=48;const M=[];
    for(const u of data){const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.drawImage(im,0,0,N,N);const d=x.getImageData(0,0,N,N).data;const m=new Uint8Array(N*N);for(let i=0;i<N*N;i++)m[i]=d[i*4+3]>100?1:0;M.push(m)}
    function iou(a,b,dx,dy){let I=0,U=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=a[y*N+x];const xx=(x-dx+N)%N,yy=(y-dy+N)%N;const q=b[yy*N+xx];I+=p&q;U+=p|q}return U?I/U:0}
    let s='';for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++){let best=0;for(const dy of[-2,0,2])for(const dx of[-2,0,2])best=Math.max(best,iou(M[i],M[j],dx,dy));s+=Math.round(best*20).toString(36)}
    return s},data);
  await b.close();
  const out='/* かげあて：絵の一覧と かげの にかより表（tools/kage/make_bank.cjs で 作る。手で 書きかえない） */\n'+
    'var KAGE_ITEMS = '+JSON.stringify(all)+';\nvar KAGE_KIDS = '+KID.length+'; // はじめの この数が こども用にも出す絵。のこりは シニア用だけ\n'+
    'var KAGE_SIM = "'+sims+'"; // 絵の組 (i<j) ごとに 1文字。0〜k（36進）= かげの 重なり 0〜1 を 20段\n';
  fs.writeFileSync(path.join(ROOT,'try-866907d4e858c10f','kage-bank.js'),out);console.log(all.length,'items',sims.length,'pairs');
})();
