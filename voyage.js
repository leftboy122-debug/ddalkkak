// After unification: sail and ride across the living chart, trade, make friends, find what the old maps left out.
let worldFoe=null
const shipYard=[null,{name:'몽충',hold:20,food:120,speed:2.7,about:'가볍고 튼튼한 돌격선'},{name:'누선',hold:45,food:210,speed:3.2,cost:1200,about:'다락을 올린 큰 배 · 호위선 둘'},{name:'보물선',hold:90,food:340,speed:3.9,cost:3200,about:'바다를 건너는 아홉 폭 돛의 큰 배'}]
const towns={...havens,...nations,...farTowns}
const goodsHome={}
for(const [k,t] of Object.entries(towns))goodsHome[t.goods]=k
// The old chart ends short of the poles; only the open world reaches them.
const offChart=t=>t.lat>75.4||t.lat<-47.4
const homePorts=['낙양','건업','번우']
const compassNames=['동','남동','남','남서','서','북서','북','북동']
const lonGap=(a,b)=>{let d=((b-a)%360+360)%360;return d>180?d-360:d}
const span=(a,b)=>Math.hypot(a.lat-b.lat,lonGap(a.lon,b.lon)*Math.cos((a.lat+b.lat)/2*Math.PI/180))
const voyageDone=()=>state.voyage?new Set([...state.voyage.ally,...state.voyage.taken]):new Set()
function freshVoyage(){
  return {lat:31.2,lon:122.6,heading:.3,mode:'sea',food:120,rank:1,days:0,cargo:{},rel:{},ally:[],taken:[],found:[],
    known:['낙양','건업','번우','탐라','이주','돈황','고구려','부여','백제','신라','가야','왜','흉노','월남'],hints:[0,1,4],seen:[],asked:{},quiet:0}
}
const pirates={key:'해적',city:'해적 소굴',set:'deck',climate:'green',power:9}
function worldRival(){
  if(worldFoe==='해적')return {key:1,id:237,lord:'해적 두목',role:'창병',name:'해적',formation:'해적 선단'}
  const n=nations[worldFoe],h=lateOfficers[n.lord]
  return {key:n.power,id:n.lord,lord:h.name,role:h.role,name:n.key,formation:n.key+' 왕실군'}
}

// ---------- Course finding on the half-degree chart ----------
const route=(()=>{
  const {cols:W,rows:H}=chartGrid
  let sea
  const cell=(lat,lon)=>[Math.floor((((lon+25)%360+360)%360)*2),Math.max(0,Math.min(H-1,Math.floor((76-lat)*2)))]
  function wet(){
    if(sea){if(!inland&&roamLand.loaded)inner();return sea}
    const raw=atob(chartGrid.bits);sea=new Uint8Array(W*H)
    for(let i=0;i<W*H;i++)sea[i]=raw.charCodeAt(i>>3)>>(i&7)&1
    // Straits too narrow for the half-degree chart.
    for(const line of roamLand.straits)for(let i=1;i<line.length;i++)for(let k=0;k<=24;k++){const [x,y]=cell(line[i-1][1]+(line[i][1]-line[i-1][1])*k/24,line[i-1][0]+(line[i][0]-line[i-1][0])*k/24);sea[y*W+x]=1}
    if(roamLand.loaded)inner()
    return sea
  }
  // The Black Sea and the Caspian, which the coarse chart leaves dry.
  let inland=false
  function inner(){inland=true;for(const [w,e,s,n] of [[27.5,42,40.8,47.4],[46.4,54.6,36.4,47.3]])for(let lat=s;lat<n;lat+=.5)for(let lon=w;lon<e;lon+=.5){const [x,y]=cell(lat,lon),a=76-(y+.5)/2,o=(x+.5)/2-25;if(roamLand.shoreAt(roamLand.xOf(o),roamLand.zOf(a))<116)sea[y*W+x]=1}}
  const isSea=(lat,lon)=>{const [x,y]=cell(lat,lon);return !!wet()[y*W+x]}
  function find(from,to,only){
    wet()
    const [ax,ay]=cell(from.lat,from.lon),[bx,by]=cell(to.lat,to.lon),shore=n=>{if(!only||sea[n])return n;const x=n%W,y=n/W|0;for(let r=1;r<7;r++)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){const m=(y+v)*W+(x+u+W)%W;if(sea[m])return m}return n},start=shore(ay*W+ax),end=shore(by*W+bx)
    const cost=new Float32Array(W*H).fill(1e9),back=new Int32Array(W*H).fill(-1),heap=[],key=[]
    const push=(n,k)=>{let i=heap.length;heap.push(n);key.push(k);while(i){const p=i-1>>1;if(key[p]<=k)break;heap[i]=heap[p];key[i]=key[p];i=p}heap[i]=n;key[i]=k}
    const pop=()=>{const top=heap[0],n=heap.pop(),k=key.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&key[c+1]<key[c])c++;if(key[c]>=k)break;heap[i]=heap[c];key[i]=key[c];i=c}heap[i]=n;key[i]=k}return top}
    const guess=n=>{let dx=Math.abs(n%W-bx);dx=Math.min(dx,W-dx);return Math.hypot(dx,(n/W|0)-by)}
    cost[start]=0;push(start,guess(start))
    const closed=new Uint8Array(W*H)
    while(heap.length){
      const n=pop();if(closed[n])continue;closed[n]=1
      if(n===end)break
      const x=n%W,y=n/W|0
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
        if(!u&&!v)continue
        const X=(x+u+W)%W,Y=y+v;if(Y<1||Y>=H-1)continue
        const m=Y*W+X;if(closed[m]||only&&!sea[m])continue
        // Riding is slower than sailing, and changing between them takes days.
        let c=(u&&v?1.414:1)*(sea[m]?1:2.3)
        if(sea[m]!==sea[n])c+=9
        else if(sea[m]&&!(sea[Y*W+(X+1)%W]&&sea[Y*W+(X+W-1)%W]&&sea[(Y-1)*W+X]&&sea[(Y+1)*W+X]))c+=.8
        if(cost[n]+c<cost[m]){cost[m]=cost[n]+c;back[m]=n;push(m,cost[m]+guess(m))}
      }
    }
    if(back[end]<0&&start!==end)return null
    const cells=[];for(let n=end;n>=0;n=back[n])cells.push(n)
    cells.reverse()
    // Straighten the staircase wherever the direct line keeps to the same element.
    const clear=(a,b)=>{let dx=b%W-a%W;if(dx>W/2)dx-=W;if(dx<-W/2)dx+=W;const dy=(b/W|0)-(a/W|0),n=Math.max(Math.abs(dx),Math.abs(dy))*2;for(let i=1;i<n;i++){const X=Math.round((a%W+dx*i/n+W))%W,Y=Math.round((a/W|0)+dy*i/n);if(sea[Y*W+X]!==sea[a])return false}return true}
    const out=[];let i=0
    while(i<cells.length-1){let j=i+1;for(const step of [90,55,34,21,13,8,5,3,2]){const k=Math.min(cells.length-1,i+step);if(k>j&&sea[cells[k]]===sea[cells[i]]&&clear(cells[i],cells[k])){j=k;break}}out.push(cells[j]);i=j}
    const points=out.map(n=>({lat:76-((n/W|0)+.5)/2,lon:(n%W+.5)/2-25,sea:!!sea[n]}))
    if(points.length)Object.assign(points.at(-1),{lat:to.lat,lon:to.lon})
    return points
  }
  return {find,isSea}
})()
let course=null,goalTown=null,pace=1,seaTurn=0,dayPart=0,labels=new Map(),portOpen=null,chartView=false,tickSave=0,busy=false
const courseDays=()=>course?Math.ceil(course.reduce((s,p,i)=>s+span(i?course[i-1]:state.voyage,p)*(p.sea?1:1.9),0)):0
function steer(to,town=null){
  const v=state.voyage,path=route.find(v,to)
  if(!path)return toast('그곳까지 이어진 길을 아직 모릅니다.')
  course=path;goalTown=town;closePort();sea3D.follow()
  if(chartView)toggleChart(false)
  const days=courseDays()
  toast(`${town||'지정한 곳'}까지 약 ${days}일${days>v.food?' · 보급이 모자랍니다':''}`)
  tone(480)
}
// ---------- Screen ----------
const seaIcon={
  chart:toolArt.map,anchor:'<path d="M12 5v16M5 14q1 7 7 7t7-7M8 9h8" fill="none" stroke-width="2.400"/><circle cx="12" cy="3.500" r="2" fill="#e2b54c"/>',
  list:toolArt.list,find:toolArt.eye,hold:toolArt.bag,home:toolArt.castle,book:toolArt.scroll,ally:toolArt.flag
}
Object.assign(toolArt,{anchor:seaIcon.anchor,ship:'<path d="M2 15h20q-2 6-6 6H8q-5 0-6-6z" fill="#8b5426"/><path d="M12 2v13" stroke-width="2"/><path d="M13 3q8 4 7 10h-7zM11 5q-6 3-7 8h7z" fill="#f0e2ae"/>'})
async function openVoyage(){
  if(!unified())return toast('천하를 통일하면 세계로 떠날 수 있습니다.')
  const first=!state.voyage
  state.voyage??=freshVoyage()
  delete state.battle;delete state.preparation
  viewScreen('voyage')
  portOpen=null
  sea3D.hold=()=>portOpen||!$('#stage').hidden
  $('#port').hidden=true
  drawVoyageHud()
  if(!sea3D.opened){
    $('#seaWait').hidden=false
    const ok=await sea3D.open($('#sea'),{tick:sailTick,tap:p=>{if(!$('dialog[open]')&&!portOpen)steer(p)},draw:placeLabels}).catch(e=>{console.error(e);return false})
    $('#seaWait').hidden=true
    if(!ok)return notice('해도를 펼칠 수 없습니다','이 기기의 브라우저가 3D 화면을 지원하지 않습니다. 브라우저를 최신으로 바꾸면 세계 원정을 즐길 수 있습니다.')
    if(state.view!=='voyage')return sea3D.close()
  }
  const v=state.voyage,pick=state.deployed.filter(i=>i!==lead).slice(0,2)
  sea3D.fit(v.rank,[lead,...pick].map(castId))
  sea3D.set(v.lat,v.lon,v.heading,v.mode,false)
  sea3D.follow();sea3D.zoom(11)
  unveil(true)
  store()
  if(v.pending){const p=v.pending;delete v.pending;return worldBattle(p)}
  if(first)return playScene('세계 원정 · 닻을 올리다',parseScript(`
@harbor
- 천하가 하나가 된 이듬해 봄, 건업 부두에 처음 보는 돛이 들어왔다.
위온 선장: 동쪽 바다 끝까지 다녀온 위온이라 합니다. 주공, 천하를 얻으셨다지만…… 이 지도를 보십시오. 우리가 천하라 부른 땅은 여기, 손바닥만 한 자리입니다.
주인공: 나머지 빈 곳에는 무엇이 있소?
위온 선장: 그걸 모르니 비워 두었지요. 말 타는 왕, 거울을 보는 여왕, 돌로 산을 쌓은 사람들, 길을 먼저 놓는 황제. 소문은 배보다 빠릅니다.
주인공? (바닷바람에 지도가 펄럭인다) | 친구가 될 사람을 찾으러 가자 > 위온 선장: 그 말을 기다렸습니다. 닻을 올려라! 돛을 펴라! > fame+3 | 이 지도를 끝까지 채워 보자 > 위온 선장: 마지막 한 칸까지요! 닻을 올려라! > gold+300`,'harbor'),()=>{
    store();seaHelp()
  })
}
function seaHelp(){
  notice('세계 원정',`<p><b>바다나 땅을 누르면</b> 그곳까지 배와 말을 갈아타며 갑니다. 이름표를 누르면 그 도시로 항로를 잡습니다.</p>
    <p><b>해도</b>에서는 넓게 보며 끌고 확대할 수 있습니다. 가 보지 않은 땅은 안개에 싸여 있습니다.</p>
    <p>지도에는 <b>다른 나라 배·상단·나그네</b>가 오갑니다. 이름표를 누르면 따라가 거래하거나 소문을 듣습니다. <b>해적·산적·도적</b>은 뒤쫓아 옵니다. 바다에서는 화살·충각·갈고리로 싸우고, 갈고리를 걸면 갑판에서 백병전을 벌입니다.</p>
    <p>도시에서는 <b>교역·알현·주막·조선소·보급</b>을 이용하세요. 먼 나라의 특산물일수록 비싸게 팔립니다.</p>
    <p>나라마다 <b>친교 60</b>이면 동맹을 맺고 군주가 장수로 합류합니다. </p>
    <p><b>나라 뺏기</b>: 선전포고 뒤 바깥 성부터 도읍까지 차례로 공략하세요. 빼앗은 나라는 매달 금·군량·예비병을 보내고, 총독·세금·주둔군으로 다스립니다. 적도 되찾으러 옵니다. <b>정세</b>에서 살펴보세요.</p>
    <p>주막에서 <b>유적 소문</b>을 들으면 지도에 물음표가 뜹니다. 가까이 가면 발견합니다.</p>`,'출항')
}
// A game that begins with the realm already at peace.
function worldStart(){
  Object.assign(state,{year:storyNow().arcs.at(-1).year,gold:6000,rice:4000,reserve:900,fame:30,owned:places.map((_,i)=>i),upgrades:Object.fromEntries(places.map((_,i)=>[i,[1,1,1,1,1,1]]))})
  beginRealm()
}
function closeSea(){if(typeof sea3D!=='undefined'&&sea3D.opened){sea3D.close();course=null}}
function unveil(force){
  const v=state.voyage,i=Math.floor((((v.lon+25)%360+360)%360)/4),j=Math.floor((76-v.lat)/4),seen=new Set(v.seen),n=seen.size
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(a*a+b*b<6&&j+b>=0&&j+b<31)seen.add(((i+a+90)%90)*31+j+b)
  if(!n)for(let a=30;a<40;a++)for(let b=7;b<15;b++)seen.add(a*31+b)
  if(seen.size===n&&!force)return
  v.seen=[...seen]
  sea3D.reveal(v.seen.map(k=>[Math.floor(k/31),k%31]))
  for(const [k,t] of Object.entries(towns))if(!offChart(t)&&!v.known.includes(k)&&span(v,t)<(t.minor?3.5:9)){v.known.push(k);if(!force)toast(`${t.city} · ${nations[k]?k+'의 도읍':t.now||'새 도시'}${josa(nations[k]?'도읍':t.now||'도시','을','를')} 발견했습니다`)}
  layTowns()
}
let laid=''
function layTowns(){
  const v=state.voyage,key=v.known.join()+v.hints.join()+v.found.length+[...voyageDone()].length+Object.keys(lands()).join()+Object.keys(v.war||{}).join()
  if(key===laid&&labels.size)return
  laid=key
  sea3D.towns(v.known.map(k=>({...towns[k],big:!!nations[k]||homePorts.includes(k)})))
  const box=$('#seaLabels');box.replaceChildren();labels=new Map()
  const done=voyageDone()
  const add=(id,html,cls,at,go,up)=>{const b=document.createElement('button');b.className=cls;b.town=id;b.innerHTML=html;b.onclick=e=>{e.stopPropagation();go()};box.append(b);labels.set(id,{b,at,up})}
  for(const k of v.known){const t=towns[k];add(k,`${lands()[k]?'<i>領</i>':done.has(k)?'<i>盟</i>':atWar(k)?'<i>戰</i>':''}${nations[k]?`<b>${k}</b><small>${t.city}</small>`:`<b>${k}</b>${t.minor?`<small>${t.now}</small>`:''}`}`,'town'+(nations[k]?' nation':'')+(lands()[k]?' ours':done.has(k)?' friend':atWar(k)?' foe':''),t,()=>steer(t,k),.62)}
  for(const w of wonders){if(offChart(w))continue;if(v.found.includes(w.key))add('w'+w.key,`<b>${w.name}</b>`,'wonder found',w,()=>steer(w),.3)
    else if(v.hints.includes(w.key))add('w'+w.key,'<b>?</b>','wonder',w,()=>steer(w,'?'+w.key),.3)}
}
function placeLabels(){
  const wide=sea3D.view.dist>44,taken=[]
  for(const [,{b,at,up}] of [...labels].sort(([a],[c])=>Number(!!nations[c])-Number(!!nations[a]))){
    const p=sea3D.project(at.lat,at.lon,up*(wide?3:1.2))
    let show=p.seen&&!portOpen
    if(show){const w=b.w??=b.offsetWidth||60,h=22;if(taken.some(r=>Math.abs(r[0]-p.x)<(r[2]+w)/2+2&&Math.abs(r[1]-p.y)<h))show=wide?false:!towns[b.town]?.minor;taken.push([p.x,p.y,w])}
    b.style.visibility=show?'visible':'hidden'
    if(show)b.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`
  }
  const flag=$('#seaGoal'),end=course?.at(-1)
  flag.hidden=!end
  if(end){const p=sea3D.project(end.lat,end.lon,.1);flag.style.transform=`translate(${p.x}px,${p.y}px) translate(-20%,-100%)`;flag.style.visibility=p.seen?'visible':'hidden'}
}
function drawVoyageHud(){
  const v=state.voyage,ship=shipYard[v.rank],load=Object.values(v.cargo).reduce((s,n)=>s+n,0),done=voyageDone().size
  $('#seaCard').innerHTML=`<b>${v.mode==='sea'?ship.name+' 선단':'원정 기마대'}</b><span>${state.year}년 ${state.month}월 · 원정 ${Math.floor(v.days)}일째</span>
    <span class="seaGauge${v.food<30?' low':''}"><em>보급</em><i style="--fill:${100*v.food/ship.food}%"></i>${Math.floor(v.food)}일</span>
    <span>짐 ${load}/${ship.hold} · ${lands_count()?`영토 ${lands_count()} · `:''}우방 ${done-lands_count()}/${Object.keys(nations).length} · 유적 ${v.found.length}/${wonders.length}</span>`
  const near=nearTown()
  $('#seaEnter').hidden=!near||!!portOpen
  if(near)$('#seaEnter').textContent=`${towns[near].city} 들어가기 ›`
  $('#seaPace').querySelector('span').textContent=pace+'배속'
  $('#seaStop').disabled=!course
}
const windNow=()=>{const d=state.voyage.days;return {angle:Math.sin(d*.021)*2.2+Math.sin(d*.0073+2)*2.6,power:.55+.45*Math.sin(d*.037+1)}}
function nearTown(){
  const v=state.voyage;let best=null,d=1.75
  for(const k of v.known){const q=span(v,towns[k]);if(q<d){d=q;best=k}}
  return best
}
let hudClock=0
function sailTick(dt){
  if(state.view!=='voyage'||!$('#stage').hidden||$('dialog[open]')||portOpen||busy)return sea3D.set(state.voyage.lat,state.voyage.lon,state.voyage.heading,state.voyage.mode,false)
  const v=state.voyage,wind=windNow()
  let moving=false,turn=0
  if(course?.length){
    moving=true
    const next=course[0],dx=lonGap(v.lon,next.lon),dz=v.lat-next.lat,aim=Math.atan2(dz,dx)
    turn=Math.atan2(Math.sin(aim-v.heading),Math.cos(aim-v.heading));v.heading+=turn*Math.min(1,dt*3.4)
    v.mode=route.isSea(v.lat,v.lon)?'sea':'land'
    const push=1+.28*wind.power*Math.cos(wind.angle-aim),speed=(v.mode==='sea'?shipYard[v.rank].speed*push:1.75)*pace*(v.food>0?1:.55)
    let left=speed*dt
    const day=v.mode==='sea'?1/push:1.9
    while(left>0&&course.length){
      const p=course[0],ex=lonGap(v.lon,p.lon),ey=p.lat-v.lat,l=Math.hypot(ex,ey)
      const go=Math.min(left,l),k=l?go/l:1;v.lon=((v.lon+ex*k+540)%360)-180;v.lat+=ey*k;left-=go;passDays(go*day)
      if(l<=go+1e-6)course.shift()
      if(!course)break
    }
    const target=goalTown&&towns[goalTown]
    if(target&&span(v,target)<1.05){course=null;const k=goalTown;goalTown=null;sea3D.set(v.lat,v.lon,v.heading,v.mode,false);enterPort(k);return}
    if(course&&!course.length)course=null
    unveil()
    if(!busy)lookAround()
  }
  sea3D.set(v.lat,v.lon,v.heading,v.mode,moving,Math.max(-1,Math.min(1,turn)))
  hudClock+=dt
  if(hudClock>.25){
    hudClock=0;drawVoyageHud()
    $('#seaWind').style.transform=`rotate(${wind.angle}rad)`
    $('#seaSpeed').textContent=moving?v.mode==='sea'?`${Math.round((5+shipYard[v.rank].speed*2)*(1+.28*wind.power*Math.cos(wind.angle-v.heading)))}노트`:'말 달리는 중':'정박'
    const dir=compassNames[(Math.round(v.heading/(Math.PI/4))%8+8)%8]
    $('#seaPlace').textContent=`${dir} · ${v.lat>=0?'북위':'남위'} ${Math.abs(v.lat).toFixed(0)}° ${v.lon>=0?'동경':'서경'} ${Math.abs(v.lon).toFixed(0)}°`
    const hint=wonders.find(w=>!v.found.includes(w.key)&&span(v,w)<5);sea3D.glow(hint?[hint.lat,hint.lon]:null)
    if((tickSave+=1)%16===0)store()
  }
}
function passDays(n){
  const v=state.voyage,was=Math.floor(v.days);v.days+=n;v.food=Math.max(0,v.food-n);dayPart+=n;v.quiet+=n
  if(!v.food&&Math.floor(v.days)!==was)state.reserve=Math.max(0,state.reserve-2)
  if(dayPart>=30){dayPart-=30;const [g,r,m]=income();advance();toast(`${state.month}월 · 세입 금 +${g} · 군량 +${r} · 예비병 +${m}`);tellWorld()}
}
// Finds and incidents happen between one wave and the next.
function lookAround(){
  const v=state.voyage,w=wonders.find(w=>!v.found.includes(w.key)&&span(v,w)<(v.hints.includes(w.key)?1.15:.85))
  if(w)return discover(w)
  if(v.quiet<22||nearTown())return
  v.quiet=6*Math.random()
  const roll=Math.random(),sea=v.mode==='sea'
  if(roll>.62)return
  if(sea&&roll<.1)return tempest()
  if(sea&&roll<.19)return corsairs()
  const names=Object.keys(roadTales).filter(k=>k.startsWith(sea?'바다':'땅')),fresh=names.filter(k=>!(v.tales||[]).includes(k))
  const name=(fresh.length?fresh:names)[Math.floor(Math.random()*(fresh.length||names.length))]
  v.tales=fresh.length?[...(v.tales||[]),name]:[...(v.tales||[]).filter(k=>!names.includes(k)),name]
  playScene('항해 일지 · '+name.slice(name.indexOf(' ')+1),parseScript(roadTales[name],sea?'deck':'plain'),()=>{store();drawVoyageHud()})
}
function tempest(){
  const v=state.voyage;busy=true;sea3D.storm(1);tone(90)
  toast('먹구름이 몰려옵니다! 돛을 내려라!')
  setTimeout(()=>{busy=false;if(state.view!=='voyage')return sea3D.storm(0)
    playScene('항해 일지 · 폭풍',parseScript(`
@storm
위온 선장: 파도가 돛대보다 높습니다! 모두 밧줄을 몸에 묶어라!
- 갑판이 벽처럼 일어섰다가 골짜기로 떨어졌다. 번개가 치자 바다 전체가 하얗게 드러났다.
주인공? 물이 허리까지 들어찼다! | 짐을 버려 배를 가볍게 한다 > 위온 선장: 뱃머리가 들렸습니다! 물건은 다시 사면 되지만 사람은 못 삽니다! > gold-60 fame+2 | 폭풍 속으로 곧장 나아간다 > 위온 선장: 하하! 폭풍의 눈입니다! 하늘에 구멍이 뚫렸어요! 이 이야기는 손자에게도 할 겁니다! > reserve-15 fame+4`,'storm'),()=>{v.food=Math.max(0,v.food-8);sea3D.storm(0);store();drawVoyageHud()})
  },still9()?300:2600)
}
const still9=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function corsairs(){
  playScene('항해 일지 · 검은 돛',parseScript(`
@deck
병사: 검은 돛입니다! 셋, 아니 다섯 척! 바람을 등지고 달려옵니다!
해적 두목: 어이, 좋은 배로군! 짐의 반을 두고 가면 물고기 밥은 면하게 해 주지!
주인공? (갈고리가 뱃전에 걸린다) | 맞서 싸운다 > 해적 두목: 좋아! 바다에서는 칼이 법이다! > sail:해적 | 금 200을 던져 준다 > 해적 두목: 하하, 말귀가 통하는 손님이군. 순풍을 빌어 주마! > gold-200 | 술통을 권하며 이야기를 청한다 > 해적 두목: ……난세가 끝났다고? 정말로? 그럼 나도 고향에 돌아갈 수 있는 건가. 이건 내가 아는 섬들의 지도다. > fame+4 sail:지도`,'deck'),()=>{
    const v=state.voyage,p=v.pending;delete v.pending
    if(p==='지도')rumours(3)
    store();drawVoyageHud()
    if(p==='해적')worldBattle('해적')
  })
}
function rumours(n){
  const v=state.voyage,out=[]
  const far=Object.keys(towns).filter(k=>!offChart(towns[k])&&!v.known.includes(k)).sort((a,b)=>span(v,towns[a])-span(v,towns[b]))
  const old=wonders.filter(w=>!offChart(w)&&!v.found.includes(w.key)&&!v.hints.includes(w.key)).sort((a,b)=>span(v,a)-span(v,b))
  for(let i=0;i<n;i++){
    if(i%2===0&&old.length){const w=old.shift();v.hints.push(w.key);out.push(w.hint+'. 해도에 물음표로 적어 두었다.')}
    else if(far.length){const k=far.shift();v.known.push(k);out.push(`${wayTo(towns[k])}으로 가면 ${nations[k]?`${k}의 도읍 ${towns[k].city}`:k}에 닿는다고 한다.`)}
    else if(old.length){const w=old.shift();v.hints.push(w.key);out.push(w.hint+'.')}
  }
  layTowns()
  return out
}
function wayTo(t){const v=state.voyage;return compassNames[(Math.round(Math.atan2(v.lat-t.lat,lonGap(v.lon,t.lon))/(Math.PI/4))%8+8)%8]+'쪽'}
function discover(w){
  const v=state.voyage,bound=goalTown;v.found.push(w.key);course=null
  const mate=state.deployed.find(i=>i!==lead)??lead
  tone(880)
  playScene('발견 · '+w.name,[
    [w.set,null,w.text],
    [w.set,mate,['지도에 없던 곳입니다. 아니, 이제는 있는 곳이군요.','고향에 돌아가면 아무도 안 믿을 겁니다. 그래도 매일 이야기할 겁니다.','이걸 만든 사람들도 우리처럼 밤에는 별을 봤겠지요.','오래 보고 있으니 다툰 일들이 작아 보입니다.'][w.key%4],[[lead,40,64],[mate,60,68]]],
    [w.set,235,`${w.name}. 해도에 이름을 적었습니다. 빈 곳이 또 하나 줄었군요.`,[[lead,32,64],[mate,50,68],[235,66,64]]]
  ],()=>{
    state.gold+=w.gold;state.fame+=w.fame
    const fresh=w.relic&&!state.treasures.includes(w.relic);if(fresh)state.treasures.push(w.relic)
    state.records.push({title:'발견 · '+w.name,note:w.text})
    store();laid='';layTowns();drawVoyageHud()
    notice('유적 발견',`<div class="findCard"><img src="assets/set-${w.set}.webp" alt=""><h2>${w.name}</h2><p>금 +${w.gold} · 명성 +${w.fame}</p>${fresh?`<p class="prize">유물 획득 · <b>${relics[w.relic]}</b></p>`:''}<small>발견 ${v.found.length} / ${wonders.length}</small></div>`,'항해 계속',()=>{checkWorldEnd();if(bound&&$('#stage').hidden)steer(towns[bound],bound)})
  })
}
// ---------- Harbours ----------
function closePort(){portOpen=null;$('#port').hidden=true;$('#port').replaceChildren()}
function enterPort(k){
  const v=state.voyage,t=towns[k],nation=nations[k],done=voyageDone().has(k)
  portOpen=k;course=null
  if(!v.known.includes(k))v.known.push(k)
  const rel=v.rel[k]||0,port=$('#port'),lord=nation&&lateOfficers[t.lord]
  const signs=[
    nation&&!atWar(k)?['audience','helm',done?'벗 만나기':'알현',30,30]:null,['trade','bag','교역소',54,44],['inn','scroll','주막',16,52],['yard','ship','조선소',78,56],
    ['stock','tent','보급',38,62],['wares','armour','상점',63,24],nation&&!done?['war','sword',atWar(k)?'공성':'선전포고',84,30]:lands()[k]?['rule','castle','통치',84,30]:nation?['annex','flag','병합',84,30]:null].filter(Boolean)
  port.innerHTML=`<img class="portArt" src="assets/set-${t.set}.webp" alt=""><div class="portHead"><b>${t.city}</b><span>${nation?`${k} · 군주 ${lord.name}`:'교역 도시'}${nation?` · ${lands()[k]?`우리 영토 · 민심 ${lands()[k].calm}`:done?'우방':atWar(k)?`전쟁 중 · 성 ${v.war[k].took}/${fortsOf(k).length} 점령`:'친교 '+rel+'/100'}`:''}</span></div>
    ${signs.map(([id,pic,label,x,y])=>`<button class="sign" data-sign="${id}" style="left:${x}%;top:${y}%">${toolIcon(pic)}<span>${label}</span></button>`).join('')}
    <div class="portTalk"><img src="${nation?face(t.lord):art[236]}" alt=""><div><b>${nation?lord.name:'반다크'}</b><p>${nation?done?lateTalk(t.lord):atWar(k)?`${nextFort(k)}의 성벽 위에서 기다리겠소. 말은 그만하고 북을 울리시오.`:t.greet:t.about}</p></div></div>
    <button id="leavePort">출항 ›</button>`
  port.hidden=false
  $('#leavePort').onclick=()=>{closePort();drawVoyageHud()}
  const acts={audience:()=>done?friendTalk(k):audience(k),trade:()=>trade(k),inn:()=>harbourInn(k),yard:()=>shipyard(k),stock:()=>resupply(k),wares:()=>shop(),war:()=>declareWar(k),rule:()=>govern(k),annex:()=>annex(k)}
  for(const b of port.querySelectorAll('[data-sign]'))b.onclick=acts[b.dataset.sign]
  v.quiet=0;unveil(true);drawVoyageHud();store()
}
const lateTalk=id=>voices[lateOfficers[id].name][Math.floor(state.voyage.days)%2]
function resupply(k){
  const v=state.voyage,need=Math.ceil(shipYard[v.rank].food-v.food),free=homePorts.includes(k)||voyageDone().has(k)
  if(need<=0)return toast('물과 양식이 가득합니다.')
  const n=free?need:Math.min(need,state.gold)
  if(!n)return toast('금이 부족합니다.')
  if(!free)state.gold-=n
  v.food+=n;store();updateHUD();drawVoyageHud();toast(`물과 양식 ${n}일분 ${free?'무상 보급':'구입 · 금 −'+n}`);tone(620)
}
// Goods gain value with every degree from the place they were made.
function price(good,k){
  const src=towns[goodsHome[good]],here=towns[k];if(src===here)return src.cost
  const season=.92+.16*(((good.charCodeAt(0)*7+k.charCodeAt(0)*13+dateKey())%10)/9)
  return Math.round(src.cost*Math.min(3.1,1.12+span(src,here)/62)*season)
}
function trade(k){
  const v=state.voyage,t=towns[k],hold=shipYard[v.rank].hold,load=()=>Object.values(v.cargo).reduce((s,n)=>s+n,0)
  const own=v.cargo[t.goods]||0
  panel('교역소 · '+townTitle(t),`<div class="brief"><img src="${art[236]}" alt=""><div><b>반다크</b><p>이곳 특산은 <b>${t.goods}</b>입니다. 멀리 갈수록 값이 오르지요. 소그드 사람 말은 믿으셔도 됩니다, 장사 이야기만요.</p></div></div>
    <p>금 <b class="purse">${state.gold.toLocaleString('ko')}</b> · 짐칸 ${load()}/${hold}</p>
    <h4>사기</h4><div class="entry"><div><b>${t.goods}</b><small>상자당 금 ${t.cost} · 보유 ${own}</small></div><button data-get="1">+1</button><button data-get="5">+5</button><button data-get="99">가득</button></div>
    <h4>팔기</h4>${Object.entries(v.cargo).filter(([g,n])=>n>0&&g!==t.goods).map(([g,n])=>{const p=price(g,k),gain=p-towns[goodsHome[g]].cost;return `<div class="entry"><div><b>${g}</b> × ${n}<small>상자당 금 ${p} · 산지보다 <em class="up">+${gain}</em></small></div><button data-sell="${g}" data-n="1">1개</button><button data-sell="${g}" data-n="99">모두 금 ${p*n}</button></div>`}).join('')||'<p>팔 물건이 없습니다. 다른 도시의 특산물을 싣고 오세요.</p>'}`)
  for(const b of document.querySelectorAll('[data-get]')){
    const most=Math.min(hold-load(),Math.floor(state.gold/t.cost)),n=Math.min(+b.dataset.get,most);b.disabled=n<1||(+b.dataset.get<99&&n<+b.dataset.get)
    b.onclick=()=>{state.gold-=n*t.cost;v.cargo[t.goods]=(v.cargo[t.goods]||0)+n;settle()}
  }
  for(const b of document.querySelectorAll('[data-sell]'))b.onclick=()=>{
    const g=b.dataset.sell,n=Math.min(+b.dataset.n,v.cargo[g]);state.gold+=n*price(g,k);v.cargo[g]-=n;if(!v.cargo[g])delete v.cargo[g]
    if(nations[k])v.rel[k]=Math.min(100,(v.rel[k]||0)+Math.min(10,n));settle()
  }
  const settle=()=>{store();tone(700);updateHUD();drawVoyageHud();trade(k)}
}
function harbourInn(k){
  const v=state.voyage,key=dateKey(),fresh=v.asked[k]!==key,t=towns[k]
  if(!fresh)return toast('이번 달 소문은 다 들었습니다. 다음 달에 새 손님이 옵니다.')
  v.asked[k]=key
  const news=rumours(2),marks=[[lead,38,64],[236,62,68]]
  playScene('주막 · '+t.city,[
    ['inn',201,`${t.city}의 술은 처음이시지요? 잔은 작지만 이야기는 큽니다.`,[[lead,38,64],[201,62,64]]],
    ...news.map((s,i)=>['inn',i?235:236,s,marks.map(([w,x,y])=>w===236&&i?[235,x,y]:[w,x,y])]),
    ...(news.length?[]:[['inn',236,'이제 이 주막에는 주공보다 많이 아는 손님이 없습니다. 이야기를 들려줄 차례지요.',marks]])
  ],()=>{store();enterPort(k)})
}
function shipyard(k){
  const v=state.voyage,now=shipYard[v.rank],next=shipYard[v.rank+1]
  panel('조선소 · '+towns[k].city,`<div class="brief"><img src="${art[235]}" alt=""><div><b>위온 선장</b><p>${next?'큰 바다에는 큰 배가 필요합니다. 용골을 한 뼘만 늘려도 사람이 열은 더 삽니다.':'이보다 큰 배는 저도 본 적이 없습니다. 바다가 좁아 보이는군요.'}</p></div></div>
    <h4>${now.name}</h4><p>${now.about} · 짐칸 ${now.hold} · 보급 ${now.food}일 · 속력 ${now.speed}</p>
    ${next?`<h4>${next.name}</h4><p>${next.about} · 짐칸 ${next.hold} · 보급 ${next.food}일 · 속력 ${next.speed}</p><button id="buildShip" class="primary full" ${state.gold<next.cost?'disabled':''}>새 배를 짓는다 · 금 ${next.cost.toLocaleString('ko')}</button>`:''}`)
  if(next)$('#buildShip').onclick=()=>{state.gold-=next.cost;v.rank++;v.food=next.food;store();$('#panel').close();sea3D.fit(v.rank,[lead,...state.deployed.filter(i=>i!==lead).slice(0,2)].map(castId));updateHUD();enterPort(k);toast(next.name+' 진수! 모두가 뱃전을 두드리며 환호합니다.')}
}
// Each court asks for one thing from the far side of the world.
function wish(k){const list=Object.keys(towns).filter(q=>!towns[q].minor&&q!==k&&span(towns[q],towns[k])>12&&span(towns[q],towns[k])<75),n=k.split('').reduce((s,c)=>s+c.charCodeAt(0),0);return towns[list[n%list.length]].goods}
function audience(k){
  const v=state.voyage,t=nations[k],h=lateOfficers[t.lord],rel=v.rel[k]||0,want=wish(k),src=goodsHome[want],met=v.met?.includes(k)
  const show=()=>{
    const rel=v.rel[k]||0,given=v.wishes?.includes(k)
    panel(`${k} · ${h.name}`,`<div class="brief"><img src="${face(t.lord)}" alt=""><div><b>${h.name}　${titles[t.lord]}</b><p>${profiles[t.lord].split(' · ')[1]}</p><i class="affinity" style="--p:${rel}%"></i><small>친교 ${rel}/100</small></div></div>
      <button class="plan" id="tribute" ${state.gold<200||rel>=100?'disabled':''}>예물을 드린다 · 금 200<small>친교 +18</small></button>
      <button class="plan" id="grant" ${given||(v.cargo[want]||0)<3?'disabled':''}>부탁 · ${want} 3상자<small>${given?'부탁을 들어주었습니다.':`${src}의 특산물 · 보유 ${v.cargo[want]||0}/3 · 친교 +45`}</small></button>
      <button class="plan" id="hearken">이야기를 나눈다<small>${v.asked['l'+k]===dateKey()?'이번 달에는 이미 이야기를 나눴습니다':'친교 +10 · 매달 한 번'}</small></button>
      <button class="plan" id="treaty" ${rel<60?'disabled':''}>동맹을 청한다<small>친교 60 필요 · 군주가 장수로 합류하고 유물을 선물합니다</small></button>`)
    const gain=(n,text)=>{v.rel[k]=Math.min(100,(v.rel[k]||0)+n);store();updateHUD();toast(text+' · 친교 +'+n);show()}
    $('#tribute').onclick=()=>{state.gold-=200;gain(18,'예물을 전했습니다')}
    $('#grant').onclick=()=>{v.cargo[want]-=3;if(!v.cargo[want])delete v.cargo[want];(v.wishes??=[]).push(k);gain(45,want+'을(를) 전했습니다')}
    $('#hearken').onclick=()=>{
      if(v.asked['l'+k]===dateKey())return toast('다음 달에 다시 찾아오세요.')
      v.asked['l'+k]=dateKey();$('#panel').close()
      const ask=[t.set,lead,'(무엇을 이야기할까?)',[[lead,40,64],[t.lord,60,68]]]
      ask.choice=[{label:'난세를 끝낸 이야기를 들려준다',reply:`${h.name}: 형제가 되자고 먼저 말한 사람이 이긴 전쟁이라. 그런 병법은 처음 듣는군요.`,effect:'fame+1'},{label:'그 나라 아이들의 놀이를 묻는다',reply:`${h.name}: 하하, 군대의 수를 물을 줄 알았더니! 오늘은 제가 직접 가르쳐 드리지요.`,effect:'fame+1'}]
      playScene(`${k} · 알현`,[[t.set,t.lord,voices[h.name][Math.floor(v.days)%2],[[lead,40,64],[t.lord,60,68]]],ask],()=>{v.rel[k]=Math.min(100,(v.rel[k]||0)+10);store();enterPort(k);show()})
    }
    $('#treaty').onclick=()=>{$('#panel').close();treaty(k)}
  }
  if(met)return show()
  ;(v.met??=[]).push(k)
  playScene(`${k} · ${t.city}`,[
    [t.set,null,`${t.city}의 문이 열렸다. 낯선 북소리와 낯선 향 냄새, 그리고 어디서나 똑같은 아이들의 웃음소리.`],
    [t.set,t.lord,t.greet,[[lead,38,64],[t.lord,62,66]]],
    [t.set,lead,'나는 땅을 세러 온 것이 아니라 이름을 물으러 왔소. 바다 건너에 누가 사는지, 이제야 알고 싶어졌거든.',[[lead,42,64],[t.lord,62,66]]],
    [t.set,t.lord,`이름이라. ${h.name}${josa(h.name,'이라','라')} 하오. ……그대의 청이 진심인지, ${want}${josa(want,'을','를')} 구해다 준다면 믿어 보겠소. ${src}에서 난다고 들었소.`,[[lead,42,64],[t.lord,60,66]]]
  ],()=>{v.rel[k]=(v.rel[k]||0)+5;store();enterPort(k);show()})
}
function welcome(k,how){
  const v=state.voyage,t=nations[k],h=lateOfficers[t.lord]
  v[how].push(k);if(!v.known.includes(k))v.known.push(k)
  enlist([t.lord]);heroes[t.lord].level=Math.max(12,heroes[lead].level);befriend(t.lord,how==='ally'?45:20);state.fame+=how==='ally'?6:3
  const prize=t.relic&&!state.treasures.includes(t.relic)?t.relic:0;if(prize)state.treasures.push(prize)
  state.records.push({title:how==='ally'?`${k}${josa(k,'과','와')} 동맹`:`${k} 원정 승리`,note:`${state.year}년 ${state.month}월, ${t.city}. ${h.name} 합류${prize?' · '+treasureBook[prize][0]:''}`,win:true})
  laid=''
  return prize
}
function treaty(k){
  const t=nations[k],h=lateOfficers[t.lord],marks=[[lead,40,64],[t.lord,60,68]]
  playScene(`${k} · 동맹의 잔`,[
    [t.set,lead,`${h.name}, 두 나라 사이에 담 대신 길을 놓고 싶소.`,marks,'bow'],
    [t.set,t.lord,'길은 양쪽에서 놓아야 가운데서 만나지요. 좋습니다. 저는 이쪽 끝에서 시작하겠습니다.',marks,'bow'],
    [t.set,null,`두 사람은 각자의 말로 맹세했다. 통역이 옮기기도 전에 둘은 이미 웃고 있었다. ${k}의 깃발과 ${heroes[lead].name}군의 깃발이 나란히 올랐다.`,marks],
    [t.set,t.lord,'그리고 하나 더. 그대의 배에 빈자리가 있소? 저도 세상을 보고 싶군요.',marks]
  ],()=>{
    const prize=welcome(k,'ally');store();enterPort(k)
    notice(k+' 동맹',`<div class="findCard"><img src="${face(t.lord)}" alt="" class="tall"><h2>${h.name} 합류</h2><p>${h.role} · 무력 ${h.force} · 통솔 ${h.guard}</p>${prize?`<p class="prize">유물 · <b>${relics[prize]}</b></p>`:''}<small>우방 ${voyageDone().size} / ${Object.keys(nations).length}</small></div>`,'확인',checkWorldEnd)
  })
}
function friendTalk(k){talkTo(nations[k].lord,()=>enterPort(k))}
function worldBattle(k,ground=k){
  worldFoe=k;closePort();closeSea()
  if(k==='해적')delete state.voyage.siege
  prepare('world',ground.split('').reduce((s,c)=>s+c.charCodeAt(0),0)%places.length)
}
function checkWorldEnd(){
  const v=state.voyage
  if(v.crowned||voyageDone().size<Object.keys(nations).length)return
  v.crowned=true;v.food=shipYard[v.rank].food;store()
  playScene('세계 원정 · 한 장의 지도',[...worldEnding.map(([a,b,c])=>[a,b,c,b?[[lead,40,64],[b,60,66]]:undefined]),
    ['harbor',lead,lands_count()>v.ally.length?'깃발은 다 꽂았소. 이제부터가 더 어렵소. 이 많은 집의 저녁밥을 모두 걱정해야 하니.':'가장 먼 곳까지 갔더니 결국 사람이 있었소. 그것이 이 긴 전쟁의 결말이오.',[[lead,50,64]]]
  ],()=>{const b=$('#voyage').hidden?null:$('#sea');if(!b)return;panel('세계 원정 완결',`<div class="endCard"><img src="${face(lead)}" alt=""><small>${lands_count()>v.ally.length?'四海一統':'四海兄弟'}</small><h2>${lands_count()>v.ally.length?'해 뜨는 곳에서 해 지는 곳까지':'온 세상이 이웃'}</h2><p>${v.ally.length?`${v.ally.length}개국과 동맹을 맺고 `:''}${lands_count()?`${lands_count()}개국을 다스리게 되었습니다.`:'온 세상과 벗이 되었습니다.'}</p><div>원정 ${Math.floor(v.days)}일 · 유적 ${v.found.length}/${wonders.length} · 장수 ${state.allies.length}명</div></div><p>남은 유적을 찾아 항해를 이어 갈 수 있습니다.</p>`)})
}
// ---------- Lists ----------
function townList(){
  const v=state.voyage,done=voyageDone(),rows=v.known.map(k=>[k,span(v,towns[k])]).sort((a,b)=>a[1]-b[1])
  panel('도시와 유적',`<input id="search" type="search" placeholder="나라 · 도시 · 특산물 검색" aria-label="도시 검색"><div class="officerList" id="townRows"></div>`)
  const draw=()=>{const q=$('#search').value.trim()
    $('#townRows').innerHTML=rows.filter(([k])=>`${k} ${towns[k].city} ${towns[k].now||''} ${towns[k].goods}`.includes(q)).map(([k,d])=>`<button data-town="${k}"><img class="wide" loading="lazy" src="assets/set-${towns[k].set}.webp" alt=""><span>${nations[k]?k+' · ':''}${townTitle(towns[k])}<small>${lands()[k]?'우리 영토 · ':done.has(k)?'우방 · ':atWar(k)?'전쟁 중 · ':nations[k]?`친교 ${v.rel[k]||0} · `:''}특산 ${towns[k].goods} · ${wayTo(towns[k])} 약 ${Math.round(d*1.1)}일</small></span><b>항로 ›</b></button>`).join('')+
      wonders.filter(w=>(v.hints.includes(w.key)||v.found.includes(w.key))&&(v.found.includes(w.key)?w.name:'유적 소문').includes(q)).map(w=>`<button data-wonder="${w.key}"><img class="wide" loading="lazy" src="assets/set-${w.set}.webp" alt=""><span>${v.found.includes(w.key)?w.name:'？ 유적 소문'}<small>${v.found.includes(w.key)?'발견함':w.hint}</small></span><b>항로 ›</b></button>`).join('')
    for(const b of document.querySelectorAll('[data-town]'))b.onclick=()=>{$('#panel').close();steer(towns[b.dataset.town],b.dataset.town)}
    for(const b of document.querySelectorAll('[data-wonder]'))b.onclick=()=>{$('#panel').close();steer(wonders[+b.dataset.wonder])}}
  $('#search').oninput=draw;draw()
}
function findBook(){
  const v=state.voyage
  panel(`발견물 도감 · ${v.found.length}/${wonders.length}`,`<div class="findGrid">${wonders.map(w=>v.found.includes(w.key)?`<button data-find="${w.key}"><img loading="lazy" src="assets/set-${w.set}.webp" alt=""><b>${w.name}</b></button>`:`<div><i>?</i><b>${v.hints.includes(w.key)?'소문을 들음':'미발견'}</b></div>`).join('')}</div>`)
  for(const b of document.querySelectorAll('[data-find]')){const w=wonders[+b.dataset.find];b.onclick=()=>notice(w.name,`<div class="findCard"><img src="assets/set-${w.set}.webp" alt=""><p>${w.text}</p>${w.relic?`<small>유물 · ${relics[w.relic]}</small>`:''}</div>`)}
}
function holdBook(){
  const v=state.voyage,l=Object.entries(v.cargo).filter(([,n])=>n)
  panel('선단과 짐칸',`<p>${shipYard[v.rank].name} · 짐칸 ${l.reduce((s,[,n])=>s+n,0)}/${shipYard[v.rank].hold} · 보급 ${Math.floor(v.food)}/${shipYard[v.rank].food}일</p>${l.map(([g,n])=>`<div class="entry"><div><b>${g}</b> × ${n}<small>${goodsHome[g]} 특산 · 산지 가격 ${towns[goodsHome[g]].cost}</small></div></div>`).join('')||'<p>짐칸이 비어 있습니다. 교역소에서 특산물을 실으세요.</p>'}
    <h4>합류한 군주</h4><p>${[...voyageDone()].map(k=>`${lateOfficers[nations[k].lord].name}(${k})`).join(' · ')||'아직 없습니다.'}</p><button class="plan" id="seaGuide">원정 안내 다시 보기</button>`)
  $('#seaGuide').onclick=()=>{$('#panel').close();seaHelp()}
}
function toggleChart(on=!chartView){
  chartView=on;$('#seaChart').classList.toggle('on',on)
  if(on)sea3D.zoom(74);else{sea3D.follow();sea3D.zoom(11)}
}
function initVoyage(){
  $('#seaChart').onclick=()=>toggleChart()
  $('#seaTowns').onclick=townList
  $('#seaFinds').onclick=findBook
  $('#seaHold').onclick=holdBook
  $('#seaWorld').onclick=worldTable
  $('#seaStop').onclick=()=>{course=null;goalTown=null;drawVoyageHud();store()}
  $('#seaPace').onclick=()=>{pace=pace===1?2:pace===2?4:1;drawVoyageHud()}
  $('#seaHome').onclick=()=>{store();showMap()}
  $('#seaMe').onclick=()=>{chartView=false;$('#seaChart').classList.remove('on');sea3D.follow();sea3D.zoom(11)}
  $('#seaEnter').onclick=()=>{const k=nearTown();if(k)enterPort(k)}
}
