// 長時間打王量測（玩家不會死）：node tools/sim-bossfloor.js 英雄 分支4碼 傳奇鍵 守衛層 → 有／無該傳奇的打王 DPS 差異。第 50 層守衛太脆時用這個（例：ash aaaa ashH 70）
const [h0,hb,k,F,bn]=process.argv.slice(2),h=h0==='-'?null:h0;const f=+F;// 英雄填 - 表示不用英雄；第 5 個參數是流派名稱開頭（預設均衡基準）
const G=require('./load-game')();const S=G.S;const B=require('./builds')(G,60);
function run(on){Object.assign(S,{lv:85,mx:f,f,best:f,k:0,auto:false,hold:0,tal:{},kc:0,dc:0,hero:h,hb:h?{[h]:[...hb]}:{},mk:0});G.EN().length=0;G.heroReset();
 const eq=B[Object.keys(B).find(n=>n.startsWith(bn||'均衡基準'))]();if(on)eq.am.u=k;G.setEq(eq);if(h==='walk'){S.mk=(hb[2]==='a'?30:20)+(on&&k==='walkH'?10:0);G.recalc()}
 let bd=0,bt=0;for(let t=0;t<300;t+=.05){const b=G.EN().find(e=>e.b);const hp=b?Math.max(0,b.hp):0;if(h==='blood'&&hb[3]!=='b')S.hp=Math.max(S.hp,G.ST().mhp*(hb[3]==='a'?.1:.3));else S.hp=G.ST().mhp;G.step(.05);if(S.f!==f){S.f=f;S.k=0}if(b&&hp<b.max){bt+=.05;bd+=hp-Math.max(0,b.hp)}}
 return {d:bt?bd/bt:0,dc:S.dc}}
const a=run(0),b=run(1);console.log(h,hb,k,'F'+f,'打王',((b.d/a.d-1)*100).toFixed(0)+'%','死亡',a.dc,'→',b.dc);
