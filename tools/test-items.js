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
S.f = 50; G.setEq(eq); assert.deepStrictEqual(G.tres(), ['li', 'ph']); assert(Math.abs(G.emul({}) - 0.8) < 1e-9);
eq.am.a.push({ k: 'cvl', v: 60, t: 1 }); G.setEq(eq); assert(Math.abs(G.emul({}) - (0.4 * 0.8 + 0.6 * 1.12)) < 1e-9);
assert(Math.abs(G.emul({ er: 'li' }) - (0.4 * 0.8 + 0.6 * 0.92)) < 1e-9);
assert(Math.abs(G.emul({}, 'fi') - 1) < 1e-9 && Math.abs(G.emul({ er: 'co' }, 'co') - 0.8) < 1e-9); // 固定元素技能
// 破界：元素 ×1.1 且無視抗性（弱點照算）、物理 ×0.7
eq.am.u = 'pierce'; G.setEq(eq); assert(Math.abs(G.emul({ er: 'li' }) - (0.4 * 0.7 + 0.6 * 1.22)) < 1e-9); delete eq.am.u; G.setEq(eq);
// 三相之主：三元素各 ≥20% 才啟動（元素特性 ×2）
{ const e2 = B['三元素混合'](); G.setEq(e2); assert(G.ST().ee === 1); for (const l of ['am', 'r1', 'gl']) e2[l].set = 'H'; G.setEq(e2); assert(G.ST().ee === 2); }
G.setEq(eq);
// 每種傷害：全部主題、守衛主題（奇數）各自弱點與抗性次數相同
const TR = []; for (let f = 1; f <= 40; f += 5) { S.f = f; TR.push(G.tres()); }
for (const k of ['ph', 'fi', 'co', 'li']) for (const set of [TR, TR.filter((_, i) => i % 2)]) assert(set.filter((x) => x[0] === k).length === set.filter((x) => x[1] === k).length, k);
eq.am.a.push({ k: 'cvc', v: 100, t: 1 }); G.setEq(eq); const cv = G.ST().cv; assert(Math.abs(cv.ph + cv.fi + cv.co + cv.li - 1) < 1e-9 && cv.ph === 0);
// 5. 裝備方案：切換後原本的裝備保留在方案裡，切回來完全還原；沒有天賦時不能切
S.tal = {}; G.setEq(B['均衡基準（單手劍＋盾）']()); const wp0 = S.eq.wp; G.swLo(1); assert.strictEqual(S.eq.wp, wp0);
S.tal = { lo: 2 }; G.swLo(1); assert(!S.eq.wp && S.li === 1 && S.lo[0].wp === wp0);
G.swLo(2); assert(S.li === 2 && S.lo[1] && !S.lo[2]); G.swLo(0); assert(S.eq.wp === wp0 && S.li === 0 && S.lo[0] === null);
G.swLo(3); assert.strictEqual(S.li, 0);
// 6. 分部位詞綴：新掉落的詞綴都在該部位清單內；前後綴各 ≤3、技能 ≤1；稀有約 15% 有技能等級詞綴（v1.8 起每個部位都有）
const kind = (x) => G.AFK[x.k][4]; let rare = 0, sk = 0;
for (let i = 0; i < 6000; i++) {
  const it = G.mk(80, 1 + (i % 3)); for (const x of it.a) assert(G.okAf(it.s, x.k), `${it.s} 不該有 ${x.k}`);
  assert(it.a.filter((x) => kind(x) === 'p').length <= 3 && it.a.filter((x) => kind(x) === 's').length <= 3 && it.a.filter((x) => kind(x) === 'k').length <= 1);
  if (it.r === 2) { rare++; if (it.a.some((x) => kind(x) === 'k')) sk++; }
}
assert(sk / rare > 0.08 && sk / rare < 0.18, '稀有技能比例 ' + sk / rare); // 期望約 15%，抽樣會飄
const c0 = G.mk(80, 2); S.c.ch = 999; for (let i = 0; i < 300; i++) { G.craft(c0, 'ch'); for (const x of c0.a) assert(G.okAf(c0.s, x.k)); }
// 6b. 混沌石一次只換一條、不動封印；封印上限 2；淬鍊成功升階、T1 失敗可能掉回 T2
{ let it; do it = G.mk(120, 2); while (it.a.filter((x) => G.AFK[x.k][4] !== 'k').length < 4);
  S.sh = 1e12; assert(G.seal(it, 0) && G.seal(it, 1) && !G.seal(it, 2)); const k0 = it.a[0].k, k1 = it.a[1].k;
  for (let i = 0; i < 200; i++) { const n = it.a.length, ks = it.a.map((x) => x.k); assert(G.craft(it, 'ch'));
    assert(it.a.length >= n - 1 && it.a.length <= n + 1, '混沌石只換一條'); assert(it.a.filter((x) => !ks.includes(x.k)).length <= 2); assert(it.a.some((x) => x.k === k0) && it.a.some((x) => x.k === k1)); }
  assert(G.seal(it, 0) && !it.a[0].sl);
  const x = it.a.find((y) => y.t >= 2 && G.canTp(it, y)) || it.a.find((y) => G.canTp(it, y)); x.t = 3; S.c.ch = 1e6; let up = 0, dn = 0;
  for (let i = 0; i < 4000 && x.t > 0; i++) { const r = G.temper(it, it.a.indexOf(x)); assert(r !== null); if (r < 0) { dn++; assert(x.t === 2); } if (r > 0) up++; }
  assert(x.t === 0 && up >= 3, '淬鍊 ' + x.t + ' ' + up); x.t = 1; for (let i = 0; i < 3000 && !dn; i++) { const r = G.temper(it, it.a.indexOf(x)); if (r < 0) { dn++; assert(x.t === 2); } else if (r > 0) x.t = 1; } assert(dn > 0, 'T1 失敗應該會掉階'); x.t = 0; assert(G.temper(it, it.a.indexOf(x)) === null, 'T0 不能再淬鍊');
  const lo = G.mk(80, 2), y = lo.a.find((z) => G.AFK[z.k][5] == null && z.t != null); y.t = 1; assert(!G.canTp(lo, y), '物品等級 80 不能升 T0'); }
// 6d. 自動打造：洗到目標會停並封印；淬鍊停在目標階級；保留數量不會被用掉
{ let it; do it = G.mk(120, 2); while (it.s !== 'wp'); S.sh = 1e12; S.c.ch = 1e5; S.ac = { k: ['cc', 'cm'], t: 3, kp: 0, mx: 1e9 };
  const m = G.autoCraft(it, 'ch'); assert(/洗到了/.test(m), m); for (const k of ['cc', 'cm']) assert(it.a.some((x) => x.k === k && x.t <= 3 && x.sl), k + ' 應該封印');
  const i = it.a.findIndex((x) => x.k === 'cc'); it.a[i].t = 3; G.setTp(i); S.ac.t = 2; G.autoCraft(it, 'tp'); assert(it.a[i].t <= 2, '淬鍊到 T2');
  S.c.ch = 30; S.ac.kp = 25; S.ac.k = ['life']; it.a.forEach((x) => delete x.sl); const n0 = S.c.ch; G.autoCraft(it, 'ch'); assert(S.c.ch >= 25 && S.c.ch <= n0, '保留 ' + S.c.ch); }
{ const it = G.mk(120, 2); S.c.ch = 99; S.ac = { k: ['flat', 'inc', 'skd', 'burn'], t: 3, kp: 0, mx: 99 }; it.s = 'wp'; const n = S.c.ch; assert(/不可能/.test(G.autoCraft(it, 'ch')) && S.c.ch === n, '前綴 4 條不能開始'); }
// 6c. 點金石也會出技能詞綴
{ let n = 0, sk = 0; S.c.tr = S.c.al = 1e6; for (let i = 0; i < 3000; i++) { const it = G.mk(60, 0); G.craft(it, 'tr'); G.craft(it, 'al'); n++; if (it.a.some((x) => G.AFK[x.k][4] === 'k')) sk++; } assert(sk / n > 0.08 && sk / n < 0.2, '點金技能比例 ' + sk / n); }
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
{ const e = { ...S.eq }; for (const k in e) e[k] = null; e.hm = G.mk(1, 0); e.hm.lk = 1; G.setEq(e); S.inv = [G.mk(100, 2)]; S.inv[0].s = 'hm';
  const old = S.eq.hm; G.equipAll(); assert(S.eq.hm === old, '鎖定件被換掉'); old.lk = 0; G.setEq({ ...S.eq }); G.equipAll(); assert(S.eq.hm !== old, '解鎖後應換上'); S.inv = []; }
console.log('鎖定換裝 OK');
// 數字單位：B 之後是 aa、ab…
for (const [n, t] of [[8520, '8,520'], [12500, '12.5k'], [3.4e6, '3.40M'], [125e9, '125B'], [1e12, '1.00aa'], [4.21e15, '4.21ab'], [1e36, '1.00ai'], [1e90, '1.00ba'], [Infinity, '∞'], [-2.5e12, '-2.50aa']]) assert.strictEqual(G.fmt(n), t, String(n));
console.log('數字單位 OK');
console.log('通過：名稱 2000 件、精髓 2 項、T0 出現', t0, '條、元素轉換 4 項、裝備方案、分部位詞綴（稀有技能 '+(sk/rare*100).toFixed(1)+'%）');
