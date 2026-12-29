/* 참가자 접속: 입장 화면, 재접속, 다른 참가자 표시 */
export function net(A){const{S,me,person,LOOK,TEAM,SPAWN,setDoor,say,people}=A,$=i=>document.getElementById(i);
const code=new URLSearchParams(location.search).get('s')||'';let token=null,ws,id=null,look=null,team=null,sent=0,lastSent='',tries=0;
let login='';try{token=localStorage.getItem('vt-token')}catch{}
const keep=t=>{token=t;try{t?localStorage.setItem('vt-token',t):localStorage.removeItem('vt-token')}catch{}};
/* GitHub 입장 화면에서 넘어오면 접속 정보가 주소 끝(#t=)에 있다. 저장한 뒤 주소에서 지운다 */
if(!A.watch){const t=new URLSearchParams(location.hash.slice(1)).get('t');if(t){keep(t);history.replaceState(null,'',location.pathname+location.search)}}
/* 저장된 정보가 내 것일 때만 지운다 */
const forget=()=>{try{if(localStorage.getItem('vt-token')===token)localStorage.removeItem('vt-token')}catch{}token=null};
people.forEach(p=>S.remove(p.g));const others=new Map();
$('open').hidden=true;$('panel').hidden=true;
const face=L=>`<svg viewBox="0 0 60 64" aria-hidden="true"><path d="M14 64c0-16 6-22 16-22s16 6 16 22z" fill="${L.top}"/><circle cx="30" cy="27" r="17" fill="${L.skin}"/><path d="M12 27a18 18 0 0 1 36 0c-6-7-12-9-18-9s-12 2-18 9z" fill="${L.hair}"/>${L.hat===1?`<rect x="9" y="14" width="42" height="5" rx="2" fill="${L.top}"/>`:L.hat===2?`<circle cx="14" cy="11" r="7" fill="${L.hair}"/><circle cx="46" cy="11" r="7" fill="${L.hair}"/>`:L.hat===3?`<path d="M46 22c12 4 11 22 5 30-1-10-3-18-7-22z" fill="${L.hair}"/>`:L.hat===4?`<rect x="11" y="13" width="38" height="6" rx="3" fill="${L.leg}"/><circle cx="30" cy="7" r="6" fill="${L.leg}"/>`:''}<circle cx="24" cy="29" r="2.2"/><circle cx="36" cy="29" r="2.2"/></svg>`;
$('looks').innerHTML=LOOK.map((L,i)=>`<button type="button" data-i="${i}" aria-label="캐릭터 ${i+1}">${face(L)}</button>`).join('');
const pickLook=i=>{look=i;[...$('looks').children].forEach((b,k)=>b.setAttribute('aria-pressed',k===i))};
pickLook(Math.floor(Math.random()*LOOK.length));
$('looks').onclick=e=>{const b=e.target.closest('button');if(b){pickLook(+b.dataset.i);err('')}};
const teams=['red','blue'],tb=t=>$('t-'+t);
const pickTeam=t=>{team=t;teams.forEach(k=>tb(k).setAttribute('aria-pressed',k===t));err('')};teams.forEach(t=>tb(t).onclick=()=>pickTeam(t));
const err=t=>{$('jerr').textContent=t};$('nick').oninput=()=>err('');
/* 인터넷 접속이면 입장 화면은 GitHub 쪽 하나만 쓴다 */
function away(kicked){if(!login||!location.hostname.endsWith('.trycloudflare.com'))return false;stop=true;location.replace(`${login}?s=${encodeURIComponent(code)}&g=${location.hostname}${kicked?'&k=1':''}`);return true}
function form(on){$('join').hidden=!on;$('jbtn').disabled=false}
$('jform').onsubmit=e=>{e.preventDefault();const n=$('nick').value.trim();if([...n].length<2||[...n].length>8){err('닉네임은 2~8자로 입력해 주세요.');return $('nick').focus()}/* 팀과 캐릭터는 서버가 확인한다. 다시 온 사람은 닉네임만으로 이어진다 */
  if(!ws||ws.readyState!==1)return err('서버에 연결하는 중입니다. 잠시 후 다시 눌러 주세요.');$('nick').blur();$('jbtn').disabled=true;ws.send(JSON.stringify({t:'join',code,name:n,look,team}))};
function drop(o){S.remove(o.g);o.g.traverse(m=>{if(m.isSprite){m.userData.gone=true;m.material.map?.dispose();m.material.dispose()}})}
function mine(p){if(me.g)S.remove(me.g);Object.assign(me,person(p.look,p.team,p.name));me.x=p.x;me.z=p.z;me.yaw=p.yaw;A.setHome(A.spawnAt?A.spawnAt(p.slot):SPAWN[p.slot]);A.snap();$('dot').setAttribute('fill',TEAM[p.team]);A.setTeam?.(p.team);id=p.id;const o=others.get(id);if(o){drop(o);others.delete(id)}}
/* 관전 화면(/watch): 운영자 권한으로 접속해 보기만 한다 */
const WATCH=A.watch;if(WATCH){me.g.visible=false;A.setTeam?.(null)}
A.game.wire(x=>{if(id&&ws?.readyState===1)ws.send(JSON.stringify(x))});
let known=[null,null,null,null];
/* 타이머: 서버가 준 남은 시간을 받아 화면에서 센다 */
let tm=null,warned=false;const leftMs=()=>tm.state==='run'?Math.max(0,tm.end-Date.now()):tm.left;
function timer(m){if(!m)return;const was=tm?.state;tm={state:m.state,left:m.left,end:Date.now()+m.left};if(m.left>60500)warned=false;else if(was===undefined)warned=true;
  if(id&&was!==undefined&&was!==m.state){if(m.state==='run')say(was==='pause'?'타이머가 다시 시작되었습니다.':'타이머가 시작되었습니다!');if(m.state==='pause')say('타이머가 잠시 멈췄습니다.');if(m.state==='end')say('시간이 끝났습니다!',8000)}tick()}
function tick(){if(!tm)return;const on=tm.state!=='off',s=Math.ceil(leftMs()/1000);$('timer').hidden=!on;document.body.classList.toggle('timed',on);if(!on)return;
  $('tname').textContent={run:'남은 시간',pause:'일시정지',end:'시간 종료'}[tm.state];$('tleft').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  $('timer').classList.toggle('last',s<=10);$('timer').classList.toggle('run',tm.state==='run');
  if(tm.state==='run'&&!warned&&s<=60){warned=true;if(id&&s>50)say('1분 남았습니다.')}}
setInterval(tick,200);
const H={
  timer,
  video:m=>A.tv?.set(m),h1:m=>A.game.set(m),h1gm:m=>WATCH&&A.cue(m),h1card:m=>A.game.card(m),h1say:m=>say(m.text,5000),
  lobby(m){login=m.login||'';if(!$('join').hidden&&away())return;teams.forEach(t=>{const full=m.max>0&&m[t]>=m.max;tb(t).disabled=full;tb(t).lastElementChild.textContent=full?`${m.max}명 마감`:m.max>0?`${m[t]} / ${m.max}명`:`${m[t]}명`;if(full&&team===t){team=null;tb(t).setAttribute('aria-pressed',false)}})},
  you(m){const first=!id;keep(m.token);mine(m.me);form(false);if(m.again)say(`${m.me.name}님, 쓰던 팀과 캐릭터로 다시 들어왔습니다.`,5000);else if(first)say(`${m.me.name}님, 광장에 도착했습니다. 가고 싶은 쪽을 누르고 있으면 걸어갑니다.`,5000);else if(tries)say('다시 연결되었습니다.')
    tries=0},
  no(m){if(WATCH)return say(m.why,60000);$('jbtn').disabled=false;err(m.why);if(m.field==='name')$('nick').focus()},
  gone(m){forget();id=null;others.forEach(drop);others.clear();if(me.g)me.g.visible=false;if(away(m.kicked))return;form(true);if(m.kicked)err('운영자가 내보냈거나 세션이 끝났습니다.')},
  /* 이 탭이 가진 정보만 지운다. 저장된 접속 정보는 새 탭이 쓰고 있으므로 남겨 둔다 */
  moved(){token=null;stop=true;say('다른 화면에서 접속해 이 화면은 연결을 끊었습니다.',60000)},
  tp(m){me.x=m.x;me.z=m.z;A.snap();if(m.home)say('광장으로 돌아왔습니다.')},
  roster(m){const seen=new Set();for(const p of m.players){if(p.id===id||!p.on)continue;seen.add(p.id);let o=others.get(p.id);if(o&&(o.team!==p.team||o.name!==p.name)){drop(o);o=null}
      if(!o){o={...person(p.look,p.team,p.name),team:p.team,name:p.name,x:p.x,z:p.z,tx:p.x,tz:p.z,yaw:p.yaw,ty:p.yaw,step:0};others.set(p.id,o)}}
    for(const[k,o]of others)if(!seen.has(k)){drop(o);others.delete(k)}
    const opened=m.doors.filter((d,i)=>d&&!known[i]).length;m.doors.forEach((d,i)=>{if(known[i]!==d){setDoor(i+1,d,!d||opened>1);known[i]=d}});if(opened>1)say(`게임관 ${opened}곳이 개방되었습니다. 이동해 주세요!`);timer(m.timer);A.tv?.set(m.video);$('who').textContent=`접속 ${m.players.filter(p=>p.on).length}명`},
  p(m){for(const[k,x,z,y]of m.p){const o=others.get(k);if(o){o.tx=x;o.tz=z;o.ty=y}}}};
let stop=false;
function connect(){ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  ws.onopen=()=>{$('off').hidden=true;if(WATCH)return ws.send(JSON.stringify({t:'gm',key:location.hash.slice(1)}));if(token)ws.send(JSON.stringify({t:'back',token}));else form(true)};
  ws.onmessage=e=>{const m=JSON.parse(e.data);H[m.t]?.(m)};
  ws.onclose=()=>{if(stop)return;tries++;$('off').hidden=false;$('jbtn').disabled=false;setTimeout(connect,Math.min(5000,800*tries))}}
connect();
return{frame(dt,now){
  if(id&&ws.readyState===1&&now-sent>80){const s=[me.x.toFixed(2),me.z.toFixed(2),me.yaw.toFixed(2)].join();if(s!==lastSent||now-sent>2000){ws.send(JSON.stringify({t:'m',x:me.x,z:me.z,yaw:me.yaw}));lastSent=s;sent=now}}
  for(const o of others.values()){const dx=o.tx-o.x,dz=o.tz-o.z,l=Math.hypot(dx,dz),q=l>6?1:Math.min(1,dt*11);o.x+=dx*q;o.z+=dz*q;o.yaw+=Math.atan2(Math.sin(o.ty-o.yaw),Math.cos(o.ty-o.yaw))*Math.min(1,dt*12);
    o.step=l>.06?o.step+dt*11:0;const w=Math.sin(o.step)*.7;o.legs[0].rotation.x=w;o.legs[1].rotation.x=-w;o.arms[0].rotation.x=-w;o.arms[1].rotation.x=w;o.g.position.set(o.x,0,o.z);o.g.rotation.y=o.yaw}},
  h1:(d,x)=>{if(ws?.readyState===1)ws.send(JSON.stringify({t:'h1',do:d,...x}))},others,get id(){return id},ws:()=>ws}}
