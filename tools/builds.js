// 流派範本：用同等級（物品等級 IL、全 T2 詞綴）的裝備組出各流派，供 sim-builds.js 與 sim-effect.js 共用。
// 用法：const BUILDS = require('./builds')(G, IL); G.setEq(BUILDS['均衡基準（單手劍＋盾）']())
// 這件在遊戲裡為什麼做不出來（做得出來回傳空字串）
const bad = (G, it) => {
  const c = { p: 0, s: 0, k: 0 }, seen = new Set();
  for (const x of it.a) { const a = G.AFK[x.k], g = x.k.startsWith('cv') ? 'cv' : ['arp', 'pel', 'pro', 'par'].includes(x.k) ? 'pe' : x.k; if (!a || !G.okAf(it.s, x.k, it.b)) return `${x.k} 不會出現在這個底材`; if (seen.has(g)) return `${x.k} 重複`; seen.add(g); if (a[4] !== 'k') c[a[4]]++; }
  return c.p > 3 ? '前綴超過 3' : c.s > 3 ? '後綴超過 3' : it.set && it.a.length > 4 ? '套裝只有 4 條' : '';
};
// 把一件稀有改成套裝（遊戲的套裝只有 4 條詞綴、數值 ×1.15），量套裝強度用
const asSet = (G, it, set) => { const c = { p: 0, s: 0 }; return { ...it, set, r: 4, m: 1.15, a: it.a.filter((x) => c[G.AFK[x.k][4]]++ < 2).map((x) => ({ ...x, v: G.AFK[x.k][5] || x.k === 'gml' ? x.v : Math.round(x.v * 1.15) })) }; };
module.exports = function builds(G, IL) {
  let id = 100000;
  const GLV = 12; // 範本的主動寶石等級；寶石由 GEMS 指定鑲在哪一欄
  const GEMS = { '技能觸發（秘術師）': { hm: 'nova', ch: 'orb', gl: 'dash' }, '擊退控場（戰斧）': { hm: 'nova' } };
  const P = (t) => t.split(' ').filter(Boolean);

  // 造一件裝備：s=部位、b=底材索引、t='前綴（最多 3）|後綴（最多 3）'、set=套裝代號（只取前 2 前綴＋前 2 後綴，和遊戲一樣 4 條 ×1.15）。
  // 做不出來的組合直接丟錯，免得量到玩家拿不到的裝備（v2 改詞綴池時曾有 106／169 件不合規則而沒人發現）
  const it = (s, b, t, set) => {
    let [p, f] = t.split('|').map(P); if (set) { p = p.slice(0, 2); f = f.slice(0, 2); }
    const m = set ? 1.15 : 1, r = { id: id++, s, b, il: IL, r: set ? 4 : 2, m, set, a: [], imp: G.mkImp(s, b, IL) };
    for (const k of [...p, ...f]) { const a = G.AFK[k]; r.a.push({ k, v: k === 'gml' ? 2 : a[5] ? 2 : Math.round(a[2](G.LV(k, IL)) * 0.975 * m), t: 2 }); }
    const why = bad(G, r); if (why) throw new Error(`流派範本做不出來：${s}${b} ${t}：${why}`);
    return r;
  };
  const RES = 'rf rc rl', OFF = 'flat inc iat|as cc cm', JW = 'flat inc life|as cc cm';
  const base = () => ({ hm: it('hm', 0, `life arm armp|${RES}`), ch: it('ch', 0, `life arm dred|${RES}`), bt: it('bt', 1, 'life eva evap|rf rc ms'), bl: it('bl', 3, 'life dred fdr|lifep rc rl') });
  const oh = () => it('oh', 0, `life arm dred|${RES}`);
  // 轉換流派：武器、項鍊各帶一條轉換（同一件只能有一條），底材選有該轉換的
  const conv = (wb, ab, k, wp = `flat inc iat|as cc ${k}`, am = `flat inc life|as cc ${k}`) => () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', wb, wp), am: it('am', ab, am) });

  const BUILDS = {
    '均衡基準（單手劍＋盾）': () => ({ ...base(), wp: it('wp', 0, OFF), oh: oh(), gl: it('gl', 0, 'flat life arm|as cc cm'), am: it('am', 0, JW), r1: it('rg', 0, JW), r2: it('rg', 0, 'flat inc life|as rf rl') }),
    '暴擊匕首（處刑人）': () => ({ ...base(), wp: it('wp', 2, 'flat inc|cc cm', 'E'), oh: it('oh', 1, `life eva evap|${RES}`), gl: it('gl', 1, 'flat life|cc cm', 'E'), am: it('am', 0, 'flat inc|cc cm', 'E'), r1: it('rg', 0, JW), r2: it('rg', 0, JW) }),
    '法杖範圍連鎖': () => ({ ...base(), wp: it('wp', 3, 'flat inc afi|area chain as'), gl: it('gl', 0, 'flat life arm|as cc cm'), am: it('am', 0, 'flat inc life|area chain cc'), r1: it('rg', 1, 'flat inc life|area as cc'), r2: it('rg', 1, 'flat inc life|area as rf') }),
    '技能觸發（秘術師）': () => ({ ...base(), wp: it('wp', 7, 'flat isp skd|as cc cm'), oh: it('oh', 2, 'skd isp|rf rc', 'F'), bl: it('bl', 2, 'life dred|rf rl', 'F'), hm: it('hm', 2, 'gml isp|cdr rc', 'F'), ch: it('ch', 2, `gml life es|${RES}`), gl: it('gl', 2, 'gml isp flat|cdr as cc'), am: it('am', 0, 'skd inc flat|cdr cc cm'), r1: it('rg', 0, 'isp flat inc|cdr as cc'), r2: it('rg', 0, 'isp flat inc|cdr as rf') }),
    '燃燒點燃': () => ({ ...base(), wp: it('wp', 4, 'flat iel burn|as cc cvf'), oh: it('oh', 2, `iel skd inc|${RES}`), gl: it('gl', 2, 'flat burn life|as cc loh'), am: it('am', 2, 'iel burn inc|as area cvf'), r1: it('rg', 0, 'flat inc life|as cc rf'), r2: it('rg', 0, 'flat inc life|as rc rl') }),
    '荊棘坦克（鐵壁守望）': () => ({ ...base(), wp: it('wp', 0, OFF), oh: it('oh', 0, 'life arm|blk rf', 'B'), hm: it('hm', 0, 'life arm|rf rc', 'B'), ch: it('ch', 0, 'life arm|lifep rl', 'B'), gl: it('gl', 0, 'life arm armp|as loh lee'), am: it('am', 2, 'life flat inc|lifep ra cc'), r1: it('rg', 0, 'life flat inc|rf rc ra'), r2: it('rg', 0, 'life flat inc|rc rl ra') }),
    '擊退控場（戰斧）': () => ({ ...base(), wp: it('wp', 1, 'flat inc iat|kb area as'), oh: oh(), hm: it('hm', 0, `life arm gml|${RES}`), gl: it('gl', 0, 'flat life arm|kb chill as'), am: it('am', 0, 'flat inc life|area as cc'), r1: it('rg', 0, JW), r2: it('rg', 0, 'flat inc life|as rf rl') }),
    '火焰轉換': conv(4, 2, 'cvf', 'flat inc burn|as cc cvf', 'flat inc burn|as cc cvf'), '冰冷轉換': conv(5, 3, 'cvc'), '閃電轉換': conv(5, 3, 'cvl'),
    '流血物理': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, 'flat iph bld|as cc cm'), gl: it('gl', 0, 'flat bld life|as cc cm'), am: it('am', 0, 'flat iph bld|as cc cm') }),
    '技能暴擊': () => ({ ...BUILDS['技能觸發（秘術師）'](), gl: it('gl', 2, 'gml isp flat|cdr cc cm'), r1: it('rg', 7, 'isp flat inc|cdr cc cm'), r2: it('rg', 7, 'isp flat inc|cdr cc cm') }),
    '毒素轉換': conv(2, 1, 'cvp'), '暗影轉換': conv(1, 4, 'cvs'), '虛空轉換': conv(7, 4, 'cvv', 'flat inc isp|as cc cvv'), '神聖轉換': conv(0, 5, 'cvh'),
    '三元素混合': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), am: it('am', 0, 'flat inc|as cc', 'H'), r1: it('rg', 0, 'flat inc|as cc', 'H'), gl: it('gl', 0, 'flat life|as cc', 'H') }),
  };
  // 呼叫範本時一併設定寶石（S.gs）；其他流派清空，避免上一個流派的寶石留著
  for (const n of Object.keys(BUILDS)) { const f = BUILDS[n]; BUILDS[n] = () => { const eq = f(); G.S.gs = {}; for (const [l, k] of Object.entries(GEMS[n] || (n === '技能暴擊' && GEMS['技能觸發（秘術師）']) || {})) G.S.gs[l] = { id: id++, k, lv: GLV }; return eq; }; }
  return BUILDS;
};

module.exports.asSet = asSet;
module.exports.bad = bad;
