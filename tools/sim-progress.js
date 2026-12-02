// 長時間成長曲線模擬：模擬一個「會換裝、會洗裝、會強化、會轉生」的玩家。
// 用法：node tools/sim-progress.js [分鐘=240] [--no-rebirth] [--no-craft] [--every=30] [--hero=鍵:分支4碼]
// 例：--hero=smith:a0a0（熔魂鐵匠，Lv20 選 A、Lv60 選 A；0 表示不選）。有英雄時會開啟普通～稀有自動分解。
// 輸出：每隔 N 分鐘的樓層／等級／戰力／抗性，以及到達每 10 層的時間（分鐘）。
const load = require('./load-game');
const args = process.argv.slice(2);
const MIN = +(args.find((a) => /^\d+$/.test(a)) || 240);
const REB = !args.includes('--no-rebirth');
const CRAFT = !args.includes('--no-craft');
const EVERY = +((args.find((a) => a.startsWith('--every=')) || '--every=30').split('=')[1]);

const G = load();
const S = G.S;
const HERO = (args.find((a) => a.startsWith('--hero=')) || '').slice(7);
if (HERO) { const [k, b = '0000'] = HERO.split(':'); S.hero = k; S.hb = { [k]: [...b].map((c) => (c === '0' ? null : c)) }; S.salv = { 0: true, 1: true, 2: true }; G.recalc(); }
const reach = {};
let bestMx = 0, bestAt = 0;

const tryCraft = (kind, pickFn) => {
  while (S.c[kind] > 0) {
    const cand = Object.values(S.eq).filter((x) => x && !x.cor && pickFn(x)); // 已腐化的裝備 craft 會拒絕且不扣通貨，留著會無窮迴圈
    if (!cand.length) break;
    const x = cand[Math.floor(Math.random() * cand.length)];
    const c = JSON.parse(JSON.stringify(x));
    c.id = ++S.uid;
    G.craft(c, kind);
    S.inv.push(c);
    if (G.best(c).rel > 0) G.equip(c);
    S.inv = S.inv.filter((i) => i !== c);
  }
};

for (let m = 1; m <= MIN; m++) {
  G.step(60);
  S.auto = true;
  G.equipAll();
  if (CRAFT) {
    for (const it of [...S.inv]) if (it.r === 1 && S.c.al > 0) G.craft(it, 'al');
    tryCraft('ex', (x) => x && x.r >= 2 && x.a.length < 6);
    tryCraft('dv', (x) => x && x.r >= 2 && x.a.some((a) => a.t));
    tryCraft('ch', (x) => x && x.r === 2);
    if (S.hero === 'cor') tryCraft('vo', (x) => x && x.r >= 2 && !x.cor); // 腐化之子：把身上裝備拿去腐化（變好才換上）
    G.equipAll();
    // 碎片：優先強化身上最便宜的一件
    for (let g = 0; g < 200; g++) {
      let bi = null, bc = Infinity;
      for (const x of Object.values(S.eq)) if (x) { const c = G.ENC(x); if (c < bc) { bc = c; bi = x; } }
      if (!bi || S.sh < bc) break;
      S.sh -= bc; bi.en = (bi.en || 0) + 1; bi.ens = (bi.ens || 0) + bc;
    }
    G.recalc();
  }
  // 背包整理：留傳奇與套裝，其餘分解（經過英雄的分解效果）
  S.inv = S.inv.filter((i) => { if (i.r >= 3) return true; S.sh += 1; G.forge && G.forge(i, 1); return false; }).slice(-20);
  // 轉生策略：本輪 10 分鐘沒有新高就轉生，精華買最便宜的天賦
  if (S.mx > bestMx) { bestMx = S.mx; bestAt = m; }
  if (REB && G.ESS(S.mx) > 0 && m - bestAt >= 10) {
    G.rebirth(); bestMx = 0; bestAt = m;
    for (let g = 0; g < 300; g++) {
      let bk = null, bc = Infinity;
      for (const t of G.TAL) {
        if (t[0] === 'lo' || (t[5] && G.TL(t[0]) >= t[5])) continue; // 模擬不會切換裝備方案
        const c = Math.ceil(t[3] * t[4] ** G.TL(t[0]));
        if (c < bc) { bc = c; bk = t[0]; }
      }
      if (!bk || !G.buyTal(bk)) break;
    }
  }
  for (let f = 10; f <= 1000; f += 10) if (S.best >= f && !reach[f]) reach[f] = m;
  if (m % EVERY === 0) {
    const st = G.ST();
    console.log(`${String(m).padStart(4)}m 樓層 ${S.f}/${S.mx} 最深 ${S.best} Lv${S.lv} 轉生${S.reb} ` +
      `攻 ${st.A.toExponential(2)} 防 ${st.D.toExponential(2)} 抗 ${['fi', 'co', 'li'].map((k) => Math.round(st.res[k] * 100)).join('/')} ` +
      `擊殺 ${S.kc || 0} 死亡 ${S.dc || 0}`);
  }
}
console.log('到達樓層（分鐘）', JSON.stringify(reach));
console.log('天賦', JSON.stringify(S.tal), '累計精華', S.essT);
