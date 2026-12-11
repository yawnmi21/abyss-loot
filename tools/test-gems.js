// 技能寶石（v1.8）自我檢查：node tools/test-gems.js
// 舊存檔遷移、輔助孔生成、換裝搬輔助、分解退回、打造出太古、太古腐化、鑰石掉落分層、升級費用、各英雄寶石實戰不出錯
const assert = require('assert');
const load = require('./load-game');

// 1. 新玩家：沒有存檔也能開，寶石袋是空的
{ const G = load(); assert.deepStrictEqual(G.S.gb, []); assert.deepStrictEqual(G.S.gs, {}); G.step(30); }

// 2. 舊存檔：技能詞綴（數值%）→ 技能等級＋同等強度的寶石；身上的技能自動鑲上
{ const G0 = load(), S0 = G0.S, mk = (s, il, a) => ({ id: ++S0.uid, s, b: 0, il, r: 2, m: 1, a, imp: G0.mkImp(s, 0, il), n: '測試' });
  S0.eq.hm = mk('hm', 90, [{ k: 'life', v: 100, t: 3 }, { k: 'nova', v: 150, t: 2 }]);
  S0.inv.push(mk('bt', 30, [{ k: 'dash', v: 70, t: 4 }]));
  S0.fk = ['nova']; const old = JSON.parse(JSON.stringify(S0)); delete old.gb; delete old.gs; delete old.c.so; delete old.inv[0].so; delete old.eq.hm.so;
  const G = load({ save: old }), S = G.S;
  // v1.81：頭盔、胸甲、手套、鞋子上的技能等級再換成「主動寶石等級」（+3→T1、+1→T4）
  assert.strictEqual(S.eq.hm.a[1].k, 'gml'); assert.strictEqual(S.eq.hm.a[1].v, 3, '物品等級 90 → +3'); assert.strictEqual(S.eq.hm.a[1].t, 1);
  assert.strictEqual(S.inv[0].a[0].k, 'gml'); assert.strictEqual(S.inv[0].a[0].v, 1); assert.strictEqual(S.inv[0].a[0].t, 4);
  const on = Object.values(S.gs).find((g) => g && g.k === 'nova'); assert(on, '身上有的新星要自動鑲上');
  assert.strictEqual(on.lv, Math.round((150 / 68 - 1) / 0.1 + 1)); assert(S.gb.some((g) => g.k === 'dash'), '背包裡的衝刺給寶石到寶石袋');
  assert.deepStrictEqual(S.fk, ['gml']); assert.strictEqual(S.c.so, 0); assert(Array.isArray(S.eq.hm.so) && Array.isArray(S.inv[0].so));
  const nv = G.ST().nova; assert(Math.abs(nv - G.GV('nova', on.lv + 3)) < 1e-6, '新星數值＝寶石等級＋3 級 ' + nv); }

const G = load(), S = G.S;
// 3. 輔助孔：只有頭盔、胸甲、手套、鞋子；孔數範圍依稀有度
{ const rng = {}; for (let i = 0; i < 6000; i++) { const it = G.mk(80, i % 4); if (!G.GSL.includes(it.s)) { assert(it.so == null); continue; }
    const k = it.r; rng[k] = rng[k] || [9, -1]; rng[k][0] = Math.min(rng[k][0], it.so.length); rng[k][1] = Math.max(rng[k][1], it.so.length); }
  assert.deepStrictEqual(rng, { 0: [0, 1], 1: [0, 1], 2: [0, 2], 3: [1, 2] }, JSON.stringify(rng)); }

const g = (k, lv = 1) => ({ id: ++S.uid, k, lv });
const blank = () => { const e = { ...S.eq }; for (const k in e) e[k] = null; return e; };
const piece = (s, n, r = 2) => { let it; do it = G.mk(100, r); while (it.s !== s); it.so = Array(n).fill(null); return it; };

// 4. 換裝：舊裝備的輔助搬到新裝備（孔不夠的退回寶石袋），評分照搬過來的算；分解退回寶石袋
{ G.setEq(blank()); S.gb = []; S.gs = { hm: g('nova', 5) }; const a = piece('hm', 2), b = piece('hm', 1), c = piece('hm', 0);
  a.a = []; a.so = [g('are', 3), g('hst', 7)]; S.eq.hm = a; G.recalc(); const nova2 = G.ST().nova, cd2 = G.ST().sg.nova.cd;
  assert(cd2 < 1 && G.ST().sg.nova.ar > 1, '加速、擴散要生效');
  S.inv = [b]; assert.deepStrictEqual(G.soOf({ ...S.eq, hm: b }, 'hm').map((x) => x.k), ['hst'], '只有 1 孔：留等級高的');
  G.equip(b); assert.strictEqual(S.eq.hm, b); assert.deepStrictEqual(b.so.map((x) => x && x.k), ['hst']); assert(a.so.every((x) => !x));
  assert(S.gb.some((x) => x.k === 'are'), '多的輔助退回寶石袋');
  S.inv = [c]; G.equip(c); assert(S.gb.some((x) => x.k === 'hst'), '0 孔：全部退回');
  // 分解：背包裡帶輔助的裝備
  const d = piece('gl', 2); d.so[0] = g('foc', 2); S.inv = [d]; S.gb = []; G.setSel(d.id); G.act('sv'); assert(S.inv.includes(d), '分解要按兩次'); G.act('sv'); assert(!S.inv.includes(d) && S.gb.some((x) => x.k === 'foc'), '分解要退回輔助');
  // 鑲嵌規則：同一件不能兩個同種輔助；同種主動寶石只能鑲一欄；英雄寶石只能進武器欄
  const e = piece('ch', 2); S.eq.ch = e; S.gb = [g('foc'), g('foc'), g('dash'), g('nova'), g('ashA')];
  assert(G.gemSo(S.gb[0].id, e, 0)); assert(!G.gemSo(S.gb[0].id, e, 1), '同種輔助');
  assert(G.gemPut(S.gb.find((x) => x.k === 'dash').id, 'ch'));
  const nv = S.gb.find((x) => x.k === 'nova'); if (nv) assert(!G.gemPut(nv.id, 'gl'), '新星已在頭盔'); assert(!G.gemPut(S.gb.find((x) => x.k === 'ashA').id, 'gl'));
  assert(G.gemPut(S.gb.find((x) => x.k === 'ashA').id, 'wp')); assert(G.ST().hg === null, '不是餘燼祭司時英雄寶石不生效');
  S.hero = 'ash'; G.recalc(); assert(G.ST().hg && G.ST().hg.k === 'ashA'); S.hero = null; G.recalc(); }

// 5. 打造出太古：4 條以上一般詞綴全部 T0；工藝詞綴不算；腐化過的不行
{ const it = piece('bt', 1); it.a = ['life', 'arm', 'ms', 'reg'].map((k) => ({ k, v: 100, t: 0 })); it.pr = 0; it.cor = 0; it.imp = it.imp.filter((x) => !x.c);
  const c2 = JSON.parse(JSON.stringify(it)); c2.a[3].t = 1; assert(!G.prChk(c2, 1));
  const c3 = JSON.parse(JSON.stringify(it)); c3.a[3].cr = 1; assert(!G.prChk(c3, 1), '工藝詞綴不算 → 只剩 3 條');
  const c4 = JSON.parse(JSON.stringify(it)); c4.cor = 1; assert(!G.prChk(c4, 1));
  assert(G.prChk(it, 1) && it.pr === 1 && it.so.length === 2 && /^太古/.test(it.n)); }

// 6. 鑰石掉落分層與起始等級；寶石袋滿了自動分解
{ const ty = (lv) => { const t = new Set(); S.gb = []; S.tal.gb = 3; for (let i = 0; i < 400; i++) { const x = G.gemDrop(lv); if (x) t.add(G.GEM[x.k][1]); S.gb = []; } return [...t].sort().join(''); };
  assert.strictEqual(ty(20), 'a'); assert.strictEqual(ty(40), 'as'); assert.strictEqual(ty(120), 'ahs');
  assert.deepStrictEqual([1, 49, 50, 70, 90, 300].map(G.GL0), [1, 1, 2, 3, 4, 10]);
  S.tal.gb = 0; S.gb = Array.from({ length: G.GCAP() }, () => g('nova')); const sh = S.sh; assert(G.addGem(g('dash')) === null && S.sh > sh && S.gb.length === 20); S.gb = []; }

// 7. 升級：碎片＋通貨，最高 20 級
{ const x = g('nova', 1); S.sh = 0; assert(!G.gemUp(x)); S.sh = 1e15; S.c.ch = S.c.dv = S.c.ex = 0; while (G.gemUp(x)); assert.strictEqual(x.lv, 1, '每級都要通貨');
  S.c.ch = 14; S.c.dv = 20; S.c.ex = 156; while (G.gemUp(x)); assert.strictEqual(x.lv, 20); assert(S.c.ch === 0 && S.c.dv === 0 && S.c.ex === 0, '1～19 級剛好 14／20／156'); assert(!G.gemUp(x));
  assert(G.GUC(15) / G.GUC(14) === 3 || Math.abs(G.GUC(15) / G.GUC(14) - 3) < .01, '升 16 級起碎片 ×2'); }

// 8. 實戰：所有主動寶石＋輔助、每位英雄的兩顆英雄寶石，跑 40 秒不出錯、數值有限
{ const act = ['nova', 'dash', 'orb', 'ovf', 'pre', 'mt', 'ac'], sup = ['mul', 'are', 'chn', 'hst', 'foc', 'cvf', 'cvc', 'cvl', 'ign', 'lch'];
  const heroes = Object.keys(G.GEM).filter((k) => G.GEM[k][1] === 'h');
  for (let r = 0; r < heroes.length; r++) {
    const hk = heroes[r], h = G.GEM[hk][5]; S.hero = h; S.hb = { [h]: r % 2 ? 'a' : 'b' }; S.lv = 200; S.f = 45; S.mx = 45;
    const e = blank(); for (const l of G.GSL) { e[l] = piece(l, 3, 3); }
    G.setEq(e); S.gs = { wp: g(hk, 20) }; G.GSL.forEach((l, i) => { S.gs[l] = g(act[(r + i) % act.length], 12); e[l].so = [0, 1, 2].map((j) => g(sup[(r + i * 3 + j) % sup.length], 10)); });
    G.recalc(); const st = G.ST(); assert(Number.isFinite(st.A) && st.A > 0 && Number.isFinite(st.D), hk);
    G.step(40); assert(Number.isFinite(S.hp) && G.EN().every((x) => Number.isFinite(x.hp)), hk + ' 出現 NaN');
  }
  S.hero = null; }

// 9. 介面：技能頁、輔助孔、寶石詳情、挑選畫面都產生得出來
{ const e = blank(); e.hm = piece('hm', 2); e.hm.so[0] = g('are', 4); G.setEq(e); S.gs = { hm: g('nova', 3), wp: g('twinA', 2) }; S.gb = [g('chn', 1), g('dash', 2)]; S.kb = 10; G.recalc();
  const h = G.gemHtml(); assert(/冰霜新星/.test(h) && /寶石袋/.test(h) && /日蝕雙生專屬/.test(h)); assert(/擴散/.test(G.soBox(e.hm, 'hm')));
  for (const x of [S.gs.hm, S.gs.wp, S.gb[0], S.gb[1], e.hm.so[0]]) { G.gemSheet(x.id); assert(!/undefined|NaN/.test(G.elements.sh.innerHTML), G.elements.sh.innerHTML.slice(0, 300)); }
  for (const p of [{ l: 'gl' }, { l: 'wp' }, { it: e.hm.id, i: 1 }]) { G.pkSheet(p); assert(!/undefined|NaN/.test(G.elements.sh.innerHTML), JSON.stringify(p)); } }
// 12. 鑰石改版：完成不給裝備；寶石機率 40%＋詞綴、最多 2 顆；鑰石滿了換碎片；限時守衛必掉傳奇
{ S.f = 30; S.gb = []; S.tal.gb = 3; S.ks = []; S.run = null; const inv0 = S.inv.length; let gems = 0, N = 2000; const mods = ['atk', 'pen', 'time'];
  assert(Math.abs(G.kGem(mods) - 1.1) < 1e-9);
  for (let i = 0; i < N; i++) { S.run = { lv: 30, mods, m: { atk: 1, pen: 1, time: 1 }, q: 0, r: 55, x: 0, t: 120, ph: 1, rf: 30, au: false }; S.ks = []; const b = S.gb.length; G.runEnd(true); gems += S.gb.length - b; S.gb = []; }
  assert(S.inv.length === inv0, '鑰石完成不該給裝備'); assert(Math.abs(gems / N - 1.1) < .06, '寶石平均 ' + gems / N);
  S.run = { lv: 30, mods: ['spd'], m: { spd: 1 }, q: 15, r: 0, x: 0, t: null, ph: 1, rf: 30, au: false }; G.runEnd(false); assert(S.gb.length === 0);
  S.ks = Array.from({ length: 12 }, (_, i) => ({ id: 9000 + i, lv: 30, m: ['hp'] })); const sh = S.sh; G.addKey(40, 1); assert(S.ks.length === 12 && S.sh > sh, '鑰石滿了要換碎片'); S.ks = []; }
// 13. 主動寶石等級（v1.81）：只作用在同一欄；數值依階級；不再額外出技能詞綴
{ const e = blank(); e.hm = piece('hm', 2); e.ch = piece('ch', 2); for (const x of [e.hm, e.ch]) x.a = x.a.filter((y) => y.k !== 'gml'); e.hm.a.push({ k: 'gml', v: 4, t: 0 }); G.setEq(e); S.gs = { hm: g('nova', 5), ch: g('dash', 5) }; G.recalc();
  assert.strictEqual(G.ST().sg.nova.L, 9, '頭盔的寶石等級加到頭盔欄'); assert.strictEqual(G.ST().sg.dash.L, 5, '不加到別欄');
  const lv = { 0: 4, 1: 3, 2: 2, 3: 2, 4: 1, 5: 1 }; for (let i = 0; i < 3000; i++) { const it = G.mk(120, 2); for (const x of it.a) { assert(G.AFK[x.k][4] !== 'k', '不該再出舊技能詞綴'); if (x.k === 'gml') assert.strictEqual(x.v, lv[x.t]); } }
  const it = G.mk(120, 2); it.s = 'gl'; it.a = it.a.filter((x) => G.AFK[x.k][4] === 's'); S.sh = 1e12; assert(G.benchAdd(it, 'gml') && it.a.find((x) => x.k === 'gml').v === 2, '工藝台 T3 → +2'); }
// 14. 讀檔開局就會畫裝備格（孔位圓圈）：有孔的存檔不能在初始化時出錯（v1.82 曾因 SOC 用 const 宣告而整頁壞掉）
{ const G0 = load(), S0 = G0.S; S0.eq.hm = G0.mk(40, 2); S0.eq.hm.s = 'hm'; S0.eq.hm.so = [{ id: 7001, k: 'mul', lv: 1 }, null]; S0.inv.push({ ...G0.mk(40, 2), s: 'gl', so: [null] });
  const sv = JSON.parse(JSON.stringify(S0)); const G1 = load({ save: sv }); G1.render(); }
// 15. 轉生後寶石升級費、分解退費不變（看歷史最深，不看這輪最深）
{ const G = load(), S = G.S; S.mx = S.f = S.best = 200; const c = G.GUC(8); assert(G.rebirth()); assert(S.mx < 200); assert.strictEqual(G.GUC(8), c); }
// 16. 深淵行者：在淺層疊的印記，收束獎勵照那些樓層算，不照最深層；舊存檔沒有 mkf 也要正常
{ const G0 = load(), S0 = G0.S; S0.hero = 'walk'; S0.lv = 100; S0.tal = { str: 60, vit: 60 }; S0.mx = S0.best = 200; S0.f = 1; const sv = JSON.parse(JSON.stringify(S0)); delete sv.mkf;
  const G = load({ save: sv }), S = G.S; S.auto = true; G.recalc(); for (let i = 0; i < 1800 && S.mk < 20; i++) G.step(1);
  assert.strictEqual(S.mk, 20); assert(S.mkf > 5 && S.mkf < 21, '平均樓層 ' + S.mkf);
  const sh = S.sh; S.ks = []; G.clk({ id: 'bMk', dataset: {} });
  assert.strictEqual(S.mk, 0); assert.strictEqual(S.sh - sh, Math.round(200 * (1 + Math.round(S.mkf) / 10))); assert.strictEqual(S.ks[0].lv, Math.round(S.mkf));
  const m = S.mkf; S.f = 30; S.k = 0; for (let i = 0; i < 300 && !S.mk; i++) G.step(1); assert(S.mk && S.mkf >= 29 && m < 21, '重新疊時從新樓層算起'); }
// 17. 轉生精華：第一次全額；紀錄以內 5 折且依時間（4 小時全給）；破紀錄的部分 ×2；捷徑起點也不能原地連轉
{ const G = load(), S = G.S, go = (mx, h) => { S.mx = mx; S.best = Math.max(S.best || 0, mx); S.rt = h * 3600; const e = S.ess; assert(G.rebirth()); return S.ess - e; };
  S.ess = 0; S.mx = 29; assert(!G.rebirth()); assert.strictEqual(go(150, 0), Math.floor(2 * G.ESS(150)), '沒有紀錄時 ×2');
  assert.strictEqual(go(150, 4), Math.floor(G.ESS(150) / 2)); assert.strictEqual(go(150, 99), Math.floor(G.ESS(150) / 2), '不超過 5 折'); assert.strictEqual(go(150, 2), Math.floor(G.ESS(150) / 4));
  assert.strictEqual(go(170, 4), Math.floor(2 * (G.ESS(170) - G.ESS(150)) + G.ESS(150) / 2)); S.tal.st = 10; go(100, 4); assert.strictEqual(S.mx, 50); let e = S.ess; assert(G.rebirth()); assert.strictEqual(S.ess, e, '原地連轉拿 0');
  const t = S.rt; G.step(10); assert(Math.abs(S.rt - t - 10) < .1); const sv = JSON.parse(JSON.stringify(S)); delete sv.pb; delete sv.rt; sv.mx = 100; const G2 = load({ save: sv }); e = G2.S.ess; assert(G2.rebirth()); assert.strictEqual(G2.S.ess - e, Math.floor(2 * G2.ESS(100)), '舊存檔第一次 ×2'); }
console.log('寶石測試全部通過');
