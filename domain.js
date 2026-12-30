const buildings=[
  ['성벽','성의 망루와 치성을 보수합니다.','전군 최대 체력 +5',81,17],
  ['병영','훈련장을 넓혀 병사들이 함께 진형을 익힙니다.','전군 공격 +2 · 매월 예비병 +10',28,35],
  ['시장','상인에게 점포를 내주고 거래세를 거둡니다.','매월 금 +45 · 승리 수입 +18',46,68],
  ['농지','관개 수로를 파고 피난민에게 종자를 나눠 줍니다.','매월 군량 +50',13,20],
  ['대장간','철광석을 들여와 갑옷을 보강합니다.','전군 방어 +1',72,43],
  ['관청','호적을 정리하고 파발을 증설합니다.','매월 금 +20 · 군량 +15',51,17]
]
// Road intersections and doorsteps on the orthographic city plate.
const crossroads=[50,50],northLane=[33,27]
const doorsteps=[[76,32],[36,60],[44,55],[25,32],[61,43],[55,46]]
const stewards=[
  [20,'수문장','북문부터 돌고 왔습니다. 망루에서 교대하는 병사들까지 살펴 주시겠습니까?'],
  [20,'교위','마당에 신병을 모아 두었습니다. 오늘은 어떤 진을 익힐까요?'],
  [19,'곡물상','새로 들인 쌀입니다. 창고를 채워 두시면 먼 길도 든든하지요.'],
  [19,'농부','올봄에 낸 물길 덕에 이삭이 실합니다. 군량으로 보낼 몫을 거둘까요?'],
  [20,'대장장이','날이 무뎌진 칼을 가져오십시오. 좋은 쇠로 다시 벼려 드리지요.'],
  [19,'주부','부임할 태수를 기다리고 있습니다. 천거할 인물의 명부도 여기 있습니다.']
]
let journey
function leaveCity(){
  journey?.cancel()
  journey=null
  if($('.cityart.rendering'))stage3D.stop()
}
function placeWalker(el,[x,y]){
  el.style.left=x+'%'
  el.style.top=y+'%'
}
function centerCity(x,smooth){
  const pan=$('.citypan')
  pan.scrollTo({left:pan.scrollWidth*x/100-pan.clientWidth/2,behavior:smooth?'smooth':'instant'})
}
async function visit(k,activity){
  const walker=$('.cityart .leader')
  if(!walker||$('#inside').hidden)return
  leaveRoad()
  const at=state.visit?.city===state.seat?state.visit.k:null
  const end=doorsteps[k],start=doorsteps[at]||crossroads
  const route=[start]
  if(at!==k){
    if(at===3)route.push(northLane)
    if(start!==crossroads&&!(at!==null&&[0,4,5].includes(k)&&[0,4,5].includes(at))&&
      !(at!==null&&[1,2].includes(k)&&[1,2].includes(at)))route.push(crossroads)
    if(k===3)route.push(northLane)
    route.push(end)
  }
  const smooth=!matchMedia('(prefers-reduced-motion: reduce)').matches
  $('.cityart .host')?.remove()
  const host=makeActor(stewards[k][0])
  host.classList.add('host')
  const side=k===3||k===1?-1:1
  host.classList.toggle('faceLeft',side===1)
  placeWalker(host,[end[0]+side*5.6,end[1]-side*3.8])
  walker.parentNode.append(host)
  const tag=$(`[data-building="${k}"]`)
  tag.classList.add('visiting')
  walker.classList.add('moving')
  if(route.length>1&&smooth){
    centerCity(end[0],true)
    const {frames,duration}=trail(walker,route,{pace:2.6,longest:2.6,top:9})
    const a=walker.animate(frames,{duration,fill:'forwards'})
    journey=a
    try{await a.finished}catch{return}
    if(journey!==a)return
    placeWalker(walker,end)
    a.cancel()
    journey=null
  }
  centerCity(end[0],smooth)
  placeWalker(walker,end)
  walker.classList.remove('moving')
  walker.classList.toggle('faceLeft',side===-1)
  delete walker.dataset.yaw
  host.classList.add('bow')
  state.visit={city:state.seat,k}
  store()
  if($('dialog[open]')||!$('#stage').hidden)return
  if(activity)activity()
  else upgrade(state.seat,k)
  function leaveRoad(){
    journey?.cancel()
    journey=null
    $('.visiting')?.classList.remove('visiting')
  }
}
function income(){
  const n=state.owned.length
  const sum=[90+n*15+bonus(2)*45+bonus(5)*20,90+n*12+bonus(3)*50+bonus(5)*15,20+n*4+bonus(1)*10]
  for(const [id,who] of Object.entries(state.governors||{})){
    const gain=governorBonus(+id,who)
    gain.forEach((v,k)=>sum[k]+=v)
  }
  worldIncome().forEach((v,k)=>sum[k]+=v)
  return sum
}
function governorBonus(id,who){
  const h=heroes[who],l=state.upgrades[id]
  return [Math.round(h.guard*l[5]/3),Math.round(h.guard*l[3]/4),Math.round(h.force*l[1]/8)]
}
function appoint(id){
  state.governors??={}
  panel(`${places[id].name} · 태수 임명`,`
    <p>통솔은 금과 군량 수입에, 무력은 모병에 영향을 줍니다. 관청과 농지, 병영을 증축하면 효과가 커집니다. 한 사람은 한 거점만 맡을 수 있습니다.</p>
    <input type="search" id="search" placeholder="이름 · 자 · 세력 · 병종 검색" aria-label="태수 후보 검색">`+
    state.allies.map(i=>{
      const [g,r,n]=governorBonus(id,i)
      const previous=Object.keys(state.governors).find(k=>state.governors[k]===i)
      return `<div class="entry"><img loading="lazy" alt=""><div>${heroes[i].name} · ${previous?places[+previous].name:'무임소'}
        <small>금 +${g}　군량 +${r}　예비병 +${n}</small></div>
        <button data-post="${i}" ${state.governors[id]===i?'disabled':''}>${state.governors[id]===i?'재임 중':previous?'전임':'임명'}</button></div>`
    }).join(''))
  const candidates=document.querySelectorAll('[data-post]')
  $('#search').oninput=e=>{
    const words=e.target.value.trim().split(/\s+/)
    for(const b of candidates)b.parentElement.hidden=!matchesOfficer(+b.dataset.post,words)
  }
  candidates.forEach(b=>{
    const who=+b.dataset.post
    b.parentElement.querySelector('img').src=face(who)
    b.onclick=()=>{
      for(const k of Object.keys(state.governors))if(state.governors[k]===who)delete state.governors[k]
      state.governors[id]=who
      store()
      $('#panel').close()
      enterCity(id)
      const [g,r,n]=governorBonus(id,who)
      playScene('태수 부임 · '+places[id].name,[
        ['court',19,'성 밖 논두렁이 무너지면 창고부터 빕니다. 부디 첫 순시는 성벽 너머까지 나와 주십시오.',[[19,67,62],[who,26,62]]],
        ['court',who,`그럼 장부부터 내려놓지요. ${places[id].name}의 논과 병영까지 직접 걸어 봅시다.`,[[19,63,62],[who,44,62]]],
        ['village',null,`새 태수 ${heroes[who].name}의 부임으로 매달 금 ${g}, 군량 ${r}, 예비병 ${n}명이 더 들어온다.`]
      ],()=>{})
    }
  })
}
function advance(){
  const [gold,rice,men]=income()
  state.gold+=gold
  state.rice+=rice
  state.reserve+=men
  state.month=state.month%12+1
  state.year+=state.month===1?1:0
  state.drilled=false
  state.levied=false
  state.harvested=state.patrolled=state.forged=false
  moveRivals()
  worldMonth()
  drawIncident()
}
function enterCity(id){
  if(!owned(id))return
  state.seat=id
  selected=id
  sortie='practice'
  viewScreen('inside')
  delete state.preparation
  store()
  const [gold,rice,men]=income()
  $('#inside').innerHTML=`
    <div class="citypan"><div class="cityart">
      ${buildings.map(([name,,,x,y],k)=>`<button class="building" data-building="${k}" style="left:${x}%;top:${y}%">${name} <b>Lv.${state.upgrades[id][k]}</b></button>`).join('')}
    </div></div>
    <div class="cityhead"><button id="other">${places[id].name}성　Lv.${cityLevel(id)} ▾<small>${cityRule(id)}</small></button>
      <button id="endMonth">다음 달　›</button></div>
    ${mode==='history'&&!state.realm&&currentArc()?`<button id="cityStory"><small>다음 이야기 · 제${state.chapter+1}화</small>${currentArc().place} · ${currentArc().title}　›</button>`:''}
    <div class="revenues">${state.year}년 ${state.month}월　·　월 수입　금 +${gold}　군량 +${rice}　예비병 +${men}</div>
    <div class="civic"><button id="governor">태수</button><button id="levy">모병</button><button id="drill">조련</button>
    <button id="shop">상점</button><button id="tavern">주막</button><button id="kin">인연</button></div>`
  $('#other').onclick=()=>directory(true)
  if($('#cityStory'))$('#cityStory').onclick=()=>continueStory()
  for(const who of [20,15]){
    const patrol=makeActor(who,who===15)
    patrol.classList.add('patrol','moving')
    $('.cityart').append(patrol)
  }
  const walker=makeActor(lead)
  walker.classList.add('leader')
  const last=state.visit?.city===id?doorsteps[state.visit.k]:null
  placeWalker(walker,last||crossroads)
  $('.cityart').append(walker)
  populateTown()
  $('#kin').onclick=()=>companions()
  stage3D.start($('.cityart'))
  centerCity(last?.[0]??50,false)
  $('#endMonth').onclick=()=>{
    advance()
    store()
    enterCity(id)
    toast(`금 +${gold} · 군량 +${rice} · 예비병 +${men}`)
    monthlyReport()
  }
  document.querySelectorAll('[data-building]').forEach(b=>b.onclick=()=>visit(+b.dataset.building))
  for(const [k,items] of cityActions(id).entries())for(const [key,,fn] of items){
    const button=$('#'+key)
    if(button)button.onclick=()=>visit(k,fn)
  }
}
function cityActions(id){
  const levels=state.upgrades[id]
  const rice=40+levels[3]*20,men=15+levels[0]*5
  return [
    [['patrol','순시',()=>civic('성벽 순시',`수문장과 성곽을 돌고 예비병 ${men}명을 소집합니다.`,0,0,'patrolled',()=>state.reserve+=men)]],
    [['levy','모병',()=>civic('모병','금 150과 군량 80을 사용해 예비병 120명을 모집합니다. 예비병은 전투 중 부대 보충에 쓰입니다.',150,80,'levied',()=>state.reserve+=120)],
     ['drill','조련',()=>civic('조련','출진 장수 전원의 레벨을 1 올립니다. 금 200과 군량 120이 필요합니다.',200,120,'drilled',()=>state.deployed.forEach(i=>heroes[i].level=Math.min(99,heroes[i].level+1)))],
     ['train','훈련전',()=>prepare('practice',id)]],
    [['shop','상점',()=>shop()],['tavern','주막',tavern],['trade','군량 매입',()=>civic('군량 거래','금 80을 주고 군량 160을 매입합니다.',80,0,null,()=>state.rice+=160)]],
    [['harvest','수확',()=>civic('곡식 수확',`농부와 함께 수확해 군량 ${rice}을 거둡니다.`,0,0,'harvested',()=>state.rice+=rice)]],
    [['forge','무기 연마',()=>heroes[lead].force>=100?toast('이미 무력이 최고입니다.'):civic('무기 연마',`금 120을 사용해 ${castName(lead)}의 무력을 1 높입니다.`,120,0,'forged',()=>heroes[lead].force++)]],
    [['governor','태수 임명',()=>appoint(id)],['hire','인재 등용',()=>recruitPanel()]]
  ]
}
function civic(title,body,g,r,flag,effect){
  if(flag&&state[flag])return toast('이번 달에는 이미 시행했습니다.')
  if(state.gold<g||state.rice<r)return toast('자원이 부족합니다. 다음 달에 수입을 받으세요.')
  notice(title,body,'시행',()=>{
    state.gold-=g
    state.rice-=r
    if(flag)state[flag]=true
    effect()
    store()
    enterCity(state.seat)
    toast(title+' 완료')
  })
}
function upgrade(id,k){
  const [name,about,benefit]=buildings[k]
  const level=state.upgrades[id][k],g=level*150,r=level*40
  const [who,title,greeting]=stewards[k],activities=cityActions(id)[k]
  panel(`${places[id].name} · ${name} ${level}단계`,`
    <div class="brief"><img src="${face(who)}" alt=""><div><b>${title}</b><p>${greeting}</p></div></div>
    <div class="errands">${activities.map(([key,label])=>`<button data-errand="${key}">${label}</button>`).join('')}</div>
    <p>${about}</p><h4>단계마다 ${benefit}</h4>
    <p>현재 금 ${state.gold} · 군량 ${state.rice}</p>
    <button class="primary full" id="upgrade" ${level>=5||state.gold<g||state.rice<r?'disabled':''}>${level>=5?'최대 단계':`증축　금 ${g} · 군량 ${r}`}</button>`)
  for(const [key,,fn] of activities)$(`[data-errand="${key}"]`).onclick=()=>{
    $('#panel').close()
    fn()
  }
  $('#upgrade').onclick=()=>{
    state.gold-=g
    state.rice-=r
    state.upgrades[id][k]++
    store()
    $('#panel').close()
    enterCity(id)
    toast(`${name} ${level+1}단계 · ${benefit}`)
  }
}
