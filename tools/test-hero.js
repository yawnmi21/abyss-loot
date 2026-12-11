// 英雄自我檢查：舊存檔換新制、路線與等級、每條路線的關鍵效果、英雄寶石
const assert = require('assert'); const load = require('./load-game');
const G = load({}), S = G.S, B = require('./builds')(G, 60), EQ = Object.keys(B).find((n) => n.startsWith('均衡'));
function set(h, p, lv, f = 50) { Object.assign(S, { hero: h, hb: p ? { [h]: p } : {}, lv, f, mx: f, best: f, k: 0, auto: false, hold: 0, mk: 0, fh: 0, run: null, tal: {}, gs: {}, gb: [], salv: {} });
  G.EN().length = 0; G.heroReset(); G.setEq(B[EQ]()); }
const until = (fn, s, pre) => { for (let t = 0; t < s; t += .05) { if (pre) pre(); G.tick(.05); S.f = S.mx; if (fn()) return true; } return false; };
const boss = () => { const b = G.EN().find((e) => e.b); if (b) b.hp = b.max = 1e15; S.hp = Math.max(S.hp, G.ST().mhp * .6); return b; };

// 1. 舊存檔：每階二選一的紀錄清掉、免費換一次；新存檔不受影響
{ const sv = JSON.parse(JSON.stringify(S)); sv.hero = 'twin'; sv.hb = { twin: ['a', 'b'], ash: [null, 'a'] }; sv.hsw = false; const s = load({ save: sv }).S;
  assert.deepStrictEqual(s.hb, {}); assert(s.hsw); const s2 = load({ save: { ...sv, hb: { twin: 'a' }, hsw: false } }).S; assert.strictEqual(s2.hb.twin, 'a'); assert(!s2.hsw); }
// 2. 等級不到沒有效果；選路線的按鈕
{ set('cor', 'a', 19); assert(!G.HQ('cor', 'a', 0)); S.lv = 20; assert(G.HQ('cor', 'a', 0) && !G.HQ('cor', 'b', 0) && !G.HQ('cor', 'a', 1)); S.lv = 180; assert(G.HQ('cor', 'a', 4));
  G.clk({ id: '', dataset: { hb: 'b' } }); assert.strictEqual(S.hb.cor, 'b'); }
// 3. 每位英雄、每條路、每一階：守衛與一般樓層各跑 20 秒，數值有限，頁面畫得出來
for (const h in G.HERO) for (const p of [null, 'a', 'b']) for (const lv of [20, 60, 100, 140, 180]) for (const f of [50, 51]) {
  set(h, p, lv, f); if (h === 'walk') { S.mk = 20; G.recalc(); } if (h === 'cor') { for (const x of Object.values(S.eq)) x.em = 1; G.recalc(); }
  G.step(20); const n = h + p + lv; assert(Number.isFinite(S.hp) && G.EN().every((e) => Number.isFinite(e.hp)), n); assert(G.ST().A > 0 && Number.isFinite(G.ST().D), n); assert(!/NaN|undefined/.test(G.heroHud()), n);
  G.setTabs('char', 'hero'); G.render(); }
// 4. 各路線的核心狀態都真的會發動（打守衛 90 秒內）
const X = () => G.HX(), go = (h, p, lv, fn, s = 90) => { set(h, p, lv); assert(until(fn, s, boss), `${h} ${p} ${lv} 沒發動`); };
go('ash', 'a', 20, () => X().bt > 0); go('ash', 'a', 180, () => X().wh); go('ash', 'b', 20, () => X().F.length); go('ash', 'b', 60, () => X().F.some((z) => z.v > 0));
go('smith', 'a', 20, () => X().T.length > 1); go('smith', 'a', 180, () => X().cl > 0); go('smith', 'b', 60, () => X().hn > 0, 200);
go('cor', 'b', 100, () => G.EN().some((e) => e.cr > 3)); go('twin', 'a', 180, () => X().W.length === 2); go('twin', 'b', 20, () => X().ec > 0);
go('sleep', 'a', 20, () => G.EN().some((e) => e.dc > 0)); go('sleep', 'b', 20, () => G.EN().some((e) => e.zn > 1)); go('blood', 'a', 20, () => X().bs > 0); go('blood', 'b', 20, () => X().bp > 0);
// 5. 致命傷：各救一次，冷卻中就會倒下
{ const save = () => { S.hp = 0; G.fatal(null); return S.hp > 0; };
  set('cor', 'a', 140); for (const x of Object.values(S.eq)) x.em = 1; G.recalc(); const c = G.ST().cn; assert(c >= 3 && save()); assert.strictEqual(G.ST().cn, c - 3); assert(!save()); G.step(3);
  set('walk', 'b', 180); S.mk = 20; G.recalc(); assert(save()); assert.strictEqual(S.mk, 10); S.mk = 20; assert(!save()); assert.strictEqual(S.mk, 20, '140 級：死亡不失去印記'); G.step(3);
  set('blood', 'a', 140); assert(save() && X().bs > 0); assert(!save()); G.step(3);
  set('walk', 'b', 20); S.mk = 20; G.recalc(); assert(!save()); assert.strictEqual(S.mk, 10); G.step(3); set('walk', 'a', 20); S.mk = 20; G.recalc(); save(); assert.strictEqual(S.mk, 0); G.step(3); }
// 6. 血誓者：狂血的治療不會超過上限，多的變血盾，血盾會吸收傷害
{ set('blood', 'a', 20); X().cap = .3; S.hp = G.ST().mhp * .3; G.heal(G.ST().mhp * .2); assert(Math.abs(S.hp / G.ST().mhp - .3) < 1e-6); const b = X().bs; assert(b > 0); S.es = 0;
  const h = S.hp; for (let i = 0; i < 200 && X().bs === b; i++) G.hurt(b / 1000); assert(X().bs < b); assert.strictEqual(S.hp, h); }
// 7. 分解裝備＝鐵料
{ set('smith', 'a', 20); G.forge({ r: 0 }, 1); assert.strictEqual(X().T.length, 1); set('smith', 'b', 20); G.forge({ r: 0 }, 1); assert.strictEqual(X().q, 1); }
// 8. 英雄寶石：侵蝕上限、印記上限
{ set('cor', null, 100); for (const x of Object.values(S.eq)) x.em = 1; S.gs = {}; G.recalc(); const a = G.ST().cn; S.gs = { wp: { id: 1, k: 'corA', lv: 20 } }; G.recalc(); assert(G.ST().cn >= a); assert.strictEqual(G.ST().hg.v, 4); }
console.log('英雄測試全部通過');
