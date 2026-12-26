
"use strict";
const $=id=>document.getElementById(id);
const LSP="qz2_prog", LSS="qz2_start", LST="qz2_task_";
/* 存档读写保护(只加保护,键名和格式不变):
   隐私模式下 localStorage 可能一碰就抛错,存满了写入也会抛错,存档内容也可能被写坏。
   一律兜住:读不到或读到坏数据就回默认值,写不进去就只留在内存里,绝不让页面白屏。 */
const LS={
  get(k){try{return localStorage.getItem(k);}catch(e){return null;}},
  set(k,v){try{localStorage.setItem(k,v);return true;}catch(e){return false;}},
  del(k){try{localStorage.removeItem(k);}catch(e){}},
  /* 读一个 JSON 对象;不是对象(坏数据、数组、数字、字符串)一律当没有 */
  obj(k){try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==="object"&&!Array.isArray(v)?v:null;}catch(e){return null;}}
};
let prog=LS.obj(LSP)||{};
/* 存档单一真源:3D 世界(world3d.html 的 dojoCredit)和本引擎各持一份 prog 内存副本、都整体写同一个键。
   写前先把磁盘上已为 true 的键并进来,读入口(openChapter/openLevel)也同步一次,谁也抹不掉谁。 */
function syncProg(){const d=LS.obj(LSP);if(d)Object.keys(d).forEach(k=>{if(d[k])prog[k]=true;});}
function persistProg(){syncProg();return LS.set(LSP,JSON.stringify(prog));}
/* 一次性存档迁移:ch32/33/34 十七关点杀题棋理错误(白棋用对角"连接",围棋里不成立),
   已整章重造 6/5/6 关 → 8/8/8 关。关卡键是"章内序号",章长变了老进度会错位,
   会让重造后的演示课直接显示已通关。所以清掉这三章的旧进度,让孩子重新走一遍(内容是新的)。 */
(function(){
  const MK="qz_mig_w1_2026";
  try{
    if(localStorage.getItem(MK))return;
    let n=0;
    Object.keys(prog).forEach(k=>{ if(/^c3[234]l\d+$/.test(k)||/^c5[1234]l\d+$/.test(k)){ delete prog[k]; n++; } });
    if(n){ localStorage.setItem(LSP,JSON.stringify(prog)); console.log('[迁移] 清理旧点杀章进度',n,'条'); }
    localStorage.setItem(MK,"1");
  }catch(e){}
})();
/* 90 天日历起点:没有、读不到或不是正常时间戳,都按「今天是第 1 天」算 */
const dayIdx=(()=>{
  let st=+LS.get(LSS);
  if(!isFinite(st)||st<=0){st=Date.now();LS.set(LSS,st);}
  const d=Math.min(90, Math.floor((Date.now()-st)/864e5)+1);
  return isFinite(d)&&d>=1?d:1;
})();
let soundOn=true, lastMsg="", koPt=null, passCnt=0, capMe=0, capAI=0;

function nbrs(c,r,N){const a=[];if(c>0)a.push([c-1,r]);if(c<N-1)a.push([c+1,r]);if(r>0)a.push([c,r-1]);if(r<N-1)a.push([c,r+1]);return a;}
function groupLibs(g,c,r){
  const N=g.length,color=g[c][r],seen=new Set([c+","+r]),libs=new Set(),st=[[c,r]],stones=[];
  while(st.length){const[x,y]=st.pop();stones.push([x,y]);
    for(const[nx,ny]of nbrs(x,y,N)){const k=nx+","+ny;
      if(g[nx][ny]===0)libs.add(k);
      else if(g[nx][ny]===color&&!seen.has(k)){seen.add(k);st.push([nx,ny]);}}}
  return{stones,libs};
}
const clone=g=>g.map(c=>c.slice());
function tryPlace(g,c,r,color){
  if(g[c][r]!==0)return{ok:false};
  const N=g.length,g2=clone(g);g2[c][r]=color;const captured=[];
  for(const[nx,ny]of nbrs(c,r,N)){
    if(g2[nx][ny]===3-color){const gr=groupLibs(g2,nx,ny);
      if(gr.libs.size===0)for(const[sx,sy]of gr.stones){if(g2[sx][sy]!==0){g2[sx][sy]=0;captured.push([sx,sy]);}}}}
  if(groupLibs(g2,c,r).libs.size===0)return{ok:false,suicide:true};
  return{ok:true,g2,captured};
}
function groupsOf(g,color){
  const N=g.length,seen=new Set(),out=[];
  for(let c=0;c<N;c++)for(let r=0;r<N;r++)
    if(g[c][r]===color&&!seen.has(c+","+r)){const gr=groupLibs(g,c,r);
      gr.stones.forEach(([x,y])=>seen.add(x+","+y));out.push(gr);}
  return out;
}
const k2p=k=>k.split(",").map(Number);

/* ---------- 课程数据：6 章 × 学玩练考 ---------- */
const CH=[
{id:1,emo:"🎈",name:"气球村 · 什么是气",color:"#56A95C",levels:[
 {t:"demo",ic:"🎬",name:"看一看",size:5,
  script:[["say","看，棋子站在线的十字路口上，像小兔子站在小路口。",2600],["place",2,2,1],
   ["libs",2,2,"它身边的空路口，是它的气，像一个个小气球，帮它呼吸。",3000],
   ["say","有气球，棋子就能大口呼吸，稳稳地活着。",2600],
   ["say","气球全被戳破，棋子就没法呼吸，会被请下棋盘。",2800],
   ["say","站在中间，四个气球围着它，就像朋友多，更安心。",2800],
   ["clear"],["place",0,4,1,400],["libs",0,4,"躲到角落，气球只剩两个，朋友少了，就要多小心哦。",3000],
   ["say","只要还有一个气球，就还有一个办法。",2600]]},
 {t:"lib",ic:"🎮",name:"试一试",size:5,stones:[[2,2,1]],origin:[2,2],guided:true,
  intro:"来帮这颗黑棋数一数，把它的气球一个一个点亮吧！",why:"气都在棋子的上、下、左、右",
  winText:"四个气球都找到了！你数得又慢又仔细，真棒。先看一看，数一数，再动手，不容易错。",hintText:"找不到啦？摸摸它的上、下、左、右，气球就藏在那里。"},
 {t:"lib",ic:"✏️",name:"练一练",size:5,stones:[[0,2,1]],origin:[0,2],
  intro:"这颗棋子站到了边边上，帮它找找，还剩几个气球？",why:"站在边上，有一边是墙，气球只剩三个，比中间少一个。",
  winText:"三个，全找到了！你越找越熟练了呢。站在边上，有一边是墙，气球只剩三个，比中间少一个。"},
 {t:"lib",ic:"✏️",name:"再练练",size:5,stones:[[4,4,1]],origin:[4,4],
  intro:"角落里也有一颗棋子，它的气球躲在哪里？点点看！",why:"角落有两面墙，气球只剩两个，呼吸最少，最要小心。",
  winText:"两个都被你找到了！小眼睛看得真仔细。去哪里之前，先看看那里安不安全。"},
 {t:"pick",ic:"🏅",name:"小考验",size:5,stones:[[0,0,1],[4,2,1],[2,2,1]],answer:[0,0],pickColor:1,
  intro:"三颗黑棋在等你，谁的气球最少、最需要帮忙？点点它。",
  why:"角落的棋子只有两个气球，呼吸最少，所以最需要小心。",
  winText:"找对啦！你把学过的都用上了，越想越会想。先去帮最需要帮忙的那一个。"}]},
{id:2,emo:"🍬",name:"点心镇 · 吃子",color:"#E8924A",levels:[
 {t:"demo",ic:"🎬",name:"看一看",size:5,
  script:[["say","还记得气球吗？气球就是棋子的『气』。戳破一个，就少一口气！",3200],["place",2,2,2],["say","把白棋的气一口一口堵住……",1800],
   ["place",1,2,1,500],["place",3,2,1,500],["place",2,1,1,500],
   ["libs",2,2,"白棋只剩最后一口气啦！",2000],
   ["place",2,3,1,400],["cap",2,2],["say","气全没了——提子！白棋被吃掉啦！",2400]]},
 {t:"point",ic:"🎮",name:"试一试",size:5,stones:[[2,2,2],[1,2,1],[3,2,1],[2,1,1]],target:[2,3],guided:true,
  intro:"白棋只剩最后一口气！堵住它！",
  why:"白棋的气只剩这一个路口，堵住它白棋就没气了，马上被提走"},
 {t:"point",ic:"✏️",name:"练一练",size:5,stones:[[0,2,2],[0,1,1],[1,2,1]],target:[0,3],
  intro:"边上的白棋也只剩一口气，吃掉它！",
  why:"靠边的棋子气本来就少，最后一口气在下边"},
 {t:"point",ic:"✏️",name:"再练练",size:5,stones:[[2,1,2],[2,2,2],[2,0,1],[1,1,1],[3,1,1],[1,2,1],[3,2,1]],target:[2,3],
  intro:"两个白子手拉手，也只剩一口气！一口吃掉它们！",
  why:"连在一起的棋子共用气，最后一口气堵住就全部提走"},
 {t:"pick",ic:"🏅",name:"小考验",size:5,stones:[[1,1,2],[0,1,1],[1,0,1],[2,1,1],[3,3,2]],answer:[1,1],pickColor:2,
  intro:"哪块白棋马上就能被吃掉？点它！",
  why:"它只剩 1 口气，下一手就能提；另一块还有 4 口气呢"}]},
{id:3,emo:"🚨",name:"警报站 · 打吃和逃跑",color:"#D9534F",levels:[
 {t:"demo",ic:"🎬",name:"看一看",size:5,
  script:[["place",2,2,1],["place",1,2,2,400],["place",3,2,2,400],["place",2,1,2,400],
   ["warn",2,2],["say","黑棋只剩一口气了！这叫『被打吃』，警报响啦！",2600],
   ["place",2,3,1,400],["libs",2,2,"往气的方向逃跑，连成两个子，气一下变成 3 口！安全！",2800]]},
 {t:"esc",ic:"🎮",name:"试一试",size:5,stones:[[2,2,1],[1,2,2],[3,2,2],[2,1,2]],hero:[2,2],best:[2,3],guided:true,
  intro:"小黑被打吃啦！快救它！",
  why:"顺着最后一口气的方向逃，两个子连在一起气就变多了"},
 {t:"esc",ic:"✏️",name:"练一练",size:5,stones:[[0,2,1],[0,1,2],[1,2,2]],hero:[0,2],best:[0,3],
  intro:"边上的小黑被打吃了，往哪里逃？",
  why:"它唯一的气在下边，逃过去就有 2 口气了"},
 {t:"pick",ic:"✏️",name:"再练练",size:5,stones:[[1,1,1],[0,1,2],[1,0,2],[2,1,2],[3,3,1]],answer:[1,1],pickColor:1,
  intro:"哪颗黑棋在喊救命？点一点它！",
  why:"它只剩 1 口气，正被打吃；另一颗很安全"},
 {t:"esc",ic:"🏅",name:"小考验",size:5,stones:[[2,2,1],[2,1,2],[1,2,2],[2,3,2]],hero:[2,2],best:[3,2],
  intro:"警报！小黑只剩一口气，快找到逃跑路线！",
  why:"唯一的气在右边，逃出去就有 3 口气"}]},
{id:4,emo:"🌉",name:"双胞胎桥 · 连接和分断",color:"#5B8DD9",levels:[
 {t:"demo",ic:"🎬",name:"看一看",size:5,
  script:[["place",2,1,1],["place",2,3,1,400],["say","两颗黑棋分开站，各自的气都不多。",2200],
   ["place",2,2,1,500],["libs",2,2,"中间一连，变成一家人！气合在一起，变得好多！",2800],
   ["say","记住：连接让自己变强，拆开敌人让它变弱。",2600]]},
 {t:"connect",ic:"🎮",name:"试一试",size:5,stones:[[2,1,1],[2,3,1],[1,1,2],[3,1,2],[2,0,2]],heroes:[[2,1],[2,3]],best:[2,2],guided:true,
  intro:"上面的小黑被打吃了！下一颗棋子，把两颗黑棋连成一家！",
  why:"连在 2,2 这个点上，被打吃的小黑就和伙伴手拉手，气一下子变多，白棋吃不到了"},
 {t:"point",ic:"✏️",name:"练一练",size:5,stones:[[2,1,2],[2,3,2],[1,1,1],[3,1,1]],target:[2,2],
  intro:"轮到我们拆白棋啦！把两块白棋分开！",
  why:"下在中间，白棋就连不上了——上面的白棋只剩 1 口气，跑也跑不掉"},
 {t:"choice",ic:"🏅",name:"小考验",size:5,stones:[[2,1,1],[1,1,2],[2,0,2],[3,1,2],[2,3,1]],
  cands:[{pt:[2,2],ok:true,why:"对！先救命：连回去气就多了，白棋吃不到你"},
         {pt:[0,4],ok:false,why:"这个点很大，可是你的小黑正在喊救命！记住：先救命，再抢地盘"}],
  intro:"两个点都闪闪发光，该下哪一个？",guided:false}]},
{id:5,emo:"✨",name:"魔法学院 · 双叫吃",color:"#9B59B6",levels:[
 {t:"demo",ic:"🎬",name:"看一看",size:5,
  script:[["place",1,2,2],["place",3,2,2,300],["place",1,1,1,300],["place",0,2,1,300],["place",3,1,1,300],["place",4,2,1,300],
   ["say","看，两块白棋都只剩两口气，而且共用中间这个路口……",3000],
   ["place",2,2,1,500],["warn",1,2],["warn2",3,2],
   ["say","魔法时刻！一颗棋子同时打吃两块白棋！白棋只能救一边——另一边就是我们的点心！",3600]]},
 {t:"dbl",ic:"🎮",name:"试一试",size:5,stones:[[1,2,2],[3,2,2],[1,1,1],[0,2,1],[3,1,1],[4,2,1]],
  hit:[2,2],resp:[1,3],guided:true,
  intro:"找到那个魔法点，同时打吃两块白棋！",
  why:"下在两块白棋中间，它们就同时只剩一口气，白棋救不过来",
  why2:"白棋逃走了一块，另一块还在打吃中——堵住最后一口气，吃掉它！"},
 {t:"noentry",ic:"✏️",name:"练一练",size:5,stones:[[2,1,2],[1,2,2],[3,2,2],[2,3,2]],answer:[2,2],cands:[[2,2],[0,0],[4,4]],
  intro:"白棋围了一个小窝。三个闪光点里，哪一个是不能下的『禁入点』？",
  why:"四面全是白棋，下进去一口气都没有——这种点叫禁入点，千万别跳进去"},
 {t:"dbl",ic:"🏅",name:"小考验",size:5,stones:[[2,1,2],[2,3,2],[1,1,1],[2,0,1],[1,3,1],[2,4,1]],
  hit:[2,2],resp:[3,1],guided:false,
  intro:"考验时间：自己找到双叫吃的魔法点！",
  why:"中间这点让上下两块白棋同时只剩一口气",
  why2:"白棋救了一块，快吃掉另一块！"}]},
{id:6,emo:"⚔️",name:"勇士谷 · 实战大决战",color:"#B5651D",levels:[
 {t:"demo",ic:"🎬",name:"制胜四步诀",size:7,
  script:[["say","实战制胜四步诀，跟我念！",1800],
   ["say","第一步：自己只剩一口气？先逃命！",2400],
   ["say","第二步：白棋只剩一口气？马上吃！",2400],
   ["say","第三步：找魔法点，双叫吃，白棋救不过来！",2600],
   ["say","第四步：都没有？就下在中间，挨着自己的棋，气多的地方最安全。",3000],
   ["say","下棋时忘了怎么办？点『提示』，糯糯会告诉你下哪里、为什么！",3000]]},
 {t:"play",ic:"🎮",name:"5路热身赛",size:5,prof:{capP:.45,atariP:.1,rand:.25},
  intro:"和小熊猫下吃子棋！谁先吃掉对方一颗棋子谁赢。你执黑先下！"},
 {t:"play",ic:"✏️",name:"7路挑战赛",size:7,prof:{capP:.7,atariP:.5,rand:.1},
  intro:"糯糯认真起来了！记住四步诀，需要时点提示！"},
 {t:"play",ic:"👑",name:"大魔王决战",size:7,prof:{capP:1,atariP:.75,rand:0},
  intro:"大魔王登场！它不会手下留情——用上你学过的所有本领！"}]},
{id:7,emo:"🪄",name:"魔法塔 · 高级吃子术",color:"#9B59B6",levels:[
 {t:"demo",ic:"🎬",name:"看一看·征子",size:5,
  script:[["say","新魔法：征子！把白棋赶下楼梯，越逃气越少！",2800],
   ["place",3,0,2],["place",3,1,2,300],["place",2,1,2,300],["place",2,2,2,300],
   ["place",2,0,1,250],["place",4,0,1,250],["place",4,1,1,250],["place",1,1,1,250],
   ["place",3,2,1,250],["place",1,2,1,250],["place",2,3,1,250],
   ["say","看，白棋像下楼梯一样，一路被赶到墙角……",2800],
   ["cap",2,2],["say","一口气都没有啦——整条白龙被你征死！这就是征子！",3000]]},
 {t:"choice",ic:"🎮",name:"试一试·往哪赶",size:5,stones:[[1,1,2],[0,1,1],[1,0,1]],guided:false,
  cands:[{pt:[2,1],ok:true,why:"对！往下赶，白棋一路逃到墙角，气越来越少，征死它！"},
         {pt:[1,2],ok:false,why:"往这边赶，白棋逃进大空地，越逃气越多，征不住啦！"}],
  intro:"白棋想逃！两个闪光点，往哪边赶才能征住它？"},
 {t:"point",ic:"✏️",name:"练一练·关门吃",size:5,stones:[[0,0,2],[1,0,2],[0,1,1],[1,1,1]],target:[2,0],
  intro:"两颗白棋躲在角落，把『门』关上，一起吃掉它们！",
  why:"关门吃！把唯一的出口一堵，墙角的白棋两颗一起被提走"},
 {t:"demo",ic:"🎬",name:"看一看·倒扑",size:5,
  script:[["place",1,1,2],["place",2,1,2,250],["place",2,2,2,250],["place",0,2,2,250],
   ["place",1,0,1,250],["place",2,0,1,250],["place",3,1,1,250],["place",3,2,1,250],["place",0,1,1,250],
   ["say","白棋肚子里有个空位，故意送一颗黑棋进去！",2800],
   ["place",1,2,1,500],["warn",1,2],["say","白棋张嘴一口把它吃掉……",2400],
   ["cap",1,2],["say","可是白棋自己气不够啦！黑棋再送回去——",2600],
   ["place",1,2,1,500],["cap",1,1],
   ["say","倒扑！送一颗，反提一大片！这就是倒扑魔法！",3000]]},
 {t:"point",ic:"🎮",name:"试一试·倒扑",size:5,stones:[[1,1,2],[2,1,2],[2,2,2],[0,2,2]],target:[1,2],
  intro:"用倒扑魔法！往白棋肚子里那个空位，送一颗棋子进去！",
  why:"倒扑！先送一颗，白棋吃了你这颗就会气不够，你下一手能反提它一大块"},
 {t:"choice",ic:"🏅",name:"小考验·征还是不征",size:5,stones:[[1,1,2],[0,1,1],[1,0,1],[3,3,2]],guided:false,
  cands:[{pt:[2,1],ok:false,why:"小心！往这边赶会撞上右下角的白棋朋友，白棋接上就逃走了——这叫『引征』！"},
         {pt:[1,2],ok:true,why:"真聪明！往另一边赶，避开它的朋友，白棋无处可逃，征死！"}],
  intro:"征子前先看清楚：白棋有没有接应的朋友？该往哪边赶？"}]}
];
if(window.QK5){
  if(QK5.extend7)CH[6].levels.push(...QK5.extend7);
  if(QK5.chapters)QK5.chapters.forEach(ch=>CH.push(ch));
}
if(window.QDAN&&QDAN.chapters){QDAN.chapters.forEach(c=>CH.push(c));}
/* Wave1 六世界重排:章节顺序=解锁顺序(关卡 key 按章 id 不受影响,老进度安全)。
   世界1=启蒙(双叫吃ch5移出) 世界2=吃子(ch7征子+ch5双叫吃+点心客厅) 世界3=死活
   世界4=对杀+手筋I(91-96) 世界5=布局+官子(101-105) 世界6=对局阶梯
   ch63(19路)按拍板移出主线→试炼区;71-84=产品二预告留尾部。列表里没有的 id 原序垫底。 */
(function(){
  var ORDER=[1,2,3,4,6, 7,5,21,22,23, 31,32,33,34,35,36, 41,42,43,91,92,93,94,95,96,
             51,52,53,54,101,102,103,104,105, 61,62, 63,71,72,73,74,75,82,83,84];
  var pos={};ORDER.forEach(function(id,i){pos[id]=i;});
  var orig={};CH.forEach(function(c,i){orig[c.id]=i;});   // 排序中不能用 indexOf(会抖)
  CH.sort(function(a,b){
    var pa=(a.id in pos)?pos[a.id]:1e3+orig[a.id], pb=(b.id in pos)?pos[b.id]:1e3+orig[b.id];
    return pa-pb;
  });
})();
if(window.QDEMOS){CH.forEach(c=>{if(QDEMOS[c.id])c.levels=[...QDEMOS[c.id],...c.levels];});}
const FLAT=[]; CH.forEach(ch=>ch.levels.forEach((lv,i)=>{lv.key="c"+ch.id+"l"+(i+1); lv.ch=ch; FLAT.push(lv);}));

/* ---------- 画板 ---------- */
const cv=$("bd"),cx=cv.getContext("2d");
let cur=null,B=null,marks=[],lastMove=null,busy=false,over=false,found=[],wrong=0,dblStep=0;
let pvp=false,turn=1,hist=[],rev=null,demoTok=null,demoDone=false;
let cssSize=0,pad=0,cell=0;
function layout(){
  const N=cur.size;
  cssSize=Math.max(260,Math.min(window.innerWidth-36,430));
  const dpr=window.devicePixelRatio||1;
  cv.style.width=cssSize+"px";cv.style.height=cssSize+"px";
  cv.width=cssSize*dpr;cv.height=cssSize*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
  cell=cssSize/(N+0.4); pad=(cssSize-cell*(N-1))/2; draw();
}
const px=i=>pad+i*cell;
function draw(){
  const N=cur.size;
  cx.fillStyle="#E9C37E";cx.fillRect(0,0,cssSize,cssSize);
  cx.strokeStyle="#8a6b3f";cx.lineWidth=1.5;
  for(let i=0;i<N;i++){
    cx.beginPath();cx.moveTo(px(0),px(i));cx.lineTo(px(N-1),px(i));cx.stroke();
    cx.beginPath();cx.moveTo(px(i),px(0));cx.lineTo(px(i),px(N-1));cx.stroke();}
  if(N===7){cx.fillStyle="#8a6b3f";cx.beginPath();cx.arc(px(3),px(3),4,0,7);cx.fill();}
  const R=cell*0.44;
  for(let c=0;c<N;c++)for(let r=0;r<N;r++){
    const v=B[c][r];if(!v)continue;
    const X=px(c),Y=px(r),gr=cx.createRadialGradient(X-R*.35,Y-R*.35,R*.15,X,Y,R);
    if(v===1){gr.addColorStop(0,"#666");gr.addColorStop(1,"#0a0a0a");}
    else{gr.addColorStop(0,"#fff");gr.addColorStop(1,"#cfcfcf");}
    cx.fillStyle=gr;cx.beginPath();cx.arc(X,Y,R,0,7);cx.fill();
    if(v===2){cx.strokeStyle="#aaa";cx.lineWidth=1;cx.stroke();}}
  for(const m of marks){
    const X=px(m.c),Y=px(m.r);
    if(m.t==="lib"){cx.fillStyle="#56A95C";cx.beginPath();cx.arc(X,Y,cell*.22,0,7);cx.fill();
      cx.fillStyle="#fff";cx.font="bold "+(cell*.26)+"px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText("气",X,Y);}
    else if(m.t==="hint"){cx.strokeStyle="#E8924A";cx.lineWidth=4;cx.setLineDash([6,5]);
      cx.beginPath();cx.arc(X,Y,cell*.38,0,7);cx.stroke();cx.setLineDash([]);
      cx.font=(cell*.5)+"px sans-serif";cx.textAlign="center";cx.fillText("👆",X+cell*.45,Y-cell*.35);}
    else if(m.t==="cand"){cx.strokeStyle="#5B8DD9";cx.lineWidth=4;cx.setLineDash([2,4]);
      cx.beginPath();cx.arc(X,Y,cell*.38,0,7);cx.stroke();cx.setLineDash([]);}
    else if(m.t==="warn"){cx.font=(cell*.55)+"px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText("⚡",X,Y-cell*.55);}
    else if(m.t==="house"){cx.font=(cell*.5)+"px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText("🏠",X,Y);}}
  if(lastMove){const[c,r,v]=lastMove;
    cx.strokeStyle=v===1?"#fff":"#333";cx.lineWidth=2.5;
    cx.beginPath();cx.arc(px(c),px(r),R*.45,0,7);cx.stroke();}
  /* 棋盘上的「气」是要学的字,照画;德/英模式在气泡里给译法 */
  const key=$("libKey");
  if(key){const on=LANG!=="zh"&&marks.some(m=>m.t==="lib");key.hidden=!on;if(on)key.textContent=t2("气（图例）");}
}

/* ---------- 声音 ---------- */
/* 配音红线:只播预生成的 mp3。没有 mp3 的句子一律静默(字幕照出、流程照走),
   不再回落浏览器机器朗读;选机器嗓音的函数和家长区的音色下拉也一并去掉。
   下面仅剩的 speechSynthesis.cancel() 只用来掐掉别处可能残留的机器音,不会出声。 */
let VOMAP=null,VOID=null,curAudio=null;
/* 语言：zh / en / de（localStorage 键 qz_lang，与 3D 版共用）。定语言和翻译都在 qz-lang.js。 */
let LANG=(window.QZLANG&&QZLANG.get())||LS.get("qz_lang")||"zh";
if(LANG!=="zh"&&LANG!=="en"&&LANG!=="de")LANG="zh";
/* 第一次点按之前 say() 直接丢弃。放声的「开锁」在 qz-audio.js(touchend / click,iPhone 认这两个) */
let audioUnlocked=false;
["pointerdown","keydown"].forEach(t=>window.addEventListener(t,()=>{audioUnlocked=true;},{capture:true,passive:true}));
function loadVO(j){if(!j||!j.lines)return;VOMAP={};VOID={};
  Object.entries(j.lines).forEach(([id,o])=>{VOID[id]=o;if(o.lang==="zh")VOMAP[o.text]=o;});}
if(window.VOICE_MANIFEST)loadVO(window.VOICE_MANIFEST);
else fetch("assets/voice/manifest.json").then(r=>r.ok?r.json():null).then(loadVO).catch(()=>{});
/* 全站共用一个声音元件(qz-audio.js),每句只换 src——iPhone 上新开的元件放不出声 */
function playVO(f){try{const src="assets/voice/"+f;
  if(window.QZA)curAudio=QZA.play(src);
  else{if(curAudio)curAudio.pause();curAudio=new Audio(src);curAudio.play().catch(()=>{});}
  try{speechSynthesis.cancel();}catch(e){}return true;}catch(e){return false;}}
/* 缺音频时静默:只停掉上一句(免得旧声音配新字幕),不出任何声音 */
function hush(){
  try{if(window.QZA)QZA.stop();else if(curAudio)curAudio.pause();}catch(e){}
  try{speechSynthesis.cancel();}catch(e){}}
/* 播放一条 manifest 行：非中文放 line.tr[LANG].file；没有这门语言的 mp3 就静默(德/英模式里绝不放中文配音) */
/* 文字三语:优先复用 manifest 里的 tr 译文(声画同源),短语和临时拼的句子走 QZ_T2 词典(qz-lang.js);找不到回落中文 */
function t2(x){
  if(LANG==="zh"||!x)return x;
  return window.QZLANG?QZLANG.t(x,LANG):x;
}
window.__t2=t2; /* qz-map 等外部渲染器共用 */
function playLine(line){
  if(!line)return false;
  if(LANG!=="zh"&&line.lang!==LANG){
    const tr=line.tr&&line.tr[LANG];
    if(tr&&tr.file&&playVO(tr.file))return true;
    hush();return true;
  }
  return line.file?playVO(line.file):false;
}
/* 合并态双声道互斥:开口前静掉 3D 世界的嘴,自己被打断由 __stop2D 提供 */
window.__stop2D=()=>{try{if(window.QZA)QZA.stop();else if(curAudio)curAudio.pause();}catch(e){}try{speechSynthesis.cancel();}catch(e){}};
function sayId(id){if(!soundOn||!audioUnlocked)return;
  /* 这三句表扬只录了中文;德/英模式换成清单里现成的德/英表扬那句 */
  if(LANG!=="zh"&&/^sys_praise\d$/.test(id)&&VOID&&VOID["sys_praise_"+LANG])id="sys_praise_"+LANG;
  if(VOID&&VOID[id]){window.__stop3D&&__stop3D();playLine(VOID[id]);}}
function say(t){if(!soundOn||!audioUnlocked)return;
  window.__stop3D&&__stop3D();
  if(VOMAP&&VOMAP[t]&&playLine(VOMAP[t]))return;
  hush();}
let actx=null;
function tone(seq){if(!soundOn)return;
  try{actx=actx||(window.QZA&&QZA.context())||new(window.AudioContext||window.webkitAudioContext)();let t=actx.currentTime;
    for(const[f,d]of seq){const o=actx.createOscillator(),g=actx.createGain();
      o.frequency.value=f;o.type="triangle";o.connect(g);g.connect(actx.destination);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.11,t+.025);
      g.gain.exponentialRampToValueAtTime(.001,t+d);
      o.start(t);o.stop(t+d);t+=d*.9;}}catch(e){}}
const sPlace=()=>tone([[440,.08]]),sCap=()=>tone([[660,.1],[880,.12]]),
      sWin=()=>tone([[523,.12],[659,.12],[784,.12],[1047,.25]]),sNo=()=>tone([[180,.18]]);
/* t 可以是一句,也可以是几段(按段翻译再拼起来;语音仍按中文原句找) */
let lastParts=[];
function renderMsg(){$("msg").textContent=lastParts.map(t2).join(LANG==="zh"?"　":" ");}
function msg(t,speak){
  lastParts=[].concat(t).filter(Boolean);lastMsg=lastParts.join("　");
  renderMsg();
  if(speak!==false)say(lastMsg);
}
function confetti(){
  // 樱花满屏(孩子的胜利礼)
  for(let i=0;i<34;i++){
    const s=document.createElement("span");
    const emoji=i%5===0;
    if(emoji){s.className="confetti";s.textContent="🌸";s.style.fontSize=(16+Math.random()*14)+"px";
      s.style.animation="petalFall "+(2.2+Math.random()*1.6)+"s linear forwards";}
    else{s.className="petal";
      const sc=.7+Math.random()*1.1;s.style.width=(14*sc)+"px";s.style.height=(10*sc)+"px";
      s.style.animationDuration=(2.2+Math.random()*1.8)+"s";}
    s.style.left=(Math.random()*98)+"vw";
    s.style.animationDelay=(Math.random()*.9)+"s";
    document.body.appendChild(s);
    setTimeout(()=>s.remove(),4600);
  }
}
const starCount=()=>Object.values(prog).filter(Boolean).length;
const refreshStars=()=>$("stars").textContent=starCount(); /* 星星图标由 CSS ::before 出(伪3D 物料) */
function saveWin(){prog[cur.key]=true;persistProg();refreshStars();}

/* ---------- 地图 ---------- */
/* 体验模式（家长区开关）：qz2_freeplay=1 时所有章节/关卡视为解锁，但不改 prog、不发星星 */
function freeplay(){return LS.get("qz2_freeplay")==="1"||/[?&]all=1/.test(location.search);}
function chapDone(i){return CH[i].levels.every(l=>prog[l.key]);}
/* 章节知识点对应的常见级位区间徽章 */
function chRank(id){
  if(id>=1&&id<=5)return"25K–22K 启蒙";
  if(id===6)return"22K–20K 实战";
  if(id===7)return"20K–18K";
  if(id>=21&&id<=23)return"18K–15K";
  if(id>=31&&id<=36)return"15K–12K";
  if(id>=41&&id<=43)return"12K–10K";
  if(id>=51&&id<=54)return"10K–8K";
  if(id>=61&&id<=63)return"阶梯·冲5K";
  if(id>=71&&id<=76)return"5K–1K 试炼";
  if(id>=81&&id<=84)return"1D–5D 试炼";
  return"";
}
let mapSel=-1; /* 用户点 chip 选中的章节；-1=自动跟随当前进度 */
let mapPicked=false; /* true=孩子/家长亲手点的章节;false=深链或自动,章节一过完就跳到下一章 */
function mapToast(t){
  t=t2(t);
  let d=$("mapToast");
  if(!d){d=document.createElement("div");d.id="mapToast";document.body.appendChild(d);}
  d.textContent=t;d.classList.add("on");
  clearTimeout(mapToast._t);mapToast._t=setTimeout(()=>d.classList.remove("on"),2200);
}
/* 现在该玩的那一关 = 第一个还没过的 */
const nowLevel=()=>FLAT.find(l=>!prog[l.key])||null;
/* 地图上显示哪一章:点过的章;否则当前章 */
function mapChapter(){
  const now=nowLevel(),curIdx=now?CH.indexOf(now.ch):CH.length-1;
  let sel=mapSel;
  if(sel<0||sel>=CH.length||!(freeplay()||chapUnlocked(sel)||chapDone(sel)))sel=curIdx;
  else if(!mapPicked&&chapDone(sel))sel=curIdx;   /* ?ch=1 指向学完的章时,停在该玩的那一关 */
  return{sel,curIdx,now};
}
/* 一章里要摆出来的关:过了的、现在这关、再露 1 个没开的;其余收起来记个数 */
function mapLevels(ch){
  const fp=freeplay(),now=nowLevel(),openIdx=now?FLAT.indexOf(now):FLAT.length;
  const list=[];let locked=0,hidden=0;
  ch.levels.forEach(lv=>{
    const done=!!prog[lv.key],lock=!fp&&!done&&FLAT.indexOf(lv)>openIdx;
    if(lock&&++locked>1){hidden++;return;}
    list.push({lv,done,lock,now:lv===now});
  });
  return{list,hidden};
}
function buildMap(){
  if(window.QZMAP){try{QZMAP.build();return;}catch(err){console.warn('QZMAP fallback',err);}}
  const m=$("map");m.innerHTML="";
  const fp=freeplay();
  const{sel,curIdx}=mapChapter();
  /* 当前章：完整卡片 + 📍 大头针(放最上面,进来就看见该玩的那一关) */
  const ch=CH[sel];
  const d=document.createElement("div");d.className="chap cur";d.style.borderColor=ch.color;
  const done=ch.levels.filter(l=>prog[l.key]).length;
  const ZIMG={1:"zone_gate",7:"zone_lounge",8:"zone_spring",10:"zone_temple"};
  const zi=ZIMG[ch.id]?`<img src="assets/v2/${ZIMG[ch.id]}.png" style="width:100%;height:88px;object-fit:cover;border-radius:14px;margin-bottom:8px" onerror="this.remove()">`:"";
  const rk=chRank(ch.id);
  d.innerHTML=`<span class="pin">📍</span>`+zi+`<h2>${ch.emo} ${t2(ch.name)}${rk?`<span class="rankb">${t2(rk)}</span>`:""}<span class="cnt">⭐${done}/${ch.levels.length}</span></h2>`;
  const ns=document.createElement("div");ns.className="nodes";
  const{list,hidden}=mapLevels(ch);
  list.forEach(({lv,done,lock,now})=>{
    const n=document.createElement("div");
    n.className="node"+(lock?" lock":"")+(done?" done":"")+(now?" now":"");
    n.dataset.k=lv.key;
    if(!lock)n.style.background=ch.color;
    n.innerHTML=`<span class="ic">${lock?"🔒":lv.ic}</span><span class="nm">${t2(lv.name)}</span>`;
    n.onclick=()=>{if(lock){mapToast("先通过前面的关卡哦！");msg("先通过前面的关卡哦！",false);say("先通过前面的关卡哦");return;}start(lv);};
    ns.appendChild(n);
  });
  if(list.some(x=>x.now)){const br=document.createElement("i");br.className="brk";ns.appendChild(br);} /* 当前关单独占一行 */
  if(hidden){const x=document.createElement("div");x.className="nmore";x.textContent="+"+hidden;x.title=t2("还有 "+hidden+" 关");ns.appendChild(x);}
  d.appendChild(ns);m.appendChild(d);
  /* 章节 chips：过了的、当前章、再露 1 个没开的;其余收成一个「🔒 +N」 */
  const chips=document.createElement("div");chips.id="chips";
  const nextLock=CH.findIndex((c,i)=>i>curIdx&&!(fp||chapUnlocked(i)||chapDone(i)));
  let hiddenCh=0;
  CH.forEach((ch,i)=>{
    const unlocked=fp||chapUnlocked(i)||chapDone(i);
    if(!unlocked&&i!==nextLock){hiddenCh++;return;}
    const cd=chapDone(i);
    const chip=document.createElement("button");
    chip.className="chip"+(i===sel?" cur":"")+(unlocked?"":" lock")+(cd?" done":"");
    chip.title=t2(ch.name);
    const nm=t2((ch.name.split("·")[0]||"").trim());
    const rk=chRank(ch.id);
    const badge=rk&&unlocked?`<span class="rankb">${t2(rk)}</span>`:"";
    chip.innerHTML=(unlocked?(cd?`<span>${ch.emo}⭐</span>`:`<span>${ch.emo}${nm}</span>`):`<span>🔒</span>`)+badge;
    if(unlocked)chip.style.borderColor=ch.color;
    chip.onclick=()=>{
      if(!unlocked){mapToast("先通过前面的章节哦");say("先通过前面的章节哦");return;}
      mapSel=i;mapPicked=true;buildMap();mapTop();
    };
    chips.appendChild(chip);
  });
  if(hiddenCh){
    const more=document.createElement("button");more.className="chip lock chipmore";more.textContent="🔒 +"+hiddenCh;
    more.onclick=()=>{mapToast("先通过前面的章节哦");say("先通过前面的章节哦");};
    chips.appendChild(more);
  }
  m.appendChild(chips);
  /* 晋升路线(给家长看的,放下面):25K→10K→5K 实线（按整章通关比例填充），之后灰色虚段=未来内容 */
  const doneN=CH.reduce((a,c,i)=>a+(chapDone(i)?1:0),0);
  const f=CH.length?doneN/CH.length:0;
  const f1=Math.round(Math.min(1,f*2)*100),f2=Math.round(Math.max(0,Math.min(1,(f-.5)*2))*100);
  const rb=document.createElement("div");rb.id="rankbar";
  rb.innerHTML=`<div class="rkline">
    <span class="rk">25K</span><span class="rl"><i style="width:${f1}%"></i></span>
    <span class="rk">10K</span><span class="rl"><i style="width:${f2}%"></i></span>
    <span class="rk">5K</span><span class="rl dash"></span>
    <span class="rk dim">1K</span><span class="rl dash"></span>
    <span class="rk dim">1D</span><span class="rl dash"></span>
    <span class="rk dim">5D</span><span class="rkfuture">${t2("未来内容")}</span>
  </div>`;
  m.appendChild(rb);
  /* 底部小字说明 */
  const note=document.createElement("div");note.id="rankNote";
  note.textContent=t2("级位徽章 = 本章知识点常见对应区间；真实棋力需要题量 + 真人对局，通关 ≠ 达标");
  m.appendChild(note);
}
/* 回到地图顶上:当前关的卡片就在最上面 */
function mapTop(){
  const q=document.getElementById("qzApp");if(q)q.scrollTop=0;
  try{window.scrollTo(0,0);}catch(e){}
}
function show(s){
  /* 合并态:回"世界"=收起课程浮层回 3D(2D 广场/内部不再出现) */
  if(window.QZ_EMBED&&(s==="world"||s==="inside")){
    stopWorld();
    if(demoTok)demoTok.dead=true;
    window.__stop2D&&__stop2D();
    if(window.QZ_HOST)QZ_HOST.hide();
    return;
  }
  ["world","inside","map","game"].forEach(id=>$(id).classList.toggle("on",s===id));
  $("backBtn").style.visibility=s==="game"?"visible":"hidden";
  $("backBtn").toggleAttribute("data-off",s!=="game"); /* 手机窄屏:用不上时连位置也让出来 */
  /* 3D 课堂里左上角已有「回大路」,不再放第二个回世界的钮 */
  $("worldBtn").style.display=(s==="map"&&!window.QZ_EMBED)?"inline-block":"none";
  if(s==="world")startWorld();
  else if(s==="inside")startAmbient();
  else stopWorld();
  if(s==="map"){buildMap();mapTop();}
}

/* ---------- 按钮区 ---------- */
function buttons(list){
  const b=$("btns");b.innerHTML="";
  for(const[txt,cls,fn]of list){const x=document.createElement("button");
    // 同一窑美学:按钮文字剥离前置 emoji(按钮文字不进语音,安全)
    x.className="big "+cls;x.dataset.zh=txt.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/,"");x.textContent=t2(x.dataset.zh);x.onclick=fn;b.appendChild(x);}
}
function stdButtons(){
  const a=[["💡 提示","alt",doHint],["🔄 重来","gray",()=>start(cur)]];
  if(cur.t==="play"){
    a.splice(1,0,[pvp?"👪 对手：家人":"🐰 对手：糯糯","blue",()=>{pvp=!pvp;start(cur);}]);
    if((cur.play||{}).goal==="score")a.push(["🙅 停一手","alt",doPass]);
    a.push(["📖 复盘","blue",openReview]);
  }
  buttons(a);
}
/* 去下一关:先掐掉还在念的夸奖,再开新关 */
function goNext(i){window.__stop2D&&__stop2D();window.__stop3D&&__stop3D();start(FLAT[i+1]);}
function winButtons(lost){
  const a=[];
  const i=FLAT.indexOf(cur);
  /* 赢了:「下一关」排第一、最醒目;输了:照旧先复盘/再玩,「下一关」不抢眼 */
  if(!lost&&i<FLAT.length-1)a.push(["➡ 下一关","next",()=>goNext(i)]);
  if(lost&&cur.t==="play"&&hist.length)a.push(["📖 复盘","blue",openReview]);
  a.push(["🔄 再玩一次","gray",()=>start(cur)]);
  if(lost&&i<FLAT.length-1)a.push(["➡ 下一关","",()=>goNext(i)]);
  if(!lost&&cur.t==="play"&&hist.length)a.push(["📖 复盘","blue",openReview]);
  if(rompOffer)a.push(["🫧 出去撒欢！","goldbtn",()=>{
    if(window.QZ_EMBED&&window.QZ_HOST&&QZ_HOST.romp)QZ_HOST.romp(cur.key);
    else location.href="world3d.html?romp=1&back="+encodeURIComponent(cur.key);}]);
  buttons(a);
}

/* ---------- 开始关卡 ---------- */
function start(lv){
  if(demoTok)demoTok.dead=true;
  seqNo++;usedHint=false;rompOffer=false;lastLost=false;sessSave(sessGet());
  cur=lv;const N=lv.size;
  mapSel=CH.indexOf(lv.ch);mapPicked=chapDone(mapSel);   /* 回地图时停在这一章;重玩学完的章就留在那 */
  refreshStars();
  B=Array.from({length:N},()=>Array(N).fill(0));
  (lv.stones||[]).forEach(([c,r,v])=>B[c][r]=v);
  marks=[];lastMove=null;busy=false;over=false;found=[];wrong=0;dblStep=0;turn=1;hist=[];rev=null;demoDone=false;koPt=null;passCnt=0;capMe=0;capAI=0;
  show("game");layout();
  if(lv.t==="demo"){
    buttons([["🔁 再看一遍","alt",()=>start(lv)],["✅ 我学会啦","",async()=>{
      const i=FLAT.indexOf(cur),mySeq=seqNo;
      if(demoTok)demoTok.dead=true;
      if(!prog[cur.key]){saveWin();}
      confetti();sWin();
      /* 马上给「下一关」:夸奖照念,念完自己走;不想听就点 */
      const go=()=>{if(seqNo!==mySeq||lessonAway())return;if(i<FLAT.length-1)goNext(i);else show("map");};
      buttons([["➡ 下一关","next",go]]);
      sayId("dm_learn1");
      await wait(1400);if(seqNo!==mySeq)return;
      await waitSpeech(6000);
      go();}]]);
    demoTok={dead:false};runDemo(lv.script,demoTok);return;
  }
  stdButtons();
  if(lv.guided){
    const g=lv.t==="esc"?lv.best:lv.t==="connect"?lv.best:lv.t==="dbl"?lv.hit:(lv.targets?lv.targets[0]:lv.target);
    if(g)marks=[{c:g[0],r:g[1],t:"hint"}];
  }
  if(lv.t==="choice"||lv.t==="noentry"){
    const cs=lv.t==="choice"?lv.cands.map(x=>x.pt):lv.cands;
    cs.forEach(p=>marks.push({c:p[0],r:p[1],t:"cand"}));
  }
  draw();
  msg(lv.t==="play"&&pvp?"和家里人下吃子棋！黑棋先下，谁先吃掉对方一颗棋子谁就赢！":lv.intro);
}

/* ---------- 演示模式 ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let seqNo=0,usedHint=false,rompOffer=false,lastLost=false;
function sessGet(){
  let s=LS.obj("qz2_sess")||{};
  if(!s.last||Date.now()-s.last>1800000)s={wins:0,t0:Date.now()};
  if(!s.t0)s.t0=Date.now();
  return s;
}
function sessSave(s){s.last=Date.now();try{localStorage.setItem("qz2_sess",JSON.stringify(s));}catch(e){}}
function sessWin(){
  const s=sessGet();
  s.wins=(s.wins||0)+1;
  sessSave(s);
  return s.wins;
}
function moonDue(){
  const s=sessGet();
  const played=Date.now()-(s.t0||Date.now());
  if(played<20*60000)return false;
  if(s.moonAt&&Date.now()-s.moonAt<8*60000)return false;
  return true;
}
function moonMark(){const s=sessGet();s.moonAt=Date.now();sessSave(s);}
function praiseState(){
  const st=LS.obj("qz2_praise")||{recent:[],streak:0};
  if(!Array.isArray(st.recent))st.recent=[];
  if(typeof st.streak!=="number"||!isFinite(st.streak))st.streak=0;
  return st;}
function savePraise(st){try{localStorage.setItem("qz2_praise",JSON.stringify(st));}catch(e){}}
/* 课堂已经收起来(回大路/回地图):后面排着队的话和动作都别再放了 */
const lessonAway=()=>!$("game").classList.contains("on")||!!(window.QZ_EMBED&&$("qzApp")&&!$("qzApp").classList.contains("on"));
async function waitSpeech(cap){
  const t0=performance.now();
  while(performance.now()-t0<(cap||9000)){
    let talking=false;
    try{talking=!!(curAudio&&!curAudio.paused&&!curAudio.ended);}catch(e){}
    if(!talking)return;
    await wait(150);
  }
}
async function runDemo(script,tok){
  msg("看好啦！",false);
  for(const st of script){
    if(tok.dead)return;
    const[op,...a]=st;
    if(op==="say"){msg(a[0]);await wait((a[1]||2000)*1.45);await waitSpeech();if(tok.dead)return;}
    else if(op==="place"){B[a[0]][a[1]]=a[2];lastMove=[a[0],a[1],a[2]];sPlace();draw();await wait((a[3]||700)*1.4);}
    else if(op==="libs"){const g=groupLibs(B,a[0],a[1]);
      marks=[...g.libs].map(k=>{const[x,y]=k2p(k);return{c:x,r:y,t:"lib"};});draw();
      if(a[2])msg(a[2]);await wait((a[3]||2000)*1.45);await waitSpeech();if(tok.dead)return;}
    else if(op==="clear"){marks=[];draw();}
    else if(op==="warn"){marks=[{c:a[0],r:a[1],t:"warn"}];draw();await wait((a[2]||400)*1.5);}
    else if(op==="warn2"){marks.push({c:a[0],r:a[1],t:"warn"});draw();await wait(400);}
    else if(op==="house"){marks=[{c:a[0],r:a[1],t:"house"}];draw();await wait((a[2]||400)*1.5);}
    else if(op==="house2"){marks.push({c:a[0],r:a[1],t:"house"});draw();await wait(400);}
    else if(op==="cap"){const g=groupLibs(B,a[0],a[1]);g.stones.forEach(([x,y])=>B[x][y]=0);
      marks=[];sCap();draw();await wait(700);}
  }
  if(!tok.dead){demoDone=true;msg("看明白了吗？点『我学会啦』，自己试试！");}
}

/* ---------- 胜负反馈 ---------- */
const EPMAP={1:"1–5",2:"6–10",3:"11–15",4:"16–20",5:"21–25",6:"26–30"};
const sStar=()=>tone([[660,.09],[880,.09],[1320,.18]]);
const PRAISE={
  persist:["pr_retry1","pr_retry2"],
  hint:["pr_hint1"],
  brave:["pr_brave1","pr_boss1"],
  mixed:["sys_praise1","sys_praise2","sys_praise3","pr_first1","pr_slow1","pr_prog1","pr_calm1"]
};
function pickPraise(firstClear){
  const st=praiseState();
  if(firstClear&&wrong===0&&!usedHint)st.streak=(st.streak||0)+1;else st.streak=0;
  let id=null,pool=null;
  if(st.streak===3)id="pr_streak3";
  else if(wrong>0)pool=PRAISE.persist;
  else if(usedHint)pool=PRAISE.hint;
  else if(firstClear&&(cur.ic==="🏅"||cur.ic==="👑"||cur.t==="play"))pool=PRAISE.brave;
  else if(firstClear&&Math.random()<.35)pool=PRAISE.mixed;
  if(!id&&pool){
    const cand=pool.filter(x=>!(st.recent||[]).includes(x));
    const use=cand.length?cand:pool;
    id=use[Math.floor(Math.random()*use.length)];
  }
  if(id)st.recent=[...(st.recent||[]),id].slice(-3);
  savePraise(st);
  return id;
}
function starFly(){
  try{
    const c=cv.getBoundingClientRect(),t=$("stars").getBoundingClientRect();
    const el=document.createElement("div");el.className="starfly";el.textContent="⭐";
    el.style.left=(c.left+c.width/2-17)+"px";el.style.top=(c.top+c.height/2-17)+"px";
    document.body.appendChild(el);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      el.style.transform="translate("+(t.left+t.width/2-(c.left+c.width/2))+"px,"+(t.top+t.height/2-(c.top+c.height/2))+"px) scale(.45)";
      el.style.opacity=".85";
    }));
    setTimeout(()=>{el.remove();refreshStars();
      const st=$("stars");st.classList.add("starpulse");setTimeout(()=>st.classList.remove("starpulse"),750);},680);
  }catch(e){refreshStars();}
}
function win(text,vo){winSequence(text,vo);}
async function winSequence(text,vo){
  over=true;
  const mySeq=seqNo,myKey=cur.key;
  const dead=()=>seqNo!==mySeq||!over||!cur||cur.key!==myKey||!!rev||lessonAway();   /* 复盘开着也别再插话 */
  const firstClear=!prog[cur.key];
  if(firstClear){prog[cur.key]=true;persistProg();}
  let bonus=null;
  if(firstClear&&cur.ch&&EPMAP[cur.ch.id]&&cur.ch.levels.every(l=>prog[l.key]))
    bonus="🎬 整章通关！今晚的奖励：看《小喵小汪学围棋》第 "+EPMAP[cur.ch.id]+" 集！";
  /* 按钮马上给:夸奖照念,不想听的直接点「下一关」过去 */
  const wins=(!pvp&&!freeplay())?sessWin():0;
  const moon=(!pvp&&!freeplay())&&moonDue();
  rompOffer=!moon&&wins>0&&wins%3===0;
  winButtons();
  if(moon){
    const x=document.createElement("button");
    x.className="big goldbtn";x.dataset.zh="今天到这里";x.textContent=t2(x.dataset.zh);
    x.onclick=async()=>{sayId("mn_bye1");$("btns").innerHTML="";await wait(1500);show("world");};
    $("btns").appendChild(x);
  }
  $("btns").style.opacity="";
  msg(bonus?[].concat(text,bonus):text,false);
  sWin();
  cv.classList.add("winpulse");setTimeout(()=>{try{cv.classList.remove("winpulse");}catch(e){}},950);
  await wait(450);if(dead())return;
  confetti();
  await wait(250);if(dead())return;
  const pr=firstClear?pickPraise(firstClear):null;
  if(pr){sayId(pr);await wait(300);await waitSpeech(4500);if(dead())return;await wait(220);}
  say(vo||[].concat(text).join("　"));
  await wait(400);await waitSpeech(9000);if(dead())return;
  await wait(200);if(dead())return;
  if(firstClear){sStar();starFly();await wait(700);if(dead())return;}
  else refreshStars();
  if(bonus){
    if(soundOn)say(bonus);
    confetti();
    await wait(300);await waitSpeech(9000);if(dead())return;
  }
  if(moon){
    await wait(350);
    if(!dead()){
      moonMark();
      msg("今天下了好多棋，眼睛想休息啦。今天拿到 "+starCount()+" 颗星！",false);
      sayId("mn_time1");
    }
  }else if(rompOffer){await wait(350);if(!dead())sayId("rp_go1");}
}
function delayedButtons(ms){
  const mySeq=seqNo,myKey=cur?cur.key:null;
  const bb=$("btns");bb.innerHTML="";bb.style.opacity="0";
  setTimeout(()=>{
    if(seqNo!==mySeq||!cur||cur.key!==myKey)return;
    lastLost=true;winButtons(true);bb.style.opacity="";
  },ms);
}
function fail(text){sNo();msg(text);cv.classList.add("shake");setTimeout(()=>cv.classList.remove("shake"),350);}

/* ---------- 提示：位置 + 理由 ---------- */
function doHint(){
  if(!cur||over)return;
  usedHint=true;
  if(cur.t==="lib"){msg(cur.hintText||"气就在棋子的上、下、左、右的空路口！都点一遍！");return;}
  if(cur.t==="pick"){msg(cur.hintText||"数一数每块棋的气，气最少的那块最危险！");return;}
  if(cur.t==="point"||cur.t==="connect"){const p=cur.t==="point"?(cur.targets?cur.targets[0]:cur.target):cur.best;
    marks=[{c:p[0],r:p[1],t:"hint"}];draw();msg("下在橙色圈圈！"+cur.why);return;}
  if(cur.t==="esc"){marks=[{c:cur.best[0],r:cur.best[1],t:"hint"}];draw();msg("往橙色圈圈逃！"+cur.why);return;}
  if(cur.t==="dbl"){const p=dblStep===0?cur.hit:findCapture(B,1);
    if(p){marks=[{c:p[0],r:p[1],t:"hint"}];draw();}
    msg("下在橙色圈圈！"+(dblStep===0?cur.why:cur.why2));return;}
  if(cur.t==="noentry"){msg("找找哪个点四面都被白棋包围——下进去一口气都没有的，就是禁入点！");return;}
  if(cur.t==="choice"){msg(cur.hintText||"先看看自己有没有棋子只剩一口气——记住：先救命，再抢地盘！");return;}
  if(cur.t==="play"){const h=suggest(B);
    if(h){marks=[{c:h.pt[0],r:h.pt[1],t:"hint"}];draw();msg("下在橙色圈圈！"+h.why,false);say(h.why);}
    else msg("挨着自己的棋下，往气多的地方走！");return;}
}
function findCapture(g,color){
  const N=g.length;
  for(let c=0;c<N;c++)for(let r=0;r<N;r++){const t=tryPlace(g,c,r,color);
    if(t.ok&&t.captured.length>0)return[c,r];}
  return null;
}
function suggest(g){
  // 极小极大搜索提示:保证跟着提示走是全局好棋(用户反馈:旧口诀提示会送死)
  const N=g.length,DEPTH=N<=7?4:N<=9?3:2,WIN=100000;
  function candidates(gg,color){
    const opp=3-color,set=new Map();
    const addPt=(c,r,pri)=>{const k=c+","+r;
      if(gg[c][r]!==0)return;
      if(!set.has(k)||set.get(k).pri<pri)set.set(k,{c,r,pri});};
    for(const q of groupsOf(gg,opp)){
      if(q.libs.size<=2)for(const k of q.libs){const[c,r]=k2p(k);addPt(c,r,q.libs.size===1?9:6);}
    }
    for(const q of groupsOf(gg,color)){
      if(q.libs.size<=2)for(const k of q.libs){const[c,r]=k2p(k);addPt(c,r,q.libs.size===1?8:5);}
    }
    for(let c=0;c<N;c++)for(let r=0;r<N;r++)if(gg[c][r]!==0)
      for(const[a,b]of nbrs(c,r,N))addPt(a,b,2);
    const mid=(N-1)/2;
    addPt(Math.floor(mid),Math.floor(mid),1);
    addPt(Math.floor(mid)-1,Math.floor(mid),1);addPt(Math.floor(mid),Math.floor(mid)-1,1);
    return[...set.values()].sort((a,b)=>b.pri-a.pri).slice(0,14);
  }
  function evalBoard(gg,color){
    let sc=0;
    for(const q of groupsOf(gg,color)){
      sc+=Math.min(q.libs.size,4)*2+q.stones.length;
      if(q.libs.size===1)sc-=30;
    }
    for(const q of groupsOf(gg,3-color)){
      sc-=Math.min(q.libs.size,4)*2+q.stones.length;
      if(q.libs.size===1)sc+=26;
    }
    return sc;
  }
  function negamax(gg,color,depth){
    const cands=candidates(gg,color);
    let best=-Infinity,bp=null;
    for(const m of cands){
      const t=tryPlace(gg,m.c,m.r,color);
      if(!t.ok)continue;
      let v;
      if(t.captured.length>0)v=WIN-(DEPTH-depth)*10+t.captured.length;
      else if(groupLibs(t.g2,m.c,m.r).libs.size<2&&cands.length>2)continue;
      else if(depth<=1)v=evalBoard(t.g2,color);
      else{const r=negamax(t.g2,3-color,depth-1);v=-(r?r.v:evalBoard(t.g2,3-color));}
      if(v>best){best=v;bp=[m.c,m.r];}
    }
    return bp?{v:best,pt:bp}:null;
  }
  const r=negamax(g,1,DEPTH);
  if(!r)return null;
  const[c,rr]=r.pt;
  const t=tryPlace(g,c,rr,1);
  let why="第四步诀：占中间，挨着自己的棋，气多的地方最安全";
  if(t.captured&&t.captured.length>0)why="第二步诀：白棋只剩一口气！堵住这里，马上吃掉它！";
  else{
    const wasAtari=groupsOf(g,1).some(q=>q.libs.size===1&&q.libs.has(c+","+rr));
    const dbl=groupsOf(t.g2,2).filter(x=>x.libs.size===1).length;
    if(wasAtari)why="第一步诀：你的棋只剩一口气啦！从这里逃，气就变多了";
    else if(dbl>=2)why="第三步诀：魔法点！下这里同时打吃两块白棋，它救不过来！";
    else if(dbl===1)why="追击！下这里白棋就只剩一口气，它得赶紧逃";
  }
  return{pt:[c,rr],why};
}

/* ---------- AI ---------- */
function aiMove(g,prof){
  const N=g.length,legal=[],scoreMode=cur&&cur.play&&cur.play.goal==="score";
  for(let c=0;c<N;c++)for(let r=0;r<N;r++){
    if(koPt&&c===koPt[0]&&r===koPt[1])continue;
    const t=tryPlace(g,c,r,2);if(!t.ok)continue;
    if(scoreMode&&t.captured.length===0&&nbrs(c,r,N).every(([a,b])=>g[a][b]===2))continue;
    legal.push({c,r,t});
  }
  if(!legal.length)return null;
  const caps=legal.filter(m=>m.t.captured.length>0);
  if(scoreMode&&passCnt>=1&&!caps.length&&!groupsOf(g,2).some(x=>x.libs.size===1))return null;
  if(caps.length&&Math.random()<prof.capP)return[caps[0].c,caps[0].r];
  for(const gr of groupsOf(g,2))if(gr.libs.size===1){
    const[lc,lr]=k2p([...gr.libs][0]);const t=tryPlace(g,lc,lr,2);
    if(t.ok&&groupLibs(t.g2,lc,lr).libs.size>=2)return[lc,lr];}
  if(Math.random()<prof.rand){const m=legal[Math.floor(Math.random()*legal.length)];return[m.c,m.r];}
  const ataris=legal.filter(m=>{
    if(groupLibs(m.t.g2,m.c,m.r).libs.size<2)return false;
    return groupsOf(m.t.g2,1).some(x=>x.libs.size===1);});
  if(ataris.length&&Math.random()<prof.atariP){const m=ataris[Math.floor(Math.random()*ataris.length)];return[m.c,m.r];}
  let best=null,bs=-99;
  for(const m of legal){
    const my=groupLibs(m.t.g2,m.c,m.r).libs.size;
    if(my<2&&legal.length>3)continue;
    let adj=0,adjB=0;
    for(const[nx,ny]of nbrs(m.c,m.r,N)){if(g[nx][ny]!==0)adj++;if(g[nx][ny]===1)adjB++;}
    const ctr=-(Math.abs(m.c-(N-1)/2)+Math.abs(m.r-(N-1)/2))*.3;
    const sc=my*.8+adjB*1.2+adj*.3+ctr+Math.random()*1.5;
    if(sc>bs){bs=sc;best=m;}}
  return best?[best.c,best.r]:[legal[0].c,legal[0].r];
}

/* ---------- 复盘 ---------- */
function note(g,c,r,color,res){
  if(color===2){
    if(res.captured.length>0)return"💔 白棋提子，对局结束。被吃的原因看上一条 ⚠️";
    if(groupsOf(res.g2,1).some(x=>x.libs.size===1))return"❗ 白棋打吃你了！下一手要逃命或反击";
    return"";
  }
  if(res.captured.length>0)return"🎉 吃子！这就是胜负手，干得漂亮！";
  if(groupsOf(res.g2,2).filter(x=>x.libs.size===1).length>=2)return"👍 双叫吃！魔法点，白棋只能救一边";
  const wasAtari=groupsOf(g,1).some(x=>x.libs.size===1);
  const nowAtari=groupsOf(res.g2,1).some(x=>x.libs.size===1);
  if(wasAtari&&!nowAtari)return"💪 及时逃命，好棋（第一步诀）";
  if(wasAtari&&nowAtari)return"⚠️ 你有棋子只剩一口气，这步没去救它！";
  const cap=findCapture(g,1);
  if(cap)return"💡 其实这步可以直接吃白棋（第 "+(cap[0]+1)+" 列第 "+(cap[1]+1)+" 行）";
  if(groupLibs(res.g2,c,r).libs.size===1)return"⚠️ 下完自己只剩一口气，危险！";
  return"";
}
function openReview(){
  if(busy){msg("糯糯正在想棋，等它下完再复盘哦！");return;}
  if(!hist.length){msg("还没下棋呢！先下几手，才有可以复盘的棋谱呀！");return;}
  rev={idx:0};
  window.__stop2D&&__stop2D();refreshStars();
  drawRev();
  buttons([["◀ 上一手","gray",()=>{if(rev.idx>0){rev.idx--;drawRev();}}],
           ["下一手 ▶","blue",()=>{if(rev.idx<hist.length-1){rev.idx++;drawRev();}}],
           ["↩ 退出复盘","alt",()=>{rev=null;
             if(over)winButtons(lastLost);else stdButtons();
             B=hist[hist.length-1].board.map(x=>x.slice());lastMove=null;draw();
             msg(over?"复盘结束！每盘棋看一遍自己的⚠️，进步飞快！":"回到对局，该你下啦！");}]]);
  say("复盘时间！我们一手一手看");
}
function drawRev(){
  const h=hist[rev.idx];
  B=h.board.map(x=>x.slice());lastMove=[h.c,h.r,h.col];marks=[];draw();
  const who=h.col===1?"你":"熊猫";
  msg(["第 "+(rev.idx+1)+"/"+hist.length+" 手 · "+who+"下在这里",h.note||"平稳的一手"],false);
  if(h.note)say(h.note);
}

/* ---------- 点击处理 ---------- */
function handle(c,r){
  if(busy||over||rev)return;
  if(cur.t==="demo")return;
  const N=cur.size;
  if(c<0||r<0||c>=N||r>=N)return;

  if(cur.t==="lib"){
    const libs=groupLibs(B,cur.origin[0],cur.origin[1]).libs,k=c+","+r;
    if(libs.has(k)){
      if(!found.includes(k)){found.push(k);sCap();
        marks=found.map(x=>{const[a,b]=k2p(x);return{c:a,r:b,t:"lib"};});draw();
        if(found.length===libs.size)win(cur.winText||("太棒了！"+libs.size+" 口气全找到！"+cur.why+"！⭐"));
        else msg("找到一口气！还差 "+(libs.size-found.length)+" 口！");}}
    else if(B[c][r]!==0)fail("这是棋子本身，气在它旁边的空路口！");
    else fail("这里不挨着那颗棋子，看看它的上下左右！");
    return;
  }
  if(cur.t==="pick"){
    if(B[c][r]!==cur.pickColor){fail(B[c][r]===0?"要点棋子哦！":"点错颜色啦，再看看题目！");return;}
    const ans=groupLibs(B,cur.answer[0],cur.answer[1]).stones.map(p=>p.join(","));
    if(ans.includes(c+","+r)){
      marks=[...groupLibs(B,cur.answer[0],cur.answer[1]).libs].map(k=>{const[a,b]=k2p(k);return{c:a,r:b,t:"lib"};});
      draw();win(cur.winText||("答对啦！"+cur.why+"！⭐"));
    }else{
      const g=groupLibs(B,c,r);
      marks=[...g.libs].map(k=>{const[a,b]=k2p(k);return{c:a,r:b,t:"lib"};});draw();
      fail("你点的这块有 "+g.libs.size+" 口气，还不是最危险的，再找找！");
      {const _lv=cur;setTimeout(()=>{if(cur!==_lv)return;marks=[];draw();},1500);}
    }
    return;
  }
  if(cur.t==="point"){
    if(B[c][r]!==0){fail("这里已经有棋子啦！");return;}
    const res=tryPlace(B,c,r,1);
    const tl=cur.targets||[cur.target];
    if(res.ok&&tl.some(pp=>pp[0]===c&&pp[1]===r)){
      B=res.g2;lastMove=[c,r,1];marks=[];sPlace();draw();
      if(res.captured.length>0){const _lv=cur;setTimeout(()=>{if(cur!==_lv)return;sCap();draw();win("吃掉啦！"+cur.why+"！⭐");},220);}
      else win("好棋！"+cur.why+"！⭐");
    }else{
      wrong++;
      if(wrong>=2){const hp=cur.targets?cur.targets[0]:cur.target;marks=[{c:hp[0],r:hp[1],t:"hint"}];draw();
        fail("看橙色圈圈——"+cur.why);}
      else fail("再想想！点『提示』糯糯告诉你位置和原因。");
    }
    return;
  }
  if(cur.t==="esc"||cur.t==="connect"){
    if(B[c][r]!==0){fail("这里已经有棋子啦！");return;}
    const res=tryPlace(B,c,r,1);
    if(!res.ok){fail("这里不能下哦！");return;}
    const hero=cur.t==="esc"?cur.hero:cur.heroes[0];
    const g=groupLibs(res.g2,hero[0],hero[1]);
    let okMove=g.libs.size>=2;
    if(cur.t==="connect"&&okMove)
      okMove=g.stones.some(p=>p[0]===cur.heroes[1][0]&&p[1]===cur.heroes[1][1]);
    if(okMove){B=res.g2;lastMove=[c,r,1];marks=[];sPlace();draw();
      win((cur.t==="connect"?"连上啦！":"得救啦！")+"现在有 "+g.libs.size+" 口气，安全了！"+cur.why+"！⭐");
    }else{
      wrong++;
      if(wrong>=2){marks=[{c:cur.best[0],r:cur.best[1],t:"hint"}];draw();}
      fail("哎呀，小黑还是只剩一口气！"+cur.why);
    }
    return;
  }
  if(cur.t==="choice"){
    const hit=cur.cands.find(x=>x.pt[0]===c&&x.pt[1]===r);
    if(!hit){fail("点闪光的两个点中的一个哦！");return;}
    if(hit.ok){const res=tryPlace(B,c,r,1);B=res.g2;lastMove=[c,r,1];marks=[];sPlace();draw();
      win(hit.why+"！⭐");}
    else fail(hit.why);
    return;
  }
  if(cur.t==="noentry"){
    const isCand=cur.cands.some(p=>p[0]===c&&p[1]===r);
    if(!isCand){fail("点闪光的点哦！");return;}
    if(c===cur.answer[0]&&r===cur.answer[1]){
      marks=[];draw();win("找到了！"+cur.why+"！⭐");
    }else{
      const res=tryPlace(B,c,r,1);
      if(res.ok){const g=groupLibs(res.g2,c,r);
        fail("这里可以下呀——你看它有 "+g.libs.size+" 口气。要找的是一口气都没有的禁入点！");}
      return;
    }
    return;
  }
  if(cur.t==="dbl"){
    if(B[c][r]!==0){fail("这里已经有棋子啦！");return;}
    if(dblStep===0){
      if(c===cur.hit[0]&&r===cur.hit[1]){
        const res=tryPlace(B,c,r,1);B=res.g2;lastMove=[c,r,1];marks=[];sPlace();draw();
        busy=true;msg(cur.m1||"双叫吃！两块白棋同时只剩一口气！白棋慌了……");
        const _lv=cur;
        setTimeout(()=>{
          if(cur!==_lv)return;
          const rr=tryPlace(B,cur.resp[0],cur.resp[1],2);
          if(rr.ok)B=rr.g2;lastMove=[cur.resp[0],cur.resp[1],2];sPlace();draw();
          busy=false;dblStep=1;
          msg((cur.m2||"白棋只救了一块！")+cur.why2);
        },1700);
      }else{
        wrong++;
        if(wrong>=2){marks=[{c:cur.hit[0],r:cur.hit[1],t:"hint"}];draw();}
        fail("再找找——要一颗棋子同时打吃两块白棋！"+(wrong>=2?cur.why:""));
      }
    }else{
      const res=tryPlace(B,c,r,1);
      if(res.ok&&res.captured.length>0){
        B=res.g2;lastMove=[c,r,1];sPlace();draw();
        {const _lv=cur;setTimeout(()=>{if(cur!==_lv)return;sCap();draw();win("提子！双叫吃成功——这就是吃子棋最厉害的魔法！⭐");},220);}
      }else fail("被打吃的那块白棋只剩一口气，堵住它最后的气！");
    }
    return;
  }
  if(cur.t==="play"){
    const P=cur.play||{goal:"cap1"},goal=P.goal||"cap1";
    const color=pvp?turn:1;
    if(koPt&&c===koPt[0]&&r===koPt[1]){fail("打劫！刚提过这里，要先去别处下一手，才能提回来。");return;}
    const res=tryPlace(B,c,r,color);
    if(!res.ok){fail(res.suicide?"这里下了会没有气（禁入点），不能下！":"这里已经有棋子啦！");return;}
    const n=note(B,c,r,color,res);
    koPt=koAfter(res,c,r);passCnt=0;
    B=res.g2;lastMove=[c,r,color];marks=[];sPlace();draw();
    hist.push({c,r,col:color,board:clone(B),note:n});
    if(pvp){
      if(res.captured.length>0){
        if(color===1)capMe+=res.captured.length;else capAI+=res.captured.length;
        if(goal==="cap1"){over=true;sWin();confetti();winButtons();
          msg((color===1?"黑棋":"白棋")+"先吃到子，赢啦！🏆");return;}
        if(goal==="capN"&&(capMe>=P.n||capAI>=P.n)){over=true;sWin();confetti();winButtons();
          msg((capMe>=P.n?"黑棋":"白棋")+"先吃满 "+P.n+" 颗，赢啦！🏆",false);
          say((capMe>=P.n?"黑棋":"白棋")+"先吃满了，赢啦！");return;}
        sCap();
      }
      turn=3-turn;msg(turn===1?"该黑棋啦！":"该白棋啦！",false);
      return;
    }
    if(res.captured.length>0){
      capMe+=res.captured.length;sCap();
      if(goal==="cap1"){win("你吃掉了对手的棋子！你赢啦！🏆 点『复盘』看看你的好棋！");return;}
      if(goal==="capN"&&capMe>=P.n){win("你先吃满 "+P.n+" 颗棋子，赢啦！🏆 点『复盘』看看你的好棋！","你先吃满棋子，赢啦！点复盘看看你的好棋！");return;}
      if(goal==="capN")msg("吃到 "+capMe+"/"+P.n+" 颗！继续追！",false);
    }
    aiTurn();
    return;
  }
}
function koAfter(res,c,r){
  if(res.captured.length!==1)return null;
  const gr=groupLibs(res.g2,c,r);
  return(gr.stones.length===1&&gr.libs.size===1)?res.captured[0]:null;
}
function aiTurn(){
  const P=cur.play||{goal:"cap1"},goal=P.goal||"cap1";
  busy=true;msg("对手想一想…",false);
  const _lv=cur;
  setTimeout(()=>{
    if(cur!==_lv)return;
    const mv=aiMove(B,cur.prof);
    if(!mv){
      busy=false;
      if(goal==="score"){
        passCnt++;
        if(passCnt>=2){scoreGame();return;}
        msg("糯糯停一手。你觉得下完了，就点『停一手』，我们来数子！");return;
      }
      win("对手没地方下啦，你赢了！🏆");return;
    }
    const r2=tryPlace(B,mv[0],mv[1],2);
    const n2=note(B,mv[0],mv[1],2,r2);
    koPt=koAfter(r2,mv[0],mv[1]);passCnt=0;
    B=r2.g2;lastMove=[mv[0],mv[1],2];sPlace();draw();busy=false;
    hist.push({c:mv[0],r:mv[1],col:2,board:clone(B),note:n2});
    if(r2.captured.length>0){
      capAI+=r2.captured.length;sCap();
      if(goal==="cap1"){over=true;sNo();delayedButtons(800);
        msg("啊呀，被吃掉了。点『复盘』，糯糯带你找原因——找到了下盘就能赢！");return;}
      if(goal==="capN"&&capAI>=P.n){over=true;sNo();delayedButtons(800);
        msg("啊呀，糯糯先吃满 "+P.n+" 颗了。点『复盘』找原因——下盘赢回来！",false);
        say("啊呀，糯糯先吃满了。点复盘找原因，下盘赢回来！");return;}
    }
    const danger=groupsOf(B,1).some(x=>x.libs.size===1);
    msg(danger?"⚡警报！你有棋子只剩一口气，先救命！":"该你下啦！",danger);
  },1600);
}
function doPass(){
  if(over||busy||!cur||cur.t!=="play")return;
  passCnt++;
  if(pvp){
    if(passCnt>=2){scoreGame();return;}
    const who=turn===1?"黑棋":"白棋";
    turn=3-turn;msg(who+"停一手。"+(turn===1?"该黑棋啦！":"该白棋啦！"),false);return;
  }
  if(passCnt>=2){scoreGame();return;}
  msg("你停一手，让糯糯再想想…",false);
  aiTurn();
}
function scoreGame(){
  over=true;busy=false;
  const N=B.length;let sb=0,sw=0;const seen=new Set();
  for(let c=0;c<N;c++)for(let r=0;r<N;r++){
    if(B[c][r]===1)sb++;
    else if(B[c][r]===2)sw++;
    else{
      const k=c+","+r;if(seen.has(k))continue;
      const st=[[c,r]],reg=[];const bord=new Set();seen.add(k);
      while(st.length){const[x,y]=st.pop();reg.push([x,y]);
        for(const[nx,ny]of nbrs(x,y,N)){const kk=nx+","+ny;
          if(B[nx][ny]===0){if(!seen.has(kk)){seen.add(kk);st.push([nx,ny]);}}
          else bord.add(B[nx][ny]);}}
      if(bord.size===1){if(bord.has(1))sb+=reg.length;else sw+=reg.length;}
    }
  }
  const komi=(cur.play&&cur.play.komi)||0;
  const w=sw+komi;
  const txt="数子结果：黑 "+sb+" — 白 "+w+(komi?"（含贴目 "+komi+"）":"");
  if(pvp){
    winButtons();
    msg([txt,sb>w?"黑棋赢啦！🏆":sb<w?"白棋赢啦！🏆":"平局！"],false);
    say(sb>w?"数完啦！黑棋的地盘更大，黑棋赢啦！":sb<w?"数完啦！白棋的地盘更大，白棋赢啦！":"数完啦！两边一样大，平局！");
    if(sb!==w){sWin();confetti();}
    return;
  }
  if(sb>w){win([txt,"你围的地盘更大，你赢啦！🏆"],"数完啦！你围的地盘更大，你赢啦！");return;}
  sNo();delayedButtons(800);
  msg([txt,sb<w?"这次糯糯的地盘大一点。复盘想想：哪里还能围得更大？":"平局！再来一盘分出胜负！"],false);
  say(sb<w?"这次糯糯的地盘大一点。复盘想想，哪里还能围得更大？":"平局！再来一盘分出胜负！");
}

cv.addEventListener("pointerdown",e=>{
  const rect=cv.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  const c=Math.round((x-pad)/cell),r=Math.round((y-pad)/cell);
  if(Math.abs(x-px(c))>cell*.45||Math.abs(y-px(r))>cell*.45)return;
  handle(c,r);
});
$("backBtn").onclick=()=>{if(demoTok)demoTok.dead=true;show("map");};
$("sndBtn").onclick=()=>{soundOn=!soundOn;$("sndBtn").classList.toggle("muted",!soundOn);
  if(!soundOn){try{speechSynthesis.cancel();}catch(e){}stopAmbient();}
  else if($("world").classList.contains("on"))startAmbient();};
const LANG_LABEL={zh:"中",en:"EN",de:"DE"}; /* 图标由 hud_lang 物料出 */
function refreshLangBtn(){$("langBtn").textContent=LANG_LABEL[LANG]||"🗣 中";}
/* 页面里写死的中文(顶栏、广场、弹窗)一次换掉;动态拼的字由各自函数重画 */
function applyLang2D(){
  refreshLangBtn();
  try{if(window.QZLANG)QZLANG.applyDom($("qzApp")||document.body);}catch(e){}
  try{buildMap();refreshStars();}catch(e){}
  try{if($("world").classList.contains("on"))buildHotspots();}catch(e){}
  try{document.querySelectorAll("#btns button").forEach(b=>{if(b.dataset.zh)b.textContent=t2(b.dataset.zh);});}catch(e){}
  if(cur&&$("game").classList.contains("on")){renderMsg();draw();}
}
window.__qzApplyLang=()=>{
  LANG=(window.QZLANG&&QZLANG.get())||LS.get("qz_lang")||"zh";
  if(LANG!=="zh"&&LANG!=="en"&&LANG!=="de")LANG="zh";
  applyLang2D();
};
$("langBtn").onclick=()=>{
  const next=LANG==="zh"?"en":LANG==="en"?"de":"zh";
  if(window.QZLANG){QZLANG.set(next);return;}
  LANG=next;LS.set("qz_lang",LANG);applyLang2D();window.__applyLang&&__applyLang();
};
if(window.QZLANG)QZLANG.on(l=>{LANG=l;applyLang2D();window.__applyLang&&__applyLang();});
applyLang2D();
window.addEventListener("resize",()=>{if(cur&&$("game").classList.contains("on"))layout();});

/* ---------- 家长区：今日任务 + 名词卡 + 免费宝库 ---------- */
const EP=Math.min(30,Math.ceil(dayIdx/3));
/* 今日三项打卡:读不到或不是数组就当都没打 */
function taskState(){
  let tk=null;try{tk=JSON.parse(LS.get(LST+dayIdx)||"null");}catch(e){}
  return Array.isArray(tk)?tk:[false,false,false];}
function parentHTML(){
  const tk=taskState();
  const isWeekend=[0,6].includes(new Date().getDay());
  return `
  <h3>🎯 30 秒了解这个游戏</h3>
  <div class="gloss"><b>学围棋，更学会思考和面对挫折</b><br>• 夸努力不夸聪明，养成长型思维<br>• 把失败变成再试一次的勇气<br>• 棋里藏着团结与保护自己的道理<br><span style="color:#999">白瓷兔子的世界中央，躺着一张大棋盘；每颗棋子都会呼吸，等你来当它的朋友。</span></div>
  <h3>📅 今天是第 ${dayIdx} / 90 天（启蒙期）</h3>
  <div class="gloss">⏱ 本次已玩约 ${Math.max(0,Math.round((Date.now()-(sessGet().t0||Date.now()))/60000))} 分钟 · 满 20 分钟糯糯会温柔提醒休息（不强制锁定）</div>
  <div class="task"><input type="checkbox" id="t0" ${tk[0]?"checked":""}> 看动画《小喵小汪学围棋》第 ${EP} 集（B站搜索，约15分钟）</div>
  <div class="task"><input type="checkbox" id="t1" ${tk[1]?"checked":""}> 棋子大冒险闯关 1–2 关（约15分钟）</div>
  <div class="task"><input type="checkbox" id="t2" ${tk[2]?"checked":""}> ${isWeekend?"COSUMI 5路实战 1盘：<a href='https://www.cosumi.net/en/' target='_blank' rel='noopener'>cosumi.net</a>":"和孩子下一盘吃子棋（勇士谷·家人模式）"}</div>
  <h3>🧪 体验模式</h3>
  <div class="task" style="flex-wrap:wrap">
    <button class="big blue" id="freeBtn" style="flex:1;min-width:200px">${freeplay()?"🔒 恢复闯关模式":"🔓 体验模式：打开所有锁"}</button>
  </div>
  <p style="color:#999;font-size:13px">体验模式只是临时打开所有章节的锁，方便家长快速浏览内容；不改变孩子的闯关进度，也不会发星星。</p>
  <h3>🔤 给家长的名词小卡</h3>
  <div class="gloss"><b>级（K）和段（D）</b>：围棋水平从 30级(30K) 开始，数字越小越强：30K→1K，然后业余初段(1D)→7段。<b>25K ≈ 启蒙毕业线</b>：会数气吃子、能正确下完一盘棋——就是这 90 天的目标。</div>
  <div class="gloss"><b>吃子棋</b>：谁先提掉对方一颗棋子谁赢，全世界儿童围棋启蒙的标准第一课。围地和胜负规则等 25K 以后再教。</div>
  <h3>🎁 免费宝库（现在就用）</h3>
  <div class="res">🎬 <b>《小喵小汪学围棋》30集动画</b>：B站搜索「小喵小汪学围棋」——本期主课，零基础到10级<div class="lt">第1–90天 · 每天1集，3天一轮复习</div></div>
  <div class="res">🌐 <b>COSUMI</b>：<a href="https://www.cosumi.net/en/" target="_blank" rel="noopener">cosumi.net</a> 浏览器免费人机，从5路开始<div class="lt">第36天起 · 周末实战场</div></div>
  <div class="res">📖 <b>互动规则教程</b>：<a href="https://online-go.com/learn-to-play-go" target="_blank" rel="noopener">online-go.com/learn-to-play-go</a><div class="lt">家长预习用，跟着点一遍就会；页面按浏览器语言显示（含中文、德语）</div></div>
  <h3>🔒 以后再用（启蒙毕业后解锁）</h3>
  <div class="res">📚 <b>101围棋</b>：<a href="https://www.101weiqi.com" target="_blank">101weiqi.com</a> 上万道分级死活题+错题本<div class="lt">约第4个月起（15K题区）</div></div>
  <div class="res">🤖 <b>KaTrain</b>：<a href="https://github.com/sanderland/katrain" target="_blank">github.com/sanderland/katrain</a> 可调段位AI陪练+自动复盘<div class="lt">约第6个月起（9路分级对抗）</div></div>
  <div class="res">🌍 <b>OGS / 野狐</b>：<a href="https://online-go.com" target="_blank">online-go.com</a>（真人对弈，第2年起）</div>
  <p style="color:#999;font-size:13px">付费资源（道场、教练课、赛事）规划在业余2段后再评估——在那之前，以上免费体系足够。</p>
  <div style="text-align:center;margin-top:10px"><button class="big" id="closeModal">知道啦</button></div>`;
}
function openParent(){
  $("modalBody").innerHTML=parentHTML();
  if(window.QZLANG)QZLANG.applyDom($("modalBody"));
  $("modal").classList.add("on");
  ["t0","t1","t2"].forEach((id,i)=>{$(id).onchange=()=>{
    const tk=taskState();
    tk[i]=$(id).checked;LS.set(LST+dayIdx,JSON.stringify(tk));};});
  $("freeBtn").onclick=()=>{
    if(freeplay())LS.del("qz2_freeplay");
    else LS.set("qz2_freeplay","1");
    $("freeBtn").textContent=t2(freeplay()?"🔒 恢复闯关模式":"🔓 体验模式：打开所有锁");
    if($("map").classList.contains("on"))buildMap();
    if($("world").classList.contains("on"))buildHotspots();
  };
  $("closeModal").onclick=()=>$("modal").classList.remove("on");
}
/* 大人门:按住 3 秒 + 两位数加法(qz-gate.js)。门脚本没加载就不开,宁可打不开 */
$("parentBtn").onclick=()=>{if(window.QZGate)QZGate.open(openParent);};

/* ---------- 漫游世界（照片级雪世界·方案A） ---------- */
const ASSETDIR="assets/";
let rabReady=false,rabX=0.5,rabFace=1;
function floodKeyURL(img){
  const W=img.naturalWidth,H=img.naturalHeight,cv=document.createElement("canvas");
  cv.width=W;cv.height=H;const x=cv.getContext("2d");x.drawImage(img,0,0);
  try{const d=x.getImageData(0,0,W,H),p=d.data,seen=new Uint8Array(W*H),st=[];
    const isBg=i=>{const mn=Math.min(p[i],p[i+1],p[i+2]),mx=Math.max(p[i],p[i+1],p[i+2]);return mn>198&&mx-mn<32;};
    const push=(a,b)=>{if(a<0||b<0||a>=W||b>=H)return;const s=b*W+a;if(seen[s])return;seen[s]=1;st.push(a,b);};
    for(let a=0;a<W;a++){push(a,0);push(a,H-1);}for(let b=0;b<H;b++){push(0,b);push(W-1,b);}
    while(st.length){const b=st.pop(),a=st.pop(),i=(b*W+a)*4;if(!isBg(i))continue;p[i+3]=0;push(a+1,b);push(a-1,b);push(a,b+1);push(a,b-1);}
    x.putImageData(d,0,0);}catch(e){}
  return cv.toDataURL("image/png");
}
function loadRabbit(){const img=new Image();
  img.onload=()=>{try{$("rab").src=floodKeyURL(img);}catch(e){$("rab").src=img.src;}rabReady=true;};
  img.onerror=()=>{rabReady=true;};img.src=ASSETDIR+"rabbit_side.png";}
function chapUnlocked(i){if(freeplay())return true;if(i===0)return true;return CH[i-1].levels.every(l=>prog[l.key]);}
function placeRab(){const r=$("rab");if(r){r.style.left=(rabX*100)+"%";r.style.transform="translateX(-50%) scaleX("+rabFace+")";}}
function walkToPct(p){rabFace=(p<rabX)?-1:1;rabX=Math.max(.1,Math.min(.9,p));placeRab();}
const HOT=[[8,56],[67,54],[88,58],[6,80],[24,50],[50,80],[63,12],[35,63],[74,44],[50,36]];
const BOARD_CH=5;
function buildHotspots(){
  const box=$("hotspots");if(!box)return;box.innerHTML="";
  // 只有"当前目的地"是完整地图钉标签,其余全部缩成小圆点(🔒/⭐/emoji)
  let curI=CH.findIndex((ch,i)=>chapUnlocked(i)&&!ch.levels.every(l=>prog[l.key]));
  if(curI<0)curI=CH.length-1;
  const dotPos=i=>HOT[i]||[6+((i-HOT.length)%8)*12.5,7+Math.floor((i-HOT.length)/8)*8];
  let lockedShown=0;
  CH.forEach((ch,i)=>{
    const done=ch.levels.every(l=>prog[l.key]),unlocked=chapUnlocked(i)||done;
    if(!unlocked&&i!==curI&&(i<curI||++lockedShown>1))return;
    const pos=dotPos(i);
    const b=document.createElement("button");
    /* 现在这间的大头针夹在屏幕里,别钉在边上只露半个(孩子点不着) */
    b.style.left=i===curI?"clamp(106px,"+pos[0]+"%,calc(100% - 106px))":pos[0]+"%";b.style.top=pos[1]+"%";
    if(i===BOARD_CH&&i!==curI){
      b.className="hot dot"+(unlocked?"":" lock");
      b.textContent=unlocked?"⚔️":"🔒";b.title=t2("大决战");
    }else if(i===curI){
      b.className="hot cur";
      b.innerHTML='<span class="pinIco">📍</span> '+ch.emo+' '+t2((ch.name.split("·")[0]||"").trim());
    }else{
      b.className="hot dot"+(unlocked?"":" lock");
      b.textContent=unlocked?(done?"⭐":ch.emo):"🔒";
      b.title=t2((ch.name.split("·")[0]||"").trim());
    }
    b.onclick=ev=>{ev.stopPropagation();startAmbient();
      if(i===BOARD_CH){walkToPct(.5);setTimeout(()=>enterBoard(),650);return;}
      if(!unlocked){msgWorld("先通过前面的世界，这座冰屋才会亮哦！");return;}
      walkToPct(pos[0]/100);setTimeout(()=>enterChapter(i),650);};
    box.appendChild(b);
  });
}
function enterChapter(i){
  $("fade").classList.add("on");say(CH[i].name.split("·")[0]);
  setTimeout(()=>{mapSel=i;mapPicked=true;show("map");$("fade").classList.remove("on");},460);
}
function enterBoard(){
  $("fade").classList.add("on");say("走进棋盘里面看看！");
  setTimeout(()=>{show("inside");$("fade").classList.remove("on");},460);
}
const INSIDE_HINT="哇！你现在和棋子一样大——这里就是大决战的战场！";
$("duelBtn").onclick=()=>{
  startAmbient();
  if(chapUnlocked(BOARD_CH)){
    $("ifade").classList.add("on");say("勇士谷，大决战！");
    setTimeout(()=>{mapSel=BOARD_CH;mapPicked=true;show("map");$("ifade").classList.remove("on");},460);
  }else{
    $("iHint").textContent=t2("先点亮广场上的冰屋、学会所有本领，再来决战！");say("先去冰屋练本领哦");
    setTimeout(()=>$("iHint").textContent=t2(INSIDE_HINT),2600);
  }
};
$("plazaBtn").onclick=()=>show("world");
function msgWorld(t){const h=$("wHint");if(!h)return;h.textContent=t2(t);
  setTimeout(()=>{h.textContent=t2("点一座冰屋学一招 · 或走进棋盘内部");},2400);}
function startWorld(){if(!rabReady)loadRabbit();buildHotspots();placeRab();startAmbient();}
function stopWorld(){stopAmbient();}
let welcomed=false;
$("plaza").addEventListener("pointerdown",e=>{startAmbient();
  if(!welcomed){welcomed=true;say("小兔子来啦！糯糯等你呢，一起去棋盘上玩吧。");}
  if(e.target.classList&&e.target.classList.contains("hot"))return;
  const r=$("plaza").getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
  walkToPct(x<rabX?Math.max(.1,rabX-.2):Math.min(.9,rabX+.2));});
$("enterBtn").onclick=enterBoard;
$("worldBtn").onclick=()=>{show("world");};
window.addEventListener("resize",()=>{});

/* 环境音：柔和持续低鸣 + 缓慢起伏，区别于落子音效 */
let ambNodes=null;
function startAmbient(){
  if(!soundOn||ambNodes)return;
  try{actx=actx||(window.QZA&&QZA.context())||new(window.AudioContext||window.webkitAudioContext)();
    const master=actx.createGain();master.gain.value=0.0;master.connect(actx.destination);
    master.gain.linearRampToValueAtTime(0.06,actx.currentTime+1.5);
    const freqs=[174,261,329];const oscs=[];
    for(const fr of freqs){const o=actx.createOscillator(),g=actx.createGain();
      o.type="sine";o.frequency.value=fr;g.gain.value=0.5;o.connect(g);g.connect(master);
      const lfo=actx.createOscillator(),lg=actx.createGain();
      lfo.frequency.value=0.07+Math.random()*0.05;lg.gain.value=0.25;
      lfo.connect(lg);lg.connect(g.gain);lfo.start();o.start();oscs.push(o,lfo);}
    ambNodes={master,oscs};
  }catch(e){}
}
function stopAmbient(){
  if(!ambNodes)return;
  try{const{master,oscs}=ambNodes;master.gain.linearRampToValueAtTime(0,actx.currentTime+0.6);
    setTimeout(()=>{oscs.forEach(o=>{try{o.stop();}catch(e){}});},700);}catch(e){}
  ambNodes=null;
}

window.__qz={
  start:k=>{const lv=FLAT.find(x=>x.key===k);if(lv)start(lv);},
  click:(c,r)=>handle(c,r),
  setPvp:v=>{pvp=!!v;},
  show:s=>show(s),
  walkTo:v=>{rabX=v;placeRab();},
  enter:()=>enterBoard(),
  screen:()=>["world","inside","map","game"].find(s=>$(s).classList.contains("on")),
  list:()=>FLAT.map(x=>x.key+":"+x.t+":"+x.name),
  state:()=>({key:cur?cur.key:null,t:cur?cur.t:null,over,dblStep,pvp,turn,
    msg:lastMsg,demoDone,hist:hist.length,stars:starCount(),
    board:B?B.map(x=>x.join("")).join("|"):null,
    notes:hist.map((h,i)=>i+":"+(h.note||"-"))}),
  startLv:lv=>start(lv),
  getLv:k=>FLAT.find(l=>l.key===k),
  hint:()=>{const h=suggest(B);return h?{pt:h.pt,why:h.why}:null;},
  setB:v=>{B=v;draw();},
  pstate:()=>({koPt,passCnt,capMe,capAI,busy,over,msgTxt:$("msg").textContent}),
  geo:()=>({cssSize,pad,cell,N:cur?cur.size:0}),  /* 3D课堂点击换算用(与 pointerdown 同公式) */
  scoreGame:()=>scoreGame(),
  doPass:()=>doPass()
};
/* ?all=1 开发者/评审全解锁:**只在内存里生效,绝不落盘**。
   ⚠️ 旧版本会 localStorage.setItem 把 169 关写死进孩子的存档(不可恢复),已移除。
   正则也收紧到精确 all=1,避免 ?allow=x / #all 之类误触发。 */
if(/[?&]all=1(&|$)/.test(location.search)){
  FLAT.forEach(l=>prog[l.key]=true);      // 仅内存,页面关掉即失效
}
let tapN=0,tapT=0;
$("ttl").onclick=()=>{
  const now=Date.now();tapN=(now-tapT<800)?tapN+1:1;tapT=now;
  if(tapN!==7)return;
  tapN=0;
  if(window.QZGate)QZGate.open(parentUnlockOrReset);
};
function parentUnlockOrReset(){
  if(FLAT.some(l=>!prog[l.key])){
    FLAT.forEach(l=>prog[l.key]=true);
    LS.set(LSP,JSON.stringify(prog));
    refreshStars();buildMap();confetti();say("家长模式：全部关卡已解锁");
  }else{
    /* ⚠️ 绝不能用 localStorage.clear():会连别的孩子的档案、档案列表、语言音量一起抹掉。
       只清「当前这个孩子」的进度键。 */
    const who=(window.QZP&&QZP.active&&QZP.active().name)||"这个孩子";
    const wipe=()=>{
      /* ⚠️ 绝不能用 localStorage.clear():会连别的孩子的档案、档案列表、语言音量一起抹掉。
         只清「当前这个孩子」的进度键。 */
      [LSP,LSS,"qz2_freeplay","qz2_sess","qz2_praise"].forEach(k=>LS.del(k));
      for(let d=0;d<400;d++)LS.del(LST+d);
      location.reload();
    };
    if(window.QZGate)QZGate.confirm(t2("将清零【"+who+"】的全部进度，从第一关重新开始。\n（其他孩子的存档不受影响）\n\n确定吗？"),
      yes=>{if(yes)wipe();});
  }
}
buildMap();refreshStars();
if(window.QZ_EMBED){
  /* 合并态:不自启,由 3D 世界经 window.QZ 召唤浮层 */
  window.QZ={
    openChapter(n){
      syncProg();
      /* n 优先按章节 id 解析(21/71 等稀疏 id),找不到才按 1 基序号 */
      let ci=CH.findIndex(c=>c.id===+n);
      if(ci<0)ci=Math.min(Math.max((+n||1)-1,0),CH.length-1);
      mapSel=ci;mapPicked=false;
      if(window.QZ_HOST)QZ_HOST.show();
      show("map");
    },
    openLevel(k){
      syncProg();
      const lv=FLAT.find(l=>l.key===k);
      if(window.QZ_HOST)QZ_HOST.show();
      if(lv)start(lv);else show("map");
    },
    close(){show("world");}
  };
}else{
  show("world");
  const chJump=new URLSearchParams(location.search).get("ch");
  if(chJump){
    let ci=CH.findIndex(c=>c.id===+chJump);
    if(ci<0)ci=Math.min(Math.max((+chJump||1)-1,0),CH.length-1);
    mapSel=ci;show("map");
  }
}
