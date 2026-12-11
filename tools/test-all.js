// 跑完所有自我檢查，任何一個失敗就以錯誤碼結束（部署前由 .github/workflows/pages.yml 執行）。用法：npm test
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter((f) => /^test-.*\.js$/.test(f) && f !== 'test-all.js');
const failed = files.filter((f) => spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }).status !== 0);
if (failed.length) { console.error('沒通過：' + failed.join('、')); process.exit(1); }
console.log(`全部通過（${files.length} 組）`);
