// 倉庫自我檢查：node tools/test-stash.js
const assert = require('assert'), load = require('./load-game');
const G = load(), S = G.S;
// 1. 開格價格：第 1 格 200、每格 +30、全開 1,143,450，碎片不夠或滿 300 格都不能開
assert.deepStrictEqual([S.whn, G.whCost(1), G.whCost(30), G.whCost(270), G.whCost(999)], [30, 200, 19050, 1143450, 1143450]);
S.sh = 199; assert(!G.whBuy(1) && S.whn === 30 && S.sh === 199);
S.sh = 1143450; assert(G.whBuy(1) && S.whn === 31); while (S.whn < 300) assert(G.whBuy(10));
assert(S.sh === 0 && S.whn === 300 && !G.whBuy(1));
// 2. 存取：滿了不能存、背包滿不能取，不會複製或消失
S.whn = 30; const it = G.mk(60, 3); it.so = null; S.inv = [it];
assert(G.whIn(it) && !G.whIn(it) && S.inv.length === 0 && S.wh.length === 1);
// 3. 倉庫裡的裝備：不能分解、萃取、裝備、打造；可以鎖定、看詳情
S.c = Object.fromEntries(Object.keys(S.c).map((k) => [k, 99])); const sh0 = S.sh, a0 = JSON.stringify(it.a);
G.setTabs('inv', 'wh'); G.render();
for (const a of ['sv', 'sv', 'ext', 'ext', 'eq', 'un', 'en', 'dv', 'crp', 'crp', 'wi']) { G.setSel(it.id); G.act(a); G.sheet(); }
assert(S.wh.length === 1 && S.inv.length === 0 && S.sh === sh0 && JSON.stringify(it.a) === a0 && !it.cor && !it.en && !Object.values(S.eq).includes(it));
G.setSel(it.id); G.act('lk'); assert(it.lk); G.act('lk'); assert(!it.lk);
G.equipAll(); assert(S.wh.includes(it));
// 4. 每種稀有度的詳情與 300 件的列表都畫得出來
while (S.wh.length < 30) { const x = G.mk(60, S.wh.length % 4); S.inv.push(x); assert(G.whIn(x)); G.setSel(x.id); G.sheet(); }
const y = G.mk(60, 2); S.inv = [y]; assert(!G.whIn(y) && S.inv.includes(y));
S.inv = Array.from({ length: G.CAP() }, () => G.mk(60, 2)); assert(!G.whOut(it) && S.wh.includes(it));
S.inv.pop(); G.setSel(it.id); G.act('wo'); assert(S.inv.includes(it) && !S.wh.includes(it));
S.whn = 300; while (S.wh.length < 300) S.wh.push(G.mk(60, 2));
G.render(); const html = G.elements.pane.innerHTML; assert.strictEqual((html.match(/data-id=/g) || []).length, 60);
// 5. 轉生保留；存檔讀回來還在；舊存檔補上 30 格
S.mx = 60; assert(G.rebirth() && S.wh.length === 300 && S.whn === 300);
const s2 = JSON.parse(JSON.stringify(S)), G2 = load({ save: s2 }); assert(G2.S.wh.length === 300 && G2.S.whn === 300);
delete s2.wh; delete s2.whn; const G3 = load({ save: s2 }); assert(G3.S.wh.length === 0 && G3.S.whn === 30);
console.log('倉庫檢查通過');
