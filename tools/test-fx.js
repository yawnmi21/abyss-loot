// 戰鬥特效冒煙測試：強制開啟特效，每位英雄（全 A／全 B）× 每個流派 × 輪流掛機制型傳奇，戰鬥 40 秒並每 0.1 秒畫一次，抓執行期錯誤。
// 特效只改畫面，平常的模擬不會跑到特效程式；改了特效或新增會發動的內容後跑這支。
// 用法：node tools/test-fx.js
const load = require('./load-game');
const G = load({ fx: true });
const S = G.S;
const B = require('./builds')(G, 60);
const heroes = [null, 'ash', 'smith', 'cor', 'walk', 'twin', 'sleep', 'blood'];
const legs = Object.keys(G.UNQ);
let n = 0;
const ACT = ['nova', 'dash', 'orb', 'ovf', 'pre', 'mt', 'ac'], SUP = ['mul', 'are', 'chn', 'hst', 'foc', 'cvf', 'cvc', 'cvl', 'ign', 'lch'];
for (const h of heroes) for (const br of ['aaaa', 'bbbb']) for (const bn of Object.keys(B)) {
  Object.assign(S, { lv: 85, mx: 50, f: 50, best: 50, k: 0, auto: false, hold: 0, tal: {}, hero: h, hb: h ? { [h]: [...br] } : {}, mk: 15, salv: {} });
  G.EN().length = 0; G.heroReset();
  const eq = B[bn](); eq.am.u = legs[n++ % legs.length]; G.setEq(eq);
  // v1.8 寶石：四個技能孔輪流鑲 7 種主動寶石、每件一顆輔助，英雄寶石輪流 A／B
  G.GSL.forEach((l, i) => { S.gs[l] = { id: ++S.uid, k: ACT[(n + i) % ACT.length], lv: 12 }; if (eq[l]) eq[l].so = [{ id: ++S.uid, k: SUP[(n + i) % SUP.length], lv: 10 }]; });
  if (h) S.gs.wp = { id: ++S.uid, k: h + (br[0] === 'a' ? 'A' : 'B'), lv: 15 }; G.recalc();
  try {
    for (let i = 0; i < 800; i++) { G.step(0.05); if (i % 2 === 0) G.draw(); if (i === 400) { S.f = 51; S.k = 0; } }
  } catch (e) { console.log(`失敗：英雄 ${h || '無'} ${br} · ${bn} · 傳奇 ${eq.am.u}`); throw e; }
}
console.log(`特效冒煙測試通過：${n} 組（英雄 ${heroes.length - 1} 位＋無英雄 × 2 分支 × ${Object.keys(B).length} 流派，傳奇輪流 ${legs.length} 種）`);
