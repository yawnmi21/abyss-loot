// 新內容強度量測：同一流派「有／沒有」新內容，比較攻擊戰力、實測打王 DPS（第 50 層）與清怪（第 51 層）。
// 用法：
//   node tools/sim-effect.js legend <特效鍵> [流派名稱]   例：node tools/sim-effect.js legend ign3 燃燒點燃
//   node tools/sim-effect.js hero <英雄鍵> [路線 a／b，後面可接等級，例如 a100；0 表示不選] [流派名稱]   例：node tools/sim-effect.js hero ash a60
//   node tools/sim-effect.js set <套裝鍵> [流派名稱]   （把該套裝 3 件疊到流派上）
//   node tools/sim-effect.js skill <主動寶石鍵> [流派名稱]   例：node tools/sim-effect.js skill ovf 法杖（Lv12 寶石鑲進空的技能孔）
//   node tools/sim-effect.js support <輔助寶石鍵> <主動寶石鍵> [流派名稱]   例：node tools/sim-effect.js support chn dash（兩邊都鑲 Lv12 主動寶石，有的那邊頭盔加 Lv10 輔助）
// 流派名稱可只寫開頭幾個字，預設「均衡基準」。每組跑 3 分鐘，有隨機性，結論看 2～3 次。
const load = require('./load-game');
const [kind, key, a3, a4] = process.argv.slice(2);
if (!kind || !key) { console.log('用法見檔案開頭註解'); process.exit(1); }
const IL = 60, MIN = +(process.env.MIN || 3);
const G = load({ ds: true });
const S = G.S;
const BUILDS = require('./builds')(G, IL);
const want = kind === 'hero' || kind === 'support' ? a4 : a3;
const bname = Object.keys(BUILDS).find((n) => n.startsWith(want || '均衡基準'));
if (!bname) { console.log('找不到流派：', want, '\n可用：', Object.keys(BUILDS).join('、')); process.exit(1); }
const hb = kind === 'hero' ? a3 || '0' : ''; const hl = +hb.slice(1) || 200; // 等級：測到哪一階

function run(on, F) {
  Object.assign(S, { lv: 85, mx: F, f: F, best: F, k: 0, auto: false, hold: 0, tal: {}, kc: 0, dc: 0, hero: null, hb: {}, fh: 0, mk: 0,
    salv: { 0: true, 1: true, 2: true } });
  G.EN().length = 0; G.heroReset();
  const eq = BUILDS[bname]();
  if (on && kind === 'legend') eq.am.u = key;
  const gem = (l, k, lv) => { if (!G.GEM[k]) { console.log('沒有這個寶石鍵：', k); process.exit(1); } S.gs[l] = { id: ++S.uid, k, lv }; };
  if (kind === 'legend' && key === 'ovfU') gem(G.GSL.find((l) => !S.gs[l]), 'ovf', 12); // 盈溢要有溢傷：有／無都鑲
  if (on && kind === 'skill') gem(G.GSL.find((l) => !S.gs[l]), key, 12);
  if (kind === 'support') { S.gs.hm = { id: ++S.uid, k: a3 || 'nova', lv: 12 }; eq.hm.so = [on ? { id: ++S.uid, k: key, lv: 10 } : null]; }
  if (on && kind === 'hero') { S.hero = key; S.hb = { [key]: hb[0] }; S.lv = hl; } // 深淵行者以疊滿印記量測（setEq 之後設定）
  if (on && kind === 'set') {
    const st = G.SETS[key]; if (!st) { console.log('沒有這個套裝鍵：', key); process.exit(1); }
    for (const sl of st.s) { const loc = sl === 'rg' ? 'r1' : sl; if (eq[loc]) eq[loc] = require('./builds').asSet(G, eq[loc], key); }
  }
  const lh = kind === 'legend' && G.UNQ && G.UNQ[key] && G.UNQ[key][2]; // 英雄專屬傳奇：有／無都用該英雄（全 a 分支）量測
  if (lh) { S.hero = lh; S.hb = { [lh]: 'a' }; S.lv = 200; }
  G.setEq(eq);
  if (S.hero === 'walk') { S.mk = 20 + (G.ST().u.walkH ? 10 : 0); G.recalc(); }
  const st = G.ST();
  let bd = 0, bt = 0; for (const k in G.DS) delete G.DS[k];
  for (let t = 0; t < MIN * 60; t += 0.05) {
    const h0 = new Map(G.EN().filter((e) => e.b).map((e) => [e, Math.max(0, e.hp)]));
    G.step(0.05); if (S.f !== F) { S.f = F; S.k = 0; }
    for (const [e, h] of h0) { if (h < e.max) bt += 0.05; bd += h - Math.max(0, e.hp); }
  }
  const sk = kind === 'support' ? a3 || 'nova' : kind === 'skill' ? key : null;
  return { A: st.A, D: st.D, boss: bt ? bd / bt : 0, kpm: S.kc / MIN, dc: S.dc, sk: sk ? (G.DS[sk] || 0) / MIN : 0 };
}
const pc = (x, y) => (x ? `${((y / x - 1) * 100).toFixed(0)}%` : '—').padStart(6);
const b0 = run(false, 50), c0 = run(false, 51), b1 = run(true, 50), c1 = run(true, 51);
console.log(`${kind} ${key}${hb.length ? ' ' + a3 : ''} · 流派：${bname}`);
console.log(`攻擊戰力 ${pc(b0.A, b1.A)}　防禦戰力 ${pc(b0.D, b1.D)}`);
console.log(`實測打王 ${pc(b0.boss, b1.boss)}　清怪 ${c0.kpm.toFixed(0)} → ${c1.kpm.toFixed(0)} 隻/分　死亡 ${c0.dc} → ${c1.dc}`);
if (kind === 'support') console.log(`技能本身（${a3 || 'nova'}）每分鐘傷害：打王 ${pc(b0.sk, b1.sk)}　清怪 ${pc(c0.sk, c1.sk)}（點燃、吸取不經擊中，不算在內）`);
console.log('判讀：攻擊戰力的變化要和「打王／清怪」實測同方向，幅度差約 2 成內；不一致就校正 stats()／heroA() 的係數。');
