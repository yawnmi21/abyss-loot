// 流派比較：用同等級（物品等級 IL、全 T2 詞綴）的裝備組出各流派，
// 在同一層連續打 N 分鐘，比較每分鐘擊殺數、死亡次數與面板戰力。
// 用法：node tools/sim-builds.js [樓層=51] [分鐘=10] [物品等級=60]
// 注意：10 的倍數是守衛層（每層只有一隻守衛），量到的是打王速度而非清怪速度。
const load = require('./load-game');
const [F = 51, MIN = 10, IL = 60] = process.argv.slice(2).map(Number);
const G = load();
const S = G.S;
let id = 100000;

// 造一件裝備：s=部位類型、b=底材索引、ks=詞綴鍵（前 3 前綴、後 3 後綴）、set=套裝代號
const it = (s, b, ks, set) => ({
  id: id++, s, b, il: IL, r: set ? 4 : 2, m: 1, set,
  a: ks.map((k) => { const a = G.AFK[k]; return { k, v: a[5] ? 2 : Math.round(a[2](G.LV(k, IL)) * 0.95), t: 2 }; }),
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
};

console.log(`第 ${F} 層${F % 10 === 0 ? '（守衛層：測的是打王速度）' : ''} · 每流派 ${MIN} 分鐘 · 物品等級 ${IL} 全 T2`);
for (const [name, mkEq] of Object.entries(BUILDS)) {
  Object.assign(S, { lv: 50, mx: F, f: F, best: F, k: 0, auto: false, hold: 0, tal: {}, kc: 0, dc: 0 });
  G.setEq(mkEq());
  const st = G.ST();
  // 實測對守衛的每秒傷害：只計守衛受傷期間（排除走位、生成空檔），用來校正面板「攻」
  let bd = 0, bt = 0;
  for (let t = 0; t < MIN * 60; t += 0.05) {
    const hp0 = new Map(G.EN().filter((e) => e.b).map((e) => [e, Math.max(0, e.hp)]));
    G.step(0.05); if (S.f !== F) { S.f = F; S.k = 0; }
    let d = 0; for (const [e, h] of hp0) { if (h < e.max) bt += 0.05; d += h - Math.max(0, e.hp); }
    bd += d;
  }
  console.log(`${name.padEnd(12, '　')} 擊殺/分 ${(S.kc / MIN).toFixed(1).padStart(5)}  死亡 ${String(S.dc).padStart(3)}  ` +
    `攻 ${st.A.toExponential(2)}  防 ${st.D.toExponential(2)}  單體DPS ${st.dps.toExponential(2)}` +
    (bt ? `  實測打王DPS ${(bd / bt).toExponential(2)}` : ''));
}
