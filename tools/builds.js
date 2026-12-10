// 流派範本：用同等級（物品等級 IL、全 T2 詞綴）的裝備組出各流派，供 sim-builds.js 與 sim-effect.js 共用。
// 用法：const BUILDS = require('./builds')(G, IL); G.setEq(BUILDS['均衡基準（單手劍＋盾）']())
module.exports = function builds(G, IL) {
  let id = 100000;
  // v1.8：技能改成寶石。範本裡的 nova／orb／dash 詞綴自動換成「技能等級」，技能本身由 GEMS 指定鑲在哪一欄（寶石 Lv GLV）
  const OLDK = { nova: 1, dash: 1, orb: 1, ovf: 1, pre: 1 }, GLV = 12;
  const GEMS = { '技能觸發（秘術師）': { hm: 'nova', ch: 'orb', gl: 'dash' }, '擊退控場（戰斧）': { hm: 'nova' } };

  // 造一件裝備：s=部位類型、b=底材索引、ks=詞綴鍵（前 3 前綴、後 3 後綴）、set=套裝代號
  const it = (s, b, ks, set) => ({
    id: id++, s, b, il: IL, r: set ? 4 : 2, m: 1, set,
    a: ks.map((k) => (OLDK[k] ? 'k' + k : k)).map((k) => { const a = G.AFK[k]; return { k, v: a[5] ? 2 : Math.round(a[2](G.LV(k, IL)) * 0.95), t: 2 }; }),
    imp: G.mkImp(s, b, IL),
  });
  const DEFA = ['life', 'arm', 'dred', 'rf', 'rc', 'rl'];
  const DEFE = ['life', 'eva', 'es', 'rf', 'rc', 'rl'];
  const base = () => ({ hm: it('hm', 0, DEFA), ch: it('ch', 0, DEFA), bt: it('bt', 1, ['life', 'eva', 'dred', 'rf', 'rc', 'ms']), bl: it('bl', 3, ['life', 'arm', 'dred', 'lifep', 'rc', 'rl']) });

  const BUILDS = {
    '均衡基準（單手劍＋盾）': () => ({ ...base(), wp: it('wp', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm']), oh: it('oh', 0, DEFA), gl: it('gl', 0, ['flat', 'life', 'arm', 'as', 'cc', 'rf']), am: it('am', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm']), r1: it('rg', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm']), r2: it('rg', 0, ['flat', 'inc', 'life', 'as', 'rf', 'rl']) }),
    '暴擊匕首（處刑人）': () => ({ ...base(), wp: it('wp', 2, ['flat', 'inc', 'life', 'as', 'cc', 'cm'], 'E'), oh: it('oh', 1, DEFE), gl: it('gl', 1, ['flat', 'life', 'eva', 'as', 'cc', 'cm'], 'E'), am: it('am', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm'], 'E'), r1: it('rg', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm']), r2: it('rg', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm']) }),
    '法杖範圍連鎖': () => ({ ...base(), wp: it('wp', 3, ['flat', 'inc', 'life', 'area', 'chain', 'as']), gl: it('gl', 0, ['flat', 'life', 'arm', 'area', 'chain', 'as']), am: it('am', 0, ['flat', 'inc', 'life', 'area', 'chain', 'cc']), r1: it('rg', 0, ['flat', 'inc', 'life', 'area', 'chain', 'as']), r2: it('rg', 0, ['flat', 'inc', 'life', 'area', 'chain', 'rf']) }),
    '技能觸發（秘術師）': () => ({ ...base(), wp: it('wp', 0, ['flat', 'inc', 'skd', 'as', 'cc', 'cm']), oh: it('oh', 2, ['skd', 'nova', 'orb', 'rf', 'rc', 'rl'], 'F'), bl: it('bl', 2, ['skd', 'dash', 'life', 'rf', 'rc', 'rl'], 'F'), hm: it('hm', 2, ['skd', 'orb', 'life', 'rf', 'rc', 'rl'], 'F'), gl: it('gl', 0, ['flat', 'skd', 'dash', 'as', 'cc', 'area']), am: it('am', 0, ['skd', 'nova', 'orb', 'area', 'cc', 'cm']), r1: it('rg', 0, ['skd', 'orb', 'flat', 'as', 'area', 'cc']), r2: it('rg', 0, ['skd', 'dash', 'nova', 'as', 'area', 'rf']) }),
    '燃燒點燃': () => ({ ...base(), wp: it('wp', 0, ['flat', 'inc', 'burn', 'as', 'area', 'chain']), oh: it('oh', 2, ['skd', 'burn', 'es', 'rf', 'rc', 'rl']), gl: it('gl', 0, ['flat', 'burn', 'skd', 'as', 'area', 'chain']), am: it('am', 0, ['burn', 'skd', 'inc', 'as', 'area', 'chain']), r1: it('rg', 0, ['burn', 'skd', 'flat', 'as', 'area', 'chain']), r2: it('rg', 0, ['burn', 'skd', 'flat', 'as', 'area', 'rf']) }),
    '荊棘坦克（鐵壁守望）': () => ({ ...base(), wp: it('wp', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cm']), oh: it('oh', 0, DEFA, 'B'), hm: it('hm', 0, DEFA, 'B'), ch: it('ch', 0, DEFA, 'B'), gl: it('gl', 0, ['life', 'arm', 'dred', 'as', 'rf', 'rc']), am: it('am', 2, ['life', 'arm', 'dred', 'lifep', 'rf', 'rl']), r1: it('rg', 0, ['life', 'flat', 'dred', 'lifep', 'rf', 'rc']), r2: it('rg', 0, ['life', 'flat', 'dred', 'lifep', 'rc', 'rl']) }),
    '擊退控場（戰斧）': () => ({ ...base(), wp: it('wp', 1, ['flat', 'inc', 'life', 'kb', 'chill', 'as']), oh: it('oh', 0, DEFA), gl: it('gl', 0, ['flat', 'life', 'arm', 'kb', 'chill', 'area']), am: it('am', 0, ['nova', 'inc', 'life', 'kb', 'chill', 'area']), r1: it('rg', 0, ['flat', 'inc', 'life', 'kb', 'chill', 'as']), r2: it('rg', 0, ['flat', 'inc', 'nova', 'kb', 'chill', 'rf']) }),
    // 元素流派：均衡基準把武器與護符換成轉換詞綴（約 86% 轉換）
    '火焰轉換': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, ['flat', 'inc', 'burn', 'as', 'cc', 'cvf']), am: it('am', 0, ['flat', 'inc', 'burn', 'as', 'cc', 'cvf']) }),
    '冰冷轉換': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cvc']), am: it('am', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cvc']) }),
    '閃電轉換': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cvl']), am: it('am', 0, ['flat', 'inc', 'life', 'as', 'cc', 'cvl']) }),
    '流血物理': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, ['flat', 'iph', 'bld', 'as', 'cc', 'cm']), gl: it('gl', 0, ['flat', 'bld', 'life', 'as', 'cc', 'rf']), am: it('am', 0, ['flat', 'iph', 'bld', 'as', 'cc', 'cm']) }),
    '技能暴擊': () => { const e = BUILDS['技能觸發（秘術師）'](); for (const l of ['wp', 'am', 'r1', 'r2', 'gl']) { const b = e[l].b, s = e[l].s; e[l] = it(s, b, [...(s === 'gl' ? ['flat', 'isp', 'life'] : s === 'rg' ? ['flat', 'inc', 'isp'] : ['flat', 'inc', 'skd']), 'cdr', 'cc', 'cm'].filter((k) => s !== 'wp' || k !== 'cdr')); } return e; },
    ...Object.fromEntries([['毒素', 'cvp'], ['暗影', 'cvs'], ['虛空', 'cvv'], ['神聖', 'cvh']].map(([n, k]) => [n + '轉換', () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, ['flat', 'inc', 'life', 'as', 'cc', k]), am: it('am', 0, ['flat', 'inc', 'life', 'as', 'cc', k]) })])),
    '三元素混合': () => ({ ...BUILDS['均衡基準（單手劍＋盾）'](), wp: it('wp', 0, ['flat', 'inc', 'as', 'cvf', 'cvc', 'cvl']), am: it('am', 0, ['flat', 'inc', 'as', 'cvf', 'cvc', 'cvl']) }),
  };
  // 呼叫範本時一併設定寶石（S.gs）；其他流派清空，避免上一個流派的寶石留著
  for (const n of Object.keys(BUILDS)) { const f = BUILDS[n]; BUILDS[n] = () => { const eq = f(); G.S.gs = {}; for (const [l, k] of Object.entries(GEMS[n] || (n === '技能暴擊' && GEMS['技能觸發（秘術師）']) || {})) G.S.gs[l] = { id: id++, k, lv: GLV }; return eq; }; }
  return BUILDS;
};
