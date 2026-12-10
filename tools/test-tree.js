// 天賦盤與 v2 新寶石自我檢查：點數與門檻、每格單獨生效、大節點機制、新寶石、舊存檔、特效繪製不出錯。
// 用法：node tools/test-tree.js
const assert = require('assert');
const load = require('./load-game');
const fresh = (o) => { const G = load(o), S = G.S; Object.assign(S, { lv: 60, mx: 51, best: 51, f: 51, auto: false, hold: 1e9 }); G.setEq(Object.values(require('./builds')(G, 60))[0]()); return G; };
const fin = (G, m) => { const t = G.ST(); for (const k of ['A', 'D', 'dmg', 'mhp', 'es', 'dps']) assert(Number.isFinite(t[k]), `${m} ${k}=${t[k]}`); assert(Number.isFinite(G.S.hp), m + ' hp'); };

{ // 點數、門檻、大節點上限
  const G = fresh(), S = G.S; S.tp = {}; S.wk = 0; S.best = S.mx = 51;
  assert.equal(G.tpMax(), 2); S.wk = 1; assert.equal(G.tpMax(), 5);
  assert(!G.tpBuy('w3'), '第二排要先點 2 格'); assert(G.tpBuy('w0')); assert(!G.tpBuy('w0'), '不能重複點'); assert(G.tpBuy('w1')); assert(G.tpBuy('w3'));
  assert(!G.tpBuy('w10'), '大節點要 8 格'); assert(!G.tpBuy('z0')); assert(!G.tpBuy('w12'));
  S.best = 1200; for (const p of 'wma') for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) G.tpBuy(p + i);
  assert(G.tpBuy('w10')); assert(G.tpBuy('m10')); assert(G.tpBuy('a10'), '大節點沒有數量上限');
}
{ // 每一格單獨開、打 20 秒
  const G = fresh();
  for (const p in G.TREE) { assert.equal(G.TREE[p][2].length, 12); for (let i = 0; i < 12; i++) { G.S.tp = { [p + i]: 1 }; G.setEq(G.S.eq); G.step(20); fin(G, p + i); } }
}
{ // 圓滿：整條 12 格點滿，代價減輕；說明文字裡的代價要對得上
  const G = fresh(), S = G.S; const full = (p, n = 12) => { S.tp = {}; for (let i = 0; i < n; i++) S.tp[p + i] = 1; G.setEq(S.eq); return G.ST(); };
  const wm = (p, n) => full(p, n).wm; assert(!full('m', 11).tf.m); assert(full('m').tf.m); assert(Math.abs(wm('m', 12) / wm('m', 11) - 0.9 / 0.8) < 1e-9); assert(!G.ST().tf.w);
  for (const p in G.TREE) for (const n of G.TREE[p][2]) if (n[3]) assert(n[1].includes(n[3][0]), n[0] + ' 的代價文字對不上');
  full('d'); for (let i = 0, seen = 0; i < 400; i++) { G.step(0.05); if (G.tst().ston > 0) seen++; if (i === 399) assert(seen > 20); } fin(G, '圓滿石像');
}
{ // 決鬥點名血最厚的
  const G = fresh(); G.S.tp = { w10: 1 }; G.step(10); const en = G.EN(), d = G.tst().DUEL; if (en.length) assert(d && en.includes(d));
  // 走向決鬥對象，不是最近的那隻
  G.H.x = 180; G.H.y = 150; en.length = 0; G.S.hp = G.ST().mhp;
  const foe = (x, max) => ({ ty: 'n', mx: { ph: 1 }, x, y: 150, hp: max, max, atk: 0, aps: 0.1, at: 0, ab: 0, spd: 0, r: 8, in: 1, bt: 0, bd: 0, sl: 0, sp: 0, fz: 0, ot: 0 });
  const big = foe(340, 1e12); en.push(foe(80, 1e11), big); for (let i = 0; i < 20; i++) G.tick(0.05);
  assert.strictEqual(G.tst().DUEL, big); assert(G.H.x > 200, '要走向決鬥對象：' + G.H.x);
}
{ // 石像：不受傷，結束後解除
  const G = fresh(); G.S.tp = { d10: 1 }; let on = 0; for (let i = 0; i < 400; i++) { G.step(0.05); if (G.tst().ston > 0) { on++; const h = G.S.hp; G.hurt(1e12, G.EN()[0], { ph: 1 }); assert(G.S.hp === h, '石像要擋下'); } }
  assert(on > 20, '石像沒發動');
}
{ // 瘟鐘：異常存起來，敲鐘才扣
  const G = fresh(); G.S.tp = { a10: 1, a5: 1 }; G.setEq(G.S.eq); for (let i = 0; i < 600 && !G.EN().some((e) => e.bel > 0); i++) G.step(0.05);
  const e = G.EN().find((x) => x.bel > 0); assert(e, '沒有存量'); e.hp = e.max = 1e30; e.bel = 12345; const h = e.hp; G.bell(); assert.equal(e.bel, 0); e.hp = 1e6; e.bel = 5e5; G.bell(); assert.equal(e.hp, 5e5); void h;
}
{ // 命骰六面都出現、碎片有給
  const G = fresh(); G.S.tp = { s10: 1 }; const seen = new Set(); for (let i = 0; i < 200; i++) { G.rollDie(); seen.add(G.tst().DIE); } assert.equal(seen.size, 6); G.step(5); fin(G, '命骰');
}
{ // 新主動寶石：打得出傷害；輔助倒影與轉換
  for (const k of ['bh', 'vsh', 'brd']) for (const m10 of [0, 1]) {
    const G = load({ ds: true }), S = G.S; Object.assign(S, { lv: 60, mx: 51, best: 51, f: 51, auto: false, hold: 1e9 }); G.setEq(Object.values(require('./builds')(G, 60))[0]());
    if (m10) S.tp = { m10: 1, m6: 1, m8: 1 };
    S.gb = []; G.addGem({ id: 9001, k, lv: 5 }); G.gemPut(9001, 'hm'); G.addGem({ id: 9002, k: 'ac', lv: 5 }); G.gemPut(9002, 'ch');
    S.eq.hm.so = [{ id: 9003, k: 'rfl', lv: 5 }, { id: 9004, k: 'cvh', lv: 5 }]; G.setEq(S.eq);
    assert(G.ST().sg[k].rf > 0.2); assert.equal(G.ST().sg[k].el, 'ho'); const A1 = G.ST().A; assert(A1 > 0);
    G.step(60); fin(G, k); assert(G.DS[k] > 0, k + ' 沒有傷害');
  }
}
{ // 世界王第二輪帶兩種考驗
  const G = fresh(), S = G.S; S.wk = 7; S.wt = 9; S.lv = 300; S.tal.str = S.tal.vit = 120; G.setEq(S.eq);
  G.startKing(6); let e; for (let i = 0; i < 200 && !(e && e.ws); i++) { G.step(0.05); e = G.EN().find((x) => x.wb) || e; } assert(e && e.ws.length === 2 && e.ws[0] === 0 && e.ws[1] === 1);
}
{ // 舊存檔沒有 tp
  const G0 = load(); const sv = JSON.parse(JSON.stringify(G0.S)); delete sv.tp; delete sv.tpr; const G = load({ save: sv }); assert.deepEqual(G.S.tp, {}); assert.equal(G.S.tpr, 1);
}
{ // 特效與繪製：全部天賦與寶石一起開
  const G = fresh({ fx: true }), S = G.S; S.tp = { w10: 1, d10: 1, a10: 1, s10: 1, w6: 1, m6: 1, m8: 1, a5: 1, a6: 1 };
  ['bh', 'vsh', 'brd', 'nova'].forEach((k, i) => { G.addGem({ id: 9100 + i, k, lv: 10 }); G.gemPut(9100 + i, G.GSL[i]); });
  G.setEq(S.eq); const cv = G.elements.cv; cv.clientWidth = 360; cv.clientHeight = 300; for (let i = 0; i < 900; i++) { G.step(0.05); G.draw(); } fin(G, '繪製');
}
console.log('天賦盤測試全部通過');
