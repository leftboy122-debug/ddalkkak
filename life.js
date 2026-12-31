// The world of 장수제: forces, cities and 150 officers who work, march and change sides every month,
// whether or not the player is looking. No screens here; lifeui.js draws everything.
const customId=300
const lifeNow=()=>state?.life
const inLife=()=>!!state?.life
const lifeKey='chronicle.life'
const roll=(a,b)=>a+Math.random()*(b-a),maybe=p=>Math.random()<p,anyOf=l=>l[Math.floor(Math.random()*l.length)]
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const J=(id,a,b)=>heroes[id].name+josa(heroes[id].name,a,b)
const townName=t=>lifeTowns[t].name
// ---------- people ----------
const manOf=id=>state.life.men[id]
const lifeIds=()=>Object.keys(state.life.men).map(Number)
const menIn=(t,f)=>lifeIds().filter(i=>manOf(i).c===t&&!manOf(i).out&&(f===undefined||manOf(i).f===f))
const menOf=f=>f<0?[]:lifeIds().filter(i=>manOf(i).f===f)
const herePlace=()=>manOf(lead).c
const hereTown=()=>state.life.towns[herePlace()]
const myForce=()=>manOf(lead).f
const forceOf=f=>state.life.forces[f]
const forceName=f=>f<0?'주인 없음':forceOf(f).title||heroes[forceOf(f).lord].name+'군'
const townsOf=f=>state.life.towns.flatMap((t,i)=>t.f===f?[i]:[])
function st(id,key){
  if(key==='force'||key==='guard')return heroes[id][key]
  const base=id===customId?state.life.me.base:state.life.extra?.[id]?.base||lifeStats[defaults[id].name]
  return Math.min(100,(state.life.edit?.[id]?.[key]??base[{wit:0,rule:1,charm:2}[key]])+(id===lead?state.life.me.plus[key]||0:0))
}
const manRank=id=>lifeMerit.findLastIndex(n=>manOf(id).m>=n)
const manHash=(id,n)=>((id+3)*7919+n*104729>>>3)%997
const artNames=Object.keys(lifeArts)
function artsOf(id){
  if(id===lead)return state.life.me.arts
  if(id===customId)return []
  if(state.life.edit?.[id]?.arts)return state.life.edit[id].arts
  if(state.life.extra?.[id])return state.life.extra[id].arts
  // Everyone else is born to one or two talents that suit their best sides.
  const fit=artNames.map((a,i)=>[a,st(id,lifeArts[a][1])+manHash(id,i)%22]).sort((x,y)=>y[1]-x[1])
  return [fit[0][0],...(fit[1][1]>98?[fit[1][0]]:[])]
}
const hasArt=(id,a)=>artsOf(id).includes(a)
function statusOf(id){
  const m=manOf(id)
  if(m.f<0)return '재야'
  const f=forceOf(m.f)
  if(f.lord===id)return townsOf(m.f).length?'군주':'두령'
  if(!townsOf(m.f).length)return '동지'
  if(f.marshal===id)return '도독'
  if(state.life.towns[m.c]?.gov===id&&state.life.towns[m.c].f===m.f)return '태수'
  return f.advisor===id?'군사':'일반'
}
const isLord=()=>['군주','두령'].includes(statusOf(lead))
const commands=t=>{const s=statusOf(lead);return state.life.towns[t].f===myForce()&&myForce()>=0&&(s==='군주'||s==='도독'||s==='태수'&&t===herePlace())}
const bloodlines=['유비 유선 유봉','손견 손책 손권 손상향 손정 손환','조조 조비 조식 조창 조예 조인 조홍 조휴 조진','사마의 사마사 사마소','관우 관흥 관평 관색 관은병','장비 장포','하후돈 하후연 하후씨','제갈량 제갈근 제갈각','마등 마초 마대','원소 원술','장각 장보 장량','공손찬 공손범','여포 여령기','조운 조통','육손 육항','태사자 태사향','미축 미방 미부인','대교 소교','순욱 순유','유표 유기','마량 마속'].map(l=>l.split(' '))
const sameBlood=(a,b)=>bloodlines.some(l=>l.includes(defaults[a]?.name)&&l.includes(defaults[b]?.name))
// How easily two people warm to each other, 0.6 to 1.5.
function harmony(a,b){
  if(sameBlood(a,b))return 1.5
  return .6+((a*31+b*31+a*b*7)%61)/100+(factions[a]&&factions[a]===factions[b]?.25:0)
}
function warm(id,n){
  if(id===lead)return 0
  const k=n>0?harmony(lead,id)*(hasArt(lead,'명사')?1.5:1)*(.75+st(lead,'charm')/200):1,gain=Math.round(n*k)
  befriend(id,gain);return gain
}
const fameOf=()=>{const f=state.life.me.fame;return f.valor+f.letters+f.virtue}
const fameTitle=()=>{const f=state.life.me.fame,n=fameOf();if(f.villain>150&&f.villain>n/2)return '간웅';return n<60?'무명':n<200?'향리의 이름':n<450?'군현의 이름':n<900?'천하의 이름':'역사에 남을 이름'}
const heroKind=()=>{const f=state.life.me.fame,top=['valor','letters','virtue'].sort((a,b)=>f[b]-f[a])[0];return {valor:'무명',letters:'문명',virtue:'덕망'}[top]}
function addMerit(n){const was=manRank(lead);manOf(lead).m=Math.max(0,manOf(lead).m+Math.round(n));const now=manRank(lead);if(now>was)state.life.queue.push({kind:'rank',rank:now})}
const maxAp=()=>6+(manRank(lead)>=4?1:0)+(manRank(lead)>=7?1:0)+(isLord()?1:0)
function train(key,n){
  const me=state.life.me,now=st(lead,key)
  me.xp[key]=(me.xp[key]||0)+n*(now>95?.4:now>85?.65:1)
  let up=0
  while(me.xp[key]>=40&&st(lead,key)<100){me.xp[key]-=40;up++;if(key==='force'||key==='guard')heroes[lead][key]++;else me.plus[key]=(me.plus[key]||0)+1}
  return up
}
// ---------- the world begins ----------
function readEra(key){
  const e=lifeEras[key],forces=e.forces.trim().split('\n').map(l=>{const [lord,towns,men='']=l.split('|');const seat={};return {lord,towns:towns.split(' ').map(lifeTown),men:men.split(' ').filter(Boolean).map(w=>{const [n,at]=w.split('@');if(at)seat[n]=lifeTown(at);return n}),seat}})
  const group=(text,skip=0)=>(text||'').split(',').filter(Boolean).map(g=>{const w=g.split(' ');return {year:skip?+w[0]:0,town:lifeTown(w[skip]),men:w.slice(skip+1)}})
  const free=group(e.free),later=group(e.later,1)
  if(e.all){
    const known=new Set(forces.flatMap(f=>[f.lord,...f.men]))
    for(const id of officerIds){const n=defaults[id].name;if(!known.has(n))free.push({town:nearestTown(meetingPlaces[n]??cityId('낙양')),men:[n]})}
  }
  if(e.auto)eraFill(e,forces,free,later)
  return {...e,forces,free,later}
}
const nearestTown=place=>lifeTowns.slice(0,OLD_TOWNS).map((t,i)=>[i,distanceXY(places[t.place],places[place])]).sort((a,b)=>a[1]-b[1])[0][0]
const eraMen=key=>{const e=readEra(key),out=new Map();for(const f of e.forces){out.set(rosterId(f.lord),{f:f.lord,lord:true});for(const n of f.men)out.set(rosterId(n),{f:f.lord})}for(const g of e.free)for(const n of g.men)out.set(rosterId(n),{f:null,town:g.town});return out}
const treasured={관우:7,장비:8,여포:9,조조:14,제갈량:13,황충:52,유비:1,조운:21,손견:11,장각:4,화타:19,정보:24,전위:25,서황:26,기령:27}
function beginLife(era,id,custom){
  const e=readEra(era)
  stopScene?.();$('#panel').open&&$('#panel').close()
  lead=id;mode='fiction'
  state={life:{v:1,era,hero:id,turn:0,later:e.later.map(g=>({year:g.year,town:g.town,men:g.men.map(rosterId)})),forces:[],towns:[],men:{},queue:[],news:[],log:[],fight:null,
      me:{ap:6,fame:{valor:0,letters:0,virtue:0,villain:0},xp:{},plus:{},arts:[],gifts:{명주:1},task:null,wins:0,duels:0,debates:0,errands:0,cities:0,seen:[],band:0,...(custom?{base:custom.base,look:custom.look,woman:custom.woman}:{})}},
    gold:500,rice:0,reserve:0,year:e.year,month:3,chapter:0,seat:lifeTowns[0].place,records:[],treasures:[0],owned:[],deployed:[id],allies:[id],upgrades:{},sworn:[],spouses:[],intro:true,view:'life'}
  keepsWake();clearCustom()
  if(custom)dressCustom(custom.look,custom.name)
  loadOfficers()
  if(custom)Object.assign(heroes[customId],{name:custom.name,role:custom.role,force:custom.force,guard:custom.guard})
  const L=state.life
  L.towns=lifeTowns.map(t=>({f:-1,gov:null,men:900*t.size,drill:25,farm:Math.round(roll(20,45)),trade:Math.round(roll(20,45)),craft:Math.round(roll(10,30)),order:Math.round(roll(45,70)),wall:15+t.size*12}))
  e.forces.forEach((f,k)=>{
    const lord=rosterId(f.lord)
    L.forces.push({lord,color:lifeColors[k%lifeColors.length],gold:900+f.towns.length*350,rice:2500+f.towns.length*1200,pact:{},advisor:null,marshal:null})
    f.towns.forEach((t,i)=>Object.assign(L.towns[t],{f:k,men:(2600+(i?0:2200))*lifeTowns[t].size**.6|0,drill:45}))
    L.men[lord]={c:f.towns[0],f:k,m:3000,l:100}
    f.men.map(rosterId).forEach((i,n)=>{const best=Math.max(st(i,'force'),st(i,'guard'),st(i,'wit'));L.men[i]={c:f.seat[f.men[n]]??f.towns[n%f.towns.length],f:k,m:Math.max(0,(best-70)*45),l:Math.round(roll(66,96))}})
  })
  for(const [n,k] of Object.entries(e.strong||{}))L.towns[lifeTown(n)].men=Math.round(L.towns[lifeTown(n)].men*k)
  for(const p of e.pacts||[]){const [a,b,n]=p.split(' '),x=e.forces.findIndex(f=>f.lord===a),y=e.forces.findIndex(f=>f.lord===b);L.forces[x].pact[y]=L.forces[y].pact[x]=+n}
  for(const g of e.free)for(const n of g.men)L.men[rosterId(n)]={c:g.town,f:-1,m:0,l:0}
  if(custom)L.men[customId]={c:custom.town,f:-1,m:0,l:0}
  for(const i of lifeIds())heroes[i].level=clamp(5+Math.round((heroes[i].force+heroes[i].guard-125)/11),3,12)
  for(const [n,r] of Object.entries(treasured)){const i=rosterId(n);if(L.men[i]){heroes[i].relic=r}}
  if(heroes[lead].relic)state.treasures.push(heroes[lead].relic)
  if(custom)heroes[customId].level=5
  L.me.arts=custom?[custom.art]:bornArts(id)
  L.forces.forEach((_,f)=>appoint(f))
  // A player who starts as an ordinary officer earns everything from the first rung.
  if(!isLord())manOf(lead).m=Math.min(manOf(lead).m,200)
  for(const [a,b] of [[0,1],[0,2],[1,2]])if(lead===a||lead===b){const o=lead===a?b:a;if(L.men[o]){state.sworn.push(o);state.bond[o]=85}}
  for(const i of lifeIds())if(i!==lead){const m=manOf(i);if(sameBlood(i,lead))state.bond[i]=Math.max(state.bond[i]||0,65);else if(m.f>=0&&m.f===myForce())state.bond[i]=Math.max(state.bond[i]||0,Math.round(8+harmony(lead,i)*16))}
  if(isLord())state.gold=900
  L.me.ap=maxAp()
  lifeLog(`${state.year}년 봄, ${townName(herePlace())}에서 ${J(lead,'의','의')} 이야기가 시작되다. 신분은 ${statusOf(lead)}.`)
  L.queue.push({kind:'start'})
  store()
}
const bornArts=id=>{const keep=lead;lead=-1;const a=artsOf(id);lead=keep;return a}
// A custom officer borrows a face and a body from the gallery.
function dressCustom(look,name,id=customId){defaults[id]={name:name||'신장수',role:'창병',level:5,hp:90,force:70,guard:70,move:3};art[id]=art[look];factions[id]='재야'}
// Invented officers belong to one save only, so the gallery is cleared before another is opened.
function clearCustom(){if(defaults.length>customId)defaults.length=customId}
function wakeLife(){keepsWake();clearCustom();if(lead===customId)dressCustom(state.life.me.look,state.heroes?.[customId]?.name);for(const [id,x] of Object.entries(state.life.extra||{}))dressCustom(x.look,state.heroes?.[id]?.name,+id)}
const lifeLog=text=>{state.life.log.push({y:state.year,m:state.month,text});if(state.life.log.length>220)state.life.log.splice(1,1)}
const news=(text,big)=>state.life.news.push({text,big:!!big})
// ---------- posts ----------
const worth=i=>st(i,'guard')*1.2+st(i,'force')*.6+st(i,'wit')*.6+st(i,'rule')*.4
function appoint(f){
  const F=forceOf(f),mine=menOf(f);if(!mine.includes(F.lord))return
  const hand=f===myForce()&&isLord()
  if(!mine.includes(F.advisor)||F.advisor===F.lord)F.advisor=hand?null:mine.filter(i=>i!==F.lord&&(i!==lead||manRank(i)>=3)).sort((a,b)=>st(b,'wit')-st(a,'wit'))[0]??null
  if(!mine.includes(F.marshal))F.marshal=null
  for(const t of townsOf(f)){
    const T=state.life.towns[t],here=menIn(t,f)
    if(here.includes(F.lord))T.gov=F.lord
    else if(!here.includes(T.gov)||T.gov===F.lord)T.gov=here.filter(i=>i!==lead||manRank(i)>=2).sort((a,b)=>worth(b)-worth(a))[0]??null
  }
}
// ---------- work ----------
function workGain(id,key,hard=1){
  const [,stat]=lifeWorks[key],skill=st(id,stat)*(hasArt(id,lifeWorkArt[key])?1.4:1)
  return skill*roll(.85,1.15)*hard
}
function doWork(id,t,key,hard=1){
  const T=state.life.towns[t],p=workGain(id,key,hard)
  if(key==='levy'){const cap=lifeTowns[t].size*11000,n=Math.round(Math.max(0,Math.min(cap-T.men,p*9*(.5+T.order/130))));T.men+=n;T.order=Math.max(0,T.order-1.5*hard);T.drill=Math.max(5,T.drill-1.5*hard);return n}
  const k=key==='farm'?'farm':key,gain=Math.max(.2,p/11*(1-T[k]/125));T[k]=clamp(T[k]+gain,0,100);return Math.round(gain*10)/10
}
const townIncome=(T,t)=>({gold:lifeTowns[t].size*(34+T.trade*1.5)*(.5+T.order/200),rice:lifeTowns[t].size*(150+T.farm*7)*(.5+T.order/200)-T.men/14})
// ---------- war ----------
const best=(ids,n)=>ids.slice().sort((a,b)=>worth(b)-worth(a)).slice(0,n)
function might(men,ids,T,defend){
  const skill=best(ids,5).reduce((s,i)=>s+st(i,'force')+st(i,'guard')+st(i,'wit')*.6,0)
  return men*(1+skill/900)*(.8+T.drill/250+T.craft/600)*(defend?1+T.wall/130:1)
}
const atPeace=(a,b)=>a>=0&&b>=0&&(a===b||(forceOf(a).pact[b]||0)>0)
const canMarch=(from,to)=>lifeNear[from].includes(to)&&!atPeace(state.life.towns[from].f,state.life.towns[to].f)&&state.life.towns[from].f!==state.life.towns[to].f
function clash(from,to,men,ids){
  const A=state.life.towns[from],B=state.life.towns[to],r=might(men,ids,A)/Math.max(1,might(B.men,menIn(to,B.f),B,true))
  return {odds:r*r/(1+r*r),ratio:r}
}
// Settle a battle by the book. Troops have already been counted out of the city they left.
function settle(from,to,men,ids,win,lossA,lossB,f=state.life.towns[from].f){
  const L=state.life,A=L.towns[from],B=L.towns[to],old=B.f
  const back=Math.round(men*(1-lossA))
  if(!win){B.men=Math.max(200,Math.round(B.men*(1-lossB)));B.wall=Math.max(0,B.wall-6);if(from!==to&&A.f===f)A.men+=back;else L.me.band=back
    news(`${forceName(old)}이 ${townName(to)}에서 ${forceName(f)}을 물리쳤습니다.`);return}
  seize(to,f,back,ids)
}
function seize(t,f,men,ids){
  const L=state.life,T=L.towns[t],old=T.f,losers=old>=0?menIn(t,old):[]
  T.f=f;T.men=Math.max(300,men);T.drill=Math.max(20,T.drill-10);T.order=Math.max(15,T.order-18);T.wall=Math.max(5,T.wall-15);T.gov=null
  for(const i of ids)manOf(i).c=t
  news(old<0?`${forceName(f)}이 주인 없던 ${townName(t)}에 들어갔습니다.`:`${forceName(f)}이 ${forceName(old)}의 ${townName(t)}${josa(townName(t),'을','를')} 빼앗았습니다.`,true)
  if(old>=0){
    const refuge=lifeNear[t].filter(n=>L.towns[n].f===old),keep=townsOf(old)
    for(const i of losers){
      const m=manOf(i),lord=forceOf(old).lord===i
      if(keep.length&&(lord||maybe(.68)||refuge.length&&maybe(.5)))m.c=anyOf(refuge.length?refuge:keep)
      else if(i===lead)L.queue.push({kind:'captive',f})
      else if(lord)continue
      else captive(i,f)
    }
    if(!keep.length)ruin(old,f)
  }
  appoint(f);if(old>=0&&townsOf(old).length)appoint(old)
  checkUnity()
}
function captive(i,f){
  const m=manOf(i),lord=m.f>=0?forceOf(m.f).lord:null
  const stays=(lord===lead?bondOf(i)>=60:m.l>90)||lord!==null&&sameBlood(i,lord)
  if(!stays&&maybe(.62)){m.f=f;m.l=Math.round(roll(52,76));m.m=Math.round(m.m*.8);news(`${J(i,'이','가')} ${forceName(f)}에 몸을 맡겼습니다.`)}
  else{m.f=-1;m.l=0}
}
function ruin(f,by){
  const lord=forceOf(f).lord,left=menOf(f)
  landDisband(f)
  news(`${heroes[lord].name}의 세력이 무너졌습니다.`,true)
  lifeLog(`${forceName(f)}, ${by>=0?forceName(by)+'에게 ':''}무너지다.`)
  for(const i of left){
    if(i===lead){manOf(i).f=-1;if(lord===lead)state.life.queue.push({kind:'fallen'});else if(!state.life.queue.some(q=>q.kind==='captive'))state.life.queue.push({kind:'masterless',name:heroes[lord].name})}
    else if(i===lord){manOf(i).f=-1;manOf(i).l=0}
    else if(by>=0)captive(i,by);else manOf(i).f=-1
  }
  state.life.me.task=myForce()<0?null:state.life.me.task
}
function checkUnity(){
  const L=state.life,own=new Set(L.towns.map(t=>t.f))
  if(own.size===1&&!own.has(-1)&&!L.united){L.united=true;L.queue.push({kind:'unity',f:[...own][0]})}
}
function autoBattle(from,to,men,ids){
  const {odds,ratio}=clash(from,to,men,ids),win=maybe(odds)
  settle(from,to,men,ids,win,win?clamp(.32/ratio,.05,.5):clamp(.55,.3,.7),win?.7:clamp(.3*ratio,.08,.5))
  return win
}
// ---------- rivals think ----------
function forceTurn(f){
  const L=state.life,F=forceOf(f),own=townsOf(f);if(!own.length)return
  const mine=f===myForce(),handled=mine&&isLord()
  for(const t of own){const T=L.towns[t],inc=townIncome(T,t);F.gold+=inc.gold;F.rice+=inc.rice}
  F.gold-=menOf(f).length*9
  if(F.rice<0){for(const t of own)L.towns[t].men=Math.round(L.towns[t].men*.93);F.rice=0;if(mine)news('군량이 바닥나 병사들이 흩어지고 있습니다.',true)}
  F.gold=Math.max(0,F.gold)
  const front=t=>lifeNear[t].some(n=>L.towns[n].f!==f&&!atPeace(f,L.towns[n].f))
  for(const i of menOf(f)){
    if(i===lead||manOf(i).out)continue
    const t=manOf(i).c,T=L.towns[t];if(T.f!==f)continue
    const wants=[['levy',front(t)?(F.rice>800&&F.gold>150?68-T.men/lifeTowns[t].size/110:0):8],['drill',front(t)?70-T.drill:25-T.drill],['order',78-T.order],['farm',62-T.farm],['trade',64-T.trade],['craft',40-T.craft],['wall',front(t)?55-T.wall:20-T.wall]]
      .map(([k,n])=>[k,n+(st(i,lifeWorks[k][1])-60)*.7+roll(0,14)]).sort((a,b)=>b[1]-a[1])
    const k=wants[0][0];if(k==='levy')F.gold-=40
    doWork(i,t,k,.42)
  }
  if(handled)return
  // Empty towns and long fronts draw officers from the quiet interior.
  if(maybe(.5)){
    const bare=own.filter(t=>front(t)&&menIn(t,f).length<2),rich=own.filter(t=>menIn(t,f).length>3||!front(t)&&menIn(t,f).length>1)
    if(bare.length&&rich.length){const i=menIn(anyOf(rich),f).filter(i=>i!==lead&&i!==F.lord)[0];if(i!==undefined)manOf(i).c=anyOf(bare)}
  }
  for(const t of own)if(!front(t)&&L.towns[t].men>2500){const to=lifeNear[t].filter(n=>L.towns[n].f===f).sort((a,b)=>front(b)-front(a))[0];if(to!==undefined){const n=Math.round((L.towns[t].men-1500)*.5);L.towns[t].men-=n;L.towns[to].men+=n;L.carts?.push({men:n,f,path:landWay(t,to)})}}
  recruitNearby(f)
  appoint(f)
  if(L.turn<2||F.rice<500||!maybe(.36)||(L.land?.units||[]).filter(u=>u.s===f&&u.men>0).length>1+own.length)return
  const raids=[]
  for(const from of own){
    const ids=menIn(from,f).filter(i=>i!==lead);if(!ids.length)continue
    for(const to of lifeNear[from])if(canMarch(from,to)&&(L.towns[to].f>=0||maybe(.22))&&!(L.turn<(lifeTowns[to].keep?.calm||0))){
      const men=Math.round(L.towns[from].men*.68);if(men<1200)continue
      const {ratio}=clash(from,to,men,ids);if(ratio>(L.towns[to].f<0?1:1.18))raids.push({from,to,men,ratio:ratio*(L.towns[to].f<0?1.2:1)})
    }
  }
  if(!raids.length)return
  const r=raids.sort((a,b)=>b.ratio-a.ratio)[0],ids=best(menIn(r.from,f).filter(i=>i!==lead),8)
  F.rice-=r.men/12
  if(mine&&r.from===herePlace()&&!manOf(lead).out){L.queue.push({kind:'summon',from:r.from,to:r.to,men:r.men,ids});return}
  landLaunch(f,r.from,r.to,r.men,ids)
}
function recruitNearby(f){
  const F=forceOf(f)
  for(const t of townsOf(f))for(const i of menIn(t,-1))if(i!==lead&&bondOf(i)<70&&maybe(.02+st(F.lord,'charm')/2600)){Object.assign(manOf(i),{f,l:Math.round(roll(62,88)),m:Math.max(0,(Math.max(st(i,'force'),st(i,'wit'),st(i,'guard'))-72)*35)});news(`${J(i,'이','가')} ${forceName(f)}에 출사했습니다.`);return}
}
// ---------- a month passes ----------
function passMonth(){
  const L=state.life,me=L.me
  L.news=[];L.turn++
  if(++state.month>12){state.month=1;state.year++;for(const i of lifeIds())if(i!==lead&&maybe(.7))heroes[i].level=Math.min(60,heroes[i].level+1)}
  const arrive=L.later.filter(g=>g.year<=state.year)
  L.later=L.later.filter(g=>g.year>state.year)
  for(const g of arrive){for(const i of g.men)if(!L.men[i])L.men[i]={c:g.town,f:-1,m:0,l:0};if(g.men.length)news(`${townName(g.town)}에 ${g.men.slice(0,3).map(i=>heroes[i].name).join(' · ')}${g.men.length>3?` 등 ${g.men.length}명`:''}의 이름이 들리기 시작했습니다.`)}
  for(const F of L.forces)for(const k of Object.keys(F.pact))if(--F.pact[k]<=0){delete F.pact[k]}
  const order=L.forces.map((_,i)=>i).sort(()=>Math.random()-.5)
  for(const f of order)forceTurn(f)
  for(const T of L.towns){if(T.f<0)T.men=Math.min(3500,T.men+40);T.order=clamp(T.order+(T.order<55?.8:-.3),0,100)}
  homeMonth()
  // Wanderers wander; the discontented slip away.
  for(const i of lifeIds())if(i!==lead){
    const m=manOf(i)
    if(m.out)continue
    if(m.f<0&&maybe(.1))m.c=anyOf(lifeNear[m.c])
    else if(m.f>=0&&forceOf(m.f).lord!==i&&(m.l<38&&maybe(.1)||maybe(.0016))){news(`${J(i,'이','가')} ${forceName(m.f)}을 떠났습니다.`);m.f=-1}
    if(m.f>=0&&m.f===myForce()&&isLord())m.l=clamp(m.l+(m.l<60?-.2:0)+(bondOf(i)>50?.6:0),0,100)
    if(bondOf(i)>0&&!isKin(i)&&bondOf(i)<45&&maybe(.2))state.bond[i]--
  }
  if(myForce()>=0&&!isLord())state.gold+=30+manRank(lead)*28+(['태수','도독','군사'].includes(statusOf(lead))?70:0)
  if(isLord()&&townsOf(myForce()).length)state.gold+=80+townsOf(myForce()).length*12
  me.ap=maxAp();me.talked=[];me.proposed=false;me.stock=null;me.errandsOpen=null
  if(me.task&&L.turn>=me.task.due){L.queue.push({kind:'task',done:false,task:me.task});me.task=null;addMerit(-20)}
  if(me.errand&&L.turn>=me.errand.due){news(`맡았던 의뢰 ‘${lifeErrands[me.errand.kind][0]}’의 기한이 지났습니다.`);me.fame.virtue=Math.max(0,me.fame.virtue-8);me.errand=null}
  if(state.month%3===1&&myForce()>=0&&townsOf(myForce()).length)L.queue.push({kind:'council'})
  if(maybe(.36)){
    const pool=lifeEvents.filter(e=>!me.seen.slice(-7).includes(e.id)&&(!e.vassal||myForce()>=0&&!isLord())&&(!e.fame||fameOf()>=e.fame))
    if(pool.length){const e=anyOf(pool);me.seen.push(e.id);L.queue.push({kind:'event',id:e.id})}
  }else if(maybe(.3)){
    const pals=menIn(herePlace()).filter(i=>i!==lead&&bondOf(i)>=35);if(pals.length)L.queue.push({kind:'caller',id:anyOf(pals)})
  }
  checkUnity()
  state.savedAt=Date.now()
}
// Effects written as "gold+100 valor+10 wit": a bare stat name trains it.
function lifeEffect(text){
  const L=state.life,me=L.me,out=[]
  for(const w of text.split(' ').filter(Boolean)){
    const [,k,n]=w.match(/^([a-z]+)([+-]\d+)?$/),v=+(n||0)
    if(k==='gold'){const d=Math.max(-state.gold,v);state.gold+=d;out.push(`금 ${d>0?'+':'−'}${Math.abs(d)}`)}
    else if(k in me.fame){me.fame[k]=Math.max(0,me.fame[k]+v);out.push(`${{valor:'무명',letters:'문명',virtue:'덕망',villain:'악명'}[k]} ${v>0?'+':'−'}${Math.abs(v)}`)}
    else if(k==='merit'){if(myForce()>=0){addMerit(v);out.push(`공적 +${v}`)}}
    else if(k==='rest'){me.ap+=v;out.push(`행동력 +${v}`)}
    else{const up=train(k,16);out.push(up?`${lifeStat[k]} +${up}`:`${lifeStat[k]} 경험`)}
  }
  return out.join(' · ')
}
// ---------- choices the player makes ----------
function routeTo(t){
  const seen=new Map([[herePlace(),null]]),line=[herePlace()]
  for(const a of line)for(const b of lifeNear[a])if(!seen.has(b)){seen.set(b,a);line.push(b)}
  const path=[];for(let k=t;k!==herePlace();k=seen.get(k))path.unshift(k)
  return path
}
const travelCost=t=>{const n=routeTo(t).length;return hasArt(lead,'건각')?Math.max(0,n-1):n}
function travel(t){
  state.life.me.ap-=travelCost(t);manOf(lead).c=t
  state.seat=lifeTowns[t].place
  if(isLord()&&!townsOf(myForce()).length)for(const i of menOf(myForce()))manOf(i).c=t
  const e=state.life.me.errand
  if(e&&e.to===t)finishErrand(true)
  if(myForce()>=0)appoint(myForce())
}
function finishErrand(win){
  const me=state.life.me,e=me.errand;if(!e)return
  me.errand=null
  if(win){me.errands++;const kind=lifeErrands[e.kind][1];const note=lifeEffect(`gold+${e.pay} ${kind==='force'||kind==='guard'?'valor+22':'letters+20'} virtue+8 ${kind}`);state.life.queue.push({kind:'note',title:'의뢰 완수',text:`${lifeErrands[e.kind][0]}을 마쳤습니다.`,gain:note})}
  else state.life.queue.push({kind:'note',title:'의뢰 실패',text:'이번 일은 뜻대로 되지 않았습니다.',gain:lifeEffect('virtue-4')})
}
function progress(kind,n){
  const me=state.life.me,t=me.task;if(!t||t.kind!==kind)return
  t.got+=n
  if(t.got>=t.goal){me.task=null;state.life.queue.push({kind:'task',done:true,task:t});const pay=t.bold?1.6:1;addMerit(t.merit*pay);state.gold+=Math.round(t.pay*pay)}
}
function serve(f){Object.assign(manOf(lead),{f,l:80,m:Math.min(500,Math.round(fameOf()*.6)+manOf(lead).m)});state.life.me.task=null;appoint(f);lifeLog(`${forceName(f)}에 출사하다.`)}
function resign(){const f=myForce(),n=forceName(f);manOf(lead).f=-1;manOf(lead).m=Math.round(manOf(lead).m*.5);state.life.me.task=null;const F=forceOf(f);if(F.marshal===lead)F.marshal=null;appoint(f);warm(F.lord,-15);lifeLog(`${n}을 떠나 재야로 돌아가다.`)}
function raise(townToo,followers){
  const L=state.life,used=new Set(L.forces.filter((_,i)=>townsOf(i).length).map(f=>f.color)),color=lifeColors.find(c=>!used.has(c))||lifeColors[0]
  L.forces.push({lord:lead,color,gold:400+Math.round(state.gold*.4),rice:2500,pact:{},advisor:null,marshal:null})
  const f=L.forces.length-1;state.gold=Math.round(state.gold*.6)
  Object.assign(manOf(lead),{f,m:Math.max(manOf(lead).m,1700)});L.me.task=null
  for(const i of followers)Object.assign(manOf(i),{f,l:Math.max(75,bondOf(i)),c:herePlace()})
  if(townToo){const T=hereTown(),old=T.f;T.f=f;T.gov=lead;if(old>=0){if(!townsOf(old).length)ruin(old,-1);else for(const i of menIn(herePlace(),old))manOf(i).c=anyOf(townsOf(old))}}
  else L.me.band=1500+followers.length*400
  appoint(f);checkUnity();return f
}
const comrades=()=>menIn(herePlace()).filter(i=>i!==lead&&(isKin(i)||bondOf(i)>=65)&&!L_isLord(i)&&(manOf(i).f<0||manOf(i).f===myForce()))
const L_isLord=i=>manOf(i).f>=0&&forceOf(manOf(i).f).lord===i
function hireOdds(i){
  const m=manOf(i),base=st(lead,'charm')/220+bondOf(i)/130+(hasArt(lead,'귀모')?.15:0)+Math.min(.15,fameOf()/3000)
  if(L_isLord(i))return 0
  return clamp(m.f<0?base:base-m.l/110,.02,.95)
}
function hire(i){Object.assign(manOf(i),{f:myForce(),l:Math.round(clamp(58+bondOf(i)/3,55,95)),m:Math.round(manOf(i).m*.7+150),c:herePlace()});appoint(myForce());progress('recruit',1)}
// ---------- the field of battle ----------
function lifePower(){const F=state.life.fight;return clamp(Math.round(state.life.turn/14)+3,3,12)+(F?.elite||0)}
const lifeFightTitle=()=>{const F=state.life.fight;return F.defend?`${townName(F.to)} 수성전`:`${townName(F.to)} 공략전`}
const lifeDefending=()=>sortie==='life'&&!!state.life?.fight?.defend
// F: from,to,men (attackers), ids (our officers besides the hero), foes, defend, chief
function openFight(F,plan){
  state.life.fight=F
  sortie='life';strategy=plan;selected=lifeTowns[F.to].place;worldFoe=null
  closeWar()
  $('#panel').open&&$('#panel').close()
  state.life.war=newWar(F,plan);warReady(0);warReady(1)
  openWar()
}
// Turn the stock battle line into the people who are really there.
function lifeLine(){
  if(sortie!=='life')return
  const L=state.life,F=L.fight,T=L.towns,ourMen=F.defend?T[F.to].men:F.men,theirMen=F.defend?F.men:T[F.to].men
  const push=clamp(Math.sqrt(theirMen/Math.max(300,ourMen)),.62,1.45),foes=best(F.foes,9)
  const army=units.filter(u=>u.enemy),need=clamp(Math.max(foes.length,theirMen>6000?7:5),4,9)
  while(units.filter(u=>u.enemy).length>need)units.splice(units.findLastIndex(u=>u.enemy&&!u.boss),1)
  army.slice(0,need).forEach((u,k)=>{
    const id=foes[k]
    if(id!==undefined){const h=heroes[id],a=calculated(h);Object.assign(u,{name:h.name,id,role:h.role,named:true,attack:a.attack,defense:a.defense-3,move:h.role==='기병'?7:5,hp:a.max+(u.boss?30:6),level:h.level,force:h.force,guard:h.guard})}
    else if(u.boss)Object.assign(u,{name:'수비대장',id:20})
    u.hp=u.max=Math.round(u.hp*push+(F.defend?0:T[F.to].wall/8))
    u.defense+=Math.round((F.defend?T[F.from].drill:T[F.to].drill)/30)
  })
  // Without enough named officers, sergeants fill the line.
  const mates=units.filter(u=>!u.enemy),spare=5-mates.length
  if(spare>0){
    const cells=formationCells(5),taken=new Set(units.map(u=>u.pos)),free=cells.filter(p=>!taken.has(p)),at=mates.length
    ;['창병','궁병','방패병','창병'].slice(0,spare).forEach((role,k)=>{
      const h={name:role==='궁병'?'궁수대':role==='창병'?'창대':'방패대',role,level:heroes[lead].level-1,hp:78,force:70,guard:68,move:3,relic:0},a=calculated(h)
      units.splice(at+k,0,{...h,...a,id:207,enemy:false,move:6,mp:1,maxMp:1,hp:a.max,pos:free[k]})
    })
  }
  const arts=artsOf(lead),ours=units.filter(u=>!u.enemy),lack=clamp(Math.sqrt(ourMen/Math.max(300,theirMen)),.8,1.25)
  for(const u of ours){
    u.max=Math.round(u.max*lack)+(arts.includes('의술')?25:0);u.hp=u.max
    if(arts.includes('교련'))u.defense+=5
    if(arts.includes('맹공'))u.attack+=u===units[0]?8:3
    if(arts.includes('철벽'))u.defense+=u===units[0]?8:3
    if(arts.includes('신행'))u.move++
    u.attack+=Math.round((F.defend?T[F.to]:F.band?{craft:20}:T[F.from]).craft/20)
  }
}
// Battles saved on the older square field still end here.
function lifeResult(win){
  const L=state.life,F=L.fight,me=L.me,left=e=>{const g=units.filter(u=>u.enemy===e);return g.reduce((s,u)=>s+Math.max(0,u.hp),0)/Math.max(1,g.reduce((s,u)=>s+u.max,0))}
  const ours=left(false),slain=wonDuel;L.fight=null;state.view='life'
  if(slain)me.duels++
  finishFight(F,win,1-ours,slain)
}
// Both the tactical field and the quick reckoning end here.
function finishFight(F,win,loss,duel){
  const L=state.life,me=L.me,A=L.towns[F.from],B=L.towns[F.to],f=myForce()
  if(F.field){landFold(F.field);if(F.defend&&A.f!==F.foe)F.men=0;W=null}
  const cost=F.real?F.real[0]:clamp(loss*.55,.05,.6)
  if(F.defend){
    if(win){B.men=Math.max(300,Math.round(B.men*(1-cost*(F.real?1:.7))));if(A)A.men+=Math.round(F.men*(F.real?1-F.real[1]:.4));news(`${townName(F.to)}${josa(townName(F.to),'을','를')} 지켜 냈습니다.`,true)}
    else seize(F.to,manOf(F.foes[0])?.f??A.f,Math.round(F.men*(F.real?1-F.real[1]:.7)),F.foes)
  }else settle(F.from,F.to,F.men,[...new Set([...(F.led?[lead]:[]),...F.ids])],win,cost,F.real?F.real[1]:win?.7:.25,f)
  if(F.band&&win)me.band=0
  const valor=win?26+(duel?18:0):6,merit=win?F.led?130:70:15
  if(win){me.wins++;if(!F.defend)me.cities++;heroes[lead].level=Math.min(99,heroes[lead].level+1);train('guard',22);train('force',16);progress('battle',1)}
  me.fame.valor+=valor;addMerit(merit)
  for(const i of F.ids)if(i!==lead)warm(i,win?4:1)
  lifeLog(`${townName(F.to)} ${F.defend?'수성':'공략'}에서 ${win?'이기다':'물러나다'}.`)
  L.queue.unshift({kind:'battle',win,defend:F.defend,to:F.to,text:`공적 +${merit} · 무명 +${valor}${win?' · 레벨 +1':''}${duel?' · 일기토 승리':''}`})
  $('#panel').open&&$('#panel').close()
  store();openLife()
}
// ---------- fortunes of the great ----------
function lifeRating(){
  const me=state.life.me,years=Math.floor(state.life.turn/12),n=fameOf()+manOf(lead).m*.4+me.wins*25+me.cities*40+(state.sworn.length+state.spouses.length)*40+townsOf(isLord()?myForce():-2).length*35
  return {n:Math.round(n),years}
}
function lifeVerdict(){
  const f=state.life.me.fame,me=state.life.me,lord=isLord(),towns=myForce()>=0?townsOf(myForce()).length:0
  if(state.life.united&&lord)return ['천하의 주인','흩어진 깃발을 하나로 모아 긴 난세를 닫았다.']
  if(state.life.united&&myForce()>=0)return ['개국의 공신','새 나라의 첫 장부에 이름이 올랐다.']
  if(f.villain>150&&f.villain>fameOf()/2)return ['난세의 간웅','사람들은 그 이름을 말할 때 목소리를 낮추었다.']
  if(lord&&towns>=8)return ['한 시대의 패자','천하를 다 품지는 못했으나 그 땅에서는 밤에도 문을 닫지 않았다.']
  const top=['valor','letters','virtue'].sort((a,b)=>f[b]-f[a])[0]
  if(fameOf()<150)return ['이름 없는 별','역사는 적지 않았으나 곁에 있던 이들은 잊지 않았다.']
  return top==='valor'?me.duels>=5?['만인지적','그 창끝 앞에서 물러서지 않은 이를 세는 것이 더 빨랐다.']:['백전의 명장','북소리가 들리면 병사들은 먼저 그의 깃발을 찾았다.']:
    top==='letters'?['당대의 석학','그가 남긴 문장은 성벽보다 오래 서 있었다.']:['만민의 벗','그가 지나간 고을마다 우물가에서 같은 이름이 들렸다.']
}
// ---------- every officer as the hero of the older fictional war ----------
const freeStories=new Map()
function storyFor(id){
  if(stories[id])return stories[id]
  if(!freeStories.has(id)){
    const mates=officerIds.filter(i=>i!==id&&(sameBlood(i,id)||factions[i]===factions[id])).sort((a,b)=>sameBlood(b,id)-sameBlood(a,id)||Math.abs(a-id)-Math.abs(b-id)).slice(0,3)
    if(!mates.length)mates.push(id===0?1:0)
    freeStories.set(id,{base:places[meetingPlaces[defaults[id].name]??cityId('낙양')].name,team:mates,opening:'',arcs:[{year:190,place:'낙양',task:'격파',foe:'태수',title:'가상 열전'}]})
  }
  return freeStories.get(id)
}
const lifeStory={base:'낙양',team:[],opening:'',arcs:[]}
