// War beyond the sea: declare it, take a country fortress by fortress, govern it, and hold it.
// state.voyage.war   {나라:{took, since, by}}  countries we are fighting; `by` is an occupier other than its own king
// state.voyage.lands {나라:{men, gov, calm, tax}} countries under our banner
// state.voyage.raid  {from, key, due}          an enemy column on its way to one of them
// state.voyage.siege {kind:'siege'|'guard', key} the battle being fought
const strongholds={
  고구려:['비사성','국내성'],부여:['송화강 목책'],백제:['관미성'],신라:['사벌성'],가야:['대야성'],왜:['이토국 해자'],흉노:['고궐 요새','하란산 진영'],
  상웅:['얄룽 고개','푸란 산성'],월남:['뚱산 산채'],부남:['앙코르보레이'],쿠샨:['탁실라','카이버 관문'],체라:['카루르'],
  페르시아:['헤카톰필로스','엑바타나','티그리스 방어선'],로마:['브룬디시움','네아폴리스','아피아 가도 진영'],팔미라:['두라 에우로포스','에메사'],
  브리튼:['두로베르눔','카물로두눔'],시베리아:['앙가라 목책'],테오티우아칸:['촐룰라','태양문 진지'],마야:['와샥툰','칼라크물'],모체:['치카마 요새','시판'],
  알렉산드리아:['펠루시온','멤피스'],악숨:['아둘리스','예하'],고트:['드네스트르 목책','올비아'],대평원:['미주리 목책'],'꿈의 대륙':['가시나무 방벽']
}
const lands=()=>state.voyage?state.voyage.lands??={}:{}
const atWar=k=>!!state.voyage?.war?.[k]&&!voyageDone().has(k)
const fortsOf=k=>[...strongholds[k],nations[k].city]
const nextFort=k=>fortsOf(k)[Math.min(state.voyage.war[k].took,strongholds[k].length)]
// Who holds the walls: the country's own king, or the neighbour that drove us out.
const keeperOf=k=>state.voyage.war?.[k]?.by||k
const siege=()=>sortie==='world'&&worldFoe!=='해적'?state.voyage?.siege:null
const taxes=[['가벼운 세금',.7,4],['보통 세금',1,1],['무거운 세금',1.45,-5]]
function landYield(k){
  const l=lands()[k],n=nations[k].power,h=heroes[l.gov],ease=.35+.65*l.calm/100,rate=taxes[l.tax??1][1]
  return [Math.round((n*38+(h?h.guard*2:0))*ease*rate),Math.round((n*26+(h?h.guard*1.4:0))*ease*rate),Math.round((n*6+(h?h.force/3:0))*ease)]
}
function worldIncome(){
  const sum=[0,0,0]
  if(state.voyage)for(const k of Object.keys(lands()))landYield(k).forEach((v,i)=>sum[i]+=v)
  return sum
}
const landPower=k=>{const l=lands()[k],h=heroes[l.gov];return Math.round(l.men/28+(h?(h.guard+h.force)/22:0)+l.calm/22)}
const raidPower=from=>Math.round(nations[from].power*1.15+4)
function worldTitle(){
  const s=siege()
  if(!s)return worldRival().name+' 소탕'
  return s.kind==='guard'?`${nations[s.key].city} 수성전`:`${nextFort(s.key)} 공략전`
}
function worldCry(){
  const s=siege(),h=lateOfficers[nations[worldFoe].lord]
  if(!s)return nations[worldFoe].greet
  if(s.kind==='guard')return `${s.key}의 성문을 열어라! 바다 건너온 자들이 새 깃발에 익숙해지기 전에!`
  const took=state.voyage.war[s.key].took,left=strongholds[s.key].length-took
  return left>1?`여기는 ${worldFoe}의 문턱이다. 한 걸음도 거저 내주지 않겠다!`:left===1?`${nextFort(s.key)}까지 왔는가. 이 너머는 내 도읍이다. 모두 방패를 붙여라!`:
    `${h.name}, 여기 있다! 도읍의 돌 하나까지 나와 함께 싸운다!`
}
// ---------- Declaring and advancing ----------
function declareWar(k){
  const v=state.voyage,t=nations[k],h=lateOfficers[t.lord]
  if(atWar(k))return warTable(k)
  notice(`${k}에 선전포고`,`<div class="fieldBrief"><img src="${face(t.lord)}" alt=""><div><b>${h.name}</b><p>${strongholds[k].join(' · ')}을 지나 도읍 <b>${t.city}</b>까지, 성 ${fortsOf(k).length}곳을 차례로 빼앗아야 합니다. 도읍의 전력은 ${t.power}단계, 주력은 ${h.role}입니다.</p><strong>친교가 사라지고, 가까운 나라들도 경계하기 시작합니다.</strong></div></div>`,'전쟁을 시작한다',()=>{
    (v.war??={})[k]={took:0,since:dateKey()};v.rel[k]=0
    const wary=Object.keys(nations).filter(q=>q!==k&&!voyageDone().has(q)&&span(nations[q],t)<16)
    for(const q of wary)v.rel[q]=Math.max(0,(v.rel[q]||0)-8)
    state.records.push({title:`${k}에 선전포고`,note:`${state.year}년 ${state.month}월${wary.length?' · '+wary.slice(0,3).join(' · ')+'도 군사를 모으기 시작했다.':''}`})
    laid='';store()
    playScene(`${k} · 선전포고`,[
      [t.set,t.lord,'어제까지는 손님의 신을 벗겨 주었소. 오늘부터는 성문에서 만납시다.',[[lead,40,64],[t.lord,62,66]]],
      [t.set,lead,'백성의 집과 밭은 건드리지 않겠소. 그것 하나는 싸우기 전에 약속하오.',[[lead,40,64],[t.lord,62,66]],'bow'],
      ['tent',state.deployed.find(i=>i!==lead)??lead,`첫 목표는 ${nextFort(k)}입니다. 길은 하나, 성은 ${fortsOf(k).length}곳. 서두르지 말고 하나씩 가지요.`,[[lead,40,64],[state.deployed.find(i=>i!==lead)??lead,60,66]].filter(([w],i,a)=>!i||w!==a[0][0])]
    ],()=>{enterPort(k);warTable(k)})
  })
}
function chain(k){
  const w=state.voyage.war?.[k],took=voyageDone().has(k)?9:w?.took||0
  return `<ol class="forts">${fortsOf(k).map((n,i)=>`<li class="${i<took?'ours':i===took&&w?'next':''}">${toolIcon(i===fortsOf(k).length-1?'castle':'flag')}<b>${n}</b><small>${i<took?'점령':i===took&&w?'다음 목표':'적의 성'}</small></li>`).join('')}</ol>`
}
function surrenderOdds(k){
  const w=state.voyage.war[k],n=fortsOf(k).length
  if(w.took<n-1)return 0
  return Math.max(5,Math.min(90,Math.round(20+state.fame*.7+lands_count()*3-nations[k].power*2)))
}
const lands_count=()=>Object.keys(lands()).length
function warTable(k){
  const v=state.voyage,w=v.war[k],t=nations[k],foe=nations[keeperOf(k)],h=lateOfficers[foe.lord],odds=surrenderOdds(k)
  worldFoe=foe.key;v.siege={kind:'siege',key:k}
  const power=siegePower(k);delete v.siege
  const asked=v.asked['w'+k]===dateKey()
  panel(`${k} 전선`,`<div class="brief"><img src="${face(foe.lord)}" alt=""><div><b>${h.name}</b><p>${w.by?`${w.by}의 군대가 ${t.city}을 점거하고 있습니다.`:w.took?`${h.name}의 군대가 ${nextFort(k)}으로 물러나 전열을 다시 세웠습니다.`:`${h.name}의 군대가 ${nextFort(k)}에서 기다립니다.`}</p></div></div>
    ${chain(k)}
    <button class="plan" id="storm" ${state.rice<60?'disabled':''}>${nextFort(k)} 공략<small>적 전력 ${power}단계 · 군량 60 사용 · 보유 ${state.rice}</small></button>
    <button class="plan" id="summon" ${!odds||asked?'disabled':''}>항복을 권한다<small>${!odds?'도읍만 남겼을 때 권할 수 있습니다':asked?'다음 달에 다시 사자를 보낼 수 있습니다':`성공 확률 ${odds}% · 명성과 다스리는 나라가 많을수록 높아집니다`}</small></button>
    ${w.by?'':`<button class="plan" id="peace" ${state.gold<300?'disabled':''}>강화를 맺는다 · 금 300<small>빼앗은 성을 돌려주고 전쟁을 끝냅니다. 친교 15에서 다시 시작합니다</small></button>`}`)
  $('#storm').onclick=()=>{$('#panel').close();openSiege('siege',k)}
  $('#summon').onclick=()=>{
    v.asked['w'+k]=dateKey();$('#panel').close()
    const yes=chance(41+t.lord,100)<odds,marks=[[lead,40,64],[foe.lord,61,66]]
    playScene(`${k} · 항복 권고`,[
      [t.set,lead,'성벽은 아직 높소. 그러나 성안의 우물이 말랐다는 것도 아오. 더 싸우면 죽는 것은 병사들뿐이오.',marks],
      yes?[t.set,foe.lord,'……물동이를 든 아이들이 줄을 서 있더군. 좋소. 문을 여시오. 그 아이들부터 마시게 해 주시오.',marks,'bow']:
        [t.set,foe.lord,'목마른 것은 참을 수 있어도 무릎이 시린 것은 못 참겠소. 돌아가시오. 내일 성벽에서 봅시다.',marks]
    ],()=>{store();if(yes){worldFoe=foe.key;conquer(k,'항복을 받아들여 피를 흘리지 않고 입성했습니다. 명성 +6');state.fame+=6;store()}else{enterPort(k);warTable(k)}})
  }
  if($('#peace'))$('#peace').onclick=()=>{state.gold-=300;delete v.war[k];v.rel[k]=15;laid='';store();updateHUD();$('#panel').close();enterPort(k);toast(`${k}${josa(k,'과','와')} 강화를 맺었습니다.`)}
}
function siegePower(k){
  const w=state.voyage.war[k],left=strongholds[k].length-w.took
  return Math.max(4,nations[keeperOf(k)].power+3-left*2)
}
const worldPower=()=>worldFoe==='해적'?8+Math.min(8,state.voyage.found.length>>2):siege()?.kind==='siege'?siegePower(siege().key):nations[worldFoe].power+1
const worldClimate=()=>worldFoe==='해적'?'green':nations[siege()?.key||worldFoe].climate
function openSiege(kind,k){
  const v=state.voyage
  v.siege={kind,key:k}
  worldBattle(kind==='guard'?v.raid.from:keeperOf(k),kind==='guard'?nations[k].city:nextFort(k))
}
function worldResult(win,note){
  const v=state.voyage,s=siege(),back=k=>openVoyage().then(()=>k&&enterPort(k))
  delete v.siege
  if(!s){
    if(!win){v.food=Math.max(20,v.food*.6);store();return notice('퇴각','배 한 척을 내주고 안개 속으로 빠져나왔습니다.','바다로',()=>back(),true)}
    state.gold+=320;state.fame+=2;rumours(2);store()
    return notice('해적 소탕',`해적의 해도와 금 320을 얻었습니다.<p>${note}</p>`,'항해 계속',()=>back(),true)
  }
  const k=s.key,t=nations[k],foe=worldFoe,h=lateOfficers[nations[foe].lord]
  if(s.kind==='guard'){
    delete v.raid
    if(!win){const text=lose(k,foe);store();return notice('수성 실패',text,'바다로',()=>back(),true)}
    lands()[k].calm=Math.min(100,lands()[k].calm+10);lands()[k].men+=60;state.fame+=3
    ;(v.war??={})[foe]??={took:0,since:dateKey()}
    state.records.push({title:`${t.city} 수성`,note:`${foe}군 격퇴`,win:true});laid='';store()
    return notice('수성 성공',`${foe}군이 ${t.city}에서 물러갔습니다. 민심 +10 · 주둔군 +60 · 명성 +3<p>${note}</p><p><b>${foe}${josa(foe,'과','와')} 전쟁이 시작되었습니다.</b> 이제 반격할 수 있습니다.</p>`,'항해 계속',()=>back(),true)
  }
  if(!win){v.food=Math.max(20,v.food*.6);store();return notice('퇴각',`${nextFort(k)}의 성문이 닫혔습니다. 빼앗은 성은 그대로 우리 것이니 전열을 가다듬고 다시 오세요.`,'진영으로',()=>back(k),true)}
  const fort=nextFort(k),w=v.war[k]
  if(w.took>=strongholds[k].length)return conquer(k,note)
  w.took++
  const loot=nations[k].power*22;state.gold+=loot;state.fame+=1
  state.records.push({title:`${fort} 점령`,note:`${state.year}년 ${state.month}월 · ${k} 전선`,win:true})
  laid='';store()
  playScene(`${k} · ${fort} 점령`,[
    ['plain',null,`${fort}의 망루에 ${heroes[lead].name}군의 깃발이 올랐다. ${h.name}의 군대는 밤을 틈타 ${nextFort(k)}${josa(nextFort(k),'으로','로')} 물러났다.`],
    ['tent',state.deployed.find(i=>i!==lead)??lead,w.took>=strongholds[k].length?`이제 도읍 ${t.city}만 남았습니다. 항복을 권해 보시겠습니까, 그대로 밀고 갈까요?`:`다음은 ${nextFort(k)}입니다. 적은 뒤로 갈수록 단단해질 겁니다.`]
  ],()=>notice(`${fort} 점령`,`${chain(k)}<p>노획한 금 +${loot} · 명성 +1</p><p>${note}</p>`,'다음 작전',()=>back(k).then(()=>warTable(k)),true))
}
// ---------- A country changes hands ----------
function conquer(k,note){
  const v=state.voyage,t=nations[k],h=lateOfficers[t.lord],w=v.war[k],again=!!w?.by
  delete v.war[k]
  const prize=welcome(k,'taken')
  lands()[k]={men:200,calm:again?55:42,tax:1}
  store()
  const back=()=>openVoyage().then(()=>{enterPort(k);checkWorldEnd()}),[g,r,m]=landYield(k)
  const end=()=>notice(`${k} 정복`,`<div class="findCard"><img src="assets/set-${t.set}.webp" alt=""><h2>${t.city} 입성</h2><p>매달 금 +${g} · 군량 +${r} · 예비병 +${m}</p>${again?'':`<p>${h.name} 합류</p>`}${prize?`<p class="prize">유물 · <b>${relics[prize]}</b></p>`:''}<p>${note}</p><small>영토 ${lands_count()} · 우방 ${v.ally.length} / ${Object.keys(nations).length}</small></div>`,'입성',back,true)
  if(again)return end()
  playScene(`${k} · 싸움이 끝난 뒤`,[
    [t.set,null,`${t.city}의 북이 멎었다. 병사들은 서로의 물통을 바꿔 마셨다.`],
    [t.set,t.lord,t.yielded,[[lead,40,64],[t.lord,60,68]],'bow'],
    [t.set,lead,'성문에는 우리 깃발을 걸겠소. 그러나 이 나라의 말과 노래는 그대로 두겠소. 다스리는 법은 그대가 가르쳐 주시오.',[[lead,42,64],[t.lord,60,68]]]
  ],end)
}
function lose(k,from){
  const v=state.voyage,l=lands()[k]
  const men=Math.round(l.men*.5);state.reserve+=men;delete lands()[k]
  v.taken=v.taken.filter(q=>q!==k)
  ;(v.war??={})[k]={took:strongholds[k].length,since:dateKey(),by:from}
  v.war[from]??={took:0,since:dateKey()}
  laid=''
  const text=`${nations[k].city}이 ${from}군에게 넘어갔습니다. 수비대 ${men}명은 빠져나와 예비병으로 돌아왔습니다. 도읍 한 곳만 되찾으면 ${k}${josa(k,'을','를')} 회복합니다.`
  state.records.push({title:`${nations[k].city} 함락`,note:text})
  return text
}
// ---------- The turning of the month ----------
function worldMonth(){
  const v=state.voyage;if(!v)return
  const news=v.news=[],mine=Object.keys(lands())
  for(const k of mine){
    const l=lands()[k];l.calm=Math.max(0,Math.min(100,l.calm+taxes[l.tax??1][2]+(heroes[l.gov]?2:0)))
    if(l.calm>=45&&l.men<600)l.men+=heroes[l.gov]?18:8
    if(l.calm<20&&l.men>40){const n=Math.round(l.men*.3);l.men-=n;l.calm+=15;news.push(`${k}에서 민란이 일어나 주둔군 ${n}명을 잃었습니다. 세금을 낮추거나 구휼하세요.`)}
  }
  if(v.raid&&dateKey()>=v.raid.due){
    const {from,key}=v.raid;delete v.raid
    if(lands()[key]){
      const [a,b]=[landPower(key),raidPower(from)]
      if(a>=b){const n=Math.round(lands()[key].men*.2);lands()[key].men-=n;news.push(`${key} 수비대가 ${from}군을 물리쳤습니다. 손실 ${n}명`)}
      else news.push(lose(key,from))
    }
  }
  if(v.raid||!mine.length)return
  // Countries at war strike first; strong ones left out in the cold come later.
  const angry=Object.keys(nations).filter(q=>!voyageDone().has(q)&&(atWar(q)||mine.length>2&&nations[q].power>=12&&(v.rel[q]||0)<10))
  if(!angry.length||chance(53,100)>=16+4*Math.min(5,mine.length))return
  const from=angry[chance(59,angry.length)],key=mine.slice().sort((a,b)=>span(nations[a],nations[from])-span(nations[b],nations[from]))[0]
  if(span(nations[key],nations[from])>70)return
  v.raid={from,key,due:dateKey()+2}
  news.push(`${from}의 군대가 ${key}${josa(key,'으로','로')} 향하고 있습니다. 두 달 안에 닿습니다.`)
}
function tellWorld(){
  const v=state.voyage,news=v?.news
  if(!news?.length)return
  const raid=v.raid;delete v.news;store()
  notice('바다 건너 급보',news.map(n=>`<p>${n}</p>`).join('')+(raid?raidLine():''),raid?'세계 정세':'확인',raid?worldTable:undefined)
}
const raidLine=()=>{const {from,key}=state.voyage.raid,a=landPower(key),b=raidPower(from);return `<p class="prize">${key} 수비 ${a} 대 ${from}군 ${b} · ${a>=b?'맡겨 두어도 막을 수 있습니다':'이대로면 함락됩니다'}</p>`}
// ---------- The state of the world ----------
function worldTable(){
  const v=state.voyage,done=voyageDone(),mine=Object.keys(lands()),[g,r,m]=worldIncome()
  const rows=Object.keys(nations).filter(k=>v.known.includes(k)||done.has(k))
  const rank=k=>lands()[k]?0:atWar(k)?1:done.has(k)?2:3
  rows.sort((a,b)=>rank(a)-rank(b)||nations[a].power-nations[b].power)
  panel('세계 정세',`<div class="realmBanner"><b>영토 ${mine.length} · 우방 ${v.ally.length} · 남은 나라 ${Object.keys(nations).length-done.size}</b><p>해외 수입 매달 금 +${g} · 군량 +${r} · 예비병 +${m}</p></div>
    ${v.raid?`<h4>급보 · ${v.raid.from}군 접근 중</h4>${raidLine()}<button class="plan" id="defend" ${state.rice<60?'disabled':''}>${nations[v.raid.key].city}에서 직접 막는다<small>군량 60 사용 · 5턴을 버티면 승리</small></button><button class="plan" id="reinforce" ${state.reserve<200?'disabled':''}>원군 200명을 보낸다<small>예비병 ${state.reserve}</small></button>`:''}
    <div class="officerList">${rows.map(k=>`<button data-nation="${k}"><img class="wide" loading="lazy" src="assets/set-${nations[k].set}.webp" alt=""><span>${k} · ${nations[k].city}<small>${lands()[k]?`우리 영토 · 민심 ${lands()[k].calm} · 주둔 ${lands()[k].men}`:atWar(k)?`전쟁 중 · ${v.war[k].by?v.war[k].by+'이 점거 · ':''}성 ${v.war[k].took}/${fortsOf(k).length} 점령`:done.has(k)?'동맹':`전력 ${nations[k].power} · 성 ${fortsOf(k).length}곳 · 친교 ${v.rel[k]||0}`}</small></span><b>${lands()[k]?'다스리기':'항로'} ›</b></button>`).join('')}</div>`)
  if($('#defend'))$('#defend').onclick=()=>{$('#panel').close();openSiege('guard',v.raid.key)}
  if($('#reinforce'))$('#reinforce').onclick=()=>{state.reserve-=200;lands()[v.raid.key].men+=200;store();updateHUD();worldTable()}
  for(const b of document.querySelectorAll('[data-nation]'))b.onclick=()=>{const k=b.dataset.nation;if(lands()[k])return govern(k);$('#panel').close();steer(nations[k],k)}
}
function govern(k){
  const l=lands()[k],t=nations[k],h=heroes[l.gov],[g,r,m]=landYield(k)
  panel(`${k} 통치`,`<div class="brief"><img src="${h?face(l.gov):face(t.lord)}" alt=""><div><b>${h?`총독 ${h.name}`:'총독 미임명'}</b><p>매달 금 +${g} · 군량 +${r} · 예비병 +${m}</p><i class="affinity" style="--p:${l.calm}%"></i><small>민심 ${l.calm} · 주둔군 ${l.men} · 수비력 ${landPower(k)}</small></div></div>
    <button class="plan" id="viceroy">총독을 ${h?'바꾼다':'임명한다'}<small>통솔은 수입에, 무력과 통솔은 수비에 보탬이 되고 민심이 매달 2 오릅니다</small></button>
    <div class="modes">${taxes.map(([n],i)=>`<button data-tax="${i}" class="${(l.tax??1)===i?'on':''}">${n}</button>`).join('')}</div>
    <button class="plan" id="relief" ${state.rice<150?'disabled':''}>창고를 열어 나눠 준다 · 군량 150<small>민심 +18</small></button>
    <button class="plan" id="post" ${state.reserve<100?'disabled':''}>주둔군을 늘린다 · 예비병 100<small>보유 ${state.reserve}</small></button>
    <button class="plan" id="recall" ${l.men<150?'disabled':''}>주둔군 100명을 불러들인다</button>
    <button class="plan" id="worldBack">세계 정세로</button>`)
  const done=()=>{store();updateHUD();tone(620);govern(k)}
  for(const b of document.querySelectorAll('[data-tax]'))b.onclick=()=>{l.tax=+b.dataset.tax;done()}
  $('#relief').onclick=()=>{state.rice-=150;l.calm=Math.min(100,l.calm+18);done()}
  $('#post').onclick=()=>{state.reserve-=100;l.men+=100;done()}
  $('#recall').onclick=()=>{state.reserve+=100;l.men-=100;done()}
  $('#worldBack').onclick=worldTable
  $('#viceroy').onclick=()=>{
    const busy=Object.fromEntries(Object.entries(lands()).map(([q,x])=>[x.gov,q]))
    const ids=state.allies.filter(i=>i!==lead).sort((a,b)=>heroes[b].guard-heroes[a].guard)
    panel(`${k} · 총독 임명`,`<input id="search" type="search" placeholder="이름 · 세력 · 병종 검색" aria-label="총독 후보 검색"><div class="officerList">${ids.map(i=>`<button data-viceroy="${i}"><img loading="lazy" src="${face(i)}" alt=""><span>${heroes[i].name}<small>통솔 ${heroes[i].guard} · 무력 ${heroes[i].force}${busy[i]?` · ${busy[i]} 총독`:''}</small></span><b>${busy[i]===k?'재임 중':'임명 ›'}</b></button>`).join('')}</div>`)
    $('#search').oninput=e=>{const words=e.target.value.trim().split(/\s+/);for(const b of document.querySelectorAll('[data-viceroy]'))b.hidden=!matchesOfficer(+b.dataset.viceroy,words)}
    for(const b of document.querySelectorAll('[data-viceroy]'))b.onclick=()=>{
      const id=+b.dataset.viceroy;if(busy[id])delete lands()[busy[id]].gov
      l.gov=id;store();toast(`${heroes[id].name}${josa(heroes[id].name,'이','가')} ${k} 총독으로 부임했습니다.`);govern(k)
    }
  }
}
// A close ally may ask to be ruled together.
function annex(k){
  const v=state.voyage,t=nations[k],ready=bondOf(t.lord)>=60&&state.fame>=60
  if(!ready)return notice('한 나라가 되는 길',`<p>${lateOfficers[t.lord].name}${josa(lateOfficers[t.lord].name,'과','와')} 친밀도 60, 명성 60이 되면 싸우지 않고 두 나라를 합칠 수 있습니다.</p><p>지금 친밀도 ${bondOf(t.lord)} · 명성 ${state.fame}</p>`)
  playScene(`${k} · 두 깃발`,[
    [t.set,t.lord,'우리 아이들이 그대 나라 말로 놀고 있더군. 이제 와서 국경을 지키는 병사만 심심하겠소.',[[lead,40,64],[t.lord,60,66]]],
    [t.set,lead,'깃발은 둘 다 걸어 둡시다. 창고와 성문은 함께 열고.',[[lead,40,64],[t.lord,60,66]],'bow']
  ],()=>{v.ally=v.ally.filter(q=>q!==k);v.taken.push(k);lands()[k]={men:300,calm:85,tax:1};laid='';store();enterPort(k);const [g,r]=landYield(k);notice(`${k} 병합`,`싸우지 않고 한 나라가 되었습니다. 매달 금 +${g} · 군량 +${r}`)})
}
