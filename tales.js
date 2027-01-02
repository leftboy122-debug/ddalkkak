// Scenario mode: one famous war, told from either side, with films between the battles.
// The wars themselves are written in talebook.js.
const taleSide=(t=state?.tale)=>t&&tales[t.id]?.sides[t.side]
const taleStories=new Map()
function storyNow(){
  if(state?.life)return lifeStory
  const t=state?.tale;if(!t)return storyFor(lead)
  const key=t.id+'.'+t.side;if(taleStories.has(key))return taleStories.get(key)
  const s=taleSide(t),story={base:s.base,team:s.team.split(' ').map(idOf),opening:s.goal,arcs:s.arcs.map(a=>{
    const [head,event,script,join='']=a,[fact,title,crisis,after,rivals='']=head.split('|'),[year,place,task,foe]=fact.split(' '),[before,plan,last]=script.split('==').map(x=>x.trim())
    return {year:+year,place,task,foe,title,crisis,after,rivals:rivals.split(' ').filter(Boolean),event:readEvent(event),script:{before,plan,after:last,join}}
  })}
  taleStories.set(key,story);return story
}
function readEvent(text){
  const m=text?.match(/^(\d+) (\w+) ([가-힣]+): (.+)$/);return m?{turn:+m[1],kind:m[2],who:m[3],words:m[4]}:null
}
const taleKey=(id,side)=>`chronicle.tale.${id}.${side}`
// Tales begun before the longer telling pick up at the battle they had reached.
function longerTale(d){
  const t=d?.tale,s=t&&!t.v&&tales[t.id]?.sides[t.side];if(!s)return d
  const at=n=>n<s.first.length?n?s.arcs.indexOf(s.first[n]):0:s.arcs.length,was=d.chapter
  t.v=2;d.chapter=was||d.scene||d.battle||d.intro?at(was):0
  if(!was&&(d.scene||d.battle||d.heard===0))d.chapter=s.arcs.indexOf(s.first[0])
  for(const k of ['picked','asked'])if(d[k]?.chapter===was)d[k].chapter=d.chapter
  if(d.heard===was)d.heard=d.chapter
  return d
}
const talesDone=()=>readSave('chronicle.tales')||{}
const taleLabel=data=>{const t=tales[data.tale.id];return `${t.name} · ${t.sides[data.tale.side].label}`}
const taleSaves=()=>Object.entries(tales).flatMap(([id,t])=>Object.keys(t.sides).flatMap(side=>{const data=readSave(taleKey(id,side));return data?.tale?[{id:idOf(t.sides[side].lead),type:'history',data}]:[]}))
// A hero without a classic art of their own borrows the nearest one under a new name.
const heroArt=()=>{const a=taleSide()?.art;return a?[a[0],unique[a[1]][1]]:unique[lead]||[({군주:'패왕의 기치',창병:'파진일창',기병:'질풍노도',궁병:'천리일시',방패병:'철벽진',책사:'신산귀모'})[heroes[lead].role],unique[heroArtKind()][1]]}
const heroArtKind=()=>taleSide()?.art?.[1]??(lead<unique.length?lead:({군주:0,창병:1,기병:5,궁병:4,방패병:8,책사:7})[heroes[lead].role])
const filmKey=part=>`${state.tale.id}-${state.tale.side}-${part}`
function taleFilm(again){
  if(!state.tale||state.scene||again)return null
  const s=taleSide(),n=state.chapter,part=n?s.reels?s.reels.get(s.arcs[n]):'m'+n:'o',text=n?s.mid?.[part?.slice(1)]:s.open
  return text&&!state.films?.[part]?{part,text}:null
}
function playTale(part,text,then){
  Film.play(text,part==='o'?tales[state.tale.id].name:part==='e'?taleSide().ending[0]:storyNow().arcs[state.chapter]?.title||'',filmKey(part)).then(()=>{(state.films??={})[part]=1;store();then()})
}
// Stand-ins answer to the name of the person they play for as long as the tale lasts.
function taleNames(){
  const s=taleSide(),cast=[...s.team.split(' '),...s.arcs.flatMap(a=>(a[3]||'').split(' '))]
  for(const n of cast)if(n&&rosterId(n)<0&&stands[n]!==undefined)heroes[stands[n]].name=n
}
function beginTale(id,side){
  const t=tales[id].sides[side],who=idOf(t.lead)
  $('#panel').close();stopScene?.()
  lead=who;mode='history'
  const home=cityId(t.base),party=[who,...t.team.split(' ').map(n=>{const id=rosterId(n);return id<0?stands[n]:id})]
  state={tale:{id,side,v:2},gold:2400,rice:1600,reserve:400,year:0,month:t.month||3,chapter:0,seat:home,records:[],treasures:[0,1],owned:[home],deployed:[...party],allies:[...party],upgrades:{[home]:[2,2,2,2,2,2]},films:{}}
  state.year=storyNow().arcs[0].year
  loadOfficers()
  taleNames()
  heroes.forEach(h=>{if(h)h.level=8})
  for(const g of (t.gifts||'').split(' ').filter(Boolean)){const m=g.match(/^([가-힣]+)(\d+)$/),i=+m[2];if(!state.treasures.includes(i))state.treasures.push(i);heroes[idOf(m[1])].relic=i}
  Object.assign(state.items,{만두:4,상처약:3,신령주:1})
  store();resumeGame()
}
function taleList(){
  const done=talesDone()
  panel('시나리오 · 이름난 전투',`<p>한 전쟁을 골라 어느 쪽 깃발 아래 설지 정합니다. 진영마다 이야기와 결말이 다릅니다.</p>
    <div class="taleList">${Object.entries(tales).map(([id,t])=>{const n=Object.keys(t.sides).filter(s=>done[id+'.'+s]).length;return `<button class="taleCard" data-tale="${id}"><img loading="lazy" alt="" src="assets/${filmCovers.has(id)?'film/cover-'+id+'.webp?2':'set-'+t.cover+'.webp'}">${n?`<em>${n===2?'양편 완결':'한편 완결'}</em>`:''}<span>${t.name}<small>${t.when}</small></span></button>`}).join('')}</div>`)
  for(const b of document.querySelectorAll('[data-tale]'))b.onclick=()=>taleSides(b.dataset.tale)
}
function taleSides(id){
  const t=tales[id],done=talesDone()
  panel(`시나리오 · ${t.name}`,`<p>${t.about}</p><div class="taleSides">${Object.entries(t.sides).map(([key,s])=>{
    const save=readSave(taleKey(id,key)),who=idOf(s.lead)
    return `<section class="taleSide"><img src="${art[who]}" alt=""><div><b>${s.label}</b><p>${s.goal}</p><small>주인공 ${s.lead} · 동료 ${s.team.split(' ').join(' · ')}<br>전투 ${s.arcs.length}회${s.fiction?' · 역사와 다른 가상 결말':' · 역사를 따른 결말'}${done[id+'.'+key]?' · 완결함':''}</small></div>
    <div class="modes">${save?.tale?`<button data-go="${key}">이어하기 · ${save.ending?'결말':'제'+(save.chapter+1)+'전투'}</button>`:''}<button class="on" data-new="${key}">${save?.tale?'처음부터':'시작'}</button>${done[id+'.'+key]?`<button data-reel="${key}">영상 보기</button>`:''}</div></section>`}).join('')}</div>
    <div class="modes"><button id="taleBack">다른 시나리오</button></div>`)
  $('#taleBack').onclick=taleList
  for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>openSave({id:idOf(t.sides[b.dataset.go].lead),type:'history',data:readSave(taleKey(id,b.dataset.go))})
  for(const b of document.querySelectorAll('[data-reel]'))b.onclick=()=>taleReel(id,b.dataset.reel)
  for(const b of document.querySelectorAll('[data-new]'))b.onclick=()=>{const start=()=>beginTale(id,b.dataset.new)
    readSave(taleKey(id,b.dataset.new))?notice('처음부터 시작할까요?',`${t.name} · ${t.sides[b.dataset.new].label}의 자동 저장 기록을 새로 씁니다. 직접 저장한 기록은 유지됩니다.`,'처음부터',start):start()}
}
async function taleReel(id,side){
  const s=tales[id].sides[side];$('#panel').close()
  for(const [part,text] of [['o',s.open],...s.arcs.map(a=>s.reels.get(a)).filter(p=>p&&s.mid[p.slice(1)]).map(p=>[p,s.mid[p.slice(1)]]),['e',s.end]])if(await Film.play(text,part==='e'?s.ending[0]:tales[id].name,`${id}-${side}-${part}`)==='skip')break
  taleSides(id)
}
function taleFinale(){
  const {id,side}=state.tale,t=tales[id],s=taleSide(),other=Object.keys(t.sides).find(k=>k!==side)
  showMap()
  const card=()=>{
    delete state.ending;store()
    try{localStorage.setItem('chronicle.tales',JSON.stringify({...talesDone(),[id+'.'+side]:1}))}catch{}
    panel(`${t.name} · ${s.label}`,`<div class="endCard"><img src="${face(lead)}" alt="${s.lead}"><small>${s.fiction?'假想 終章':'史實 終章'}</small><h2>${s.ending[0]}</h2><p>${s.ending[1]}</p>
      <div>${s.fiction?'역사와 다른 가상의 결말입니다.':'역사와 연의의 줄거리를 따른 결말입니다.'}</div></div>
      <div class="modes"><button id="taleOther" class="on">반대편 이야기 · ${t.sides[other].label}</button><button id="taleAgain">결말 영상 다시 보기</button><button id="taleMore">다른 시나리오</button><button id="toTitle">시작 화면</button></div>`)
    $('#taleOther').onclick=()=>taleSides(id)
    $('#taleMore').onclick=taleList
    $('#taleAgain').onclick=()=>{$('#panel').close();playTale('e',s.end,card)}
    $('#toTitle').onclick=()=>{$('#panel').close();showTitle()}
  }
  state.films?.e?card():playTale('e',s.end,card)
}
// ---------------------------------------------------------------- on the battlefield
// Scenarios, and the hero stories marked as lively, bring their rivals and turning points onto the field.
const lively=()=>isStory()&&(state.tale||storyNow().lively)
// Named rivals stand among the enemy ranks.
function taleRivals(){
  const list=lively()?currentArc().rivals:[];if(!list.length)return
  const line=units.filter(u=>u.enemy&&!u.boss)
  list.forEach((name,i)=>{const u=line[i],id=idOf(name);if(!u)return;if(id<0){Object.assign(u,{name,named:true,hp:u.hp+14,max:u.max+14,attack:u.attack+2});return}const h=heroes[id];Object.assign(u,{name,id,role:h.role,named:true,hp:u.hp+18,max:u.max+18,attack:u.attack+3,defense:(h.role==='방패병'?16:10)+difficulty()+1,move:h.role==='기병'?7:5})})
}
const eventNames={fire:'화공',flood:'수공',aid:'원군',fear:'적진 혼란',blow:'위기'}
// The turning point of the battle, once, at the start of its turn.
async function taleEvent(){
  const e=lively()&&currentArc().event;if(!e||round!==e.turn)return
  const foes=alive(true),ours=alive(false),boss=chief()
  if(e.kind==='fire'||e.kind==='flood')for(const u of foes){const n=Math.round(u.max*(u===boss?.18:.30));u.hp=Math.max(1,u.hp-n);battleEffects.show(u,u,e.kind==='fire'?'화계':'낙뢰',-n);if(e.kind==='flood')u.stunned=true}
  if(e.kind==='aid')for(const u of ours){const n=Math.min(40,u.max-u.hp);u.hp+=n;u.attack+=5;battleEffects.show(u,u,'고무',n)}
  if(e.kind==='fear')for(const u of foes){u.stunned=true;u.attack-=4}
  if(e.kind==='blow')for(const u of ours){const n=Math.min(u.hp-1,Math.round(u.max*.12));u.hp-=n;battleEffects.show(u,u,'화계',-n)}
  const [id,alias]=speakerId(e.who)
  render()
  const effect={fire:'불길이 적진을 덮쳤습니다. 적 전군 체력 감소',flood:'물이 적진을 삼켰습니다. 적 전군 체력 감소, 한 턴 행동 불가',aid:'원군이 닿았습니다. 아군 체력 회복, 공격 +5',fear:'적진이 흔들립니다. 적 한 턴 행동 불가, 공격 −4',blow:'아군이 타격을 입었습니다. 체력을 추스르십시오'}[e.kind]
  $('#log').textContent=effect
  if(delegated)return
  await new Promise(done=>{notice(eventNames[e.kind],`<div class="fieldBrief"><img src="${face(id)}" alt=""><div><b>${alias||castName(id)}</b><p>${e.words}</p><strong>${effect}</strong></div></div>`,'계속',done,true)})
}
function initTales(){
  // The films follow quietly once the game itself is safe on the device.
  navigator.serviceWorker?.ready.then(r=>setTimeout(()=>r.active?.postMessage({films:[...suitPaint.album(),...cityAlbum(),...filmPlates].flatMap(k=>k.startsWith('./')?[k]:[`./assets/film/${k}.webp?2`,`./assets/film/${k}-m.webp?2`]).concat([...filmCovers].map(id=>`./assets/film/cover-${id}.webp?2`))}),9000)).catch(()=>{})
  $('#newGame').insertAdjacentHTML('afterend','<button id="taleMode">시나리오</button>')
  $('#taleMode').onclick=taleList
}
