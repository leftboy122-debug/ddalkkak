// 군단 전투: the war of 장수제. Troops of thousands on a field of hexagons, thirty days to decide it.
// The rules live in the first half and never touch the page, so battles can also be fought unseen.
const WC=11,WR=16,warDays=30
const hexDirs=[['동',1,0],['남동',0,1],['남서',-1,1],['서',-1,0],['북서',-1,-1],['북동',0,-1]]
const hx=p=>p%WC,hy=p=>p/WC|0,hp_=(x,y)=>y*WC+x
function hexStep(p,d){const x=hx(p),y=hy(p),odd=y&1,[,dx,dy]=hexDirs[d],nx=x+(dy?dx+odd:dx),ny=y+dy;return nx<0||nx>=WC||ny<0||ny>=WR?-1:hp_(nx,ny)}
const hexNear=Array.from({length:WC*WR},(_,p)=>hexDirs.map((_,d)=>hexStep(p,d)).filter(q=>q>=0))
const hexCube=p=>{const y=hy(p),x=hx(p)-(y-(y&1))/2;return [x,y,-x-y]}
const hexFar=(a,b)=>{const p=hexCube(a),q=hexCube(b);return Math.max(Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]),Math.abs(p[2]-q[2]))}
// 진형: 공격, 방어, 이동, 설명
const warForms={
  어린:[1.08,1.05,0,'고르게 강한 기본 진형'],봉시:[1.28,.86,0,'한 점을 뚫는다 · 공격 크게, 방어 약하게'],추행:[1.16,.95,1,'빠르게 파고든다 · 이동 +1'],학익:[1.1,.96,0,'날개로 감싼다 · 협공 효과 두 배'],
  방원:[.8,1.38,-1,'둥글게 버틴다 · 방어 크게, 이동 −1'],안행:[1.02,.9,0,'비스듬히 펼친다 · 궁병 사거리 +1'],장사:[.85,.88,2,'길게 달린다 · 이동 +2']
}
const warFormFor={군주:'어린',창병:'어린',기병:'추행',궁병:'안행',방패병:'방원',책사:'어린'}
const warArts={기병:['돌격','피해 1.5배 · 적을 한 칸 밀어냄'],창병:['관통','뒤에 선 적까지 꿰뚫음'],궁병:['연사','피해 1.55배의 화살'],방패병:['철벽','다음 차례까지 방어 1.6배 · 사기 +6'],책사:['고무','두 칸 안 아군의 사기 +14 · 혼란 회복'],군주:['고무','두 칸 안 아군의 사기 +14 · 혼란 회복']}
// 계략: 책략 비용, 사거리, 설명
const warPlots={화계:[20,3,'불을 놓는다 · 비와 눈에는 불가, 바람을 타고 번짐'],혼란:[25,3,'이틀 동안 명령을 듣지 못하게 한다'],매도:[14,3,'욕설로 사기를 꺾는다'],격려:[10,3,'아군의 사기를 올리고 혼란을 푼다'],함정:[14,1,'이웃한 빈칸에 구덩이를 판다'],선동:[22,2,'성문지기를 흔들어 성문을 약하게 한다']}
const warSky={clear:'맑음',cloud:'흐림',rain:'비',snow:'눈'}
let W=null,warUI=null
const wUnits=s=>W.units.filter(u=>u.men>0&&(s===undefined||u.s===s))
const wAt=p=>W.units.find(u=>u.men>0&&u.pos===p)
const wBoss=s=>W.units.find(u=>u.s===s&&u.boss)
const wName=u=>u.n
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
  const h=heroes[id],t=gear(h);return {role:h.role,force:h.force,guard:h.guard,wit:st(id,'wit'),level:h.level,atk:(t.attack||0)*.5+(hasArt(id,'맹공')?9:0),def:(t.defense||0)*.5+(hasArt(id,'철벽')?9:0),go:hasArt(id,'신행')?1:0}
}
function warArmy(s,ids,men,plan){
  const list=ids.slice(0,8),want=clamp(Math.ceil(men/3200),men>1500?2:1,5);let k=0
  if(!list.length)list.push(20)
  while(list.length<want){list.push(207);k++}
  const share=list.map((_,i)=>i?1:1.35),sum=share.reduce((a,b)=>a+b,0),roles=['창병','궁병','방패병','기병'];let extra=0
  return list.map((id,i)=>{
    const a=warStat(id),role=id===207?roles[extra++%4]:a.role,n=Math.max(120,Math.round(men*share[i]/sum))
    return {id,n:id===20?'수비대장':id===207?`${role==='궁병'?'궁수대':role==='기병'?'기마대':role==='방패병'?'방패대':'창병대'}`:heroes[id].name,role,s,boss:!i,men:n,max:n,mo:0,f:warFormFor[role],pos:-1,force:a.force,guard:a.guard,wit:a.wit,lv:a.level,xa:a.atk,xd:a.def,go:a.go||0,plan:s===0?plan:null}
  })
}
function newWar(F,plan){
  const T=state.life.towns,{g,gates}=warMap(F),A=F.band?{drill:50,craft:12}:T[F.from],B=T[F.to]
  const us=[...(F.led?[lead]:[]),...F.ids.filter(i=>i!==lead)],ours=F.defend?B.men:F.men,theirs=F.defend?F.men:B.men
  const units=[...warArmy(0,us,ours,plan),...warArmy(1,best(F.foes,8),theirs)],att=F.defend?1:0
  W={v:1,F,plan,g,gates:Object.fromEntries(gates.map(p=>[p,Math.round(420+B.wall*17)])),gateMax:Math.round(420+B.wall*17),day:1,side:att,sky:'clear',wind:[Math.floor(Math.random()*6),1],fires:{},traps:{},units,sp:[0,0],duels:0,start:[ours,theirs],log:[],craft:[],asked:{}}
  const drill=[F.defend?B.drill:A.drill,F.defend?A.drill:B.drill];W.craft=[F.defend?B.craft:A.craft,F.defend?A.craft:B.craft]
  for(const s of [0,1]){
    const mine=units.filter(u=>u.s===s),home=s!==att,wits=mine.map(u=>u.wit).sort((a,b)=>b-a)
    W.sp[s]=Math.round((wits[0]+(wits[1]||30))/3.2)
    const front=plan==='rush'&&s===0?2:0,spots=home?[[5,1],...gates.map(p=>[hx(p),4]),[4,3],[6,3],[2,3],[8,3],[5,3],[1,4],[9,4]]:[[5,15],[5,13],[3,13],[7,13],[4,14],[6,14],[2,14],[8,14],[1,13],[9,13]].map(([x,y],i)=>[x,i?y-front:y])
    let k=0;for(const u of mine){while(k<spots.length&&(!warOpen(hp_(...spots[k]),u)||wAt(hp_(...spots[k]))))k++;u.pos=k<spots.length?hp_(...spots[k]):W.g.split('').findIndex((_,p)=>warOpen(p,u)&&!wAt(p)&&(home?hy(p)<5:hy(p)>11));u.mo=Math.round(48+drill[s]*.28+(plan==='rush'&&s===0?10:0)+(home?5:0))}
  }
  if(att===0)for(let i=0;i<(plan==='scout'?0:2);i++){const spots=[...W.g].flatMap((c,p)=>c==='.'&&hy(p)<9&&!wAt(p)?[p]:[]);if(spots.length)W.traps[anyOf(spots)]=1}
  return W
}
// ---------- moving ----------
function warOpen(p,u){const c=W.g[p];return p>=0&&!'mrw'.includes(c)&&(c!=='g'||W.gates[p]<=0||u.s!==attackSide())}
const warStep=(c,u)=>c==='f'?u.role==='기병'?3:2:c==='h'?2:1
const warMove=u=>Math.max(2,({기병:6,군주:5})[u.role]||4)+warForms[u.f][2]+u.go+(u.plan==='scout'?1:0)
// Cost and path to every hex within reach. Enemies nearby stop a march.
function warReach(u,limit=warMove(u),ghost){
  const out=new Map([[u.pos,{c:0,from:-1}]]),open=[u.pos]
  while(open.length){
    open.sort((a,b)=>out.get(a).c-out.get(b).c);const p=open.shift(),at=out.get(p)
    if(p!==u.pos&&!ghost&&hexNear[p].some(q=>{const e=wAt(q);return e&&e.s!==u.s}))continue
    for(const q of hexNear[p]){
      const e=wAt(q);if(ghost?W.g[q]==='m'||W.g[q]==='r'||W.g[q]==='w':!warOpen(q,u)||e&&e.s!==u.s)continue
      const c=at.c+warStep(W.g[q],u)+(ghost?(W.g[q]==='g'&&W.gates[q]>0&&u.s===attackSide()?5:0)+(e&&e!==u?2:0):0)
      if(c<=limit&&(!out.has(q)||out.get(q).c>c)){out.set(q,{c,from:p});if(!open.includes(q))open.push(q)}
    }
  }
  if(!ghost)for(const p of [...out.keys()])if(p!==u.pos&&wAt(p))out.get(p).busy=true
  return out
}
const warPath=(reach,p)=>{const path=[];for(let k=p;k!==-1;k=reach.get(k).from)path.unshift(k);return path.slice(1)}
const warRange=u=>u.role==='궁병'?u.f==='안행'?3:2:1
const inReach=(u,t,at=u.pos)=>hexFar(at,t)<=warRange(u)
// ---------- striking ----------
const typeEdge=(a,b)=>({창병:'기병',기병:'궁병',궁병:'창병'})[a]===b?1.2:({창병:'기병',기병:'궁병',궁병:'창병'})[b]===a?.88:1
const coverAt=p=>({f:1.16,h:1.2,c:1.08,g:1.5,k:1.3,q:1.12,b:.85})[W.g[p]]||1
function warHurt(a,b,mul=1,at=a.pos){
  const near=hexFar(at,b.pos)<=1,pals=near?hexNear[b.pos].filter(p=>{const e=wAt(p);return e&&e!==a&&e.s===a.s}).length:0
  const atk=(a.force*.5+a.guard*.3+a.lv+a.xa+20)*warForms[a.f][0]*(a.plan==='rush'?1.07:1)*(['책사','군주'].includes(a.role)?.88:1)*(a.role==='궁병'&&near?.75:1)*(1+W.craft[a.s]/420)
  const def=(b.guard*.55+b.force*.2+b.lv+b.xd+20)*warForms[b.f][1]*coverAt(b.pos)*(b.role==='방패병'?1.14:1)*(b.shield?1.6:1)*(b.plan==='guard'?1.1:1)
  return Math.round(a.men**.82*.66*atk/def*(.55+a.mo/111)*typeEdge(a.role,b.role)*(1+Math.min(3,pals)*(a.f==='학익'?.18:.09))*(b.conf?1.25:1)*mul)
}
const gateHurt=(u,mul=1)=>Math.round(u.men**.82*.42*(['창병','방패병'].includes(u.role)?1.35:u.role==='궁병'?.45:u.role==='기병'?.7:.9)*(1+W.craft[u.s]/200)*(.6+u.mo/125)*warForms[u.f][0]*mul)
const wLog=t=>{W.log.push(t);if(W.log.length>40)W.log.shift()}
function warWound(b,n,by,morale=0){
  n=Math.min(b.men,Math.max(1,Math.round(n)));b.men-=n;b.mo=clamp(b.mo-morale-2-Math.round(14*n/b.max),0,120)
  if(b.men<=Math.max(60,b.max*.06)||b.mo<=0){b.left=b.men;b.men=0;wLog(`${b.n} 부대가 무너졌습니다.`);for(const u of wUnits(b.s))u.mo=Math.max(1,u.mo-(b.boss?25:7));if(by){by.mo=Math.min(120,by.mo+9);by.kills=(by.kills||0)+1}for(const u of wUnits(1-b.s))u.mo=Math.min(120,u.mo+3)}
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
// Every deed returns a list of things to show: [kind, ...].
function warStrike(a,b,mul=1,noCounter){
  const show=[],far=hexFar(a.pos,b.pos),n=warWound(b,warHurt(a,b,mul*mild()),a);show.push(['hit',a,b,n]);a.mo=Math.min(120,a.mo+1)
  if(b.men&&!noCounter&&!b.conf&&far<=warRange(b)&&!(b.role==='궁병'&&far===1&&Math.random()<.3)){const c=warWound(a,warHurt(b,a,.52*mild()),b);show.push(['hit',b,a,c])}
  return show
}
function warArt(a,b){
  const name=warArts[a.role][0];a.mo-=12
  if(name==='철벽'){a.shield=true;a.mo+=18;return [['cry',a,name]]}
  if(name==='고무'){for(const u of wUnits(a.s))if(hexFar(u.pos,a.pos)<=2){u.mo=Math.min(120,u.mo+(u===a?18:14));u.conf=0}return [['cry',a,name]]}
  const show=[['cry',a,name]]
  if(name==='돌격'){show.push(...warStrike(a,b,1.5));if(b.men){const d=hexDirs.findIndex((_,k)=>hexStep(a.pos,k)===b.pos),q=d<0?-1:hexStep(b.pos,d);if(q>=0&&warOpen(q,b)&&!wAt(q)){show.push(['push',b,b.pos,q]);b.pos=q}}}
  if(name==='관통'){const d=hexDirs.findIndex((_,k)=>hexStep(a.pos,k)===b.pos),q=d<0?-1:hexStep(b.pos,d),c=q>=0&&wAt(q);show.push(...warStrike(a,b,1.18));if(c&&c.s!==a.s)show.push(['hit',a,c,warWound(c,warHurt(a,c,.8*mild(),b.pos),a)])}
  if(name==='연사')show.push(...warStrike(a,b,1.55,true))
  return show
}
const plotOdds=(a,b,name)=>name==='격려'||name==='함정'?1:clamp(({화계:.6,혼란:.4,매도:.62,선동:.45})[name]+(a.wit-(b?b.wit:68))/110+(a.plan==='fire'&&name==='화계'?.2:0)+(hasPlotter(a)?.1:0)+(b?.conf?.1:0),.06,.96)
const hasPlotter=u=>wReal(u)&&hasArt(u.id,'귀모')
const wetSky=()=>W.sky==='rain'||W.sky==='snow'
function plotFits(a,p,name){
  const e=wAt(p),d=hexFar(a.pos,p);if(d>warPlots[name][1])return false
  if(name==='화계')return !wetSky()&&d>0&&!'mrwgck'.includes(W.g[p])&&!W.fires[p]&&!(e&&e.s===a.s)
  if(name==='혼란')return !!e&&e.s!==a.s&&!e.conf
  if(name==='매도')return !!e&&e.s!==a.s
  if(name==='격려')return !!e&&e.s===a.s
  if(name==='함정')return d===1&&!e&&'.fhb'.includes(W.g[p])&&!W.traps[p]
  return a.s===attackSide()&&W.g[p]==='g'&&W.gates[p]>0
}
function warPlot(a,p,name){
  const b=wAt(p),ok=Math.random()<plotOdds(a,b,name);W.sp[a.s]-=warPlots[name][0]
  if(!ok){wLog(`${a.n}의 ${name}이 실패했습니다.`);return [['cry',a,name],['word',p,'실패']]}
  wLog(`${a.n}의 ${name} 성공.`)
  if(name==='화계'){W.fires[p]=3;const show=[['cry',a,name]];if(b)show.push(['hit',a,b,warWound(b,b.men*(.07+a.wit/1600),a,5)]);return show}
  if(name==='혼란'){b.conf=2;b.mo=Math.max(1,b.mo-5);return [['cry',a,name],['word',p,'혼란']]}
  if(name==='매도'){const n=Math.round(12+a.wit/9);b.mo-=n;if(b.mo<=0)warWound(b,1,a);return [['cry',a,name],['word',p,'사기 −'+n]]}
  if(name==='격려'){const n=Math.round(10+a.wit/9);b.mo=Math.min(120,b.mo+n);b.conf=0;return [['cry',a,name],['word',p,'사기 +'+n]]}
  if(name==='함정'){W.traps[p]=a.s+1;return [['cry',a,name]]}
  const n=Math.round(W.gateMax*(.16+a.wit/700));W.gates[p]=Math.max(0,W.gates[p]-n);return [['cry',a,name],['word',p,W.gates[p]?'성문 −'+n:'성문이 열렸다!']]
}
// Walk along a path; a hidden pit ends it.
function warWalk(u,path){
  const show=[],from=u.pos;let done=[]
  for(const p of path){done.push(p);if(W.traps[p]&&W.traps[p]!==u.s+1&&!wAt(p)){u.pos=p;delete W.traps[p];show.push(['walk',u,from,done]);const n=warWound(u,u.men*.09,null,4);show.push(['word',p,'함정!'],['hit',null,u,n]);u.trapped=true;return show}}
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
  const show=[],a=attackSide()
  for(const [k,left] of Object.entries(W.fires)){
    const p=+k,u=wAt(p);if(u)show.push(['hit',null,u,warWound(u,u.men*.055,null,5)])
    if(wetSky()||left<=1){delete W.fires[p];continue}
    W.fires[p]--
    for(let d=0;d<6;d++){const q=hexStep(p,d),c=q>=0?W.g[q]:'m',gap=Math.min((d-W.wind[0]+6)%6,(W.wind[0]-d+6)%6);if('.fhq'.includes(c)&&!W.fires[q]&&maybe((gap?gap===1?.08:0:.2)*W.wind[1]*(c==='f'?1.7:.8)))W.fires[q]=3}
  }
  const camp=wAt(hp_(5,15));if(camp&&camp.s!==a){for(const u of wUnits(a))u.mo=Math.max(1,u.mo-9);wLog('본진을 빼앗겨 공격군의 사기가 떨어집니다.')}
  if(W.day>18)for(const u of wUnits(a))u.mo=Math.max(1,u.mo-1)
  for(const u of wUnits()){if(u.boss)for(const v of wUnits(u.s))if(hexFar(u.pos,v.pos)<=2)v.mo=Math.min(100,Math.max(v.mo,v.mo+1))}
  W.day++;warSkyTurn()
  for(const s of [0,1]){const w=wUnits(s).map(u=>u.wit).sort((x,y)=>y-x);W.sp[s]=Math.min(100,W.sp[s]+Math.round(5+((w[0]||0)+(w[1]||0))/26))}
  return show
}
function warReady(s){for(const u of wUnits(s)){u.moved=u.acted=u.trapped=u.formed=u.shield=false;u.was=undefined;if(u.conf>0){u.conf--;u.acted=u.moved=true}}}
// ---------- duels ----------
const duelForce=u=>u.force+u.lv+(wReal(u)?(hasArt(u.id,'일기')?12:0)+(gear(heroes[u.id]).duel||0)*.5:0)
const canDare=(a,b)=>wReal(a)&&wReal(b)&&!a.dared&&hexFar(a.pos,b.pos)===1&&!b.conf
const dareOdds=(a,b)=>clamp(.62+(duelForce(b)-duelForce(a))/45,.08,.95)
function duelSettle(a,b,aWins){
  const [w,l]=aWins?[a,b]:[b,a];w.mo=Math.min(120,w.mo+16);W.duels+=w.s===0?1:0
  wLog(`일기토에서 ${w.n}${josa(w.n,'이','가')} ${l.n}${josa(l.n,'을','를')} 이겼습니다.`)
  return [['word',l.pos,'일기토 패배'],['hit',w,l,warWound(l,l.men*.2,w,28)]]
}
// ---------- the other commander ----------
function warThink(u){
  const foes=wUnits(1-u.s),att=u.s===attackSide(),show=[],strong=wTotal(u.s)/Math.max(1,wTotal(1-u.s)),breached=Object.values(W.gates).some(h=>h<=0)
  const holds=!att&&!breached&&strong<1.35,range=warReach(u),keepPos=hp_(5,1)
  // A word in the right ear first.
  const plots=Object.keys(warPlots).filter(n=>W.sp[u.s]>=warPlots[n][0]);let options=[]
  if(u.wit>=62&&maybe(.5))for(const n of plots)for(let p=0;p<WC*WR;p++)if(plotFits(u,p,n)){
    const e=wAt(p),o=plotOdds(u,e,n);let v=0
    if(n==='화계')v=e?o*(W.g[p]==='f'?55:36):0;if(n==='혼란')v=e?o*34*(e.men/Math.max(1,wTotal(1-u.s)))*3:0;if(n==='매도')v=e?o*(e.mo<35?44:17):0
    if(n==='격려')v=e.conf?44:e.mo<38?36:0;if(n==='선동')v=o*38;if(v>22)options.push([v+roll(0,8),n,p])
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
    if(att)for(const g of Object.keys(W.gates))if(W.gates[g]>0&&hexFar(p,+g)<=(u.role==='궁병'?2:1)){const v=14+gateHurt(u)/45-at.c*.4-(u.boss?16:0);if(!bestMove||v>bestMove.v)bestMove={v,p,gate:+g}}
  }
  const plot=options.sort((a,b)=>b[0]-a[0])[0]
  if(plot&&(!bestMove||plot[0]>bestMove.v))return [...show,...warPlot(u,plot[2],plot[1])]
  if(bestMove&&bestMove.v>(u.boss?8:1)){
    if(bestMove.p!==u.pos)show.push(...warWalk(u,warPath(range,bestMove.p)));if(!u.men||u.trapped)return show
    if(bestMove.gate!==undefined){hitGate(u,bestMove.gate,show);return show}
    if(bestMove.e.men){
      const name=warArts[u.role][0];if(['돌격','관통','연사'].includes(name)&&u.mo>52&&maybe(.45))return [...show,...warArt(u,bestMove.e)]
      return [...show,...warStrike(u,bestMove.e)]}
    return show
  }
  if(u.boss&&u.men<u.max*.55){const safe=[...range].filter(([p,r])=>!r.busy&&!W.fires[p]).map(([p])=>[p,Math.min(...foes.map(f=>hexFar(f.pos,p)))]).sort((a,b)=>b[1]-a[1])[0];if(safe&&safe[0]!==u.pos)return warWalk(u,warPath(range,safe[0]))}
  if(['철벽','고무'].includes(warArts[u.role][0])&&u.mo>50&&foes.some(e=>hexFar(e.pos,u.pos)<=3)&&maybe(.5))return warArt(u)
  // Nothing to strike: close the distance, or keep the wall.
  let goal
  if(att){if(u.boss&&W.day<4)return show;const far=warReach(u,60,true);goal=[breached?keepPos:Object.keys(W.gates).map(Number).filter(g=>far.has(g)).sort((a,b)=>far.get(a).c-far.get(b).c)[0]??keepPos,...(breached?[]:[])][0]
    if(far.has(goal)){const line=warPath(far,goal);for(let i=line.length-1;i>=0;i--){const r=range.get(line[i]);if(r&&!r.busy&&!W.fires[line[i]]&&!(u.boss&&hy(line[i])<8&&!breached)){show.push(...warWalk(u,warPath(range,line[i])));break}}
      if(!show.length&&!u.boss){const next=[...range].filter(([p,r])=>!r.busy&&!W.fires[p]).sort((a,b)=>hexFar(a[0],goal)-hexFar(b[0],goal))[0];if(next&&hexFar(next[0],goal)<hexFar(u.pos,goal))show.push(...warWalk(u,warPath(range,next[0])))}}
  }else if(!u.boss){
    const near=foes.slice().sort((a,b)=>hexFar(a.pos,u.pos)-hexFar(b.pos,u.pos))[0],spot=[...range].filter(([p,r])=>!r.busy&&(!holds||hy(p)<=5)&&!W.fires[p]).sort((a,b)=>hexFar(a[0],near.pos)-hexFar(b[0],near.pos)+(u.role==='궁병'&&W.g[a[0]]==='g'?3:0)-(u.role==='궁병'&&W.g[b[0]]==='g'?3:0))[0]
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
