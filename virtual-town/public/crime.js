/* 제1 게임관: 범죄현장 추리 게임. 실내 맵과 진행 규칙 */
import {CASE} from './case.js';
export function crime(A){
const {T,S,mat,box,flat,many,paint,solid,me,people,TEAM,font,say,$,V,cam}=A;
const OX=240,W=42,D=26,X=x=>OX+x,H=1.4;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* ── 실내 맵 ── */
const wallM=mat('#ece3cf'),wood=mat('#a98660'),dark=mat('#33424a');
flat(X(-.3),-.3,W+.6,D+.6,0,dark);
flat(X(0),6,W,11,.02,mat('#5d7078'));flat(X(15),17,12,9,.02,mat('#5d7078'));
flat(X(12.5),8.6,17,6.6,.03,mat('#c9a24a'));flat(X(12.8),8.9,16.4,6,.04,mat('#46565e'));
flat(X(0),17,15,9,.02,wood);flat(X(27),17,15,9,.02,wood);
flat(X(2),18.6,11,6.4,.04,mat('#c9584f'));flat(X(29),18.6,11,6.4,.04,mat('#4f86cf'));
const G=new T.Group();S.add(G);
function wall(x0,z0,x1,z1){const t=.3,w=Math.max(t,x1-x0+t),d=Math.max(t,z1-z0+t),cx=(x0+x1)/2,cz=(z0+z1)/2;box(G,wallM,X(cx),H/2,cz,w,H,d);solid(X(cx)-w/2,cz-d/2,w,d)}
wall(0,0,W,0);wall(0,0,0,D);wall(W,0,W,D);wall(0,D,19,D);wall(23,D,W,D);
for(let i=1;i<7;i++)wall(i*6,0,i*6,6);
for(let i=0;i<7;i++){wall(i*6,6,i*6+1.65,6);wall(i*6+4.35,6,i*6+6,6)}
for(const[a,b]of[[0,5.85],[9.15,15],[27,32.85],[36.15,42]])wall(a,17,b,17);
wall(15,17,15,D);wall(27,17,27,D);
function gate(x,z,w,m){const b=box(G,m,X(x),.55,z,w,.7,.16);const s=solid(X(x)-w/2,z-.15,w,.3);return{b,s,x,z,set(open){b.visible=!open;s.on=!open}}}
const barM=mat('#c43d34'),exit=gate(21,D,4,mat('#7a5236')),redGate=gate(7.5,17,3,barM),blueGate=gate(34.5,17,3,barM);
/* 본부는 자기 팀 쪽만 열린다 */
function setTeam(t){redGate.set(t==='red');blueGate.set(t==='blue');$('dot2')?.setAttribute('fill',TEAM[t])}
setTeam('red');
const floorText=(s,c,w,h,size)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(512,Math.round(512*h/w),(q,a,b)=>{q.fillStyle=c;q.font=`${size}px ${font}`;q.textAlign='center';q.textBaseline='middle';q.fillText(s,a/2,b/2)})}));m.rotation.x=-Math.PI/2;S.add(m);return m};
const rooms=Array.from({length:7},(_,i)=>{const x=i*6+3,m=mat('#8b979c');flat(X(i*6),0,6,6,.02,wood);
  flat(X(x-1.2),6.4,2.4,1.5,.05,m);const t=floorText(String(i+1),'#fffdf6',2,2,440);t.position.set(X(x+1.7),.05,4.3);
  box(G,mat('#5a4636'),X(x),.45,1.15,3,.9,.9);solid(X(x)-1.5,.7,3,.9);
  box(G,dark,X(x),1.75,.45,3.1,1.7,.1);box(G,mat('#fffdf6'),X(x-.7),1.8,.53,1.1,1.2,.04);box(G,mat('#f0b429'),X(x+.65),2,.53,.9,.6,.04);box(G,mat('#e58bb0'),X(x+.75),1.35,.53,.7,.5,.04);
  return{x,pad:m,gate:gate(x,6,2.7,barM)}});
for(const[x,s,c]of[[7.5,'레드팀 회의실','#fffdf6'],[34.5,'블루팀 회의실','#fffdf6']]){const t=floorText(s,c,6,1.2,82);t.position.set(X(x),.06,24.3);
  box(G,mat('#7a5236'),X(x),.8,21.5,4.4,.2,2);box(G,mat('#5a4636'),X(x),.35,21.5,3,.7,1);solid(X(x)-2.2,20.5,4.4,2)}
const seat=(team,i)=>{const a=i/7*Math.PI*2+Math.PI/2;return[(team==='red'?7.5:34.5)+Math.cos(a)*3.6,21.5+Math.sin(a)*2.2]};
many(new T.CylinderGeometry(.32,.28,.4,12),mat('#e6dcc4'),['red','blue'].flatMap(t=>Array.from({length:7},(_,i)=>{const p=seat(t,i);return[X(p[0]),.2,p[1]]})),false);
{const t=floorText('나가는 곳','#fffdf6',4,.9,96);t.position.set(X(21),.05,23.4)}
const plants=[[1.2,8],[40.8,8],[1.2,15.8],[40.8,15.8],[16.2,18.2],[25.8,18.2]];plants.forEach(([x,z])=>solid(X(x)-.45,z-.45,.9,.9));
many(new T.CylinderGeometry(.42,.32,.7,10),mat('#d3764a'),plants.map(([x,z])=>[X(x),.35,z]),false);
many(new T.IcosahedronGeometry(.75,1),mat('#4f9a4c',{flatShading:true}),plants.map(([x,z])=>[X(x),1.3,z]),false);

/* 전광판 */
const cv=document.createElement('canvas');cv.width=1024;cv.height=440;const q=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
const faceM=new T.MeshBasicMaterial({map:tex,transparent:true}),frameM=mat('#1c272d',{transparent:true});
box(G,frameM,X(21),4.35,6.02,11.6,5.2,.3);for(const x of[15.6,26.4])box(G,frameM,X(x),1,6.02,.3,2,.3);
const board=new T.Mesh(new T.PlaneGeometry(11.1,4.77),faceM);board.position.set(X(21),4.35,6.19);S.add(board);
const boardMats=[faceM,frameM];A.faders.push({mats:boardMats,o:1,box:{x0:X(15.2),x1:X(26.8),z0:5.8,z1:6.3,h:7}});
const pin=new T.Mesh(new T.ConeGeometry(.42,.9,4).rotateX(Math.PI),new T.MeshBasicMaterial({color:'#ffcf4a',depthTest:false,transparent:true}));pin.renderOrder=10;pin.visible=false;S.add(pin);

/* ── 진행 규칙 ── */
const PH=[
  {id:'ready',name:'게임 준비',tip:'게임이 시작되기를 기다려 주세요'},
  {id:'intro',name:'사건 소개',tip:'전광판에서 사건을 확인하세요'},
  {id:'scout1',name:'1차 조사',tip:'조사방 1에서 카드를 외우세요'},
  {id:'meet1',name:'1차 회의',tip:'기억을 모으고 2차에 갈 방을 나누세요'},
  {id:'scout2',name:'2차 조사',tip:'한 사람이 한 방만 들어갈 수 있어요'},
  {id:'meet2',name:'최종 회의',tip:'회의실에서 답안을 제출하세요'},
  {id:'reveal',name:'진상 공개',tip:'전광판에서 사건의 전말을 확인하세요'},
  {id:'result',name:'결과',tip:'곧 광장으로 돌아갑니다'}];
const SEAT=0; /* 내 자리 번호. 서버를 붙이면 참가자마다 달라진다 */
const st={i:0,left:0,paused:false,fast:false,scene:0,pick:null,ans:null};
const ph=()=>PH[st.i].id,inner=()=>me.x>OX-20,lx=()=>me.x-OX,running=()=>st.i>0;
const secs=id=>st.fast?(id==='reveal'?4:12):CASE.seconds[id==='reveal'?'scene':id];
const clock=()=>{const s=Math.max(0,Math.ceil(st.left));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const roomAt=()=>{const x=lx();return inner()&&me.z<5.9?Math.min(6,Math.max(0,Math.floor(x/6))):null};
const mayEnter=i=>ph()==='scout1'?i===SEAT:ph()==='scout2'?(st.pick===null||st.pick===i):false;
const inMeet=()=>inner()&&me.z>17&&lx()<15;
const score=()=>st.ans?CASE.questions.reduce((s,k,i)=>s+(st.ans[i]===k.answer?CASE.points:0),0):0;

/* 화면 시트: 카드, 전광판, 답안 */
let sheet=null;
function close(){A.tv?.setBig(false);sheet=null;$('sheet').hidden=true}
function show(kind,html){sheet=kind;$('sbody').innerHTML=html;$('sheet').hidden=false;$('sheet').className=kind;$('note').classList.remove('on');A.stop()}
function openCard(){const r=roomAt();if(r===null||!mayEnter(r))return;if(st.paused)return say('일시정지 중에는 카드를 볼 수 없습니다.');
  const c=CASE.cards[ph()==='scout1'?0:1][r];
  if(ph()==='scout2'&&st.pick===null){st.pick=r;gates();if(r!==SEAT)send(r*2,'room',SEAT)}
  show('card',`<div class="pic">${c.image?`<img src="${esc(c.image)}" alt="">`:'<span>현장 그림 자리</span>'}</div><div><h2>${esc(c.title)}</h2><b>${esc(c.place)}</b><ul>${c.text.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`)}
function boardData(){const p=ph();
  if(p==='intro')return{h:CASE.title,l:CASE.intro};
  if(p==='reveal'){const s=CASE.reveal[st.scene];return{h:s.title,l:[s.text],n:`${st.scene+1} / ${CASE.reveal.length}`}}
  if(p==='result')return{h:`레드팀 ${score()}점`,l:CASE.questions.map((k,i)=>`${k.q}: ${k.options[k.answer]} ${st.ans&&st.ans[i]===k.answer?'○':'×'}`)};
  return{h:PH[st.i].name,l:[PH[st.i].tip]}}
function openBoard(){if(A.tv?.on()){A.stop();return A.tv.setBig(true)}const b=boardData();show('board',`<h2>${esc(b.h)}</h2>${b.l.map(t=>`<p>${esc(t)}</p>`).join('')}${b.n?`<small>${b.n}</small>`:''}`)}
function openForm(){show('form',`<h2>최종 답안</h2><div class="qs">${CASE.questions.map((k,i)=>`<label for="q${i}">${esc(k.q)}<select id="q${i}"><option value="">고르세요</option>${k.options.map((o,j)=>`<option value="${j}"${st.ans&&st.ans[i]===j?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`).join('')}</div><div class="row"><button id="send">${st.ans?'답안 고치기':'답안 제출'}</button><span id="err" role="alert"></span></div>`);
  $('send').onclick=()=>{const v=CASE.questions.map((_,i)=>$('q'+i).value);const n=v.findIndex(x=>x==='');if(n>=0){$('err').textContent=`${CASE.questions[n].q} 항목을 골라 주세요.`;$('q'+n).focus();return}
    st.ans=v.map(Number);close();say('답안을 제출했습니다. 시간이 끝나기 전까지 고칠 수 있어요.');paintBoard()};
  $('sbody').oninput=()=>{if($('err'))$('err').textContent=''}}
$('sclose').onclick=close;

function paintBoard(){if(A.tv?.on()){q.fillStyle='#000';q.fillRect(0,0,1024,440);q.textAlign='center';q.textBaseline='middle';q.font=`44px ${font}`;q.fillStyle='#9fc3cc';q.fillText('영상을 불러오는 중',512,220);tex.needsUpdate=true;return}const b=boardData(),timed=running();q.fillStyle='#0d1b22';q.fillRect(0,0,1024,440);q.fillStyle='#ffcf4a';q.fillRect(0,0,1024,12);
  q.textBaseline='middle';q.textAlign='left';q.font=`40px ${font}`;q.fillStyle='#9fc3cc';q.fillText(st.paused?'일시정지':PH[st.i].name,44,58);
  if(timed){q.textAlign='right';q.fillStyle='#ffcf4a';q.font=`56px ${font}`;q.fillText(clock(),980,60)}
  q.textAlign='center';q.fillStyle='#fffdf6';const big=['scout1','scout2','meet1','meet2'].includes(ph());
  q.font=`${big?170:84}px ${font}`;q.fillText(big?clock():b.h,512,big?220:150,940);
  q.font=`${b.l.length>3?36:44}px ${font}`;q.fillStyle='#d5e4e6';const gap=b.l.length>3?44:62;b.l.forEach((t,i)=>q.fillText(t,512,(big?360:235)+i*gap,940));tex.needsUpdate=true}

function gates(){rooms.forEach((r,i)=>{const o=mayEnter(i);r.gate.set(o);r.pad.color.set(o?'#3fd08f':'#8b979c');const m=$('r'+i);if(m)m.setAttribute('fill',o?'#2fae74':'#8b979c')})}

/* 다른 참가자 모형 */
const bots=people.map((p,i)=>({p,i,team:i%2?'blue':'red',seat:i>>1,x:0,z:0,path:[],step:0,at:null})).slice(1);
const doorOf=(b,where,n)=>where==='room'?[[n*6+3,5],[n*6+3,7.4]]:where==='meet'?[[b.team==='red'?7.5:34.5,18.2],[b.team==='red'?7.5:34.5,15.8]]:null;
const hallSpot=i=>[21+(i%7-3)*2.3,i<7?10.6:13];
function send(i,where,n){const b=bots[i-1];if(!b)return;const out=b.at&&doorOf(b,...b.at),into=doorOf(b,where,n);
  const end=where==='room'?[n*6+3+(b.team==='red'?-.9:.9),3]:where==='meet'?seat(b.team,b.seat):hallSpot(i);
  b.path=[...(out||[]),...(into?[into[1],into[0]]:[]),end];b.at=where==='hall'?null:[where,n]}
function moveBots(dt){for(const b of bots){let d=4.2*dt,walk=false;while(d>0&&b.path.length){const[tx,tz]=b.path[0],dx=tx-b.x,dz=tz-b.z,l=Math.hypot(dx,dz);if(l<=d){b.x=tx;b.z=tz;d-=l;b.path.shift()}else{b.x+=dx/l*d;b.z+=dz/l*d;d=0;b.p.g.rotation.y=Math.atan2(dx,dz)}walk=true}
  if(!walk&&b.at&&b.at[0]==='meet')b.p.g.rotation.y=Math.atan2((b.team==='red'?7.5:34.5)-b.x,21.5-b.z);else if(!walk)b.p.g.rotation.y=Math.PI;
  b.step=walk?b.step+dt*10:0;const s=Math.sin(b.step)*.7;b.p.legs[0].rotation.x=s;b.p.legs[1].rotation.x=-s;b.p.arms[0].rotation.x=-s;b.p.arms[1].rotation.x=s;
  b.p.g.position.set(X(b.x),0,b.z);b.p.g.visible=!(b.team==='blue'&&b.z<6)}}

function put(x,z,yaw){me.x=X(x);me.z=z;me.yaw=yaw??Math.PI;A.snap()}
function setPhase(i,quiet){st.i=i;const p=ph();if(p==='reveal')st.scene=0;st.left=running()?secs(p):0;
  if(p==='intro'||p==='scout2')st.pick=null;
  const r=roomAt();close();gates();
  if(r!==null&&!mayEnter(r)){const s=seat('red',SEAT);put(s[0],s[1])}
  if((p==='reveal'||p==='intro')&&!quiet){const h=hallSpot(0);put(h[0],h[1])}
  for(const b of bots){if(p==='scout1'||p==='scout2')send(b.i,'room',b.seat);if(p==='meet1'||p==='meet2')send(b.i,'meet',0);if(p==='reveal')send(b.i,'hall')}
  if(p==='intro'||p==='reveal'||p==='result')openBoard();else if(running())say(`${PH[i].name} 시작!`,2200);
  ui()}
let shown='';
function ui(){document.body.classList.toggle('inner',inner());$('hud').hidden=!inner();$('map').toggleAttribute('hidden',inner());$('map2').toggleAttribute('hidden',!inner());
  const key=[st.i,Math.ceil(st.left),st.paused,st.scene,st.ans,st.pick,inner(),!!A.tv?.on()].join();if(key===shown)return;shown=key;
  let tip=PH[st.i].tip;if(ph()==='scout2'&&st.pick!==null)tip=`조사방 ${st.pick+1}의 카드를 외우세요`;if(ph()==='meet2'&&st.ans)tip='답안 제출 완료, 시간 안에 고칠 수 있어요';
  $('hname').textContent=st.paused?'일시정지':PH[st.i].name;$('htime').textContent=running()?clock():'';$('htip').textContent=tip;$('hud').classList.toggle('hurry',running()&&st.left<=10&&!st.paused);
  $('gstart').textContent=running()?'게임 종료':'게임 시작';$('gpause').disabled=$('gnext').disabled=!running();$('gpause').textContent=st.paused?'계속하기':'일시정지';paintBoard()}
function next(){if(ph()==='reveal'&&st.scene<CASE.reveal.length-1){st.scene++;st.left=secs('reveal');if(sheet==='board')openBoard();ui();return}
  if(st.i>=PH.length-1)return finish();setPhase(st.i+1)}
function start(){Object.assign(st,{paused:false,ans:null,pick:null,scene:0});A.setDoor(1,true,true);
  for(const b of bots){[b.x,b.z]=hallSpot(b.i);b.path=[];b.at=null}
  setPhase(1)}
function reset(){st.i=0;st.left=0;st.paused=false;st.ans=st.pick=null;close();gates();A.botsHome();ui()}
function finish(){const s=score();reset();A.setDoor(1,false,true);if(inner())A.home();say(`게임이 끝났습니다. 레드팀 ${s}점`,5000);ui()}
$('gstart').onclick=()=>{if(running()){reset();A.setDoor(1,false,true);if(inner())A.home();say('게임을 종료하고 광장으로 돌아왔습니다.');ui()}else{A.closePanel();start()}};
$('gpause').onclick=()=>{st.paused=!st.paused;if(st.paused&&sheet==='card')close();ui()};
$('gnext').onclick=()=>next();
$('gfast').onchange=e=>{st.fast=e.target.checked;if(running())st.left=Math.min(st.left,secs(ph()));ui()};

$('map2').innerHTML=`<rect width="42" height="26" fill="#5d7078"/>`+rooms.map((r,i)=>`<rect id="r${i}" x="${i*6+.3}" y=".3" width="5.4" height="5.4" fill="#8b979c"/><text x="${r.x}" y="4.6" font-size="4.4" text-anchor="middle" fill="#fff" font-family="Do Hyeon">${i+1}</text>`).join('')+`<rect x=".3" y="17.3" width="14.4" height="8.4" fill="#c9584f"/><rect x="27.3" y="17.3" width="14.4" height="8.4" fill="#4f86cf"/><rect x="15.4" y="6.4" width="11.2" height="1.4" fill="#ffcf4a"/><circle id="dot2" r="1.3" fill="${TEAM.red}" stroke="#fff" stroke-width=".6"/>`;

const ray=new T.Raycaster();let last='';
gates();paintBoard();
return{OX,W,D,st,inner,setTeam,board,boardMats,start,next,reset,setPhase,running,
  busy:()=>sheet!==null||!!A.tv?.big(),close,
  enter(){put(18+Math.random()*6,19.5+Math.random()*3);if(!running())say('제1 게임관에 들어왔습니다.');ui()},
  aborted(){if(running())reset();else close();ui()},
  bounds(){me.x=Math.min(X(W-.6),Math.max(X(.6),me.x));me.z=Math.min(D-.6,Math.max(.6,me.z))},
  prompt(){const x=lx(),r=roomAt();
    if(r!==null)return mayEnter(r)?'카드 보기':'';
    if(ph()==='meet2'&&inMeet())return st.ans?'답안 고치기':'답안 쓰기';
    if(me.z>23&&x>16&&x<26&&!running())return'나가기';
    if(me.z<8&&ph().startsWith('scout')){const i=Math.floor(x/6);if(Math.abs(x-i*6-3)<1.5&&!mayEnter(i))return'잠김'}
    if(me.z<10&&x>15&&x<27)return'전광판 보기';
    return''},
  act(){switch(this.prompt()){case'카드 보기':return openCard();case'답안 쓰기':case'답안 고치기':return openForm();case'전광판 보기':return openBoard();
    case'나가기':return A.leave();case'잠김':return say(ph()==='scout1'?`내가 조사할 방은 조사방 ${SEAT+1}입니다.`:`이번에는 조사방 ${st.pick+1}만 볼 수 있습니다.`)}},
  /* 전광판을 직접 눌렀는지 */
  tap(nx,ny){ray.setFromCamera({x:nx,y:ny},cam);if(faceM.opacity>.6&&ray.intersectObject(board).length){openBoard();return true}return false},
  tick(real){if(sheet&&!inner())close();if(running()&&!st.paused){st.left-=real;let g=0;while(running()&&st.left<=0&&g++<20){const over=st.left;next();if(running())st.left+=over}}ui()},
  frame(dt,now){if(running())moveBots(dt);
    const r=roomAt();if(r!==null&&mayEnter(r)&&!st.paused&&last!==st.i+':'+r&&me.z<4.9){last=st.i+':'+r;openCard()}if(r===null)last='';
    let t=null;if(inner()&&running()&&!sheet){const p=ph();if(p==='scout1'&&r===null)t=[SEAT*6+3,4];if((p==='meet1'||p==='meet2')&&!inMeet())t=[7.5,19]}
    pin.visible=!!t;if(t)pin.position.set(X(t[0]),2.7+Math.sin(now*.004)*.2,t[1]);
    $('dot2').setAttribute('cx',lx());$('dot2').setAttribute('cy',me.z)},
  save:()=>running()?{...st}:null,
  restore(d){if(!d)return;A.setDoor(1,true,true);for(const b of bots){[b.x,b.z]=hallSpot(b.i);b.at=null;b.path=[]}Object.assign(st,d);const l=d.left,p=d.pick,s=d.scene;put(21,14);setPhase(d.i,true);st.left=l;st.pick=p;st.scene=s;$('gfast').checked=st.fast;gates();ui()}
};

}
