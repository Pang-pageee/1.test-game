/* Virtual Town 서버: 입장, 팀 정원, 위치 동기화, 게임관 문, GM 권한 */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';import {spawn} from 'node:child_process';
import {pipeline} from 'node:stream';import {WebSocketServer} from 'ws';import QR from 'qrcode';import {hall1} from './hall1.js';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'public'),PORT=+process.env.PORT||3000;
const GM_KEY=process.env.GM_KEY||crypto.randomBytes(9).toString('base64url');
const newToken=()=>crypto.randomBytes(18).toString('base64url');
const newCode=()=>crypto.randomBytes(4).toString('hex');
let code=process.env.SESSION_CODE||newCode();
/* 팀 정원: MAX_PER_TEAM을 주면 그 인원까지만, 없거나 0이면 제한 없음 */
const MAX=Math.max(0,Math.floor(+process.env.MAX_PER_TEAM||0)),LOOKS=16,AWAY=(+process.env.AWAY_SECONDS||180)*1000,SPEED=6,players=new Map(),gms=new Set();
/* 타이머: 남은 시간의 기준은 서버. state는 off, run, pause, end */
const timer={state:'off',left:0,end:0,close:true};let timerH;
const timerMsg=()=>({t:'timer',state:timer.state,left:timer.state==='run'?Math.max(0,timer.end-Date.now()):timer.left});
function setTimer(state,left=0){clearTimeout(timerH);timer.state=state;timer.left=left;if(state==='run'){timer.end=Date.now()+left;timerH=setTimeout(timeUp,left)}}
function timeUp(){setTimer('end');/* 추리 게임이 진행 중이면 제1 게임관은 닫지 않는다 */if(timer.close)closeHalls(duel.running()?[1,2,3]:[0,1,2,3]);sync();console.log('타이머 종료')}
/* 문을 닫고 안에 있던 사람은 광장으로 보낸다 */
function closeHalls(l){if(l.includes(0))duel.stop();for(const i of l)doors[i]=false;for(const p of players.values())if(l.some(i=>inHall(p,i)))home(p)}
/* 제1 게임관의 큰 실내: 마을 밖 별도 좌표에 있다 (crime.js의 OX, W, D와 같은 값) */
const IN1={x0:240,x1:282,z0:0,z1:26},in1=p=>p.x>IN1.x0&&p.x<IN1.x1&&p.z>IN1.z0&&p.z<IN1.z1;
const inHall=(p,i)=>inside(p,HALLS[i])||(i===0&&in1(p));
/* 전광판 영상: videos 폴더의 파일만 튼다. 참가자는 지금 틀어 둔 영상의 임시 주소만 받는다 */
const VDIR=path.join(path.dirname(ROOT),'videos'),VTYPE={'.mp4':'video/mp4','.m4v':'video/mp4','.mov':'video/mp4','.webm':'video/webm'},VMAX=1024**3;
const videoFiles=()=>{try{return fs.readdirSync(VDIR,{withFileTypes:true}).filter(e=>e.isFile()&&VTYPE[path.extname(e.name).toLowerCase()]).map(e=>e.name).sort((a,b)=>a.localeCompare(b,'ko'))}catch{return[]}};
/* 휴대폰에서 검게 나올 수 있는 아이폰 고효율(HEVC) 영상을 찾는다. MP4의 moov 칸에 적힌 형식 이름만 읽는다 */
const heavy=new Map();
function hevc(name){let fd;try{const f=path.join(VDIR,name),{size,mtimeMs}=fs.statSync(f),k=name+size+mtimeMs;if(heavy.has(k))return heavy.get(k);let bad=false;fd=fs.openSync(f,'r');const h=Buffer.alloc(16);
  for(let at=0,i=0;at+8<=size&&i<200;i++){fs.readSync(fd,h,0,16,at);let n=h.readUInt32BE(0);if(n===1)n=Number(h.readBigUInt64BE(8));if(n===0)n=size-at;if(n<8)break;
    if(h.toString('latin1',4,8)==='moov'){const b=Buffer.alloc(Math.min(n,size-at,32<<20));fs.readSync(fd,b,0,b.length,at);bad=['hvc1','hev1','dvh1','dvhe'].some(t=>b.includes(t,0,'latin1'));break}at+=n}
  heavy.set(k,bad);return bad}catch{return false}finally{if(fd!==undefined)fs.closeSync(fd)}}
const video={state:'off',id:'',name:'',pos:0,at:0};
const videoPos=()=>video.state==='play'?video.pos+Date.now()-video.at:video.pos;
const videoMsg=()=>({t:'video',state:video.state,id:video.id,pos:videoPos()});
const tellVideos=ws=>{const list=videoFiles(),m={t:'videos',list,now:video.name,hevc:list.filter(hevc)};if(ws)return send(ws,m);for(const w of wss.clients)if(w.role==='gm')send(w,m)};
function setVideo(state,pos=0){Object.assign(video,{state,pos,at:Date.now()});if(state==='off')video.id=video.name=''}
function sendVideo(q,r,id){if(!video.id||id!==video.id){r.writeHead(404);return r.end()}
  const f=path.join(VDIR,video.name),size=fs.statSync(f).size,h={'X-Video-Size':size,'Content-Type':VTYPE[path.extname(f).toLowerCase()],'Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600'};
  /* 아이폰은 나눠 받기(Range)가 있어야 재생된다 */
  let a=0,b=size-1,part=false;const g=/^bytes=(\d*)-(\d*)$/.exec(q.headers.range||'');
  if(g&&(g[1]||g[2])){part=true;if(g[1]){a=+g[1];if(g[2])b=Math.min(b,+g[2])}else a=Math.max(0,size-+g[2]);if(a>b){r.writeHead(416,{'Content-Range':`bytes */${size}`});return r.end()}h['Content-Range']=`bytes ${a}-${b}/${size}`}
  h['Content-Length']=Math.max(0,b-a+1);r.writeHead(part?206:200,h);if(q.method==='HEAD'||!size)return r.end();pipeline(fs.createReadStream(f,{start:a,end:b}),r,()=>{})}
/* 운영자 화면에서 올린 영상을 videos 폴더에 저장한다 */
function saveVideo(q,r,u){const end=(c,t)=>{if(!r.headersSent)r.writeHead(c,{'Content-Type':'text/plain; charset=utf-8',Connection:'close'});r.end(t)};
  if(q.method!=='POST'||u.searchParams.get('key')!==GM_KEY)return end(403,'운영자만 올릴 수 있습니다.');
  const raw=(u.searchParams.get('name')||'').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').replace(/^\.+/,''),ext=path.extname(raw).toLowerCase(),name=[...path.basename(raw,path.extname(raw))].slice(0,60).join('')+ext;
  if(!VTYPE[ext]||name===ext)return end(400,'MP4, MOV, WEBM 영상만 올릴 수 있습니다.');
  if(+q.headers['content-length']>VMAX)return end(413,'영상은 1GB까지 올릴 수 있습니다.');
  if(name===video.name)return end(409,'지금 틀어 둔 영상입니다. 먼저 끄고 올려 주세요.');
  fs.mkdirSync(VDIR,{recursive:true});const tmp=path.join(VDIR,crypto.randomBytes(6).toString('hex')+'.part');let n=0;
  pipeline(q,async function*(s){for await(const c of s){if((n+=c.length)>VMAX)throw new Error('big');yield c}},fs.createWriteStream(tmp),e=>{
    try{if(e)throw e;fs.renameSync(tmp,path.join(VDIR,name));end(200,name);tellVideos()}catch{fs.rmSync(tmp,{force:true});if(!r.destroyed)end(500,'영상을 저장하지 못했습니다. 다시 올려 주세요.')}})}
const doors=[false,false,false,false],HALLS=[[10,8,1],[56,8,1],[10,40,-1],[56,40,-1]].map(([x,z,s])=>({x0:x,x1:x+14,z0:z,z1:z+12,cx:x+7,dz:s>0?z+11.8:z+.2}));
/* 시작 위치: 레드는 짝수, 블루는 홀수 자리 (index.html의 spawnAt과 같은 계산).
   분수 둘레 첫 원은 14자리, 사람이 늘면 바깥 원(최대 5겹)으로 넓히고, 그래도 넘치면 자리를 반 칸씩 엇갈려 다시 채운다 */
const spawnAt=i=>{let k=i,ring=0,r=5.4,n=14;while(k>=n&&ring<4){k-=n;ring++;r=5.4+1.6*ring;n=2*Math.round(7*r/5.4)}
  const lap=Math.floor(k/n);k%=n;r+=(lap%3)*.5;const a=(k+.5+(lap%2)*.5)/n*Math.PI*2;return{x:40+Math.cos(a)*r,z:30+Math.sin(a)*r}};
const count=t=>[...players.values()].filter(p=>p.team===t).length;
const freeSlot=t=>{if(MAX&&count(t)>=MAX)return -1;const used=new Set([...players.values()].map(p=>p.slot));for(let i=t==='red'?0:1;;i+=2)if(!used.has(i))return i};
const send=(ws,m)=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const pub=p=>({id:p.id,name:p.name,look:p.look,team:p.team,slot:p.slot,on:!!p.ws,x:p.x,z:p.z,yaw:p.yaw});
/* 끊긴 지 오래된 자리(기본 3분)는 팀이 꽉 찼을 때 새 참가자에게 내준다 */
const away=p=>!p.ws&&Date.now()-p.off>AWAY,busy=t=>[...players.values()].filter(p=>p.team===t&&!away(p)).length;
const lobby=()=>({t:'lobby',red:busy('red'),blue:busy('blue'),max:MAX,login});
const roster=()=>({t:'roster',players:[...players.values()].map(pub),doors,timer:timerMsg(),video:videoMsg()});
const all=m=>{for(const w of wss.clients)if(w.role)send(w,m)};
const sync=()=>{all(roster());for(const w of wss.clients)if(!w.role)send(w,lobby())};
const home=p=>{Object.assign(p,spawnAt(p.slot));send(p.ws,{t:'tp',x:p.x,z:p.z,home:true})};
/* 추리 게임. 사건 파일에는 정답이 있어 GitHub에 올리지 않고 서버 컴퓨터에만 둔다 */
const duel=hall1({players,gms:()=>[...wss.clients].filter(w=>w.role==='gm'),send,file:process.env.CASE_FILE||path.join(path.dirname(ROOT),'case-hall1.json'),box:IN1,
  place:(p,x,z)=>{p.x=x;p.z=z;p.yaw=Math.PI;send(p.ws,{t:'tp',x,z})},open:()=>{setTimer('off');doors[0]=true;sync()},stopVideo:()=>{if(video.state!=='off'){setVideo('off');all(videoMsg());tellVideos()}}});
/* 운영자 화면에서 올린 조사 카드 그림 */
function saveCard(q,r,u){const end=(c,t)=>{if(!r.headersSent)r.writeHead(c,{'Content-Type':'text/plain; charset=utf-8',Connection:'close'});r.end(t)};
  if(q.method!=='POST'||u.searchParams.get('key')!==GM_KEY)return end(403,'운영자만 올릴 수 있습니다.');
  const l=[];let n=0;q.on('error',()=>{});q.on('data',c=>{if((n+=c.length)>8*1024**2){end(413,'그림은 8MB까지 올릴 수 있습니다.');return q.destroy()}l.push(c)});
  q.on('end',()=>{try{duel.setCard(+u.searchParams.get('r'),+u.searchParams.get('n'),Buffer.concat(l),u.searchParams.get('s'));end(200,'ok')}catch(e){end(400,/[가-힣]/.test(e.message)?e.message:'그림을 저장하지 못했습니다.')}})}
const inside=(p,h)=>p.x>h.x0&&p.x<h.x1&&p.z>h.z0&&p.z<h.z1;
function addresses(){const a=[];for(const[n,l]of Object.entries(os.networkInterfaces()))for(const i of l||[])if(i.family==='IPv4'&&!i.internal)a.push({ip:i.address,s:(/virtual|vmware|vethernet|docker|wsl|tailscale|zerotier|bridge|br-|utun/i.test(n)?10:0)+(i.address.startsWith('192.168.')?0:i.address.startsWith('10.')?1:i.address.startsWith('169.254.')?20:3)});
  return[...(tunnel?[tunnel]:[]),...a.sort((x,y)=>x.s-y.s).map(x=>`http://${x.ip}:${PORT}`)]}
/* 인터넷 접속 모드: cloudflared가 임시 https 주소를 만들어 이 서버로 연결한다 */
const ONLINE=process.argv.includes('--online');let tunnel='',tstate=ONLINE?'wait':'off';
/* 입장 화면: GitHub Pages에 올린 index.html. 열리는지 확인한 뒤에만 쓰고, 안 열리면 게임 안의 입장 화면을 쓴다 */
const LOGIN_URL=process.env.LOGIN_URL??'https://pang-pageee.github.io/1.test-game/';let login='';
async function checkLogin(){if(!tunnel||!LOGIN_URL)return;let u='';try{const r=await fetch(LOGIN_URL,{signal:AbortSignal.timeout(8000),cache:'no-store'});if(r.ok&&(await r.text()).includes('virtual-town-login'))u=LOGIN_URL}catch{}
  if(u!==login){login=u;console.log(u?`\nGitHub 입장 화면을 씁니다.\n  ${u}\n`:'\nGitHub 입장 화면이 열리지 않아 게임 안의 입장 화면을 씁니다.\n');tellGm()}}
const entry=b=>login&&b===tunnel?`${login}?s=${code}&g=${new URL(tunnel).host}`:`${b}/?s=${code}`;
const gmInfo=()=>({t:'gmok',addresses:addresses(),code,net:tstate,login:login&&entry(tunnel)});
const tellGm=()=>{for(const w of wss.clients)if(w.role==='gm')send(w,gmInfo())};
function openTunnel(){const dir=path.dirname(ROOT),bin=process.env.CLOUDFLARED||['cloudflared.exe','cloudflared'].map(n=>path.join(dir,n)).find(f=>fs.existsSync(f))||'cloudflared';
  const c=spawn(bin,['tunnel','--no-autoupdate','--url',`http://127.0.0.1:${PORT}`],{stdio:['ignore','pipe','pipe'],windowsHide:true});let buf='',log='',done=false;
  const fail=why=>{if(done)return;done=true;tunnel='';tstate='fail';console.log(`\n인터넷 주소가 끊겼거나 만들지 못했습니다. ${why}\n${log.trim().split('\n').slice(-4).join('\n')}\n이 창을 닫고 다시 실행해 주세요.\n`);tellGm()};
  const hear=d=>{log=(log+d).slice(-4000);if(tunnel)return;buf=(buf+d).slice(-4000);const m=buf.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/);if(m){tunnel=m[0];tstate='on';checkLogin();setInterval(checkLogin,60000);console.log(`\n인터넷 주소가 준비되었습니다. 운영자 화면의 QR 코드로 5G나 LTE에서도 들어올 수 있습니다.\n  ${tunnel}\n`);tellGm()}};
  c.stdout.on('data',hear);c.stderr.on('data',hear);c.on('error',()=>fail('cloudflared 파일을 찾지 못했습니다.'));c.on('exit',()=>fail(''));
  const kill=()=>{done=true;c.kill()};process.on('exit',kill);for(const s of['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{kill();process.exit()})}

const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=http.createServer(async(q,r)=>{try{
  const u=new URL(q.url,'http://x');r.setHeader('X-Content-Type-Options','nosniff');r.setHeader('Referrer-Policy','no-referrer');
  if(u.pathname==='/qr'){if(u.searchParams.get('key')!==GM_KEY){r.writeHead(403);return r.end()}
    const b=u.searchParams.get('base')||'';if(!/^https?:\/\/[^\s/]+$/.test(b)){r.writeHead(400);return r.end()}
    r.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'no-store'});return r.end(await QR.toString(entry(b),{type:'svg',margin:2,errorCorrectionLevel:'M'}))}
  if(u.pathname.startsWith('/clue/')){const g=duel.clue(u.pathname.slice(6));if(!g){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':g.type,'Content-Length':g.buf.length,'Cache-Control':'no-store'});return r.end(g.buf)}
  if(u.pathname.startsWith('/video/'))return sendVideo(q,r,u.pathname.slice(7));
  if(u.pathname==='/h1card')return saveCard(q,r,u);
  if(u.pathname==='/h1img'){const g=u.searchParams.get('key')===GM_KEY&&duel.image(u.searchParams.get('f'));if(!g){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':g.type,'Cache-Control':'private, max-age=600'});return r.end(g.buf)}
  if(u.pathname==='/upload')return saveVideo(q,r,u);
  let f=decodeURIComponent(u.pathname);f=f==='/'||f==='/watch'?'/index.html':f==='/gm'?'/gm.html':f;
  if(f==='/solo'){r.writeHead(302,{Location:'/solo/'});return r.end()}
  /* 혼자 하는 추리 게임에는 사건 정답이 있다. 공개 폴더 밖에 두고 서버 컴퓨터에서만 연다 */
  let base=ROOT;if(f.startsWith('/solo/')){if(!(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.host||'')&&/^(::1|(::ffff:)?127\.0\.0\.1)$/.test(q.socket.remoteAddress||''))){r.writeHead(403,{'Content-Type':'text/plain; charset=utf-8'});return r.end('서버 컴퓨터에서만 열 수 있습니다.')}
    base=path.join(path.dirname(ROOT),'solo');f=f.slice(5);if(f==='/')f='/index.html'}
  const p=path.normalize(path.join(base,f));
  if(!p.startsWith(base+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){r.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return r.end('없는 주소입니다.')}
  r.writeHead(200,{'Content-Type':TYPE[path.extname(p)]||'application/octet-stream','Cache-Control':f.startsWith('/vendor/')?'max-age=86400':'no-cache'});fs.createReadStream(p).pipe(r)
}catch{r.writeHead(400);r.end()}});

const wss=new WebSocketServer({server,path:'/ws',maxPayload:2048});
wss.on('connection',ws=>{ws.alive=true;ws.n=0;ws.on('pong',()=>ws.alive=true);ws.on('error',()=>{});send(ws,lobby());
  ws.on('message',raw=>{if(++ws.n>60)return;let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;
    if(ws.role==='player')return play(ws.p,m,ws);if(ws.role==='gm')return gm(ws,m);
    if(m.t==='gm'){if(m.key!==GM_KEY)return send(ws,{t:'no',why:'운영자 주소가 올바르지 않습니다.'});ws.role='gm';send(ws,gmInfo());tellVideos(ws);send(ws,roster());return duel.tellGm(ws)}
    if(m.t==='back'){const p=[...players.values()].find(p=>p.token===m.token);if(!p)return send(ws,{t:'gone'});return enter(ws,p)}
    if(m.t==='join'){const no=(why,field)=>send(ws,{t:'no',why,field});
      if(m.code!==code)return no('만료된 입장 주소입니다. 화면의 QR 코드를 다시 스캔해 주세요.');
      const name=String(m.name||'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g,'').trim().normalize('NFC');
      if([...name].length<2||[...name].length>8)return no('닉네임은 2~8자로 입력해 주세요.','name');
      /* 연결이 끊긴 사람의 닉네임이면 그 자리를 그대로 이어받는다. 접속 정보는 새로 발급한다 */
      const old=[...players.values()].find(p=>p.name.toLowerCase()===name.toLowerCase());
      if(old?.ws)return no('지금 접속 중인 닉네임입니다. 방금 나갔다면 15초쯤 뒤에 다시 눌러 주세요.','name');
      if(old){old.token=newToken();return enter(ws,old,true)}
      if(!['red','blue'].includes(m.team))return no('팀을 골라 주세요.','team');
      const look=m.look;if(!Number.isInteger(look)||look<0||look>=LOOKS)return no('캐릭터를 골라 주세요.','look');
      let slot=freeSlot(m.team);if(slot<0){const g=[...players.values()].filter(p=>p.team===m.team&&away(p)).sort((a,b)=>a.off-b.off)[0];if(g){players.delete(g.id);slot=freeSlot(m.team)}}
      if(slot<0)return no(`이 팀은 ${MAX}명이 모두 찼습니다. 다른 팀을 골라 주세요.`,'team');
      const p={id:crypto.randomBytes(4).toString('hex'),token:newToken(),name,look,team:m.team,slot,yaw:.785,at:Date.now(),...spawnAt(slot)};
      players.set(p.id,p);enter(ws,p)}});
  ws.on('close',()=>{if(ws.p&&ws.p.ws===ws){ws.p.ws=null;ws.p.off=Date.now();sync()}})});
function enter(ws,p,again){if(p.ws&&p.ws!==ws){send(p.ws,{t:'moved'});p.ws.role=null;p.ws.p=null;p.ws.close()}
  p.ws=ws;ws.p=p;ws.role='player';p.at=Date.now();send(ws,{t:'you',token:p.token,me:pub(p),again});sync();duel.push()}
function play(p,m,ws){if(m.t==='h1'&&p.ws===ws)return duel.play(p,m);if(m.t!=='m'||p.ws!==ws)return;const{x,z,yaw}=m;if(![x,z,yaw].every(Number.isFinite))return;
  const now=Date.now(),dt=Math.min(1,(now-p.at)/1000),d=Math.hypot(x-p.x,z-p.z);p.at=now;
  const viaDoor=HALLS.some((h,i)=>doors[i]&&Math.hypot(p.x-h.cx,p.z-h.dz)<4.6&&Math.hypot(x-h.cx,z-h.dz)<4.6);
  const to={x,z},locked=HALLS.some((h,i)=>!doors[i]&&inHall(to,i));
  /* 큰 실내는 문 앞에서만 들어가고, 나가는 곳에서 문 앞으로만 나온다 */
  const h1=HALLS[0],atDoor=q=>Math.hypot(q.x-h1.cx,q.z-h1.dz)<4.6,atExit=q=>in1(q)&&Math.abs(q.x-IN1.x0-21)<6&&q.z>17;
  const was=in1(p),now1=in1(to),warp=was!==now1&&(now1?doors[0]&&(atDoor(p)||inside(p,h1))&&atExit(to):!duel.running()&&atExit(p)&&atDoor(to));
  const outside=!now1&&(x<0||x>80||z<0||z>60);
  if(outside||locked||(was!==now1&&!warp)||(d>SPEED*dt*1.5+1&&!viaDoor&&!warp))return send(ws,{t:'tp',x:p.x,z:p.z});
  p.x=x;p.z=z;p.yaw=yaw}
function setTeam(p,team){if(!['red','blue'].includes(team)||p.team===team)return true;const s=freeSlot(team);if(s<0)return false;p.team=team;p.slot=s;send(p.ws,{t:'you',token:p.token,me:pub(p)});home(p);return true}
function gm(ws,m){const p=players.get(m.id);
  if(m.t==='h1'){try{duel.gm(m)}catch(e){send(ws,{t:'no',why:/[가-힣]/.test(e.message)?e.message:'저장하지 못했습니다.'})}}
  /* 게임 중에 실수로 문을 닫거나 모두 내보내지 않게 막는다 */
  if(duel.running()&&(m.t==='home'||(m.t==='doors'&&!m.open)||(m.t==='door'&&m.n===1&&!m.open)))return send(ws,{t:'no',why:'추리 게임이 진행 중입니다. 먼저 "게임 끝내기"를 눌러 주세요.'});
  if(m.t==='door'&&HALLS[m.n-1]){if(m.open)doors[m.n-1]=true;else closeHalls([m.n-1]);sync()}
  if(m.t==='doors'){if(m.open)doors.fill(true);else closeHalls([0,1,2,3]);sync()}
  if(m.t==='timer'){const now=timerMsg().left,s=timer.state,on=s==='run'||s==='pause';
    if(m.do==='start'&&!on&&Number.isInteger(m.sec)&&m.sec>0&&m.sec<=36000){timer.close=m.close!==false;setTimer('run',m.sec*1000)}
    if(m.do==='pause'&&s==='run')setTimer('pause',now);
    if(m.do==='resume'&&s==='pause')setTimer('run',now);
    if(m.do==='add'&&on&&Number.isInteger(m.sec)&&Math.abs(m.sec)<=3600&&now+m.sec*1000>0&&now+m.sec*1000<=36e6)setTimer(s,now+m.sec*1000);
    if(m.do==='stop')setTimer('off');
    all(timerMsg())}
  if(m.t==='videos')return tellVideos(ws);
  if(m.t==='video'){const s=video.state;
    if(m.do==='play'){if(!videoFiles().includes(m.name))return send(ws,{t:'no',why:'videos 폴더에서 그 영상을 찾지 못했습니다.'});
      video.name=m.name;video.id=crypto.randomBytes(9).toString('base64url');setVideo('play',-2500);duel.hideShow()} /* 2.5초 뒤 시작: 그동안 모두 미리 받는다 */
    if(m.do==='pause'&&s==='play')setVideo('pause',Math.max(0,videoPos()));
    if(m.do==='resume'&&s==='pause')setVideo('play',video.pos);
    if(m.do==='stop'&&(!m.id||m.id===video.id))setVideo('off');
    all(videoMsg());tellVideos()}
  if(m.t==='team'&&p){if(!setTeam(p,m.team))send(ws,{t:'no',why:`그 팀은 ${MAX}명이 모두 찼습니다.`});sync();duel.push()}
  if(m.t==='kick'&&p){send(p.ws,{t:'gone',kicked:true});if(p.ws){p.ws.role=null;p.ws.p=null}p.ws=null;players.delete(p.id);sync();duel.push()}
  if(m.t==='home'){for(const q of players.values())home(q);sync()}
  if(m.t==='reset'){duel.stop();setTimer('off');setVideo('off');tellVideos();for(const q of players.values()){send(q.ws,{t:'gone',kicked:true});if(q.ws){q.ws.role=null;q.ws.p=null}}players.clear();doors.fill(false);code=newCode();tellGm();sync()}
  console.log(new Date().toLocaleTimeString('ko-KR'),'GM',m.t,m.n??p?.name??'')}
setInterval(()=>{all({t:'p',p:[...players.values()].filter(p=>p.ws).map(p=>[p.id,+p.x.toFixed(2),+p.z.toFixed(2),+p.yaw.toFixed(2)])})},80);
setInterval(()=>{for(const w of wss.clients)w.n=0},1000);
setInterval(()=>{for(const w of wss.clients)if(!w.role)send(w,lobby())},5000);
setInterval(()=>{for(const w of wss.clients){if(!w.alive){w.terminate();continue}w.alive=false;w.ping()}},8000);
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?`이미 실행 중이거나 ${PORT}번을 다른 프로그램이 쓰고 있습니다.`:e.message);process.exit(1)});
server.listen(PORT,()=>{const u=`http://localhost:${PORT}/gm#${GM_KEY}`;console.log(`\nVirtual Town 서버가 켜졌습니다.\n\n운영자 화면(참가자에게 알려주지 마세요):\n  ${u}\n\n태블릿에서 운영할 때(같은 Wi-Fi):\n  ${addresses()[0]?addresses()[0]+'/gm#'+GM_KEY:'(네트워크 없음)'}\n\n참가자는 운영자 화면의 QR 코드로 입장합니다.\n\n끄려면 이 창을 닫으세요.\n`);
  if(ONLINE)openTunnel();
  if(process.argv.includes('--open')){const[c,a]=process.platform==='win32'?['cmd',['/c','start','',u]]:process.platform==='darwin'?['open',[u]]:['xdg-open',[u]];spawn(c,a,{stdio:'ignore',detached:true}).on('error',()=>{}).unref()}});
