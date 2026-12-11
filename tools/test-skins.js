// 英雄外觀自我檢查：node tools/test-skins.js（特殊解鎖條件，達成與沒達成各測一次）
const assert = require('assert'), load = require('./load-game');
// 遊戲開局就存下 Math.random，要在載入前換掉才能指定亂數
const rnd = Math.random; let fix = null; Math.random = () => (fix == null ? rnd() : fix);
const withR = (v, fn) => { fix = v; try { return fn(); } finally { fix = null; } };
const G = load(), S = G.S, ok = (k) => !!G.SKN.find((x) => x[0] === k)[3]();
const NEW = ['nude', 'wick', 'd999', 'dust', 'luck', 'n7777', 'rags', 'stone', 'c444', 'mask'];
assert.deepStrictEqual(NEW.filter(ok), []); assert(new Set(G.SKN.map((x) => x[0])).size === G.SKN.length);
// 擊殺第 f 層守衛：等守衛出現，鎖血量 pct 後把牠打死
function boss(f, pct, mid) { Object.assign(S, { f, mx: Math.max(S.mx, f), k: 0, wk: Math.max(0, f / 100 - 1), run: null, hold: 0 }); G.EN().length = 0; S.hp = G.ST().mhp;
  for (let i = 0; i < 2000 && !G.EN().some((e) => e.b); i++) { S.hp = S.es = 1e9; G.tick(.05); }
  const b = G.EN().find((e) => e.b); assert(b, '沒有守衛'); if (mid) mid(); S.hp = G.ST().mhp * pct; G.EN().splice(0, 99, b); b.atk = 0; b.hp = 0; G.tick(.05); }
// 赤身：40 層以下、打到一半才脫都不算
G.setEq({}); boss(30, 1); assert(!ok('nude'));
const w = G.mk(50, 2); w.s = 'wp'; G.setEq({ wp: w }); boss(40, 1, () => { G.tick(.05); G.setEq({}); }); assert(!ok('nude'));
G.setEq({}); boss(40, 1); assert(ok('nude'));
// 世界王：殘血、全英雄（一般守衛、第 500 層以外、滿血都不算）
S.hero = null; boss(50, .02); boss(400, .02); boss(500, 1); assert(!ok('wick')); boss(500, .02); assert(ok('wick'));
const H = Object.keys(G.HERO); H.forEach((h, i) => { assert(!ok('mask')); S.hero = h; G.heroReset(); G.recalc(); boss(500, 1); assert.strictEqual(ok('mask'), i === H.length - 1); }); S.hero = null;
// 死亡次數與 4:44（換掉 Date 只影響時分）
S.sx.dn = 2999; S.dc = 9999; assert(!ok('d999')); const gh = Date.prototype.getHours, gm = Date.prototype.getMinutes;
try { Date.prototype.getHours = () => 4; Date.prototype.getMinutes = () => 43; G.step(5); G.die(null); assert(!ok('c444') && ok('d999'));
  Date.prototype.getMinutes = () => 44; G.step(5); G.die(null); assert(ok('c444')); } finally { Date.prototype.getHours = gh; Date.prototype.getMinutes = gm; }
// 淬鍊：中間沒掉階就重算
{ const it = G.mk(120, 2), t = (v) => { it.a[0].t = 1; S.c.ch = 99; return withR(v, () => G.temper(it, 0)); }; it.cor = 0;
  it.a = [{ k: 'life', t: 1, v: 1 }]; for (let i = 0; i < 9; i++) assert.strictEqual(t(.3), -1); assert.strictEqual(t(.9), 0); for (let i = 0; i < 9; i++) t(.3); assert(!ok('luck')); t(.3); assert(ok('luck')); }
// 腐化碎裂：要太古傳奇
for (const pr of [0, 1]) { const it = G.mk(100, 3); it.pr = pr; S.inv = [it]; S.bl = [1, 0, 0, 0, 0]; S.wk = 1; G.setSel(it.id); G.act('bk0'); G.act('crp'); withR(.99, () => G.act('crp')); assert(!S.inv.includes(it)); assert.strictEqual(ok('dust'), !!pr); }
// 碎片：只有在外觀頁才算，之後花掉也保留
S.sh = 7777; G.setTabs('char', 'stat'); assert(!ok('n7777')); G.setTabs('more', 'skin'); S.sh = 7778; assert(!ok('n7777')); S.sh = 7777; G.render(); S.sh = 0; assert(ok('n7777'));
// 倉庫與時間
S.wh = Array.from({ length: 250 }, () => G.mk(1, 0)); S.wh[0].r = 1; assert(!ok('rags')); S.wh[0].r = 0; assert(ok('rags')); S.wh = [];
S.rt = 1e9; S.sx.on = 259199; assert(!ok('stone')); S.sx.on = 259200; assert(ok('stone'));
// 存讀檔與轉生後都保留；舊存檔沒有 S.sx 也能開
S.mx = 60; assert(G.rebirth() && S.sx.on === 0); G.step(1); assert(S.sx.on > .9); assert.deepStrictEqual(NEW.filter((k) => !ok(k)), []);
const sv = JSON.parse(JSON.stringify(S)), g2 = load({ save: sv }); assert(NEW.every((k) => g2.SKN.find((x) => x[0] === k)[3]()));
delete sv.sx; const g3 = load({ save: sv }); g3.setTabs('more', 'skin'); g3.render(); assert(!/undefined|NaN/.test(g3.elements.pane.innerHTML));
console.log('test-skins：全部通過');
