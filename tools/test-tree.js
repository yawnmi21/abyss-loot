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
  assert(!full('m', 11).tf.m); assert(full('m').tf.m); assert(!G.ST().tf.w);
  for (const p in G.TREE) for (const n of G.TREE[p][2]) if (n[3]) assert(n[1].includes(n[3][0]), n[0] + ' 的代價文字對不上');
  full('s'); const two = new Set(); for (let i = 0; i < 300; i++) { G.rollDie(); const t = G.tst(); assert(new Set([t.DIE, t.DIE2, t.DIE3]).size === 3 && t.DIE2 >= 1 && t.DIE2 <= 5 && t.DIE3 >= 1); two.add(t.DIE2); } assert.equal(two.size, 5);
}
{ // 決鬥點名血最厚的
  const G = fresh(); G.S.tp = { w10: 1 }; G.step(10); let ok = 0; for (let i = 0; i < 400 && !ok; i++) { G.step(0.05); ok = G.EN().includes(G.tst().DUEL); } assert(ok, '沒有鎖定敵人');
  // 走向決鬥對象，不是最近的那隻
  const en = G.EN(); G.H.x = 180; G.H.y = 150; en.length = 0; G.S.hp = G.ST().mhp;
  const foe = (x, max) => ({ ty: 'n', mx: { ph: 1 }, x, y: 150, hp: max, max, atk: 0, aps: 0.1, at: 0, ab: 0, spd: 0, r: 8, in: 1, bt: 0, bd: 0, sl: 0, sp: 0, fz: 0, ot: 0 });
  const big = foe(340, 1e12); en.push(foe(80, 1e11), big); for (let i = 0; i < 20; i++) G.tick(0.05);
  assert.strictEqual(G.tst().DUEL, big); assert(G.H.x > 200, '要走向決鬥對象：' + G.H.x);
}
{ // 緩刑：先承受 40%，其餘 5 秒內扣完
  const G = fresh(), S = G.S; S.tp = { d10: 1 }; G.setEq(S.eq); G.ST().blk = G.ST().eva = G.ST().sdg = 0; S.es = 0; G.EN().length = 0; G.hurt(G.ST().mhp * 0.1, null, { tr: 1 }); const st = G.ST(), loss = st.mhp - S.hp, st0 = G.tst().stg;
  assert(st0 > 0 && Math.abs(st0 / loss - 3) < 0.1, `緩刑比例 ${st0 / loss}`); for (let i = 0; i < 110; i++) { G.EN().length = 0; G.tick(0.05); } assert(G.tst().stg < 1e-6, '5 秒內扣完');
}
{ // 追命、蓄勢、過載、鏡界、病發、逆鱗：各打 60 秒，狀態有動
  const G = fresh({ ds: true }), S = G.S; S.tp = { w6: 1, w7: 1, w8: 1, w10: 1, m7: 1, m8: 1, a7: 1, a8: 1, d8: 1, d10: 1 }; ['nova', 'ac', 'mt'].forEach((k, i) => { G.addGem({ id: 9200 + i, k, lv: 5 }); G.gemPut(9200 + i, G.GSL[i]); }); G.setEq(S.eq);
  let ov = 0, du = 0; for (let i = 0; i < 1200; i++) { G.step(0.05); S.hp = G.ST().mhp; if (G.tst().OVK) ov++; if (G.tst().duT > 0) du++; } assert(ov > 0, '過載沒觸發'); assert(du > 0, '決鬥勝利沒觸發'); assert.equal(G.tst().LAST.length, 3); G.ST().blk = G.ST().eva = G.ST().sdg = 0; for (let i = 0; i < 400 && !G.DS.quake; i++) { G.step(0.05); S.hp = G.ST().mhp; for (let j = 0; j < 10; j++) G.hurt(1, null, { tr: 1 }); for (const e of G.EN()) { e.x = G.H.x; e.y = G.H.y; } } assert(G.DS.quake > 0, '逆鱗沒震波'); fin(G, '混合');
}
{ // 瘟鐘：異常存起來，敲鐘才扣
  const G = fresh(); G.S.tp = { a10: 1, a5: 1 }; G.setEq(G.S.eq); for (let i = 0; i < 600 && !G.EN().some((e) => e.bel > 0); i++) G.step(0.05);
  const e = G.EN().find((x) => x.bel > 0); assert(e, '沒有存量'); e.hp = e.max = 1e30; e.bel = 12345; const h = e.hp; G.bell(); assert.equal(e.bel, 0); e.hp = 1e6; e.bel = 5e5; G.bell(); assert.equal(e.hp, 5e5); void h;
}
{ // 無盡詠唱：衝刺放不出來（敵人都在身邊）時，新星不能因此放得更快
  const G = fresh(), S = G.S; S.tp = { m10: 1 }; S.gs = { hm: { id: 9101, k: 'nova', lv: 1 }, ch: { id: 9102, k: 'dash', lv: 1 } }; G.setEq({ ...S.eq, hm: null, ch: null });
  let n = 0, last = 0; for (let i = 0; i < 600; i++) { G.EN().length = 0; G.EN().push({ ty: 'n', mx: { ph: 1 }, x: G.H.x + 15, y: G.H.y, hp: 1e30, max: 1e30, atk: 0, aps: 0.1, at: 0, ab: 0, spd: 0, r: 8, in: 1, bt: 0, bd: 0, sl: 0, sp: 0, fz: 0, ot: 0 }); const e = G.EN()[0]; G.tick(0.05); if (e.fz > 1) n++; }
  const c = (k) => G.GCD[k] * (G.ST().sg[k] || { cd: 1 }).cd, p = 2 / (1 / c('nova') + 1 / c('dash')); assert(n > 3 && n <= 30 / p + 2, `新星 ${n} 次，一輪 ${p} 秒`);
}
{ // 命運之牌五張都會出現
  const G = fresh(); G.S.tp = { s10: 1 }; const seen = new Set(); for (let i = 0; i < 200; i++) { G.rollDie(); seen.add(G.tst().DIE); } assert.equal(seen.size, 5); G.step(5); fin(G, '命運之牌');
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
  const G = fresh({ fx: true }), S = G.S; S.tp = { w10: 1, d10: 1, a10: 1, s10: 1, w6: 1, w7: 1, m6: 1, m7: 1, m8: 1, a5: 1, a6: 1, a8: 1, d8: 1 };
  ['bh', 'vsh', 'brd', 'nova'].forEach((k, i) => { G.addGem({ id: 9100 + i, k, lv: 10 }); G.gemPut(9100 + i, G.GSL[i]); });
  G.setEq(S.eq); const cv = G.elements.cv; cv.clientWidth = 360; cv.clientHeight = 300; for (let i = 0; i < 900; i++) { G.step(0.05); G.draw(); } fin(G, '繪製');
}
console.log('天賦盤測試全部通過');
