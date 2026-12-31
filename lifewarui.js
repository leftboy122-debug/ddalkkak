// The field of 군단 전투 as the player sees it: a painted map, regiments that march in formation, and orders.
const HXW=88,HXR=64,HXH=85,warTop=96,warWide=(WC+.5)*HXW,warTall=WR*HXR+warTop+40
const hexXY=p=>[hx(p)*HXW+HXW/2+(hy(p)&1?HXW/2:0),hy(p)*HXR+warTop]
const hexPath=(g,x,y,k=1)=>{g.beginPath();for(let i=0;i<6;i++){const a=Math.PI/3*i+Math.PI/6;g.lineTo(x+Math.cos(a)*HXW/1.732*k,y+Math.sin(a)*HXH/2*k)}g.closePath()}
const warSoldier={창병:'unit-20',궁병:'unit-17',방패병:'unit-16',책사:'unit-14',군주:'unit-16',기병:'unit-h15'}
// Where the ranks stand in each formation, x to the front.
const warRanks={
  어린:[[10,0],[-3,-7],[-3,7],[-16,-12],[-16,0],[-16,12]],봉시:[[20,0],[7,-6],[7,6],[-7,-11],[-7,11],[-19,0]],추행:[[20,-3],[8,4],[-3,-7],[-3,8],[-15,-3],[-18,10]],학익:[[14,-16],[14,16],[1,-10],[1,10],[-12,-4],[-12,5]],
  방원:[[15,0],[5,-13],[5,13],[-12,-13],[-12,13],[-20,0]],안행:[[20,-16],[12,-9],[3,-3],[-5,4],[-13,10],[-21,16]],장사:[[24,0],[15,-3],[6,2],[-4,-2],[-13,3],[-23,0]]
}
const warTints=new Map()
// A soldier's coat dyed toward the colour of the side.
function dyed(img,key,color){
  const id=key+color;if(warTints.has(id))return warTints.get(id)
  const c=document.createElement('canvas');c.width=c.height=108;const g=c.getContext('2d');g.drawImage(img,0,0,108,108);g.globalCompositeOperation='source-atop';g.globalAlpha=.42;g.fillStyle=color;g.fillRect(0,0,108,108);warTints.set(id,c);return c
}
const sideColor=s=>W.land?forceOf(s)?.color||'#777':s?'#c2321c':'#1f55d0'
// The regiments that answer to the player.
const mineU=u=>W.land?!!u.cmd&&u.s===myForce():u.s===0
const myUnits=()=>wUnits().filter(mineU)
function closeWar(){if(!warUI)return;field3D.canvas?.remove();cancelAnimationFrame(warUI.frame);warUI.gone=true;warUI=null;$('#war').replaceChildren()}
const alive_=ui=>{if(ui.gone||warUI!==ui)throw 'gone'}
async function openWar(){
  closeWar();W=state.life.war;useGrid(11,16)
  const F=W.F;sortie='life';selected=lifeTowns[F.to].place;state.life.fight=F
  viewScreen('war')
  const el=$('#war')
  el.innerHTML=`<div class="warTop"><div class="warDay"><b id="warDay"></b><small id="warSky"></small></div><div class="warSums"><span class="us"><b id="warUs"></b><i></i></span><strong>${lifeFightTitle()}</strong><span class="them"><b id="warThem"></b><i></i></span></div>
      <nav class="toolbox"><button id="warZoomIn">${toolIcon('plus')}<span>확대</span></button><button id="warZoomOut">${toolIcon('minus')}<span>축소</span></button><button id="warFast">${toolIcon('skip')}<span>빠르게</span></button><button id="warMenu">${toolIcon('menu')}<span>메뉴</span></button><button id="warHelp">${toolIcon('help')}<span>도움말</span></button><button id="warFlee">${toolIcon('flag')}<span>퇴각</span></button></nav></div>
    <div id="warField"><div id="warMap"><canvas id="warBase"></canvas><canvas id="warLive"></canvas></div></div>
    <div id="warCard"></div><div id="warFoot"><p id="warSay" role="status"></p><button id="warAuto" aria-pressed="false">위임</button><button id="warEndTurn" class="primary">차례 마침</button></div>`
  const ui=warUI={shaker:$('#warMap'),sel:null,mode:null,busy:true,auto:false,fast:false,view:new Map(),fx:[],zoom:clamp(innerWidth/ (warWide*.62),.62,1),img:{},frame:0}
  for(const u of W.units)ui.view.set(u,{x:hexXY(u.pos)[0],y:hexXY(u.pos)[1],men:u.men,face:u.s===attackSide()?1:-1,back:null})
  $('#warZoomIn').onclick=()=>warZoom(1.2);$('#warZoomOut').onclick=()=>warZoom(.83)
  $('#warFast').onclick=()=>{ui.fast=!ui.fast;$('#warFast').setAttribute('aria-pressed',ui.fast)}
  $('#warMenu').onclick=()=>{if(ui.busy)return toast('움직임이 끝난 뒤 열 수 있습니다.');gameMenu()}
  $('#warHelp').onclick=warHelpBox
  $('#warFlee').onclick=()=>ui.busy?toast('우리 차례에 퇴각할 수 있습니다.'):notice('퇴각할까요?',F.defend?'성을 버리고 물러납니다.':'남은 병력을 거두어 돌아갑니다. 패배로 기록됩니다.','퇴각',()=>warOver({win:1,why:'군을 물렸습니다'}))
  $('#warAuto').onclick=()=>{ui.auto=!ui.auto;$('#warAuto').setAttribute('aria-pressed',ui.auto);$('#warAuto').textContent=ui.auto?'직접 지휘':'위임';if(ui.auto&&!ui.busy)warTurn()}
  $('#warEndTurn').onclick=()=>{if(!ui.busy)warTurn(true)}
  $('#warLive').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();warTap(warHexAt((e.clientX-r.left)/ui.zoom,(e.clientY-r.top)/ui.zoom))}
  try{
    const land=({green:'day',dusk:'autumn'})[fieldClimate()]||fieldClimate(),names={turf:'ground-'+land,earth:land==='snow'||land==='desert'?`ground-${land}2`:'ground-earth',leaf:'ground-leaf',water:'ground-water',nature:'bf-'+land,works:'bf-camp'}
    ui.clime=land
    await Promise.all([...Object.entries(names).map(async([k,n])=>ui.img[k]=await fieldImage(n)),...new Set([...Object.values(warSoldier)])].map(async n=>{if(typeof n==='string')ui.img[n]=await fieldImage(n)}))
    await Promise.all(W.units.filter(wReal).map(async u=>{try{ui.img['o'+W.units.indexOf(u)]=await fieldImage(unitArt({id:u.id,role:u.arm==='기'?'기병':heroes[u.id].role==='기병'?'창병':heroes[u.id].role}).replace(/^assets\/|\.webp$/g,''))}catch{}}))
    alive_(ui)
    if(!await openStage(ui)){alive_(ui);warPaint();warZoom(1);warSync();warLoop(ui)}
    alive_(ui)
    warLook(wUnits(0).find(u=>u.id===lead)||wUnits(0)[0])
    store()
    if(!W.told){W.told=1;await warOpening()}
    ui.busy=false
    if(W.side===1||ui.auto)await warTurn()
    else warPick(wUnits(0).find(u=>!u.acted)||null)
  }catch(e){if(e!=='gone'){console.error(e);toast('전장을 불러오지 못했습니다. 다시 열어 주세요.')}}
}
const warOpening=()=>new Promise(done=>{const b=wBoss(1),a=attackSide();notice(lifeFightTitle(),`<div class="fieldBrief"><img src="${wReal(b)?face(b.id):art[20]}" alt=""><div><b>${b.n}</b><small>아군 ${wTotal(0).toLocaleString('ko')}명 · 적군 ${wTotal(1).toLocaleString('ko')}명</small><p>${a?'해가 지기 전에 저 문을 열어라!':'성문을 닫아라. 서른 날만 버티면 저들은 굶는다!'}</p><strong>${a?'서른 날 동안 본성을 지키거나 적 총대장을 무너뜨리세요.':'성문을 부수고 본성을 차지하거나 적 총대장을 무너뜨리세요.'}</strong></div></div>`,'전투 시작',done,true)})
// ---------- painting the ground ----------
function warSprite(g,sheet,name,x,y,k,img){const a=fieldAtlas.sheets[sheet][name];if(!a)return;g.drawImage(img,a[0],a[1],a[2],a[3],x-(a[4]+48)*k,y-(a[5]+48)*k,a[2]*k,a[3]*k)}
function warPaint(){
  const c=$('#warBase'),q=1.5,ui=warUI;c.width=warWide*q;c.height=warTall*q
  const g=c.getContext('2d',{alpha:false});g.scale(q,q)
  const fill=(img,k=.5)=>{const p=g.createPattern(img,'repeat');p.setTransform(new DOMMatrix().scale(k));return p}
  let s=W.F.to*97+11;const r=()=>(s=s*16807%2147483647)/2147483647
  g.fillStyle=fill(ui.img.turf);g.fillRect(0,0,warWide,warTall)
  // Soft patches: overlapping discs read as ground, not as tiles.
  const patch=(kinds,img,size,alpha)=>{g.save();g.fillStyle=fill(img);for(let p=0;p<WC*WR;p++)if(kinds.includes(W.g[p])){const [x,y]=hexXY(p);for(let i=0;i<9;i++){g.globalAlpha=alpha;g.beginPath();g.ellipse(x+(r()-.5)*56,y+(r()-.5)*44,size*(.7+r()*.6),size*(.5+r()*.45),0,0,7);g.fill()}}g.restore()}
  patch('fm',ui.img.leaf,30,.5)
  g.save();g.strokeStyle=fill(ui.img.earth);g.lineCap=g.lineJoin='round';for(const w of [46,34,22]){g.globalAlpha=.45;g.lineWidth=w;for(const gate of Object.keys(W.gates)){const [x,y]=hexXY(+gate),[cx,cy]=hexXY(hp_(5,15));g.beginPath();g.moveTo(cx,cy);g.bezierCurveTo(cx,cy-150,x,y+230,x,y);g.stroke()}}g.restore()
  // The river: banks first, then water.
  const wet=[...W.g].flatMap((k,p)=>'rb'.includes(k)?[p]:[])
  if(wet.length){const y0=hexXY(wet[0])[1],line=()=>{g.beginPath();g.moveTo(-40,y0);for(let x=-40;x<=warWide+40;x+=22)g.lineTo(x,y0+Math.sin(x/115)*8)}
    g.save();line();g.lineWidth=70;g.strokeStyle='#6f5d3c';g.globalAlpha=.75;g.stroke();g.globalAlpha=1;line();g.lineWidth=56;g.strokeStyle=fill(ui.img.water,.6);g.stroke();g.restore()}
  // Paved streets behind the wall.
  const wallY=hexXY(hp_(0,5))[1];g.save();g.fillStyle=fill(ui.img.earth);g.fillRect(0,0,warWide,wallY);g.globalAlpha=.42;g.fillStyle='#9d9c98';g.fillRect(0,0,warWide,wallY);g.globalAlpha=.2;g.strokeStyle='#3b3a36';for(let y=8;y<wallY;y+=17)for(let x=(y%34<17?0:14);x<warWide;x+=28)g.strokeRect(x,y,28,17);g.restore()
  const roof=(x,y,w,h,color)=>{g.fillStyle='#0004';g.fillRect(x-w/2+9,y+3,w,h*.75);g.fillStyle='#d9cdb2';g.fillRect(x-w/2+4,y,w-8,h*.55);g.fillStyle='#5a3a22';g.fillRect(x-5,y+h*.18,10,h*.37);g.fillStyle=color;g.beginPath();g.moveTo(x-w/2-5,y+2);g.lineTo(x-w/2+9,y-h*.5);g.lineTo(x+w/2-9,y-h*.5);g.lineTo(x+w/2+5,y+2);g.fill();g.strokeStyle='#0005';g.lineWidth=1;for(let i=1;i<7;i++){const t=i/7;g.beginPath();g.moveTo(x-w/2+9+(w-18)*t,y-h*.5);g.lineTo(x-w/2-5+(w+10)*t,y+2);g.stroke()}g.fillStyle='#0003';g.fillRect(x-w/2-5,y,w+10,2)}
  for(const x of [48,150,262,384,630,742,856,966])roof(x,30,64,34,r()<.5?'#5b6470':'#6d6253')
  for(let p=0;p<WC*WR;p++){hexPath(g,...hexXY(p));g.strokeStyle='#1d1a12';g.globalAlpha=.17;g.lineWidth=1;g.stroke()}
  g.globalAlpha=1
  const sheet=ui.clime,k=.72
  for(let p=0;p<WC*WR;p++){
    const [x,y]=hexXY(p),t=W.g[p]
    if(t==='b'){g.fillStyle='#4a2f17';g.fillRect(x-25,y-40,50,80);g.fillStyle='#9a6a3a';for(let i=-37;i<38;i+=9)g.fillRect(x-22,y+i,44,7);g.fillStyle='#5f3c1d';g.fillRect(x-27,y-40,5,80);g.fillRect(x+22,y-40,5,80)}
    if(t==='h')warSprite(g,sheet,'hill11',x,y+2,.92,ui.img.nature)
    if(t==='m')warSprite(g,sheet,'peakT'+Math.floor(r()*4),x,y+6,1,ui.img.nature)
    if(t==='f')for(const [a,b] of [[-20,-14],[18,-8],[-6,12]])warSprite(g,sheet,'tree'+Math.floor(r()*9),x+a,y+b,k*.62,ui.img.nature)
    if(t==='.'&&r()<.2)warSprite(g,sheet,'bit'+Math.floor(r()*6),x+(r()-.5)*40,y+(r()-.5)*20,.8,ui.img.nature)
    if(t==='q'){warSprite(g,'camp','camp',x-30,y+4,.62,ui.img.works);warSprite(g,'camp','camp',x+32,y+4,.62,ui.img.works)}
  }
}
function warStone(g,p){const [x,y]=hexXY(p),h=46;for(const o of [-22,22]){g.fillStyle='#85827a';g.fillRect(x+o-22.5,y-h+14,45,h);g.fillStyle='#a5a299';g.fillRect(x+o-22.5,y-h+6,45,10);g.fillStyle='#6b6860';for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.fillRect(x+o-22+j*15+(i%2?7:0),y-h+20+i*11,13,1.5);g.fillStyle='#b9b6ac';for(let i=0;i<3;i++)g.fillRect(x+o-21+i*15,y-h-1,9,9)}g.fillStyle='#0003';g.fillRect(x-44.5,y+14,89,7)}
function warGate(g,p){
  const [x,y]=hexXY(p),hpNow=W.gates[p],part=hpNow/W.gateMax
  g.fillStyle='#75716a';g.fillRect(x-44,y-44,88,59);g.fillStyle='#8f8b82';g.fillRect(x-44,y-50,88,9)
  g.fillStyle='#17110a';g.beginPath();g.moveTo(x-24,y+15);g.lineTo(x-24,y-16);g.arc(x,y-16,24,Math.PI,0);g.lineTo(x+24,y+15);g.fill()
  if(hpNow>0){g.fillStyle='#6d3b1b';g.beginPath();g.moveTo(x-21,y+15);g.lineTo(x-21,y-15);g.arc(x,y-15,21,Math.PI,0);g.lineTo(x+21,y+15);g.fill();g.fillStyle='#2c1709';g.fillRect(x-1,y-36,2,51);g.fillStyle='#d2a03c';for(const a of [-13,-6,6,13])for(const b of [-18,-6,6])g.fillRect(x+a-1.500,y+b,3,3);if(part<.6){g.strokeStyle='#120903';g.lineWidth=2.5;g.beginPath();g.moveTo(x-14,y-26);g.lineTo(x-5,y-10);g.lineTo(x-12,y+4);if(part<.3){g.moveTo(x+13,y-20);g.lineTo(x+4,y-4);g.lineTo(x+14,y+10)}g.stroke()}}
  g.fillStyle='#8d2a1b';g.fillRect(x-30,y-66,60,16);g.fillStyle='#22574c';g.beginPath();g.moveTo(x-46,y-62);g.lineTo(x-28,y-84);g.lineTo(x+28,y-84);g.lineTo(x+46,y-62);g.fill();g.fillStyle='#d8b14f';g.fillRect(x-28,y-86,56,3)
  if(hpNow>0&&part<1){g.fillStyle='#000a';g.fillRect(x-30,y+18,60,7);g.fillStyle='#e0b13c';g.fillRect(x-29,y+19,58*part,5)}
}
function warKeep(g,p){
  const [x,y]=hexXY(p);g.fillStyle='#0004';g.fillRect(x-40,y+8,92,12);g.fillStyle='#8b877d';g.fillRect(x-44,y-8,88,24)
  const tier=(w,h,yy)=>{g.fillStyle='#8d2a1b';g.fillRect(x-w/2+7,yy-h,w-14,h);g.fillStyle='#e9d7a6';for(let i=-2;i<=2;i++)g.fillRect(x+i*(w/7)-4,yy-h+5,8,h-8);g.fillStyle='#1f6a5c';g.beginPath();g.moveTo(x-w/2-9,yy-h+3);g.quadraticCurveTo(x-w/2+6,yy-h-5,x-w/2+13,yy-h-19);g.lineTo(x+w/2-13,yy-h-19);g.quadraticCurveTo(x+w/2-6,yy-h-5,x+w/2+9,yy-h+3);g.fill();g.fillStyle='#dcb64f';g.fillRect(x-w/2+12,yy-h-21,w-24,3)}
  tier(86,24,y-6);tier(62,20,y-46)
}
// ---------- the living layer ----------
function warZoom(k){
  if(warUI.cam)return landZoom(k)
  const ui=warUI,f=$('#warField'),cx=(f.scrollLeft+f.clientWidth/2)/ui.zoom,cy=(f.scrollTop+f.clientHeight/2)/ui.zoom
  ui.zoom=clamp(ui.zoom*k,Math.min(.45,f.clientWidth/warWide),1.6)
  const m=$('#warMap');m.style.width=warWide*ui.zoom+'px';m.style.height=warTall*ui.zoom+'px'
  const c=$('#warLive'),q=Math.min(2,(devicePixelRatio||1)*Math.max(1,ui.zoom));c.width=warWide*q;c.height=warTall*q;ui.q=q
  f.scrollTo(cx*ui.zoom-f.clientWidth/2,cy*ui.zoom-f.clientHeight/2);ui.stale=true
}
function warFocus(x,y,smooth){if(warUI.cam)return landFocus(x,y,smooth);const f=$('#warField');f.scrollTo({left:x*warUI.zoom-f.clientWidth/2,top:y*warUI.zoom-f.clientHeight*.55,behavior:smooth?'smooth':'instant'})}
function warLook(u,smooth){const v=u&&warUI.view.get(u);if(v)warFocus(v.x,v.y,smooth)}
function warSeen(v){if(warUI.cam)return landSeen(v.x,v.y);const f=$('#warField'),z=warUI.zoom,x=v.x*z-f.scrollLeft,y=v.y*z-f.scrollTop;return x>40&&y>70&&x<f.clientWidth-40&&y<f.clientHeight-30}
const warHexAt=(x,y)=>{let best=-1,d=1e9;for(let p=0;p<WC*WR;p++){const [a,b]=hexXY(p),k=(a-x)**2+((b-y)*1.05)**2;if(k<d){d=k;best=p}}return d<3600?best:-1}
function warSync(){if(W.land)return landRefresh();for(const [u,v] of warUI.view){[v.x,v.y]=hexXY(u.pos);v.men=u.men;v.back=null}warUI.stale=true;warHead()}
function warHead(){
  if(warUI.land)return landHead()
  const ours=wTotal(0),theirs=wTotal(1),[a,b]=W.start
  $('#warDay').textContent=`${Math.min(W.day,warDays)}일 / ${warDays}일`
  $('#warSky').textContent=`${warSky[W.sky]} · ${W.wind[1]?hexDirs[W.wind[0]][0]+'쪽으로 '+(W.wind[1]>1?'강풍':'바람'):'바람 없음'} · 자재 ${W.stock[0]}`
  $('#warUs').textContent='아군 '+ours.toLocaleString('ko');$('#warThem').textContent='적군 '+theirs.toLocaleString('ko')
  $('.warSums .us i').style.width=100*ours/a+'%';$('.warSums .them i').style.width=100*theirs/b+'%'
  $('#warEndTurn').classList.toggle('ready',W.side===0&&!wUnits(0).some(u=>!u.acted))
}
function warLoop(ui){
  let last=0
  const tick=now=>{
    if(ui.gone)return
    ui.frame=requestAnimationFrame(tick)
    const lively=ui.fx.length||ui.moving,wait=lively?15:Object.keys(W.fires).length||wetSky()?70:ui.stale?0:420
    if(document.hidden||now-last<wait)return
    last=now;ui.stale=false;warDraw(now)
  }
  ui.frame=requestAnimationFrame(tick)
}
function warFlame(g,x,y,now,p){for(let i=0;i<5;i++){const a=now/170+i*2.1+p,h=20+Math.sin(a)*8+i%2*8,ox=(i-2)*14;const l=g.createLinearGradient(0,y+14,0,y-h);l.addColorStop(0,'#ffe27acc');l.addColorStop(.5,'#ff7a1ec0');l.addColorStop(1,'#c4200000');g.fillStyle=l;g.beginPath();g.moveTo(x+ox-11,y+14);g.quadraticCurveTo(x+ox-9,y-4,x+ox+Math.sin(a*1.3)*6,y-h);g.quadraticCurveTo(x+ox+10,y-4,x+ox+11,y+14);g.fill()}}
function warDraw(now){
  const ui=warUI,c=$('#warLive'),g=c.getContext('2d');g.setTransform(ui.q,0,0,ui.q,0,0);g.clearRect(0,0,warWide,warTall)
  const mark=(p,color,k=.94)=>{hexPath(g,...hexXY(p),k);g.fillStyle=color;g.fill()},ring=(p,color,w=3)=>{hexPath(g,...hexXY(p),.93);g.strokeStyle=color;g.lineWidth=w;g.stroke()}
  if(ui.sel&&!ui.busy){
    if(!ui.mode){if(ui.range)for(const [p,r] of ui.range)if(!r.busy&&p!==ui.sel.pos)mark(p,'#3d7bff52');for(const p of ui.targets||[]){mark(p,'#ff3a2450');ring(p,'#ff5a3c')}}
    else for(const p of ui.spots||[]){mark(p,'#b45cff55');ring(p,'#d59bff')}
    ring(ui.sel.pos,'#ffe26a',4)
  }
  // Everything that stands up is drawn from the far side to the near side.
  const things=[];for(let p=0;p<WC*WR;p++){const t=W.g[p];if(t==='w'||t==='g'||t==='k')things.push([hexXY(p)[1]+(t==='k'?-6:15),()=>t==='w'?warStone(g,p):t==='g'?warGate(g,p):warKeep(g,p)])}
  for(const [k,f] of Object.entries(W.fac))if(f.k!=='함정'||f.s===0)things.push([hexXY(+k)[1],()=>warWork(g,+k,f,now)])
  for(const [u,v] of ui.view)if(v.men>0)things.push([v.y+(u.pos!==undefined&&W.g[u.pos]==='g'?30:0),()=>warRegiment(g,u,v,now)])
  things.sort((a,b)=>a[0]-b[0]);for(const t of things)t[1]()
  for(const [u,v] of ui.view)if(v.men>0)warLabel(g,u,v,now)
  for(const p of Object.keys(W.fires))warFlame(g,...hexXY(+p),now,+p)
  ui.fx=ui.fx.filter(f=>{const t=(now-f.at)/f.time;if(t<0)return true;if(t>=1)return false;f.draw(g,t);return true})
  if(wetSky()){g.strokeStyle=W.sky==='rain'?'#dbe9ff88':'#ffffffcc';g.lineWidth=W.sky==='rain'?1.3:3;for(let i=0;i<150;i++){const x=(i*197+now*(W.sky==='rain'?.12:.03))%warWide,y=(i*331+now*(W.sky==='rain'?1.1:.09))%warTall;g.beginPath();g.moveTo(x,y);g.lineTo(x-(W.sky==='rain'?4:0),y+(W.sky==='rain'?17:1));g.stroke()}}
}
// Works of the field: a fort, a drum tower, bows and stones, earth walls and things that burn.
function warWork(g,p,f,now){
  const [x,y]=hexXY(p),c=sideColor(f.s),post=(a,b,w,h,col)=>{g.fillStyle=col;g.fillRect(x+a,y+b,w,h)}
  g.save();if(f.wait)g.globalAlpha=.55
  if(!['함정','화종','화구'].includes(f.k)){g.fillStyle='#0004';g.beginPath();g.ellipse(x+5,y+15,36,13,0,0,7);g.fill()}
  homeFlat(g,x,y,f)
  if(f.k==='진'){for(let i=-34;i<=30;i+=9){post(i,-8,7,24,'#7b5128');g.fillStyle='#9a6a38';g.beginPath();g.moveTo(x+i,y-8);g.lineTo(x+i+3.5,y-16);g.lineTo(x+i+7,y-8);g.fill()}post(-36,2,72,4,'#5b3a1b');g.fillStyle=c;g.beginPath();g.moveTo(x-20,y-10);g.lineTo(x,y-36);g.lineTo(x+20,y-10);g.fill();g.fillStyle='#fff3c8';g.beginPath();g.moveTo(x-5,y-10);g.lineTo(x,y-22);g.lineTo(x+5,y-10);g.fill()}
  if(f.k==='태고대'){post(-20,-14,5,30,'#5b3a1b');post(15,-14,5,30,'#5b3a1b');post(-25,-18,50,6,'#7b5128');g.fillStyle='#a02a1a';g.beginPath();g.ellipse(x,y-31,17,15,0,0,7);g.fill();g.fillStyle='#f0dfb4';g.beginPath();g.ellipse(x,y-31,12,10,0,0,7);g.fill();g.fillStyle='#1b1510';g.font='800 12px serif';g.textAlign='center';g.textBaseline='middle';g.fillText('鼓',x,y-30);if(!f.wait){g.strokeStyle=c;g.lineWidth=2;g.globalAlpha=.5-.4*(now/900%1);g.beginPath();g.ellipse(x,y-31,17+now/900%1*18,15+now/900%1*15,0,0,7);g.stroke()}}
  if(f.k==='궁노대'||f.k==='투석대'){for(const a of [-20,14])post(a,-24,6,40,'#5b3a1b');post(-24,-28,48,8,'#8a5d30');post(-24,-8,48,4,'#6d4522');g.fillStyle=c;g.fillRect(x-24,y-32,48,4);g.strokeStyle='#2a1a0c';g.lineWidth=4;if(f.k==='궁노대'){g.beginPath();g.arc(x,y-36,16,Math.PI*1.1,Math.PI*1.9);g.stroke();g.lineWidth=3;g.beginPath();g.moveTo(x,y-28);g.lineTo(x,y-58);g.stroke()}else{g.beginPath();g.moveTo(x-16,y-30);g.lineTo(x+17,y-60);g.stroke();g.fillStyle='#8e8b84';g.beginPath();g.arc(x+19,y-62,8,0,7);g.fill()}}
  if(f.k==='토루'){g.fillStyle='#8a6a42';g.beginPath();g.moveTo(x-40,y+16);g.quadraticCurveTo(x-30,y-20,x-6,y-16);g.quadraticCurveTo(x+24,y-24,x+40,y+16);g.fill();g.fillStyle='#a98556';g.beginPath();g.ellipse(x-3,y-11,26,7,0,0,7);g.fill()}
  if(f.k==='화종'||f.k==='화구'){g.fillStyle='#0005';g.beginPath();g.ellipse(x+3,y+11,20,8,0,0,7);g.fill();g.fillStyle=f.k==='화종'?'#6e2415':'#4a2a14';g.beginPath();if(f.k==='화종')g.roundRect(x-15,y-18,30,29,7);else g.arc(x,y-5,18,0,7);g.fill();g.strokeStyle='#e0a63a';g.lineWidth=2.5;g.stroke();g.fillStyle='#ffe28a';g.font='800 15px serif';g.textAlign='center';g.textBaseline='middle';g.fillText('火',x,y-4);if(f.k==='화구'&&f.d>=0){const q=hexStep(p,f.d);if(q>=0){const [a,b]=hexXY(q),l=Math.hypot(a-x,b-y);g.strokeStyle='#ffce54';g.lineWidth=4;g.beginPath();g.moveTo(x+(a-x)/l*22,y+(b-y)/l*20);g.lineTo(x+(a-x)/l*38,y+(b-y)/l*34);g.stroke()}}}
  if(f.k==='함정'){g.strokeStyle='#40240c';g.lineWidth=3;for(let i=-12;i<=12;i+=8){g.beginPath();g.moveTo(x+i-6,y-8);g.lineTo(x+i+6,y+8);g.stroke()}}
  if(solidWork(f)&&f.hp<f.max&&f.max>100){g.fillStyle='#000a';g.fillRect(x-24,y+18,48,6);g.fillStyle=c;g.fillRect(x-23,y+19,46*clamp(f.hp/f.max,0,1),4)}
  g.restore()
}
const warRam_=(g,x,y,face)=>{g.save();g.translate(x,y);g.scale(face,1);g.fillStyle='#4b2f16';g.fillRect(-26,-6,50,13);for(const a of [-18,14]){g.beginPath();g.arc(a,10,8,0,7);g.fill()}g.fillStyle='#8a5d30';g.beginPath();g.moveTo(-28,-6);g.lineTo(-15,-34);g.lineTo(13,-34);g.lineTo(26,-6);g.fill();g.fillStyle='#6d4522';for(let i=0;i<4;i++)g.fillRect(-23+i*12,-31,2,25);g.fillStyle='#6b6a66';g.fillRect(20,-3,18,7);g.restore()}
function warRegiment(g,u,v,now){
  const ui=warUI,i=W.units.indexOf(u),color=sideColor(u.s),horse=u.arm==='기',n=clamp(Math.ceil(6*v.men/Math.max(u.max,1200)),1,6),walk=v.go?Math.sin(now/70)*2.2:0,shake=v.shake?Math.sin(now/22)*4*v.shake:0,x=v.x+shake+(v.lunge||0)*v.face,y=v.y
  g.save();if(v.fade)g.globalAlpha=v.fade
  g.fillStyle=color;g.globalAlpha*=.4;g.beginPath();g.ellipse(x,y+13,38,19,0,0,7);g.fill();g.globalAlpha=v.fade||1
  if(mineU(u)&&(W.land||W.side===0)&&!u.acted&&!ui.busy){g.strokeStyle='#ffffffcc';g.lineWidth=2;g.beginPath();g.ellipse(x,y+13,39,20,0,0,7);g.stroke()}
  const img=ui.img[warSoldier[u.role]],coat=img&&dyed(img,u.role,color),size=horse?52:46,off=ui.img[W.land?'u'+u.k:'o'+i]
  const men=warRanks[u.f].slice(0,n).map(([a,b],k)=>({a,b:b*.95,k})).concat({a:-1,b:3,lead:true}).sort((p,q)=>p.b-q.b)
  const stamp=(im,cx,cy,s)=>{g.save();g.translate(cx,cy);if(v.face<0)g.scale(-1,1);g.drawImage(im,-s/2,-s*.86,s,s);g.restore()}
  for(const m of men){const bob=v.go?Math.abs(Math.sin(now/90+(m.k||0)))*3:0;if(m.lead)stamp(off||coat||img,x+m.a*v.face,y+m.b+13-bob,off?horse?78:70:54);else if(coat)stamp(coat,x+m.a*1.5*v.face,y+m.b+12-bob+walk*.2,size)}
  if(u.arm==='병기')warRam_(g,x+16*v.face,y+6,v.face)
  // The banner carries the name; the bars carry strength and spirit.
  const bx=x-26*v.face,by=y-40;g.fillStyle='#3a2815';g.fillRect(bx-1,by-20,2.5,50);g.fillStyle=color;g.strokeStyle='#fff3c8';g.lineWidth=1.5;g.beginPath();g.rect(bx,by-20,19*-v.face,22);g.fill();g.stroke();g.fillStyle='#fff';g.font='800 14px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(u.boss?'帥':wReal(u)?u.n[0]:'兵',bx-9.500*v.face,by-8.500)
  g.restore();g.globalAlpha=1
}
// Names and bars go over every body so that a rear rank never hides them.
// On the country map the bar is blue for our own house and red for its enemies.
const wHostile2=u=>myForce()<0||u.s!==myForce()
function warLabel(g,u,v,now){
  const x=v.x,y=v.y;g.save();if(v.fade)g.globalAlpha=v.fade;g.textAlign='center';g.textBaseline='middle'
  const w=66,ty=y+25;g.fillStyle='#10131be0';g.fillRect(x-w/2-2,ty-1,w+4,23);g.fillStyle='#fff';g.font='700 11px sans-serif';g.fillText(`${u.arm[0]} ${u.n.slice(0,4)} ${Math.round(v.men).toLocaleString('ko')}`,x,ty+6,w)
  g.fillStyle='#ffffff30';g.fillRect(x-w/2,ty+13,w,3);g.fillRect(x-w/2,ty+17,w,3);g.fillStyle=W.land?wHostile2(u)?'#ff7358':'#6db0ff':u.s?'#ff7358':'#6db0ff';g.fillRect(x-w/2,ty+13,w*v.men/u.max,3);g.fillStyle='#ffd34d';g.fillRect(x-w/2,ty+17,w*clamp(u.mo/100,0,1),3)
  if(u.conf){g.fillStyle='#d59bff';g.font='800 20px serif';g.fillText('?!',x+22,y-34+Math.sin(now/200)*3)}
  g.restore();g.globalAlpha=1
}
// ---------- playing deeds ----------
let warPace=1
const warTime=ms=>ms*warPace*(warUI?.auto?.3:warUI?.fast?.38:1)
const warPause=async ms=>{const ui=warUI;await pause(warTime(ms));alive_(ui)}
function warTween(time,step){const ui=warUI,t0=performance.now(),d=Math.max(16,warTime(time));ui.moving=(ui.moving||0)+1;return new Promise((ok,no)=>{const f=()=>{if(ui.gone)return no('gone');const t=Math.min(1,(performance.now()-t0)/d);step(t);if(t<1)requestAnimationFrame(f);else{ui.moving--;ui.stale=true;ok()}};f()})}
// Effects are drawn in map pixels around an anchor; words stand upright whatever the angle of the eye.
const warFx=(time,draw,late=0,x,y,word)=>warUI.fx.push({at:performance.now()+warTime(late),time:Math.max(30,warTime(time)),draw,x,y,word})
function warWord(x,y,text,color='#fff',big){warFx(1000,(g,t)=>{g.globalAlpha=t>.7?(1-t)/.3:1;g.font=`800 ${big?24:18}px serif`;g.textAlign='center';g.lineWidth=5;g.strokeStyle='#140b06';g.strokeText(text,x,y-40-t*24);g.fillStyle=color;g.fillText(text,x,y-40-t*24);g.globalAlpha=1},0,x,y,true)}
async function warPlay(show){
  const ui=warUI
  for(const [kind,...a] of show){
    alive_(ui)
    if(kind==='walk'){const [u,from,path]=a,v=ui.view.get(u);v.go=true;if(!warSeen(v))warLook(u,true);let prev=hexXY(from);for(const p of path){const to=hexXY(p),one=prev;if(Math.abs(to[0]-one[0])>2)v.face=Math.sign(to[0]-one[0]);await warTween(125,t=>{v.x=one[0]+(to[0]-one[0])*t;v.y=one[1]+(to[1]-one[1])*t});prev=to}v.go=false}
    if(kind==='push'){const [u,from,to]=a,v=ui.view.get(u),p=hexXY(from),q=hexXY(to);await warTween(170,t=>{v.x=p[0]+(q[0]-p[0])*t;v.y=p[1]+(q[1]-p[1])*t})}
    if(kind==='hit'){
      const [u,b,n]=a,vb=ui.view.get(b);if(!vb||vb.men<=0||!n)continue
      if(!warSeen(vb))warLook(b,true)
      if(u&&ui.view.get(u)){const va=ui.view.get(u),dx=vb.x-va.x;if(Math.abs(dx)>4)va.face=Math.sign(dx);va.aim=[vb.x,vb.y];if(hexFar(u.pos,b.pos)<2)vb.aim=[va.x,va.y]
        if(hexFar(u.pos,b.pos)>1&&(u.arm==='노'||u.arm==='병기')){const [ax,ay,bx,by]=[va.x,va.y,vb.x,vb.y];for(let i=0;i<7;i++)warFx(300,(g,t)=>{const x=ax+(bx-ax)*t+(i-3)*6,y=ay+(by-ay)*t-30-Math.sin(t*3.14)*60;g.strokeStyle='#f6ecd0';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x-(bx-ax)*.06,y-(by-ay)*.06+(t<.5?7:-7));g.stroke()},i*22,(ax+bx)/2,(ay+by)/2);await warPause(330)}
        else{await warTween(130,t=>va.lunge=t*16);tone(190)}
        warFx(230,(g,t)=>{g.globalAlpha=1-t;g.strokeStyle='#fff3c2';g.lineWidth=6*(1-t);g.beginPath();g.arc(vb.x,vb.y-8,14+t*30,-.9+t,1.5+t);g.stroke();g.beginPath();g.arc(vb.x+6,vb.y,10+t*34,2.2+t,4.1+t);g.stroke();g.globalAlpha=1},0,vb.x,vb.y)
        if(va.lunge)warTween(130,t=>va.lunge=16*(1-t)).catch(()=>{})}
      vb.men=Math.max(0,vb.men-n);if(!b.men&&vb.men<=(b.left||0)+1)vb.men=0
      warWord(vb.x,vb.y,'−'+n.toLocaleString('ko'),(W.land?b.s!==myForce():b.s)?'#ffd76a':'#ff8a72')
      if(vb.men<=0){vb.men=1;warWord(vb.x,vb.y-22,b.boss?'총대장 궤멸!':'궤멸!','#ff5136',true);await warTween(420,t=>vb.fade=1-t+.001);vb.men=0;vb.fade=0;warHead()}
      else await warTween(190,t=>vb.shake=1-t)
      vb.shake=0;warHead()
    }
    if(kind==='gate'){const [u,p,n,m]=a,[x,y]=hexXY(p),va=ui.view.get(u)||{};await warTween(150,t=>va.lunge=Math.sin(t*3.14)*14);va.lunge=0;tone(88);warWord(x,y,W.land&&W.g[p]==='c'?`내구 −${n} · 병력 −${m}`:'내구 −'+n,'#ffcf5c');await warPause(200)}
    if(kind==='fire')await warPause(130)
    if(kind==='blast'){const [p]=a,[x,y]=hexXY(p);if(!warSeen({x,y}))warFocus(x,y);tone(58);warFx(620,(g,t)=>{const l=g.createRadialGradient(x,y,4,x,y,30+t*105);l.addColorStop(0,'#fffbe0');l.addColorStop(.35,'#ffb52e');l.addColorStop(.75,'#e23d10bb');l.addColorStop(1,'#5a100000');g.globalAlpha=1-t;g.fillStyle=l;g.beginPath();g.ellipse(x,y-6,30+t*105,22+t*82,0,0,7);g.fill();g.globalAlpha=1},0,x,y);ui.shaker.animate([[0,0],[-7,4],[6,-5],[-3,3],[0,0]].map(([m,n])=>({transform:`translate(${m}px,${n}px)`})),{duration:warTime(300)+1});await warPause(300)}
    if(kind==='roll'){const [p,q]=a,[ax,ay]=hexXY(p),[bx,by]=hexXY(q);warFx(170,(g,t)=>{const x=ax+(bx-ax)*t,y=ay+(by-ay)*t-8;g.fillStyle='#ff8a1fcc';g.beginPath();g.arc(x,y,25,0,7);g.fill();g.fillStyle='#ffe88a';g.beginPath();g.arc(x+Math.sin(t*20)*4,y,14,0,7);g.fill()},0,ax,ay);await warPause(165)}
    if(kind==='volley'){const [p,q,k]=a,[ax,ay]=hexXY(p),[bx,by]=hexXY(q);for(let i=0;i<(k==='투석대'?1:6);i++)warFx(360,(g,t)=>{const x=ax+(bx-ax)*t+(i-2)*6,y=ay-50+(by-ay+30)*t-Math.sin(t*3.14)*80;if(k==='투석대'){g.fillStyle='#6d6a63';g.beginPath();g.arc(x,y,11,0,7);g.fill()}else{g.strokeStyle='#fff3cf';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x-(bx-ax)*.05,y-(by-ay)*.05+(t<.5?8:-8));g.stroke()}},i*25,(ax+bx)/2,(ay+by)/2);await warPause(380)}
    if(kind==='enter'){const v=ui.view.get(a[0]);if(v){const y0=v.y;await warTween(260,t=>{v.fade=1-t+.001;v.y=y0-t*8});v.men=0}}
    if(kind==='word'){const [p,text]=a,[x,y]=hexXY(p);warWord(x,y,text,'#ffe9a8',true);await warPause(380)}
    if(kind==='cry'){const [u,name,crit]=a,v=ui.view.get(u);if(!v)continue;if(!warSeen(v))warLook(u,true);if(wReal(u)&&!ui.auto){const d=document.createElement('div');d.className='warCry '+((W.land?u.s!==myForce():u.s)?'them':'us')+(crit?' crit':'');d.innerHTML=`<img src="${face(u.id)}" alt=""><b>${name}</b><small>${u.n}</small>`;$('#war').append(d);setTimeout(()=>d.remove(),warTime(850))}else warWord(v.x,v.y,name,'#ffe26a',true);tone(620);await warPause(wReal(u)?620:300)}
  }
  alive_(ui);await warPause(60);warSync();warSay()
}
const warSay=t=>{$('#warSay').textContent=t||W.log.at(-1)||'부대를 고르고 푸른 칸으로 옮기세요.'}
const warKeepSave=()=>{if(!W.land)state.life.war=W;store()}
// ---------- taking turns ----------
async function warTurn(){
  const ui=warUI;ui.busy=true;ui.sel=null;ui.mode=null;warCard()
  try{
    let end
    while(!(end=warEnd())){
      if(W.side===0){
        if(ui.auto)for(const u of wUnits(0)){if(u.men&&!u.acted){await warPlay(warThink(u));u.acted=u.moved=true;if(end=warEnd())break}}
        if(end)break
        await warPass();if(W.side===0&&!ui.auto)break
      }else{
        for(const u of wUnits(1)){
          if(!u.men||u.acted)continue
          const dare=wUnits(0).find(v=>v.id===lead&&canDare(u,v)&&duelForce(u)>=duelForce(v)-6)
          if(dare&&!ui.auto&&maybe(.22)){u.dared=true;if(await warDared(u,dare)){await warDuel(u,dare);u.acted=true;if(end=warEnd())break;continue}}
          await warPlay(warThink(u));u.acted=u.moved=true;if(end=warEnd())break
        }
        if(end)break
        await warPass();if(W.side===0&&!ui.auto)break
      }
    }
    if(end)return warOver(end)
    ui.busy=false;warKeepSave();warHead();warPick(wUnits(0).find(u=>!u.acted)||null,true)
  }catch(e){if(e!=='gone')throw e}
}
// Hand the field to the other side; a day ends once both have moved.
async function warPass(){
  const last=W.side!==attackSide();W.side=1-W.side
  if(last){const show=warDawn();await warPlay(show);warHead();const s=W.sky==='rain'||W.sky==='snow';warSay(`${Math.min(W.day,warDays)}일째 · ${warSky[W.sky]}${s?' · 화계를 쓸 수 없습니다':''}`)}
  warReady(W.side);warKeepSave()
}
const warDared=(u,v)=>new Promise(done=>{panel('일기토 도전',`${sayBox(u.id,`${v.n}! 병사들 뒤에 숨지 말고 나와라!`)}<p>상대 무력 ${u.force} · 내 무력 ${v.force}</p><div class="modes"><button id="dareYes" class="on">받아들인다</button><button id="dareNo">물리친다 · 기력 −6</button></div>`);$('#panel').dataset.locked=1;const end=ok=>{delete $('#panel').dataset.locked;$('#panel').close();if(!ok)v.mo=Math.max(1,v.mo-6);done(ok)};$('#dareYes').onclick=()=>end(true);$('#dareNo').onclick=()=>end(false)})
async function warDuel(a,b){
  a.dared=true;const mine=[a,b].find(u=>u.id===lead),foe=mine===a?b:a;let aWins
  if(mine&&!warUI.auto){const win=await playBout('duel',{name:foe.n,face:face(foe.id),power:duelForce(foe)});aWins=win===(mine===a)}
  else aWins=maybe(clamp(.5+(duelForce(a)-duelForce(b))/42,.06,.94))
  wLog(`${a.n}${josa(a.n,'과','와')} ${b.n}의 일기토!`);await warPlay([['word',a.pos,'일기토!'],...duelSettle(a,b,aWins)])
}
// ---------- orders ----------
function warPick(u,look){
  const ui=warUI;ui.sel=u;ui.mode=null;ui.info=null;ui.range=u&&mineU(u)&&!u.moved&&!u.acted?warReach(u):null
  ui.targets=u&&!u.acted&&mineU(u)?[...wFoes(u).filter(e=>inReach(u,e.pos)||u.arm==='병기'&&artReady(u,1)&&hexFar(u.pos,e.pos)<=3).map(e=>e.pos),...(W.land?landTargets(u):attackSide()===0?Object.keys(W.gates).map(Number).filter(p=>W.gates[p]>0&&hexFar(p,u.pos)<=Math.min(2,artFar(u,1))):[]),...Object.keys(W.fac).map(Number).filter(p=>workAt(p).k!=='함정'&&foeSide(workAt(p).s,u.s)&&hexFar(p,u.pos)===1)]:[]
  if(u&&look&&!warSeen(ui.view.get(u)))warLook(u,true)
  ui.stale=true;warCard()
}
function warTap(p){
  const ui=warUI;if(p<0||!ui)return
  const u=wAt(p),s=ui.sel
  if(ui.busy)return
  if(ui.plan){ui.plan=null;ui.stale=true}
  if(ui.mode){if(ui.mode.startsWith('home:')){if(ui.spots.includes(p))return homeSet(p,ui.mode.slice(5))}else if(ui.spots.includes(p))return warConfirm(p);ui.mode=null;ui.stale=true;return warCard()}
  if(u&&mineU(u)&&!(s&&s!==u&&W.land&&false))return warPick(u)
  if(s&&!s.acted&&ui.targets.includes(p))return u?warAim(u):W.land&&W.g[p]==='c'?landSiege(s,p):warRam(p)
  if(W.land&&W.g[p]==='c'&&!(s&&ui.range?.has(p)))return landTown(landTownAt(p))
  if(u){ui.info=u;return warCard()}
  if(s&&ui.range?.has(p)&&!ui.range.get(p).busy&&p!==s.pos)return warGo(s,p)
  const f=workAt(p);if(W.land&&f?.own&&f.s===myForce()&&!(s&&!s.acted))return homeCard(p);if(f&&(f.k!=='함정'||f.s===(W.land?myForce():0)))return warSay(`${W.land?forceName(f.s):f.s?'적':'아군'} ${f.k}${f.max>100?` · 내구 ${Math.max(0,f.hp)} / ${f.max}`:''}${f.wait?' · 내일 완성':''} · ${(warWorks[f.k]||[,,homeWorks[f.k]?.text])[2]}`)
  if(W.land&&s&&!s.acted)return landFar(s,p)
  if(W.land&&heroShown())return heroAsk(p)
  if(W.g[p]==='g'){ui.info=null;return warSay(W.gates[p]>0?`성문 내구 ${W.gates[p]} / ${W.gateMax}`:'부서진 성문입니다.')}
  warSay(({'.':'들판',f:'숲 · 방어 +16%, 불이 잘 붙음',h:'언덕 · 방어 +20%',m:'산 · 지나갈 수 없음',r:W.land?'강 · 건너기 느리고 방어 −26%':'강 · 다리로만 건넘',d:'길 · 빠르게 행군',s:'바다 · 지나갈 수 없음',b:'다리 · 방어 −15%',w:'성벽 · 지나갈 수 없음',c:'성안',k:'본성 · 공격군이 차지하면 승리',q:'공격군 본진 · 빼앗기면 기력이 떨어짐'})[W.g[p]])
}
async function warDo(work,u,done=true){
  const ui=warUI;ui.busy=true;ui.stale=true;warCard()
  try{await work();if(done&&u.men){u.acted=u.moved=true}const end=!W.land&&warEnd();if(end)return warOver(end);if(W.land)landTidy();ui.busy=false;warKeepSave();warHead();if(W.land&&ui.gone)return;if(done){const next=myUnits().find(v=>!v.acted);warPick(next||null,true);if(!next)warSay(W.land?'부대가 모두 움직였습니다. ‘다음 순’을 누르세요.':'모든 부대가 움직였습니다. ‘차례 마침’을 누르세요.')}else warPick(u)}catch(e){if(e!=='gone')throw e}
}
function warGo(u,p){const path=warPath(warUI.range,p),from=u.pos;warDo(async()=>{await warPlay(warWalk(u,path));u.moved=true;if(W.land&&landArrive(u))return;if(u.trapped){u.acted=true;u.was=undefined}else u.was=from},u,false).then(()=>{if(warUI&&!warUI.busy&&u.acted)warPick(myUnits().find(v=>!v.acted)||null)})}
const pct=n=>Math.round(n*100)+'%'
const armLine=u=>`${u.arm} ${aptWord[u.apt]}`
function warAim(e){
  const u=warUI.sel,reach=inReach(u,e.pos),give=warHurt(u,e),back=!e.conf&&e.arm!=='병기'&&hexFar(u.pos,e.pos)<=warRange(e)?warHurt(e,u,.5):0
  const arts=warArms[u.arm].arts.map(([n,c,text,mul],i)=>{const ok=artReady(u,i)&&hexFar(u.pos,e.pos)<=artFar(u,i)&&!(u.arm==='병기'&&!i),why=u.apt<=i?`적성 ${aptWord[i+1]} 필요`:u.mo<c+4?`기력 ${c} 필요`:`성공 ${pct(artOdds(u,e,i))} · 기력 ${c}`;return `<button data-art="${i}" ${ok?'':'disabled'}><b>${n}</b><small>${why}</small><small>${text} · 피해 약 ${Math.min(e.men,Math.round(give*mul)).toLocaleString('ko')}</small></button>`}).join('')
  $('#warCard').innerHTML=`<div class="warFace"><img src="${wReal(e)?face(e.id):art[20]}" alt=""><div><b>${e.n}</b> ${armLine(e)}<small>병력 ${e.men.toLocaleString('ko')} · 기력 ${Math.round(e.mo)}${e.conf?' · 혼란':''}</small><small>공격하면 <b>${Math.min(e.men,give).toLocaleString('ko')}</b> · 반격 ${back.toLocaleString('ko')}${armBeats[u.arm]===e.arm?' · 상성 유리':armBeats[e.arm]===u.arm?' · 상성 불리':''}</small></div></div>
    <div class="warArts"><button id="wHit" class="on" ${reach?'':'disabled'}><b>공격</b><small>${reach?'기력을 쓰지 않음':'사거리 밖'}</small></button>${arts}<button id="wDuel" ${canDare(u,e)?'':'disabled'}><b>일기토</b><small>${canDare(u,e)?`응할 가망 ${pct(dareOdds(u,e))}`:'이웃한 장수에게 한 번'}</small></button><button id="wNo"><b>취소</b></button></div>`
  $('#wHit').onclick=()=>warDo(()=>warPlay(warStrike(u,e)),u)
  for(const b of document.querySelectorAll('#warCard [data-art]'))b.onclick=()=>warDo(()=>warPlay(warArt(u,e,+b.dataset.art)),u)
  $('#wDuel').onclick=()=>warDo(async()=>{u.dared=true;if(maybe(dareOdds(u,e)))await warDuel(u,e);else{e.mo=Math.max(1,e.mo-6);wLog(`${e.n}${josa(e.n,'이','가')} 도전을 피했습니다.`);await warPlay([['word',e.pos,'도전 거절 · 기력 −6']])}},u)
  $('#wNo').onclick=()=>warPick(u)
}
function warRam(p){
  const u=warUI.sel,f=workAt(p),near=hexFar(u.pos,p)<=Math.min(2,warRange(u)),hit=gateHurt(u),name=f?f.k:'성문',strong=u.arm==='병기'?[0,1]:[]
  $('#warCard').innerHTML=`<div class="warFace"><div><b>${name}</b><small>내구 ${f?f.hp:W.gates[p]} / ${f?f.max:W.gateMax} · 예상 피해 ${hit}</small><small>${u.arm==='병기'?'병기는 성문과 시설에 강합니다':'병기 부대라면 세 배로 부숩니다'}</small></div></div><div class="warArts"><button id="wHit" class="on" ${near?'':'disabled'}><b>친다</b><small>피해 약 ${hit}</small></button>${strong.map(i=>{const [n,c]=warArms.병기.arts[i],ok=artReady(u,i)&&(i||near);return `<button data-ram="${i}" ${ok?'':'disabled'}><b>${n}</b><small>기력 ${c} · 피해 약 ${Math.round(hit*(i?1.4:2))}</small></button>`}).join('')}<button id="wNo"><b>취소</b></button></div>`
  const go=mul=>()=>warDo(()=>{const show=[];if(mul!==1)show.push(['cry',u,mul===2?'파성추':'투석']);f?hitWork(u,p,show,mul):hitGate(u,p,show,mul);return warPlay(show)},u)
  $('#wHit').onclick=go(1);for(const b of document.querySelectorAll('[data-ram]'))b.onclick=()=>{const i=+b.dataset.ram;u.mo-=warArms.병기.arts[i][1];go(i?1.4:2)()}
  $('#wNo').onclick=()=>warPick(u)
}
function warConfirm(p){
  const ui=warUI,u=ui.sel,[kind,name]=ui.mode.split(':'),e=wAt(p),f=workAt(p),where=e?e.n:f?f.k:({f:'숲',h:'언덕',c:'성안',b:'다리'})[W.g[p]]||'들판'
  const text=kind==='plot'?`성공률 <b>${pct(plotOdds(u,e,name))}</b> · 기력 ${plotCost(u,name)}`:`자재 ${warWorks[name][0]} (남은 ${stockOf(u.s)})${name==='화구'?` · ${hexDirs[dirTo(u.pos,p)][0]}쪽으로 구릅니다`:''}`
  $('#warCard').innerHTML=`<div class="warFace"><div><b>${name}</b> → ${where}<small>${kind==='plot'?warPlots[name][2]:warWorks[name][2]}</small><small>${text}</small></div></div><div class="warKeys"><button id="wHit" class="on">${kind==='plot'?'쓴다':'짓는다'}</button><button id="wNo">취소</button></div>`
  $('#wHit').onclick=()=>{ui.mode=null;warDo(()=>warPlay(kind==='plot'?warPlot(u,p,name):warBuild(u,p,name)),u)};$('#wNo').onclick=()=>{ui.mode=null;warPick(u)}
}
function warCard(){
  const ui=warUI,box=$('#warCard'),u=ui.info||ui.sel
  if(!u||ui.busy&&!ui.info){box.innerHTML=ui.busy?`<p class="warWait">${W.land?'천하가 움직이는 중':W.side?'적의 차례':'움직이는 중'}…</p>`:W.land?landIdle():'<p class="warWait">부대를 누르면 정보와 명령이 나옵니다.</p>';return}
  const mine=mineU(u)&&u===ui.sel&&!ui.info&&!u.acted,arts=warArms[u.arm].arts.filter((_,i)=>u.apt>i).map(a=>a[0]).join('·')
  box.innerHTML=`<div class="warFace"><img src="${wReal(u)?face(u.id):art[20]}" alt=""><div><b>${u.n}</b> ${u.boss?'총대장 · ':''}${armLine(u)} · ${u.f}진${u.aides?.length?`<small>부장 ${u.aides.map(i=>heroes[i].name).join(' · ')}</small>`:''}<small>병력 ${u.men.toLocaleString('ko')} / ${u.max.toLocaleString('ko')} · 기력 ${Math.round(u.mo)}${u.conf?' · 혼란':''}</small><small>무력 ${u.force} · 통솔 ${u.guard} · 지력 ${u.wit} · 전법 ${arts||'없음'}</small></div></div>
    ${mine?`<div class="warKeys"><button id="wPlot">계략<small>기력</small></button><button id="wBuild">건설<small>자재 ${stockOf(u.s)}</small></button><button id="wForm" ${u.formed?'disabled':''}>진형<small>${u.f}</small></button>${u.was!==undefined&&u.moved?'<button id="wUndo">이동 취소</button>':''}<button id="wWait">대기<small>기력 +4</small></button></div>`:mineU(u)&&u.acted&&!ui.info?'<p class="warWait">이번 차례의 행동을 마쳤습니다.</p>':ui.info?'<div class="warKeys"><button id="wNo">닫기</button></div>':''}`
  if(ui.info)$('#wNo').onclick=()=>warPick(ui.sel)
  if(W.land&&mine)landKeys(box,u)
  if(!mine)return
  if($('#wUndo'))$('#wUndo').onclick=()=>{u.pos=u.was;u.was=undefined;u.moved=false;warSync();warKeepSave();warPick(u)}
  $('#wWait').onclick=()=>warDo(async()=>{u.mo=Math.min(100,Math.max(u.mo,u.mo+4))},u)
  $('#wForm').onclick=()=>{box.innerHTML=`<div class="warForms">${Object.entries(warForms).map(([n,f])=>`<button data-form="${n}" class="${n===u.f?'on':''}"><b>${n}</b><small>${f[3].replace('궁병','노병')}</small></button>`).join('')}</div>`;for(const b of box.querySelectorAll('[data-form]'))b.onclick=()=>{if(b.dataset.form!==u.f){u.f=b.dataset.form;u.formed=true}warPick(u);ui.stale=true}}
  const every=test=>Array.from({length:WC*WR},(_,p)=>p).filter(p=>hexFar(p,u.pos)<=3&&test(p))
  const menu=(kind,rows)=>{
    box.innerHTML=`<div class="warForms">${rows.map(([n,cost,text,ok])=>`<button data-pick="${n}" ${ok?'':'disabled'}><b>${n}</b> ${cost}<small>${text}</small></button>`).join('')}<button id="wNo"><b>취소</b></button></div>`
    $('#wNo').onclick=()=>warPick(u)
    for(const b of box.querySelectorAll('[data-pick]'))b.onclick=()=>{const n=b.dataset.pick;ui.mode=kind+':'+n;ui.spots=every(p=>kind==='plot'?plotFits(u,p,n):workOk(u,p,n));ui.stale=true;box.innerHTML=`<p class="warWait"><b>${n}</b> · 보랏빛 칸에서 ${kind==='plot'?'대상을':'지을 자리를'} 고르세요. 다른 곳을 누르면 취소됩니다.</p>`}
  }
  $('#wPlot').onclick=()=>menu('plot',Object.entries(warPlots).map(([n,x])=>[n,'기력 '+plotCost(u,n),n==='화계'&&wetSky()?'비나 눈이 와서 화종·화구에만 쓸 수 있습니다':x[2],every(p=>plotFits(u,p,n)).length]))
  $('#wBuild').onclick=()=>menu('work',Object.entries(warWorks).map(([n,x])=>[n,'자재 '+x[0],craftOf(u)<x[3]?`도시 기술 ${x[3]} 필요 (지금 ${Math.round(craftOf(u))})`:x[2],every(p=>workOk(u,p,n)).length]))
}
function warOver({win,why}){
  const ours=win===0,ui=warUI,L=state.life,F=W.F;ui.busy=true
  const left=s=>W.units.filter(u=>u.s===s).reduce((n,u)=>n+u.men+(u.men?0:(u.max*.3)),0)
  F.real=[0,1].map(s=>clamp(1-left(s)/W.units.filter(u=>u.s===s).reduce((n,u)=>n+u.max,0),0,.97))
  const duel=W.duels>0&&F.led,day=Math.min(W.day,warDays),kills=W.units.filter(u=>u.s===0&&u.kills).sort((a,b)=>b.kills-a.kills)[0]
  if(duel)L.me.duels+=1
  warKeepSave()
  notice(ours?'승리':'패배',`<p>${day}일째, ${why}.</p><p>아군 피해 ${Math.round(F.real[0]*100)}% · 적군 피해 ${Math.round(F.real[1]*100)}%${kills?`<br>가장 큰 공 · ${kills.n} (${kills.kills}개 부대 격파)`:''}</p>`,'계속',()=>{closeWar();W=null;L.war=null;L.fight=null;finishFight(F,ours,F.real[0],duel)},true)
}
function warHelpBox(){notice('군단 전투',`<h4>이기는 법</h4>공격군은 성문을 부수고 본성에 들어가거나 적 총대장(帥)을 무너뜨리면 이깁니다. 수비군은 서른 날을 버티거나 공격군 총대장을 무너뜨리면 이깁니다.
  <h4>한 차례</h4>부대마다 한 번 옮기고 한 번 행동합니다. 흰 테두리가 아직 움직이지 않은 부대입니다. 적의 옆 칸에 들어서면 그 자리에 멈춥니다.
  <h4>병력과 기력</h4>파란 막대가 병력, 노란 막대가 기력입니다. 기력은 전법과 계략에 쓰고 날마다 3씩 돌아옵니다. 기력이 낮으면 피해가 줄고, 맞아서 0이 되면 부대가 흩어집니다.
  <h4>병기와 적성</h4>창은 기병에, 기병은 극병에, 극은 창병에 강합니다. 노는 두 칸 밖을 쏘고, 병기는 느리지만 성문과 시설을 세 배로 부숩니다. 적성 B는 첫째, A는 둘째, S는 셋째 전법까지 씁니다. C는 전법을 쓰지 못합니다.
  <h4>전법으로 옮기기</h4>창은 밀어내고, 극은 끌어당기거나 여럿을 베고, 기병은 밀고 따라붙거나 뚫고 지나갑니다. 밀린 적이 벽이나 다른 부대에 부딪히면 더 다치고, 불이나 함정으로 밀면 그대로 당합니다.
  <h4>지원 공격</h4>의형제와 배필, 친밀도 60이 넘는 벗, 핏줄이 같은 적을 에워싸면 함께 칩니다.
  <h4>건설</h4>자재로 진·태고대·궁노대·투석대·토루를 세웁니다. 막사 곁에서 쉬면 병사와 기력이 돌아오고, 세 차례에 걸쳐 짓는 성채는 들판의 작은 성이 되어 둘레를 지킵니다. 화종과 화구는 불이 닿으면 터지고 둘레의 다른 화종까지 잇따라 터뜨립니다. 아군도 다치니 거리를 두세요.
  <h4>계략</h4>기력을 씁니다. 화계는 바람 부는 쪽으로 번지고 비와 눈에는 꺼집니다. 위보에 걸린 적은 뒤로 물러나고, 교란에 걸리면 이틀 동안 움직이지 못합니다.
  <h4>부장</h4>병력보다 장수가 많으면 남은 장수는 부장이 되어 모자란 능력과 적성을 채웁니다.
  <h4>진형</h4>한 차례에 한 번 행동을 쓰지 않고 바꿉니다. 에워싸기에는 학익, 버티기에는 방원이 좋습니다.
  <h4>일기토</h4>이웃한 적장에게 부대마다 한 번 도전합니다. 주인공이 나서면 직접 겨룹니다.
  <h4>본진</h4>공격군의 본진을 수비군이 차지하면 날마다 공격군의 기력이 떨어집니다.`)}
