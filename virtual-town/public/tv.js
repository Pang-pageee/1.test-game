/* 전광판 영상: 운영자가 튼 영상을 큰 실내에 있는 사람 모두가 같은 장면으로 본다.
   기준 시각은 서버가 정한다. 실내에 있을 때만 영상을 받아 통신량을 아낀다 */
export function tv({T,S,say}){const $=i=>document.getElementById(i),v=$('tvv');
let m=null,rx=0,cur=null,done=false,fails=0,retry=0,seekAt=0,seekGap=4000,trying=false,big=false,quiet=false,game=null,mesh=null,tex=null,blind=0;
/* 지금 나와야 할 장면(초). 시작 직후에는 모두가 준비할 시간을 주려고 음수일 수 있다 */
const target=()=>(m.pos+(m.state==='play'?performance.now()-rx:0))/1000;
const on=()=>!!cur&&!done;
function unload(){if(!cur)return;cur=null;done=false;blind=0;v.pause();v.removeAttribute('src');v.load()}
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
        /* 처음 한 번은 바로 맞춘다. 그 뒤에는 화면이 나오고 있을 때만 건너뛰고, 못 따라잡으면 간격을 늘린다.
           받는 중에 계속 건너뛰면 느린 연결에서 화면이 영영 나오지 않는다 */
        const off=gap>(m.state==='play'?1.5:.2),ready=!seekAt?v.readyState>=1:v.readyState>=3&&now-seekAt>seekGap;
        if(!off&&seekAt&&now-seekAt>2000)seekGap=4000;
        if(off&&ready&&!v.seeking){if(seekAt)seekGap=Math.min(30000,seekGap*2);seekAt=now;v.currentTime=want}
        if(m.state==='play'&&t>=0){if(v.paused)play()}else if(!v.paused)v.pause()}}}
  if(big&&!on())setBig(false);
  const see=on()&&v.readyState>=2&&v.videoWidth>0;
  if(see){const W=10.7,H=4.5,a=v.videoWidth/v.videoHeight,w=Math.min(W,H*a);mesh.scale.set(w,w/a,1)}
  /* 폰에 따라 새 장면 알림이 오지 않아 전광판이 검게 남는 일이 있어 직접 한 번 더 그린다 */
  if(see)tex.needsUpdate=true;
  /* 소리만 나오고 그림이 없으면 이 폰이 못 읽는 형식이다 */
  if(on()&&v.readyState>=2&&!v.videoWidth){if(++blind===12)say('이 휴대폰에서 읽을 수 없는 영상입니다. 운영자에게 알려 주세요.',6000)}else blind=0;
  $('tvload').hidden=!on()||v.readyState>=3;mesh.visible=see;$('tvbar').hidden=!on();$('tvsound').textContent=v.muted?'소리 켜기':'소리 끄기'}
setInterval(tick,250);
return{
  mount(g){game=g;tex=new T.VideoTexture(v);tex.colorSpace=T.SRGBColorSpace;const mt=new T.MeshBasicMaterial({map:tex,transparent:true});
    mesh=new T.Mesh(new T.PlaneGeometry(1,1),mt);mesh.position.copy(g.board.position);mesh.position.z+=.03;mesh.renderOrder=1;mesh.visible=false;S.add(mesh);g.boardMats.push(mt)},
  set(x){if(!x)return;if(m?.id!==x.id){unload();fails=0;retry=0;seekAt=0;seekGap=4000}else if(m.state!==x.state&&x.state==='pause')seekAt=0;m=x;rx=performance.now();tick()},
  on,big:()=>big,setBig,video:v}}
