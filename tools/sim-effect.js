// 新內容強度量測：同一流派「有／沒有」新內容，比較攻擊戰力、實測打王 DPS（第 50 層）與清怪（第 51 層）。
// 用法：
//   node tools/sim-effect.js legend <特效鍵> [流派名稱]   例：node tools/sim-effect.js legend ign3 燃燒點燃
//   node tools/sim-effect.js hero <英雄鍵> [分支 4 碼，0 表示不選] [流派名稱]   例：node tools/sim-effect.js hero ash aa00
//   node tools/sim-effect.js set <套裝鍵> [流派名稱]   （把該套裝 3 件疊到流派上）
//   node tools/sim-effect.js skill <技能詞綴鍵> [流派名稱]   例：node tools/sim-effect.js skill ovf 法杖（加一條 T2 技能詞綴到武器）
// 流派名稱可只寫開頭幾個字，預設「均衡基準」。每組跑 3 分鐘，有隨機性，結論看 2～3 次。
const load = require('./load-game');
const [kind, key, a3, a4] = process.argv.slice(2);
if (!kind || !key) { console.log('用法見檔案開頭註解'); process.exit(1); }
const IL = 60, MIN = 3;
const G = load();
const S = G.S;
const BUILDS = require('./builds')(G, IL);
const want = kind === 'hero' ? a4 : a3;
const bname = Object.keys(BUILDS).find((n) => n.startsWith(want || '均衡基準'));
if (!bname) { console.log('找不到流派：', want, '\n可用：', Object.keys(BUILDS).join('、')); process.exit(1); }
const hb = kind === 'hero' ? [...(a3 || '0000')].map((c) => (c === '0' ? null : c)) : [];

function run(on, F) {
  Object.assign(S, { lv: 85, mx: F, f: F, best: F, k: 0, auto: false, hold: 0, tal: {}, kc: 0, dc: 0, hero: null, hb: {}, fh: 0, mk: 0,
    salv: { 0: true, 1: true, 2: true } });
  G.EN().length = 0; G.heroReset();
  const eq = BUILDS[bname]();
  if (on && kind === 'legend') eq.am.u = key;
  if (kind === 'legend' && key === 'ovfU') eq.wp.a.push({ k: 'ovf', v: Math.round(G.AFK.ovf[2](G.LV('ovf', IL)) * 0.95), t: 2 }); // 盈溢要有溢傷詞綴：有／無都加
  if (on && kind === 'skill') { const a = G.AFK[key]; if (!a) { console.log('沒有這個詞綴鍵：', key); process.exit(1); } eq.wp.a.push({ k: key, v: Math.round(a[2](G.LV(key, IL)) * 0.95), t: 2 }); }
  if (on && kind === 'hero') { S.hero = key; S.hb = { [key]: hb }; } // 深淵行者以疊滿印記量測（setEq 之後設定）
  if (on && kind === 'set') {
    const st = G.SETS[key]; if (!st) { console.log('沒有這個套裝鍵：', key); process.exit(1); }
    for (const sl of st.s) { const loc = sl === 'rg' ? 'r1' : sl; if (eq[loc]) eq[loc].set = key; }
  }
  const lh = kind === 'legend' && G.UNQ && G.UNQ[key] && G.UNQ[key][2]; // 英雄專屬傳奇：有／無都用該英雄（全 a 分支）量測
  if (lh) { S.hero = lh; S.hb = { [lh]: ['a', 'a', 'a', 'a'] }; }
  G.setEq(eq);
  if (S.hero === 'walk') { S.mk = (S.hb.walk[2] === 'a' ? 30 : 20) + (G.ST().u.walkH ? 10 : 0); G.recalc(); }
  const st = G.ST();
  let bd = 0, bt = 0;
  for (let t = 0; t < MIN * 60; t += 0.05) {
    const h0 = new Map(G.EN().filter((e) => e.b).map((e) => [e, Math.max(0, e.hp)]));
    G.step(0.05); if (S.f !== F) { S.f = F; S.k = 0; }
    for (const [e, h] of h0) { if (h < e.max) bt += 0.05; bd += h - Math.max(0, e.hp); }
  }
  return { A: st.A, D: st.D, boss: bt ? bd / bt : 0, kpm: S.kc / MIN, dc: S.dc };
}
const pc = (x, y) => (x ? `${((y / x - 1) * 100).toFixed(0)}%` : '—').padStart(6);
const b0 = run(false, 50), c0 = run(false, 51), b1 = run(true, 50), c1 = run(true, 51);
console.log(`${kind} ${key}${hb.length ? ' ' + a3 : ''} · 流派：${bname}`);
console.log(`攻擊戰力 ${pc(b0.A, b1.A)}　防禦戰力 ${pc(b0.D, b1.D)}`);
console.log(`實測打王 ${pc(b0.boss, b1.boss)}　清怪 ${c0.kpm.toFixed(0)} → ${c1.kpm.toFixed(0)} 隻/分　死亡 ${c0.dc} → ${c1.dc}`);
console.log('判讀：攻擊戰力的變化要和「打王／清怪」實測同方向，幅度差約 2 成內；不一致就校正 stats()／heroA() 的係數。');
