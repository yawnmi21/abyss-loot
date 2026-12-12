// 詞綴說明文字規則（CLAUDE.md「說明文字」一節）：寫錯就過不了 npm test
const assert = require('assert');
const G = require('./load-game')();
const bad = [];
for (const [k, t] of G.AF) {
  const why = [];
  if ((t.match(/\{v\}/g) || []).length !== 1) why.push('{v} 要剛好一個（遊戲只替換第一個）');
  if (/[（(]/.test(t)) why.push('不用括號，條件改寫成「，最多…」「；…」');
  if (/[×÷*=]/.test(t)) why.push('不寫公式，實際數值交給屬性頁');
  if (/^擊中/.test(t) && !/^擊中時，/.test(t)) why.push('擊中效果用「擊中時，…」開頭');
  if (/降低|提高/.test(t)) why.push('用 +／− 或「增加」，不用降低／提高');
  if (why.length) bad.push(`${k}「${t}」：${why.join('、')}`);
}
assert(!bad.length, '\n' + bad.join('\n'));
console.log(`詞綴說明 ${G.AF.length} 條都合規則`);
