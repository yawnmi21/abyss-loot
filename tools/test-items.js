// 裝備名稱、精髓、T0 階級的自我檢查：node tools/test-items.js
const assert = require('assert');
const G = require('./load-game')(); const S = G.S;
const SUF = { wp: '牙刃鋒脊痕', oh: '壁盾門誓', hm: '冠盔顱冕', ch: '鎧甲心袍', gl: '握爪掌拳', bt: '履步蹤徑', bl: '帶束索環', rg: '環誓戒印', am: '墜歌印心' };
// 1. 稀有裝備名稱字尾要符合部位
for (let i = 0; i < 2000; i++) { const it = G.mk(60, 2); assert(SUF[it.s].includes(it.n.slice(-1)), `${it.s} ${it.n}`); }
// 2. 精髓洗稀有裝備時保留名稱；普通 → 稀有時取新名稱
S.c.es = 10; G.setCK('inc');
const mkOk = (r) => { let it; do it = G.mk(60, r); while (!G.okAf(it.s, 'inc') || it.a.some((x) => x.k === 'inc')); return it; };
const r = mkOk(2), n0 = r.n; assert(G.craft(r, 'es')); assert.strictEqual(r.n, n0);
const w = mkOk(0); assert(G.craft(w, 'es')); assert(w.r === 2 && w.n && SUF[w.s].includes(w.n.slice(-1)));
// 3. T0 只在物品等級 100 以上出現，品質與評分正常
let t0 = 0; for (let i = 0; i < 3000; i++) { const it = G.mk(70, 2); assert(it.a.every((x) => x.t >= 1 || G.AFK[x.k][5])); }
for (let i = 0; i < 3000; i++) { const it = G.mk(150, 2); for (const x of it.a) if (x.t === 0) { t0++; const q = G.qual(x, it); assert(q >= 0 && q <= 1, q); } assert(Number.isFinite(G.score(it))); }
assert(t0 > 0, '物品等級 150 應該能出 T0');
// 4. 元素轉換：主題弱點 +12%、抗性 −20%、精英抗性 −20%；純物理在抗物理的樓層 ×0.8
const B = require('./builds')(G, 60), eq = B['均衡基準（單手劍＋盾）']();
S.f = 50; G.setEq(eq); assert.deepStrictEqual(G.tres(), [['ho', 'li'], ['sh', 'ph']]); assert(Math.abs(G.emul({}) - 0.8) < 1e-9);
eq.am.a.push({ k: 'cvl', v: 60, t: 1 }); G.setEq(eq); assert(Math.abs(G.emul({}) - (0.4 * 0.8 + 0.6 * 1.12)) < 1e-9);
assert(Math.abs(G.emul({ er: 'li' }) - (0.4 * 0.8 + 0.6 * 0.92)) < 1e-9);
assert(Math.abs(G.emul({}, 'fi') - 1) < 1e-9 && Math.abs(G.emul({ er: 'co' }, 'co') - 0.8) < 1e-9); // 固定元素技能
// 破界：元素 ×1.1 且無視抗性（弱點照算）、物理 ×0.7
eq.am.u = 'pierce'; G.setEq(eq); assert(Math.abs(G.emul({ er: 'li' }) - (0.4 * 0.7 + 0.6 * 1.22)) < 1e-9); delete eq.am.u; G.setEq(eq);
// 三相之主：三元素各 ≥14% 才啟動（元素特性 ×2）
// 用沒有任何轉換詞綴的裝備測：曾用一件三條轉換的範本，遊戲裡做不出來，測試過了玩家卻開不了
{ const e2 = B['均衡基準（單手劍＋盾）'](); G.setEq(e2); assert(G.ST().ee === 1); for (const l of ['am', 'r1', 'gl']) e2[l].set = 'H'; G.setEq(e2); assert(G.ST().ee === 2); }
G.setEq(eq);
// 每種傷害：全部主題、守衛主題（奇數）各自弱點與抗性次數相同
const TR = []; for (let f = 1; f <= 40; f += 5) { S.f = f; TR.push(G.tres()); }
for (const k of ['ph', 'fi', 'co', 'li', 'po', 'sh', 'vo', 'ho']) for (const set of [TR, TR.filter((_, i) => i % 2)]) { const a = set.filter((x) => x[0].includes(k)).length, b = set.filter((x) => x[1].includes(k)).length; assert(a === b && a === (set === TR ? 2 : 1), k); }
eq.am.a.push({ k: 'cvc', v: 100, t: 1 }); G.setEq(eq); const cv = G.ST().cv; assert(Math.abs(Object.values(cv).reduce((a, x) => a + x, 0) - 1) < 1e-9 && cv.ph < 1e-9);
// 5. 裝備方案：切換後原本的裝備保留在方案裡，切回來完全還原；沒有天賦時不能切
S.tal = {}; G.setEq(B['均衡基準（單手劍＋盾）']()); const wp0 = S.eq.wp; G.swLo(1); assert.strictEqual(S.eq.wp, wp0);
S.tal = { lo: 2 }; G.swLo(1); assert(!S.eq.wp && S.li === 1 && S.lo[0].wp === wp0);
G.swLo(2); assert(S.li === 2 && S.lo[1] && !S.lo[2]); G.swLo(0); assert(S.eq.wp === wp0 && S.li === 0 && S.lo[0] === null);
G.swLo(3); assert.strictEqual(S.li, 0);
// 調整沒在使用的方案：裝備換到那一套，使用中的裝備、面板、生命都不變，也不會掉件或重複
{ const w = { id: 990001, s: 'wp', b: 0, il: 60, r: 0, m: 1, a: [], imp: G.mkImp('wp', 0, 60) }; S.inv = [w]; S.lo = [null]; G.recalc(); S.hp = G.ST().mhp;
  const A0 = G.ST().A, hp = S.hp, eq = S.eq; G.setTab('inv'); G.setLo(1);
  G.clk({ dataset: { id: String(w.id) } }); G.inLo(() => G.setSel(w.id)); G.inLo(() => G.act('eq'));
  assert(S.eq === eq && S.li === 0 && S.lo[0] === null && S.lo[1].wp === w && !S.inv.length);
  assert.strictEqual(G.ST().A, A0); assert.strictEqual(S.hp, hp);
  G.inLo(() => { G.setSel(w.id); G.act('un'); }); assert(S.inv[0] === w && !S.lo[1].wp && S.eq === eq);
  G.inLo(() => G.equipAll()); assert(S.lo[1].wp === w);
  assert.throws(() => G.inLo(() => { throw new Error('x'); })); assert(S.eq === eq && S.li === 0);
  G.setTab('shop'); G.inLo(() => assert(S.eq === eq)); G.setLo(-1); G.setTab('char'); S.inv = []; S.lo = []; }
// 6. 分部位詞綴：新掉落的詞綴都在該部位清單內；前後綴各 ≤3、不再出舊技能詞綴；頭盔、胸甲、手套、鞋子的稀有約 10% 有主動寶石等級
const kind = (x) => G.AFK[x.k][4]; let rare = 0, sk = 0;
for (let i = 0; i < 6000; i++) {
  const it = G.mk(80, 1 + (i % 3)); for (const x of it.a) assert(G.okAf(it.s, x.k), `${it.s} 不該有 ${x.k}`);
  assert(it.a.filter((x) => kind(x) === 'p').length <= 3 && it.a.filter((x) => kind(x) === 's').length <= 3 && it.a.filter((x) => kind(x) === 'k').length === 0);
  if (it.r === 2 && ['hm', 'ch', 'gl', 'bt'].includes(it.s)) { rare++; if (it.a.some((x) => x.k === 'gml')) sk++; }
}
assert(sk / rare > 0.06 && sk / rare < 0.2, '稀有寶石等級比例 ' + sk / rare); // 期望約 10%，抽樣會飄
const c0 = G.mk(80, 2); S.c.es = 999; for (let i = 0; i < 300; i++) { G.setCK(G.AF[i % G.AF.length][0]); G.craft(c0, 'es'); for (const x of c0.a) assert(G.okAf(c0.s, x.k)); }
// 6b. 混沌石不能直接用在裝備上；精髓一次只換一條、不動封印；封印上限 2；淬鍊成功升階、T1 失敗可能掉回 T2
{ let it; do it = G.mk(120, 2); while (it.a.filter((x) => G.AFK[x.k][4] !== 'k').length < 4);
  S.sh = 1e12; assert(G.seal(it, 0) && G.seal(it, 1) && !G.seal(it, 2)); const k0 = it.a[0].k, k1 = it.a[1].k;
  S.c.ch = 9; assert(!G.craft(it, 'ch') && S.c.ch === 9, '混沌石不能洗詞綴');
  S.c.es = 999; let used = 0; for (let i = 0; i < 200; i++) { const n = it.a.length, ks = it.a.map((x) => x.k), K = G.AF[i % G.AF.length][0]; G.setCK(K); if (!G.craft(it, 'es')) continue; used++;
    assert(it.a.length >= n - 1 && it.a.length <= n + 1, '精髓只換一條'); assert.deepStrictEqual(it.a.map((x) => x.k).filter((k) => !ks.includes(k)), [K]); assert(it.a.some((x) => x.k === k0) && it.a.some((x) => x.k === k1)); } assert(used > 5, '精髓 ' + used);
  assert(G.seal(it, 0) && !it.a[0].sl);
  const x = it.a.find((y) => y.t >= 2 && G.canTp(it, y)) || it.a.find((y) => G.canTp(it, y)); x.t = 3; S.c.ch = 1e6; let up = 0, dn = 0;
  for (let i = 0; i < 4000 && x.t > 0; i++) { const r = G.temper(it, it.a.indexOf(x)); assert(r !== null); if (r < 0) { dn++; assert(x.t === 2); } if (r > 0) up++; }
  assert(x.t === 0 && up >= 3, '淬鍊 ' + x.t + ' ' + up); x.t = 1; for (let i = 0; i < 3000 && !dn; i++) { const r = G.temper(it, it.a.indexOf(x)); if (r < 0) { dn++; assert(x.t === 2); } else if (r > 0) x.t = 1; } assert(dn > 0, 'T1 失敗應該會掉階'); x.t = 0; assert(G.temper(it, it.a.indexOf(x)) === null, 'T0 不能再淬鍊');
  const lo = G.mk(80, 2), y = lo.a.find((z) => G.AFK[z.k][5] == null && z.t != null); y.t = 1; assert(!G.canTp(lo, y), '物品等級 80 不能升 T0'); }
// 6d. 自動淬鍊：停在目標階級；保留數量不會被用掉
{ let it, i; do { it = G.mk(120, 2); i = it.a.findIndex((x) => x.t != null && !G.AFK[x.k][5]); } while (i < 0); it.a[i].t = 3; G.setTp(i); S.c.ch = 1e5; S.ac = { k: [], t: 2, kp: 0, mx: 1e9 }; G.autoCraft(it); assert(it.a[i].t === 2, '淬鍊到 T2');
  it.a[i].t = 5; S.ac.t = 0; S.c.ch = 60; S.ac.kp = 25; G.autoCraft(it); assert(S.c.ch >= 25 && S.c.ch < 60, '保留 ' + S.c.ch); }
// 7. 精髓、工藝台不能加上該部位不允許的詞綴
const bt = G.mk(80, 2); bt.s = 'bt'; G.setCK('cc'); S.c.es = 5; assert(!G.craft(bt, 'es')); S.sh = 1e9; assert(!G.benchAdd(bt, 'cc'));
// 8. 過濾規則：保留一律優先於自動分解與「分解無提升」
{ S.salv = [1, 1, 1]; S.fs = {}; S.min = 0; S.fk = []; S.fn = 1; S.bk = {}; S.bi = 0; S.jr = [1, 1, 1, 0, 0];
  const w = G.mk(80, 0); assert(G.autoSalv(w) && !G.keep(w));
  S.bk[w.s + ':' + w.b] = 1; assert(!G.autoSalv(w));
  S.bi = 81; assert(G.autoSalv(w), '物品等級不足照常分解'); S.bi = 80; assert(!G.autoSalv(w));
  const m = G.mk(80, 1); m.s = w.s; m.b = w.b; assert(G.autoSalv(m), '底材保留只限普通');
  const r = G.mk(80, 2); assert(G.autoSalv(r));
  for (const f of [(i) => { i.lk = 1 }, (i) => { i.en = 1 }, (i) => { i.u = 'crit'; i.im = 1 }]) { const x = G.mk(80, 2); f(x); assert(G.keep(x) && !G.autoSalv(x) && !G.junk(x)); }
  S.fk = [r.a[0].k]; assert(!G.autoSalv(r) && !G.junk(r)); S.fn = 2; if (!r.a.slice(1).some((x) => x.k === r.a[0].k)) assert(G.autoSalv(r), '條數不足');
  S.fk = []; S.fn = 1; S.bk = {}; S.salv = [0, 0, 0]; assert(!G.autoSalv(w)); S.fs[w.s] = 1; assert(G.autoSalv(w)); S.fs = {}; }
console.log('過濾規則 OK');
// 鎖定的已裝備件不會被自動換掉
{ const e = { ...S.eq }; for (const k in e) e[k] = null; e.hm = G.mk(1, 0); e.hm.lk = 1; G.setEq(e); S.inv = [G.mk(100, 2)]; S.inv[0].s = 'hm'; S.inv[0].a.push({ k: 'life', v: 1e9, t: 1 }); // 保證比較好（隨機詞綴偶爾全是沒用的，曾讓這項偶發失敗）
  const old = S.eq.hm; G.equipAll(); assert(S.eq.hm === old, '鎖定件被換掉'); old.lk = 0; G.setEq({ ...S.eq }); G.equipAll(); assert(S.eq.hm !== old, '解鎖後應換上'); S.inv = []; }
console.log('鎖定換裝 OK');
// 數字單位：B 之後是 aa、ab…
for (const [n, t] of [[8520, '8,520'], [12500, '12.5k'], [3.4e6, '3.40M'], [125e9, '125B'], [1e12, '1.00aa'], [4.21e15, '4.21ab'], [1e36, '1.00ai'], [1e90, '1.00ba'], [Infinity, '∞'], [-2.5e12, '-2.50aa']]) assert.strictEqual(G.fmt(n), t, String(n));
console.log('數字單位 OK');
console.log('通過：名稱 2000 件、精髓 2 項、T0 出現', t0, '條、元素轉換 4 項、裝備方案、分部位詞綴（稀有寶石等級 '+(sk/rare*100).toFixed(1)+'%）');
// 太古可以用神聖石重骰：留在 T0、數值在範圍內；全滿的太古介面不給用（重骰只會變差）
{ let it; do it = G.mk(120, 2); while (it.a.filter((x) => !G.AFK[x.k][5]).length < 4); for (const x of it.a) if (!G.AFK[x.k][5]) { x.t = 0; x.v = 1; } assert(G.prChk(it) && it.pr);
  S.c.dv = 5; assert(G.craft(it, 'dv') && S.c.dv === 4); for (const x of it.a) if (!G.AFK[x.k][5]) assert(x.t === 0 && x.v > 1, x.k); }
// 神聖石不動封印的詞綴；沒有可重骰的就不消耗
{ let it; do it = G.mk(120, 2); while (it.a.filter((x) => !G.AFK[x.k][5]).length < 2); it.cor = 0; S.sh = 1e9; S.c.dv = 2;
  const L = it.a.filter((x) => !G.AFK[x.k][5]); it.a = L.slice(0, 2); for (const x of it.a) x.v = -7;
  assert(G.seal(it, 0)); assert(G.craft(it, 'dv')); assert.strictEqual(it.a[0].v, -7, '封印的被重骰'); assert(it.a[1].v > 0);
  assert(G.seal(it, 1)); assert(!G.craft(it, 'dv') && S.c.dv === 1, '全封印不該消耗');
  it.pr = 1; S.inv = [it]; G.setSel(it.id); G.setTp(0); G.act('sl'); assert(!it.a[0].sl, '太古要能解封'); G.sheet(); S.inv = []; G.setSel(null); }
console.log('太古神聖石 OK');
// 太古上崇高石加的詞綴（非 T0）要能淬鍊，介面也要有按鈕
{ let it; do it = G.mk(120, 2); while (it.a.filter((x) => !G.AFK[x.k][5]).length < 4); it.pr = 1; it.a = it.a.filter((x) => !G.AFK[x.k][5]).slice(0, 4); it.a.forEach((x) => { x.t = 0; }); it.a[3].t = 3;
  assert(G.canTp(it, it.a[3]) && !G.canTp(it, it.a[0]), '太古非 T0 詞綴可淬鍊、T0 不行');
  S.inv = [it]; G.setSel(it.id); G.sheet(); G.setMk("x"); G.setTp(3); G.act('lk'); G.act('lk'); assert(/data-act="tp"/.test(G.elements.sh.innerHTML), '太古淬鍊按鈕'); S.c.ch = 1e9; for (let n = 0; it.a[3].t > 0 && n < 1e4; n++) G.act('tp'); assert(it.a[3].t === 0 && !/打造出太古/.test(G.elements.sh.innerHTML), '原本就是太古不提示'); S.inv = []; G.setSel(null); }
// 選中的詞綴是 T0 或沒有階級（舊詞綴）時，裝備詳情要畫得出來（曾拋錯，看起來像自動打造沒反應）
for (const t of [0, undefined, 3]) { const it = G.mk(110, 2); it.a[0].t = t; S.inv = [it]; G.setSel(it.id); G.setTp(0); G.sheet(); G.setMk('x'); G.act('lk'); assert(/data-act="sl"/.test(G.elements.sh.innerHTML)); S.inv = []; G.setSel(null); }
// 打造列：各稀有度、每顆通貨都畫得出來
S.ex = { ign3: 1 }; for (let r = 0; r < 5; r++) for (const k of ['tr', 'au', 'al', 'dv', 'ex', 'es', 'bn', 'im', 'x']) { const it = r === 4 ? G.mkSet(90) : G.mk(90, r); S.inv = [it]; G.setSel(it.id); G.sheet(); G.setMk(k); G.sheet(); const h = G.elements.sh.innerHTML; assert(/data-mk=/.test(h) && !/undefined|NaN/.test(h), r + k); G.act('aco'); G.act('unb'); }
S.inv = []; G.setSel(null);
console.log('詳情面板 T0 OK');
// v2：底材詞綴池、互斥、異常、穿透
for (const s in G.BASES) G.BASES[s].forEach((_, b) => { const L = G.AF.filter((a) => G.okAf(s, a[0], b)); assert(L.length >= 13 && L.length <= 24, `${s}${b} ${L.length}`); for (const g of 'ps') assert(L.filter((a) => a[4] === g).length >= 3, s + b + g); });
for (let i = 0; i < 5000; i++) { const it = G.mk(100, 2); for (const x of it.a) assert(G.okAf(it.s, x.k, it.b), it.s + it.b + x.k); assert(it.a.filter((x) => x.k.startsWith('cv')).length <= 1); assert(it.a.filter((x) => ['arp', 'pel', 'pro', 'par'].includes(x.k)).length <= 1); assert(it.a.every((x) => x.v > 0 && Number.isFinite(x.v))); }
{ const b = require('./builds')(G, 60), e = b['均衡基準（單手劍＋盾）'](); S.f = 11; G.setEq(e); const p0 = G.emul({}); S.f = 1; const n0 = G.emul({}); e.wp.a.push({ k: 'arp', v: 100, t: 1 }); G.setEq(e); assert(Math.abs(G.emul({}) - 1 / 0.85) < 1e-9 && Math.abs(n0 - 1) < 1e-9 && Math.abs(p0 - 1.12) < 1e-9);
  for (const k of ['psn', 'bld', 'rft', 'jdg', 'wth', 'shk', 'frz', 'tru', 'lee', 'rmx', 'fdr', 'ctk', 'rec']) { const A0 = G.ST().A * G.ST().D; e.wp.a.push({ k, v: 10, t: 1 }); G.setEq(e); assert(G.ST().A * G.ST().D > A0 * (1 - 1e-9) && Number.isFinite(G.ST().A), k); }
  S.f = 30; G.step(120); assert(Number.isFinite(S.hp) && G.EN().every((x) => Number.isFinite(x.hp))); }
console.log('v2 詞綴池 OK');
// 新傳奇：裂創流血疊加但不超過單次 3 倍、瘟源傳染、星核讓技能暴擊；魔法詞綴部位
{ for (const s of ['gl', 'rg']) assert(G.okAf(s, 'isp') && G.okAf(s, 'cdr')); assert(G.okAf('am', 'cdr'));
  G.setEq(B['流血物理']()); const st = G.ST(), mkE = (x) => ({ x, y: 50, r: 8, hp: 1e15, max: 1e15, ty: 'n' }); st.u = { wound: 1 }; st.cc = 0; G.EN().length = 0;
  const e = mkE(50); G.EN().push(e); G.hitE(e, 1000, 'hit'); const one = e.gv; for (let i = 0; i < 20; i++) G.hitE(e, 1000, 'hit'); assert(e.gv > one * 1.5 && e.gv <= one * 3.7, e.gv / one);
  G.setEq(B['技能觸發（秘術師）']()); const t = G.ST(); t.cc = 100; t.tru = 0; t.u = {}; const a = mkE(50), b = mkE(50); G.hitE(a, 1000, 'nova'); t.u = { star: 1 }; G.hitE(b, 1000, 'nova');
  assert(Math.abs((1e15 - b.hp) / (1e15 - a.hp) - (1 + (t.cm / 100 - 1) / 2)) < .05); G.EN().length = 0; console.log('新傳奇 OK'); }
// 武器距離、遠程普攻、後跳、側閃飛彈、近戰減傷
{ const B = require('./builds')(G, 60), mk = (b, u) => { const e = B['均衡基準（單手劍＋盾）'](); e.wp.b = b; e.wp.u = u; return e; };
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 7].map((b) => G.stats(mk(b)).rng), [4, 8, 0, 70, 8, 28, 16, 50]);
  assert.deepStrictEqual([G.stats(mk(0, 'fluff')).rng, G.stats(mk(3, 'fluff')).rng], [70, 70]);
  const foe = (dx, o) => ({ x: 180 + dx, y: 120, r: 8, hp: 1e15, max: 1e15, ty: 'n', atk: 0, aps: 1, spd: 0, at: 0, in: 1, ...o });
  const set = (b, u) => { G.setEq(mk(b, u)); Object.assign(S, { f: 51, k: 0, auto: false, hold: 99, gs: {}, hp: 1e12 }); G.EN().length = 0; G.PR().length = 0; G.H.x = 180; G.H.y = 120; };
  const hit = (b, u) => { set(b, u); const e = foe(95); for (let i = 0; i < 60; i++) { G.EN().length = 0; G.EN().push(e); G.H.x = 180; G.H.y = 120; e.x = 275; e.y = 120; e.ot = 9; G.step(0.04); } return e.hp < e.max; };
  assert.deepStrictEqual([hit(0), hit(3), hit(0, 'fluff')], [false, true, true]);
  const jump = (b) => { for (let i = 0; i < 400; i++) { G.EN().length = 0; G.step(0.04); } set(b); // 先等冷卻
     const e = foe(20); G.EN().push(e); let m = 0; for (let i = 0; i < 8; i++) { G.EN().length = 0; G.EN().push(e); G.step(0.04); m = Math.max(m, Math.hypot(G.H.x - 180, G.H.y - 120)); } return m; };
  assert(jump(3) > 45 && jump(0) < 25, '後跳');
  for (const a of [0, 1, 2, 3, 4, 5]) { set(0); G.EN().push(foe(20)); G.PR().push({ x: 180 + Math.cos(a) * 85, y: 120 + Math.sin(a) * 85, vx: -Math.cos(a) * 150, vy: -Math.sin(a) * 150, atk: 1, l: 3, mx: { fi: 1 }, src: { pj: 1 }, mark: 1 });
    const p = G.PR()[0]; let near = 1e9; for (let i = 0; i < 20; i++) { G.EN().length = 0; G.EN().push(foe(20)); G.step(0.04); near = Math.min(near, Math.hypot(p.x - G.H.x, p.y - G.H.y)); } assert(near >= 12, '側閃 ' + a + ' ' + near); }
  const dmg = (b, pj) => { set(b); const t = G.ST(); t.eva = t.blk = t.sdg = t.es = 0; S.es = 0; t.arm = 0; S.hp = 1e12; G.hurt(1e6, { pj, hp: 1, max: 1 }, { ph: 1 }); return 1e12 - S.hp; };
  assert(Math.abs(dmg(0) / dmg(3) - .8) < .01 && Math.abs(dmg(0, 1) / dmg(3, 1) - 1) < .01, '近戰減傷'); console.log('近戰與遠程 OK'); }
// 裝備比對：雙手武器會換下武器與副手、同一件比自己沒有差異、每一列都有名稱與數值
{ const e = B['均衡基準（單手劍＋盾）'](); G.setEq(e); const w = JSON.parse(JSON.stringify(e.wp)); w.id = 1e9; w.b = G.BASES.wp.findIndex((x) => x.th); const x = G.wear(w, 'wp');
  assert(x.e.wp === w && !x.e.oh); assert(G.cmpRows([e.wp], [e.wp]).every((r) => r[3] === 0)); const r = G.cmpRows([e.wp, e.oh], [w]); assert(r.length && r.every((q) => q[0] && !/NaN|undefined/.test(q.join()))); assert(G.wear(e.r2, 'r1').loc === 'r1'); console.log('裝備比對 OK'); }
// 附加傷害換算：舊存檔（沒有 fv）換一次、只換一次，含其他方案與背包
{ const load = require('./load-game'), s0 = JSON.parse(JSON.stringify(load().S)); assert.strictEqual(s0.fv, 3); const mk = (k, v) => ({ id: 7, s: 'wp', b: 0, il: 50, r: 2, m: 1, n: 'x', a: [{ k, v, t: 2 }], imp: [{ k: 'wdmg', v: 1000 }] });
  delete s0.fv; s0.inv = [mk('flat', 100)]; s0.eq = { wp: mk('inc', 50) }; s0.lo = [null, { wp: mk('afi', 200) }]; const a = JSON.parse(JSON.stringify(load({ save: s0 }).S));
  for (const q of [a, load({ save: a }).S]) assert.deepStrictEqual([q.inv[0].a[0].v, q.inv[0].imp[0].v, q.eq.wp.a[0].v, q.eq.wp.imp[0].v, q.lo[1].wp.a[0].v], [60, 1600, 40, 1600, 120]); const q2 = load({ save: { ...s0, fv: 2, inv: [mk('burn', 40)], eq: { wp: mk('inc', 50) }, lo: [null, null] } }).S; assert.deepStrictEqual([q2.inv[0].a[0].v, q2.inv[0].imp[0].v, q2.eq.wp.a[0].v], [26, 1000, 50], 'v2.6 的存檔只換算點燃'); console.log('附加傷害換算 OK'); }
// 流派範本每一件都要是遊戲裡做得出來的（物品等級 20、60、110）
{ const M = require('./builds'), G2 = require('./load-game')(); let n = 0; for (const il of [20, 60, 110]) { const b = M(G2, il); for (const k in b) for (const it of Object.values(b[k]())) if (it) { n++; assert.strictEqual(M.bad(G2, it), '', k); } } console.log('流派範本', n, '件都合規則'); }
