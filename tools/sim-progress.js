// 長時間成長曲線模擬：模擬一個「會換裝、會洗裝、會強化、會轉生」的玩家。
// 用法：node tools/sim-progress.js [分鐘=240] [--no-rebirth] [--no-craft] [--every=30] [--hero=鍵:分支4碼] [--loot]
// --loot：裝備循環健康檢查，每段時間印出換裝次數（掉落／洗裝）、平均強化等級、碎片花在強化的量，
//         以及戰力拆解（拿掉該來源後攻擊／防禦戰力剩幾分之一，×N 表示該來源讓戰力變成 N 倍）。
// 例：--hero=smith:a0a0（熔魂鐵匠，Lv20 選 A、Lv60 選 A；0 表示不選）。有英雄時會開啟普通～稀有自動分解。
// 輸出：每隔 N 分鐘的樓層／等級／戰力／抗性，以及到達每 10 層的時間（分鐘）。
const load = require('./load-game');
const args = process.argv.slice(2);
const MIN = +(args.find((a) => /^\d+$/.test(a)) || 240);
const REB = !args.includes('--no-rebirth');
const CRAFT = !args.includes('--no-craft');
const LOOT = args.includes('--loot');
const EVERY = +((args.find((a) => a.startsWith('--every=')) || '--every=30').split('=')[1]);

const G = load();
const S = G.S;
const HERO = (args.find((a) => a.startsWith('--hero=')) || '').slice(7);
if (HERO) { const [k, b = '0000'] = HERO.split(':'); S.hero = k; S.hb = { [k]: [...b].map((c) => (c === '0' ? null : c)) }; S.salv = { 0: true, 1: true, 2: true }; G.recalc(); }
// 天賦盤：--tree=路的順序（預設 wdasm），每條路照編號點，大節點 8 點後點；--no-tree 不點
const TREE = !args.includes('--no-tree'), TREE_ORDER = [...((args.find((a) => a.startsWith('--tree=')) || '--tree=wdasm').slice(7))].flatMap((p) => [0, 1, 2, 3, 4, 5, 6, 8, 10, 9, 11].map((i) => p + i));
const reach = {};
// --loot 用：換裝紀錄與戰力拆解
let seen = new Set(), upD = 0, upC = 0, enSp = 0;
const lootLine = () => {
  const eq = S.eq, A = G.stats(eq), cp = (f) => { const o = {}; for (const k in eq) if (eq[k]) { o[k] = JSON.parse(JSON.stringify(eq[k])); f(o[k]); } return o; };
  const x = (B) => `×${(A.A / B.A).toFixed(2)}/×${(A.D / B.D).toFixed(2)}`;
  const tal = S.tal; S.tal = {}; const noT = G.stats(eq); S.tal = tal;
  const its = Object.values(eq).filter(Boolean), en = its.reduce((s, i) => s + (i.en || 0), 0) / its.length;
  console.log(`      換裝 掉落 ${upD} 洗裝 ${upC}｜平均強化 +${en.toFixed(1)}｜碎片花在強化 ${Math.round(enSp)}｜` +
    `戰力拆解（攻/防） 詞綴 ${x(G.stats(cp((i) => { i.a = []; })))} 強化 ${x(G.stats(cp((i) => { i.en = 0; })))} ` +
    `傳奇套裝 ${x(G.stats(cp((i) => { delete i.u; delete i.set; })))} 天賦 ${x(noT)}`);
  upD = upC = enSp = 0;
};
let bestMx = 0, bestAt = 0;

const tryCraft = (kind, pickFn) => {
  while (S.c[kind] > 0) {
    const cand = Object.values(S.eq).filter((x) => x && !x.cor && pickFn(x)); // 已腐化的裝備 craft 會拒絕且不扣通貨，留著會無窮迴圈
    if (!cand.length) break;
    const x = cand[Math.floor(Math.random() * cand.length)];
    const c = JSON.parse(JSON.stringify(x));
    c.id = ++S.uid; c._cf = 1;
    G.craft(c, kind);
    S.inv.push(c);
    if (G.best(c).rel > 0) G.equip(c);
    S.inv = S.inv.filter((i) => i !== c);
  }
};

// 混沌石（v2：一次換一條，沒有復原）：選一件身上的稀有，先封印最有價值的 2 條，原地一直換到比原本好為止。
// 洗的過程中仍穿著原本那件（等同玩家拿同底材的備用件在洗），但洗壞了不能回到原本的詞綴。一半混沌石留給淬鍊。
const val = (eq) => { const st = G.stats(eq); return Math.log(st.A) + 0.5 * Math.log(st.D); };
let WIP = null;
const chaosWork = () => {
  let bud = Math.floor(S.c.ch / 2);
  if (WIP && (!S.eq[WIP.loc] || S.eq[WIP.loc].id !== WIP.id)) WIP = null;
  if (!WIP && bud > 0) {
    const locs = Object.keys(S.eq).filter((l) => { const x = S.eq[l]; return x && x.r === 2 && !x.pr && !x.cor; });
    if (!locs.length) return;
    const loc = locs[Math.floor(Math.random() * locs.length)], c = JSON.parse(JSON.stringify(S.eq[loc]));
    c.id = ++S.uid; c._cf = 1;
    const v0 = val(S.eq), drop = c.a.map((x, i) => (x.cr ? -1 : v0 - val({ ...S.eq, [loc]: { ...c, a: c.a.filter((_, j) => j !== i) } })));
    for (const i of drop.map((d, i) => [d, i]).sort((p, q) => q[0] - p[0]).slice(0, 2).map((p) => p[1])) if (drop[i] > 0) G.seal(c, i);
    WIP = { loc, id: S.eq[loc].id, c, v0 };
  }
  while (WIP && bud-- > 0 && G.craft(WIP.c, 'ch')) {
    if (val({ ...S.eq, [WIP.loc]: WIP.c }) > WIP.v0 + 1e-9) { S.eq[WIP.loc] = WIP.c; G.recalc(); WIP = null; }
  }
};
// 淬鍊：剩下的混沌石，優先淬鍊身上封印過的詞綴，挑最便宜（階級數字最大）的那條
const TS = { n: 0, c: 0, up: 0, dn: 0, z: 0 };
const temperAll = () => {
  for (let g = 0; g < 2000; g++) {
    let best = null;
    for (const it of Object.values(S.eq)) if (it) it.a.forEach((x, i) => { if (!G.canTp(it, x)) return; const sc = (x.sl ? 10 : 0) + x.t; if (!best || sc > best.sc) best = { it, i, sc, c: G.TPC(x.t)[0] }; });
    if (!best || S.c.ch < best.c) break;
    const r = G.temper(best.it, best.i); TS.n++; TS.c += best.c; if (r > 0) TS.up++; if (r < 0) TS.dn++; if (r > 0 && best.it.a[best.i].t === 0) TS.z++;
  }
  G.recalc();
};
// 寶石（v1.8，只從鑰石掉）：有鑰石就挑戰（不高於這輪最深的裡面挑最高的）；空的技能孔鑲最強的主動寶石、
// 空的輔助孔鑲等級最高的適用輔助、英雄寶石孔鑲目前英雄的；碎片的一半與通貨優先拿去升身上的寶石（最便宜的先升）。--no-gem 關閉
const GEMS = !args.includes('--no-gem'), GS = { run: 0, ok: 0, up: 0 };
const gemWork = () => {
  if (!S.run && S.ks.length && G.dead() <= 0) { const ok = S.ks.filter((k) => k.lv <= S.mx), k = ok.length ? ok[0] : S.ks[S.ks.length - 1]; G.startRun(k.id); if (S.run) GS.run++; }
  const T = (g) => G.GEM[g.k][1], val = (g) => G.GV(g.k, g.lv) * (G.GCD[g.k] ? 4 / G.GCD[g.k] : 1);
  for (const l of G.GSL) {
    const cur = S.gs[l], c = S.gb.filter((g) => T(g) === 'a' && !G.GSL.some((m) => m !== l && S.gs[m] && S.gs[m].k === g.k)).sort((a, b) => val(b) - val(a))[0];
    if (c && (!cur || val(c) > val(cur) * 1.05)) G.gemPut(c.id, l);
    const it = S.eq[l], a = S.gs[l]; if (!it || !it.so || !a) continue;
    for (let i = 0; i < it.so.length; i++) if (!it.so[i]) { const p = S.gb.filter((g) => T(g) === 's' && G.GEM[g.k][5] !== undefined && (!G.GEM[g.k][5] || G.GEM[g.k][5].split(' ').includes(a.k)) && !it.so.some((x) => x && x.k === g.k)).sort((x, y) => y.lv - x.lv)[0]; if (p) G.gemSo(p.id, it, i); }
  }
  if (S.hero && (!S.gs.wp || G.GEM[S.gs.wp.k][5] !== S.hero)) { const h = S.gb.filter((g) => T(g) === 'h' && G.GEM[g.k][5] === S.hero).sort((a, b) => b.lv - a.lv)[0]; if (h) G.gemPut(h.id, 'wp'); }
  const on = () => [...Object.values(S.gs), ...G.GSL.flatMap((l) => (S.eq[l] && S.eq[l].so) || [])].filter((g) => g && g.lv < 20);
  let bud = S.sh / 2;
  for (let n = 0; n < 200; n++) { const g = on().sort((a, b) => a.lv - b.lv)[0]; if (!g) break; const c = G.GUC(g.lv); if (c > bud || !G.gemUp(g)) break; bud -= c; GS.up++; }
  S.gb = S.gb.filter((g) => { if (T(g) === 'h' && G.GEM[g.k][5] !== S.hero) return true; const keep = S.gb.filter((x) => x.k === g.k).sort((a, b) => b.lv - a.lv)[0] === g; return keep; }); // 重複的只留最高等級（分解）
};
for (let m = 1; m <= MIN; m++) {
  G.step(60);
  if (GEMS) gemWork();
  S.auto = true;
  if (TREE) for (const k of TREE_ORDER) G.tpBuy(k);
  G.equipAll();
  if (CRAFT) {
    for (const it of [...S.inv]) if (it.r === 1 && S.c.al > 0) G.craft(it, 'al');
    tryCraft('ex', (x) => x && x.r >= 2 && x.a.length < 6);
    tryCraft('dv', (x) => x && x.r >= 2 && x.a.some((a) => a.t));
    chaosWork();
    temperAll();
    if (S.hero === 'cor') for (const x of Object.values(S.eq)) { const c = x && x.r >= 1 && !x.em && !x.cor ? Math.round(30 * (1 + x.il / 10)) * 3 : 0; if (c && S.sh >= c * 2) { S.sh -= c; x.em = 1; } } // 腐化之子：身上裝備刻侵蝕印記
    G.equipAll();
    // 碎片：優先強化身上最便宜的一件
    for (let g = 0; g < 200; g++) {
      let bi = null, bc = Infinity;
      for (const x of Object.values(S.eq)) if (x) { const c = G.ENC(x); if (c < bc) { bc = c; bi = x; } }
      if (!bi || S.sh < bc) break;
      S.sh -= bc; enSp += bc; bi.en = (bi.en || 0) + 1; bi.ens = (bi.ens || 0) + bc;
    }
    G.recalc();
  }
  // 背包整理：留傳奇與套裝，其餘分解（經過英雄的分解效果）
  S.inv = S.inv.filter((i) => { if (i.r >= 3) return true; G.unSo(i); S.sh += 1; G.forge && G.forge(i, 1); return false; }).slice(-20);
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
  if (LOOT) for (const i of Object.values(S.eq)) if (i && !seen.has(i.id)) { seen.add(i.id); if (i._cf) upC++; else upD++; }
  for (let f = 10; f <= 1000; f += 10) if (S.best >= f && !reach[f]) reach[f] = m;
  if (m % EVERY === 0) {
    const st = G.ST();
    console.log(`${String(m).padStart(4)}m 樓層 ${S.f}/${S.mx} 最深 ${S.best} Lv${S.lv} 轉生${S.reb} ` +
      `攻 ${st.A.toExponential(2)} 防 ${st.D.toExponential(2)} 抗 ${['fi', 'co', 'li'].map((k) => Math.round(st.res[k] * 100)).join('/')} ` +
      `擊殺 ${S.kc || 0} 死亡 ${S.dc || 0}`);
    if (LOOT) lootLine();
  }
}
console.log('到達樓層（分鐘）', JSON.stringify(reach));
if (GEMS) console.log(`寶石：鑰石挑戰 ${GS.run} 次、升級 ${GS.up} 次｜鑲著`, JSON.stringify(Object.fromEntries(Object.entries(S.gs).filter((e) => e[1]).map(([l, g]) => [l, g.k + g.lv + (S.eq[l] && S.eq[l].so ? '+' + S.eq[l].so.filter(Boolean).map((x) => x.k + x.lv).join('/') : '')]))));
console.log('天賦', JSON.stringify(S.tal), '累計精華', S.essT);
console.log(`淬鍊：${TS.n} 次、花 ${TS.c} 混沌、升階 ${TS.up}、掉階 ${TS.dn}、升到 T0 ${TS.z}｜身上詞綴階級`, JSON.stringify(Object.values(S.eq).filter(Boolean).flatMap((i) => i.a.map((x) => (x.t == null ? 'o' : 'T' + x.t))).reduce((o, k) => ((o[k] = (o[k] || 0) + 1), o), {})));
