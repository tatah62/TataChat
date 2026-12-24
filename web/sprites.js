/* 깜찍이 온천 공용 도트 (onsen_v2에서 옮김) */
const DOGPAL = { o:'#9C948C', W:'#FFFFFF', w:'#F3EFE8', s:'#E2DBD0', e:'#EDE4D6', f:'#D9CDBB', B:'#4A3A32', E:'#241A17', H:'#FFFFFF', N:'#161312', n:'#5A524E', G:'#5E5855', g:'#8F8985', q:'#C4BEB8' };
const KKAM = [
  "......oooooooooooo......",
  "....ooWWWWWWWWWWWWoo....",
  "...oWWWWWWWWWWWWWWWWo...",
  "..oWWWWWWWWWWWWWWWWWWo..",
  ".ooeeWWWWWWWWWWWWWWeeoo.",
  "oeeeewWWWWWWWWWWWWweeeeo",
  "oeeeeWWWWWWWWWWWWWWeeeeo",
  "oeeefWWHEWWWWWWHEWWfeeeo",
  "oeeefWWEEWWWWWWEEWWfeeeo",
  "oeeefWWEEWWWWWWEEWWfeeeo",
  "oeeefWWWWqNnNNqWWWWfeeeo",
  "oeeefWWWqgGGGGgqWWWfeeeo",
  "oeeffwWWqgGGGGgqWWwffeeo",
  ".oeffswWqgGGGGgqWwsffeo.",
  ".oeffoswWqqqqqqWwsoffeo.",
  "..oeeoooosWWWWsooooeeo..",
  "...ooowWWWWWWWWWWwooo...",
  "....owWWWWWWWWWWWWwo....",
  "...owWWWWWWWWWWWWWWwo...",
  "...oswWWWWWWWWWWWWwso...",
  "...osswWWoWWWWoWWwsso...",
  "....oooooooooooooooo...."
];
const FACE = [
  "....oooooooo....",
  "..ooWWWWWWWWoo..",
  ".oeWWWWWWWWWWeo.",
  "oeeWWWWWWWWWWeeo",
  "oeeWHEWWWWHEWeeo",
  "oeeWEEWWWWEEWeeo",
  "oeeWWWNNNNWWWeeo",
  "oeeWWqgNNgqWWeeo",
  "oeefWqGGGGqWfeeo",
  ".oefsWWqqWWsfeo.",
  "..oooooooooooo.."
];
const TOWEL = [".......tttttttttt.......","......tTttttttttTt......"];

/* ================= 손님 (깜찍이 말고 다른 동물) ================= */
const HEAD = ["..oooooooo..",".oaaaaaaaao.","oaaaaaaaaaao","oakaaaaaakao","oaaaabbaaaao","oaabbkkbbaao",".oaabbbbaao.","..oooooooo.."];
const BODY = [".oaaaaaaaao.","oaabbbbbbaao","oaabbbbbbaao",".oaaooooaao.","..oo....oo.."];
/* 무늬: 머리(12x8)·몸(12x5) 위에 덧칠하는 점들. [x,y,색키] 몸은 y+8 */
const PATS = {
  spots:  [[3,1,'c'],[4,1,'c'],[8,2,'c'],[1,5,'c'],[10,4,'c'],[2,9,'c'],[3,9,'c'],[9,10,'c'],[5,8,'c'],[8,11,'c']],
  stripes:[[3,1,'c'],[5,1,'c'],[6,1,'c'],[8,1,'c'],[4,2,'c'],[7,2,'c'],[1,4,'c'],[10,4,'c'],[1,5,'c'],[10,5,'c'],[1,9,'c'],[10,9,'c'],[2,11,'c'],[9,11,'c'],[3,8,'c'],[8,8,'c']],
  mask:   [[2,1,'c'],[3,1,'c'],[4,1,'c'],[7,1,'c'],[8,1,'c'],[9,1,'c'],[1,2,'c'],[2,2,'c'],[3,2,'c'],[4,2,'c'],[7,2,'c'],[8,2,'c'],[9,2,'c'],[10,2,'c'],[1,3,'c'],[10,3,'c'],[2,8,'c'],[3,8,'c'],[8,8,'c'],[9,8,'c'],[1,9,'c'],[10,9,'c']],
  patch:  [[1,2,'c'],[2,2,'c'],[3,2,'c'],[2,1,'c'],[3,1,'c'],[4,1,'c'],[1,3,'c'],[3,3,'c'],[1,4,'c'],[3,4,'c'],[5,8,'d'],[6,8,'d'],[7,8,'d'],[8,8,'d'],[6,9,'d'],[7,9,'d'],[8,9,'d']],
  panda:  [[1,3,'c'],[3,3,'c'],[1,4,'c'],[2,4,'c'],[3,4,'c'],[2,2,'c'],[8,3,'c'],[10,3,'c'],[8,4,'c'],[9,4,'c'],[10,4,'c'],[9,2,'c'],[2,3,'W'],[9,3,'W'],[1,8,'c'],[2,8,'c'],[9,8,'c'],[10,8,'c'],[1,9,'c'],[10,9,'c']],
  calico: [[2,1,'c'],[3,1,'c'],[4,1,'c'],[3,2,'c'],[8,1,'d'],[9,1,'d'],[9,2,'d'],[10,2,'d'],[2,9,'c'],[3,9,'c'],[2,10,'c'],[8,9,'d'],[9,9,'d'],[9,10,'d']],
  cheeks: [[1,4,'c'],[2,4,'c'],[9,4,'c'],[10,4,'c'],[1,5,'c'],[10,5,'c'],[3,2,'c'],[8,2,'c']],
};
const EARS = {
  round:[".oo......oo.",".oao....oao."],
  cat:["oo........oo","oao......oao"],
  bunny:["..oo....oo..","..oao..oao..","..oao..oao.."],
  droop:[".oo......oo."],
  none:[]
};
const SPECIES = [
  {n:'카피바라', e:'round', p:{o:'#6E4A2E',a:'#B88A5E',b:'#9C6E46',k:'#2A1A10'}},
  {n:'고양이',   e:'cat',   p:{o:'#9A5E2A',a:'#F2B46B',b:'#FBE3C0',k:'#2A1A10'}},
  {n:'토끼',     e:'bunny', p:{o:'#9C938A',a:'#F6F2EC',b:'#F2C4C8',k:'#3A2A2A'}},
  {n:'너구리',   e:'round', p:{o:'#4A423C',a:'#8E8378',b:'#E8DFD2',k:'#1A1410'}},
  {n:'펭귄',     e:'none',  p:{o:'#20242C',a:'#3B4250',b:'#F5F2EC',k:'#111111'}},
  {n:'수달',     e:'round', p:{o:'#4E3A2A',a:'#8A6A50',b:'#D9C2A6',k:'#1A1210'}},
  // 무늬 있는 손님 (pat = 무늬, c·d = 무늬 색)
  {n:'달마시안',   e:'droop', pat:'spots',  p:{o:'#5A5A60',a:'#FFFFFF',b:'#F2EEE8',k:'#1A1A1A',c:'#2A2A2E'}},
  {n:'치즈 줄무늬', e:'cat',  pat:'stripes',p:{o:'#9A5E2A',a:'#F2B46B',b:'#FBE3C0',k:'#2A1A10',c:'#C8783A'}},
  {n:'고등어 고양이',e:'cat', pat:'stripes',p:{o:'#4A4A50',a:'#A2A2AA',b:'#E8E8EC',k:'#1A1A1A',c:'#5A5A62'}},
  {n:'삼색이',     e:'cat',  pat:'calico', p:{o:'#6A5A4A',a:'#FFFFFF',b:'#F6EEE4',k:'#2A1A10',c:'#E89A4A',d:'#3A3A3E'}},
  {n:'허스키',     e:'cat',  pat:'mask',   p:{o:'#3A3E46',a:'#FFFFFF',b:'#F2F2F4',k:'#1A2A4A',c:'#6A707A'}},
  {n:'비글',       e:'droop',pat:'patch',  p:{o:'#5A3A22',a:'#FFFFFF',b:'#F6EEE4',k:'#1A1210',c:'#C8823A',d:'#2A1E18'}},
  {n:'판다',       e:'round',pat:'panda',  ear:'#22222A', p:{o:'#1A1A1E',a:'#FFFFFF',b:'#F2F2F4',k:'#1A1A1E',c:'#22222A'}},
  {n:'호랑이',     e:'round',pat:'stripes',p:{o:'#8A4A1A',a:'#F2A040',b:'#FFF4E4',k:'#1A1210',c:'#2A1A10'}},
  {n:'레서판다',   e:'round',pat:'cheeks', ear:'#FFFFFF', p:{o:'#6A2A14',a:'#D2602A',b:'#3A1A10',k:'#1A1010',c:'#FFFFFF'}},
  {n:'시바',       e:'cat',  pat:'cheeks', p:{o:'#8A4A1A',a:'#E8964A',b:'#FFF6E8',k:'#1A1210',c:'#FFF6E8'}},
  {n:'바둑이',     e:'droop',pat:'patch',  p:{o:'#3A3A3E',a:'#FFFFFF',b:'#F4F0EA',k:'#1A1A1A',c:'#3A3A3E',d:'#3A3A3E'}},
  {n:'얼룩 토끼',  e:'bunny',pat:'patch',  p:{o:'#7A5A44',a:'#FFFFFF',b:'#F2C4C8',k:'#3A2A2A',c:'#A87850',d:'#A87850'}},
  {n:'흑임자 고양이',e:'cat', pat:'spots',  p:{o:'#2A2A2E',a:'#3A3A40',b:'#F2F2F4',k:'#F2D46B',c:'#FFFFFF'}},
  {n:'젖소 강아지', e:'round',pat:'calico', p:{o:'#3A3A3E',a:'#FFFFFF',b:'#F6D6D8',k:'#1A1A1A',c:'#2A2A2E',d:'#2A2A2E'}},
];
const TOWELS = ['#FFFFFF','#F7C6D0','#FBE7A1','#BFE3D0','#C9D7F5'];

/* ---- 깜찍이 변형 ---- */
const KKAM_SLEEP = KKAM.map((r,i)=> i===7||i===9 ? "oeeefWWWWWWWWWWWWWWfeeeo" : i===8 ? "oeeefWEEEWWWWWWEEEWfeeeo" : r);
/* ---- 손님 변형 ---- */
const HEAD_HAPPY = HEAD.map((r,i)=> i===3 ? "oakkaaaakkao" : r);
const HEAD_RED   = HEAD.map((r,i)=> i===4 ? "orraabbaarro" : r);
const BODY_FAT = [".oaaaaaaaaaao.","oaabbbbbbbbaao","oabbbbbbbbbbao","oaabbbbbbbbaao",".oaaaooooaaao.","..oo......oo.."];
/* ---- 3x5 숫자 ---- */
const DIG = {0:["111","101","101","101","111"],1:["010","110","010","010","111"],2:["111","001","111","100","111"],3:["111","001","111","001","111"],4:["101","101","111","001","001"],5:["111","100","111","001","111"],6:["111","100","111","101","111"],7:["111","001","010","010","010"],8:["111","101","111","101","111"],9:["111","101","111","001","111"],"-":["000","000","111","000","000"],"D":["110","101","101","101","110"]};
function spr(ctx, rows, x, y, pal){ rows.forEach((r,j)=>{ for(let i=0;i<r.length;i++){ const c=pal[r[i]]; if(c){ ctx.fillStyle=c; ctx.fillRect(Math.round(x)+i,Math.round(y)+j,1,1);} } }); }
function text3(ctx, str, x, y, color, sc=1){ [...String(str)].forEach((ch,k)=>{ const g=DIG[ch]; if(!g) return; g.forEach((r,j)=>{ for(let i=0;i<3;i++) if(r[i]==='1'){ ctx.fillStyle=color; ctx.fillRect(x+(k*4+i)*sc, y+j*sc, sc, sc);} }); }); }
function guest(ctx, sp, x, y, o={}){ const ears=EARS[sp.e]; const pal={...sp.p, r:'#F07C7C'}, d=o.fat?1:0;
  spr(ctx, ears, x+d, y-ears.length+1, sp.ear?{...pal,a:sp.ear}:pal); spr(ctx, o.head||HEAD, x+d, y, pal);
  const pat=sp.pat&&PATS[sp.pat]; const dot=(px,py,c)=>{ ctx.fillStyle=c==='W'?'#FFFFFF':pal[c]; ctx.fillRect(x+d+px,y+py,1,1); };
  if(pat) for(const [px,py,c] of pat) if(py<8) dot(px,py,c);
  if(sp.e==='droop'){ ctx.fillStyle=pal.o; ctx.fillRect(x+d,y+1,1,5); ctx.fillRect(x+d+11,y+1,1,5); ctx.fillStyle=pal.c||pal.o; ctx.fillRect(x+d+1,y+2,1,4); ctx.fillRect(x+d+10,y+2,1,4); }
  if(o.towel){ const d=o.fat?1:0; // 접은 수건: 3줄 + 줄무늬 + 아래 그림자 (머리카락처럼 안 보이게)
    ctx.fillStyle='#2A1A12'; ctx.fillRect(x+2+d,y-3,8,1); ctx.fillRect(x+1+d,y-2,1,3); ctx.fillRect(x+10+d,y-2,1,3);
    ctx.fillStyle=o.towel; ctx.fillRect(x+2+d,y-2,8,3);
    ctx.fillStyle='rgba(0,0,0,.18)'; ctx.fillRect(x+2+d,y,8,1);
    ctx.fillStyle=o.towel==='#FFFFFF'?'#7FB8D8':'rgba(255,255,255,.75)'; ctx.fillRect(x+2+d,y-1,8,1); }
  if(o.body!==false){ spr(ctx, o.fat?BODY_FAT:BODY, x, y+8, pal); if(pat&&!o.fat) for(const [px,py,c] of pat) if(py>=8) dot(px,py,c); } }

/* 강아지(페키니즈): 다른 손님이랑 같은 크기. 머리 14x9 + 몸 14x5, 늘어진 크림색 귀털 */
const PK_PAL={o:'#9C948C',W:'#FFFFFF',w:'#F3EFE8',e:'#EDE4D6',f:'#D9CDBB',k:'#241A17',N:'#161312',G:'#5E5855',p:'#F2A0A8'};
const PK_HEAD=["...oooooooo...","..oWWWWWWWWo..",".oeWWWWWWWWeo.","oeeWkWWWWkWeeo","oeeWWWNNWWWeeo","oeefWpGGpWfeeo","oeefWWWWWWfeeo",".oeeWWWWWWeeo.","..oooooooooo.."];
const PK_BLINK=PK_HEAD.map((r,i)=>i===3?"oeeWWWWWWWWeeo":i===4?"oeekkWNNWkkeeo":r);
const PK_SLEEP=PK_HEAD.map((r,i)=>i===3?"oeeWWWWWWWWeeo":i===4?"oeekkWNNWkkeeo":i===5?"oeefWpWWpWfeeo":r);
const PK_LOOKL=PK_HEAD.map((r,i)=>i===3?"oeekWWWWkWWeeo":r);
const PK_LOOKR=PK_HEAD.map((r,i)=>i===3?"oeeWWkWWWWkeeo":r);
const PK_BODY=[[".oWWWWWWWWWWo.","oWWwwwwwwwwWWo","oWwwwwwwwwwwWo",".owwoooooowwo.","..oo......oo.."],
               [".oWWWWWWWWWWo.","oWWwwwwwwwwWWo","oWwwwwwwwwwwWo",".owwoooooowwo.","...oo....oo..."]];
const PK_SIT=[".oWWWWWWWWWWo.","oWWwwwwwwwwWWo","oWwwwwwwwwwwWo","owwwwwwwwwwwwo",".oooooooooooo."];
const KKAM_S=PK_HEAD; // 처음 화면·메뉴 막대 얼굴에서 씀
const KKAM_S_SLEEP=PK_SLEEP;
