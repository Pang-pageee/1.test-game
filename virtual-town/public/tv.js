/* 전광판 영상: 운영자가 튼 영상을 큰 실내에 있는 사람 모두가 같은 장면으로 본다.
   기준 시각은 서버가 정한다. 실내에 있을 때만 영상을 받아 통신량을 아낀다 */
export function tv({T,S,say}){const $=i=>document.getElementById(i),v=$('tvv');
let m=null,rx=0,cur=null,done=false,fails=0,retry=0,seekAt=0,trying=false,big=false,quiet=false,game=null,mesh=null;
/* 지금 나와야 할 장면(초). 시작 직후에는 모두가 준비할 시간을 주려고 음수일 수 있다 */
const target=()=>(m.pos+(m.state==='play'?performance.now()-rx:0))/1000;
const on=()=>!!cur&&!done;
function unload(){if(!cur)return;cur=null;done=false;v.pause();v.removeAttribute('src');v.load()}
/* 소리가 있는 자동 재생이 막히면 소리 없이 틀고, 버튼으로 켜게 한다 */
async function play(){if(trying)return;trying=true;v.muted=quiet;
  try{await v.play()}catch(e){if(e.name==='NotAllowedError'&&!v.muted){quiet=v.muted=true;try{await v.play()}catch{}}}trying=false}
v.onerror=()=>{if(!cur)return;cur=null;v.removeAttribute('src');if(++fails===3)say('이 기기에서 전광판 영상을 재생하지 못했습니다.',6000);retry=performance.now()+3000};
function setBig(b){big=b&&on();$('tv').classList.toggle('big',big)}
$('tvclose').onclick=()=>setBig(false);
$('tvbig').onclick=()=>{setBig(true);if(m?.state==='play'&&v.paused&&target()>=0)play()};
$('tvsound').onclick=()=>{quiet=v.muted=!v.muted;if(m?.state==='play'&&v.paused&&target()>=0)play();tick()};
function tick(){if(!game)return;const now=performance.now();
  if(!m||m.state==='off'||!game.inner())unload();
  else{
    if(!cur&&fails<3&&now>retry){cur=m.id;done=false;v.src='/video/'+m.id;v.load()}
    if(cur){const t=target();
      done=v.duration>0&&t>=v.duration;
      if(done){if(!v.paused)v.pause()}
      else{const want=Math.max(0,t),gap=Math.abs(v.currentTime-want);
        /* 버퍼링 중에 자꾸 건너뛰지 않도록 4초에 한 번만 맞춘다 */
        if(v.readyState>=1&&!v.seeking&&gap>(m.state==='play'?1.5:.2)&&now-seekAt>4000){seekAt=now;v.currentTime=want}
        if(m.state==='play'&&t>=0){if(v.paused)play()}else if(!v.paused)v.pause()}}}
  if(big&&!on())setBig(false);
  const see=on()&&v.readyState>=2&&v.videoWidth>0;
  if(see){const W=10.7,H=4.5,a=v.videoWidth/v.videoHeight,w=Math.min(W,H*a);mesh.scale.set(w,w/a,1)}
  mesh.visible=see;$('tvbar').hidden=!on();$('tvsound').textContent=v.muted?'소리 켜기':'소리 끄기'}
setInterval(tick,250);
return{
  mount(g){game=g;const tex=new T.VideoTexture(v);tex.colorSpace=T.SRGBColorSpace;const mt=new T.MeshBasicMaterial({map:tex,transparent:true});
    mesh=new T.Mesh(new T.PlaneGeometry(1,1),mt);mesh.position.copy(g.board.position);mesh.position.z+=.03;mesh.renderOrder=1;mesh.visible=false;S.add(mesh);g.boardMats.push(mt)},
  set(x){if(!x)return;if(m?.id!==x.id){unload();fails=0;retry=0;seekAt=0}else if(m.state!==x.state)seekAt=0;m=x;rx=performance.now();tick()},
  on,big:()=>big,setBig,video:v}}
