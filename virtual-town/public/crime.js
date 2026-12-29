/* 제1 게임관: 실내 맵과 참가자 화면. 진행, 카드, 정답은 서버(hall1.js)가 갖고 있다 */
export function crime(A){
const {T,S,mat,box,flat,many,paint,solid,me,TEAM,font,say,$,cam}=A;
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

/* ── 참가자 화면: 서버가 보낸 상태를 그린다 ── */
let m={ph:'ready',name:'게임 준비',left:0,hints:[]},rx=0,team=null,wire=()=>{},lastKey='',sheet=null,formQ=-1,cardOf=null;
const KO={red:'레드팀',blue:'블루팀'},ph=()=>m.ph,inner=()=>me.x>OX-20,lx=()=>me.x-OX,running=()=>m.ph!=='ready';
const since=()=>m.paused?0:(performance.now()-rx)/1000,remain=v=>Math.max(0,(v||0)-since());
const mm=v=>{const s=Math.ceil(v);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const scout=()=>ph()==='scout1'||ph()==='scout2',quiz=()=>m.quiz,inHall=()=>inner()&&me.z>=6&&me.z<=17;
const roomAt=()=>inner()&&me.z<5.9?Math.min(6,Math.max(0,Math.floor(lx()/6))):null;
/* 조사방 문은 늘 열려 있다. 초록색은 지금 카드를 볼 수 있는 방 */
const mayEnter=i=>scout()&&!!m.rooms&&m.rooms[i]!==2,left=()=>quiz()?.turn?remain(m.quiz.left):quiz()?.wait>0?remain(m.quiz.wait):remain(m.left);
const inMeet=()=>inner()&&me.z>17&&(team==='red'?lx()<15:lx()>27);
function tip(){const z=quiz();
  if(ph()==='ready')return'운영자가 게임을 시작하면 안내가 나와요';if(ph()==='intro')return m.show?'전광판을 누르면 크게 볼 수 있어요':'곧 전광판에서 사건을 소개합니다';
  if(scout()&&m.free)return'조사방에 들어가면 카드를 볼 수 있어요';
  if(scout())return m.rooms?.includes(1)?(m.rooms.includes(0)?'한 방 더 볼 수 있어요':'카드를 외우세요. 시간이 끝나면 사라져요'):'초록색 조사방 하나를 골라 들어가세요';
  if(ph()==='meet1')return'기억을 모으고 2차에 갈 방을 나누세요';
  if(z){if(z.turn)return z.turn===team?'우리 팀 차례! 전광판 앞에서 답하세요':`${KO[z.turn]}이 도전 중이에요`;if(z.wait>0)return'잠시 뒤 다시 도전할 수 있어요';return ph()==='meet2'?'추리가 끝나면 전광판 앞에서 도전하세요':'전광판 앞에서 먼저 도전하세요'}
  if(ph()==='reveal')return'전광판에서 사건의 전말을 확인하세요';return m.winner?`${KO[m.winner]} 승리!`:'무승부입니다'}
function close(){A.tv?.setBig(false);sheet=null;formQ=-1;$('sheet').hidden=true}
function show(kind,html){sheet=kind;$('sbody').innerHTML=html;$('sheet').hidden=false;$('sheet').className=kind;$('sheet').firstElementChild.scrollTop=0;$('note').classList.remove('on');A.stop()}
$('sclose').onclick=close;
/* 그림 단서: 화면에 꽉 채우고, 누르면 크게 본다 */
const pic=(src,alt)=>`<div class="clue"><img src="${esc(src)}" alt="${esc(alt)}" draggable="false"></div>`;
$('sheet').addEventListener('click',e=>{const b=e.target.closest('.clue');if(!b)return;const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,on=b.classList.toggle('zoom');if(on){b.scrollLeft=x*b.scrollWidth-b.clientWidth/2;b.scrollTop=y*b.scrollHeight-b.clientHeight/2}});
/* 둘째 장이 있으면 버튼으로 넘겨 본다 */
$('sheet').addEventListener('click',e=>{const b=e.target.closest('#flip');if(!b)return;const i=$('sbody').querySelector('.clue img'),two=b.dataset.p==='1';b.dataset.p=two?'2':'1';i.src=two?b.dataset.b:b.dataset.a;i.parentElement.classList.remove('zoom');b.textContent=two?'첫째 장 보기 (2/2)':'둘째 장 보기 (1/2)'});
const cardHtml=(c,small)=>c.img?pic(c.img,c.title)+(c.img2?`<button id="flip" data-p="1" data-a="${esc(c.img)}" data-b="${esc(c.img2)}">둘째 장 보기 (1/2)</button>`:''):`<small>${esc(small)}</small><h2>${esc(c.title)}</h2><ul>${c.text.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
function boardData(){const p=ph(),z=quiz();
  if(m.show)return{h:m.show.h||'사건 전개',l:m.show.l||[],img:m.show.img};
  if(p==='intro')return{h:m.title,l:[tip()]};
  if(p==='reveal')return{h:m.scene.title,l:[m.scene.text],img:m.scene.img,n:`${m.scene.n} / ${m.scene.of}`};
  if(p==='result')return{h:m.winner?`${KO[m.winner]} 승리`:'무승부',l:m.answers.map(a=>`${a.q} ${a.a}`)};
  if(z)return{h:z.turn?`${KO[z.turn]} 도전 중`:z.wait>0?'다시 회의하세요':'정답 도전 가능',l:[`레드팀 ${z.prog.red+1}번 · 블루팀 ${z.prog.blue+1}번 질문 차례`,...z.open.map((q,i)=>`${i+1}. ${q}`)]};
  return{h:m.name,l:[tip()]}}
function openBoard(){if(A.tv?.on()){A.stop();return A.tv.setBig(true)}cardOf='board';const b=boardData();if(b.img)return show('movie',pic(b.img,b.h));show('board',`<h2>${esc(b.h)}</h2>${b.l.map(t=>`<p>${esc(t)}</p>`).join('')}${b.n?`<small>${b.n}</small>`:''}`)}
function openPeople(){if(!m.suspects)return;cardOf='';if(m.people)return show('movie',pic(m.people,'등장인물 관계도')+(m.hints.length?`<div class="hints">${m.hints.map((h,i)=>`<p><b>힌트 ${i+1}</b> ${esc(h)}</p>`).join('')}</div>`:''));show('people',`<h2>용의자 명단</h2><table><thead><tr><th>이름</th><th>관계</th><th>키</th><th>쓰는 손</th></tr></thead><tbody>${m.suspects.map(s=>`<tr><th>${esc(s.name)}</th><td>${esc(s.role)}</td><td>${esc(s.height)}cm</td><td>${esc(s.hand)}</td></tr>`).join('')}</tbody></table>${m.hints.map((h,i)=>`<p><b>힌트 ${i+1}</b> ${esc(h)}</p>`).join('')}`)}
$('h1who').onclick=openPeople;
function openShare(){show('share',`<h2>공유권 쓰기</h2><p>우리 팀은 딱 한 번, 카드 한 장을 팀 전체가 1분 동안 다시 볼 수 있어요.</p>${m.share.titles.map((l,r)=>`<h3>${r+1}차 카드</h3><div class="pick">${l.map((t,n)=>`<button data-r="${r}" data-n="${n}">${n+1}. ${esc(t)}</button>`).join('')}</div>`).join('')}<div class="row"><button id="send" disabled>카드를 골라 주세요</button></div>`);
  let v=null;$('sbody').onclick=e=>{const b=e.target.closest('.pick button');if(!b||sheet!=='share')return;v=b;for(const k of $('sbody').querySelectorAll('.pick button'))k.setAttribute('aria-pressed',k===b);$('send').disabled=false;$('send').textContent='이 카드로 공유권 쓰기'};
  $('send').onclick=()=>{wire({do:'share',r:+v.dataset.r,n:+v.dataset.n});close()}}
function openForm(){const q=quiz()?.q;if(!q)return;show('form',`<small>${q.i+1}번 질문 / 모두 ${m.quiz.total}개</small><h2>${esc(q.q)}</h2><div class="pick">${q.options.map((o,j)=>`<button data-v="${j}">${esc(o)}</button>`).join('')}</div><div class="row"><button id="send" disabled>답을 골라 주세요</button><span>틀리면 기회가 상대 팀으로 넘어가요.</span></div>`);formQ=q.i;
  let v=null;$('sbody').onclick=e=>{const b=e.target.closest('.pick button');if(!b||sheet!=='form')return;v=+b.dataset.v;for(const k of $('sbody').querySelectorAll('.pick button'))k.setAttribute('aria-pressed',k===b);$('send').disabled=false;$('send').textContent='이 답으로 제출'};
  $('send').onclick=()=>{$('send').disabled=true;wire({do:'answer',i:q.i,v})}}
function openShared(){cardOf='share';show('card',cardHtml(m.share.card,'공유권으로 다시 보는 카드'))}

/* 전광판에도 같은 그림을 띄운다 */
const bimg=new Image();let bsrc='';bimg.onload=()=>paintBoard();
function paintBoard(){if(A.tv?.on()){q.fillStyle='#000';q.fillRect(0,0,1024,440);q.textAlign='center';q.textBaseline='middle';q.font=`44px ${font}`;q.fillStyle='#9fc3cc';q.fillText('영상을 불러오는 중',512,220);tex.needsUpdate=true;return}
  const b=boardData();if(b.img){if(bsrc!==b.img){bsrc=b.img;bimg.src=b.img}q.fillStyle='#05080a';q.fillRect(0,0,1024,440);if(bimg.complete&&bimg.naturalWidth){const h=440,w=h*bimg.naturalWidth/bimg.naturalHeight;q.drawImage(bimg,(1024-w)/2,0,w,h)}tex.needsUpdate=true;return}
  const big=['scout1','scout2','meet1'].includes(ph()),L=left();q.fillStyle='#0d1b22';q.fillRect(0,0,1024,440);q.fillStyle='#ffcf4a';q.fillRect(0,0,1024,12);
  q.textBaseline='middle';q.textAlign='left';q.font=`40px ${font}`;q.fillStyle='#9fc3cc';q.fillText(m.paused?'일시정지':m.name,44,58);
  if(L>0&&!big){q.textAlign='right';q.fillStyle='#ffcf4a';q.font=`56px ${font}`;q.fillText(mm(L),980,60)}
  q.textAlign='center';q.fillStyle='#fffdf6';q.font=`${big?170:76}px ${font}`;q.fillText(big?mm(L):b.h,512,big?220:150,940);
  /* 긴 글은 폭에 맞춰 줄을 나눈다 */
  const size=b.l.length>3||b.l.join('').length>90?34:42;q.font=`${size}px ${font}`;q.fillStyle='#d5e4e6';const lines=b.l.flatMap(t=>{const o=[];let s='';for(const w of t.split(' ')){if(s&&q.measureText(s+' '+w).width>930){o.push(s);s=w}else s=s?s+' '+w:w}return[...o,s]}).slice(0,6);
  lines.forEach((t,i)=>q.fillText(t,512,(big?360:225)+i*(size+8),940));tex.needsUpdate=true}
function gates(){rooms.forEach((r,i)=>{const o=mayEnter(i);r.gate.set(true);r.pad.color.set(o?'#3fd08f':'#8b979c');$('r'+i)?.setAttribute('fill',o?'#2fae74':'#8b979c')})}
let shown='',gateKey='';
function ui(){document.body.classList.toggle('inner',inner());$('hud').hidden=!inner();$('map').toggleAttribute('hidden',inner());$('map2').toggleAttribute('hidden',!inner());$('h1who').hidden=!inner()||!m.suspects||sheet!==null;
  const g=[m.ph,m.rooms,roomAt()].join();if(g!==gateKey){gateKey=g;gates()}
  const L=left(),key=[rx,Math.ceil(L),inner(),!!A.tv?.on(),team].join();if(key===shown)return;shown=key;
  $('hname').textContent=m.paused?'일시정지':m.name;$('htime').textContent=L>0?mm(L):'';$('htip').textContent=tip();$('hud').classList.toggle('hurry',L>0&&L<=10&&!m.paused);paintBoard()}
function set(x){const was=m;m=x;rx=performance.now();const moved=was.ph!==m.ph;
  if(moved){if(sheet)close();lastKey=''}
  if(sheet==='card'&&(m.paused||(cardOf==='share'&&!m.share?.card)))close();
  if(sheet==='share'&&!m.share?.titles)close();
  /* 답을 맞혀 다음 질문이 열리면 이어서 보여 준다 */
  if(sheet==='form'&&m.quiz?.q?.i!==formQ){const go=!!m.quiz?.q;close();if(go)openForm()}
  if(m.share?.card&&!was.share?.card&&inner())openShared();
  const scene=was.scene?.n!==m.scene?.n;if(moved&&m.twist&&inner()&&team){cardOf='';show('movie',pic(m.twist,'새로운 단서'))}
  /* 전광판을 크게 보고 있으면 운영자가 넘기는 장면을 따라간다 */
  if((sheet==='movie'||sheet==='board')&&cardOf==='board'&&was.show?.n!==m.show?.n){if(m.show)openBoard();else close()}
  if((moved&&['reveal','result'].includes(m.ph)||(scene&&m.ph==='reveal'))&&inner()&&team)openBoard();
  ui()}
function card(x){if(!scout()||roomAt()===null)return;cardOf='room';show('card',cardHtml(x.card,`${x.round}차 조사 · 조사방 ${x.room}`))}

function put(x,z,yaw){me.x=X(x);me.z=z;me.yaw=yaw??Math.PI;A.snap()}
$('map2').innerHTML=`<rect width="42" height="26" fill="#5d7078"/>`+rooms.map((r,i)=>`<rect id="r${i}" x="${i*6+.3}" y=".3" width="5.4" height="5.4" fill="#8b979c"/><text x="${r.x}" y="4.6" font-size="4.4" text-anchor="middle" fill="#fff" font-family="Do Hyeon">${i+1}</text>`).join('')+`<rect x=".3" y="17.3" width="14.4" height="8.4" fill="#c9584f"/><rect x="27.3" y="17.3" width="14.4" height="8.4" fill="#4f86cf"/><rect x="15.4" y="6.4" width="11.2" height="1.4" fill="#ffcf4a"/><circle id="dot2" r="1.3" fill="${TEAM.red}" stroke="#fff" stroke-width=".6"/>`;
const ray=new T.Raycaster();gates();paintBoard();
return{OX,W,D,inner,board,boardMats,running,set,card,get state(){return m},
  setTeam(t){team=t;setTeam(t);ui()},wire:f=>{wire=x=>f({t:'h1',...x})},
  busy:()=>sheet!==null||!!A.tv?.big(),close,
  enter(){put(18+Math.random()*6,19.5+Math.random()*3);if(!running())say('제1 게임관에 들어왔습니다.');ui()},
  aborted(){close();ui()},
  bounds(){me.x=Math.min(X(W-.6),Math.max(X(.6),me.x));me.z=Math.min(D-.6,Math.max(.6,me.z))},
  prompt(){const x=lx(),r=roomAt(),z=quiz();if(!team)return'';
    if(r!==null)return scout()?'카드 보기':'';
    if(ph()==='meet2'&&inMeet())return m.share?.card?'공유 카드 보기':m.share?.titles?'공유권 쓰기':'';
    if(z&&inHall()){if(z.turn===team)return'답하기';if(!z.turn&&!(z.wait>0))return'도전하기'}
    if(me.z>23&&x>16&&x<26&&!running())return'나가기';
    if((me.z<10&&x>15&&x<27)||(m.show&&inHall()))return'전광판 보기';
    return''},
  act(){switch(this.prompt()){case'카드 보기':return wire({do:'card'});case'공유권 쓰기':return openShare();case'공유 카드 보기':return openShared();case'답하기':return openForm();
    case'도전하기':return show('ask1','<h2>정답에 도전할까요?</h2><p>질문이 차례로 나옵니다. 틀리거나 시간이 지나면 기회가 상대 팀으로 넘어가요.</p><div class="row"><button id="send">도전하기</button></div>'),$('send').onclick=()=>{close();wire({do:'claim'})};
    case'전광판 보기':return openBoard();case'나가기':return A.leave()}},
  /* 전광판을 직접 눌렀는지 */
  tap(nx,ny){ray.setFromCamera({x:nx,y:ny},cam);if(faceM.opacity>.6&&ray.intersectObject(board).length){openBoard();return true}return false},
  tick(){if(sheet&&!inner())close();ui()},
  frame(dt,now){const r=roomAt(),k=m.ph+':'+r;
    if(team&&r!==null&&running()&&!m.paused&&!sheet&&lastKey!==k&&me.z<4.9){lastKey=k;if(scout())wire({do:'card'});else say('지금은 카드를 볼 수 없는 시간입니다.')}if(r===null)lastKey='';
    let t=null;if(team&&inner()&&running()&&!sheet){if(ph()==='meet1'&&!inMeet())t=[team==='red'?7.5:34.5,19];if(quiz()?.turn===team&&!inHall())t=[21,11]}
    pin.visible=!!t;if(t)pin.position.set(X(t[0]),2.7+Math.sin(now*.004)*.2,t[1]);
    $('dot2').setAttribute('cx',lx());$('dot2').setAttribute('cy',me.z)}
};
}
