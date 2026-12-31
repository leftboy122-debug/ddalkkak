// 천하 전장: the whole country on one map. Armies leave their gates, march over hills and rivers for
// weeks, meet on the road and lay siege, while every other house does the same. Ten days pass at a time.
const landTownAt=p=>landTowns.indexOf(p)
const landLeagues=new Map()
const decadeName=()=>['초순','중순','하순'][state.life.land?.decade||0]
function landOn(){
  const L=state.life
  L.land??={land:true,v:1,units:[],fac:{},fires:{},sky:'clear',wind:[0,1],day:0,decade:0,serial:1,log:[],walk:[]}
  W=L.land;landPack();useGrid(LC,LR);return W
}
// The land text is baked into the game and never needs saving.
function landPack(){const w=state?.life?.land;if(w&&!w.g)Object.defineProperty(w,'g',{value:landText,enumerable:false,configurable:true,writable:true})}
const cityMax=t=>900+lifeTowns[t].size*500+state.life.towns[t].wall*22
const cityHp=t=>state.life.towns[t].hp??=cityMax(t)
// Marching distance from every hexagon to a goal, found once and kept.
function landDist(goal){
  if(landLeagues.has(goal))return landLeagues.get(goal)
  const d=new Float64Array(LC*LR).fill(1e9),heap=[[0,goal]];d[goal]=0
  const push=x=>{let i=heap.push(x)-1;while(i){const j=i-1>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let k=2*i+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[i][0]<=heap[k][0])break;[heap[i],heap[k]]=[heap[k],heap[i]];i=k}}return top}
  while(heap.length){const [n,p]=pop();if(n>d[p])continue;for(const q of hexNear[p]){const c=landText[q];if(c==='s'||c==='m'||c==='c'&&q!==goal)continue;const m=n+({d:.7,f:2,h:2,r:3})[landText[p]]||n+1;if(m<d[q]){d[q]=m;push([m,q])}}}
  if(landLeagues.size>120)landLeagues.clear()
  landLeagues.set(goal,d);return d
}
const landUnitOf=id=>W.units.find(u=>u.men>0&&(u.id===id||u.aides.includes(id)))
const landCrew=u=>[u.id,...u.aides].filter(i=>i!==207&&i!==20)
const landMine=()=>W.units.filter(u=>u.men>0&&mineU(u))
// ---------- leaving and entering a city ----------
function landLaunch(f,from,to,men,ids,o={}){
  landOn()
  const T=state.life.towns[from],units=warArmy(0,ids,men,o.plan||null,o.arms),far=landDist(landTowns[to]),home=landTowns[from]
  T.men=Math.max(0,T.men-men)
  const rim=[...hexNear[home]];for(const p of [...rim])for(const q of hexNear[p])if(q!==home&&!rim.includes(q))rim.push(q)
  const spots=rim.filter(p=>!'msc'.includes(W.g[p])&&!wAt(p)&&!solidWork(workAt(p))).sort((a,b)=>far[a]-far[b])
  for(const u of units){
    const p=spots.shift();if(p===undefined){T.men+=u.men;continue}
    Object.assign(u,{k:W.serial++,s:f,home:from,goal:to,pos:p,plan:o.plan||null,craft:T.craft,food:15,mo:Math.round(50+T.drill*.32),moved:false,acted:false,cmd:!!o.cmd||landCrew(u).includes(lead)&&f===myForce()})
    for(const i of landCrew(u))manOf(i).out=u.k
    W.units.push(u)
  }
  appoint(f)
  return units
}
// Troops and officers go back behind the walls.
function landEnter(u){
  const t=landTownAt(u.pos),T=state.life.towns[t];if(t<0||T.f!==u.s)return false
  T.men+=u.men;T.drill=Math.round((T.drill*Math.max(1,T.men-u.men)+Math.min(100,u.mo)*u.men)/Math.max(1,T.men));u.men=0;u.gone=1
  for(const i of landCrew(u)){manOf(i).c=t;manOf(i).out=0}
  if(landCrew(u).includes(lead))state.seat=lifeTowns[t].place
  appoint(u.s);return true
}
const landArrive=u=>W.g[u.pos]==='c'&&landEnter(u)
function landHomeOf(f,near){const own=townsOf(f);if(!own.length)return -1;const d=landDist(near);return own.sort((a,b)=>Math.min(...hexNear[landTowns[a]].map(p=>d[p]))-Math.min(...hexNear[landTowns[b]].map(p=>d[p])))[0]}
// After any deed: bury the fallen, send their officers home, and settle who still has one.
function landTidy(){
  const L=state.life
  for(const u of W.units){
    if(u.men>0){
      if(manOf(u.id)&&manOf(u.id).f!==u.s||!forceOf(u.s)||!townsOf(u.s).length){u.men=0;u.gone=1;for(const i of landCrew(u))manOf(i).out=0}
      else if(L.towns[u.home].f!==u.s)u.home=landHomeOf(u.s,u.pos)
      continue
    }
    if(u.gone)continue
    u.gone=1
    if(u.byCmd)landHonour(28,`${u.n} 부대 격파`)
    const home=townsOf(u.s).length?L.towns[u.home].f===u.s?u.home:landHomeOf(u.s,u.pos):-1
    if(wReal(u))news(`${forceName(u.s)}의 ${heroes[u.id].name} 부대가 ${u.by>=0?forceName(u.by)+'에게 ':''}무너졌습니다.`,u.cmd)
    for(const i of landCrew(u)){
      const m=manOf(i);m.out=0;if(home>=0)m.c=home
      if(i===lead)L.queue.push({kind:'note',title:'부대가 흩어지다',text:`싸움에 져 ${townName(m.c)}${josa(townName(m.c),'으로','로')} 돌아왔습니다. 다친 몸을 추스르고 다시 일어서면 됩니다.`,gain:''})
      else if(u.by>=0&&i!==forceOf(u.s).lord&&townsOf(u.by).length&&maybe(.2)){m.c=landHomeOf(u.by,u.pos);captive(i,u.by)}
    }
  }
  W.units=W.units.filter(u=>u.men>0)
}
function landDisband(f){const was=W;landOn();for(const u of W.units)if(u.s===f){u.men=0;u.gone=1;for(const i of landCrew(u))manOf(i).out=0}W.units=W.units.filter(u=>u.men>0);if(was&&!was.land){W=was;useGrid(11,16)}}
// Regiments fold back into their city, used when a siege is fought before the walls instead.
function landFold(keys){landOn();for(const u of W.units)if(keys.includes(u.k)){for(const i of landCrew(u)){manOf(i).out=0;if(state.life.towns[u.home].f===u.s)manOf(i).c=u.home}u.men=0;u.gone=1}W.units=W.units.filter(u=>u.men>0)}
// ---------- sieges ----------
const landTargets=u=>landTowns.flatMap((p,t)=>foeSide(state.life.towns[t].f,u.s)&&hexFar(p,u.pos)<=Math.max(1,Math.min(2,artFar(u,1)))?[p]:[])
const siegeMen=(u,T)=>Math.round(u.men**.82*.2*(.6+u.mo/125)*(u.arm==='노'?1.5:u.arm==='병기'?.6:1)*(1-T.wall/220))
function siegeBack(u,t){const T=state.life.towns[t],g=best(menIn(t,T.f),1)[0],lead_=T.f>=0&&g!==undefined?st(g,'guard'):60;return Math.round(Math.min(T.men,9000)**.82*.28*(.7+T.wall/170)*(.55+lead_/170)/(.75+u.guard/300)*(hexFar(u.pos,landTowns[t])>1?.45:1)*(u.arm==='병기'?1.15:1))}
function landStorm(u,t,show,mul=1){
  const T=state.life.towns[t],p=landTowns[t],a=Math.round(gateHurt(u,mul*mild())*1.25),b=Math.min(T.men,Math.round(siegeMen(u,T)*mild()*Math.min(1.3,mul)))
  T.hp=cityHp(t)-a;T.men-=b;T.hot=2;show.push(['gate',u,p,a,b])
  if(T.hp<=0||T.men<120){landTake(u,t,show);return}
  show.push(['hit',null,u,warWound(u,siegeBack(u,t)*mild(),null,1)]);if(!u.men)u.by=T.f
}
function landTake(u,t,show){
  const L=state.life,T=L.towns[t],mine=u.s===myForce(),men=u.men,crew=landCrew(u),own=landMine().some(x=>x===u)||mine&&landMine().some(x=>hexFar(x.pos,u.pos)<5)
  show.push(['word',landTowns[t],`${townName(t)} 함락!`]);wLog(`${forceName(u.s)}이 ${townName(t)}${josa(townName(t),'을','를')} 차지했습니다.`)
  u.men=0;u.gone=1;for(const i of crew){manOf(i).out=0;manOf(i).c=t}
  for(const w of Object.keys(W.fac))if(workFoe(W.fac[w],u.s)&&!W.fac[w].own&&hexFar(+w,landTowns[t])<3)delete W.fac[w]
  seize(t,u.s,men,crew);T.hp=Math.round(cityMax(t)*.35);T.hot=1
  if(crew.includes(lead))state.seat=lifeTowns[t].place
  if(own)landHonour(crew.includes(lead)?130:70,`${townName(t)} 점령`,true)
}
// Merit for deeds on the road and at the walls.
function landHonour(merit,what,city){
  const me=state.life.me
  me.fame.valor+=city?26:9;addMerit(merit);me.wins++;if(city)me.cities++
  {heroes[lead].level=Math.min(99,heroes[lead].level+1);train('guard',12);train('force',10)}
  progress('battle',1);lifeLog(`${what}.`)
  if(typeof toast==='function'&&warUI?.land)toast(`${what} · 공적 +${merit} · 무명 +${city?26:9}`)
}
// ---------- how a regiment decides ----------
function landNear(u,r){const out=[u.pos];for(let i=0,n=0;n<r;n++){const end=out.length;for(;i<end;i++)for(const q of hexNear[out[i]])if(!out.includes(q))out.push(q)}return out}
function landThink(u){
  const L=state.life,show=[],spent=u.men<u.max*.28||u.food<=2||u.mo<14
  let T=L.towns[u.goal]
  if(!T||T.f!==u.s&&!foeSide(T.f,u.s)||spent&&T.f!==u.s){u.goal=L.towns[u.home].f===u.s?u.home:landHomeOf(u.s,u.pos);T=L.towns[u.goal];if(!T)return show}
  const foes=wFoes(u).filter(e=>hexFar(e.pos,u.pos)<13),range=u.moved?new Map([[u.pos,{c:0,from:-1}]]):warReach(u),goal=landTowns[u.goal],hostile=foeSide(T.f,u.s),dist=landDist(goal),here=dist[u.pos],cities=landTowns.flatMap((p,t)=>foeSide(L.towns[t].f,u.s)&&(t===u.goal||L.towns[t].f>=0&&hexFar(p,u.pos)<4)?[t]:[])
  let bestMove=null,plot=null
  if(u.wit>=62&&u.mo>30&&foes.some(e=>hexFar(e.pos,u.pos)<=3)&&maybe(.5))for(const p of landNear(u,3))for(const n of Object.keys(warPlots))if(plotFits(u,p,n)){
    const e=wAt(p),f=workAt(p),seed=f&&(f.k==='화종'||f.k==='화구'),hot=seed?hexNear[p].map(wAt).filter(Boolean).reduce((s,x)=>s+(wHostile(x,u)?42:-60),0):0,o=plotOdds(u,e,n)
    const v=({화계:seed?o*hot:e?o*(W.g[p]==='f'?50:32):0,교란:e?o*33:0,매도:e?o*18:0,위보:e?o*24:0,격려:e?.conf?42:e?.mo<30?30:0,소화:[p,...hexNear[p]].map(wAt).some(x=>x?.s===u.s)?26:0})[n]+roll(0,8)
    if(v>20&&(!plot||v>plot[0]))plot=[v,n,p]
  }
  if(!spent)for(const [p,at] of range){
    if(at.busy&&p!==u.pos||W.fires[p]||W.g[p]==='c')continue
    const away=Math.max(0,dist[p]-here)*(hostile?.7:.2)
    for(const e of foes)if(inReach(u,e.pos,p)){
      const give=warHurt(u,e,1,p),kill=give>=e.men*.94,back=hexFar(p,e.pos)<=warRange(e)?warHurt(e,{...u,pos:p},.5):0,v=60*Math.min(1,give/e.men)+give/60+(kill?38:0)+(e.goal===u.home?10:0)-52*back/u.men+(coverAt(p)-1)*30-away-(landCrew(u).includes(lead)?6:0)
      if(!bestMove||v>bestMove.v)bestMove={v,p,e}
    }
    for(const t of cities){const d=hexFar(p,landTowns[t]);if(d<=Math.max(1,Math.min(2,warRange(u)))){const hit=gateHurt(u)*1.25,v=(t===u.goal?30:12)+45*Math.min(1,hit/Math.max(1,cityHp(t)))-34*siegeBack({...u,pos:p},t)/u.men-at.c*.3;if(!bestMove||v>bestMove.v)bestMove={v,p,t}}}
    for(const [q,f] of Object.entries(W.fac))if(workFoe(f,u.s)&&f.k!=='함정'&&hexFar(p,+q)===1){const v=({궁노대:20,투석대:24,막사:13,성채:9,태고대:14,진:11})[f.k]||4;if(!bestMove||v-away>bestMove.v)bestMove={v:v-away,p,work:+q}}
  }
  if(plot&&(!bestMove||plot[0]>bestMove.v))return warPlot(u,plot[2],plot[1])
  if(bestMove&&bestMove.v>3){
    if(bestMove.p!==u.pos)show.push(...warWalk(u,warPath(range,bestMove.p)));if(!u.men||u.trapped)return show
    if(bestMove.t!==undefined){let mul=1;if(u.arm==='병기'&&hexFar(u.pos,landTowns[bestMove.t])===1&&artReady(u,0)){u.mo-=15;show.push(['cry',u,'파성추']);mul=2}landStorm(u,bestMove.t,show,mul);return show}
    if(bestMove.work!==undefined){if(workAt(bestMove.work))hitWork(u,bestMove.work,show);return show}
    if(bestMove.e.men){const i=warBestArt(u,bestMove.e);if(i&&i[0]>.55&&maybe(u.mo>45?.8:.35))show.push(...warArt(u,bestMove.e,i[1]));else show.push(...warStrike(u,bestMove.e))}
    return show
  }
  if(!u.moved){
    if(!u.cmd&&hostile&&hexFar(u.pos,goal)<5&&forceOf(u.s).gold>600&&maybe(.12)){const k=anyOf(['태고대','진','궁노대','막사']),p=hexNear[u.pos].find(p=>workOk(u,p,k)&&W.g[p]!=='d');if(p!==undefined)return warBuild(u,p,k)}
    let to=u.pos;for(const [p,at] of range)if(!at.busy&&!W.fires[p]&&dist[p]<dist[to]-.01)to=p
    if(to!==u.pos){show.push(...warWalk(u,warPath(range,to)));if(u.men&&u.pos===goal){landEnter(u);show.push(['enter',u])}}
    else if(range.size<4){const wall=hexNear[u.pos].find(p=>solidWork(workAt(p))&&workFoe(workAt(p),u.s));if(wall!==undefined)hitWork(u,wall,show)}
  }
  return show
}
// A garrison that sees the enemy at the gate may ride out to meet them.
function landSorties(){
  const L=state.life
  for(let t=0;t<lifeTowns.length;t++){
    const T=L.towns[t];if(T.f<0||T.men<2600)continue
    if(T.f===myForce()&&(isLord()||t===herePlace()&&!manOf(lead).out))continue
    const near=W.units.filter(u=>u.men>0&&u.goal===t&&foeSide(u.s,T.f)&&hexFar(u.pos,landTowns[t])<=4);if(!near.length)continue
    const ids=menIn(t,T.f).filter(i=>i!==lead&&i!==forceOf(T.f).lord);if(ids.length<2||!maybe(.4))continue
    if(T.men*1.1>near.reduce((n,u)=>n+u.men,0))landLaunch(T.f,t,t,Math.round(T.men*.45),best(ids,3))
  }
}
// The turn of ten days: burning, building, eating, healing.
function landDawn(){
  const show=[],L=state.life;homeOwner();workDawn(show)
  for(const [k,left] of Object.entries(W.fires)){
    const p=+k,u=wAt(p);if(u)show.push(['hit',null,u,warWound(u,u.men*.055,null,5)])
    const f=workAt(p);if(solidWork(f)){f.hp-=130;if(f.hp<=0)delete W.fac[p]}
    if(wetSky()||left<=1){delete W.fires[p];continue}
    W.fires[p]--
    for(let d=0;d<6;d++){const q=hexStep(p,d);if(q<0)continue;const c=W.g[q],gap=Math.min((d-W.wind[0]+6)%6,(W.wind[0]-d+6)%6);if(['화종','화구'].includes(workAt(q)?.k)){if(maybe(.55))burst(q,null,show);continue}if('.fhd'.includes(c)&&!W.fires[q]&&maybe((gap?gap===1?.06:0:.15)*W.wind[1]*(c==='f'?1.7:.7)))W.fires[q]=3}
  }
  for(const u of W.units){if(!u.men)continue;if(!nearWork(u,'막사')&&!nearWork(u,'성채'))u.food--;u.mo=clamp(u.mo+(u.food>0?u.mo<100?4+(uHas(u,'교련')?1:0):0:-16),0,120);if(u.food<=0){u.men=Math.round(u.men*.9);if(u.men<100)u.men=0}if(uHas(u,'의술')&&u.men<u.max)u.men=Math.min(u.max,u.men+Math.round((u.max-u.men)*.06))}
  for(let t=0;t<lifeTowns.length;t++){const T=L.towns[t],max=cityMax(t);cityHp(t);if(T.hot>0)T.hot--;else T.hp=Math.min(max,T.hp+max*.09)
    // Arrows from the wall on whoever camps beneath it.
    if(T.f>=0)for(const u of W.units)if(u.men&&foeSide(u.s,T.f)&&hexFar(u.pos,landTowns[t])===1)show.push(['hit',null,u,warWound(u,40+T.men/70+T.craft*.8,null,1)])}
  for(const [p,f] of Object.entries(W.fac)){f.age=(f.age||0)+1;if(!f.own&&(f.age>(['막사','성채'].includes(f.k)?90:18)||!forceOf(f.s)||!townsOf(f.s).length))delete W.fac[p]}
  W.day++;warSkyTurn();landTidy();landAlarm();return show
}
// Word reaches the hero when the enemy stands before their own city.
function landAlarm(){
  const L=state.life,t=herePlace(),T=L.towns[t];if(manOf(lead).out||myForce()<0||T.f!==myForce()||T.alarm>L.turn)return
  const near=W.units.filter(u=>u.men>0&&u.goal===t&&foeSide(u.s,T.f)&&hexFar(u.pos,landTowns[t])<=2);if(!near.length)return
  T.alarm=L.turn+2;L.queue.push({kind:'siege',t,f:near[0].s})
}
function landReady(){for(const u of W.units){u.moved=u.acted=u.trapped=u.formed=false;u.was=undefined;if(u.conf>0){u.conf--;if(u.conf>0||maybe(.5))u.acted=u.moved=true}if(u.lost){u.lost=0;u.moved=true}}}
// People on the road this month: officers changing cities, grain carts, all purely to be seen.
function landTravellers(before,carts){
  const w=[];for(const i of lifeIds()){const m=manOf(i);if(!m.out&&!before.out[i]&&before.c[i]!==undefined&&before.c[i]!==m.c&&i!==lead)w.push({id:i,path:landWay(before.c[i],m.c)})}
  W.walk=[...w,...carts].filter(x=>x.path.length>1).slice(0,40)
}
const landWays=new Map()
function landWay(a,b){
  const key=a*1000+b;if(landWays.has(key))return landWays.get(key)
  const seen=new Map([[a,null]]),line=[a];for(const x of line)for(const y of lifeNear[x])if(!seen.has(y)){seen.set(y,x);line.push(y)}
  const stops=[];for(let k=b;k!==null&&k!==undefined;k=seen.get(k))stops.unshift(k)
  const path=[landTowns[a]];for(let i=1;i<stops.length;i++){const r=lifeRoads.findIndex(([x,y])=>x===stops[i-1]&&y===stops[i]||y===stops[i-1]&&x===stops[i]),leg=lifeRoads[r][0]===stops[i-1]?landRoads[r]:[...landRoads[r]].reverse();path.push(...leg.slice(1))}
  landWays.set(key,path);return path
}
// One turn with nobody watching. Returns true when a month has gone by.
function landStep(){
  landOn();const order=W.units.slice().sort(()=>Math.random()-.5)
  for(const u of order)if(u.men>0&&!u.acted){landThink(u);u.acted=u.moved=true;landTidy()}
  landSorties();landDawn();landReady()
  return landCalendar()
}
function landCalendar(){
  if(++W.decade<3)return false
  W.decade=0;const before={c:{},out:{}};for(const i of lifeIds()){before.c[i]=manOf(i).c;before.out[i]=manOf(i).out}
  state.life.carts=[];passMonth();landOn();landTravellers(before,state.life.carts);delete state.life.carts;landTidy();return true
}
