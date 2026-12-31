// The country as the player sees it: one ground from the northern steppe to the southern sea, with
// cities, marching regiments, grain carts and travellers. The camera moves; the ground is painted in pieces.
const landWide=(LC+.5)*HXW,landTall=LR*HXR+130,CHUNK=512
let landCam=null
const landChunks=new Map()
function landFocus(x,y,smooth){
  if(!warUI.flat)return stageFocus(x,y,smooth)
  const c=landCam;if(!smooth){c.x=x;c.y=y;c.to=null;landClamp();return}
  c.to=[x,y]
}
function landClamp(){const c=landCam,b=$('#landView');if(!b)return;const w=b.clientWidth/c.z/2,h=b.clientHeight/c.z/2;c.x=landWide<2*w?landWide/2:clamp(c.x,w,landWide-w);c.y=landTall<2*h?landTall/2:clamp(c.y,h,landTall-h)}
const landSeen=(x,y)=>{if(!warUI.flat){const [a,c]=field3D.toScreen(x,y),b=$('#landView');return a>40&&c>90&&a<b.clientWidth-40&&c<b.clientHeight-70}const b=$('#landView'),c=landCam;return b&&Math.abs(x-c.x)*c.z<b.clientWidth/2-30&&Math.abs(y-c.y)*c.z<b.clientHeight/2-50}
const landNearView=(x,y,m=120)=>{if(!warUI.flat){const [a,c]=field3D.toScreen(x,y),b=$('#landView');return a>-m&&c>-m&&a<b.clientWidth+m&&c<b.clientHeight+m}const b=$('#landView'),c=landCam;return Math.abs(x-c.x)*c.z<b.clientWidth/2+m*c.z&&Math.abs(y-c.y)*c.z<b.clientHeight/2+m*c.z}
// ---------- opening ----------
async function openLand(focus){
  const L=state.life;L.view='land';state.view='life'
  if(warUI?.land&&!warUI.gone){landRefresh();return}
  closeWar();landOn();viewScreen('war')
  const el=$('#war')
  el.innerHTML=`<div class="warTop"><button id="landMe" aria-label="내 정보"><img src="${face(lead)}" alt=""></button><div class="warDay"><b id="warDay"></b><small id="warSky"></small></div><div class="landSums"><small id="landSum"></small></div>
      <nav class="toolbox"><button id="landCity">${toolIcon('castle')}<span>도시로</span></button><button id="warZoomIn">${toolIcon('plus')}<span>확대</span></button><button id="warZoomOut">${toolIcon('minus')}<span>축소</span></button><button id="landList">${toolIcon('list')}<span>부대</span></button><button id="landPowers">${toolIcon('flag')}<span>세력</span></button><button id="warMenu">${toolIcon('menu')}<span>메뉴</span></button><button id="warHelp">${toolIcon('help')}<span>도움말</span></button></nav></div>
    <div id="landView"><canvas id="landCanvas"></canvas><div id="landSide"></div><div id="landLog" aria-live="off"></div><div id="landRound"><canvas id="landMini" width="156" height="156" aria-label="천하 축소 지도"></canvas><i>北</i></div></div>
    <div id="warCard"></div><div id="warFoot"><p id="warSay" role="status"></p><button id="landQuick" aria-pressed="false">빠르게</button><button id="warEndTurn" class="primary">다음 순 ›</button></div>`
  const at=hexXY(focus??landMine()[0]?.pos??heroHex());warUI={flat:field3D.broken,gone:true}
  if(!field3D.broken){field3D.lens.x=field3D.vx(at[0]);field3D.lens.z=field3D.vz(at[1]);field3D.lens.far=landFar_}
  landCam??={x:at[0],y:at[1],z:clamp(innerWidth/900,.5,.85),to:null}
  if(focus!==undefined)[landCam.x,landCam.y]=hexXY(focus);else if(landMine().length)[landCam.x,landCam.y]=at
  const ui=warUI={land:true,cam:true,flat:field3D.broken,shaker:$('#landView'),sel:null,mode:null,busy:true,auto:false,fast:false,view:new Map(),fx:[],zoom:1,img:{},frame:0,born:performance.now()}
  const calm=go=>()=>ui.busy?toast('움직임이 끝난 뒤 열 수 있습니다.'):go()
  $('#landMe').onclick=calm(()=>lifeSheet(lead));$('#landCity').onclick=()=>{if(ui.busy)return;if(manOf(lead).out)return toast('부대를 이끌고 나와 있습니다. 우리 도시에 들어가면 돌아갈 수 있습니다.');if(heroField()!==null){const p=heroField();return heroAsk(landTowns.map(q=>[hexFar(q,p),q]).sort((a,b)=>a[0]-b[0])[0][1])}L.view='city';closeWar();openLife()}
  $('#warZoomIn').onclick=()=>landZoom(1.3);$('#warZoomOut').onclick=()=>landZoom(.77);$('#landList').onclick=calm(landRoster);$('#landPowers').onclick=calm(()=>lifePowers())
  $('#warMenu').onclick=calm(gameMenu);$('#warHelp').onclick=landHelp
  $('#landQuick').onclick=()=>{ui.quick=!ui.quick;L.quick=ui.quick;$('#landQuick').setAttribute('aria-pressed',ui.quick)};if(L.quick)$('#landQuick').click()
  $('#warEndTurn').onclick=()=>{if(!ui.busy)landTurn()}
  landHands($('#landCanvas'))
  $('#landMini').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();landFocus((e.clientX-r.left)/r.width*landWide,(e.clientY-r.top)/r.height*landTall)}
  el.classList.add('ink')
  try{
    landLoading(true)
    const names={earthMap:'earth',turf:'ground-day',dirt:'ground-earth',leaf:'ground-leaf',water:'ground-water',nature:'bf-day',works:'bf-camp'}
    await Promise.all([...Object.entries(names).map(async([k,n])=>ui.img[k]=await fieldImage(n)),...new Set(Object.values(warSoldier))].map(async n=>{if(typeof n==='string')ui.img[n]=await fieldImage(n)}))
    alive_(ui)
    if(!ui.flat&&!await openStage(ui))ui.flat=true
    alive_(ui);landRefresh();if(ui.flat)landLoop(ui);ui.busy=false
    landLoading(false)
    const mine=landMine();landPickFirst(mine);warSay(mine.length?'부대를 골라 움직이거나 ‘다음 순’을 누르세요.':'지도 아무 곳이나 누르면 내 영웅이 그곳으로 갑니다. 도시를 누르면 출진할 수도 있습니다.');if(!mine.length)warCard()
    store();if(!$('#panel').open&&!$('#notice').open)nextLifeCard()
  }catch(e){if(e!=='gone'){console.error(e);toast('지도를 불러오지 못했습니다. 다시 열어 주세요.')}}
}
const landPickFirst=mine=>warPick((mine||landMine()).find(u=>!u.acted)||null)
function landRefresh(){
  const ui=warUI;if(!ui?.land)return;landOn()
  for(const [u] of ui.view)if(!W.units.includes(u))ui.view.delete(u)
  for(const u of W.units){const [x,y]=hexXY(u.pos),v=ui.view.get(u);if(v)Object.assign(v,{x,y,men:u.men,fade:0,shake:0,lunge:0});else ui.view.set(u,{x,y,men:u.men,face:hexXY(landTowns[u.goal]??u.pos)[0]<x?-1:1});landArt(u)}
  if(ui.sel&&!W.units.includes(ui.sel))ui.sel=null
  landHead();ui.stale=true
}
// Portrait figures are fetched as the people appear.
function landArt(u){const ui=warUI;if(!wReal(u)||u.art_===ui)return;const key='u'+u.k;if(key in ui.img)return;ui.img[key]=null;fieldImage(unitArt({id:u.id,role:u.arm==='기'?'기병':heroes[u.id].role==='기병'?'창병':heroes[u.id].role}).replace(/^assets\/|\.webp$/g,'')).then(i=>{ui.img[key]=i;ui.stale=true}).catch(()=>{})}
function landHead(){
  landSidebar()
  const f=myForce(),mine=landMine()
  $('#warDay').textContent=`${state.year}년 ${state.month}월 ${decadeName()}`
  $('#warSky').textContent=`${warSky[W.sky]}${W.wind[1]?' · '+hexDirs[W.wind[0]][0]+'쪽 바람':''}`
  $('#landSum').innerHTML=f<0?`재야 · 부대 ${W.units.length}개가 천하를 오갑니다`:`${forceDot(f)}${forceName(f)} · 도시 ${townsOf(f).length} · 금 ${Math.round(forceOf(f).gold).toLocaleString('ko')} · 군량 ${Math.round(forceOf(f).rice).toLocaleString('ko')} · 내가 지휘하는 부대 ${mine.length}`
  $('#warEndTurn').classList.toggle('ready',mine.length>0&&!mine.some(u=>!u.acted))
}
// ---------- hands on the map ----------
function landZoom(k,cx,cy){
  if(!warUI.flat)return stageZoom(k,cx,cy)
  const c=landCam,b=$('#landView'),z=clamp(c.z*k,Math.max(.13,Math.min(b.clientWidth/landWide,b.clientHeight/landTall)),1.5)
  if(cx!==undefined){const dx=(cx-b.clientWidth/2),dy=(cy-b.clientHeight/2);c.x+=dx/c.z-dx/z;c.y+=dy/c.z-dy/z}
  c.z=z;c.to=null;landClamp();warUI.stale=true
}
function landHands(el){
  const pts=new Map();let moved=0,gap=0
  const spot=e=>{const r=el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(e.isPrimary)pts.clear();pts.set(e.pointerId,spot(e));if(pts.size===1)moved=0;else{moved=99;const [a,b]=[...pts.values()];gap=Math.hypot(a[0]-b[0],a[1]-b[1])}}
  el.onpointermove=e=>{
    const was=pts.get(e.pointerId);if(!was)return;const now=spot(e),dx=now[0]-was[0],dy=now[1]-was[1];pts.set(e.pointerId,now)
    if(pts.size===2){const [a,b]=[...pts.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)landZoom(g/gap,(a[0]+b[0])/2,(a[1]+b[1])/2);gap=g}
    moved+=Math.abs(dx)+Math.abs(dy);if(moved>8&&!warUI.flat)stagePan(dx/pts.size,dy/pts.size);else if(moved>8){const k=pts.size;landCam.x-=dx/landCam.z/k;landCam.y-=dy/landCam.z/k;landCam.to=null;landClamp();warUI.stale=true}
  }
  const up=e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);gap=0;if(!p||moved>8||e.type==='pointercancel')return;if(!warUI.flat){landTap(...field3D.fromScreen(p[0],p[1]));return}const b=$('#landView'),c=landCam;landTap(c.x+(p[0]-b.clientWidth/2)/c.z,c.y+(p[1]-b.clientHeight/2)/c.z)}
  el.onpointerup=el.onpointercancel=up
  el.onwheel=e=>{e.preventDefault();const [x,y]=spot(e);landZoom(e.deltaY<0?1.15:.87,x,y)}
}
function landHexAt(x,y){let best=-1,d=1e9;const r=Math.round((y-warTop)/HXR);for(let j=Math.max(0,r-1);j<=Math.min(WR-1,r+1);j++)for(let i=Math.max(0,Math.floor(x/HXW)-1);i<=Math.min(WC-1,Math.floor(x/HXW)+1);i++){const p=hp_(i,j),[a,b]=hexXY(p),k=(a-x)**2+((b-y)*1.05)**2;if(k<d){d=k;best=p}}return best}
function landTap(x,y){
  const ui=warUI;if(!ui||ui.busy)return
  let p=landHexAt(x,y)
  // Far out, a city is easier to mean than to hit.
  if(W.land&&!wAt(p)&&(ui.flat?landCam.z<.55:field3D.lens.far>15)){const k=ui.flat?landCam.z:1/field3D.lens.far*8;const near=landTowns.map((q,t)=>[Math.hypot(hexXY(q)[0]-x,hexXY(q)[1]-y)*k,q]).sort((a,b)=>a[0]-b[0])[0];if(near[0]<26)p=near[1]}
  warTap(p)
}
// ---------- orders that only make sense here ----------
const landIdle=()=>heroIdle()
function landKeys(box,u){
  const row=box.querySelector('.warKeys');if(!row)return
  const b=document.createElement('button');b.innerHTML=`행선지<small>${townName(u.goal)}</small>`;b.onclick=()=>{warSay('갈 도시를 지도에서 누르세요.');warUI.aim=u};row.prepend(b)
  const face_=box.querySelector('.warFace>div');if(face_){const s=document.createElement('small');s.textContent=`군량 ${Math.max(0,u.food)}순 치 · ${townName(u.home)}에서 출진`;face_.append(s)}
}
function landTown(t){
  const ui=warUI,u=ui.aim||ui.sel,T=state.life.towns[t]
  if(ui.aim){ui.aim=null;return landSend(u,t)}
  if(ui.sel&&mineU(ui.sel)&&!ui.info)return lifeAsk(townName(t),landTownText(t),[['이 부대를 이 도시로 보낸다',`${ui.sel.n} · ${T.f===myForce()?'들어가 주둔합니다':foeSide(T.f,myForce())?'다가가 성을 칩니다':'동맹·휴전 중인 도시입니다'}`,()=>{$('#panel').close();landSend(ui.sel,t)},!foeSide(T.f,myForce())&&T.f!==myForce()],['도시 살펴보기','',()=>lifeTownCard(t)],['닫는다','',()=>$('#panel').close()]])
  lifeTownCard(t)
}
const landTownText=t=>{const T=state.life.towns[t];return `<p>${forceDot(T.f)}<b>${forceName(T.f)}</b> · 병력 ${T.men.toLocaleString('ko')} · 내구 ${Math.round(cityHp(t)).toLocaleString('ko')} / ${Math.round(cityMax(t)).toLocaleString('ko')}</p>`}
function landSend(u,t){
  const T=state.life.towns[t];if(!foeSide(T.f,u.s)&&T.f!==u.s)return toast('동맹이나 휴전 중인 도시로는 군사를 들일 수 없습니다.')
  u.goal=t;warKeepSave();warSay(`${u.n} 부대의 행선지를 ${townName(t)}${josa(townName(t),'으로','로')} 정했습니다. ‘다음 순’에 스스로 나아갑니다.`);warPick(u)
}
// A hexagon beyond this turn's reach: walk as far as the road allows.
function landFar(u,p){
  const c=W.g[p];if('ms'.includes(c))return warSay(c==='m'?'험한 산이라 지나갈 수 없습니다.':'바다입니다.')
  if(!warUI.range)return warSay('이 부대는 이번 순에 이미 옮겼습니다.')
  const d=landDist(p);let to=u.pos;for(const [q,r] of warUI.range)if(!r.busy&&d[q]<d[to])to=q
  if(to===u.pos)return warSay('그쪽으로는 길이 없습니다.');warGo(u,to)
}
function landSiege(u,p){
  const t=landTownAt(p),T=state.life.towns[t],near=hexFar(u.pos,p)<=Math.max(1,Math.min(2,warRange(u))),mates=landMine().filter(x=>hexFar(x.pos,p)<=4),men=mates.reduce((n,x)=>n+x.men,0),ids=best(menIn(t,T.f),1)[0]
  const arts=u.arm==='병기'?warArms.병기.arts.map(([n,c],i)=>`<button data-ram="${i}" ${artReady(u,i)&&(i||hexFar(u.pos,p)===1)?'':'disabled'}><b>${n}</b><small>기력 ${c} · 내구 약 −${Math.round(gateHurt(u)*1.25*(i?1.4:2))}</small></button>`).join(''):''
  $('#warCard').innerHTML=`<div class="warFace">${T.f>=0&&ids!==undefined?`<img src="${face(ids)}" alt="">`:''}<div><b>${townName(t)}</b> ${forceName(T.f)}<small>병력 ${T.men.toLocaleString('ko')} · 내구 ${Math.round(cityHp(t)).toLocaleString('ko')} / ${Math.round(cityMax(t)).toLocaleString('ko')}</small><small>한 번 치면 내구 −${Math.round(gateHurt(u)*1.25)} · 병력 −${siegeMen(u,T)} · 반격 ${near?siegeBack(u,t).toLocaleString('ko'):0}</small></div></div>
    <div class="warArts"><button id="wHit" class="on" ${near?'':'disabled'}><b>성을 친다</b><small>지도에서 이어서 싸웁니다</small></button>${arts}<button id="wArena" ${T.f<0?'disabled':''}><b>성 앞 전장</b><small>둘레 부대 ${mates.length}개 ${men.toLocaleString('ko')}명으로 결판</small></button><button id="wNo"><b>취소</b></button></div>`
  const go=(mul,cost,name)=>()=>warDo(()=>{const show=[];if(cost){u.mo-=cost;show.push(['cry',u,name])}landStorm(u,t,show,mul);return warPlay(show)},u)
  $('#wHit').onclick=go(1);for(const b of document.querySelectorAll('[data-ram]'))b.onclick=go(+b.dataset.ram?1.4:2,warArms.병기.arts[+b.dataset.ram][1],warArms.병기.arts[+b.dataset.ram][0])
  $('#wArena').onclick=()=>{const crew=[...new Set(mates.sort((a,b)=>b.men-a.men).flatMap(landCrew))],led=crew.includes(lead);lifePlan({from:mates[0].home,to:t,men,ids:crew.filter(i=>i!==lead).slice(0,11),foes:best(menIn(t,T.f),12),defend:false,led,field:mates.map(x=>x.k),arms:Object.fromEntries(mates.filter(wReal).map(x=>[x.id,x.arm]))})}
  $('#wNo').onclick=()=>warPick(u)
}
function landRoster(){
  const row=u=>`<button data-unit="${u.k}"><img loading="lazy" src="${wReal(u)?face(u.id):art[20]}" alt=""><span><b>${forceDot(u.s)}${u.n}</b><small>${forceName(u.s)} · ${u.arm} · 병력 ${u.men.toLocaleString('ko')} · 기력 ${Math.round(u.mo)}</small><small>${townName(u.home)} → ${townName(u.goal)}${u.cmd&&mineU(u)?' · 내 지휘':''}</small></span></button>`
  const mine=landMine(),rest=W.units.filter(u=>!mine.includes(u)).sort((a,b)=>(b.s===myForce())-(a.s===myForce())||(b.goal===herePlace())-(a.goal===herePlace())||a.s-b.s)
  panel('천하를 오가는 부대',`${mine.length?`<h4>내가 지휘하는 부대</h4><div class="lifePeople">${mine.map(row).join('')}</div>`:''}<h4>그 밖의 부대 ${rest.length}</h4><div class="lifePeople">${rest.map(row).join('')||'<p>지금 길 위에 다른 군세가 없습니다.</p>'}</div>`)
  for(const b of document.querySelectorAll('[data-unit]'))b.onclick=()=>{const u=W.units.find(x=>x.k===+b.dataset.unit);$('#panel').close();if(u){landFocus(...hexXY(u.pos));if(mineU(u))warPick(u);else{warUI.info=u;warCard()}}}
}
// ---------- ten days ----------
async function landTurn(){
  const ui=warUI,L=state.life;ui.busy=true;ui.sel=null;ui.mode=ui.aim=null;warCard();store()
  try{
    const order=W.units.slice().sort((a,b)=>(b.cmd?1:0)-(a.cmd?1:0)||Math.random()-.5)
    for(const u of order){
      if(!(u.men>0)||u.acted||u.gone)continue
      const v=ui.view.get(u),show=landThink(u);u.acted=u.moved=true
      const mine=mineU(u)||W.units.some(x=>mineU(x)&&hexFar(x.pos,u.pos)<4),watch=!ui.quick&&v&&(landNearView(v.x,v.y,60)||mine)
      if(show.length&&watch){ui.auto=!mine;if(mine&&!landSeen(v.x,v.y))warLook(u,true);await warPlay(show)}else landSnap()
      landTidy();landPrune()
    }
    ui.auto=false;landSorties()
    const dawn=landDawn(),near=dawn.filter(([k,...a])=>{const p=k==='hit'?a[1]:null;return p?ui.view.get(p)&&landNearView(ui.view.get(p).x,ui.view.get(p).y):landNearView(...hexXY(typeof a[0]==='number'?a[0]:0))})
    if(!ui.quick&&near.length){ui.auto=near.length>6;await warPlay(near.slice(0,14));ui.auto=false}
    landReady();const month=landCalendar();ui.since=performance.now();landRefresh();ui.busy=false;warKeepSave()
    const mine=landMine();landPickFirst(mine);if(mine[0]&&!landSeen(...hexXY(mine[0].pos)))warLook(mine[0],true)
    warSay(`${state.month}월 ${decadeName()}${W.log.length?' · '+W.log.at(-1):''}`)
    if(month)lifeDigest();else if(L.queue.length)nextLifeCard()
  }catch(e){if(e!=='gone')throw e}
}
function landSnap(){for(const [u,v] of warUI.view){[v.x,v.y]=hexXY(u.pos);v.men=u.men}for(const u of W.units)if(!warUI.view.has(u)){const [x,y]=hexXY(u.pos);warUI.view.set(u,{x,y,men:u.men,face:1});landArt(u)}}
function landPrune(){for(const [u] of warUI.view)if(!W.units.includes(u))warUI.view.delete(u)}
// ---------- painting the country ----------
function landPiece(ci,cj,half){
  const key=ci+'.'+cj+(half?'h':'');if(landChunks.has(key)){const c=landChunks.get(key);landChunks.delete(key);landChunks.set(key,c);return c}
  const c=document.createElement('canvas'),q=half?.5:1,img=warUI.img;c.width=c.height=CHUNK*q
  const g=c.getContext('2d',{alpha:false}),X=ci*CHUNK,Y=cj*CHUNK;g.scale(q,q);g.translate(-X,-Y)
  g.fillStyle='#24699a';g.fillRect(X,Y,CHUNK,CHUNK);g.imageSmoothingQuality='high'
  const oy=warTop-48;g.drawImage(img.earthMap,0,oy,5600,5200)
  const pat=(i,k)=>{const p=g.createPattern(i,'repeat');p.setTransform(new DOMMatrix().scale(k));return p},cells=[]
  for(let y=Math.max(0,Math.floor((Y-warTop-150)/HXR));y<=Math.min(LR-1,Math.ceil((Y+CHUNK-warTop+190)/HXR));y++)for(let x=Math.max(0,Math.floor((X-150)/HXW));x<=Math.min(LC-1,Math.ceil((X+CHUNK+110)/HXW));x++)cells.push(hp_(x,y))
  const rnd=(p,n)=>((p*7919+n*104729)*2654435761>>>0)%1000/1000
  const blob=(kinds,image,k,alpha,size)=>{g.fillStyle=pat(image,k);for(const p of cells)if(kinds.includes(landText[p])){const [x,y]=hexXY(p);g.globalAlpha=alpha;for(let i=0;i<4;i++){g.beginPath();g.ellipse(x+(rnd(p,i)-.5)*46,y+(rnd(p,i+9)-.5)*36,size*(.8+rnd(p,i+3)*.5),size*(.6+rnd(p,i+5)*.4),0,0,7);g.fill()}}g.globalAlpha=1}
  blob('.dbcf',img.turf,.45,.3,50);blob('hm',img.turf,.45,.16,48);blob('f',img.leaf,.45,.34,34)
  // The rivers run as one line from the mountains to the sea.
  g.lineCap=g.lineJoin='round'
  const wet=(w,style,a)=>{g.strokeStyle=style;g.globalAlpha=a;landRivers.forEach((r,n)=>{g.lineWidth=w*(n<2?1:.72);g.beginPath();r.forEach(([x,y],i)=>{const [p,q]=r[i+1]||r[i];if(!i)g.moveTo(x,y+oy);else g.quadraticCurveTo(x,y+oy,(x+p)/2,(y+q)/2+oy)});g.stroke()});g.globalAlpha=1}
  wet(50,'#7b6a45',.55);wet(40,'#2d6f9c',1);wet(36,pat(img.water,.6),.85)
  // Roads.
  const lane=(w,style,a)=>{g.strokeStyle=style;g.lineWidth=w;g.globalAlpha=a;for(const r of landRoads){if(!r.some(p=>{const [x,y]=hexXY(p);return x>X-200&&x<X+CHUNK+200&&y>Y-200&&y<Y+CHUNK+200}))continue;g.beginPath();r.forEach((p,i)=>{const [x,y]=hexXY(p);if(!i)return g.moveTo(x,y);const [a_,b]=hexXY(r[i-1]);g.quadraticCurveTo(a_,b,(a_+x)/2,(b+y)/2);if(i===r.length-1)g.lineTo(x,y)});g.stroke()}g.globalAlpha=1}
  lane(25,'#6d5531',.4);lane(18,pat(img.dirt,.5),.95)
  for(const p of cells){
    const [x,y]=hexXY(p),t=landText[p]
    if(t==='b'){g.fillStyle='#4a2f17';g.fillRect(x-24,y-30,48,60);g.fillStyle='#9a6a3a';for(let i=-28;i<28;i+=9)g.fillRect(x-21,y+i,42,7)}
    if(t==='h'&&rnd(p,1)<.72)warSprite(g,'day','hill11',x+(rnd(p,2)-.5)*18,y+2,.72+rnd(p,3)*.3,img.nature)
    if(t==='m'){const big=rnd(p,4)<.42;warSprite(g,'day',(big?'peakS':'peakT')+Math.floor(rnd(p,5)*(big?3:4)),x+(rnd(p,6)-.5)*20+(big?-40:0),y+(big?-40:6),big?.95:.98,img.nature)}
    if(t==='f')for(const [i,a,b] of [[0,-20,-12],[1,18,-6],[2,-4,13]])warSprite(g,'day','tree'+Math.floor(rnd(p,i+20)*9),x+a,y+b,.44,img.nature)
    if(t==='.'&&rnd(p,8)<.1)warSprite(g,'day','tree'+Math.floor(rnd(p,9)*9),x+(rnd(p,10)-.5)*40,y,.36,img.nature)
  }
  // Farmland around the cities.
  for(const p of cells)if('.d'.includes(landText[p])&&hexNear[p].some(q=>landText[q]==='c')&&rnd(p,30)<.62){const [x,y]=hexXY(p);for(let i=0;i<3;i++){g.fillStyle=['#a7a03a','#7f9a3b','#c2aa4c'][Math.floor(rnd(p,i+31)*3)];g.globalAlpha=.6;const fx=x-31+i*22,fy=y+(i&1?-3:5);g.fillRect(fx,fy-10,19,19);g.globalAlpha=.4;g.fillStyle='#4c4a1c';for(let j=0;j<4;j++)g.fillRect(fx,fy-8+j*5,19,1.3)}g.globalAlpha=1}
  landChunks.set(key,c);const max=half?70:26;let n=0;for(const k of landChunks.keys())if(k.endsWith('h')===!!half)n++;if(n>max)for(const k of landChunks.keys())if(k.endsWith('h')===!!half){landChunks.delete(k);break}
  return c
}
function landCityArt(g,t,now){
  const T=state.life.towns[t],size=lifeTowns[t].size,[x,y]=hexXY(landTowns[t]),k=[0,.78,.95,1.14][size],color=T.f<0?'#8b8b85':forceOf(T.f).color
  g.save();g.translate(x,y);g.scale(k,k)
  g.fillStyle='#0004';g.beginPath();g.ellipse(6,20,58,25,0,0,7);g.fill()
  const wall=(x0,y0,x1,y1,h)=>{g.fillStyle='#8b877d';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.lineTo(x1,y1-h);g.lineTo(x0,y0-h);g.fill();g.fillStyle='#b4b0a5';g.beginPath();g.moveTo(x0,y0-h);g.lineTo(x1,y1-h);g.lineTo(x1,y1-h-4);g.lineTo(x0,y0-h-4);g.fill()}
  g.fillStyle='#b8a47e';g.beginPath();g.moveTo(-52,2);g.lineTo(0,-24);g.lineTo(52,2);g.lineTo(0,28);g.fill()
  wall(-52,2,0,-24,13);wall(0,-24,52,2,13)
  const house=(a,b,w,c)=>{g.fillStyle='#dccfae';g.fillRect(a-w/2+2,b-7,w-4,9);g.fillStyle=c;g.beginPath();g.moveTo(a-w/2-2,b-6);g.lineTo(a-w/2+4,b-14);g.lineTo(a+w/2-4,b-14);g.lineTo(a+w/2+2,b-6);g.fill()}
  house(-28,2,18,'#5b6470');house(28,2,18,'#6d6253');if(size>1){house(-13,14,17,'#5b6470');house(16,14,17,'#5b6470')}
  // The keep, taller in greater cities.
  for(let i=0;i<size;i++){const w=34-i*8,b=2-i*17;g.fillStyle='#8d2a1b';g.fillRect(-w/2+3,b-13,w-6,14);g.fillStyle='#ecd9a6';g.fillRect(-w/4,b-10,w/2,7);g.fillStyle='#1f6a5c';g.beginPath();g.moveTo(-w/2-6,b-11);g.quadraticCurveTo(-w/2+3,b-15,-w/2+6,b-22);g.lineTo(w/2-6,b-22);g.quadraticCurveTo(w/2-3,b-15,w/2+6,b-11);g.fill();g.fillStyle='#dcb64f';g.fillRect(-w/2+6,b-24,w-12,2.5)}
  wall(-52,2,0,28,15);wall(0,28,52,2,15)
  for(const [a,b] of [[-52,2],[52,2],[0,28]]){g.fillStyle='#99958a';g.fillRect(a-7,b-24,14,25);g.fillStyle='#22574c';g.beginPath();g.moveTo(a-11,b-22);g.lineTo(a,b-33);g.lineTo(a+11,b-22);g.fill()}
  g.fillStyle='#2b1809';g.beginPath();g.moveTo(-34,16);g.lineTo(-22,22);g.lineTo(-22,11);g.lineTo(-34,5);g.fill()
  const wave=Math.sin(now/420+t)*2;g.fillStyle='#3a2815';g.fillRect(31,-56,2.5,48);g.fillStyle=color;g.beginPath();g.moveTo(33,-56);g.quadraticCurveTo(45,-58+wave,59,-54+wave);g.lineTo(59,-37+wave);g.quadraticCurveTo(45,-41+wave,33,-38);g.fill();g.fillStyle='#fff';g.font='800 13px serif';g.textAlign='center';g.textBaseline='middle';if(T.f>=0)g.fillText(heroes[forceOf(T.f).lord].name[0],46,-47+wave)
  if(T.hot>0){for(let i=0;i<3;i++){const a=now/600+i*2;g.fillStyle=`rgba(50,42,38,${.35-(a%1)*.3})`;g.beginPath();g.arc(-20+i*18+Math.sin(a*3)*4,-20-(a%1)*46,8+(a%1)*13,0,7);g.fill()}}
  g.restore()
}
function landCityName(g,t,z){
  const T=state.life.towns[t],[x,y]=hexXY(landTowns[t]),k=clamp(.8/z,.9,3),here=t===herePlace()&&!manOf(lead).out,color=T.f<0?'#5d5d58':forceOf(T.f).color
  g.save();g.translate(x,y+(z<.4?26:40)*Math.min(1.4,k));g.scale(k,k);g.textAlign='center';g.textBaseline='middle';g.font='800 15px serif'
  const name=townName(t),men=T.men>999?(T.men/1000).toFixed(T.men<9950?1:0)+'천':T.men,w=Math.max(46,name.length*16+34);g.fillStyle=here?'#ffdf62':'#10141fe8';g.fillRect(-w/2-1,-10,w+2,20);g.fillStyle=color;g.fillRect(-w/2,-9,5,18);g.fillStyle=here?'#17130a':'#fff';g.fillText(name,-12,0);g.font='700 11px sans-serif';g.fillStyle=here?'#5b3b04':'#ffe09a';g.fillText(men,w/2-16,1)
  const part=cityHp(t)/cityMax(t);if(part<.99&&T.f>=0){g.fillStyle='#000c';g.fillRect(-w/2,11,w,5);g.fillStyle=part<.35?'#ff5640':'#7bd063';g.fillRect(-w/2+1,12,(w-2)*clamp(part,0,1),3)}
  g.restore()
}
// Merchants and farmers of no consequence, forever on the road between two cities.
const landFolkKinds=['cart','farmer','trader','rider']
function landPerson(g,x,y,kind,now,face_,color){
  const s=Math.sin(now/130),bob=Math.abs(s)*1.6;g.save();g.translate(x,y);g.scale(face_*1.15,1.15);g.fillStyle='#0004';g.beginPath();g.ellipse(0,5,kind==='cart'?17:7,3.5,0,0,7);g.fill()
  const man=(a,c,hat)=>{g.fillStyle='#35281c';g.fillRect(a-2.5+s,0,2,5);g.fillRect(a+.7-s,0,2,5);g.fillStyle=c;g.fillRect(a-3.5,-9-bob,7,10);g.fillStyle='#e6bd94';g.beginPath();g.arc(a,-12-bob,3,0,7);g.fill();g.fillStyle=hat;g.beginPath();g.moveTo(a-5.500,-13-bob);g.lineTo(a,-18-bob);g.lineTo(a+5.500,-13-bob);g.fill()}
  if(kind==='cart'){g.fillStyle='#6b431f';g.fillRect(-15,-8,18,8);g.fillStyle='#d8bf83';for(let i=0;i<3;i++){g.beginPath();g.arc(-11+i*5.500,-10,4,0,7);g.fill()}g.strokeStyle='#2d1b0b';g.lineWidth=2;for(const a of [-10,-1]){g.beginPath();g.arc(a,1,4.500,0,7);g.stroke();g.beginPath();g.moveTo(a+Math.cos(now/160)*4,1+Math.sin(now/160)*4);g.lineTo(a-Math.cos(now/160)*4,1-Math.sin(now/160)*4);g.stroke()}g.fillStyle='#8a6a45';g.fillRect(5,-8-bob*.5,12,6);g.fillRect(15,-12-bob*.5,5,6);g.fillRect(6+s,-2,2,6);g.fillRect(14-s,-2,2,6)
    if(color){g.fillStyle='#3a2815';g.fillRect(-15,-27,1.500,20);g.fillStyle=color;g.fillRect(-14,-27,10,7)}}
  else if(kind==='rider'){g.fillStyle='#5a3a22';g.fillRect(-9,-8-bob,17,7);g.fillRect(6,-14-bob,5,8);g.fillRect(-8+s*2,-2,2.500,7);g.fillRect(5-s*2,-2,2.500,7);g.translate(0,-9);man(-1,color||'#36548a','#2b2b30')}
  else man(0,color||(kind==='farmer'?'#8a7a4a':'#7c3f52'),kind==='farmer'?'#d9bd72':'#37302a')
  g.restore()
}
function landTraffic(g,now){
  const z=landCam.z;if(z<.3)return
  const along=(path,t)=>{const n=(path.length-1)*clamp(t,0,.9999),i=Math.floor(n),[ax,ay]=hexXY(path[i]),[bx,by]=hexXY(path[i+1]);return [ax+(bx-ax)*(n-i),ay+(by-ay)*(n-i),bx<ax?-1:1]}
  landRoads.forEach((r,i)=>{for(let j=0;j<(r.length>6?2:1);j++){const span=r.length*(5200+(i*37+j*91)%2600),u=(now/span+(i*.37+j*.5)%1)%2,t=u<1?u:2-u,[x,y,d]=along(r,t);if(t<.05||t>.95||!landNearView(x,y,40))continue;landPerson(g,x,y+6+j*8,landFolkKinds[(i+j)%4],now+i*90,u<1?d:-d)}})
  if(heroShown()){const h=heroSpot();if(landNearView(h.x,h.y,60)){landPerson(g,h.x,h.y+4,h.ground==='m'?'trader':'rider',h.go?now:0,1,'#c0392b');heroPin(g,h.x,h.y-20,lead,heroes[lead].name,Math.max(1,.8/z))}}
  // Named travellers cross their road over the three turns of the month.
  const base=(W.decade+.15+.7*(1-Math.exp(-(now-(warUI.since||warUI.born))/30000)))/3
  for(const w of W.walk||[]){const [x,y,d]=along(w.path,base);if(!landNearView(x,y,60))continue
    if(w.men){landPerson(g,x,y+4,'cart',now,d,forceOf(w.f)?.color);landTag(g,x,y-34,'수송 '+w.men.toLocaleString('ko'))}
    else if(heroes[w.id]){landPerson(g,x,y+4,'rider',now,d,forceOf(manOf(w.id)?.f)?.color);landTag(g,x,y-36,heroes[w.id].name)}}
}
function landTag(g,x,y,text){g.font='700 13px sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(text).width+10;g.fillStyle='#fffbe6e8';g.fillRect(x-w/2,y-9,w,18);g.fillStyle='#2a2112';g.fillText(text,x,y)}
// A regiment seen from high above is a flag.
function landFlag(g,u,v,z){const k=.62/z,c=sideColor(u.s);g.save();g.translate(v.x,v.y);g.scale(k,k);g.fillStyle='#0006';g.beginPath();g.ellipse(2,4,12,5,0,0,7);g.fill();g.fillStyle='#2c1c0d';g.fillRect(-1,-30,3,34);g.fillStyle=c;g.strokeStyle=mineU(u)?'#ffe26a':'#fff';g.lineWidth=mineU(u)?3:1.5;g.beginPath();g.rect(2,-30,24,19);g.fill();g.stroke();g.fillStyle='#fff';g.font='800 13px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(wReal(u)?u.n[0]:'兵',14,-20);g.restore()}
function landLoop(ui){
  let last=0
  const tick=now=>{
    if(ui.gone)return;ui.frame=requestAnimationFrame(tick)
    const c=landCam;if(c.to){const dx=c.to[0]-c.x,dy=c.to[1]-c.y;c.x+=dx*.22;c.y+=dy*.22;if(Math.hypot(dx,dy)<6)c.to=null;landClamp();ui.stale=true}
    if(document.hidden||!ui.stale&&!ui.moving&&!ui.fx.length&&now-last<55)return
    last=now;ui.stale=false;landDraw(now)
  }
  ui.frame=requestAnimationFrame(tick)
}
function landDraw(now){
  const ui=warUI,cv=$('#landCanvas'),b=$('#landView'),c=landCam;if(!cv||!W?.land||!ui?.land||!ui.img.works)return
  const q=Math.min(2,devicePixelRatio||1),w=b.clientWidth,h=b.clientHeight;if(cv.width!==Math.round(w*q)||cv.height!==Math.round(h*q)){cv.width=Math.round(w*q);cv.height=Math.round(h*q);landClamp()}
  const g=cv.getContext('2d'),z=c.z,k=z*q,ox=Math.round(w*q/2-c.x*k),oy=Math.round(h*q/2-c.y*k);g.setTransform(1,0,0,1,0,0);g.fillStyle='#24699a';g.fillRect(0,0,cv.width,cv.height);g.setTransform(k,0,0,k,ox,oy)
  const x0=c.x-w/z/2,y0=c.y-h/z/2,x1=c.x+w/z/2,y1=c.y+h/z/2,half=k<.62;let fresh=0
  for(let j=Math.max(0,Math.floor(y0/CHUNK));j<=Math.floor(y1/CHUNK)&&j*CHUNK<landTall;j++)for(let i=Math.max(0,Math.floor(x0/CHUNK));i<=Math.floor(x1/CHUNK)&&i*CHUNK<landWide;i++){
    const have=landChunks.has(i+'.'+j+(half?'h':''))
    // Paint a few new pieces a frame so that dragging never stalls.
    if(!have&&fresh>=2){const x=i*CHUNK,y=j*CHUNK,t=warTop-48;g.save();g.beginPath();g.rect(x,y,CHUNK,CHUNK);g.clip();g.drawImage(ui.img.earthMap,0,t,5600,5200);g.restore();ui.stale=true;continue}
    if(!have)fresh++;g.drawImage(landPiece(i,j,half),i*CHUNK,j*CHUNK,CHUNK+.6,CHUNK+.6)
  }
  seasonWash(g,x0,y0,x1-x0,y1-y0,0,landTall)
  const mark=(p,color,m=.94)=>{hexPath(g,...hexXY(p),m);g.fillStyle=color;g.fill()},ring=(p,color,l=3)=>{hexPath(g,...hexXY(p),.93);g.strokeStyle=color;g.lineWidth=l;g.stroke()}
  if(ui.mode?.startsWith('home:'))for(const p of ui.spots||[]){mark(p,'#b45cff55');ring(p,'#d59bff')}
  if(ui.sel&&!ui.busy){
    if(!ui.mode){if(ui.range)for(const [p,r] of ui.range)if(!r.busy&&p!==ui.sel.pos){mark(p,'#3d7bff4a');g.globalAlpha=.5;ring(p,'#cfe0ff',1.2);g.globalAlpha=1}for(const p of ui.targets||[]){mark(p,'#ff3a2450');ring(p,'#ff5a3c')}}
    else for(const p of ui.spots||[]){mark(p,'#b45cff55');ring(p,'#d59bff')}
    ring(ui.sel.pos,'#ffe26a',4)
    const gl=landTowns[ui.sel.goal];if(gl!==undefined&&z>.25){const [ax,ay]=hexXY(ui.sel.pos),[bx,by]=hexXY(gl);g.setLineDash([14,12]);g.lineDashOffset=-now/40;g.strokeStyle='#ffe26ad0';g.lineWidth=4;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();g.setLineDash([])}
  }
  landTraffic(g,now)
  const things=[];landTowns.forEach((p,t)=>{const [x,y]=hexXY(p);if(landNearView(x,y,150))things.push([y+18,()=>landCityArt(g,t,now)])})
  for(const [key,f] of Object.entries(W.fac)){const [x,y]=hexXY(+key);if((f.k!=='함정'||f.s===myForce())&&landNearView(x,y))things.push([y,()=>warWork(g,+key,f,now)])}
  const seen=[...ui.view].filter(([,v])=>v.men>0&&landNearView(v.x,v.y,140)),close=z>=.4
  if(close)for(const [u,v] of seen)things.push([v.y+4,()=>warRegiment(g,u,v,now)])
  things.sort((a,b)=>a[0]-b[0]);for(const t of things)t[1]()
  landTowns.forEach((p,t)=>{const [x,y]=hexXY(p);if(landNearView(x,y,150))landCityName(g,t,z)})
  for(const [u,v] of seen)close?warLabel(g,u,v,now):landFlag(g,u,v,z)
  landFires(g,now)
  ui.fx=ui.fx.filter(f=>{const t=(now-f.at)/f.time;if(t<0)return true;if(t>=1)return false;f.draw(g,t);return true})
  if(wetSky()&&z>.3){g.setTransform(q,0,0,q,0,0);g.strokeStyle=W.sky==='rain'?'#dbe9ff70':'#ffffffb0';g.lineWidth=W.sky==='rain'?1.2:2.4;for(let i=0;i<70;i++){const x=(i*197+now*(W.sky==='rain'?.12:.03))%w,y=(i*331+now*(W.sky==='rain'?.9:.07))%h;g.beginPath();g.moveTo(x,y);g.lineTo(x-(W.sky==='rain'?3:0),y+(W.sky==='rain'?13:1));g.stroke()}}
  if(now-(ui.mini||0)>300||ui.moving){ui.mini=now;landMiniDraw(x0,y0,x1,y1)}
}
function landMiniDraw(x0,y0,x1,y1){
  if(!$('#landMini'))return
  const m=$('#landMini'),g=m.getContext('2d'),sx=m.width/landWide,sy=m.height/landTall;g.drawImage(warUI.img.earthMap,0,0,m.width,m.height);seasonWash(g,0,0,m.width,m.height,0,m.height)
  landTowns.forEach((p,t)=>{const [x,y]=hexXY(p),T=state.life.towns[t];g.fillStyle=T.f<0?'#ccc':forceOf(T.f).color;g.fillRect(x*sx-2.5,y*sy-2.5,5,5);g.strokeStyle='#fff9';g.lineWidth=.6;g.strokeRect(x*sx-2.5,y*sy-2.5,5,5)})
  for(const u of W.units){const [x,y]=hexXY(u.pos);g.fillStyle=mineU(u)?'#ffe95e':'#fff';g.beginPath();g.arc(x*sx,y*sy,mineU(u)?2.6:1.5,0,7);g.fill()}
  g.strokeStyle='#ffe95e';g.lineWidth=1.5;g.strokeRect(x0*sx,y0*sy,(x1-x0)*sx,(y1-y0)*sy)
}
function landFires(g,now){for(const p of Object.keys(W.fires)){const [x,y]=hexXY(+p);if(landNearView(x,y))warFlame(g,x,y,now,+p)}}
// ---------- marching out from a city ----------
function landDeploy(F){
  const f=myForce(),arms=F.arms||{},ids=[...(F.led?[lead]:[]),...F.ids.filter(i=>i!==lead)],units=landLaunch(f,F.from,F.to,F.men,ids,{cmd:F.cmd,arms,plan:F.plan})
  if(!units.some(u=>u.pos>=0&&W.units.includes(u))){toast('성 둘레에 설 자리가 없습니다.');return openLife()}
  lifeLog(`${townName(F.from)}에서 ${townName(F.to)}${josa(townName(F.to),'으로','로')} 군사를 내다.`)
  $('#panel').open&&$('#panel').close();state.life.view='land'
  if(warUI?.land){landRefresh();landPickFirst();landFocus(...hexXY(landTowns[F.from]),true);store()}else openLand(landTowns[F.from])
}
function landHelp(){notice('천하 지도',`<h4>한 장의 천하</h4>모든 세력의 도시와 군세가 이 지도 위에 있습니다. 열흘이 한 순이고, 세 순이 지나면 한 달이 갑니다. 끌어서 옮기고, 두 손가락이나 확대·축소로 크기를 바꿉니다. 오른쪽 아래 작은 지도를 누르면 그곳으로 갑니다.
  <h4>내 영웅</h4>둥근 얼굴 표시가 주인공입니다. 성뿐 아니라 들판·숲·산·바다 어디든 누르면 그곳까지 말과 배로 갑니다. 일곱 칸에 행동력 1쯤 들고, 산과 숲은 더 듭니다. 성 밖에서는 ‘둘러본다’로 뜻밖의 일을 만납니다.
  <h4>짓기</h4>영웅 카드의 ‘짓는다’를 누르면 둘레 두 칸 안에 논·민가·목책·성벽·궁노대·투석대·막사·함정을 지을 수 있습니다. 행동력 하나가 일손 셋입니다. 벽은 이웃한 벽과 저절로 이어지고, 적은 부수고 나서야 지나갑니다. 논은 9월에 크게 거둡니다.
  <h4>내 성과 내 나라</h4>성에서 세 칸 넘게 떨어진 들판에 서서 ‘내 성을 쌓는다’를 고르세요(금 800, 행동력 3). 진짜 도시가 되어 군사를 모으고 출진하며, 재야라면 그 자리에서 나라를 세웁니다. 둘레에 논을 늘리면 성을 두 번 넓힐 수 있습니다.
  <h4>출진</h4>우리 도시를 누르고 출진을 고르거나 관청에서 명합니다. ‘내가 이끈다’를 고르면 주인공도 함께 나가고, ‘보내고 지휘한다’를 고르면 성에 남아 명령만 내립니다.
  <h4>행군</h4>부대를 누르면 푸른 칸이 이번 순에 갈 수 있는 곳입니다. 행선지를 정해 두면 ‘다음 순’마다 스스로 나아가 싸웁니다. 길은 빠르고, 숲과 언덕과 강은 느립니다. 산과 바다는 지나갈 수 없습니다.
  <h4>군량</h4>부대는 군량을 싣고 나갑니다. 다 떨어지면 기력과 병사가 줄어드니 그 전에 우리 도시로 들어가세요.
  <h4>싸움</h4>들판에서 만난 적과는 지도 위에서 전법·계략·건설로 싸웁니다. 산으로 밀치거나 불로 몰아넣을 수 있습니다.
  <h4>막사와 성채</h4>긴 원정에는 길목에 막사(금 200)를 세우세요. 곁의 부대는 군량이 줄지 않고 병사와 기력이 돌아옵니다. 성채(금 480)는 세 순에 걸쳐 완성되는 임시 성으로, 방어를 높이고 다가오는 적을 쏩니다.
  <h4>공성</h4>성을 치면 내구와 병력이 함께 줄고, 어느 하나가 바닥나면 함락됩니다. ‘성 앞 전장’을 고르면 둘레의 부대를 모아 성문 앞에서 한 번에 결판을 냅니다.
  <h4>오가는 사람</h4>깃발 단 수레는 세력의 수송대, 이름표가 붙은 말은 자리를 옮기는 장수입니다. 이름 없는 상인과 농부도 길을 오갑니다.`)}
