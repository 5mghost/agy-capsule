'use strict';
const $ = (s) => document.querySelector(s);
const model = [
  {id:'idle',name:'待机眨眼',group:'待机',row:0,times:[280,110,110,140,140,320],loop:true,trigger:'没有任务时轻轻眨眼、呼吸。鼠标移远，或回到人物中心，就恢复待机。'},
  {id:'running-right',name:'向右看',group:'拖动',row:1,times:[120,120,120,120,120,120,120,220],trigger:'按住桌宠往右拖，她转头看向移动方向。转到位后保持。'},
  {id:'running-left',name:'向左看',group:'拖动',row:2,times:[120,120,120,120,120,120,120,220],trigger:'按住桌宠往左拖，她向左看；继续同向拖动不会反复摆动。'},
  {id:'waving',name:'挥手招呼',group:'启动',row:3,times:[140,140,140,280],trigger:'桌宠在空闲时启动，会先挥一次手，然后回到待机。'},
  {id:'jumping',name:'后仰伸懒腰',group:'会话',row:4,times:[180,220,500,260,240],trigger:'会话完成时，她靠后坐，一手拉住另一只胳膊肘伸展。放松后接着播放「检查屏幕」。'},
  {id:'failed',name:'失落扶额',group:'会话',row:5,times:[140,140,140,140,140,140,140,240],trigger:'会话出错时停下工作，露出失落的表情，最后停在收尾姿势。'},
  {id:'waiting',name:'托腮等待',group:'会话',row:6,times:[150,150,150,150,150,260],loop:true,trigger:'会话正在排队，或被中断时，她暂时离开键盘，托腮等待。'},
  {id:'running',name:'敲键盘',group:'会话',row:7,times:[120,120,120,120,120,220],loop:true,trigger:'会话正在工作时，她低头看屏幕，双手交替按键，直到会话状态改变。'},
  {id:'review',name:'检查屏幕',group:'会话',row:8,times:[150,150,150,150,150,280],trigger:'后仰伸懒腰之后，她凑近笔记本检查结果，再停在最后一帧。'},
  {id:'look',name:'环向注视',group:'鼠标',row:9,times:Array(16).fill(180),loop:true,trigger:'待机时把光标移到她附近，她会抬头、低头，或转向左右。'}
];
const order = [7,6,8,0,3,4,5,2,1,9], two = n => String(n).padStart(2,'0');
const image = new Image(), stage = $('#stage'), art = $('#art'), sprite = $('#sprite'), ghost = $('#ghost');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let selected=7, frame=0, playing=!motion.matches, tracking=false, compare=false, deadline=0, request=0, loaded=false;
const state=()=>model[selected];
function paint(canvas, action, i) {
  const row=action.row+Math.floor(i/8), col=i%8, ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,col*192,row*208,192,208,0,0,canvas.width,canvas.height);
}
function makeThumb(){
  const c=document.createElement('canvas'); c.width=96;c.height=104;c.setAttribute('aria-hidden','true');return c;
}
function titleFrame(i){return selected===9?(i*22.5)+'°':'第 '+(i+1)+' 帧'}
function draw(){
  if(!loaded)return;
  const a=state(), n=a.times.length;
  paint(sprite,a,frame); sprite.setAttribute('aria-label',a.name+'，'+titleFrame(frame));
  ghost.hidden=!compare; if(compare)paint(ghost,model[0],0);
  $('#stageCount').textContent=two(frame+1)+' / '+two(n);
  $('#counter').textContent=selected===9?titleFrame(frame)+' · 12 点方向为 0°':a.times[frame]+' ms · '+two(frame+1)+' / '+two(n);
  for(const [i,b] of [...$('#film').children].entries()) b.setAttribute('aria-current',String(i===frame));
  $('#play').textContent=playing?'暂停':(!a.loop&&frame===n-1?'重播':'播放');
  $('#track').hidden=selected!==9; $('#track').setAttribute('aria-pressed',String(tracking));
  $('#track').textContent=tracking?'正在跟随':'跟随指针';
}
function schedule(){
  cancelAnimationFrame(request); if(!loaded || !playing || document.hidden) return;
  deadline=performance.now()+state().times[frame]/Number($('#speed').value);
  function tick(now){
    if(now>=deadline){
      const a=state();
      if(frame===a.times.length-1&&!a.loop){playing=false;draw();return;}
      frame=(frame+1)%a.times.length;draw();
      deadline=now+a.times[frame]/Number($('#speed').value);
    }
    request=requestAnimationFrame(tick);
  }
  request=requestAnimationFrame(tick);
}
function stopAt(i){tracking=false;playing=false;frame=(i+state().times.length)%state().times.length;draw();schedule();}
function togglePlay(){tracking=false;playing=!playing;if(playing&&!state().loop&&frame===state().times.length-1)frame=0;draw();schedule();}
function choose(idx,autoplay=!motion.matches){
  selected=idx; frame=0; playing=autoplay;tracking=false;
  const a=state();$('#name').textContent=a.name;$('#groupName').textContent=a.group+'  /  '+a.id.toUpperCase();
  $('#trigger').textContent=a.trigger;$('#stageCode').textContent=a.id.replaceAll('-',' ').toUpperCase();
  $('#framesTitle').textContent=idx===9?'方向分解':'动作分帧';
  $('#tip').textContent=idx===9?'点角度查看，或打开「跟随指针」在舞台上试。':'点任意小图冻结该帧；用左右方向键逐帧查看。';
  for (const b of $('#library').children)b.setAttribute('aria-pressed',String(Number(b.dataset.idx)===idx));
  const strip=$('#film');strip.replaceChildren();
  a.times.forEach((_,i)=>{
    const b=document.createElement('button');b.className='frame';b.title=titleFrame(i);b.setAttribute('aria-label',b.title);
    const c=makeThumb(),s=document.createElement('span');s.textContent=idx===9?(i*22.5)+'°':two(i+1);
    paint(c,a,i);b.append(c,s);b.onclick=()=>stopAt(i);strip.append(b);
  });
  draw();schedule();
}
const track=document.getElementById('track'), guide=document.getElementById('guide');
guide.onclick=()=>{compare=!compare;stage.classList.toggle('compare',compare);guide.setAttribute('aria-pressed',String(compare));draw()};
track.onclick=()=>{tracking=!tracking;playing=false;draw();schedule()};
stage.addEventListener('pointermove',e=>{
  if(!tracking||selected!==9||e.target.closest('button'))return;
  const b=art.getBoundingClientRect(), dx=e.clientX-(b.left+b.width/2),dy=e.clientY-(b.top+b.height/2);
  if(Math.hypot(dx,dy)<12){paint(sprite,model[0],0);$('#stageCount').textContent='CENTER';$('#counter').textContent='中心 · 待机';return}
  frame=(Math.round(Math.atan2(dx,-dy)*8/Math.PI)+16)%16;draw();
});
$('#prev').onclick=()=>stopAt(frame-1);$('#next').onclick=()=>stopAt(frame+1);$('#play').onclick=togglePlay;
$('#speed').onchange=schedule;$('#zoom').onchange=e=>stage.style.setProperty('--display',(144*Number(e.target.value))+'px');
for(const b of document.querySelectorAll('[data-bg]'))b.onclick=()=>{
  stage.classList.toggle('dark',b.dataset.bg==='dark');
  for(const s of document.querySelectorAll('[data-bg]'))s.setAttribute('aria-pressed',String(s===b));
};
document.addEventListener('keydown',e=>{
  if(!loaded||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();stopAt(frame+(e.key==='ArrowRight'?1:-1));}
  else if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();togglePlay();}
});
document.addEventListener('visibilitychange',schedule);
motion.addEventListener('change',e=>{if(e.matches&&loaded){playing=false;draw();schedule();}});
image.onload=()=>{
  if(image.naturalWidth!==1536||image.naturalHeight!==2288){$('#loadMsg').textContent='图集尺寸不符合 Pets v2';return}
  loaded=true;$('#loadMsg').hidden=true;
  for(const i of order){
    const a=model[i],b=document.createElement('button');b.className='row';b.dataset.idx=i;b.setAttribute('aria-label',a.name);
    const c=makeThumb(),label=document.createElement('span'),en=document.createElement('span'),meta=document.createElement('span');
    label.className='row-label';en.className='row-en';meta.className='row-meta';label.textContent=a.name;en.textContent=a.id;
    label.append(en);meta.textContent=a.times.length+(i===9?' 向':' 帧');paint(c,a,i===9?4:Math.min(2,a.times.length-1));
    b.append(c,label,meta);b.onclick=()=>choose(i);$('#library').append(b);
  }
  const linked = model.findIndex(a => a.id === location.hash.slice(1));
  choose(linked < 0 ? selected : linked);
};
window.addEventListener('hashchange',()=>{
  const idx=model.findIndex(a=>a.id===location.hash.slice(1)); if(loaded&&idx>=0)choose(idx);
});
image.onerror=()=>{$('#loadMsg').textContent='图集没能加载，请确认网页与素材都在原目录。'};
image.src=document.body.dataset.atlas;
