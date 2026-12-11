// 世界王與腐化自我檢查：node tools/test-abyss.js
const assert = require('assert'), G = require('./load-game')(), S = G.S;
const B = require('./builds')(G, 110), copy = (x) => JSON.parse(JSON.stringify(x));
const wear = (n) => { const e = B[n](); for (const l in e) if (e[l]) e[l].id = ++S.uid; G.setEq(e); return e; };
S.lv = 90; S.mx = S.best = 120; S.auto = true;
// 1. 腐化機率與結果
{ const n = {}, N = 20000; for (let i = 0; i < N; i++) { const it = G.mk(100, 2), m = G.corrupt(it, i % 5); assert(it.cor && it.lk); assert.strictEqual(G.corrupt(it, 0), null);
    const k = it.ab ? it.ab[0] : it._gone ? 'x' : it.a.some((x) => x.xl) ? 'l' : /掉到/.test(m) ? 'd' : 'n'; n[k] = (n[k] || 0) + 1; assert(it.a.every((x) => Number.isFinite(x.v) && x.v > 0)); }
  for (const [k, p] of [['a', .24], ['b', .18], ['l', .24], ['x', .03]]) assert(Math.abs(n[k] / N - p) < .012, k + n[k]);
  const it = G.mk(100, 2); it.a = [{ k: 'life', v: 1, t: 2 }]; G.corrupt(it, 0, .5); const top = G.AFK.life[2](100) * 1.4; assert(it.a[0].v > top, '超限要比 T0 上限高'); }
// 2. 十種深淵詞綴：開兩分鐘都不會壞；裝上時攻或防要上升（萬鏡歸一要看詞綴）
for (const hero of [null, 'cor', 'twin', 'blood']) for (const b of ['技能觸發（秘術師）', '均衡基準（單手劍＋盾）']) for (const k of 'ab') for (let i = 0; i < 5; i++) {
  S.hero = hero; G.heroReset(); const e = wear(b); S.lo = [null, copy(e)]; S.f = 60; S.hold = 1e9; G.recalc(); const p0 = G.ST().A * G.ST().D; e.am.ab = k + i; G.setEq(e);
  if (b[0] === '技' && k + i !== 'b1' && k + i !== 'b4' && k + i !== 'a0') assert(G.ST().A * G.ST().D > p0, k + i);
  for (let j = 0; j < 4; j++) G.eat(G.mk(60, 1)); G.step ? G.step(60) : 0; assert(Number.isFinite(S.hp) && S.hp <= G.ST().mhp + 1e-6, k + i + S.hp); assert(G.EN().every((x) => Number.isFinite(x.hp) && Number.isFinite(x.x))); assert(G.ABst().BUG.length <= 20); S.run = null; }
S.hero = null; S.lo = [];
// 3. 抹除：死亡改成補滿並停用一件；全部停用後會死
{ const e = wear('均衡基準（單手劍＋盾）'); e.am.ab = 'b2'; G.setEq(e); G.setOFS({}); let n = 0; while (G.dead() <= 0 && n < 30) { G.die(null); n++; } assert(n >= 1 && n <= 11, n); G.setOFS({}); G.step(3); }
// 4. 世界王：第一次要打贏才能過；重打會扣次數、失敗不扣；掉對的血
{ S.wk = 0; S.bl = [0, 0, 0, 0, 0]; S.wt = 3; const e = wear('暴擊匕首（處刑人）'); S.f = S.mx = 100; S.hold = 0; S.k = 0; G.EN().length = 0; G.step(1); assert(G.EN().some((x) => x.wb === 1), '第 100 層要出現世界王'); G.EN().find((x) => x.wb).hp = 0; G.step(.2); assert(S.wk === 1 && S.bl[0] === 1 && S.f === 101, JSON.stringify([S.wk, S.bl, S.f]));
  S.f = 100; S.k = 0; G.EN().length = 0; G.step(1); assert(!G.EN().some((x) => x.wb), '打贏過就是普通守衛');
  S.f = 101; G.startKing(2); assert(!S.run); G.startKing(1); assert(S.run && S.run.wb === 1); G.step(.5); G.EN().find((x) => x.wb).hp = 0; G.step(.2); assert(!S.run && S.wt === 2 && S.bl[0] === 2 && S.f === 101);
  G.startKing(1); G.step(.2); G.die(null); assert(!S.run && S.wt === 2); G.step(3);
  for (const n of [1, 2, 3, 4, 5, 8]) { S.wk = 10; S.wt = 9; G.startKing(n); S.hp = 1e30; for (let t = 0; t < 40; t++) { const x = G.EN().find((x) => x.wb); if (x) x.hp = x.max; S.hp = 1e30; G.step(1); assert(Number.isFinite(S.hp)); } if (S.run) G.runEnd(false, '測試'); } }
// 鑰石：同一刻殺光最後幾隻，守衛仍要出現（曾經被剩下的屍體直接算成擊敗守衛）
{ const G2 = require('./load-game')(), T = G2.S; let n = 0; for (let i = 0; i < 20; i++) { Object.assign(T, { lv: 80, f: 50, mx: 60, best: 60, k: 39, hold: 0, auto: true }); T.run = { lv: 50, rf: 60, au: true, m: {}, mods: [], q: 0, r: 0, x: 0, ph: 0 }; G2.EN().length = 0; T.hp = G2.ST().mhp;
    for (let t = 0; t < 200 && G2.EN().length < 1; t++) { T.hp = G2.ST().mhp; G2.step(.05); } const e = G2.EN()[0]; if (!T.run || !e) continue; for (let j = 0; j < 3; j++) G2.EN().push({ ...e }); for (const x of G2.EN()) x.hp = 0; G2.step(.05); n++; assert(T.run && T.run.ph === 1 && T.k === 0, '鑰石守衛被跳過'); } assert(n > 10, n); }
console.log('世界王與腐化測試全部通過');
