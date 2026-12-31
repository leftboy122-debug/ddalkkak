// 군단 전투: the war of 장수제. Troops of thousands on a field of hexagons, thirty days to decide it.
// The rules live in the first half and never touch the page, so battles can also be fought unseen.
// The same rules serve two grounds: the field before a city (11 by 16) and the whole country (see lifefield.js).
let WC=11,WR=16
const warDays=30
const hexDirs=[['동',1,0],['남동',0,1],['남서',-1,1],['서',-1,0],['북서',-1,-1],['북동',0,-1]]
const hx=p=>p%WC,hy=p=>p/WC|0,hp_=(x,y)=>y*WC+x
function hexStep(p,d){const x=hx(p),y=hy(p),odd=y&1,[,dx,dy]=hexDirs[d],nx=x+(dy?dx+odd:dx),ny=y+dy;return nx<0||nx>=WC||ny<0||ny>=WR?-1:hp_(nx,ny)}
const grids={}
let hexNear
function useGrid(c,r){WC=c;WR=r;hexNear=grids[c]??=Array.from({length:c*r},(_,p)=>hexDirs.map((_,d)=>hexStep(p,d)).filter(q=>q>=0))}
useGrid(11,16)
const hexCube=p=>{const y=hy(p),x=hx(p)-(y-(y&1))/2;return [x,y,-x-y]}
const hexFar=(a,b)=>{const p=hexCube(a),q=hexCube(b);return Math.max(Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]),Math.abs(p[2]-q[2]))}
// 진형: 공격, 방어, 이동, 설명
const warForms={
  어린:[1.08,1.05,0,'고르게 강한 기본 진형'],봉시:[1.28,.86,0,'한 점을 뚫는다 · 공격 크게, 방어 약하게'],추행:[1.16,.95,1,'빠르게 파고든다 · 이동 +1'],학익:[1.1,.96,0,'날개로 감싼다 · 협공 효과 두 배'],
  방원:[.8,1.38,-1,'둥글게 버틴다 · 방어 크게, 이동 −1'],안행:[1.02,.9,0,'비스듬히 펼친다 · 궁병 사거리 +1'],장사:[.85,.88,2,'길게 달린다 · 이동 +2']
}
// 병기: 이동, 사거리, 옛 병종 이름(그림), 전법 셋. 전법: 이름, 기력, 설명, 위력. 첫째는 적성 B, 둘째는 A, 셋째는 S부터 쓴다.
const warArms={
  창:{go:4,far:1,look:'창병',arts:[['돌출',15,'한 칸 밀어낸다',1.15],['나선첨',20,'혼란에 빠뜨릴 수 있다',1.2],['이단첨',25,'두 칸 밀어낸다',1.5]]},
  극:{go:4,far:1,look:'방패병',arts:[['갈퀴',15,'물러서며 한 칸 끌어당긴다',1.15],['횡치',20,'앞의 세 칸을 함께 벤다',1.1],['선풍',25,'둘레의 모든 적을 벤다',1.25]]},
  기:{go:6,far:1,look:'기병',arts:[['돌격',15,'한 칸 밀고 따라붙는다',1.2],['돌파',20,'적을 뚫고 뒤로 빠져나간다',1.35],['돌진',25,'두 칸 밀고 따라붙는다',1.55]]},
  노:{go:4,far:2,look:'궁병',arts:[['화시',15,'불화살로 불을 놓는다',1],['관시',20,'뒤의 적까지 꿰뚫는다',1.2],['난사',25,'대상과 둘레의 적을 함께 쏜다',1.15]]},
  병기:{go:3,far:1,look:'책사',arts:[['파성추',15,'성문과 시설에 두 배',1],['투석',20,'세 칸 밖까지 돌을 날린다',1.25]]}
}
const aptWord=['C','B','A','S'],aptPower=[.88,.97,1.05,1.13]
// 적성은 병종과 능력에서 나온다. 0=C … 3=S
function aptOf(id,arm){
  if(id===207)return 1;if(id===20)return arm==='극'?2:1
  const h=heroes[id],best=Math.max(h.force,h.guard),main={창병:'창',방패병:'극',기병:'기',궁병:'노',군주:'창',책사:'노'}[h.role],top=h.role==='책사'?(h.guard>=94?3:h.guard>=80?2:1):best>=91?3:best>=79?2:1
  if(arm==='병기')return st(id,'wit')>=92||hasArt(id,'발명')?3:st(id,'wit')>=78?2:st(id,'wit')>=60?1:0
  if(arm===main)return top
  return clamp(top-1-(manHash(id,arm.charCodeAt(0)%40)%3===0?1:0)+(h.force>=95?1:0),0,2)
}
const armBest=id=>['창','극','기','노'].map(a=>[a,aptOf(id,a)]).sort((a,b)=>b[1]-a[1])[0][0]
// 계략: 기력, 사거리, 설명
const warPlots={화계:[10,2,'불을 놓는다 · 화종과 화구에 닿으면 터진다'],소화:[8,2,'타오르는 불을 끈다'],위보:[15,3,'거짓 명령으로 물러나게 한다'],교란:[15,3,'이틀 동안 명령을 듣지 못하게 한다'],매도:[8,3,'욕설로 기력을 꺾는다'],격려:[10,2,'우리 부대의 기력을 올리고 혼란을 푼다']}
// 시설: 자재, 내구, 설명, 필요한 기술
const warWorks={진:[4,900,'두 칸 안 아군의 방어 +15%, 날마다 기력 +3',0],태고대:[4,450,'두 칸 안 아군의 공격 +12%, 날마다 기력 +4',0],막사:[5,700,'한 칸 둘레 아군이 쉬는 곳 · 병사가 돌아오고 기력 +6, 군량을 대 준다',0],성채:[12,2400,'들판에 세우는 작은 성 · 두 칸 안 방어 +25%, 기력 +5, 군량, 화살',0],궁노대:[4,500,'날마다 세 칸 안의 적에게 화살을 쏜다',0],투석대:[6,550,'날마다 두세 칸 밖의 적에게 돌을 날린다',45],토루:[1,380,'길을 막는 흙벽',0],화종:[2,60,'불이 닿으면 터져 둘레를 태운다',0],화구:[3,60,'불이 닿으면 놓은 방향으로 네 칸을 굴러간다',30],함정:[1,1,'숨은 구덩이 · 밟은 적은 멈추고 다친다',0]}
const solidWork=f=>f&&!softWork(f.k)
const workAt=p=>W.fac[p]
const nearWork=(u,k,p=u.pos)=>Object.entries(W.fac).some(([q,f])=>f.k===k&&f.s===u.s&&!f.wait&&hexFar(+q,p)<=2)
const warSky={clear:'맑음',cloud:'흐림',rain:'비',snow:'눈'}
let W=null,warUI=null
const wUnits=s=>W.units.filter(u=>u.men>0&&(s===undefined||u.s===s))
const wAt=p=>W.units.find(u=>u.men>0&&u.pos===p)
const wBoss=s=>W.units.find(u=>u.s===s&&u.boss)
const wName=u=>u.n
// On the country map many houses share the ground, so friend and foe are asked for, never assumed.
const foeSide=(a,b)=>a!==b&&!(W.land&&atPeace(a,b))
const wHostile=(a,b)=>foeSide(a.s,b.s)
const wFoes=u=>W.units.filter(x=>x.men>0&&wHostile(u,x))
const craftOf=u=>W.land?u.craft:W.craft[u.s]
const stockOf=s=>W.land?Math.floor((forceOf(s)?.gold||0)/40):W.stock[s]
const payStock=(s,n)=>{if(W.land)forceOf(s).gold-=n*40;else W.stock[s]-=n}
const wTotal=s=>wUnits(s).reduce((n,u)=>n+u.men,0)
const attackSide=()=>W.F.defend?1:0
const wReal=u=>u.id!==207&&u.id!==20
// ---------- the ground ----------
function warMap(F){
  const size=lifeTowns[F.to].size,g=Array(WC*WR).fill('.'),set=(x,y,k)=>{if(x>=0&&x<WC&&y>=0&&y<WR)g[hp_(x,y)]=k}
  let s=(F.to+3)*7919+state.life.turn;const r=()=>(s=s*16807%2147483647)/2147483647
  const gates=size===1?[5]:size===2?[3,7]:[2,5,8]
  for(let y=0;y<5;y++)for(let x=0;x<WC;x++)set(x,y,'c')
  for(let x=0;x<WC;x++)set(x,5,gates.includes(x)?'g':'w')
  const wet=r()<.62,ry=9+(r()<.5?0:1),cross=[1+Math.floor(r()*2),5,8+Math.floor(r()*2)]
  if(wet)for(let x=0;x<WC;x++)set(x,ry,cross.includes(x)?'b':'r')
  const clump=(k,n,len)=>{for(let i=0;i<n;i++){let x=Math.floor(r()*WC),y=6+Math.floor(r()*8);for(let j=0;j<len;j++){const p=hp_(x,y);if(g[p]==='.'&&!(y===6&&gates.includes(x))&&!(wet&&cross.includes(x)&&Math.abs(y-ry)<2))g[p]=k;const q=hexNear[p][Math.floor(r()*hexNear[p].length)];x=hx(q);y=clamp(hy(q),6,13)}}}
  clump('f',5,4);clump('h',3,3);clump('m',3,2)
  set(5,1,'k');set(5,15,'q')
  // The assault must always be able to reach a gate.
  const seen=new Set([hp_(5,15)]);for(const p of seen)for(const q of hexNear[p])if(!'mrwc'.includes(g[q])&&!seen.has(q))seen.add(q)
  for(const x of gates)if(!seen.has(hp_(x,5)))for(let y=6;y<15;y++){const p=hp_(x,y);if(g[p]==='m')g[p]='.';if(g[p]==='r')g[p]='b'}
  return {g:g.join(''),gates:gates.map(x=>hp_(x,5))}
}
function warStat(id){
  if(id===207||id===20)return {role:'창병',force:id===20?72:66,guard:id===20?74:66,wit:56,level:6,atk:0,def:0}
  const h=heroes[id],t=gear(h);return {role:h.role,force:h.force,guard:h.guard,wit:st(id,'wit'),level:h.level,atk:(t.attack||0)*.5+(hasArt(id,'맹공')?9:0),def:(t.defense||0)*.5+(hasArt(id,'철벽')?9:0),go:hasArt(id,'신행')?1:0,arts:artsOf(id)}
}
// Officers beyond the number of regiments ride along as lieutenants, two to a unit at most, and lend their best side.
function warArmy(s,ids,men,plan,arms={}){
  const pool=ids.slice(0,12),count=clamp(Math.floor(men/1300),men>1500?2:1,8),mains=pool.slice(0,count),aides=pool.slice(count)
  if(!mains.length)mains.push(20)
  while(mains.length<Math.min(count,clamp(Math.ceil(men/3200),1,5)))mains.push(207)
  const share=mains.map((_,i)=>i?1:1.35),sum=share.reduce((a,b)=>a+b,0),spare=['창','노','극','기'];let extra=0
  const list=mains.map((id,i)=>{
    const a=warStat(id),arm=arms[id]||(id===207?spare[extra++%4]:id===20?'극':armBest(id)),n=Math.max(120,Math.round(men*share[i]/sum))
    return {id,arm,role:warArms[arm].look,s,boss:!i,men:n,max:n,mo:0,f:({창:'어린',극:'방원',기:'추행',노:'안행',병기:'장사'})[arm],pos:-1,force:a.force,guard:a.guard,wit:a.wit,lv:a.level,xa:a.atk,xd:a.def,go:a.go||0,arts:a.arts||[],aides:[],apt:aptOf(id,arm),plan:s===0?plan:null,
      n:id===20?'수비대장':id===207?({창:'창병대',노:'노병대',극:'극병대',기:'기마대'})[arm]:heroes[id].name}
  })
  for(const id of aides){
    const a=warStat(id),u=list.filter(u=>u.aides.length<2).sort((x,y)=>(a.wit-x.wit+aptOf(id,x.arm)*12-x.apt*12)<(a.wit-y.wit+aptOf(id,y.arm)*12-y.apt*12)?1:-1)[0];if(!u)break
    u.aides.push(id);u.wit=Math.max(u.wit,a.wit);u.force=Math.max(u.force,Math.round(a.force*.9));u.guard=Math.max(u.guard,Math.round(a.guard*.94));u.apt=Math.max(u.apt,aptOf(id,u.arm));u.arts=[...new Set([...u.arts,...a.arts])]
  }
  return list
}
const uHas=(u,a)=>u.arts?.includes(a)
function newWar(F,plan){
  useGrid(11,16)
  const T=state.life.towns,{g,gates}=warMap(F),A=F.band?{drill:50,craft:12}:T[F.from],B=T[F.to]
  const us=[...(F.led?[lead]:[]),...F.ids.filter(i=>i!==lead)],ours=F.defend?B.men:F.men,theirs=F.defend?F.men:B.men
  const units=[...warArmy(0,us,ours,plan,F.arms),...warArmy(1,best(F.foes,12),theirs)],att=F.defend?1:0
  W={v:2,fac:{},stock:[],F,plan,g,gates:Object.fromEntries(gates.map(p=>[p,Math.round(420+B.wall*17)])),gateMax:Math.round(420+B.wall*17),day:1,side:att,sky:'clear',wind:[Math.floor(Math.random()*6),1],fires:{},units,duels:0,start:[ours,theirs],log:[],craft:[],asked:{}}
  const drill=[F.defend?B.drill:A.drill,F.defend?A.drill:B.drill];W.craft=[F.defend?B.craft:A.craft,F.defend?A.craft:B.craft]
  for(const s of [0,1]){
    const mine=units.filter(u=>u.s===s),home=s!==att,skill=Math.max(...mine.map(u=>u.wit))
    W.stock[s]=Math.round(4+W.craft[s]/14+skill/28+(home?3:0))
    const front=plan==='rush'&&s===0?2:0,spots=home?[[5,1],...gates.map(p=>[hx(p),4]),[4,3],[6,3],[2,3],[8,3],[5,3],[1,4],[9,4]]:[[5,15],[5,13],[3,13],[7,13],[4,14],[6,14],[2,14],[8,14],[1,13],[9,13]].map(([x,y],i)=>[x,i?y-front:y])
    let k=0;for(const u of mine){while(k<spots.length&&(!warOpen(hp_(...spots[k]),u)||wAt(hp_(...spots[k]))))k++;u.pos=k<spots.length?hp_(...spots[k]):W.g.split('').findIndex((_,p)=>warOpen(p,u)&&!wAt(p)&&(home?hy(p)<5:hy(p)>11));u.mo=Math.round(48+drill[s]*.28+(plan==='rush'&&s===0?10:0)+(home?5:0))}
  }
  if(att===0)for(let i=0;i<(plan==='scout'?0:2);i++){const spots=[...W.g].flatMap((c,p)=>c==='.'&&hy(p)<9&&!wAt(p)?[p]:[]);if(spots.length)W.fac[anyOf(spots)]={k:'함정',s:1,hp:1}}
  return W
}
// ---------- moving ----------
function warOpen(p,u){const c=W.g[p];if(W.land)return p>=0&&!'ms'.includes(c)&&(c!=='c'||state.life.towns[landTownAt(p)].f===u.s)&&(!solidWork(workAt(p))||workAt(p).own&&!workFoe(workAt(p),u.s));return p>=0&&!'mrw'.includes(c)&&(c!=='g'||W.gates[p]<=0||u.s!==attackSide())&&!solidWork(workAt(p))}
const warStep=(c,u)=>W.land&&c==='d'?.7:c==='r'?3:c==='f'?u.arm==='기'||u.arm==='병기'?3:2:c==='h'?2:1
const warMove=u=>(Math.max(2,warArms[u.arm].go)+warForms[u.f][2]+u.go+(u.plan==='scout'?1:0))*(W.land?1.4:1)
// Cost and path to every hex within reach. Enemies nearby stop a march.
function warReach(u,limit=warMove(u),ghost){
  const out=new Map([[u.pos,{c:0,from:-1}]]),open=[u.pos]
  while(open.length){
    open.sort((a,b)=>out.get(a).c-out.get(b).c);const p=open.shift(),at=out.get(p)
    if(p!==u.pos&&!ghost&&hexNear[p].some(q=>{const e=wAt(q);return e&&wHostile(e,u)}))continue
    for(const q of hexNear[p]){
      const e=wAt(q);if(ghost?W.g[q]==='m'||W.g[q]==='r'||W.g[q]==='w':!warOpen(q,u)||e&&wHostile(e,u))continue
      const c=at.c+warStep(W.g[q],u)+(ghost?(W.g[q]==='g'&&W.gates[q]>0&&u.s===attackSide()?5:0)+(e&&e!==u?2:0)+(solidWork(workAt(q))?3:0):0)
      if(c<=limit&&(!out.has(q)||out.get(q).c>c)){out.set(q,{c,from:p});if(!open.includes(q))open.push(q)}
    }
  }
  if(!ghost)for(const p of [...out.keys()])if(p!==u.pos&&wAt(p))out.get(p).busy=true
  return out
}
const warPath=(reach,p)=>{const path=[];for(let k=p;k!==-1;k=reach.get(k).from)path.unshift(k);return path.slice(1)}
const warRange=u=>warArms[u.arm].far+(u.arm==='노'&&u.f==='안행'?1:0)
const inReach=(u,t,at=u.pos)=>hexFar(at,t)<=warRange(u)
// ---------- striking ----------
// 창은 기병에, 기병은 극병에, 극은 창병에 강하다.
const armBeats={창:'기',기:'극',극:'창'}
const typeEdge=(a,b)=>armBeats[a]===b?1.22:armBeats[b]===a?.87:1
const coverAt=p=>({f:1.16,h:1.2,c:1.08,r:.74,g:1.5,k:1.3,q:1.12,b:.85})[W.g[p]]||1
function warHurt(a,b,mul=1,at=a.pos){
  const near=hexFar(at,b.pos)<=1,pals=near?hexNear[b.pos].filter(p=>{const e=wAt(p);return e&&e!==a&&e.s===a.s}).length:0
  const atk=(a.force*.5+a.guard*.3+a.lv+a.xa+20)*warForms[a.f][0]*(a.plan==='rush'?1.07:1)*aptPower[a.apt]*(a.arm==='병기'?.62:a.arm==='노'?near?.72:.92:1)*(nearWork(a,'태고대',at)?1.12:1)*(1+craftOf(a)/420)
  const def=(b.guard*.55+b.force*.2+b.lv+b.xd+20)*warForms[b.f][1]*coverAt(b.pos)*(b.arm==='극'?1.13:b.arm==='병기'?.68:b.arm==='노'?.93:1)*(nearWork(b,'성채')?1.25:nearWork(b,'진')?1.15:1)*(b.plan==='guard'?1.1:1)
  return Math.round(a.men**.82*.66*atk/def*(.55+a.mo/111)*typeEdge(a.arm,b.arm)*(1+Math.min(3,pals)*(a.f==='학익'?.18:.09))*(b.conf?1.25:1)*mul)
}
const gateHurt=(u,mul=1)=>Math.round(u.men**.82*.42*({창:1,극:1.15,기:.62,노:.42,병기:3})[u.arm]*(1+craftOf(u)/200)*(.6+u.mo/125)*warForms[u.f][0]*mul)
const wLog=t=>{W.log.push(t);if(W.log.length>40)W.log.shift()}
function warWound(b,n,by,morale=0){
  n=Math.min(b.men,Math.max(1,Math.round(n)));b.men-=n;b.mo=clamp(b.mo-morale-2-Math.round(14*n/b.max),0,120)
  if(b.men<=Math.max(60,b.max*.06)||b.mo<=0){b.left=b.men;b.men=0;wLog(`${b.n} 부대가 무너졌습니다.`);for(const u of wUnits(b.s))if(!W.land||hexFar(u.pos,b.pos)<5)u.mo=Math.max(1,u.mo-(b.boss?W.land?12:25:7));if(by){by.mo=Math.min(120,by.mo+9);by.kills=(by.kills||0)+1}for(const u of wFoes(b))if(!W.land||hexFar(u.pos,b.pos)<5)u.mo=Math.min(120,u.mo+3);if(W.land){b.by=by?.s??-1;b.byCmd=!!by?.cmd}}
  return n
}
function warEnd(){
  const a=attackSide(),d=1-a,keep=wAt(hp_(5,1))
  if(!wBoss(a)?.men||!wUnits(a).length)return {win:d,why:'총대장이 무너졌습니다'}
  if(!wBoss(d)?.men||!wUnits(d).length)return {win:a,why:'총대장이 무너졌습니다'}
  if(keep&&keep.s===a)return {win:a,why:'본성을 점령했습니다'}
  if(W.day>warDays)return {win:d,why:'서른 날이 지나 군량이 다했습니다'}
  return null
}
const mild=()=>Math.random()*.16+.92
const allied=(a,b)=>wReal(a)&&wReal(b)&&(sameBlood(a.id,b.id)||a.s===(W.land?myForce():0)&&(a.id===lead?bondOf(b.id)>=60:b.id===lead&&bondOf(a.id)>=60))
// Every deed returns a list of things to show: [kind, ...].
function warStrike(a,b,mul=1,noCounter,noHelp){
  const show=[],far=hexFar(a.pos,b.pos),n=warWound(b,warHurt(a,b,mul*mild()),a);show.push(['hit',a,b,n]);a.mo=Math.min(120,a.mo+1)
  // 지원 공격: friends who stand by the same enemy join in.
  if(!noHelp)for(const u of wUnits(a.s))if(b.men&&u!==a&&!u.conf&&allied(u,a)&&hexFar(u.pos,b.pos)<=warRange(u)&&maybe(.42))show.push(['word',u.pos,'지원 공격!'],['hit',u,b,warWound(b,warHurt(u,b,.5*mild()),u)])
  if(b.men&&!noCounter&&!b.conf&&far<=warRange(b)&&b.arm!=='병기'){const c=warWound(a,warHurt(b,a,.5*mild()),b);show.push(['hit',b,a,c])}
  return show
}
const dirTo=(a,b)=>hexDirs.findIndex((_,d)=>hexStep(a,d)===b)
const dirNear=(a,b)=>{let k=0,best=99;for(let d=0;d<6;d++){const q=hexStep(a,d);if(q<0)continue;const [ax,ay]=[hx(q)+(hy(q)&1)/2,hy(q)],[bx,by]=[hx(b)+(hy(b)&1)/2,hy(b)],n=Math.hypot(ax-bx,(ay-by)*.87);if(n<best){best=n;k=d}}return k}
const artReady=(u,i)=>{const a=warArms[u.arm].arts[i];return !!a&&u.apt>i&&u.mo>=a[1]+4}
const artOdds=(u,b,i)=>clamp(.62+.1*u.apt-.05*(i+1)+(b.conf?.2:0)+(uHas(u,'연전')?.12:0),.1,.98)
const artFar=(u,i)=>u.arm==='병기'&&i===1?3:warRange(u)
// Shove a regiment along; walls, rivers and other troops stop it with a crash.
function shove(b,d,steps,show){
  for(let i=0;i<steps&&b.men;i++){
    const q=hexStep(b.pos,d)
    if(q<0||!warOpen(q,b)||wAt(q)){show.push(['word',b.pos,'충돌!'],['hit',null,b,warWound(b,b.men*.05,null,3)]);return i}
    show.push(['push',b,b.pos,q]);b.pos=q
    const f=workAt(q);if(f?.k==='함정'&&f.s!==b.s){delete W.fac[q];show.push(['word',q,'함정!'],['hit',null,b,warWound(b,b.men*.09,null,4)])}
    if(b.men&&W.fires[q])show.push(['hit',null,b,warWound(b,b.men*.06,null,5)])
  }
  return steps
}
function follow(a,q,show){if(a.men&&q>=0&&q!==a.pos&&warOpen(q,a)&&!wAt(q)){show.push(['push',a,a.pos,q]);a.pos=q}}
function warArt(a,b,i){
  const [name,cost,,mul]=warArms[a.arm].arts[i],ok=Math.random()<artOdds(a,b,i),d=dirTo(a.pos,b.pos),was=b.pos,home=a.pos;a.mo-=cost
  if(!ok){wLog(`${a.n}의 ${name}${josa(name,'이','가')} 빗나갔습니다.`);return [['cry',a,name],['word',b.pos,'빗나감'],...warStrike(a,b,.5,false,true)]}
  const crit=maybe(clamp(.08+(a.force-b.force)/160,.04,.38)),k=mul*(crit?1.3:1),show=[['cry',a,name,crit]]
  if(crit)show.push(['word',a.pos,'회심의 일격!'])
  const also=list=>{for(const c of list)if(c&&c.men&&wHostile(c,a)&&c!==b)show.push(['hit',a,c,warWound(c,warHurt(a,c,k*.8*mild()),a)])}
  const line=hexNear[a.pos].filter(p=>hexNear[was].includes(p)).map(wAt),ring=hexNear[a.pos].map(wAt),round=hexNear[was].map(wAt),behind=wAt(d<0?hexStep(was,dirNear(a.pos,was)):hexStep(was,d))
  show.push(...warStrike(a,b,k,i>0||a.arm==='노'))
  if(name==='횡치')also(line);if(name==='선풍')also(ring);if(name==='난사')also(round.slice(0,6));if(name==='관시')also([behind])
  if(!b.men){if(name==='돌격'||name==='돌진')follow(a,was,show)}
  else if(a.men){
    if(name==='돌출')shove(b,d,1,show);if(name==='이단첨')shove(b,d,2,show)
    if(name==='나선첨'&&maybe(.55)){b.conf=2;show.push(['word',b.pos,'혼란'])}
    if(name==='돌격'&&shove(b,d,1,show)>0||name==='돌진'&&shove(b,d,2,show)>0){const q=hexStep(b.pos,(d+3)%6);follow(a,q===a.pos?was:q,show)}
    if(name==='돌파'){const q=hexStep(was,d);if(q>=0&&warOpen(q,a)&&!wAt(q)){show.push(['push',a,a.pos,q]);a.pos=q}}
    if(name==='갈퀴'){const q=hexStep(home,(d+3)%6);if(q>=0&&warOpen(q,a)&&!wAt(q)){show.push(['push',a,home,q]);a.pos=q;show.push(['push',b,b.pos,home]);b.pos=home;if(W.fires[home])show.push(['hit',null,b,warWound(b,b.men*.06,null,5)])}}
  }
  if(name==='화시')ignite(was,a,show)
  return show
}
// ---------- fire ----------
const wetSky=()=>W.sky==='rain'||W.sky==='snow'
const canBurn=p=>p>=0&&!(W.land?'msrcb':'mrwgk').includes(W.g[p])
function ignite(p,by,show){
  const f=workAt(p)
  if(f&&(f.k==='화종'||f.k==='화구'))return burst(p,by,show)
  if(wetSky()||!canBurn(p)||W.fires[p])return
  W.fires[p]=W.g[p]==='f'?4:3;show.push(['fire',p])
}
// 화종 bursts in place, 화구 rolls away; either may set off the next.
function burst(p,by,show){
  const f=workAt(p);if(!f)return;delete W.fac[p];show.push(['blast',p,f.k])
  const strong=by&&uHas(by,'화공')?1.5:1,scorch=(q,part)=>{const u=wAt(q);if(u)show.push(['hit',null,u,warWound(u,u.men*part*strong,by&&u.s!==by.s?by:null,8)]);const g=workAt(q);if(g&&(g.k==='화종'||g.k==='화구'))burst(q,by,show);else{if(g&&g.k!=='함정'){g.hp-=260;if(g.hp<=0){delete W.fac[q];show.push(['word',q,g.k+' 붕괴'])}}if(!wetSky()&&canBurn(q))W.fires[q]=3}}
  if(f.k==='화종'){for(const q of hexNear[p])scorch(q,.13);if(!wetSky()&&canBurn(p))W.fires[p]=3}
  else{let q=p;for(let i=0;i<4;i++){const n=hexStep(q,f.d);if(n<0||(W.land?'msc':'mrw').includes(W.g[n])||W.g[n]==='g'&&W.gates[n]>0)break;show.push(['roll',q,n]);q=n;const hit=wAt(q)||workAt(q);scorch(q,.17);if(hit)break}}
}
// ---------- plots ----------
const hasPlotter=u=>uHas(u,'귀모')
const plotCost=(u,name)=>Math.ceil(warPlots[name][0]*(uHas(u,'백출')?.5:1))
const plotOdds=(a,b,name)=>name==='격려'||name==='소화'?1:clamp(({화계:.66,위보:.38,교란:.4,매도:.62})[name]+(a.wit-(b?b.wit:66))/105+(name==='화계'?(a.plan==='fire'?.2:0)+(uHas(a,'화공')?.2:0):0)+(hasPlotter(a)?.1:0),.06,.97)
function plotFits(a,p,name){
  const e=wAt(p),d=hexFar(a.pos,p),f=workAt(p);if(d>warPlots[name][1]||a.mo<plotCost(a,name)+4)return false
  if(name==='화계')return d>0&&!(e&&e.s===a.s)&&!W.fires[p]&&(f&&(f.k==='화종'||f.k==='화구')||!wetSky()&&canBurn(p)&&!solidWork(f))
  if(name==='소화')return !!W.fires[p]
  if(name==='격려')return !!e&&e.s===a.s&&e!==a
  return !!e&&wHostile(e,a)&&!(name==='교란'&&e.conf)
}
function warPlot(a,p,name){
  const b=wAt(p),ok=Math.random()<plotOdds(a,b,name),show=[['cry',a,name]];a.mo-=plotCost(a,name)
  if(!ok){wLog(`${a.n}의 ${name}${josa(name,'이','가')} 실패했습니다.`);show.push(['word',p,'실패']);return show}
  wLog(`${a.n}의 ${name} 성공.`)
  if(name==='화계'){ignite(p,a,show);if(b&&b.men)show.push(['hit',a,b,warWound(b,b.men*(.05+a.wit/2000)*(uHas(a,'화공')?1.5:1),a,5)])}
  if(name==='소화'){for(const q of [p,...hexNear[p]])delete W.fires[q];show.push(['word',p,'불을 껐다'])}
  if(name==='교란'){b.conf=2;b.mo=Math.max(1,b.mo-5);show.push(['word',p,'혼란'])}
  if(name==='매도'){const n=Math.round(10+a.wit/9);b.mo=Math.max(1,b.mo-n);show.push(['word',p,'기력 −'+n])}
  if(name==='격려'){const n=Math.round(9+a.wit/9);b.mo=Math.min(120,b.mo+n);b.conf=0;show.push(['word',p,'기력 +'+n])}
  if(name==='위보'){const goal=W.land?landTowns[b.home]:b.s===attackSide()?hp_(5,15):hp_(5,1),reach=warReach(b,3),q=[...reach].filter(([,x])=>!x.busy).sort((x,y)=>hexFar(x[0],goal)-hexFar(y[0],goal))[0];show.push(['word',p,'위보!']);if(q&&q[0]!==b.pos)show.push(...warWalk(b,warPath(reach,q[0])));b.lost=1}
  return show
}
// ---------- building ----------
const workOk=(u,p,k)=>hexFar(u.pos,p)===1&&!wAt(p)&&!workAt(p)&&!W.fires[p]&&(W.land?'.fhd':'.fhc').includes(W.g[p])&&stockOf(u.s)>=warWorks[k][0]&&craftOf(u)>=warWorks[k][3]
function warBuild(u,p,k){const hp=Math.round(warWorks[k][1]*(uHas(u,'축성')?1.5:1));payStock(u.s,warWorks[k][0]);W.fac[p]={k,s:u.s,hp,max:hp,wait:['화종','화구','함정','토루'].includes(k)?0:(k==='성채'?3:1)-(uHas(u,'축성')?1:0),d:dirTo(u.pos,p)};wLog(`${u.n}${josa(u.n,'이','가')} ${k}${josa(k,'을','를')} 놓았습니다.`);return [['word',p,k]]}
function hitWork(u,p,show,mul=1){const f=workAt(p),n=Math.round(gateHurt(u,mul*mild())*1.15);if(f.k==='화종'||f.k==='화구'){delete W.fac[p];show.push(['word',p,'치웠다']);return}f.hp-=n;show.push(['gate',u,p,n]);if(f.hp<=0){delete W.fac[p];show.push(['word',p,f.k+' 파괴']);payStock(u.s,-1)}}
// Towers loose their volleys at dawn.
function workDawn(show){
  for(const [k,f] of Object.entries(W.fac)){
    const p=+k;if(f.wait){f.wait--;continue}
    if(f.k==='진'||f.k==='태고대')for(const u of wUnits(f.s))if(hexFar(u.pos,p)<=2)u.mo=Math.min(100,Math.max(u.mo,u.mo+(f.k==='진'?3:4)))
    if(f.k==='막사'||f.k==='성채')for(const u of wUnits(f.s)){const d=hexFar(u.pos,p);if(d>(f.k==='막사'?1:2))continue;u.mo=Math.min(100,Math.max(u.mo,u.mo+(f.k==='막사'?6:5)));if(f.k==='막사'&&u.men<u.max)u.men+=Math.round((u.max-u.men)*.08)}
    const range=f.k==='성채'?[1,2]:f.k==='궁노대'?[1,3]:f.k==='투석대'?[2,3]:null;if(!range||f.own&&f.s<0)continue
    const e=wUnits().filter(u=>foeSide(f.s,u.s)).filter(u=>{const d=hexFar(u.pos,p);return d>=range[0]&&d<=range[1]}).sort((a,b)=>b.men-a.men)[0]
    if(e)show.push(['volley',p,e.pos,f.k],['hit',null,e,warWound(e,f.k!=='투석대'?110+(W.land?30:W.craft[f.s])*1.4+e.men*.02:190+(W.land?45:W.craft[f.s])*2+e.men*.035,null,2)])
  }
}
// Walk along a path; a hidden pit ends it.
function warWalk(u,path){
  const show=[],from=u.pos;let done=[]
  for(const p of path){done.push(p);if(workAt(p)?.k==='함정'&&workAt(p).s!==u.s&&!wAt(p)){u.pos=p;delete W.fac[p];show.push(['walk',u,from,done]);const n=warWound(u,u.men*.09,null,4);show.push(['word',p,'함정!'],['hit',null,u,n]);u.trapped=true;return show}}
  if(path.length){u.pos=path.at(-1);show.push(['walk',u,from,done])}
  return show
}
function warSkyTurn(){
  const winter=state.month<3||state.month>11,r=Math.random()
  W.sky=r<.6?'clear':r<.84?'cloud':winter?'snow':'rain'
  if(maybe(.3))W.wind=[(W.wind[0]+(maybe(.5)?1:5))%6,Math.floor(Math.random()*3)]
}
// The close of a day: fire, hunger, weather, and thirty days running out.
function warDawn(){
  const show=[],a=attackSide();workDawn(show)
  for(const [k,left] of Object.entries(W.fires)){
    const p=+k,u=wAt(p);if(u)show.push(['hit',null,u,warWound(u,u.men*.055,null,5)])
    const f=workAt(p);if(solidWork(f)){f.hp-=130;if(f.hp<=0)delete W.fac[p]}
    if(wetSky()||left<=1){delete W.fires[p];continue}
    W.fires[p]--
    for(let d=0;d<6;d++){const q=hexStep(p,d),c=q>=0?W.g[q]:'m',gap=Math.min((d-W.wind[0]+6)%6,(W.wind[0]-d+6)%6);if(q>=0&&['화종','화구'].includes(workAt(q)?.k)){if(maybe(.55))burst(q,null,show);continue}if('.fhq'.includes(c)&&!W.fires[q]&&maybe((gap?gap===1?.08:0:.2)*W.wind[1]*(c==='f'?1.7:.8)))W.fires[q]=3}
  }
  const camp=wAt(hp_(5,15));if(camp&&camp.s!==a){for(const u of wUnits(a))u.mo=Math.max(1,u.mo-9);wLog('본진을 빼앗겨 공격군의 기력이 떨어집니다.')}
  if(W.day>18)for(const u of wUnits(a))u.mo=Math.max(1,u.mo-2)
  for(const u of wUnits())u.mo=Math.min(100,Math.max(u.mo,u.mo+3+(uHas(u,'교련')?1:0)))
  for(const u of wUnits())if(uHas(u,'의술')&&u.men<u.max)u.men=Math.min(u.max,u.men+Math.round((u.max-u.men)*.06))
  if(W.day%4===0)for(const s of [0,1])W.stock[s]=Math.min(20,W.stock[s]+2)
  W.day++;warSkyTurn()
  return show
}
function warReady(s){for(const u of wUnits(s)){u.moved=u.acted=u.trapped=u.formed=false;u.was=undefined;if(u.conf>0){u.conf--;u.acted=u.moved=true}if(u.lost){u.lost=0;u.moved=true}}}
// ---------- duels ----------
const duelForce=u=>(wReal(u)?heroes[u.id].force:u.force)+u.lv+(wReal(u)?(uHas(u,'일기')?12:0)+(gear(heroes[u.id]).duel||0)*.5:0)
const canDare=(a,b)=>wReal(a)&&wReal(b)&&!a.dared&&hexFar(a.pos,b.pos)===1&&!b.conf
const dareOdds=(a,b)=>clamp(.62+(duelForce(b)-duelForce(a))/45,.08,.95)
function duelSettle(a,b,aWins){
  const [w,l]=aWins?[a,b]:[b,a];w.mo=Math.min(120,w.mo+16);W.duels+=w.s===0?1:0
  wLog(`일기토에서 ${w.n}${josa(w.n,'이','가')} ${l.n}${josa(l.n,'을','를')} 이겼습니다.`)
  return [['word',l.pos,'일기토 패배'],['hit',w,l,warWound(l,l.men*.2,w,28)]]
}
// Which tactic pays best against this enemy, weighing neighbours, walls and fire.
function warBestArt(u,b){
  return [2,1,0].filter(i=>artReady(u,i)&&!(u.arm==='병기'&&i===0)).map(i=>{const d=dirTo(u.pos,b.pos),[n,c,,mul]=warArms[u.arm].arts[i],near=n==='선풍'?hexNear[u.pos].map(wAt).filter(x=>x&&wHostile(x,u)).length:n==='난사'?1+hexNear[b.pos].map(wAt).filter(x=>x&&wHostile(x,u)).length:1,q=d<0?-1:hexStep(b.pos,d),burn=q>=0&&['돌출','이단첨','돌격','돌진'].includes(n)&&(W.fires[q]||!warOpen(q,b))?.25:0;return [artOdds(u,b,i)*(mul+burn)*(1+(near-1)*.6)-c/70,i]}).sort((a,b)=>b[0]-a[0])[0]
}
// ---------- the other commander ----------
function warThink(u){
  const foes=wUnits(1-u.s),att=u.s===attackSide(),show=[],strong=wTotal(u.s)/Math.max(1,wTotal(1-u.s)),breached=Object.values(W.gates).some(h=>h<=0)
  const holds=!att&&!breached&&strong<1.35,range=warReach(u),keepPos=hp_(5,1)
  // A word in the right ear first.
  let options=[]
  if(u.wit>=62&&maybe(.55))for(const n of Object.keys(warPlots))for(let p=0;p<WC*WR;p++)if(plotFits(u,p,n)){
    const e=wAt(p),o=plotOdds(u,e,n);let v=0
    const f=workAt(p),seed=f&&(f.k==='화종'||f.k==='화구'),hot=seed?hexNear[p].map(wAt).filter(Boolean).reduce((s,x)=>s+(x.s===u.s?-60:42),0):0
    if(n==='화계')v=seed?o*hot:e?o*(W.g[p]==='f'?50:32):0;if(n==='교란')v=e?o*34*Math.min(1.5,e.men/Math.max(1,wTotal(1-u.s))*4):0;if(n==='매도')v=e?o*(e.mo>55?15:20):0;if(n==='위보')v=o*(hexFar(p,keepPos)<4&&!att?52:20)
    if(n==='격려')v=e.conf?42:e.mo<30?32:0;if(n==='소화')v=[p,...hexNear[p]].map(wAt).some(x=>x?.s===u.s)?26:0;if(v>20)options.push([v+roll(0,8),n,p])
  }
  let bestMove=null
  for(const [p,at] of range){
    if(at.busy&&p!==u.pos)continue
    if(holds&&hy(p)>5)continue
    if(!att&&u.boss&&hexFar(p,keepPos)>(strong>1.6?5:2))continue
    if(W.fires[p])continue
    for(const e of foes)if(inReach(u,e.pos,p)){
      const give=warHurt(u,e,1,p),kill=give>=e.men*.94,back=hexFar(p,e.pos)<=warRange(e)?warHurt({...e},{...u,pos:p},.52):0
      const v=60*Math.min(1,give/e.men)+give/60+(kill?40:0)+(e.boss?14:0)-(u.boss?95:46)*back/u.men-(u.boss?10+30*Math.max(0,.6-u.men/u.max)+foes.filter(f=>f!==e&&hexFar(f.pos,p)<=2).length*7:0)+(coverAt(p)-1)*30-at.c*.4
      if(!bestMove||v>bestMove.v)bestMove={v,p,e}
    }
    if(att)for(const g of Object.keys(W.gates))if(W.gates[g]>0&&hexFar(p,+g)<=Math.min(2,warRange(u))){const v=14+gateHurt(u)/45-at.c*.4-(u.boss?16:0);if(!bestMove||v>bestMove.v)bestMove={v,p,gate:+g}}
    for(const [q,f] of Object.entries(W.fac))if(f.s!==u.s&&f.k!=='함정'&&hexFar(p,+q)===1){const v=({궁노대:26,투석대:30,막사:14,성채:10,태고대:20,진:16,화종:7,화구:9,토루:5})[f.k]-at.c*.4-(u.boss?14:0);if(!bestMove||v>bestMove.v)bestMove={v,p,work:+q}}
  }
  const plot=options.sort((a,b)=>b[0]-a[0])[0]
  if(plot&&(!bestMove||plot[0]>bestMove.v))return [...show,...warPlot(u,plot[2],plot[1])]
  if(bestMove&&bestMove.v>(u.boss?8:1)){
    if(bestMove.p!==u.pos)show.push(...warWalk(u,warPath(range,bestMove.p)));if(!u.men||u.trapped)return show
    if(bestMove.gate!==undefined){hitGate(u,bestMove.gate,show);return show}
    if(bestMove.work!==undefined){if(workAt(bestMove.work))hitWork(u,bestMove.work,show);return show}
    if(bestMove.e.men){
      // The best blow the regiment can afford: harder ones first, unless spirit must be saved.
      const pick=warBestArt(u,bestMove.e)
      if(pick&&pick[0]>.55&&maybe(u.mo>45?.8:.4))return [...show,...warArt(u,bestMove.e,pick[1])]
      return [...show,...warStrike(u,bestMove.e)]}
    return show
  }
  if(u.boss&&u.men<u.max*.55){const safe=[...range].filter(([p,r])=>!r.busy&&!W.fires[p]).map(([p])=>[p,Math.min(...foes.map(f=>hexFar(f.pos,p)))]).sort((a,b)=>b[1]-a[1])[0];if(safe&&safe[0]!==u.pos)return warWalk(u,warPath(range,safe[0]))}
  // Idle hands raise towers where the fighting will be.
  if(W.stock[u.s]>=4&&!u.moved&&foes.some(e=>hexFar(e.pos,u.pos)<=(att?4:6))&&maybe(.4)){
    const kinds=W.craft[u.s]>=45&&W.stock[u.s]>=6?['투석대','궁노대']:['궁노대','태고대','진'],k=anyOf(kinds),near=foes.slice().sort((a,b)=>hexFar(a.pos,u.pos)-hexFar(b.pos,u.pos))[0],spots=hexNear[u.pos].filter(p=>workOk(u,p,k)&&hexNear[p].filter(q=>warOpen(q,u)).length>3&&!(hy(p)===4&&W.g[p+WC]==='g')).sort((a,b)=>hexFar(a,near.pos)-hexFar(b,near.pos))
    if(spots.length)return warBuild(u,spots[0],k)}
  if(!att&&W.stock[u.s]>=2&&u.wit>=70&&hy(u.pos)===5&&maybe(.35)){const p=hexNear[u.pos].find(p=>hy(p)===6&&workOk(u,p,'화종'));if(p!==undefined)return warBuild(u,p,'화종')}
  // Nothing to strike: close the distance, or keep the wall.
  let goal
  if(att){if(u.boss&&W.day<4)return show;const far=warReach(u,60,true);goal=[breached?keepPos:Object.keys(W.gates).map(Number).filter(g=>far.has(g)).sort((a,b)=>far.get(a).c-far.get(b).c)[0]??keepPos,...(breached?[]:[])][0]
    if(far.has(goal)){const line=warPath(far,goal);for(let i=line.length-1;i>=0;i--){const r=range.get(line[i]);if(r&&!r.busy&&!W.fires[line[i]]&&!(u.boss&&hy(line[i])<8&&!breached)){show.push(...warWalk(u,warPath(range,line[i])));break}}
      if(!show.length){const wall=line.find(p=>solidWork(workAt(p))&&workAt(p).s!==u.s);if(wall!==undefined&&hexFar(wall,u.pos)===1){hitWork(u,wall,show);return show}}
      if(!show.length&&!u.boss){const next=[...range].filter(([p,r])=>!r.busy&&!W.fires[p]).sort((a,b)=>hexFar(a[0],goal)-hexFar(b[0],goal))[0];if(next&&hexFar(next[0],goal)<hexFar(u.pos,goal))show.push(...warWalk(u,warPath(range,next[0])))}}
  }else if(!u.boss){
    const near=foes.slice().sort((a,b)=>hexFar(a.pos,u.pos)-hexFar(b.pos,u.pos))[0],spot=[...range].filter(([p,r])=>!r.busy&&(!holds||hy(p)<=5)&&!W.fires[p]).sort((a,b)=>hexFar(a[0],near.pos)-hexFar(b[0],near.pos)+(u.arm==='노'&&W.g[a[0]]==='g'?3:0)-(u.arm==='노'&&W.g[b[0]]==='g'?3:0))[0]
    if(spot&&hexFar(near.pos,u.pos)<9&&hexFar(spot[0],near.pos)<hexFar(u.pos,near.pos))show.push(...warWalk(u,warPath(range,spot[0])))
  }
  return show
}
function hitGate(u,g,show,mul=1){const n=gateHurt(u,mul*mild());W.gates[g]=Math.max(0,W.gates[g]-n);show.push(['gate',u,g,n]);if(!W.gates[g]){wLog('성문이 부서졌습니다!');show.push(['word',g,'성문 돌파!']);for(const v of wUnits(u.s))v.mo=Math.min(120,v.mo+6)}}
// A whole battle with nobody watching; used to weigh the rules.
function warUnseen(){
  let end
  while(!(end=warEnd())){
    warReady(W.side);for(const u of wUnits(W.side)){if(u.men&&!u.acted)warThink(u);if(end=warEnd())return end}
    if(W.side===attackSide())W.side=1-W.side;else{W.side=1-W.side;warDawn()}
  }
  return end
}
