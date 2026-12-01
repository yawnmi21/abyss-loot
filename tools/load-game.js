// 在 Node 裡載入 index.html 的遊戲腳本（不開瀏覽器），回傳遊戲內 __SIM 掛鉤。
// 用法：const G = require('./load-game')(); G.step(60); console.log(G.S.f)
// 選項：save（舊存檔物件，模擬讀檔）、width/height（戰場尺寸，影響走位）
const fs = require('fs');
const path = require('path');

module.exports = function loadGame({ save = null, width = 360, height = 300 } = {}) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const src = html.slice(html.lastIndexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const ctx2d = new Proxy({}, {
    get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}),
    set: () => true,
  });
  const el = (id) => ({
    id, style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {}, firstChild: {}, dataset: {},
    innerHTML: '', textContent: '',
    clientWidth: id === 'cv' ? width : 0, clientHeight: id === 'cv' ? height : 0,
    getContext: () => ctx2d,
  });
  const els = {};
  let T = 0;
  const store = { v: save ? JSON.stringify(save) : null };
  let G = null;
  const env = {
    document: { getElementById: (id) => els[id] || (els[id] = el(id)), addEventListener() {}, hidden: false },
    performance: { now: () => T },
    requestAnimationFrame() {},
    addEventListener() {},
    window: { devicePixelRatio: 1 },
    setInterval() {},
    localStorage: { getItem: () => store.v, setItem: (k, v) => { store.v = v; }, removeItem() { store.v = null; } },
    __SIM: (x) => { G = x; },
  };
  new Function(...Object.keys(env), src)(...Object.values(env));
  if (!G) throw new Error('找不到 __SIM 掛鉤：index.html 結尾的 __SIM({...}) 是否被移除？');
  // 以固定 0.05 秒步長推進遊戲時間
  G.step = (sec) => { for (let t = 0; t < sec; t += 0.05) { G.tick(0.05); T += 50; } };
  G.elements = els;
  return G;
};
