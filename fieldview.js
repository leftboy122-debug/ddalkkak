// Eye, plates and frame of the 3D field: what is laid over the ground, shared by the country and the arena.
let landFar_=9.5
const landKey=()=>'country'+(state.life.keeps||[]).map(k=>k.p).join('.')
const stageKey=()=>W.land?landKey():'arena'+W.F.to+W.g
// How far south a city lies, whatever grid is in use.
const townLat=t=>(landTowns[t]/LC|0)*.866
const landLoading=on=>{let e=$('#landWait');if(on&&!e){e=document.createElement('div');e.id='landWait';e.textContent='산과 강을 펼치는 중…';$('#landView')?.append(e)}else if(!on)e?.remove()}
async function openStage(ui){
  if(field3D.broken)return false
  let plan
  if(W.land)plan={key:landKey(),country:true,text:landText,cols:LC,rows:LR,pad:3,rivers:landRivers.map(r=>r.map(([x,y])=>[field3D.vx(x),field3D.vz(y+48)])),roads:landRoads.map(r=>r.map(p=>{const [x,y]=hexXY(p);return [field3D.vx(x),field3D.vz(y)]})),tintBox:[0,field3D.vz(48),field3D.vx(5600),5200/HXR*.8660254]}
  else{
    // The arena borrows the same markup: a view, an overlay and hands.
    const at=p=>{const [x,y]=hexXY(p);return [field3D.vx(x),field3D.vz(y)]},wet=[...W.g].flatMap((c,p)=>'rb'.includes(c)?[p]:[]),line=wet.length?[[-11,at(wet[0])[1]-1.2],[-5,at(wet[0])[1]+.4],...wet.map(at).map(([x,z],i)=>[x,z+Math.sin(i*1.1)*.1]),[16,at(wet[0])[1]-.5],[23,at(wet[0])[1]+1]]:null
    plan={key:stageKey(),text:W.g,cols:WC,rows:WR,pad:9,rivers:line?[line]:[],roads:Object.keys(W.gates).map(g=>[at(hp_(5,15)),at(hp_(5,12)),[(at(hp_(5,12))[0]+at(+g)[0])/2,at(hp_(5,9))[1]],[at(+g)[0],at(hp_(0,7))[1]],at(+g),[at(+g)[0],at(hp_(0,2))[1]]]),seed:W.F.to*13+40,north:townLat(W.F.to)<30,lat:townLat(W.F.to)}
    const old=$('#warField'),view=document.createElement('div');view.id='landView';view.innerHTML='<canvas id="landCanvas"></canvas>';old.replaceWith(view);$('#war').classList.add('ink');ui.cam=true;ui.flat=false;ui.shaker=view;landHands($('#landCanvas'));landLoading(true)
  }
  await new Promise(r=>setTimeout(r,30));if(ui.gone)throw 'gone'
  let ok=false;try{ok=await field3D.open($('#landView'),plan)}catch(e){console.error(e)}
  if(ui.gone)throw 'gone'
  landLoading(false)
  if(!ok){if(!W.land){ui.cam=false;const v=$('#landView'),f=document.createElement('div');f.id='warField';f.innerHTML='<div id="warMap"><canvas id="warBase"></canvas><canvas id="warLive"></canvas></div>';v.replaceWith(f);ui.shaker=$('#warMap');$('#warLive').onclick=e=>{const r=e.currentTarget.getBoundingClientRect();warTap(warHexAt((e.clientX-r.left)/ui.zoom,(e.clientY-r.top)/ui.zoom))}}ui.flat=true;return false}
  if(!W.land){field3D.lens.far=innerWidth<innerHeight?12.5:10.5;warSync()}
  stageLoop(ui);return true
}
// ---------- the eye ----------
let lensTo=null
function stageClamp(){const l=field3D.lens,g=field3D.land;if(!g)return;l.far=clamp(l.far,W?.land?4.2:4,W?.land?62:20);l.x=clamp(l.x,.5,g.wide-.5);l.z=clamp(l.z,.2,g.deep-.6);if(W?.land)landFar_=l.far}
function stageFocus(x,y,smooth){const l=field3D.lens,to=[field3D.vx(x),field3D.vz(y)-(W?.land?0:l.far*.12)];if(smooth)lensTo=to;else{[l.x,l.z]=to;lensTo=null;stageClamp()}if(warUI)warUI.stale=true}
function stagePan(dx,dy){const l=field3D.lens,h=$('#landView').clientHeight,k=2*l.far*Math.tan(.288)/h;l.x-=dx*k;l.z-=dy*k/Math.sin(l.tilt);lensTo=null;stageClamp();warUI.stale=true}
function stageZoom(k,cx,cy){
  const l=field3D.lens,held=cx===undefined?null:field3D.fromScreen(cx,cy);l.far/=k;stageClamp()
  if(held){const b=$('#landView'),s=2*l.far*Math.tan(.288)/b.clientHeight,nx=l.x+(cx-b.clientWidth/2)*s,nz=l.z+(cy-b.clientHeight/2)*s/Math.sin(l.tilt);l.x+=(field3D.vx(held[0])-nx)*.9;l.z+=(field3D.vz(held[1])-nz)*.9;stageClamp()}
  lensTo=null;warUI.stale=true
}
function stageLoop(ui){
  let last=0,slow=0,late=0
  const tick=now=>{
    if(ui.gone)return;if(ui.flat){if(W.land)landLoop(ui);return}
    ui.frame=requestAnimationFrame(tick);const l=field3D.lens
    if(lensTo){const dx=lensTo[0]-l.x,dz=lensTo[1]-l.z;l.x+=dx*.2;l.z+=dz*.2;if(Math.hypot(dx,dz)<.05)lensTo=null;stageClamp();ui.stale=true}
    // Still scenes breathe slowly to spare the battery; a slow machine is given longer rests.
    if(document.hidden||now-last<(ui.stale||ui.moving||ui.fx.length?Math.min(60,slow*.4):Math.max(48,slow*1.6)))return
    // While things move, frames should come at least twenty a second; if they keep failing to, ease the picture.
    if((ui.moving||lensTo)&&now-last<400){late=now-last>62?late+1:Math.max(0,late-1);if(late>14&&l.ease===1){l.ease=.5;late=0}}
    const t=performance.now();ui.stale=false;last=now;stageDraw(now);slow=slow*.8+(performance.now()-t)*.2
  }
  ui.frame=requestAnimationFrame(tick)
}
// ---------- what stands on the ground ----------
const turnOf=new Map()
function bridgeTurn(p){if(turnOf.has(p))return turnOf.get(p);let a=0;for(const r of landRoads){const i=r.indexOf(p);if(i>0&&i<r.length-1){const [ax,ay]=hexXY(r[i-1]),[bx,by]=hexXY(r[i+1]);a=Math.atan2(field3D.vx(bx)-field3D.vx(ax),field3D.vz(by)-field3D.vz(ay));break}}turnOf.set(p,a);return a}
let landExtra=null
function countryThings(now){return near=>{
  const F=field3D,L=state.life,at=p=>{const [x,y]=hexXY(p);return [F.vx(x),F.vz(y)]},ground=(x,z)=>F.land.height(x,z)
  landExtra??={farms:landTowns.slice(0,OLD_TOWNS).flatMap((c,t)=>hexNear[c].filter(p=>'.'.includes(landText[p])).map((p,i)=>[p,(p*7+t)%5<3?'밭':'마을',((p*13)%7-3)*.09])),bridges:[...landText].flatMap((c,p)=>c==='b'?[p]:[])}
  if(F.lens.far<34){for(const [p,k,a] of landExtra.farms){const [x,z]=at(p);if(near(x,z,1)&&!wAt(p)&&!workAt(p)&&!W.fires[p])F.put(k,x,F.seat(x,z,.28)-.002,z,a,1,null)}
    for(const p of landExtra.bridges){const [x,z]=at(p);if(near(x,z,1))F.put('다리',x,.02,z,bridgeTurn(p),1.05,null)}}
  landTowns.forEach((p,t)=>{const [x,z]=at(p);if(!near(x,z,1.5))return;const T=L.towns[t],s=lifeTowns[t].size,h=ground(x,z),far=Math.max(1,F.lens.far/20);F.put((F.lens.far>19?'먼성':'성')+s,x,h,z,0,1.04*Math.min(1.9,far),F.paint(T.f<0?'#8b8b85':forceOf(T.f).color));if(T.f>=0)F.hoist(x+[0,.2,.23,.26][s]*Math.min(1.9,far),h+.14,z+[0,.385,.475,.56][s]*Math.min(1.9,far),1.02*Math.min(1.9,far),heroes[forceOf(T.f).lord].name[0],forceOf(T.f).color)
    if(T.hot>0)for(let i=0;i<3;i++)stageSmoke(x-.2+i*.2,h+.45,z,now,i)})
  heroThing(now,near)
  if(F.lens.far<19)countryFolk(now,near)
}}
function stageSmoke(X,Y,Z,now,i){const m=field3D.stage.fire,n=m.geometry.instanceCount;void now;stageLater.push(()=>{const k=m.geometry.instanceCount;if(k<m.cap){m.at.setXYZW(k,X,Y,Z,.8);m.box.setXYZW(k,0,1,-.3-i*.2,0);m.geometry.instanceCount=k+1}});void n}
const stageLater=[]
let folkTags=[]
function countryFolk(now,near){
  const F=field3D,along=(path,t)=>{const n=(path.length-1)*clamp(t,0,.9999),i=Math.floor(n),[ax,ay]=hexXY(path[i]),[bx,by]=hexXY(path[i+1]),k=n-i;return [ax+(bx-ax)*k,ay+(by-ay)*k,Math.atan2(-(F.vz(by)-F.vz(ay)),F.vx(bx)-F.vx(ax))]}
  const walk=(kind,x,y,a,color,off=0,seed=.3)=>{const X=F.vx(x),Z=F.vz(y)+off;if(!near(X,Z,.3))return false;F.shade(X,Z,kind.includes('수레')?.24:kind==='기수'||kind==='기'?.17:.1);F.put(kind,X,Math.max(-.02,F.land.height(X,Z)),Z,a,1,F.paint(color),seed,1);return true},near_=F.lens.far<13,who=(k,s)=>near_?['농부','상인','여인','선비'][s%4]:'사람',cart=near_?'큰수레':'수레',rider=near_?'기수':'기'
  const coats=['#8a7752','#7c4350','#4c627a','#66754a','#a08b62','#5a4a66']
  landRoads.forEach((r,i)=>{for(let j=0;j<(r.length>6?3:2);j++){const u=(now/(r.length*(5600+(i*37+j*91)%2600))+(i*.37+j*.41)%1)%2,t=u<1?u:2-u;if(t<.06||t>.94)continue;const [x,y,a]=along(r,t),k=(i+j)%4,d=u<1?a:a+Math.PI;const s=i*7+j*3,side=u<1?.055:-.055;if(!walk(k===0?cart:k===3?rider:who(k,s),x,y,d,coats[s%6],side,(s*.37)%1))continue;if(k===1){walk(who(k,s+2),x-15,y+3,d,coats[(s+2)%6],side,(s*.61)%1);if(i%3===0)walk(who(k,s+1),x+14,y-4,d,coats[(s+4)%6],side,(s*.83)%1)}}})
  folkTags=[];const part=(W.decade+.15+.7*(1-Math.exp(-(now-(warUI.since||warUI.born))/30000)))/3
  for(const w of W.walk||[]){const [x,y,a]=along(w.path,part),color=forceOf(w.men?w.f:manOf(w.id)?.f)?.color||'#8b8b85';if(!walk(w.men?cart:rider,x,y,a,color))continue;if(w.men)for(const o of [-22,24])walk(near_?'창+':'창',x+o,y+9,a,color,.03,o>0?.2:.7);folkTags.push([x,y,w.men?'수송 '+w.men.toLocaleString('ko'):heroes[w.id]?.name||'',color])}
}
function arenaThings(){return near=>{
  const F=field3D
  for(let p=0;p<WC*WR;p++){const c=W.g[p],[x,y]=hexXY(p),X=F.vx(x),Z=F.vz(y);if(!near(X,Z,1.5))continue;const h=F.land.height(X,Z)
    if(c==='w')F.put('벽',X,h-.03,Z,0,1,F.paint(sideColor(1-attackSide())));if(c==='g')F.put(W.gates[p]>0?'문':'문열림',X,h-.03,Z,0,1,F.paint(sideColor(1-attackSide())))
    if(c==='k')F.put('본성',X,h,Z-.25,0,1,null);if(c==='q'){F.put('막사',X-.75,F.land.height(X-.75,Z+.25),Z+.3,0,.9,F.paint(sideColor(attackSide())));F.put('막사',X+.75,F.land.height(X+.75,Z+.25),Z+.3,0,.9,F.paint(sideColor(attackSide())))}
    if(c==='c'&&hy(p)===0||c==='c'&&(hx(p)===0||hx(p)===WC-1)&&hy(p)<4)for(let i=0;i<2;i++)F.put('집',X-.22+i*.46,h,Z-.2+F.hash(p,i)*.2,(F.hash(p,i+4)-.5)*.3,1.15,null)
    if(c==='b')F.put('다리',X,.0,Z,0,1.05,null)}
  // The wall runs on beyond the field.
  const [,wy_]=hexXY(hp_(0,5)),Z=F.vz(wy_);for(let i=0;i<9;i++)for(const X of [-.0-i,12-i*-1])F.put('벽',X,F.land.height(X,Z)-.05,Z,0,1,F.paint(sideColor(1-attackSide())))
}}
// ---------- plates ----------
const faceCache=new Map()
function plateFace(id){const key=heroes[id]?.picture?id+'p'+heroes[id].picture.length:id;let i=faceCache.get(key);if(!i){i=new Image();i.src=face(id);i.onload=()=>{if(warUI)warUI.stale=true};faceCache.set(key,i)}return i.complete&&i.naturalWidth?i:null}
function stagePlates(g,w,h){
  const ui=warUI,far=field3D.lens.far,k=clamp((W.land?11.5:12.5)/far,.62,1.06)*(w<600?.9:1),rows=[]
  for(const [u,v] of ui.view){if(!(v.men>0)||v.fade&&v.fade<.5)continue;const [x,y]=field3D.toScreen(v.x,v.y,.2);if(x<-60||y<-10||x>w+60||y>h+90)continue;rows.push({x,y,u,v})}
  rows.sort((a,b)=>a.y-b.y);const placed=[],small=far>21
  if(small){for(const r of rows){const c=sideColor(r.u.s);g.fillStyle='#2b1c0e';g.fillRect(r.x-1,r.y-20,2,20);g.fillStyle=c;g.fillRect(r.x+1,r.y-21,17,14);g.strokeStyle=mineU(r.u)?'#ffe26a':'#fffb';g.lineWidth=mineU(r.u)?2:1;g.strokeRect(r.x+1,r.y-21,17,14);g.fillStyle='#fff';g.font='800 11px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(wReal(r.u)?r.u.n[0]:'兵',r.x+9.5,r.y-13.500)}return}
  const PW=92*k,PH=43*k
  for(const r of rows){let px=r.x-PW*.5,py=r.y-PH-13*k,tries=0,hit;while(tries++<7&&(hit=placed.find(q=>px<q[0]+PW&&px+PW>q[0]&&py<q[1]+PH&&py+PH>q[1]))){if(tries%2)py=hit[1]+PH+2;else py=hit[1]-PH-2;if(tries>2)px+=(px<hit[0]?-1:1)*PW*.35}
    placed.push([px,py]);r.px=px;r.py=py}
  for(const r of rows){
    const {u,v,px,py}=r,mine=mineU(u),foe=W.land?foeSide(u.s,myForce())&&myForce()>=0:u.s===1,sel=u===ui.sel||u===ui.info
    if(Math.hypot(px+PW/2-r.x,py+PH-r.y)>PH*.9){g.strokeStyle='#dfe6e080';g.lineWidth=1;g.beginPath();g.moveTo(px+PW/2,py+PH);g.lineTo(r.x,r.y);g.stroke()}
    g.save();g.translate(px,py);g.scale(k,k)
    const l=g.createLinearGradient(0,0,0,43);l.addColorStop(0,sel?'#5d4a1cf2':'#26313bea');l.addColorStop(1,sel?'#2f2409f2':'#11181eea');g.fillStyle=l;g.beginPath();g.roundRect(0,0,92,43,3);g.fill();g.strokeStyle=sel?'#ffd866':foe?'#c98577':'#93a7ae';g.lineWidth=1.2;g.stroke()
    g.fillStyle=sideColor(u.s);g.fillRect(1.5,1.5,4,40)
    const id=wReal(u)?u.id:null,img=id!==null&&plateFace(id);g.fillStyle='#3a3226';g.fillRect(8,13,27,27);if(img)g.drawImage(img,0,0,img.naturalWidth,img.naturalHeight*.82,8,13,27,27);else{g.fillStyle='#d9ccaa';g.font='800 15px serif';g.textAlign='center';g.textBaseline='middle';g.fillText('兵',21.500,27)}g.strokeStyle='#0009';g.lineWidth=1;g.strokeRect(8,13,27,27)
    g.textBaseline='middle';g.textAlign='left';g.fillStyle='#fff';g.font='700 12px "Malgun Gothic",sans-serif';g.fillText(u.n.slice(0,5),9,7.500,60);g.textAlign='right';g.font='700 10px serif';g.fillStyle='#ffe3a0';g.fillText(u.arm==='병기'?'병':u.arm,88,7.500)
    if(mine&&!u.acted){g.fillStyle='#2f8f35';g.fillRect(38,14,12,12);g.strokeStyle='#b8f0a8';g.strokeRect(38,14,12,12);g.fillStyle='#fff';g.font='700 10px serif';g.textAlign='center';g.fillText('未',44,20.500)}
    else if(u.conf){g.fillStyle='#7b3fa8';g.fillRect(38,14,12,12);g.fillStyle='#fff';g.font='700 10px serif';g.textAlign='center';g.fillText('亂',44,20.500)}
    if(W.land){g.fillStyle=u.food>4?'#c79a4a':'#e0482e';g.beginPath();g.ellipse(80,20,5,4,0,0,7);g.fill();g.fillStyle='#7a5520';g.fillRect(75.500,18.500,9,1.500);g.fillRect(75.500,21,9,1.500)}
    g.textAlign='right';g.fillStyle='#fff';g.font='700 13px Georgia,serif';g.fillText(Math.round(v.men),88,31.500);g.fillStyle='#0b1013';g.fillRect(38,37,51,3.500);g.fillStyle=u.mo>45?'#9ad66a':u.mo>22?'#e8c648':'#e0563c';g.fillRect(38.500,37.500,50*clamp(u.mo/120,0,1),2.500)
    g.restore()
  }
}
function cityPlates(g,w,h){
  const far=field3D.lens.far,k=clamp(12/far,.62,1.06)*(w<600?.92:1)
  landTowns.forEach((p,t)=>{const [mx,my]=hexXY(p),[x,y]=field3D.toScreen(mx,my,.52*Math.min(1.9,Math.max(1,far/20)));if(x<-60||y<-30||x>w+60||y>h+50)return
    const T=state.life.towns[t],here=t===herePlace()&&!manOf(lead).out,color=T.f<0?'#77776f':forceOf(T.f).color,name=townName(t),part=clamp(cityHp(t)/cityMax(t),0,1)
    if(far>34){g.fillStyle=color;g.fillRect(x-4,y-2,8,8);g.strokeStyle='#fffc';g.lineWidth=1;g.strokeRect(x-4,y-2,8,8);if(lifeTowns[t].size>1||here){g.font='700 11px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#10161ad0';g.strokeText(name,x,y-9);g.fillStyle=here?'#ffe26a':'#fff';g.fillText(name,x,y-9)}return}
    g.save();g.translate(x-37*k,y-30*k);g.scale(k,k);g.fillStyle='#1a242bea';g.beginPath();g.roundRect(0,0,74,31,3);g.fill();g.strokeStyle=here?'#ffd866':'#93a7ae';g.lineWidth=here?2:1.200;g.stroke();g.fillStyle=color;g.fillRect(1.500,1.500,5,28);g.textBaseline='middle';g.textAlign='left';g.fillStyle=here?'#ffe28a':'#fff';g.font='700 13px "Malgun Gothic",sans-serif';g.fillText(name,11,9);g.textAlign='right';g.font='700 13px Georgia,serif';g.fillStyle='#fff';g.fillText(T.men,70,21);g.fillStyle='#0b1013';g.fillRect(11,27,59,2.800);g.fillStyle=part>.35?'#74c6e6':'#ee5a3c';g.fillRect(11,27,59*part,2.800);g.restore()})
}
// Petals, leaves or flakes on the air, when the eye is low enough to feel them.
function stageAir(g,now,w,h){
  const l=field3D.lens;if(l.far>17)return;const z=W.land?l.z:townLat(W.F?.to??0),s=seasonOf(state.month);if(s==='겨울'&&z>44||s==='가을'&&z>50)return
  const cold=s==='겨울',a=clamp((17-l.far)/6,0,1);g.globalAlpha=a*(cold?.8:.9);for(const [x,y,k,r] of seasonPictures.drift(s,now,Math.round((cold?70:20)*Math.min(1.4,w*h/520000+.35)),w,h)){if(cold){g.fillStyle='#fff';g.beginPath();g.arc(x,y,1.1+k*.8,0,7);g.fill();continue}g.save();g.translate(x,y);g.rotate(r);g.scale(1,.35+.6*Math.abs(Math.sin(r*1.3)));g.fillStyle=s==='봄'?'#ffcfd9':['#d2752a','#dba63c','#a9482a'][Math.round(k*20)%3];g.beginPath();g.ellipse(0,0,(s==='봄'?3.3:4.2)*k,(s==='봄'?2.200:2.6)*k,0,0,7);g.fill();g.restore()}g.globalAlpha=1
}
// The painted maps wear the season as a wash, white from the north.
function seasonWash(g,x,y,w,h,y0,tall){
  const m=state.month,s=seasonOf(m);g.save();if(s==='겨울'){const L=[.30,.52,.68][m===2?0:m===12?1:2],k=g.createLinearGradient(0,y0,0,y0+tall*(L+.12));k.addColorStop(0,'rgba(240,245,252,.66)');k.addColorStop(.62,'rgba(236,242,250,.46)');k.addColorStop(1,'rgba(236,242,250,0)');g.fillStyle=k}else g.fillStyle=s==='봄'?'rgba(206,232,120,.10)':s==='여름'?'rgba(40,120,30,.16)':'rgba(214,132,30,.24)';g.fillRect(x,y,w,h);g.restore()
}
// ---------- a frame ----------
let markKey=''
function stageMarks(ui){
  const cells=[],key=[ui.sel?.pos,ui.sel?.goal,ui.mode,ui.busy,ui.range?.size,ui.targets?.length,ui.spots?.length,ui.sel?.moved,W.day,ui.plan?.path.at(-1)].join();if(key===markKey&&ui.marked)return;markKey=key;ui.marked=true
  if(ui.plan){for(const p of ui.plan.path)cells.push([p,[250,214,90,60]]);cells.push([ui.plan.path.at(-1),[250,214,90,190]])}
  if(ui.mode?.startsWith('home:'))for(const p of ui.spots||[])cells.push([p,[170,92,230,170]])
  if(ui.sel&&!ui.busy){
    if(!ui.mode){if(ui.range)for(const [p,r] of ui.range)if(!r.busy&&p!==ui.sel.pos)cells.push([p,[70,130,235,120]]);for(const p of ui.targets||[])cells.push([p,[226,62,38,190]])}
    else for(const p of ui.spots||[])cells.push([p,[170,92,230,170]])
    cells.push([ui.sel.pos,[250,214,90,170]]);if(W.land&&ui.sel.goal!==undefined)cells.push([landTowns[ui.sel.goal],[250,214,90,120]])
  }
  field3D.mark(cells)
}
function stageDraw(now){
  const ui=warUI,b=$('#landView'),cv=$('#landCanvas');if(!b||!cv||!W||field3D.stage?.key!==stageKey())return
  const w=b.clientWidth,h=b.clientHeight;if(!w||!h)return
  stageMarks(ui);stageLater.length=0
  const things=W.land?countryThings(now):arenaThings()
  field3D.frame(now,w,h,null,near=>things(near))
  const q=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*q)||cv.height!==Math.round(h*q)){cv.width=Math.round(w*q);cv.height=Math.round(h*q)}
  const g=cv.getContext('2d');g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,h)
  if(wetSky()){g.strokeStyle=W.sky==='rain'?'#dbe9ff66':'#ffffffb8';g.lineWidth=W.sky==='rain'?1.1:2.3;for(let i=0;i<90;i++){const x=(i*197+now*(W.sky==='rain'?.12:.03))%w,y=(i*331+now*(W.sky==='rain'?.95:.07))%h;g.beginPath();g.moveTo(x,y);g.lineTo(x-(W.sky==='rain'?3:0),y+(W.sky==='rain'?14:1));g.stroke()}}
  else stageAir(g,now,w,h)
  if(W.land&&ui.sel&&!ui.busy&&landTowns[ui.sel.goal]!==undefined){const d=landDist(landTowns[ui.sel.goal]);let p=ui.sel.pos,n=0;g.setLineDash([9,8]);g.lineDashOffset=-now/45;g.strokeStyle='#ffe07acc';g.lineWidth=2.5;g.beginPath();let [x,y]=field3D.toScreen(...hexXY(p),.05);g.moveTo(x,y);while(d[p]>0&&n++<60){let best=p;for(const q_ of hexNear[p])if(d[q_]<d[best])best=q_;if(best===p)break;p=best;[x,y]=field3D.toScreen(...hexXY(p),.05);g.lineTo(x,y)}g.stroke();g.setLineDash([])}
  if(W.land){cityPlates(g,w,h);if(field3D.lens.far<19)for(const [x,y,t,c] of folkTags){const [a,b_]=field3D.toScreen(x,y,.27);if(a<0||a>w||b_<0||b_>h)continue;g.font='600 11px sans-serif';g.textAlign='center';g.textBaseline='middle';const l=g.measureText(t).width+12;g.fillStyle='#161e24d8';g.fillRect(a-l/2,b_-8,l,16);g.fillStyle=c;g.fillRect(a-l/2,b_-8,3,16);g.fillStyle='#f4ead0';g.fillText(t,a+1,b_)}}
  else gatePlates(g)
  if(W.land)heroMark(g)
  stagePlates(g,w,h)
  ui.fx=ui.fx.filter(f=>{const t=(now-f.at)/f.time;if(t<0)return true;if(t>=1)return false;const x=f.x??0,y=f.y??0,[a,c]=field3D.toScreen(x,y,.06),k=(field3D.toScreen(x+44,y,.06)[0]-field3D.toScreen(x-44,y,.06)[0])/88,s=f.word?clamp(k*1.15,.8,1.35):k,v=f.word?1:.86;g.setTransform(q*s,0,0,q*s*v,q*(a-s*x),q*(c-s*v*y));f.draw(g,t);g.setTransform(q,0,0,q,0,0);return true})
  if(W.land&&(now-(ui.mini||0)>300||ui.moving&&now-ui.mini>90)){ui.mini=now;const l=field3D.lens,hh=l.far*.62,ww=hh*w/h;landMiniDraw(field3D.wx(l.x-ww),field3D.wy(l.z-hh),field3D.wx(l.x+ww),field3D.wy(l.z+hh))}
}
function gatePlates(g){for(const [p,hp] of Object.entries(W.gates)){if(hp<=0)continue;const [x,y]=field3D.toScreen(...hexXY(+p),.85);g.fillStyle='#1a242bdc';g.fillRect(x-27,y-7,54,14);g.fillStyle='#fff';g.font='700 10px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('성문 '+hp,x,y-1);g.fillStyle='#74c6e6';g.fillRect(x-25,y+4.500,50*hp/W.gateMax,2)}}
// ---------- the frame around the field ----------
function landSidebar(){
  const side=$('#landSide'),log=$('#landLog');if(!side)return
  const mine=landMine(),ours=mine.length?mine:W.units.filter(u=>u.s===myForce()&&myForce()>=0)
  side.innerHTML=ours.length?`<b>${mine.length?'내 부대':'우리 부대'} ${ours.length}</b>${ours.slice(0,14).map(u=>`<button data-k="${u.k}" class="${u===warUI.sel?'on':''}${u.acted?' done':''}">${forceDot(u.s)}${u.n}대<small>${u.men}</small></button>`).join('')}`:''
  for(const b of side.querySelectorAll('[data-k]'))b.onclick=()=>{const u=W.units.find(x=>x.k===+b.dataset.k);if(!u||warUI.busy)return;landFocus(...hexXY(u.pos),true);if(mineU(u))warPick(u);else{warUI.info=u;warCard()}landSidebar()}
  log.innerHTML=W.log.slice(-4).map(t=>`<p>${t}</p>`).join('')
}
