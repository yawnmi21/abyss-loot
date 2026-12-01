// 流派比較：用同等級（物品等級 IL、全 T2 詞綴）的裝備組出各流派，
// 在同一層連續打 N 分鐘，比較每分鐘擊殺數、死亡次數與面板戰力。
// 用法：node tools/sim-builds.js [樓層=51] [分鐘=10] [物品等級=60]
// 注意：10 的倍數是守衛層（每層只有一隻守衛），量到的是打王速度而非清怪速度。
const load = require('./load-game');
const [F = 51, MIN = 10, IL = 60] = process.argv.slice(2).map(Number);
const G = load();
const S = G.S;
const BUILDS = require('./builds')(G, IL);

console.log(`第 ${F} 層${F % 10 === 0 ? '（守衛層：測的是打王速度）' : ''} · 每流派 ${MIN} 分鐘 · 物品等級 ${IL} 全 T2`);
for (const [name, mkEq] of Object.entries(BUILDS)) {
  Object.assign(S, { lv: 50, mx: F, f: F, best: F, k: 0, auto: false, hold: 0, tal: {}, kc: 0, dc: 0 });
  G.setEq(mkEq());
  const st = G.ST();
  // 實測對守衛的每秒傷害：只計守衛受傷期間（排除走位、生成空檔），用來校正面板「攻」
  let bd = 0, bt = 0;
  for (let t = 0; t < MIN * 60; t += 0.05) {
    const hp0 = new Map(G.EN().filter((e) => e.b).map((e) => [e, Math.max(0, e.hp)]));
    G.step(0.05); if (S.f !== F) { S.f = F; S.k = 0; }
    let d = 0; for (const [e, h] of hp0) { if (h < e.max) bt += 0.05; d += h - Math.max(0, e.hp); }
    bd += d;
  }
  console.log(`${name.padEnd(12, '　')} 擊殺/分 ${(S.kc / MIN).toFixed(1).padStart(5)}  死亡 ${String(S.dc).padStart(3)}  ` +
    `攻 ${st.A.toExponential(2)}  防 ${st.D.toExponential(2)}  單體DPS ${st.dps.toExponential(2)}` +
    (bt ? `  實測打王DPS ${(bd / bt).toExponential(2)}` : ''));
}
