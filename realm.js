// Each provincial army expands from its seat along the roads in atlas.js.
const provinces=[
  ['유주','계','공손찬','기병','백마의진'],
  ['기주','업성','원소','궁병','강노진'],
  ['병주','진양','정원','창병','장창진'],
  ['청주','북해','공융','책사','연환계'],
  ['연주','복양','유대','창병','장창진'],
  ['서주','서주','도겸','방패병','철갑진'],
  ['사례','낙양','동탁','기병','백마의진'],
  ['예주','여남','원술','궁병','강노진'],
  ['양주(涼)','무위','마등','기병','백마의진'],
  ['익주','성도','유장','방패병','철갑진'],
  ['형주','양양','유표','책사','연환계'],
  ['양주(揚)','건업','유요','궁병','강노진'],
  ['교주','남해','사섭','방패병','철갑진']
].map(([name,city,lord,role,formation],key)=>({
  name,city,lord,role,formation,key,capital:cityId(city),
  land:places.flatMap((p,i)=>p.province===name?[i]:[])
}))
const district=places.map(p=>provinces.find(r=>r.name===p.province))
const formations={
  기병:'기병 이동 +1',궁병:'궁병 공격 +6',창병:'창병 체력 +32',
  책사:'책사 공격 +8',방패병:'방패병 방어 +8'
}
const unified=()=>state.owned.length===places.length
const cleared=r=>r.land.every(owned)
const victories=()=>provinces.filter(cleared).length
const border=r=>r.land.some(i=>owned(i)||neighbors(i).some(owned))
const seatOf=r=>state.realm?.seats[r.key]
const isCapital=i=>seatOf(district[i])===i&&!owned(i)
const truce=r=>Math.max(0,(state.realm?.pacts[r.key]||0)-(state.realm?.turn||0))
const canInvade=i=>!owned(i)&&(!state.realm||!truce(district[i]))&&
  (neighbors(i).some(owned)||isCapital(i)&&district[i].land.some(owned))
const raidTarget=()=>state.realm?.raid?.target
const garrisoned=i=>state.realm?.forts.includes(i)
// Story campaigns use the province's ruling house outside the player's territory.
// In the unification war an unoccupied town genuinely has no lord.
function cityLord(i){
  if(owned(i))return heroes[lead].name
  return !state.realm||garrisoned(i)||isCapital(i)?district[i].lord:null
}
function cityRule(i){
  const lord=cityLord(i)
  if(!lord)return '빈 성 · 군주 없음'
  const governor=heroes[state.governors?.[i]]
  return `군주 ${lord}${owned(i)?' · 태수 '+(governor?.name||'미임명'):''}`
}
const warlord=()=>sortie==='world'?worldRival():sortie==='relief'?provinces[state.realm.raid.key]:
  sortie==='conquest'&&isCapital(selected)?district[selected]:null
function beginRealm(){
  if(state.realm)return
  // A returning hero may already hold the historic capital. Use a remaining stronghold.
  const seats=provinces.map(r=>owned(r.capital)?r.land.find(i=>!owned(i))??null:r.capital)
  state.realm={seats,forts:seats.filter(i=>i!==null),pacts:{},turn:0,news:[]}
}
function claim(i){
  if(owned(i))return
  state.owned.push(i)
  state.upgrades[i]??=[1,1,1,1,1,1]
}
function takeLand(i){
  const r=district[i],cap=isCapital(i)
  const before=state.owned.length
  claim(i)
  if(cap){
    r.land.forEach(claim)
    if(state.realm.raid?.key===r.key)delete state.realm.raid
  }
  if(state.realm)state.realm.forts=state.realm.forts.filter(k=>!owned(k))
  return cap?`${r.lord} 항복 · ${r.name} 평정 · 거점 ${state.owned.length-before}곳 편입`:''
}
function reportRealm(note){
  state.realm.news.push(note)
  state.records.push({title:`${state.year}년 ${state.month}월 · 군보`,note})
}
function resolveRaid(){
  const realm=state.realm,raid=realm.raid
  if(!raid)return
  delete realm.raid
  const {target:i,key}=raid,r=provinces[key]
  const name=places[i].name
  if(cleared(r)||!owned(i))return
  if(state.upgrades[i][0]>=3||state.governors?.[i]!==undefined){
    reportRealm(`${name} 수비대가 ${r.lord}군을 물리쳤습니다.`)
  }else if(i===baseCity()||cleared(district[i])||i===state.seat){
    const loss=Math.min(state.rice,240)
    state.rice-=loss
    reportRealm(`${r.lord}군이 ${name}의 창고를 습격했습니다. 군량 −${loss}`)
  }else{
    state.owned.splice(state.owned.indexOf(i),1)
    delete state.upgrades[i]
    realm.forts.push(i)
    reportRealm(`${name} 함락 · ${district[i].lord}군이 성을 점거했습니다.`)
  }
}
function moveRivals(){
  const realm=state.realm
  if(!realm)return
  realm.news=[]
  if(unified())return
  // Both armies observe the truce through the last protected month.
  const rivals=provinces.filter(r=>!cleared(r)&&!truce(r))
  realm.turn++
  resolveRaid()
  const gained=[]
  for(const r of rivals){
    const frontier=r.land.filter(i=>!owned(i)&&!garrisoned(i)&&neighbors(i).some(j=>district[j]===r&&garrisoned(j)))
    const pick=frontier.find(i=>neighbors(i).some(owned))??frontier[0]
    if(pick===undefined)continue
    realm.forts.push(pick)
    if(neighbors(pick).some(owned))gained.push(`${r.lord}군 → ${places[pick].name}`)
  }
  if(gained.length)reportRealm('접경지 진군 · '+gained.join(' / '))
  if(realm.turn%3)return
  for(let j=0;j<rivals.length;j++){
    const r=rivals[(j+realm.turn/3)%rivals.length]
    const targets=r.land.filter(garrisoned).flatMap(neighbors).filter(owned)
    if(!targets.length)continue
    const target=targets.find(i=>i!==baseCity()&&i!==state.seat)??targets[0]
    realm.raid={key:r.key,target}
    reportRealm(`${r.lord}군이 ${places[target].name}에 접근 중입니다. 다음 달 전에 군략에서 대응하세요.`)
    break
  }
}
function raidOrders(){
  const raid=state.realm?.raid
  if(!raid)return ''
  const r=provinces[raid.key],i=raid.target
  const safe=state.upgrades[i][0]>=3||state.governors?.[i]!==undefined
  const risk=safe?'태수 또는 성벽이 자동으로 격퇴합니다.':i===baseCity()||cleared(district[i])||i===state.seat?
    '방치 시 군량이 최대 240 줄어듭니다.':'방치 시 성과 시설을 잃습니다.'
  return `<div class="invasion"><b>급보 · ${r.lord}군의 ${places[i].name} 침공</b><p>다음 달에 적이 도착합니다. ${risk}</p>
    <div class="modes"><button id="relief" class="on">직접 수성</button><button id="reinforce" ${state.reserve<80?'disabled':''}>파병 · 80명</button></div></div>`
}
function warCouncil(){
  if(!state.realm)return directory()
  if(unified())return peacetime()
  const realm=state.realm
  const ordered=provinces.slice().sort((a,b)=>Number(cleared(a))-Number(cleared(b))||Number(border(b))-Number(border(a)))
  panel('군략 · 천하통일',`<div class="realmBanner"><b>${heroes[lead].name}군　${victories()} / ${provinces.length}주</b>
    <p>${state.year}년 ${state.month}월 · 거점 ${state.owned.length} · 금 ${state.gold} · 예비병 ${state.reserve}</p>
    <progress value="${state.owned.length}" max="${places.length}"></progress></div>
    ${raidOrders()}
    <p>각 주에 발판을 마련하고 본영을 함락하면 나머지 성이 항복합니다. 빈 접경지는 파견으로 확보할 수 있습니다. 외교는 금 250으로 3개월 휴전합니다.</p>
    <div class="modes"><button id="frontList">접경지 일람</button><button id="monthReport">군보 · 기록</button></div>
    ${ordered.map(r=>{
      const n=r.land.filter(owned).length,seat=seatOf(r),peace=truce(r)
      if(cleared(r))return `<div class="province won">平　${r.name} 평정　·　${n}곳</div>`
      const target=canInvade(seat)?seat:r.land.find(i=>!owned(i)&&neighbors(i).some(owned))??seat
      const place=places[seat].name
      return `<div class="province"><div><b>${r.name} · ${r.lord}</b>　${n}/${r.land.length}
        <small>본영 ${place} · ${r.formation} · ${formations[r.role]}</small></div>
        <button data-front="${target}" class="${canInvade(target)?'on':''}">${peace?`휴전 ${peace}개월`:canInvade(target)?target===seat?'결전':'진군':'위치'}</button>
        <button data-pact="${r.key}" ${peace||!border(r)||state.gold<250?'disabled':''}>외교</button></div>`
    }).join('')}`)
  $('#frontList').onclick=()=>directory(false,true)
  $('#monthReport').onclick=journal
  if(realm.raid){
    $('#relief').onclick=()=>{$('#panel').close();prepare('relief',raidTarget())}
    $('#reinforce').onclick=()=>{
      state.reserve-=80
      reportRealm(`${places[raidTarget()].name}에 원군 80명을 보내 포위를 풀었습니다.`)
      delete realm.raid
      refreshRealm()
    }
  }
  for(const b of document.querySelectorAll('[data-front]'))b.onclick=()=>{
    $('#panel').close()
    showMap(+b.dataset.front)
  }
  for(const b of document.querySelectorAll('[data-pact]'))b.onclick=()=>{
    const r=provinces[+b.dataset.pact]
    notice(`${r.lord}군과 휴전`, `금 250을 들여 3개월간 서로 공격하지 않습니다. ${r.name}의 적군은 진군을 멈추고 진행 중인 침공도 철회합니다.`,'사절 파견',()=>{
      state.gold-=250
      realm.pacts[r.key]=realm.turn+3
      if(realm.raid?.key===r.key)delete realm.raid
      reportRealm(`${r.lord}군과 3개월간 휴전했습니다.`)
      refreshRealm()
    })
  }
}
function peacetime(){
  panel('천하통일 · 태평성대',`<div class="realmBanner"><b>${heroes[lead].name}군　열세 주 평정</b><p>${state.year}년 ${state.month}월 · 거점 ${state.owned.length} · 금 ${state.gold.toLocaleString('ko')}</p></div>
    <button class="plan" id="toSea">세계 원정을 떠난다<small>배와 말을 타고 고구려에서 로마, 아메리카까지 · 교역, 동맹, 정벌, 유적 탐험</small></button>
    <button class="plan" id="seeEnd">통일의 결말을 다시 본다<small>태평성대의 이야기</small></button>
    <button class="plan" id="monthReport">군보 · 기록<small>지금까지의 전과</small></button>`)
  $('#toSea').onclick=()=>{$('#panel').close();openVoyage()}
  $('#seeEnd').onclick=()=>{$('#panel').close();finale('unity')}
  $('#monthReport').onclick=journal
}
function refreshRealm(){
  $('#panel').close()
  store()
  showMap()
  warCouncil()
}
function dispatch(i){
  if(!canInvade(i)||garrisoned(i))return
  const fee=35
  if(state.reserve<fee||state.rice<40)return toast('예비병 35명과 군량 40이 필요합니다.')
  notice('선발대 파견',`${places[i].name}에 예비병 35명과 군량 40을 보냅니다. 전투 없이 점령하며 한 달이 지납니다.`,'파견',()=>{
    state.reserve-=fee
    state.rice-=40
    takeLand(i)
    state.seat=i
    advance()
    reportRealm(`${places[i].name}에 선발대가 도착했습니다.`)
    showMap(i)
    monthlyReport()
  })
}
function monthlyReport(){
  const realm=state.realm
  if(!realm?.news.length)return
  notice('군보 · '+state.month+'월',realm.news.join('<br>'),realm.raid?'군략':'확인',realm.raid?warCouncil:undefined)
}
