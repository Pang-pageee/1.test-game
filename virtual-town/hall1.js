/* 제1 게임관: 7대7 추리 대결의 진행. 카드와 정답은 서버만 갖고, 볼 수 있는 사람에게만 보낸다 */
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
export const PHASES=['ready','intro','scout1','meet1','scout2','meet2','quiz','reveal','result'];
const NAME={ready:'게임 준비',intro:'사건 소개',scout1:'1차 조사',meet1:'1차 회의',scout2:'2차 조사',meet2:'최종 회의',quiz:'정답 대결',reveal:'진상 공개',result:'결과'};
const TEAMS=['red','blue'],KO={red:'레드팀',blue:'블루팀'},other=t=>t==='red'?'blue':'red';
/* 단계 시간(초). 조사와 회의는 사건 파일의 minutes(분)로만 바꾼다. 예전 사건 파일의 seconds에 남은 5분, 10분은 쓰지 않는다 */
const SEC={scout1:900,meet1:1200,scout2:900,meet2:1200,scene:45,turn:180,share:60,again:120};
/* 사건 파일이 없으면 견본으로 돌아간다 */
const sample=()=>({title:'견본 사건',intro:['사건 파일(case-hall1.json)이 없어 견본으로 진행합니다.'],suspects:[1,2,3,4,5,6,7].map(n=>({name:`용의자 ${n}`,role:'관계',height:170,hand:'오른손'})),
  cards:[1,2].map(r=>[1,2,3,4,5,6,7].map(n=>({title:`${r}차 카드 ${n}`,text:['단서가 들어갈 자리']}))),
  questions:[1,2,3,4,5].map(n=>({q:`견본 질문 ${n}`,options:['보기 1','보기 2'],answer:0})),hints:['견본 힌트'],reveal:[{title:'사건의 전말',text:'견본입니다.'}]});
/* 사건 파일 옆의 같은 이름 폴더에 그림을 둔다. 빠진 그림은 운영자 화면에 알린다 */
const names=c=>[...c.intro,...c.cards.flat(),...c.reveal].flatMap(x=>[x?.image,x?.image2]).concat(c.people,c.twist).filter(Boolean);
function images(c,file){const dir=file.replace(/\.json$/i,''),m=new Map(),miss=[];for(const n of new Set(names(c))){try{if(path.basename(n)!==n)throw 0;m.set(n,{buf:fs.readFileSync(path.join(dir,n)),id:crypto.randomBytes(12).toString('base64url'),type:/\.png$/i.test(n)?'image/png':'image/jpeg'})}catch{miss.push(n)}}return{m,miss}}
export function loadCase(file){let c;try{c=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))}catch(e){return{c:sample(),broken:e.code!=='ENOENT',why:e.code==='ENOENT'?'사건 파일이 없어 견본으로 진행합니다. case-hall1.json을 virtual-town 폴더에 넣어 주세요.':'사건 파일을 읽지 못해 견본으로 진행합니다. case-hall1.json의 쉼표와 따옴표를 확인해 주세요.'}}
  const A=Array.isArray,str=s=>typeof s==='string',ok=c&&str(c.title)&&A(c.intro)&&A(c.suspects)&&A(c.cards)&&c.cards.length===2&&c.cards.every(r=>A(r)&&r.length===7&&r.every(k=>k&&str(k.title)&&A(k.text)))&&A(c.questions)&&c.questions.length>=2&&c.questions.every(q=>q&&str(q.q)&&A(q.options)&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length)&&A(c.hints)&&A(c.reveal)&&c.reveal.length>0;
  return ok?{c,why:''}:{c:sample(),broken:true,why:'사건 파일에 빠진 항목이 있어 견본으로 진행합니다.'}}

export function hall1({players,gms,send,file,box,place,open,stopVideo}){
let C,why,broken,IMG,st,one=true; /* one: 한 사람이 방 하나만, 끄면 누구나 모든 방 */
function load(){({c:C,why,broken}=loadCase(file));const r=images(C,file);IMG=r.m;if(r.miss.length)why=`${path.basename(file).replace(/\.json$/i,'')} 폴더에 그림이 없습니다: ${r.miss.slice(0,4).join(', ')}${r.miss.length>4?` 외 ${r.miss.length-4}개`:''}`}
load();
const url=n=>n&&IMG.has(n)?'/clue/'+IMG.get(n).id:'',view=k=>({title:k.title,text:k.text,img:url(k.image),img2:url(k.image2)}),has=(k,n)=>k.image===n||k.image2===n;
/* 그림 주소는 지금 볼 수 있는 단계에서만 열린다 */
function clue(id){for(const[n,g]of IMG)if(g.id===id){const r=round(),open=(st.show&&(C.intro[st.show.i]?.image===n))||running()&&(n===C.people||(st.i>=PHASES.indexOf('scout2')&&n===C.twist)||(r>=0&&!st.paused&&C.cards[r].some(k=>has(k,n)))||TEAMS.some(t=>st.share[t]?.left>0&&has(st.share[t].card,n))||(ph()==='reveal'&&C.reveal.some(k=>k.image===n)));return open?g:null}return null}
/* 운영자가 카드를 바꾸면 사건 파일과 그림 폴더에 저장한다. 읽지 못한 사건 파일은 덮어쓰지 않는다 */
const dir=file.replace(/\.json$/i,'');
function save(){if(broken)throw new Error('사건 파일에 문제가 있어 저장할 수 없습니다. 먼저 case-hall1.json을 고쳐 주세요.');const t=file+'.tmp';fs.writeFileSync(t,JSON.stringify(C,null,1));fs.renameSync(t,file);if(!IMG.size||/견본/.test(why))why=''}
function drop(n){if(/^up-/.test(n||'')){IMG.delete(n);fs.rmSync(path.join(dir,n),{force:true})}}
/* 방 하나에 그림을 두 장까지 넣는다. s가 2면 둘째 장 */
const slot=s=>+s===2?['image2','orig2']:['image','orig'];
function setCard(r,n,buf,s){const c=C.cards[r]?.[n],[I,O]=slot(s);if(!c)throw new Error('없는 카드입니다.');
  const png=buf.length>8&&buf.readUInt32BE(0)===0x89504e47,jpg=buf.length>3&&buf[0]===0xff&&buf[1]===0xd8;if(!png&&!jpg)throw new Error('JPG나 PNG 그림만 올릴 수 있습니다.');
  if(broken)save();const name=`up-${r+1}-${n+1}-${crypto.randomBytes(4).toString('hex')}.${png?'png':'jpg'}`,old=c[I]||'';fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,name),buf);
  c[O]??=old;c[I]=name;IMG.set(name,{buf,id:crypto.randomBytes(12).toString('base64url'),type:png?'image/png':'image/jpeg'});save();drop(old);push()}
function edit(m){const c=C.cards[m.r]?.[m.n],text=String(m.text??'').replace(/[\u0000-\u001f]/g,' ').trim();
  const[I,O]=slot(m.s);if(m.do==='cardReset'&&c&&c[O]!==undefined){const old=c[I];if(c[O])c[I]=c[O];else delete c[I];delete c[O];save();drop(old);push()}
  if(m.do==='cardTitle'&&c&&text){c.title=text.slice(0,30);save();push()}
  if(m.do==='hintText'&&C.hints[m.n]!==undefined&&text){C.hints[m.n]=text.slice(0,120);save();push()}}
const movie=()=>typeof C.intro[0]==='object';
const fresh=()=>({i:0,left:0,paused:false,scene:0,show:null,picks:[{red:{},blue:{}},{red:{},blue:{}}],share:{red:null,blue:null},hints:[],winner:null,
  quiz:{turn:null,left:0,passed:false,wait:0,prog:{red:0,blue:0},pub:0,fin:{red:null,blue:null},first:null}});
st=fresh();
const ph=()=>PHASES[st.i],running=()=>st.i>0,sec=k=>/^(scout|meet)/.test(k)?(C.minutes?.[k]>0?C.minutes[k]*60:SEC[k]):C.seconds?.[k]??SEC[k],LAST=()=>C.questions.length-1;
const team=t=>[...players.values()].filter(p=>p.team===t),round=()=>ph()==='scout1'?0:ph()==='scout2'?1:-1;
/* 팀이 7명보다 적으면 한 사람이 볼 수 있는 방을 늘려 7장을 모두 볼 수 있게 한다 */
const quota=t=>Math.max(1,Math.ceil(7/Math.max(1,team(t).filter(p=>p.ws).length)));
const owner=(r,t,i)=>{const id=st.picks[r][t][i];return players.get(id)?.team===t?id:null};
const mineN=(r,p)=>[0,1,2,3,4,5,6].filter(i=>owner(r,p.team,i)===p.id).length;
const roomOf=p=>p.x>box.x0&&p.x<box.x1&&p.z>.2&&p.z<6?Math.min(6,Math.max(0,Math.floor((p.x-box.x0)/6))):-1;
const inHall=p=>p.x>box.x0&&p.x<box.x1&&p.z>=5.9&&p.z<=17.1;
const pubQ=i=>({i,q:C.questions[i].q,options:C.questions[i].options});
const quizOn=()=>ph()==='meet2'||ph()==='quiz';
function state(p){const r=round(),z=st.quiz,s=p&&st.share[p.team],m={t:'h1',ph:ph(),name:NAME[ph()],left:st.left,paused:st.paused,hints:st.hints.map(i=>C.hints[i]),winner:st.winner};
  if(st.show)m.show=movie()?{img:url(C.intro[st.show.i].image),n:st.show.i+1,of:C.intro.length}:{h:C.title,l:C.intro,n:1,of:1};
  if(!running())return m;
  Object.assign(m,{title:C.title,suspects:C.suspects,people:url(C.people)});
  if(ph()==='scout2'&&C.twist)m.twist=url(C.twist);
  if(p&&r>=0&&!one){m.rooms=[0,0,0,0,0,0,0];m.free=true}
  if(p&&r>=0&&one){const full=mineN(r,p)>=quota(p.team);m.rooms=[0,1,2,3,4,5,6].map(i=>{const o=owner(r,p.team,i);return o===p.id?1:o||full?2:0})}
  if(p)m.share={used:!!s,left:s?.left||0,card:s?.left>0?view(s.card):null,titles:ph()==='meet2'&&!s?C.cards.map(l=>l.map(k=>k.title)):null};
  if(quizOn())m.quiz={turn:z.turn,left:z.left,wait:z.wait,prog:z.prog,total:C.questions.length,first:z.first,q:p&&z.turn===p.team?pubQ(z.prog[p.team]):null,open:C.questions.slice(0,z.pub).map(q=>q.q)};
  if(ph()==='reveal')m.scene={...C.reveal[st.scene],img:url(C.reveal[st.scene].image),n:st.scene+1,of:C.reveal.length};
  if(ph()==='result')m.answers=C.questions.map(q=>({q:q.q,a:q.options[q.answer]}));
  return m}
function gmState(){const nm=id=>players.get(id)?.name||'',z=st.quiz;return{t:'h1gm',ph:ph(),name:NAME[ph()],step:more(),next:running()&&st.i<PHASES.length-1?(more()?'다음 장면':NAME[PHASES[st.i+1]]):'',left:st.left,paused:st.paused,why,title:C.title,
  picks:st.picks.map((_,r)=>Object.fromEntries(TEAMS.map(t=>[t,[0,1,2,3,4,5,6].map(i=>nm(owner(r,t,i)))]))),share:Object.fromEntries(TEAMS.map(t=>[t,st.share[t]?.card.title||''])),
  one,hints:st.hints,hintList:C.hints,canHint:quizOn(),show:st.show&&{n:st.show.i+1,auto:st.show.auto,image:C.intro[st.show.i]?.image||''},showOf:movie()?C.intro.length:1,quiz:{turn:z.turn,left:z.left,wait:z.wait,prog:z.prog,first:z.first},total:C.questions.length,winner:st.winner,cards:C.cards.map(l=>l.map(k=>({title:k.title,text:k.text,image:k.image||'',changed:k.orig!==undefined,image2:k.image2||'',changed2:k.orig2!==undefined}))),questions:C.questions.map(q=>({q:q.q,a:q.options[q.answer]}))}}
const scenes=()=>ph()==='reveal'?C.reveal:null,more=()=>st.scene<(scenes()?.length||0)-1,sceneSec=()=>scenes()?.[st.scene].sec||sec('scene');
const tell=p=>send(p.ws,state(p));
const tellGm=w=>{for(const g of w?[w]:gms()){send(g,state(null));send(g,gmState())}};
const push=()=>{for(const p of players.values())tell(p);tellGm()};
const cry=(text,t)=>{for(const p of players.values())if(!t||p.team===t)send(p.ws,{t:'h1say',text});if(!t)for(const g of gms())send(g,{t:'h1say',text})};

/* 자리: 회의실은 자기 팀 탁자 둘레, 홀은 전광판 앞 */
const each=(f,who=()=>true)=>{const n={red:0,blue:0};for(const p of players.values())if(who(p))f(p,n[p.team]++)};
const toMeet=()=>each((p,i)=>{const a=(i%7)/7*Math.PI*2+Math.PI/2,k=1+Math.floor(i/7)*.12;place(p,box.x0+(p.team==='red'?7.5:34.5)+Math.cos(a)*3.6*k,21.5+Math.sin(a)*2.2*k)});
const toHall=who=>each((p,i)=>place(p,box.x0+21+(i%7-3)*2.1,(p.team==='red'?10.4:12.6)+Math.floor(i/7)*.9),who);
function phase(id){st.show=null;st.i=PHASES.indexOf(id);st.scene=0;st.left=scenes()?sceneSec():id==='intro'?0:sec(id)||0; /* 사건 소개는 운영자가 넘길 때까지 기다린다 */
  for(const t of TEAMS)if(st.share[t])st.share[t].left=0;
  if(id==='intro'||id==='reveal')toHall();if(id==='meet1'||id==='meet2')toMeet();
  cry(id==='result'?'게임이 끝났습니다.':`${NAME[id]} 시작!`);push()}
/* 사건 전개: 운영자가 직접 전광판에 튼다. 자동으로 넘기거나 한 장면씩 넘긴다 */
function show(i,auto){const n=movie()?C.intro.length:1;if(!Number.isInteger(i)||i<0||i>=n)st.show=null;else{const first=!st.show;st.show={i,auto:!!auto,left:C.intro[i]?.sec||15};if(first){stopVideo();cry('전광판에 사건 전개가 나옵니다. 전광판을 누르면 크게 볼 수 있어요.')}}push()}
function start(){load();st=fresh();open();phase('intro')}
function stop(){if(!running())return;st=fresh();push()}
function next(){if(!running())return;const id=ph();if(id==='result')return;
  if(more()){st.scene++;st.left=sceneSec();return push()}
  phase(PHASES[st.i+1])}

/* 정답 대결 */
function give(t,passed){Object.assign(st.quiz,{turn:t,left:t?sec('turn'):0,passed})}
function win(t,text){st.winner=t;cry(text);phase('reveal')}
function judge(){const z=st.quiz,a=C.questions[LAST()].answer,ok=TEAMS.filter(t=>z.fin[t]===a);
  if(ok.length===2)return win(z.first,`두 팀 모두 정답! 먼저 답한 ${KO[z.first]}이 이겼습니다.`);
  if(ok.length===1)return win(ok[0],`${KO[ok[0]]}이 범인을 맞혀 이겼습니다!`);
  Object.assign(z,{fin:{red:null,blue:null},first:null,wait:sec('again')});give(null,false);cry('두 팀 모두 틀렸습니다. 다시 회의한 뒤 도전하세요.');push()}
function answer(p,m){const z=st.quiz,t=p.team,i=z.prog[t];if(z.turn!==t||m.i!==i||!Number.isInteger(m.v)||m.v<0||m.v>=C.questions[i].options.length)return;
  if(i===LAST()){z.fin[t]=m.v;z.first??=t;if(z.fin[other(t)]!==null)return judge();
    z.prog[other(t)]=LAST();z.pub=C.questions.length;give(other(t),true);cry(`${KO[t]}이 마지막 답을 냈습니다. ${KO[other(t)]}도 답을 내세요.`);return push()}
  if(m.v===C.questions[i].answer){z.prog[t]++;give(t,z.passed);cry(`${KO[t]}이 ${i+1}번을 맞혔습니다!`);return push()}
  z.pub=Math.max(z.pub,i+1);give(other(t),true);cry(`${KO[t]}이 ${i+1}번을 틀렸습니다. 기회가 ${KO[other(t)]}으로 넘어갑니다.`);push()}
function timeout(){const z=st.quiz,t=z.turn,o=other(t);z.pub=Math.max(z.pub,z.prog[t]+1);
  if(z.fin[o]!==null){z.fin[t]=-1;return judge()}
  if(z.passed){give(null,false);cry('시간이 지났습니다. 이제 어느 팀이든 도전할 수 있습니다.')}else{give(o,true);cry(`${KO[t]}의 시간이 끝나 기회가 ${KO[o]}으로 넘어갑니다.`)}push()}

function play(p,m){if(!running())return;const say=text=>send(p.ws,{t:'h1say',text}),t=p.team;
  if(st.paused)return say('일시정지 중입니다.');
  if(m.do==='card'){const r=round(),i=roomOf(p);if(r<0||i<0)return;if(!one){(st.picks[r][t][i]??=p.id);tellGm();return send(p.ws,{t:'h1card',room:i+1,round:r+1,card:view(C.cards[r][i])})}
    const o=owner(r,t,i);
    if(o&&o!==p.id)return say('이 방은 팀원이 이미 조사했습니다. 다른 방으로 가 주세요.');
    if(!o){if(mineN(r,p)>=quota(t))return say('이번 조사에서는 다른 방을 볼 수 없습니다.');st.picks[r][t][i]=p.id;for(const q of team(t))tell(q);tellGm()}
    return send(p.ws,{t:'h1card',room:i+1,round:r+1,card:view(C.cards[r][i])})}
  if(m.do==='share'){if(ph()!=='meet2'||st.share[t])return;const c=C.cards[m.r]?.[m.n];if(!c)return;st.share[t]={card:c,left:sec('share')};cry(`${p.name}님이 공유권을 썼습니다.`,t);for(const q of team(t))tell(q);return tellGm()}
  if(!quizOn()||!inHall(p))return;
  if(m.do==='claim'){const z=st.quiz;if(z.turn||z.wait>0)return;give(t,false);cry(`${KO[t]}이 정답에 도전합니다!`);return push()}
  if(m.do==='answer')answer(p,m)}
function gm(m){if(/^(card|hintText)/.test(m.do))return edit(m);if(m.do==='show')return show(m.i,m.auto);if(m.do==='one'){one=!!m.on;return push()}
  if(m.do==='start'&&!running())start();/* 끝내도 광장으로 보내지 않고, 안에 있던 사람을 전광판 앞에 모은다. 문은 열어 둔다 */
  if(m.do==='stop'&&running()){stop();toHall(p=>p.x>box.x0&&p.x<box.x1);cry('게임이 끝났습니다. 전광판 앞에 모여 주세요.')}if(m.do==='next')next();
  if(m.do==='pause'&&running()){st.paused=!st.paused;push()}
  /* 도전 중이면 화면에 보이는 답변 시간을, 아니면 단계 시간을 바꾼다 */
  if(m.do==='add'&&running()&&(m.sec===60||m.sec===-60)){const o=st.quiz.turn?st.quiz:st;if(o.left>0&&o.left+m.sec>0){o.left+=m.sec;push()}}
  if(m.do==='hint'&&(ph()==='meet2'||ph()==='quiz')&&C.hints[m.n]!==undefined&&!st.hints.includes(m.n)){st.hints.push(m.n);cry(`힌트: ${C.hints[m.n]}`);push()}}
let at=Date.now();setInterval(()=>{const now=Date.now(),d=(now-at)/1000;at=now;
  const w=st.show;if(w?.auto&&movie()&&w.i<C.intro.length-1&&(w.left-=d)<=0)show(w.i+1,true);
  if(!running()||st.paused)return;
  for(const t of TEAMS){const s=st.share[t];if(s?.left>0&&(s.left-=d)<=0){s.left=0;for(const q of team(t))tell(q);tellGm()}}
  const z=st.quiz;if(quizOn()){if(z.wait>0&&(z.wait-=d)<=0){z.wait=0;cry('다시 도전할 수 있습니다.');push()}if(z.turn&&(z.left-=d)<=0)timeout()}
  if(st.left>0&&(st.left-=d)<=0){st.left=0;next()}},200).unref();
return{clue,setCard,image:n=>IMG.get(n),hideShow:()=>{if(st.show)show(-1)},running,play,gm,stop,tell,tellGm,push}}
