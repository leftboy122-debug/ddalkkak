// Each campaign owns an autosave. Manual slots contain independent snapshots.
let stopScene,latest
const slotKey=n=>'chronicle.slot.'+n
function readSave(key){
  try{const d=JSON.parse(localStorage.getItem(key));longerTale(d?.data||d);const k=key.match(/^chronicle\.(\d+)\.\w+$/);if(d?.data)longerStory(d.data,d.id);else if(k)longerStory(d,+k[1]);return d}catch{return null}
}
function savedGames(){
  const saves=[]
  officerIds.forEach(id=>{
    for(const type of Object.keys(modeNames)){
      const data=readSave(`chronicle.${id}.${type}`)
      if(data)saves.push({id,type,data})
    }
  })
  saves.push(...taleSaves(),...lifeSaves())
  return saves.sort((a,b)=>(b.data.savedAt||0)-(a.data.savedAt||0))
}
function description({id,type,data}){
  if(data.life)return lifeDescription(id,data)
  const chapter=data.tale?(()=>{const keep=state;state=data;const a=storyNow().arcs[data.chapter];state=keep;return a})():storyFor(id).arcs[data.chapter]
  const position=data.chapterReport?`${chapter.place} 출발 전`:data.battle?`${data.battle.round}턴 전투 중`:data.scene?`이야기 ${data.scene.step+1}`:
    places[data.seat].name+' · '+({inside:'성 안',home:'편성',voyage:'세계 항해'}[data.view]||'천하도')
  return `${data.tale?taleLabel(data):defaults[id].name+'전'} · ${data.tale?chapter?`제${data.chapter+1}전투`:'완결':data.realm?data.owned.length===places.length?'천하통일':'통일전':type==='voyage'?'세계 원정':type==='history'?chapter?`제${data.chapter+1}화`:'완결':'가상'} · ${position}`
}
function showTitle(){
  stopScene?.()
  leaveCity()
  closeSea()
  $('#title').hidden=false
  $('#game').hidden=true
  const saves=savedGames()
  latest=saves.find(s=>state.life?s.data.life:s.data.life?false:state.tale?s.data.tale&&taleLabel(s.data)===taleLabel(state):!s.data.tale&&s.id===lead&&s.type===mode)||saves[0]
  $('#resume').disabled=!latest
  $('#lastPlay').textContent=latest?description(latest):''
}
function resumeGame(){
  stopScene?.()
  if(mode!=='history'&&!state.life)beginRealm()
  $('#title').hidden=true
  $('#game').hidden=false
  if(state.ending)return finale(state.ending)
  if(state.battle)return restoreBattle(state.battle)
  if(state.life)return state.life.war?openWar():openLife()
  if(!state.scene&&state.view==='inside')return enterCity(state.seat)
  if(!state.scene&&state.view==='home'&&state.preparation){
    const p=state.preparation
    strategy=p.strategy
    if(p.foe)worldFoe=p.foe
    return prepare(p.kind,p.id)
  }
  if(mode==='voyage'&&!state.voyage||state.view==='voyage'&&unified())return openVoyage()
  showMap()
  if(state.chapterReport&&currentArc())return chapterPassage()
  if(state.scene||(!state.chapter&&!state.intro)){
    state.intro=true
    const step=state.scene?.step||0
    if(mode==='history')continueStory(step)
    else freeCampaign(step)
  }else store()
}
function openSave(record){
  if(!record)return
  $('#panel').close()
  stopScene?.()
  lead=record.id
  mode=record.type
  state=structuredClone(record.data)
  if(state.life)wakeLife()
  loadOfficers()
  store()
  resumeGame()
}
function savePanel(writing){
  const records=[1,2,3].map(i=>readSave(slotKey(i)))
  if(!writing)records.push(...savedGames())
  panel(writing?'저장하기':'불러오기',`<div class="saves">${records.map((s,i)=>{
    const label=i<3?`기록 ${i+1}`:'자동'
    const date=s?.data.savedAt?new Date(s.data.savedAt).toLocaleString('ko-KR',{dateStyle:'short',timeStyle:'short'}):''
    return `<button data-slot="${i}" ${!s&&!writing?'disabled':''}>
      <span>${label}</span>${s?`<img src="${s.data.life?lifeFace(s):art[s.id]}" alt=""><div>${description(s)}<small>${date}${s.data.life?'':'　·　거점 '+s.data.owned.length}</small></div>`:'빈 기록'}</button>`
  }).join('')}</div>`)
  document.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.slot
    if(!writing)return openSave(records[i])
    const write=()=>{
      try{
        localStorage.setItem(slotKey(i+1),JSON.stringify({id:lead,type:mode,data:{...state,savedAt:Date.now()}}))
        $('#panel').close()
        toast(`기록 ${i+1}에 저장했습니다.`)
      }catch{notice('저장 실패','브라우저에 남은 저장 공간을 확인해 주세요.')}
    }
    if(records[i])notice('덮어쓸까요?',description(records[i]),'덮어쓰기',write)
    else write()
  })
}
function gameMenu(){
  if(!$('#battle').hidden&&locked)return
  panel('게임 메뉴',`<div class="saves">
    <button id="manualSave">저장하기</button><button id="manualLoad">불러오기</button>
    <button id="gameSound">음악과 효과음 · ${sound?'켜짐':'꺼짐'}</button>
    <button id="backTitle">시작 화면으로</button><button id="returnGame">게임으로 돌아가기</button></div>`)
  $('#gameSound').onclick=()=>{
    $('#sound').click()
    $('#gameSound').textContent='음악과 효과음 · '+(sound?'켜짐':'꺼짐')
  }
  $('#manualSave').onclick=()=>savePanel(true)
  $('#manualLoad').onclick=()=>savePanel(false)
  $('#returnGame').onclick=()=>$('#panel').close()
  $('#backTitle').onclick=()=>{
    if(!store())return
    $('#panel').close()
    showTitle()
  }
}
function initSessions(){
  $('#newGame').onclick=()=>scenarios('history',true)
  $('#resume').onclick=()=>openSave(latest)
  $('#loadGame').onclick=()=>savePanel(false)
  initTales()
  initLifeUI()
  $('#directions').onclick=()=>$('#help').click()
  for(const el of document.querySelectorAll('.openMenu'))el.onclick=gameMenu
  showTitle()
  const preview=()=>{
    if(location.hash!=='#oath'||$('#title').hidden)return
    history.replaceState(null,'',location.pathname+location.search)
    $('#title').hidden=true
    $('#game').hidden=false
    playScene('184년 · 도원결의',oath,showTitle,'preview')
  }
  window.addEventListener('hashchange',preview)
  preview()
}
function saveBattle(){
  if(locked||!active||!units[0].hp||!alive(true).length)return
  state.battle={
    selected,sortie,strategy,worldFoe,round,shield,ambush,duelled,wonDuel,aid,
    cols,rows,woods,walls,rocks,river,bridges,terrain,turn:units.indexOf(active),
    units:units.map(({picture,...unit})=>unit)
  }
  store()
}
function restoreBattle(data){
  ;({selected,sortie,strategy,round,shield,ambush,duelled,wonDuel,aid,woods,walls,rocks,river,bridges}=data)
  worldFoe=data.worldFoe??null
  units=structuredClone(data.units)
  configureField(data)
  active=units[data.turn]
  blocked=new Set([...rocks,...walls,...river])
  casting=locked=false
  viewScreen('battle')
  commandOpen=aiming=false
  $('#season').innerHTML=scenery(state.month)
  $('#log').textContent=battleGoal()
  paintField()
  render()
  center(active.pos)
}
