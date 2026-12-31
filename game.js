const $ = selector => document.querySelector(selector)
const icons = {
  sword: 'M5 19 19 5m-7 2 5-4 4-1-1 5-4 5-6 4-2-2zM4 13l7 7m-9 2 3-3',
  shield: 'M12 2 21 6v5q0 6-9 11-9-5-9-11V6zM12 6v12',
  heart: 'M12 21 4 13C-3 5 7-1 12 6 17-1 27 5 20 13z',
  edit: 'm4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5M4 15l5 5',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  cross: 'M22 2l-5 1L6 15l3 3L21 7zM3 13l8 8m-4-4-5 5M9 12 3 7 2 2l5 1 5 6m3 3 3 3-3 3-3-3m1 6 8-8m-4 4 5 5'
}
const icon = key => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>`
const defaults = [
  {name:'유비', role:'군주', level:5, hp:85, force:73, guard:78, move:3},
  {name:'관우', role:'기병', level:5, hp:90, force:95, guard:84, move:4},
  {name:'장비', role:'창병', level:5, hp:95, force:98, guard:74, move:3},
  ...recruits.map(([name,role,origin,force,guard],i)=>({name,role,level:6+i,hp:90,force,guard,move:3}))
]
const stats = [
  ['level','레벨',1,99], ['hp','기본 체력',10,500], ['force','무력',1,100],
  ['guard','통솔',1,100], ['move','이동력',1,6]
]
const art = []
for(const i of [...Array(firstNewOfficer+reinforcements.length).keys(),...Object.keys(npcNames)])art[i]=`assets/portrait-${i}.webp`
reinforcements.forEach(([name,role,,force,guard],i)=>{
  const id=firstNewOfficer+i
  defaults[id]={name,role,level:5,hp:90,force,guard,move:3}
})
for(const [id,row] of Object.entries(lateOfficers))defaults[id]=row
let mode = 'history', lead = 0, state, heroes
try {
  mode = Object.keys(modeNames).find(k=>k===localStorage.getItem('dowon.mode'))||'history'
  const id = Number(localStorage.getItem('dowon.lead'))
  if(officerIds.includes(id)) lead = id
} catch {}
const saveKey = ()=>state?.life?lifeKey:state?.tale?taleKey(state.tale.id,state.tale.side):'chronicle.'+lead+'.'+mode
function loadOfficers(){
  // Upgrade both manual and automatic saves. Keep existing edits, pictures and equipment.
  heroes=state.heroes=defaults.map((h,i)=>state.heroes?.[i]??{...h,level:lateOfficers[i]?h.level:mode==='voyage'?20:5,relic:0})
  prepareCampaign()
}
function load(fresh=false) {
  state=null
  const party = [lead,...storyFor(lead).team]
  const home=baseCity()
  state = {gold:900,rice:680,reserve:120,year:storyFor(lead).arcs[0].year,month:3,chapter:0,epic:1,seat:home,records:[],treasures:[0,1],
    owned:[home],deployed:[...party],allies:party,upgrades:{[home]:[1,1,1,1,1,1]}}
  if(!fresh)try {
    const saved=JSON.parse(localStorage.getItem(saveKey()))
    if(saved)state=longerStory(saved,lead)
    else {
      const old=JSON.parse(localStorage.getItem('dowon.'+lead+'.'+mode))
      if(old){
        state.heroes=old.heroes
        state.deployed=old.deployed
        state.allies=old.allies
        state.gold=Math.max(state.gold,old.gold)
        state.upgrades[home].splice(0,3,...old.upgrades[0])
      }
    }
  } catch {}
  if(mode==='voyage'&&!state.realm)worldStart()
  loadOfficers()
}
load()
function calculated(h) {
  const item=gear(h)
  return {max:h.hp+h.level*5+bonus(0)*5+(item.hp||0),
    attack:Math.round(h.force*.4)+h.level*2+bonus(1)*2+(item.attack||0),
    defense:Math.round(h.guard*.25)+h.level+(h.role==='방패병'?9:0)+bonus(4)+(item.defense||0)}
}
function summary(h) {
  const a = calculated(h)
  return `<span title="체력">${icon('heart')}체력 <b>${a.max}</b></span>
          <span title="공격">${icon('sword')}공격 <b>${a.attack}</b></span>
          <span title="방어">${icon('shield')}방어 <b>${a.defense}</b></span>`
}
let timer
function toast(text) {
  clearTimeout(timer)
  $('#toast').textContent = text
  $('#toast').hidden = false
  timer = setTimeout(()=>$('#toast').hidden=true,2200)
}
function store() {
  try {
    state.savedAt=Date.now()
    localStorage.setItem(saveKey(), JSON.stringify(state))
    if(!state.tale&&!state.life){
      localStorage.setItem('dowon.mode',mode)
      localStorage.setItem('dowon.lead',String(lead))
    }
    return true
  } catch {
    toast('기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.')
    return false
  }
}
let sound = false, audio
function tone(f=540) {
  if(!sound) return
  const osc = audio.createOscillator(), gain = audio.createGain()
  osc.frequency.value = f
  gain.gain.setValueAtTime(.08,audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.3)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime+.31)
}
const soundPic=()=>$('#sound').innerHTML=toolIcon(sound?'sound':'mute')+'<span>소리</span>'
soundPic()
$('#sound').onclick = () => {
  audio ??= new AudioContext()
  audio.resume()
  sound = !sound
  score(sound)
  soundPic()
  $('#sound').setAttribute('aria-pressed',String(sound))
  tone()
}
document.addEventListener('visibilitychange',()=>{
  if(!sound)return
  if(document.hidden)audio.suspend()
  else audio.resume()
})
function notice(title, body, button='확인', action, locked=false) {
  const dialog = $('#notice')
  $('#subject').textContent = title
  $('#message').innerHTML = body
  $('#confirm').textContent = button
  dialog.querySelector('.close').hidden = locked
  dialog.oncancel = e => { if(locked) e.preventDefault() }
  $('#confirm').onclick = () => {
    dialog.close()
    action?.()
  }
  dialog.showModal()
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('#headLoad').onclick=()=>savePanel(false)
$('#headSave').onclick=()=>savePanel(true)
$('#headOfficers').onclick=()=>findOfficers()
$('#headGoods').onclick=()=>shop()
$('#headTreasure').onclick=()=>{edit(lead);editPage('treasureFields')}
$('#help').onclick = () => notice('도움말',`
  <h4>군웅열전</h4>왼쪽 위 초상화에서 주인공과 모드를 바꿉니다. 사실 모드는 기록과 연의를 바탕으로 각색한 열전입니다. 지도를 끌거나 성 일람에서 검색하세요. 접경 거점을 공략하거나 열전을 따라 새 거점을 확보할 수 있습니다.
  <h4>다음 이야기</h4>승리 후 진군 그림 아래에서 다음 화를 시작하세요. 정비를 선택했다면 성 안의 ‘다음 이야기’나 천하도의 화 제목을 누르세요. 가는 길의 성을 먼저 공략할 필요는 없습니다.
  <h4>성의 주인</h4>성 이름 아래에는 군주가 표시됩니다. 아군 성을 누르면 태수도 볼 수 있습니다. 성 일람에서 군주나 태수 이름을 검색하세요. 열전에서는 각 주의 군주와 이야기 속 적장이 다를 수 있습니다.
  <h4>등용과 출전</h4>장수를 무료로 등용하고 편성에서 ‘전원 출전’을 눌러 모두 출진시킬 수 있습니다. 장수를 한 번 누르면 정보가 나오고, 같은 장수를 다시 누르면 출전과 대기가 바뀝니다. 천하도 ‘장수 위치’에서 소재지를, 전투 ‘전체’와 ‘부대 일람’에서 양군의 위치를 확인하세요.
  <h4>보물 도감</h4>훈련전을 제외한 전투에서 승리하면 미보유 보물을 얻습니다. 편성에서 장수를 고르고 ‘능력 편집’을 연 뒤 ‘보물 도감’에서 효과를 확인하거나 전부 획득하고 저장하세요.
  <h4>부대와 내정</h4>편성에서 장수를 고르고 ‘능력 편집’을 누르면 병종·능력치·보물·그림을 바꿀 수 있습니다. ‘모두 최대로’를 누르고 저장하면 보유 장수 전원의 능력치와 금·군량·예비병이 최대가 됩니다. 입성 후 건물을 눌러 증축하세요. 다음 달에 전 영지의 수입을 받습니다. 출진에는 군량 60이 필요합니다. 훈련전은 무료입니다.
  <h4>전장 정보</h4>전투 화면의 ‘정보’를 눌러 아군과 적군의 능력·병법·장비를 비교합니다. ‘승패 조건’에서 목표 지점으로 이동하거나 기록을 저장하고, ‘보물’에서 군상단의 물건을 살 수 있습니다. 구입한 보물은 다음 편성부터 착용합니다.
  <h4>전투</h4>장수를 누르면 푸른 이동 칸이 나옵니다. 이동을 마치거나 그 장수를 다시 누르거나 ‘명령’을 누르면 명령창이 열립니다. ‘공격’을 고르면 붉은 사거리가 표시되고, 적을 누르면 예상 피해와 반격을 볼 수 있습니다. 이동 취소는 행동 전까지 가능합니다. 인접한 적장에게 일기토를 걸 수 있습니다. 숲은 방어 +6, 성벽·바위·강은 통과할 수 없습니다. 부상 병사는 예비병으로 보충할 수 있습니다.
  <h4>대화 자동 진행</h4>위쪽 도구 모음에서 대화록·장수·자동·건너뛰기를 고릅니다. 자동을 누르면 금빛 막대가 찰 때마다 다음 대사로 넘어갑니다. 정지를 누를 때까지 다음 화에도 적용됩니다. 군의와 출진은 직접 선택하세요.
  <h4>위임</h4>전투 중 위임을 누르면 아군이 목표를 향해 이동하고 공격합니다. 다시 누르면 현재 동작을 마치고 지휘를 돌려받습니다.
  <h4>군의와 도구</h4>출진 전 군의에서 장수들의 진언을 듣고 네 전략 중 하나를 고릅니다. ‘장수와 상의’로 한 사람씩 의견을 물을 수 있습니다. 상점에서 산 만두·화염병 등은 전투의 ‘도구’ 명령으로 사용합니다.
  <h4>성안과 인연</h4>성안의 이름표를 누르면 시민과 장수를 만날 수 있고, 느낌표가 뜨면 사건이 기다립니다. 주막에서는 손님과 합석하거나 동료와 한잔합니다. ‘인연’에서 대화와 선물로 친해지면 친밀도 60에 의형제, 70에 청혼할 수 있습니다. 의형제와 배필은 전투에서 협공하고, 배필은 3칸 안에서 매 턴 서로의 체력을 12 회복합니다.
  <h4>가족과 이웃</h4>‘인연’의 ‘가족과 이웃 만나기’에서 백성과 역사 속 인물을 만납니다. 이야기와 선물로 정이 60이 되면 양어머니·양아버지로 모시거나 의형제를 맺고, 70이 되면 청혼할 수 있습니다. 가족은 싸움에 나가지 않지만 주인공에게 힘을 주고 매달 편지와 선물을 보냅니다.
  <h4>일기토</h4>적장과 맞닿은 장수의 ‘일기토’ 버튼에 승산이 표시됩니다. 적장이 먼저 도전해 오기도 하며 물러서도 불이익은 없습니다. 이기면 적장이 말에서 떨어지고, 지면 병력을 조금 잃습니다.
  <h4>세계 원정</h4>천하통일 뒤나 새 게임의 ‘세계 원정’에서 배와 말로 온 세상을 다닙니다. 물자를 싣고 항구를 눌러 항로를 정하세요. 특산물을 사고팔고, 소문을 모아 유적과 유물을 찾고, 군주를 알현해 친교를 쌓습니다.
  <h4>나라와의 전쟁</h4>항구에서 선전포고를 하면 외곽 성을 차례로 빼앗고 도읍을 공략할 수 있습니다. 빼앗은 나라에는 총독을 두고 세금과 민심을 다스리세요. 주둔군이 적으면 이웃 나라가 되찾으러 옵니다.
  <h4>이야기 속 선택</h4>대화 중 답을 고르면 자원·도구·친밀도와 합류 인물이 달라질 수 있습니다. 건너뛰어도 고를 순간에는 멈춥니다. 놓친 인물은 주막이나 인재 등용에서 다시 만날 수 있습니다.
  <h4>장수제</h4>새 게임의 가상 모드에서 장수제를 고르면 장수 한 사람의 일생을 삽니다. 재야에서 시작해 출사하고, 공을 세우고, 벗을 사귀고, 스스로 깃발을 들 수도 있습니다.
  <h4>시나리오</h4>시작 화면의 시나리오에서 열두 전쟁 가운데 하나와 진영을 고릅니다. 전투 사이와 마지막에 이야기 영상이 나오고, 결말은 진영마다 다릅니다. 영상은 화면을 누르면 다음 장면으로 넘어갑니다.<h4>천하통일</h4>가상 모드 또는 열전 완결 후 군략에서 각 주의 본영으로 진군하세요. 한 거점이라도 보유한 주의 본영을 함락하면 그 주 전체가 항복합니다. 적군은 매달 확장하며 3개월마다 접경지를 노립니다. 직접 수성하거나 원군·휴전·태수·성벽으로 대비하세요.
  <h4>저장 · 아이폰</h4>☰ 메뉴에서 현재 상황을 세 칸에 나눠 저장하거나 불러올 수 있습니다. 열전 대화와 아군 행동 후에는 자동 저장됩니다. Safari 공유 메뉴에서 홈 화면에 추가할 수 있으며 홈 화면 앱의 저장 공간은 별도일 수 있습니다.`)

function changeTeam(ids){
  const previous=state.deployed
  state.deployed=ids
  if(!store()){state.deployed=previous;return}
  showRoster()
}
$('#deployAll').onclick=()=>changeTeam([...new Set([...state.deployed,...state.allies])])
$('#clearTeam').onclick=()=>changeTeam([lead])
$('#bonds').onclick=()=>{
  const on=activeBonds()
  panel('출전 인연',`<p>함께 출전하면 해당 장수에게 전투 중 보너스가 적용됩니다.</p>`+bonds.map(b=>{
    const [name,team,bonus]=b
    const [key]=Object.keys(bonus)
    return `<h4>${on.includes(b)?'✓ ':''}${name} · ${effectNames[key]} +${bonus[key]}</h4>
      <p>${team.split(' ').map(n=>state.deployed.some(i=>heroes[i].name===n)?`<b>${n}</b>`:`<small>${n} (미출전)</small>`).join(' · ')}</p>`
  }).join(''))
}
function filterTeam(){
  const words=$('#teamSearch').value.trim().split(/\s+/)
  for(const b of $('#roster').children)b.hidden=!matchesOfficer(+b.dataset.id,words)
}
$('#teamSearch').oninput=filterTeam
let chosen
function showRoster() {
  const many=state.allies.length>24
  if(!many||$('#home').hidden)$('#teamSearch').value=''
  if($('#home').hidden)chosen=lead
  $('#teamSearch').hidden=!many
  viewScreen('home')
  $('#missionName').textContent = mission()
  const enemy=warlord()
  $('#missionDesc').textContent = `${goal()} · ${sortie==='practice'||sortie==='relief'?'무료':`군량 60 · ${plans[strategy][0]}`}${enemy?' · '+enemy.lord+'군 '+formations[enemy.role]:''}`
  const sprite=id=>`<img src="${unitArt({id,role:heroes[id].role})}" alt="">`,scroll=$('#roster').scrollTop,shift=$('#slabs').scrollLeft
  $('#roster').innerHTML=[lead,...state.allies.filter(i=>i!==lead)].map(id=>{
    const h=heroes[id],on=state.deployed.includes(id)
    return `<button class="card${on?' out':''}" data-id="${id}" aria-label="${h.name} 레벨 ${h.level} ${on?'출전':'대기'}">${sprite(id)}<b>Lv.${h.level}</b><span>${h.name}</span></button>`
  }).join('')
  const slots=Math.max(state.deployed.length+1,8)
  $('#slabs').innerHTML=Array.from({length:slots},(_,i)=>state.deployed[i]===undefined?'<span></span>':`<button data-slab="${state.deployed[i]}" aria-label="${heroes[state.deployed[i]].name}">${sprite(state.deployed[i])}</button>`).join('')
  $('#roster').scrollTop=scroll
  $('#slabs').scrollLeft=shift
  const pick=id=>{
    // The second press on the same officer sends them out or keeps them back.
    if(chosen===id&&id!==lead)return toggle(id)
    chosen=id
    dossier()
  }
  for(const b of $('#roster').children)b.onclick=()=>pick(+b.dataset.id)
  for(const b of document.querySelectorAll('[data-slab]'))b.onclick=()=>pick(+b.dataset.slab)
  filterTeam()
  $('#lineup').textContent=`출전 장수 ${state.deployed.length}명 / 보유 ${state.allies.length}명`
  $('#bonds').textContent=`인연 ${activeBonds().length}/${bonds.length}`
  $('#deployAll').disabled=state.deployed.length===state.allies.length
  $('#clearTeam').disabled=state.deployed.length===1
  $('#recruit').onclick=()=>recruitPanel()
  $('#campShop').onclick=()=>shop()
  dossier()
}
function toggle(id){
  chosen=id
  changeTeam(state.deployed.includes(id)?state.deployed.filter(i=>i!==id):[...state.deployed,id])
}
function dossier(){
  if(!state.allies.includes(chosen))chosen=lead
  const id=chosen,h=heroes[id],a=calculated(h),on=state.deployed.includes(id)
  for(const b of document.querySelectorAll('#roster .card,[data-slab]'))b.classList.toggle('chosen',+(b.dataset.id??b.dataset.slab)===id)
  const bar=(label,n,max,kind='')=>`<div class="stat ${kind}"><span>${label}</span><i style="--fill:${Math.min(100,100*n/max)}%"></i><b>${n}</b></div>`
  $('#dossier').innerHTML=`<div class="sheet"><img alt=""><div><h3>${h.name}</h3><p>${h.role} <span>Lv ${h.level}</span></p>
      <p>무력 <span>${h.force}</span> 통솔 <span>${h.guard}</span></p><p>${bondOf(id)&&id!==lead?bondName(id):titles[id]||''}</p></div></div>
    ${bar('체력',a.max,999,'life')}${bar('병법',spellCount(h),8,'wit')}${bar('공격력',a.attack,320)}${bar('방어력',a.defense,240)}${bar('이동력',h.move+3+(h.role==='기병'?2:0)+(gear(h).move||0),14)}
    <div class="stat gearLine"><span>장비</span><b>${relics[h.relic||0]}</b></div>
    <div class="dossierKeys"><button id="toggleOfficer" ${id===lead?'disabled':''}>${id===lead?'주인공':on?'제외':'출전'}</button><button id="editOfficer">능력 편집</button></div>`
  $('#dossier img').src=face(id)
  $('#toggleOfficer').onclick=()=>toggle(id)
  $('#editOfficer').onclick=()=>edit(id)
}
let draft, editing, beforeMax, collectAll
const form = $('#edit')
const editPages=form.querySelectorAll('[data-page]')
const maxStats=Object.fromEntries(stats.map(([key,,,max])=>[key,max]))
function editStatus(){
  $('#maxScope').textContent=`보유 장수 ${state.allies.length}명 능력치 · 금 · 군량 · 예비병${beforeMax?' (저장 대기)':''}`
  $('#reset').textContent=!$('#treasureFields').hidden?'보물 취소':beforeMax?'일괄 취소':$('#resourceFields').hidden?'초기값':'변경 취소'
}
function editPage(page){
  for(const button of editPages){
    const selected=button.dataset.page===page
    button.classList.toggle('on',selected)
    button.setAttribute('aria-pressed',String(selected))
    $('#'+button.dataset.page).hidden=!selected
  }
  editStatus()
  if(page==='treasureFields')showTreasures()
  $('#'+page).scrollTop=0
}
for(const button of editPages)button.onclick=()=>editPage(button.dataset.page)
form.addEventListener('invalid',e=>editPage(e.target.closest('section').id),true)
function stockFields(){
  $('#stockInputs').innerHTML=stocks.map(([key,label])=>`
    <div class="row">
      <label for="stock-${key}">${label}<small>현재 ${state[key].toLocaleString('ko')}</small></label>
      <input type="number" inputmode="numeric" id="stock-${key}" required min="0" max="${Math.max(9999999,state[key])}" value="${state[key]}">
      <button type="button" data-add="1000" data-stock="${key}" aria-label="${label} 1000 증가">+1천</button>
    </div>`).join('')
}
$('#resourceFields').onclick=e=>{
  const {add,stock}=e.target.dataset
  if(!add)return
  for(const [key] of stocks){
    if(stock&&key!==stock)continue
    const input=$('#stock-'+key)
    input.value=add==='max'?input.max:Math.min(+input.max,Math.max(0,Math.round(+input.value)) + Number(add))
  }
}
const treasureIds=()=>collectAll?treasureBook.map((_,i)=>i):state.treasures
const holder=i=>i&&heroes.find((h,k)=>k!==editing&&h?.relic===i)
function equipment(){
  $('#relic').innerHTML=treasureIds().map(i=>`<option value="${i}" ${i===draft.relic?'selected':''} ${holder(i)?'disabled':''}>${relics[i]}</option>`).join('')
  $('#summary').innerHTML=summary(draft)
}
function showTreasures(){
  const ids=new Set(treasureIds())
  $('#treasureCount').textContent=`보유 ${ids.size-1} / ${relics.length-1}점`
  $('#getRelics').disabled=ids.size===relics.length
  $('#treasureHint').textContent=`${draft.name} · ${relics[draft.relic||0]}${collectAll?' · 전부 획득 저장 대기':''}`
  const q=$('#treasureSearch').value.trim(),kind=$('#treasureKind').value
  $('#treasureList').innerHTML=treasureBook.map(([name,type],i)=>{
    if(!i||kind&&type!==kind)return ''
    const used=draft.relic===i,owner=holder(i)
    if(!`${relics[i]} ${type} ${used?draft.name:owner?.name||''}`.includes(q))return ''
    return `<div class="entry"><div><b>${name}</b> · ${type}<small>${relicDescription(i)}</small></div>
      <button type="button" data-treasure="${i}" ${owner||!ids.has(i)?'disabled':''}>${owner?owner.name:used?'해제':ids.has(i)?'장착':'미보유'}</button></div>`
  }).join('')||'<p>검색 결과가 없습니다.</p>'
}
$('#treasureKind').innerHTML='<option value="">모든 종류</option>'+[...new Set(treasureBook.slice(1).map(r=>r[1]))].map(k=>`<option>${k}</option>`).join('')
$('#treasureKind').onchange=$('#treasureSearch').oninput=showTreasures
$('#getRelics').onclick=()=>{
  collectAll=true
  equipment()
  showTreasures()
}
$('#treasureList').onclick=e=>{
  const id=+e.target.dataset.treasure
  if(!id||e.target.disabled)return
  draft.relic=draft.relic===id?0:id
  equipment()
  showTreasures()
}
function fields() {
  $('#role').innerHTML = Object.keys(classes).map(k=>`<option ${k===draft.role?'selected':''} value="${k}">${k} · ${classes[k].skill}</option>`).join('')
  equipment()
  $('#fields').innerHTML = stats.map(([key,label,min,max])=>`
    <div class="row">
      <label for="stat-${key}">${label} <small>${min}–${max}</small></label>
      <button type="button" data-key="${key}" data-step="-1" aria-label="${label} 감소">−</button>
      <input type="number" inputmode="numeric" id="stat-${key}" name="${key}" min="${min}" max="${max}" required value="${draft[key]}">
      <button type="button" data-key="${key}" data-step="1" aria-label="${label} 증가">+</button>
    </div>`).join('')
  $('#summary').innerHTML = summary(draft)
  $('#preview').src = draft.picture || art[editing]
  $('#warning').textContent = ''
}
function edit(i) {
  tone()
  beforeMax=null
  collectAll=false
  $('#treasureSearch').value=$('#treasureKind').value=''
  editing = i
  draft = {...heroes[i]}
  $('#who').textContent = `${draft.name} · ${draft.role}`
  fields()
  stockFields()
  editPage('officerFields')
  $('#editor').showModal()
}
function update() {
  draft.role = $('#role').value
  draft.relic = +$('#relic').value
  for (const [k,,min,max] of stats) {
    draft[k] = Math.min(max,Math.max(min,Math.round(Number(form.elements.namedItem(k).value))))
  }
  $('#summary').innerHTML = summary(draft)
}
$('#fields').oninput = update
$('#role').onchange = update
$('#relic').onchange = update
$('#fields').onclick = e => {
  const {key,step} = e.target.dataset
  if(!key) return
  const input = form.elements.namedItem(key)
  input.value = Math.min(+input.max,Math.max(+input.min,draft[key]+Number(step)))
  update()
}
$('#maxAll').onclick=()=>{
  const inputs=[...form.querySelectorAll('input[type=number]')]
  beforeMax??=inputs.map(input=>[input,input.value])
  for(const input of inputs)input.value=input.max
  update()
  editStatus()
}
$('#reset').onclick = () => {
  if(!$('#treasureFields').hidden){
    collectAll=false
    draft.relic=heroes[editing].relic||0
    equipment()
    return showTreasures()
  }
  if(beforeMax){
    for(const [input,value] of beforeMax)input.value=value
    beforeMax=null
    update()
    return editStatus()
  }
  if(!$('#resourceFields').hidden)return stockFields()
  draft = {...defaults[editing]}
  fields()
}
$('#original').onclick = () => {
  delete draft.picture
  $('#preview').src = art[editing]
}
$('#picture').onchange = async e => {
  const file = e.target.files[0]
  if(!file) return
  const current = draft
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  e.target.value = ''
  $('#warning').textContent = '그림을 불러오는 중…'
  try {
    await img.decode()
    if (draft !== current) return
    const c = document.createElement('canvas')
    c.width = 720
    c.height = 936
    const scale = Math.max(c.width/img.width,c.height/img.height)
    const w = img.width*scale, h = img.height*scale
    c.getContext('2d').drawImage(img,(720-w)/2,(936-h)/2,w,h)
    draft.picture = c.toDataURL('image/jpeg',.86)
    $('#preview').src = draft.picture
    $('#warning').textContent = ''
  } catch {
    if(draft === current) $('#warning').textContent = '그림을 열 수 없습니다. JPG 또는 PNG로 시도해 주세요.'
  } finally {
    URL.revokeObjectURL(url)
  }
}
form.onsubmit = e => {
  e.preventDefault()
  update()
  const previous = heroes.slice()
  const before={gold:state.gold,rice:state.rice,reserve:state.reserve,treasures:state.treasures}
  if(collectAll)state.treasures=treasureIds()
  for(const [key] of stocks)state[key]=$('#stock-'+key).valueAsNumber
  if(beforeMax){
    for(const id of state.allies)heroes[id]={...heroes[id],...maxStats}
  }
  // Keep any individual edits made after filling the maximums.
  heroes[editing] = draft
  if(!store()) {
    heroes=state.heroes=previous
    Object.assign(state,before)
    $('#warning').textContent = '저장 실패: 기기의 저장 공간 또는 브라우저 설정을 확인하세요.'
    return
  }
  $('#editor').close()
  tone(730)
  showRoster()
  if(collectAll)toast(`편성 및 보물 ${state.treasures.length-1}점 저장 완료`)
  else if(beforeMax)toast(`보유 장수 ${state.allies.length}명과 세력 자원 저장 완료`)
  else toast(stocks.some(([key])=>state[key]!==before[key])?'편성 및 세력 자원 저장 완료':`${draft.name} · 레벨 ${draft.level} 저장 완료`)
  beforeMax=null
}

$('#start').insertAdjacentHTML('afterbegin',icon('cross'))
$('#start').onclick=start
$('#scenario').onclick=()=>scenarios()
const tabs=[
  ['world','천하도',()=>showMap()],['inside','입성',()=>enterCity(state.seat)],
  ['home','편성',()=>prepare('practice',state.seat)],['','등용',()=>$('#inside').hidden?recruitPanel():visit(5,()=>recruitPanel())],
  ['','기록',journal],['','열전',continueStory]
]
$('#tabs').innerHTML=tabs.map(([id,label],i)=>`<button data-view="${id}">${label}</button>`).join('')
;[...$('#tabs').children].forEach((b,i)=>b.onclick=tabs[i][2])
initBattle()
initVoyage()
initSessions()
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol!=='file:') {
  const status=$('#offlineStatus')
  status.hidden=location.protocol!=='https:'
  status.textContent='오프라인용 파일 저장 중…'
  navigator.serviceWorker.addEventListener('message',({data})=>{
    if(data?.offlineProgress)status.textContent=`오프라인용 파일 저장 중 · ${data.offlineProgress}%`
  })
  function failed(){
    status.textContent='저장 실패 · 인터넷 연결 후 다시 열어 주세요'
  }
  navigator.serviceWorker.register('./sw.js').then(reg=>{
    const worker=reg.installing
    if(worker)worker.addEventListener('statechange',()=>{
      if(worker.state==='redundant'&&!reg.active)failed()
    })
    return navigator.serviceWorker.ready
  }).then(()=>{
    status.textContent='✓ 20.0 · 오프라인 준비 완료'
  }).catch(failed)
}
