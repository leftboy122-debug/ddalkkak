// Screens of 장수제: choosing a life, the city, the map, and every conversation in between.
const leadSearch='<input id="leadSearch" type="search" placeholder="주인공 검색 · 이름, 세력, 병종" aria-label="주인공 검색">'
const lifeDoor=`<button class="plan lifeDoor" id="lifeDoor"><b>장수제 — 한 사람의 일생</b><small>재야·일반·태수·군주 어디서든 시작해 출사하고, 공을 세우고, 벗을 사귀고, 거병합니다. 장수 152명 또는 직접 만든 장수로 플레이합니다.</small></button><h4>천하쟁패</h4>`
function wireSearch(nodes,idFor){
  const box=$('#leadSearch');if(!box)return
  box.oninput=()=>{const words=box.value.trim().split(/\s+/);for(const n of nodes){const id=idFor(n);n.hidden=!words.every(w=>`${defaults[id].name} ${factions[id]} ${defaults[id].role}`.includes(w))}}
}
function wireFiction(){$('#lifeDoor').onclick=()=>lifeEraMenu();wireSearch(document.querySelectorAll('[data-lead]'),n=>+n.dataset.lead)}
// ---------- saves ----------
const lifeSaves=()=>{const data=readSave(lifeKey);return data?.life?[{id:+Object.keys(data.life.men).find(i=>+i===data.life.hero)||0,type:'fiction',data}]:[]}
const lifeFace=s=>s.id===customId?art[s.data.life.me.look]:s.data.heroes?.[s.id]?.picture||art[s.id]
function lifeDescription(id,data){
  const m=data.life.men[id]
  return `${data.heroes?.[id]?.name||defaults[id]?.name} · 장수제 · ${data.year}년 ${data.month}월 · ${m.c<OLD_TOWNS?lifeTowns[m.c].name:data.life.keeps?.[m.c-OLD_TOWNS]?.name||'새 성'}${data.battle||data.life.war?' · 전투 중':''}`
}
// ---------- a small vocabulary for windows ----------
const sayBox=(id,text,extra='')=>`<div class="lifeSay"><img src="${typeof id==='number'?face(id):id}" alt=""><div>${typeof id==='number'?`<b>${castName(id)||''}</b>`:''}<p>${text}</p>${extra}</div></div>`
// options: [label, note, action, disabled]; a missing action simply closes the window.
function lifeAsk(title,html,options,locked){
  panel(title,`<div class="lifeAsk">${html}</div><div class="lifeOptions">${options.map(([label,note,,off],i)=>`<button class="plan" data-opt="${i}" ${off?'disabled':''}>${label}${note?`<small>${note}</small>`:''}</button>`).join('')}</div>`)
  $('#panel').dataset.locked=locked?1:''
  for(const b of document.querySelectorAll('#panel [data-opt]'))b.onclick=()=>{const act=options[+b.dataset.opt][2];if(act)act();else closeAsk()}
}
function closeAsk(){delete $('#panel').dataset.locked;$('#panel').close();openLife()}
function lifeDone(title,html,then){lifeAsk(title,html,[['확인','',then||closeAsk]],true)}
function initLifeUI(){
  $('#panel').addEventListener('cancel',e=>{if($('#panel').dataset.locked||$('#lifeBout'))e.preventDefault()})
  $('#panel').addEventListener('close',()=>{if($('#panel').open)return;delete $('#panel').dataset.locked;$('#lifeBout')?.remove();if(inLife()&&!$('#life').hidden)renderLife()})
}
const apTag=n=>`행동력 ${n}`
const spend=(n=1)=>{const me=state.life.me;if(me.ap<n){toast('행동력이 모자랍니다. 다음 달로 넘어가세요.');return false}me.ap-=n;return true}
const statLine=id=>Object.keys(lifeStat).map(k=>`<span>${lifeStat[k]} <b>${st(id,k)}</b></span>`).join('')
const forceDot=f=>`<i class="dot" style="background:${f<0?'#8b8b85':forceOf(f).color}"></i>`
const lifeEul=w=>w+josa(w,'을','를')
// ---------- choosing a life ----------
function lifeEraMenu(){
  const save=lifeSaves()[0]
  panel('장수제 · 시대 고르기',`<p>한 달마다 행동력을 써서 일하고, 배우고, 사람을 만납니다. 석 달마다 평정에서 임무를 받습니다. 천하는 스스로 움직입니다.</p>
    ${save?`<button class="plan" id="lifeResume">이어하기<small>${lifeDescription(save.id,save.data)}</small></button>`:''}
    <div class="modes eraTabs" role="tablist"><button data-shelf="0" role="tab">사실 시나리오 <b>${eraShelf(false).length}</b></button><button data-shelf="1" role="tab">가상 시나리오 <b>${eraShelf(true).length}</b></button></div><p id="eraNote"></p><div class="lifeEras" id="eraList"></div>`)
  if(save)$('#lifeResume').onclick=()=>openSave(save)
  const shelf=n=>{eraTab=n;for(const b of document.querySelectorAll('[data-shelf]')){const on=+b.dataset.shelf===n;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)}$('#eraNote').textContent=n?'그날의 바람이 다르게 불었다면. 역사가 갈라진 자리에서 시작합니다.':'역사에 적힌 그해의 세력과 장수로 시작합니다.';$('#eraList').innerHTML=eraShelf(!!n).map(k=>{const e=lifeEras[k];return `<button class="plan" data-era="${k}"><b>${e.name}</b> <em>${e.when}</em><small>${e.about}<br>고를 수 있는 장수 ${eraMen(k).size}명</small></button>`}).join('');for(const b of document.querySelectorAll('[data-era]'))b.onclick=()=>lifePeople(b.dataset.era)}
  for(const b of document.querySelectorAll('[data-shelf]'))b.onclick=()=>shelf(+b.dataset.shelf);shelf(eraTab)
}
let eraTab=0
const lifeStart=(era,go)=>readSave(lifeKey)?.life?notice('새 인생을 시작할까요?','장수제의 자동 저장 기록을 새 이야기로 바꿉니다. 직접 저장한 기록은 유지됩니다.','시작',go):go()
function lifePeople(era){
  const e=lifeEras[era],men=eraMen(era),ids=[...men.keys()]
  let pick=null,sort='fame'
  const stat=(id,k)=>k==='force'||k==='guard'?defaults[id][k]:lifeStats[defaults[id].name][{wit:0,rule:1,charm:2}[k]]
  const total=id=>Object.keys(lifeStat).reduce((s,k)=>s+stat(id,k),0)
  const lords=[...new Set([...men.values()].map(m=>m.f).filter(Boolean))]
  panel(`${e.name} · 인물 고르기`,`${e.tale?`<p class="lifeTale">${e.tale}</p>`:''}<div class="modes"><button id="eraBack">시대 다시 고르기</button><button id="makeOwn" class="on">새 장수 만들기</button></div>
    <div class="lifeFilter"><input id="lifeFind" type="search" placeholder="이름 검색" aria-label="이름 검색">
      <select id="lifeSide" aria-label="소속"><option value="">모든 소속</option><option value="lord">군주만</option><option value="free">재야만</option>${lords.map(n=>`<option value="${n}">${n}군</option>`).join('')}</select>
      <select id="lifeSort" aria-label="정렬"><option value="fame">종합 순</option>${Object.entries(lifeStat).map(([k,n])=>`<option value="${k}">${n} 순</option>`).join('')}</select></div>
    <small id="lifeCount" role="status"></small><div id="lifeGrid"></div><div id="lifePick" hidden></div>`)
  const draw=()=>{
    const q=$('#lifeFind').value.trim(),side=$('#lifeSide').value
    const list=ids.filter(i=>{const m=men.get(i);return defaults[i].name.includes(q)&&(!side||(side==='lord'?m.lord:side==='free'?!m.f:m.f===side))}).sort((a,b)=>sort==='fame'?total(b)-total(a):stat(b,sort)-stat(a,sort))
    $('#lifeCount').textContent=`${list.length}명`
    $('#lifeGrid').innerHTML=list.map(i=>{const m=men.get(i);return `<button data-man="${i}" class="${i===pick?'on':''}"><img loading="lazy" src="${art[i]}" alt=""><b>${defaults[i].name}</b><small>${m.lord?'군주':m.f?m.f+'군':'재야'}${sort==='fame'?'':' · '+stat(i,sort)}</small></button>`}).join('')||'<p>해당하는 인물이 없습니다.</p>'
  }
  $('#lifeGrid').onclick=ev=>{
    const b=ev.target.closest('[data-man]');if(!b)return
    pick=+b.dataset.man;const m=men.get(pick),box=$('#lifePick');box.hidden=false
    for(const x of $('#lifeGrid').children)x.classList.toggle('on',x===b)
    box.innerHTML=`<img src="${art[pick]}" alt=""><div><b>${defaults[pick].name}</b> <small>${defaults[pick].role} · ${m.lord?'군주로 시작':m.f?m.f+' 휘하의 장수로 시작':'재야에서 시작'}</small><div class="lifeStats">${Object.keys(lifeStat).map(k=>`<span>${lifeStat[k]} <b>${stat(pick,k)}</b></span>`).join('')}</div></div><button class="primary" id="lifeGo">시작</button>`
    $('#lifeGo').onclick=()=>lifeStart(era,()=>{beginLife(era,pick);resumeGame()})
  }
  $('#lifeFind').oninput=$('#lifeSide').onchange=draw
  $('#lifeSort').onchange=()=>{sort=$('#lifeSort').value;draw()}
  $('#eraBack').onclick=lifeEraMenu;$('#makeOwn').onclick=()=>lifeMaker(era)
  draw()
}
const makerPool=360
// With add, the finished officer joins the present world instead of starting a new life.
function lifeMaker(era,add){
  const v={force:72,guard:72,wit:72,rule:72,charm:72},looks=[...officerIds,200,201,202,205,207,209]
  let look=57
  panel(add?'에디터 · 새 장수 추가':'새 장수 만들기',`<div class="modes"><button id="makerBack">${add?'에디터로':'인물 고르기로'}</button><button id="makerDice">무작위</button></div>
    <div class="maker"><img id="makerFace" alt="초상"><div><label>이름 <input id="makerName" maxlength="5" value="이한" autocomplete="off"></label>
      <label>성별 <select id="makerSex"><option value="m">남</option><option value="f">여</option></select></label>
      <label>병종 <select id="makerRole">${Object.keys(classes).map(r=>`<option ${r==='창병'?'selected':''}>${r}</option>`).join('')}</select></label>
      <label>특기 <select id="makerArt">${Object.entries(lifeArts).map(([n,a])=>`<option value="${n}">${n} · ${a[0]}</option>`).join('')}</select></label>
      <label>시작 도시 <select id="makerTown">${lifeTowns.slice(0,OLD_TOWNS).map((t,i)=>`<option value="${i}" ${t.name==='낙양'?'selected':''}>${t.name}</option>`).join('')}</select></label></div></div>
    <p id="makerLeft" role="status"></p><div id="makerStats">${Object.entries(lifeStat).map(([k,n])=>`<label>${n}<input type="range" min="30" max="98" data-k="${k}"><b></b></label>`).join('')}</div>
    <h4>얼굴</h4><div id="makerFaces">${looks.map(i=>`<button data-look="${i}"><img loading="lazy" src="${art[i]}" alt="${defaults[i]?.name||npcNames[i]}"></button>`).join('')}</div>
    <button class="primary" id="makerGo">${add?'천하에 추가':'재야에서 시작'}</button>`)
  const draw=()=>{
    const left=makerPool-Object.values(v).reduce((a,b)=>a+b)
    $('#makerLeft').textContent=add?`능력 합계 ${makerPool-left} · 제한 없음`:`남은 능력 ${left} (합계 ${makerPool}까지)`;$('#makerLeft').classList.toggle('over',!add&&left<0)
    for(const i of document.querySelectorAll('#makerStats input')){i.value=v[i.dataset.k];i.nextElementSibling.textContent=v[i.dataset.k]}
    $('#makerFace').src=art[look];for(const b of $('#makerFaces').children)b.classList.toggle('on',+b.dataset.look===look)
    $('#makerGo').disabled=!add&&left<0||!$('#makerName').value.trim()
  }
  $('#makerStats').oninput=e=>{v[e.target.dataset.k]=+e.target.value;draw()}
  $('#makerName').oninput=draw
  $('#makerFaces').onclick=e=>{const b=e.target.closest('[data-look]');if(b){look=+b.dataset.look;$('#makerSex').value=isWoman(look)?'f':'m';draw()}}
  $('#makerDice').onclick=()=>{
    const w=Object.keys(v).map(()=>Math.random()+.25),s=w.reduce((a,b)=>a+b);Object.keys(v).forEach((k,i)=>v[k]=clamp(Math.floor(30+(makerPool-150)*w[i]/s),30,98))
    $('#makerSex').value=Math.random()<.5?'m':'f';look=anyOf(looks.filter(i=>isWoman(i)===($('#makerSex').value==='f')))
    $('#makerName').value=anyOf([...'강권남류문백서송신안양연오윤임정진하한'])+anyOf($('#makerSex').value==='f'?['서연','설','채운','소하','영','란']:['무진','한','도윤','검','서','태강','윤'])
    $('#makerRole').value=anyOf(Object.keys(classes));$('#makerArt').value=anyOf(artNames);draw()
  }
  if(add)$('#makerTown').value=herePlace()
  $('#makerBack').onclick=()=>add?lifeEditor('men'):lifePeople(era)
  $('#makerGo').onclick=()=>{
    const custom={name:$('#makerName').value.replace(/[<>&"'`]/g,'').trim()||'무명',look,woman:$('#makerSex').value==='f',role:$('#makerRole').value,art:$('#makerArt').value,town:+$('#makerTown').value,force:v.force,guard:v.guard,base:[v.wit,v.rule,v.charm]}
    if(add)return add(custom)
    lifeStart(era,()=>{beginLife(era,customId,custom);resumeGame()})
  }
  draw()
}
// ---------- the main screen ----------
function openLife(){
  if(!inLife())return
  state.life.hero=lead;state.view='life'
  delete state.battle
  if(manOf(lead).out||heroField()!==null||state.life.view==='land')return openLand()
  viewScreen('life');renderLife()
  store()
  if(!$('#panel').open)nextLifeCard()
}
const lifeSpots=[['hall','관청','임무·인사·출진',50,27],['homes','저택가','장수 방문',24,45],['inn','주점','소문·의뢰',76,40],['market','시장','선물·보물',57,55],['study','서당','학문·설전',20,72],['camp','수련장','무예·대련',80,70],['home','내 집','가족·전기',45,79],['gate','성문','다른 도시로',63,90]]
function renderLife(){
  const L=state.life,me=L.me,t=herePlace(),T=L.towns[t],s=statusOf(lead),f=myForce(),el=$('#life')
  const ap='●'.repeat(Math.max(0,me.ap))+'○'.repeat(Math.max(0,maxAp()-me.ap))
  const task=me.task?`<button class="lifeTask" id="lifeTask"><b>임무</b> ${me.task.title} <progress value="${Math.min(me.task.got,me.task.goal)}" max="${me.task.goal}"></progress> ${Math.max(0,me.task.due-L.turn)}달 남음</button>`:me.errand?`<span class="lifeTask"><b>의뢰</b> ${lifeErrands[me.errand.kind][0]}${me.errand.to!==undefined?' → '+townName(me.errand.to):''} · ${Math.max(0,me.errand.due-L.turn)}달 남음</span>`:`<span class="lifeTask">${lifeHint()}</span>`
  el.innerHTML=`<div class="lifeTop"><button id="lifeMe"><img src="${face(lead)}" alt=""><span><b>${heroes[lead].name}</b><small>${forceDot(f)}${f<0?'':forceName(f)+' '}${s}${f>=0?' · '+lifeRanks[manRank(lead)]:''}</small></span></button>
      <div class="lifeDate"><b>${state.year}년 ${state.month}월</b><small aria-label="행동력 ${me.ap}">행동력 <i>${ap}</i></small></div>
      <div class="lifeGold"><small>금</small><b>${state.gold.toLocaleString('ko')}</b></div>
      <nav class="toolbox"><button id="lifeMap">${toolIcon('map')}<span>천하</span></button><button id="lifeFolk">${toolIcon('helm')}<span>인물</span></button><button id="lifePowers">${toolIcon('flag')}<span>세력</span></button><button id="lifeEdit">${toolIcon('scroll')}<span>에디터</span></button><button id="lifeMenu">${toolIcon('menu')}<span>메뉴</span></button><button id="lifeHelp">${toolIcon('help')}<span>도움말</span></button></nav></div>
    <div class="lifeStage">${`<div class="lifeCity"><img class="lifeSet" id="lifeScape" src="${cityPicture(t)}" alt=""><canvas class="lifeSet" id="lifeTint" aria-hidden="true" hidden></canvas><canvas class="lifeSet" id="lifeFolks" role="img" aria-label="거리를 오가는 사람들"></canvas>
      <div class="lifePlate"><b>${townName(t)}</b><span>${forceDot(T.f)}${forceName(T.f)}${T.gov!==null&&T.gov!==undefined?' · 태수 '+heroes[T.gov].name:''}</span><small>병력 ${T.men.toLocaleString('ko')} · 농업 ${Math.round(T.farm)} · 상업 ${Math.round(T.trade)} · 치안 ${Math.round(T.order)} · 방비 ${Math.round(T.wall)}</small></div>
      ${lifeSpots.map(([k,n,d,x,y])=>`<button class="lifeSpot" data-spot="${k}" style="left:${x}%;top:${y}%"><b>${n}</b><small>${d}</small></button>`).join('')}</div>`}</div>
    <div class="lifeFoot">${task}<button id="lifeNext" class="primary">다음 달 ›</button></div>`
  cityScape(t)
  $('#lifeMe').onclick=()=>lifeSheet(lead)
  $('#lifeMap').onclick=()=>openLand(landTowns[herePlace()])
  $('#lifeFolk').onclick=()=>lifeFolk()
  $('#lifePowers').onclick=lifePowers
  $('#lifeMenu').onclick=()=>{gameMenu();const b=document.createElement('button');b.textContent='은퇴하고 전기를 남긴다';b.onclick=lifeRetire;$('#panelBody .saves').append(b)}
  $('#lifeHelp').onclick=lifeHelp
  $('#lifeEdit').onclick=()=>lifeEditor()
  $('#lifeNext').onclick=()=>me.ap>2?notice('다음 달로',`행동력이 ${me.ap} 남았습니다. 쓰지 않은 행동력은 사라집니다.${me.task&&lifeWorks[me.task.kind]?'<br>임무에 모두 쓰고 넘어갈 수도 있습니다.':''}`,me.task&&lifeWorks[me.task.kind]&&inMyTown()?'임무에 쓰고 넘기기':'그냥 넘기기',()=>{if(me.task&&lifeWorks[me.task.kind]&&inMyTown())while(me.ap>0&&me.task)workOnce(me.task.kind);lifeNextMonth()}):lifeNextMonth()
  if($('#lifeTask'))$('#lifeTask').onclick=()=>lifeWorks[me.task.kind]?lifeHall():lifeDone('맡은 임무',`<p>${me.task.title}</p><p>${{recruit:'주점과 저택가에서 재야 장수를 만나 등용하세요.',battle:'출진령에 응하거나, 태수 이상이면 관청이나 천하 지도에서 출진하세요.'}[me.task.kind]}</p>`)
  {for(const b of el.querySelectorAll('[data-spot]'))b.onclick=()=>({hall:lifeHall,homes:()=>lifeHomes(),inn:lifeInn,market:lifeMarket,study:()=>lifeTrain('study'),camp:()=>lifeTrain('camp'),home:lifeHome,gate:lifeGate})[b.dataset.spot]()
    const c=el.querySelector('.lifeStage');c.scrollLeft=(c.scrollWidth-c.clientWidth)/2}
}
const inMyTown=()=>myForce()>=0&&hereTown().f===myForce()
function lifeHint(){
  const s=statusOf(lead)
  if(s==='재야')return hereTown().f>=0?'관청에서 출사하거나, 주점의 의뢰로 이름을 높이세요.':'주인 없는 도시입니다. 명성과 동지가 있으면 거병할 수 있습니다.'
  if(s==='두령')return '성을 얻어야 군주가 됩니다. 관청에서 빈 성에 들거나 성을 치세요.'
  if(s==='군주')return '관청에서 인사·외교·계략·출진을 명합니다.'
  return '다음 평정에서 임무를 받습니다. 그동안 일하고 배우고 사람을 만나세요.'
}
function lifeNextMonth(){
  landOn();if(landMine().length){toast('지휘하는 부대가 길 위에 있습니다. 지도에서 순을 넘기세요.');return openLand()}
  while(!landStep()&&!state.life.queue.length);
  renderLife();store();state.life.land.decade?nextLifeCard():lifeDigest()
}
function lifeDigest(){
  const big=state.life.news.filter(n=>n.big),small=state.life.news.filter(n=>!n.big)
  if(!state.life.news.length)return nextLifeCard()
  if(!big.length&&!state.life.queue.length){toast(small[0].text);return}
  panel(`${state.year}년 ${state.month}월 · 천하 소식`,`<div class="lifeNews">${big.map(n=>`<p class="big">${n.text}</p>`).join('')}${small.slice(0,7).map(n=>`<p>${n.text}</p>`).join('')}</div><button class="primary" id="newsOk">확인</button>`)
  $('#newsOk').onclick=()=>{$('#panel').close();store();nextLifeCard()}
}
// ---------- cards: things that wait for an answer ----------
function nextLifeCard(){
  const L=state.life,q=L.queue[0];if(!q)return
  L.queue.shift()
  const next=()=>{delete $('#panel').dataset.locked;$('#panel').close();renderLife();store();nextLifeCard()}
  const cards={
    start(){
      const s=statusOf(lead)
      lifeAsk(`${heroes[lead].name}의 이야기`,(lifeEras[L.era]?.tale?`<p class="lifeTale"><b>${lifeEras[L.era].name}</b>${lifeEras[L.era].tale}</p>`:'')+sayBox(lead,`${state.year}년 봄, ${townName(herePlace())}. ${s==='재야'?'주인 없는 몸이라 갈 수 있는 길이 많다.':s==='군주'?'깃발 아래 모인 얼굴들이 첫 명을 기다린다.':forceName(myForce())+'의 말석에서 하루가 시작된다.'}`)+`<ul class="lifeTips"><li>한 달에 행동력만큼 움직입니다. 화면 위 ● 표시가 남은 행동력입니다.</li><li>관청에서 일하면 공적이 쌓이고 품계가 오릅니다. 높은 품계에서는 태수와 도독이 됩니다.</li><li>저택가에서 장수를 찾아가 친해지면 특기를 배우고, 의형제와 배필을 맺고, 뒷날 함께 거병합니다.</li><li>석 달마다 평정이 열립니다. 그 밖의 시간은 마음대로 쓰세요.</li></ul>`,[['시작한다','',next]],true)
    },
    note(){lifeDone(q.title,`<p>${q.text}</p><p class="gain">${q.gain||''}</p>`,next)},
    rank(){lifeLog(`${lifeRanks[q.rank]} ${lifeRankNames[q.rank]}에 오르다.`);lifeDone('승진',sayBox(isLord()?lead:forceOf(myForce())?.lord??lead,`그대를 ${lifeRanks[q.rank]} ${lifeRankNames[q.rank]}에 봉한다.`)+`<p class="gain">녹봉이 오르고${q.rank===2?', 이제 도시의 태수를 맡을 수 있습니다':q.rank===4||q.rank===7?', 달마다 행동력이 하나 늘었습니다':' 맡을 수 있는 일이 넓어졌습니다'}.</p>`,next)},
    council(){if(myForce()<0||!townsOf(myForce()).length)return next();lifeCouncil(next)},
    task(){
      if(q.done){lifeLog(`임무 ‘${q.task.title}’를 완수하다.`);lifeDone('임무 완수',(isLord()?'':sayBox(forceOf(myForce())?.lord??lead,'기한보다 말이 먼저 닿았군. 수고했소.'))+`<p class="gain">공적 +${Math.round(q.task.merit*(q.task.bold?1.6:1))} · 금 +${Math.round(q.task.pay*(q.task.bold?1.6:1))}</p>`,next)}
      else lifeDone('임무 기한 만료',`<p>‘${q.task.title}’를 기한 안에 마치지 못했습니다.</p><p class="gain">공적 −20</p>`,next)
    },
    event(){
      const e=lifeEvents.find(x=>x.id===q.id)
      lifeAsk(`${townName(herePlace())}에서 있었던 일`,`<p class="lifeTale">${e.text}</p>`,e.picks.map(([label,fx,after])=>[label,'',()=>{
        const g=fx.match(/gold-(\d+)/);if(g&&state.gold<+g[1])return toast('금이 모자랍니다.')
        const note=lifeEffect(fx);lifeDone(label,`<p class="lifeTale">${after}</p><p class="gain">${note}</p>`,next)}]),true)
    },
    caller(){
      const i=q.id
      lifeAsk('반가운 손님',sayBox(i,anyOf(lifeWarm)),[
        ['밤늦도록 이야기를 나눈다','친밀도가 오릅니다',()=>{const n=warm(i,7);lifeDone('손님',sayBox(i,anyOf(lifeTalk[heroes[i].role]).replace('{me}',heroes[lead].name))+`<p class="gain">친밀도 +${n}</p>`,next)}],
        ['함께 수련한다','능력 경험을 얻습니다',()=>{const k=anyOf(Object.keys(lifeStat).sort((a,b)=>st(i,b)-st(i,a)).slice(0,2)),up=train(k,20),n=warm(i,3);lifeDone('손님',`<p>${J(i,'이','가')} 아끼는 요령을 일러 주었습니다.</p><p class="gain">${lifeStat[k]} ${up?'+'+up:'경험 상승'} · 친밀도 +${n}</p>`,next)}]],true)
    },
    defend(){
      const {from,to,men,ids}=q,T=L.towns[to],f=L.towns[from].f
      if(T.f!==myForce()||myForce()<0||herePlace()!==to){L.towns[from].men+=men;return next()}
      const {odds}=clash(from,to,men,ids),mates=best(menIn(to,myForce()).filter(i=>i!==lead),9),F={from,to,men,ids:mates,foes:ids,defend:true,led:true}
      lifeAsk(`급보 · ${townName(to)} 침공`,sayBox(ids[0]??20,`${forceName(f)} ${men.toLocaleString('ko')}명이 성문 앞에 진을 쳤다!`)+`<p>아군 ${T.men.toLocaleString('ko')}명 · 함께 싸울 장수 ${mates.length+1}명 · 방비 ${Math.round(T.wall)}</p>`,[
        ['직접 성벽에 선다','성문을 지키며 서른 날을 버티거나 적 총대장을 물리칩니다',()=>lifePlan(F)],
        ['수비대에 맡긴다',`막아 낼 가망 ${Math.round(100-odds*100)}%`,()=>{const lost=maybe(odds);finishFight({...F,led:false},!lost,lost?.6:.35)}]],true)
    },
    siege(){
      const {t,f}=q,T=L.towns[t];landOn();const camp=W.units.filter(u=>u.men>0&&u.s===f&&hexFar(u.pos,landTowns[t])<=4)
      if(T.f!==myForce()||!camp.length||herePlace()!==t)return next()
      const men=camp.reduce((n,u)=>n+u.men,0),foes=camp.sort((a,b)=>b.men-a.men).flatMap(landCrew),mates=best(menIn(t,myForce()).filter(i=>i!==lead),11),F={from:camp[0].home,to:t,men,ids:mates,foes,foe:f,defend:true,led:true,field:camp.map(u=>u.k)}
      lifeAsk(`급보 · ${townName(t)} 포위`,sayBox(foes[0]??20,`${forceName(f)} ${men.toLocaleString('ko')}명이 성 아래 진을 쳤다!`)+`<p>아군 ${T.men.toLocaleString('ko')}명 · 함께 싸울 장수 ${mates.length+1}명 · 내구 ${landTough(t)}</p>`,[
        ['성 앞 전장에서 맞선다','성문을 지키며 한 번에 결판을 냅니다',()=>lifePlan(F)],
        ['군사를 이끌고 나간다','지도 위에서 적의 부대를 직접 칩니다',()=>lifePlan({from:t,to:t,men:Math.round(T.men*.6),ids:mates.slice(0,8),defend:false,led:true,cmd:commands(t),launch:true}),T.men<1500],
        ['성벽에 의지해 버틴다','수비를 장수들에게 맡기고 지켜봅니다',next]],true)
    },
    summon(){
      const {from,to,men,ids}=q
      if(myForce()<0||L.towns[from].f!==myForce()||!canMarch(from,to)||herePlace()!==from)return next()
      const {odds}=clash(from,to,men,[...ids,lead]),lord=forceOf(myForce()).lord,F={from,to,men,ids,foes:best(menIn(to,L.towns[to].f),9),defend:false,led:true}
      lifeAsk('출진령',sayBox(lord,`${lifeEul(townName(to))} 친다. 그대도 앞줄에 서 주겠소?`)+`<p>아군 ${men.toLocaleString('ko')}명 · 적 ${L.towns[to].men.toLocaleString('ko')}명 · 가망 ${Math.round(odds*100)}%</p>`,[
        ['선봉에 선다','직접 지휘 · 이기면 큰 공적',()=>lifePlan({...F,cmd:false,launch:true})],
        
        ['성을 지키겠다고 한다','공적 −10',()=>{landLaunch(myForce(),from,to,men,ids);addMerit(-10);next()}]],true)
    },
    battle(){lifeDone(q.win?'승전':'패전',`<p>${q.win?q.defend?`${townName(q.to)}의 성문은 열리지 않았습니다.`:`${townName(q.to)}의 망루에 깃발이 올랐습니다.`:q.defend?`${lifeEul(townName(q.to))} 잃었습니다.`:'군세를 거두어 돌아왔습니다.'}</p><p class="gain">${q.text}</p>${state.life.news.filter(n=>n.big).slice(-3).map(n=>`<p>${n.text}</p>`).join('')}`,next)},
    captive(){
      const F=q.f>=0?forceOf(q.f):null;manOf(lead).f=-1;if(!F||!townsOf(q.f).length)return next()
      lifeAsk('붙잡힌 몸',sayBox(F.lord,'재주가 아깝소. 내 사람이 되어 주겠소?'),[
        ['받아들인다',`${forceName(q.f)}의 일반 장수가 됩니다`,()=>{serve(q.f);next()}],
        ['거절한다','재야로 풀려납니다',()=>{lifeLog('사로잡혔으나 뜻을 굽히지 않다.');lifeEffect('virtue+15');next()}]],true)
    },
    fallen(){lifeLog('세력을 잃고 홀로 남다.');lifeDone('깃발이 내려지다',sayBox(lead,'성은 잃었으나 이름까지 잃은 것은 아니다. 다시 처음부터 걷자.')+'<p>이제 재야의 몸입니다. 벗들과의 친밀도와 명성은 그대로 남아 있습니다.</p>',next)},
    masterless(){lifeDone('주군을 잃다',`<p>${q.name}의 세력이 사라져 재야로 돌아왔습니다. 새로 출사하거나 스스로 깃발을 들 수 있습니다.</p>`,next)},
    unity(){lifeEnding(q.f)}
  }
  cards[q.kind]?cards[q.kind]():next()
}
// ---------- 평정 ----------
function lifeTaskFor(kind){
  const L=state.life,skill=kind in lifeWorks?st(lead,lifeWorks[kind][1]):70,due=L.turn+3
  if(kind==='recruit')return {kind,title:'재야 장수 한 명 등용',goal:1,got:0,due,merit:85,pay:180}
  if(kind==='battle')return {kind,title:'전투에서 한 번 승리',goal:1,got:0,due:due+3,merit:120,pay:250}
  return {kind,title:`${lifeWorks[kind][0]} 임무 ${5}회`,goal:5,got:0,due,merit:Math.round(45+(100-skill)*.3),pay:140}
}
function lifeCouncil(next){
  const L=state.life,f=myForce(),F=forceOf(f),T=hereTown()
  if(isLord()){
    const list=menOf(f).filter(i=>i!==lead),aide=list.sort((a,b)=>st(b,'wit')-st(a,'wit'))[0]
    const weak=townsOf(f).map(t=>[t,L.towns[t]]),poor=weak.slice().sort((a,b)=>a[1].order-b[1].order)[0],thin=weak.slice().sort((a,b)=>a[1].men-b[1].men)[0]
    const set=(aim,text)=>()=>{F.aim=aim;for(const t of townsOf(f)){const w=L.towns[t];if(aim==='inner'){w.farm=Math.min(100,w.farm+4);w.trade=Math.min(100,w.trade+4)}if(aim==='army'){w.men=Math.min(lifeTowns[t].size*11000,w.men+350*lifeTowns[t].size);w.drill=Math.min(100,w.drill+5)}if(aim==='people'){w.order=Math.min(100,w.order+9)}}for(const i of list)manOf(i).l=clamp(manOf(i).l+(aim==='people'?4:1),0,100);lifeDone('평정을 마치다',`<p>${text}</p>`,next)}
    return lifeAsk(`${state.month}월 평정 · 방침`,sayBox(aide??lead,`${townName(poor[0])}의 치안이 ${Math.round(poor[1].order)}, ${townName(thin[0])}의 병력이 ${thin[1].men.toLocaleString('ko')}명입니다. 이번 석 달은 무엇에 힘쓰시겠습니까?`),[
      ['안을 살찌운다','모든 도시의 농업·상업 +4',set('inner','밭과 시장으로 사람이 모입니다.')],['군을 기른다','모든 도시의 병력과 훈련 증가',set('army','북소리가 이른 아침부터 울립니다.')],['민심을 다독인다','치안 +9 · 신하의 충성 +4',set('people','관아의 문턱이 조금 낮아졌습니다.')]],true)
  }
  if(L.me.task)return lifeDone(`${state.month}월 평정`,sayBox(F.lord,`맡긴 일은 어찌 되어 가오? ‘${L.me.task.title}’, 기한이 ${Math.max(0,L.me.task.due-L.turn)}달 남았소.`),next)
  const keys=Object.keys(lifeWorks).map(k=>[k,100-(k==='levy'?T.men/lifeTowns[herePlace()].size/110:T[k]??50)+roll(0,30)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0])
  const kinds=[keys[0],keys[1],...(manRank(lead)>=1?[maybe(.5)&&lifeIds().some(i=>i!==lead&&manOf(i).f<0)?'recruit':'battle']:[keys[2]])],offers=kinds.map(lifeTaskFor)
  const take=(t)=>()=>{L.me.task=t;lifeDone('명을 받들다',sayBox(F.lord,t.bold?'그 말, 석 달 뒤에 다시 듣겠소. 해내면 상도 크리다.':'그럼 부탁하오.')+`<p>${t.title}</p>`,next)}
  lifeAsk(`${state.month}월 평정`,sayBox(F.lord,`${heroes[lead].name}, 이번 석 달 동안 무엇을 맡겠소?`),[
    ...offers.map(t=>[t.title,`${lifeWorks[t.kind]?lifeStat[lifeWorks[t.kind][1]]+' '+st(lead,lifeWorks[t.kind][1])+' · ':''}공적 +${t.merit} · 금 +${t.pay}`,take(t)]),
    ['더 큰일을 맡겠다고 나선다','설득에 성공하면 목표와 보상이 함께 커집니다 · 지력',()=>{
      if(maybe(.25+st(lead,'wit')/170+(bondOf(F.lord)/400))){const t=lifeTaskFor(keys[0]);t.goal=8;t.title=`${lifeWorks[keys[0]][0]} 큰 임무 8회`;t.bold=true;t.merit+=35;take(t)()}
      else lifeDone('평정',sayBox(F.lord,'마음은 알겠으나 아직은 이르오. 다음에 듣지요.')+'<p class="gain">공적 −5</p>',()=>{addMerit(-5);next()})}],
    ['이번에는 사양한다','임무 없이 지냅니다',next]],true)
}
// ---------- 관청 ----------
function workOnce(k){
  const L=state.life,me=L.me,t=herePlace(),mine=inMyTown()
  if(k==='levy'&&mine&&forceOf(myForce()).gold<50){toast('세력의 금이 모자랍니다.');me.ap=Math.max(0,me.ap-1);return null}
  me.ap--
  const n=doWork(lead,t,k),up=train(lifeWorks[k][1],7)
  if(k==='levy'&&mine)forceOf(myForce()).gold-=50
  let note
  if(mine){const m=Math.round(st(lead,lifeWorks[k][1])/9);addMerit(m);note=`공적 +${m}`}
  else{const v=3+Math.round(st(lead,lifeWorks[k][1])/25);me.fame.virtue+=v;state.gold+=15;note=`덕망 +${v} · 금 +15`}
  progress(k,1)
  return `${lifeWorks[k][0]} ${k==='levy'?'병력 +'+n.toLocaleString('ko'):'+'+n} · ${note}${up?` · ${lifeStat[lifeWorks[k][1]]} +${up}`:''}`
}
function lifeHall(note=''){
  const L=state.life,me=L.me,t=herePlace(),T=L.towns[t],f=myForce(),s=statusOf(lead),mine=inMyTown(),lordHere=T.f>=0?forceOf(T.f).lord:null
  const can=commands(t),opts=[]
  if(f<0&&T.f>=0)opts.push([`${forceName(T.f)}에 출사한다`,`${apTag(1)} · 명성이 높을수록 높은 자리에서 시작합니다`,()=>{if(!spend())return
    const p=.45+fameOf()/500+bondOf(lordHere)/150+Math.max(...Object.keys(lifeStat).map(k=>st(lead,k)))/400-(me.fame.villain/300)
    if(maybe(p)){serve(T.f);lifeDone('출사',sayBox(lordHere,'천하가 넓다 하나 사람 하나 얻기가 이리 반가울 줄이야. 잘 왔소.')+`<p class="gain">${forceName(T.f)} · ${lifeRanks[manRank(lead)]} ${lifeRankNames[manRank(lead)]}</p>`)}
    else lifeDone('출사',sayBox(lordHere,'뜻은 고마우나, 그대의 이름을 아직 듣지 못했소. 이름이 들리거든 다시 오시오.'))}])
  if(f<0||s==='두령')opts.push(...riseOptions())
  if(can)opts.push(['출진',`이웃 도시를 칩니다 · 병력 ${T.men.toLocaleString('ko')}`,()=>lifeMarch(t)],['장수와 병력 이동','우리 도시 사이로 옮깁니다',()=>lifeMove(t)])
  if(s==='군주')opts.push(['인사','태수·군사·도독 임명, 포상',lifePosts],['외교','동맹·휴전·항복 권고',lifeTreaty])
  if(f>=0&&townsOf(f).length&&(s==='군주'||s==='군사'||s==='도독'||s==='태수'))opts.push(['계략','유언비어·방화·이간',lifePlot])
  if(f>=0&&!isLord()&&mine)opts.push(['진언한다',`${apTag(1)} · 한 달에 한 번 · 지력과 정치로 주군을 설득합니다`,()=>lifeAdvise(),me.proposed])
  if(s==='군주'&&townsOf(f).length)opts.push(['내 몫을 챙긴다',`세력의 금 ${Math.round(forceOf(f).gold).toLocaleString('ko')}에서 300을 개인 금으로`,()=>{const F=forceOf(f);F.gold-=300;state.gold+=300;for(const i of menOf(f))if(i!==lead)manOf(i).l=Math.max(0,manOf(i).l-1);lifeHall('금 +300 · 신하의 충성 −1')},forceOf(f).gold<300],['세력에 돈을 낸다','개인 금 300을 세력 금고로',()=>{state.gold-=300;forceOf(f).gold+=300;lifeHall('세력의 금 +300')},state.gold<300])
  if(s==='태수'&&T.f===f)opts.push(...riseOptions())
  if(f>=0&&!isLord())opts.push(['하야한다','벼슬을 내려놓고 재야로 돌아갑니다',()=>notice('하야할까요?','공적이 절반으로 줄고 주군과의 사이가 나빠집니다.','하야',()=>{resign();lifeDone('하야','<p>인장을 내려놓고 성문을 나섰습니다. 갓끈이 가벼웠습니다.</p>')})])
  panel(`${townName(t)} 관청`,`<img class="lifeScene" src="assets/top-hall.webp" alt="">${note?`<p class="gain" role="status">${note}</p>`:''}
    ${me.task?`<p>임무 · ${me.task.title} <b>${me.task.got}/${me.task.goal}</b></p>`:''}
    <h4>${mine?'일한다':'일손을 보탠다'} <small>한 번에 행동력 1 · 남은 행동력 ${me.ap}</small></h4>
    <div class="lifeWorks">${Object.entries(lifeWorks).map(([k,[n,stat]])=>`<button data-work="${k}" class="${me.task?.kind===k?'on':''}" ${me.ap<1?'disabled':''}><b>${n}</b><small>${k==='levy'?T.men.toLocaleString('ko')+'명':Math.round(T[k])} · ${lifeStat[stat]} ${st(lead,stat)}</small></button>`).join('')}</div>
    <div class="lifeOptions">${opts.map(([l,d,,off],i)=>`<button class="plan" data-opt="${i}" ${off?'disabled':''}>${l}<small>${d}</small></button>`).join('')}</div>`)
  for(const b of document.querySelectorAll('[data-work]'))b.onclick=()=>{const y=$('#panel').scrollTop,r=workOnce(b.dataset.work);if(r===null)return;if(L.queue.length){store();return closeAsk()}lifeHall(r);$('#panel').scrollTop=y}
  for(const b of document.querySelectorAll('#panel [data-opt]'))b.onclick=()=>opts[+b.dataset.opt][2]()
}
function lifeAdvise(){
  if(!spend())return
  const me=state.life.me,lord=forceOf(myForce()).lord,k=st(lead,'wit')>=st(lead,'rule')?'wit':'rule';me.proposed=true
  if(maybe(.25+st(lead,k)/165+bondOf(lord)/300)){const T=hereTown(),key=anyOf(['farm','trade','order']);T[key]=Math.min(100,T[key]+5);addMerit(28);warm(lord,3);train(k,12);me.fame.letters+=6;lifeDone('진언',sayBox(lord,'듣고 보니 과연 그렇소. 그대로 시행하시오.')+`<p class="gain">공적 +28 · 문명 +6 · ${lifeWorks[key][0]} +5</p>`)}
  else{train(k,8);lifeDone('진언',sayBox(lord,'생각해 보겠소.')+'<p>탁자 위의 문서는 넘겨지지 않았습니다.</p>')}
}
// Taking up one's own banner: from nothing, from an empty town, or from a governor's chair.
function riseOptions(){
  const T=hereTown(),s=statusOf(lead),pals=comrades(),out=[]
  if(s==='태수')return [['깃발을 든다 (독립)',`${townName(herePlace())}${josa(townName(herePlace()),'을','를')} 근거로 군주가 됩니다 · 따를 장수 ${pals.length}명`,()=>notice('독립할까요?',`주군을 등지고 ${forceName(myForce())}의 적이 됩니다. 악명이 오릅니다.`,'독립',()=>{const was=myForce(),lord=forceOf(was).lord;lifeEffect('villain+40');state.bond[lord]=0;raise(true,pals);lifeLog(`${townName(herePlace())}에서 독립하여 군주가 되다.`);lifeDone('독립',sayBox(lead,'오늘부터 이 성의 일은 이 성에서 정한다.'))})]]
  if(s==='두령'){
    const me=state.life.me
    out.push([`군사를 모은다`,`${apTag(1)} · 금 200 · 지금 ${me.band.toLocaleString('ko')}명`,()=>{if(state.gold<200)return toast('금이 모자랍니다.');if(!spend())return;state.gold-=200;const n=Math.round(st(lead,'charm')*(8+fameOf()/60));me.band+=n;lifeHall(`의병 +${n}`)}])
    if(T.f<0)out.push(['이 성에 들어가 다스린다','주인 없는 성입니다',()=>settleHere()])
    else out.push([`${lifeEul(townName(herePlace()))} 친다`,`의병 ${me.band.toLocaleString('ko')}명 대 수비 ${T.men.toLocaleString('ko')}명`,()=>{
      const F={from:herePlace(),to:herePlace(),men:me.band,ids:menOf(myForce()).filter(i=>i!==lead).slice(0,9),foes:best(menIn(herePlace(),T.f),9),defend:false,led:true,band:true};lifePlan(F)},me.band<800])
    out.push(['깃발을 접는다','무리를 흩고 재야로 돌아갑니다',()=>notice('깃발을 접을까요?','따르던 이들은 각자의 길로 갑니다.','접는다',()=>{const f=myForce();for(const i of menOf(f))manOf(i).f=-1;me.band=0;lifeDone('해산','<p>모닥불을 끄고 서로의 행운을 빌었습니다.</p>')})])
    return out
  }
  const need=150,ok=fameOf()>=need&&state.gold>=600
  out.push([T.f<0?'이곳에서 거병한다':'방랑군을 일으킨다',`명성 ${fameOf()}/${need} · 금 ${state.gold}/600 · 따를 벗 ${pals.length}명`,()=>{
    raise(T.f<0,pals);lifeLog(T.f<0?`${townName(herePlace())}에서 거병하여 군주가 되다.`:`${townName(herePlace())}에서 의병을 일으키다.`)
    lifeDone('거병',sayBox(lead,T.f<0?'이름 없는 성에 이름 하나를 걸겠다.':'성은 없으나 뜻은 있다. 따를 사람은 따르라.')+(pals.length?`<p>${pals.slice(0,6).map(i=>heroes[i].name).join(' · ')} 등이 함께합니다.</p>`:''))},!ok])
  return out
}
function settleHere(){const t=herePlace(),f=myForce(),T=hereTown(),me=state.life.me;T.f=f;T.men+=me.band;me.band=0;appoint(f);news(`${forceName(f)}이 ${townName(t)}에 자리 잡았습니다.`,true);lifeLog(`${townName(t)}에 들어 군주가 되다.`);checkUnity();lifeDone('성을 얻다',sayBox(lead,'문을 활짝 열어라. 오늘은 누구도 쫓겨나지 않는다.'))}
// ---------- 출진 ----------
function lifeMarch(from){
  const L=state.life,T=L.towns[from],to=lifeNear[from].filter(n=>canMarch(from,n)),truces=lifeNear[from].filter(n=>L.towns[n].f!==T.f&&atPeace(T.f,L.towns[n].f))
  lifeAsk(`${townName(from)}에서 출진`,`<p>${to.length?'어디로 갑니까? 출진에는 행동력 2와 군량이 듭니다.':'지금 칠 수 있는 이웃 도시가 없습니다.'}${truces.length?`<br>동맹·휴전 중: ${truces.map(townName).join(' · ')}`:''}</p>`,[...to.map(n=>{const E=L.towns[n];return [`${forceDot(E.f)}${townName(n)}`,`${forceName(E.f)} · 수비 ${E.men.toLocaleString('ko')} · 장수 ${menIn(n,E.f).filter(()=>E.f>=0).length}명 · 방비 ${Math.round(E.wall)}`,()=>lifeForce(from,n)]}),['돌아간다','',lifeHall]])
}
function lifeForce(from,to){
  const L=state.life,A=L.towns[from],E=L.towns[to],F=forceOf(A.f),pool=best(menIn(from,A.f).filter(i=>i!==lead),24),here=herePlace()===from
  let part=.7,chosen=new Set(pool.slice(0,8))
  const ready=!manOf(lead).out&&here
  const men=()=>Math.round(A.men*part),foes=E.f>=0?best(menIn(to,E.f),9):[]
  const draw=()=>{
    const {odds}=clash(from,to,men(),[...chosen,...(here?[lead]:[])]),grain=Math.round(men()/12)
    panel(`${townName(to)} 공략 준비`,`<p>${forceName(E.f)} · 수비 ${E.men.toLocaleString('ko')}명 · 방비 ${Math.round(E.wall)}${foes.length?'<br>적장 '+foes.map(i=>heroes[i].name).join(' · '):''}</p>
      <label class="lifeRange">병력 <input id="marchMen" type="range" min="20" max="95" step="5" value="${part*100}"><b>${men().toLocaleString('ko')}명</b></label>
      <p>군량 ${grain.toLocaleString('ko')} / ${Math.round(F.rice).toLocaleString('ko')} · 이길 가망 <b>${Math.round(odds*100)}%</b></p>
      <h4>함께 갈 장수 ${chosen.size}/9</h4><div class="lifeChips">${pool.map(i=>`<button data-man="${i}" class="${chosen.has(i)?'on':''}"><img loading="lazy" src="${face(i)}" alt="">${heroes[i].name}<small>${heroes[i].role}</small></button>`).join('')||'<p>이 도시에 다른 장수가 없습니다.</p>'}</div>
      <div class="modes"><button id="marchLead" class="on" ${ready?'':'disabled'}>내가 이끈다</button><button id="marchSend">보내고 지휘한다</button><button id="marchAuto">장수에게 맡긴다</button><button id="marchBack">돌아간다</button></div>`)
    $('#marchMen').onchange=e=>{part=e.target.value/100;draw()}
    for(const b of document.querySelectorAll('.lifeChips [data-man]'))b.onclick=()=>{const i=+b.dataset.man;chosen.has(i)?chosen.delete(i):chosen.size<9&&chosen.add(i);const y=$('#panel').scrollTop;draw();$('#panel').scrollTop=y}
    const go=led=>{
      if(men()<500)return toast('병력이 너무 적습니다.')
      if(!led&&!chosen.size)return toast('이끌 장수를 고르세요.')
      if(F.rice<grain)return toast('군량이 모자랍니다.')
      if(state.life.me.ap<2)return spend(2)
      lifePlan({from,to,men:men(),ids:[...chosen],foes,defend:false,led:led===1,cmd:!!led,launch:true,grain})
    }
    $('#marchLead').onclick=()=>go(1);$('#marchSend').onclick=()=>go(2);$('#marchAuto').onclick=()=>go(0);$('#marchBack').onclick=()=>lifeMarch(from)
  }
  draw()
}
// 군의: who rides with what, and the first idea of the day.
function lifePlan(F){
  const ids=[...(F.led?[lead]:[]),...F.ids.filter(i=>i!==lead)].slice(0,12);let plan='guard',arms={...(F.arms||{})}
  for(const i of ids)arms[i]??=armBest(i)
  // A siege goes better with one crew of engineers.
  const smith=!F.defend&&ids.slice(1).sort((a,b)=>aptOf(b,'병기')-aptOf(a,'병기'))[0];if(smith!==undefined&&smith!==false&&ids.length>3&&aptOf(smith,'병기')>=2&&!F.arms)arms[smith]='병기'
  const plans={guard:['굳게 나아간다','아군 방어 +10%'],rush:['선봉을 내보낸다','공격 +7% · 기력 +10 · 앞에서 시작'],fire:['화계로 흔든다','화계 성공률 +20%'],scout:['길을 먼저 살핀다','숨은 함정 제거 · 이동 +1']}
  const men=F.defend?state.life.towns[F.to].men:F.men,count=clamp(Math.floor(men/1300),men>1500?2:1,8)
  const draw=()=>{
    panel('군의 · 편제',`<p>${townName(F.to)} ${F.launch?F.from===F.to?'앞 출격':'향해 출진':F.defend?'수성':'공략'} · 병력 ${men.toLocaleString('ko')}명 · 부대 ${Math.min(count,Math.max(ids.length,1))}개${ids.length>count?` · 뒤쪽 장수 ${ids.length-count}명은 부장이 됩니다`:''}</p>
      <div class="lifeArms">${ids.map((i,k)=>`<div class="${k>=count?'aide':''}"><img loading="lazy" src="${face(i)}" alt=""><span><b>${heroes[i].name}</b><small>${k?k>=count?'부장':'부대장':'총대장'} · 무 ${st(i,'force')} 통 ${st(i,'guard')} 지 ${st(i,'wit')}</small></span><div>${Object.keys(warArms).map(a=>`<button data-who="${i}" data-arm="${a}" class="${arms[i]===a?'on':''}" aria-pressed="${arms[i]===a}">${a}<b>${aptWord[aptOf(i,a)]}</b></button>`).join('')}</div></div>`).join('')}</div>
      <p><small>창 ▸ 기병 ▸ 극 ▸ 창 순으로 강합니다. 병기는 성문과 시설에 강합니다. 적성 B·A·S에 따라 전법 1·2·3개를 씁니다.</small></p>
      <h4>작전</h4><div class="lifeWorks">${Object.entries(plans).map(([k,[n,d]])=>`<button data-plan="${k}" class="${k===plan?'on':''}"><b>${n}</b><small>${d}</small></button>`).join('')}</div><button class="primary" id="planGo">출전</button>`)
    $('#panel').dataset.locked=1
    for(const b of document.querySelectorAll('[data-arm]'))b.onclick=()=>{arms[b.dataset.who]=b.dataset.arm;const y=$('#panel').scrollTop;draw();$('#panel').scrollTop=y}
    for(const b of document.querySelectorAll('[data-plan]'))b.onclick=()=>{plan=b.dataset.plan;const y=$('#panel').scrollTop;draw();$('#panel').scrollTop=y}
    $('#planGo').onclick=()=>{delete $('#panel').dataset.locked;if(!F.launch)return openFight({...F,arms},plan);if(F.grain!==undefined){if(!spend(2))return;forceOf(myForce()).rice-=F.grain}landDeploy({...F,arms,plan})}
    if(F.grain!==undefined){const b=document.createElement('button');b.className='plan';b.textContent='그만둔다';b.onclick=()=>{delete $('#panel').dataset.locked;closeAsk()};$('#planGo').after(b)}
  }
  draw()
}
function lifeMove(t){
  const L=state.life,f=myForce(),to=townsOf(f).filter(n=>n!==t),men=menIn(t,f).filter(i=>i!==lead)
  if(!to.length)return lifeDone('이동','<p>옮겨 갈 우리 도시가 없습니다.</p>',lifeHall)
  let who=new Set(),part=0
  const draw=()=>{
    panel(`${townName(t)}에서 옮기기`,`<label class="lifeRange">병력 <input id="moveMen" type="range" min="0" max="90" step="10" value="${part}"><b>${Math.round(L.towns[t].men*part/100).toLocaleString('ko')}명</b></label>
      <div class="lifeChips">${men.map(i=>`<button data-man="${i}" class="${who.has(i)?'on':''}"><img loading="lazy" src="${face(i)}" alt="">${heroes[i].name}</button>`).join('')||'<p>옮길 장수가 없습니다.</p>'}</div>
      <label>목적지 <select id="moveTo">${to.map(n=>`<option value="${n}">${townName(n)} · 병력 ${L.towns[n].men.toLocaleString('ko')} · 장수 ${menIn(n,f).length}</option>`).join('')}</select></label>
      <div class="modes"><button id="moveGo" class="on">보낸다 · 행동력 1</button><button id="moveBack">돌아간다</button></div>`)
    $('#moveMen').onchange=e=>{part=+e.target.value;draw()}
    for(const b of document.querySelectorAll('.lifeChips [data-man]'))b.onclick=()=>{const i=+b.dataset.man;who.has(i)?who.delete(i):who.add(i);draw()}
    $('#moveBack').onclick=()=>lifeHall()
    $('#moveGo').onclick=()=>{const n=+$('#moveTo').value;if(!who.size&&!part)return toast('보낼 장수나 병력을 고르세요.');if(!spend())return;const k=Math.round(L.towns[t].men*part/100);L.towns[t].men-=k;L.towns[n].men+=k;for(const i of who)manOf(i).c=n;appoint(f);lifeHall(`${townName(n)}${josa(townName(n),'으로','로')} ${who.size?who.size+'명':''}${k?` 병력 ${k.toLocaleString('ko')}`:''} 이동`)}
  }
  draw()
}
// ---------- 군주의 일 ----------
function lifePosts(){
  const f=myForce(),F=forceOf(f),men=menOf(f).filter(i=>i!==lead),name=i=>i===null||i===undefined?'없음':heroes[i].name
  const choose=(title,list,note,done)=>panel(title,`<div class="lifeChips">${list.map(i=>`<button data-man="${i}"><img loading="lazy" src="${face(i)}" alt="">${heroes[i].name}<small>${note(i)}</small></button>`).join('')||'<p>맡길 장수가 없습니다.</p>'}</div><button class="plan" id="postBack">돌아간다</button>`)||wire(done)
  const wire=done=>{for(const b of document.querySelectorAll('.lifeChips [data-man]'))b.onclick=()=>{done(+b.dataset.man);lifePosts()};$('#postBack').onclick=lifePosts}
  lifeAsk('인사',`<p>신하 ${men.length}명 · 충성이 38보다 낮으면 떠날 수 있습니다.</p>`,[
    [`군사 · ${name(F.advisor)}`,'계략을 돕습니다',()=>choose('군사 임명',men.slice().sort((a,b)=>st(b,'wit')-st(a,'wit')),i=>'지력 '+st(i,'wit'),i=>{F.advisor=i;manOf(i).l=Math.min(100,manOf(i).l+6)})],
    [`도독 · ${name(F.marshal)}`,'충성이 크게 오릅니다',()=>choose('도독 임명',men.slice().sort((a,b)=>st(b,'guard')-st(a,'guard')),i=>'통솔 '+st(i,'guard'),i=>{F.marshal=i;manOf(i).l=Math.min(100,manOf(i).l+14)})],
    ...townsOf(f).filter(t=>t!==herePlace()).map(t=>[`${townName(t)} 태수 · ${name(state.life.towns[t].gov)}`,`장수 ${menIn(t,f).length}명`,()=>choose(`${townName(t)} 태수`,menIn(t,f),i=>'통솔 '+st(i,'guard')+' · 정치 '+st(i,'rule'),i=>{state.life.towns[t].gov=i;manOf(i).l=Math.min(100,manOf(i).l+5)})]),
    ['포상',`행동력 1 · 세력의 금 300 · 충성이 낮은 다섯 명 +12`,()=>{if(F.gold<300)return toast('세력의 금이 모자랍니다.');if(!spend())return;F.gold-=300;const low=men.sort((a,b)=>manOf(a).l-manOf(b).l).slice(0,5);for(const i of low){manOf(i).l=Math.min(100,manOf(i).l+12);warm(i,2)}toast(low.map(i=>heroes[i].name).join(' · ')+' 포상');lifePosts()},!men.length],
    ['돌아간다','',()=>lifeHall()]])
}
const forceMen=f=>townsOf(f).reduce((s,t)=>s+state.life.towns[t].men,0)
function lifeTreaty(){
  const f=myForce(),F=forceOf(f),others=state.life.forces.map((_,i)=>i).filter(i=>i!==f&&townsOf(i).length)
  const near=i=>townsOf(f).some(t=>lifeNear[t].some(n=>state.life.towns[n].f===i))
  lifeAsk('외교',`<p>세력의 금 ${Math.round(F.gold).toLocaleString('ko')} · 사절 한 번에 행동력 1</p>`,[...others.sort((a,b)=>near(b)-near(a)).map(i=>[`${forceDot(i)}${forceName(i)}`,`도시 ${townsOf(i).length} · 병력 ${forceMen(i).toLocaleString('ko')}${F.pact[i]?` · 화친 ${F.pact[i]}달`:''}${near(i)?' · 접경':''}`,()=>{
    const lord=forceOf(i).lord,talk=st(lead,'charm')/260+bondOf(lord)/200+(hasArt(lead,'변설')?.1:0),mine=forceMen(f),theirs=forceMen(i)
    const pact=(months,cost,p,name)=>()=>{if(F.gold<cost)return toast('세력의 금이 모자랍니다.');if(!spend())return;F.gold-=cost;if(maybe(p)){F.pact[i]=forceOf(i).pact[f]=months;warm(lord,6);lifeLog(`${forceName(i)}과 ${name}을 맺다.`);lifeDone(name,sayBox(lord,'서로 등을 보일 수 있는 사이가 됩시다.')+`<p class="gain">${months}달 동안 서로 공격하지 않습니다.</p>`,lifeTreaty)}else lifeDone(name,sayBox(lord,'그대의 깃발이 어느 쪽을 보고 있는지 아직 모르겠소.'),lifeTreaty)}
    const yieldOdds=clamp((mine/Math.max(1,theirs)-3.2)*.16+talk*.3-(townsOf(i).length-1)*.12,0,.8)
    lifeAsk(forceName(i),sayBox(lord,F.pact[i]?'맹약은 잘 기억하고 있소.':'먼 길에 사절을 보내셨구려. 용건을 들읍시다.'),[
      ['동맹 · 12달',`금 600 · 가망 ${Math.round(clamp(.12+talk,0,.95)*100)}%`,pact(12,600,clamp(.12+talk,0,.95),'동맹')],['휴전 · 6달',`금 250 · 가망 ${Math.round(clamp(.3+talk,0,.95)*100)}%`,pact(6,250,clamp(.3+talk,0,.95),'휴전')],
      ['항복을 권한다',`가망 ${Math.round(yieldOdds*100)}%`,()=>{if(!spend())return;if(maybe(yieldOdds)){for(const t of townsOf(i)){state.life.towns[t].f=f;state.life.towns[t].gov=null}for(const m of menOf(i))Object.assign(manOf(m),{f,l:62});appoint(f);news(`${heroes[lord].name}의 세력이 ${forceName(f)}에 항복했습니다.`,true);lifeLog(`${forceName(i)}의 항복을 받다.`);checkUnity();lifeDone('항복',sayBox(lord,'백성을 불길에 넣지 않겠소. 인장을 받으시오.'))}else lifeDone('항복 권고',sayBox(lord,'성벽이 아직 높고 북소리도 멎지 않았소. 돌아가시오.'),lifeTreaty)},yieldOdds<=0],['돌아간다','',lifeTreaty]])}]),['돌아간다','',()=>lifeHall()]])
}
function lifePlot(){
  const L=state.life,f=myForce(),near=[...new Set(townsOf(f).flatMap(t=>lifeNear[t]))].filter(t=>L.towns[t].f>=0&&L.towns[t].f!==f)
  const wit=Math.max(st(lead,'wit'),forceOf(f).advisor!==null?st(forceOf(f).advisor,'wit')*.95:0),odds=t=>{const g=menIn(t,L.towns[t].f).map(i=>st(i,'wit'));return clamp(.42+(wit-Math.max(50,...g))/110+(hasArt(lead,'귀모')?.15:0),.06,.9)}
  lifeAsk('계략',`<p>행동력 1 · 들키면 아무 일도 일어나지 않습니다. ${near.length?'':'닿을 수 있는 적의 도시가 없습니다.'}</p>`,[...near.map(t=>[`${forceDot(L.towns[t].f)}${townName(t)}`,`${forceName(L.towns[t].f)} · 성공률 ${Math.round(odds(t)*100)}%`,()=>{
    const run=(act)=>()=>{if(!spend())return;train('wit',10);if(maybe(odds(t))){addMerit(35);L.me.fame.letters+=6;lifeDone('계략 성공',`<p>${act()}</p><p class="gain">공적 +35 · 문명 +6</p>`,lifePlot)}else lifeDone('계략 실패','<p>심어 둔 사람이 빈손으로 돌아왔습니다.</p>',lifePlot)}
    lifeAsk(`${townName(t)}에 쓸 계략`,'',[
      ['유언비어','치안 −18 · 병력 5% 이탈',run(()=>{const T=L.towns[t];T.order=Math.max(0,T.order-18);T.men=Math.round(T.men*.95);return '우물가의 소문이 사흘 만에 성벽을 넘었습니다.'})],
      ['창고에 불을 놓는다','방비 −14 · 기술 −8',run(()=>{const T=L.towns[t];T.wall=Math.max(0,T.wall-14);T.craft=Math.max(0,T.craft-8);return '밤하늘이 붉게 물들고 목책이 무너졌습니다.'})],
      ['이간','적장 한 명의 충성을 크게 낮춥니다',run(()=>{const g=menIn(t,L.towns[t].f).filter(i=>!L_isLord(i)).sort((a,b)=>manOf(a).l-manOf(b).l)[0];if(g===undefined)return '틈을 벌릴 사람이 없었습니다.';manOf(g).l=Math.max(0,manOf(g).l-28);return `${heroes[g].name}의 충성이 ${manOf(g).l}까지 떨어졌습니다. 등용할 기회입니다.`})],['돌아간다','',lifePlot]])}]),['돌아간다','',()=>lifeHall()]])
}
// ---------- 사람을 만난다 ----------
const bondBar=i=>`<span class="bond"><i style="width:${bondOf(i)}%"></i></span>`
function lifeHomes(back){
  const t=herePlace(),ids=menIn(t).filter(i=>i!==lead).sort((a,b)=>bondOf(b)-bondOf(a))
  panel(`${townName(t)} 저택가`,`<img class="lifeScene" src="assets/top-hut.webp" alt=""><p>이 도시에 머무는 장수 ${ids.length}명 · 한 번 찾아가는 데 행동력 1</p><div class="lifePeople">${ids.map(i=>`<button data-man="${i}"><img loading="lazy" src="${face(i)}" alt=""><span><b>${heroes[i].name}</b><small>${forceDot(manOf(i).f)}${manOf(i).f<0?'재야':forceName(manOf(i).f)+' '+statusOf(i)}</small>${bondBar(i)}<small>${bondName(i)} ${bondOf(i)}</small></span></button>`).join('')||'<p>지금은 아무도 없습니다. 다른 도시로 가 보세요.</p>'}</div>`)
  for(const b of document.querySelectorAll('.lifePeople [data-man]'))b.onclick=()=>lifeVisit(+b.dataset.man)
}
const lifeWoman=i=>i===customId?!!state.life.me.woman:state.life.extra?.[i]?!!state.life.extra[i].woman:isWoman(i)
function lifeVisit(i,note=''){
  const me=state.life.me,m=manOf(i),b=bondOf(i),talked=me.talked?.includes(i),free=m.f<0,f=myForce(),h=heroes[i]
  const line=b>=60?anyOf(lifeWarm):b<12?anyOf(lifeCold):anyOf(lifeTalk[h.role]).replace('{me}',heroes[lead].name)
  const learn=artsOf(i).filter(a=>!me.arts.includes(a)),again=()=>lifeVisit(i)
  const gifts=Object.entries(me.gifts).filter(([,n])=>n>0),o=[]
  o.push([`담소를 나눈다`,talked?'이번 달에는 이미 이야기했습니다':apTag(1),()=>{if(!spend())return;(me.talked??=[]).push(i);const n=warm(i,6),up=train('charm',7);lifeVisit(i,`친밀도 +${n}${up?` · 매력 +${up}`:''}`)},talked])
  o.push(['선물한다',gifts.length?gifts.map(([g,n])=>`${g} ${n}`).join(' · '):'시장에서 선물을 살 수 있습니다',()=>lifeAsk('무엇을 줄까요?','',[...gifts.map(([g,n])=>[g,`${n}개 · 행동력을 쓰지 않습니다`,()=>{me.gifts[g]--;const v=lifeSurplus.gifts.find(x=>x[0]===g)[2],k=warm(i,v);lifeVisit(i,`${g} · 친밀도 +${k}`)}]),['돌아간다','',again]]),!gifts.length||me.gave===`${state.life.turn}.${i}`])
  if(b>=20){o.push(['대련한다',`${apTag(1)} · 무력 ${st(i,'force')} · 이기면 무명, 져도 경험`,()=>lifeSpar(i,'duel')],['설전을 벌인다',`${apTag(1)} · 지력 ${st(i,'wit')} · 이기면 문명, 져도 경험`,()=>lifeSpar(i,'debate')])}
  if(learn.length)o.push([`특기 ‘${learn[0]}’${josa(learn[0],'을','를')} 배운다`,`${apTag(2)} · 친밀도 50 필요 · ${lifeArts[learn[0]][0]}`,()=>{if(!spend(2))return;if(maybe(.4+st(lead,'wit')/250+b/500)){me.arts.push(learn[0]);lifeLog(`${J(i,'에게','에게')} 특기 ‘${learn[0]}’${josa(learn[0],'을','를')} 배우다.`);lifeVisit(i,`특기 ‘${learn[0]}’ 습득!`)}else{warm(i,2);lifeVisit(i,'요령을 알 듯 말 듯합니다. 다시 배워 보세요.')}},b<50||me.arts.length>=8])
  if(f>=0&&m.f!==f&&!L_isLord(i))o.push([free?'우리 편으로 청한다':'마음을 돌려 등용한다',`${apTag(1)} · 가망 ${Math.round(hireOdds(i)*100)}%`,()=>{if(!spend())return;if(maybe(hireOdds(i))){const was=m.f;hire(i);addMerit(45);if(was>=0)appoint(was);lifeLog(`${J(i,'을','를')} 등용하다.`);lifeDone('등용',sayBox(i,'그대의 깃발 아래라면 걸어 볼 만하겠소.')+'<p class="gain">공적 +45</p>',again)}else{lifeVisit(i,'아직은 마음이 움직이지 않았습니다.')}}])
  if(!isKin(i)&&b>=60&&state.sworn.length<5)o.push(['의형제를 맺는다',`${apTag(1)} · 친밀도 60 · 전투에서 협공하고 거병할 때 따릅니다`,()=>{if(!spend())return;state.sworn.push(i);state.bond[i]=Math.max(85,b);lifeLog(`${J(i,'과','와')} 의형제를 맺다.`);lifeDone('결의',sayBox(i,'태어난 날은 달라도 뜻은 하루도 다르지 않게 하겠소.')+`<p class="gain">${J(i,'과','와')} ${lifeWoman(lead)&&lifeWoman(i)?'의자매':'의형제'}가 되었습니다.</p>`,again)}])
  if(!isKin(i)&&lifeWoman(i)!==lifeWoman(lead)&&!sameBlood(i,lead)&&!state.spouses.length)o.push(['청혼한다',`${apTag(1)} · 친밀도 75 · 금 500`,()=>{if(state.gold<500)return toast('금이 모자랍니다.');if(!spend())return;state.gold-=500;if(maybe(.5+(b-75)/50+st(lead,'charm')/400)){state.spouses.push(i);state.bond[i]=100;lifeLog(`${J(i,'과','와')} 혼인하다.`);lifeDone('백년가약',sayBox(i,'난세에 약속을 하자는 사람은 드물지요. 그래서 믿겠습니다.')+'<p class="gain">배필이 되었습니다. 전장에서 가까이 서면 서로를 돌봅니다.</p>',again)}else{warm(i,-6);lifeVisit(i,'아직은 때가 아니라고 합니다.')}},b<75])
  o.push(['인물 정보','',()=>lifeSheet(i,again)],['다른 집으로','',()=>lifeHomes()])
  lifeAsk(`${h.name}의 집`,sayBox(i,line,`${bondBar(i)}<small>${bondName(i)} ${b} · ${free?'재야':forceName(m.f)+' '+statusOf(i)}</small>`)+(note?`<p class="gain" role="status">${note}</p>`:'')+`<small>남은 행동력 ${me.ap}</small>`,o)
}
async function lifeSpar(i,kind){
  if(!spend())return
  const me=state.life.me,win=await playBout(kind,{name:heroes[i].name,face:face(i),power:manPower(i,kind)}),k=boutKinds[kind].stat
  const up=train(k,win?16:12),n=warm(i,win?3:5)
  if(win){me.fame[kind==='duel'?'valor':'letters']+=10+Math.round(st(i,k)/10);me[kind==='duel'?'duels':'debates']++}
  lifeVisit(i,`${win?'승리':'패배'} · ${win?(kind==='duel'?'무명':'문명')+' +'+(10+Math.round(st(i,k)/10))+' · ':''}${lifeStat[k]} ${up?'+'+up:'경험'} · 친밀도 +${n}`)
}
// ---------- 주점 ----------
function lifeInn(){
  const L=state.life,me=L.me,t=herePlace()
  me.errandsOpen??=Object.keys(lifeErrands).sort(()=>Math.random()-.5).slice(0,3).map(k=>({kind:k,pay:Math.round(roll(12,24))*10,to:lifeErrands[k][3]==='travel'?anyOf(lifeNear[t]):undefined,level:Math.round(roll(58,86))}))
  const wander=menIn(t,-1).filter(i=>i!==lead)
  lifeAsk(`${townName(t)} 주점`,`<img class="lifeScene" src="assets/top-inn.webp" alt=""><p>${wander.length?`구석 자리에 ${wander.slice(0,4).map(i=>heroes[i].name).join(' · ')}의 얼굴이 보입니다.`:'낯선 상인 몇이 조용히 잔을 기울입니다.'}</p>`,[
    ...me.errandsOpen.map(e=>[`의뢰 · ${lifeErrands[e.kind][0]}`,`${lifeErrands[e.kind][2]}${e.to!==undefined?' ('+townName(e.to)+')':''} · 금 ${e.pay}${lifeErrands[e.kind][3]==='travel'?'':' · 행동력 2'}`,()=>lifeErrand(e),!!me.errand]),
    ['한턱낸다','금 150 · 이 도시의 모든 장수와 친밀도 상승 · 덕망',()=>{if(state.gold<150)return toast('금이 모자랍니다.');if(me.treat===L.turn)return toast('이번 달에는 이미 한턱냈습니다.');me.treat=L.turn;state.gold-=150;me.fame.virtue+=6;for(const i of menIn(t))if(i!==lead)warm(i,3);lifeDone('왁자한 밤','<p>술독이 비도록 노래가 이어졌습니다.</p><p class="gain">덕망 +6 · 모두와 친밀도 상승</p>',lifeInn)}],
    ['천하 소문을 듣는다','',()=>lifeRumours()],
    ...wander.slice(0,5).map(i=>[`${J(i,'과','와')} 합석한다`,`${bondName(i)} ${bondOf(i)} · 재야`,()=>lifeVisit(i)])])
}
async function lifeErrand(e){
  const me=state.life.me,[name,stat,,way]=lifeErrands[e.kind]
  const take=()=>{me.errand={...e,due:state.life.turn+3};me.errandsOpen=me.errandsOpen.filter(x=>x!==e)}
  if(way==='travel'){take();return lifeDone(name,`<p>${townName(e.to)}까지 석 달 안에 가면 됩니다. 성문에서 길을 떠나세요.</p>`)}
  if(!spend(2))return
  take();let win
  if(way==='work')win=maybe(clamp(.35+(st(lead,stat)-e.level)/55+.3,.1,.97))
  else win=await playBout(way,{name:way==='duel'?anyOf(['고갯길 두목','외눈 도적','쌍도끼 왕가']):anyOf(['완고한 문중 어른','수염 긴 송사꾼','목청 큰 집사']),face:art[way==='duel'?18:205],power:e.level+6})
  finishErrand(win);if(win&&way==='duel')me.duels++
  if(win&&way==='debate')me.debates++
  store();closeAsk()
}
function lifeRumours(){
  const L=state.life,rank=L.forces.map((_,i)=>i).filter(i=>townsOf(i).length).sort((a,b)=>forceMen(b)-forceMen(a)),lost=lifeIds().filter(i=>i!==lead&&manOf(i).f<0),shaky=lifeIds().filter(i=>manOf(i).f>=0&&manOf(i).f!==myForce()&&manOf(i).l<50&&!L_isLord(i))
  lifeDone('천하 소문',`<div class="lifeNews">${rank.length?`<p>요즘 가장 군세가 큰 것은 ${forceName(rank[0])}, 병력이 ${forceMen(rank[0]).toLocaleString('ko')}에 이른답니다.</p>`:''}
    ${lost.length?`<p>벼슬하지 않은 인재: ${lost.sort(()=>Math.random()-.5).slice(0,5).map(i=>`${heroes[i].name}(${townName(manOf(i).c)})`).join(', ')}</p>`:''}
    ${shaky.length?`<p>주군에게 서운함이 쌓였다는 장수: ${shaky.slice(0,4).map(i=>`${heroes[i].name}(${townName(manOf(i).c)})`).join(', ')}</p>`:''}
    <p>주인 없는 도시: ${L.towns.flatMap((T,i)=>T.f<0?[townName(i)]:[]).slice(0,12).join(', ')||'없음'}</p></div>`,lifeInn)
}
// ---------- 시장 ----------
const relicPrice=i=>Math.round(Object.entries(treasureBook[i][2]).reduce((s,[k,n])=>s+n*({attack:42,defense:42,hp:7,move:260,mp:260,reach:420,duel:28,counter:14,regen:22})[k],250)/10)*10
function lifeMarket(note){
  const me=state.life.me,off=hasArt(lead,'상재')?.9:1
  me.stock??=Array.from({length:commonRelics-1},(_,i)=>i+1).filter(i=>!state.treasures.includes(i)&&!heroes.some(h=>h?.relic===i)).sort(()=>Math.random()-.5).slice(0,4)
  const own=state.treasures.filter(Boolean),rows=[...lifeSurplus.gifts.map(([n,p,v])=>[`${n}`,`선물 · 친밀도 +${v} 안팎 · 보유 ${me.gifts[n]||0}`,Math.round(p*off),()=>{me.gifts[n]=(me.gifts[n]||0)+1}]),...me.stock.map(i=>[treasureBook[i][0],`${treasureBook[i][1]} · ${relicDescription(i)}`,Math.round(relicPrice(i)*off),()=>{state.treasures.push(i);me.stock=me.stock.filter(x=>x!==i);if(!heroes[lead].relic)heroes[lead].relic=i}])]
  panel(`${townName(herePlace())} 시장`,`<img class="lifeScene" src="assets/top-market.webp" alt=""><p>가진 금 <b>${state.gold.toLocaleString('ko')}</b>${typeof note==='string'?` · <span class="gain" role="status">${note}</span>`:''}</p>
    <div class="lifeWares">${rows.map(([n,d,p],i)=>`<div><span><b>${n}</b><small>${d}</small></span><button data-buy="${i}" ${state.gold<p?'disabled':''}>금 ${p.toLocaleString('ko')}</button></div>`).join('')}</div>
    <h4>지닌 보물</h4><div class="lifeWares">${own.map(i=>`<div><span><b>${treasureBook[i][0]}</b><small>${relicDescription(i)}</small></span><button data-wear="${i}">${heroes[lead].relic===i?'착용 중':'착용'}</button></div>`).join('')||'<p>아직 없습니다. 달마다 다른 물건이 들어옵니다.</p>'}</div>`)
  for(const b of document.querySelectorAll('[data-buy]'))b.onclick=()=>{const [n,,p,get]=rows[+b.dataset.buy];state.gold-=p;get();const y=$('#panel').scrollTop;lifeMarket(n+' 구입');$('#panel').scrollTop=y}
  for(const b of document.querySelectorAll('[data-wear]'))b.onclick=()=>{const i=+b.dataset.wear;heroes[lead].relic=heroes[lead].relic===i?0:i;lifeMarket()}
}
// ---------- 배움 ----------
function lifeTrain(where,note=''){
  const me=state.life.me,keys=where==='camp'?['force','guard']:['wit','rule','charm'],master=k=>menIn(herePlace()).filter(i=>i!==lead&&bondOf(i)>=30).sort((a,b)=>st(b,k)-st(a,k))[0]
  lifeAsk(`${townName(herePlace())} ${where==='camp'?'수련장':'서당'}`,`<img class="lifeScene" src="assets/top-${where==='camp'?'camp':'study'}.webp" alt="">${note?`<p class="gain" role="status">${note}</p>`:''}<p>남은 행동력 ${me.ap}</p>`,[
    ...keys.map(k=>{const g=master(k),bonus=g!==undefined&&st(g,k)>st(lead,k);return [`${lifeStat[k]} 단련 · ${st(lead,k)}`,`${apTag(1)} · 다음까지 ${Math.min(100,Math.round((me.xp[k]||0)/.4))}%${bonus?` · ${heroes[g].name}의 도움으로 1.5배`:''}`,()=>{if(!spend())return;const up=train(k,bonus?21:14);lifeTrain(where,up?`${lifeStat[k]} +${up}!`:`${lifeStat[k]} 경험이 쌓였습니다.`)},st(lead,k)>=100]}),
    ...(where==='camp'?[['떠돌이 무사와 겨룬다',`${apTag(1)} · 이기면 무명과 금`,async()=>{if(!spend())return;const p=Math.round(roll(66,92)),win=await playBout('duel',{name:anyOf(['낯선 창수','삿갓 무사','서량 사내','강동의 칼잡이']),face:art[207],power:p+7}),up=train('force',win?14:10);if(win){me.duels++;me.fame.valor+=16;state.gold+=60}lifeTrain(where,win?`승리 · 무명 +16 · 금 +60${up?' · 무력 +'+up:''}`:'패배 · 다음에는 다를 겁니다.')}]]:
      [['서생들과 논쟁한다',`${apTag(1)} · 이기면 문명`,async()=>{if(!spend())return;const p=Math.round(roll(66,92)),win=await playBout('debate',{name:anyOf(['젊은 서생','태학의 박사','떠돌이 유세객']),face:art[205],power:p+4}),up=train('wit',win?14:10);if(win){me.debates++;me.fame.letters+=16}lifeTrain(where,win?`승리 · 문명 +16${up?' · 지력 +'+up:''}`:'패배 · 책장을 더 넘겨야겠습니다.')}]])])
}
// ---------- 집과 기록 ----------
function lifeHome(){
  const kinIds=[...state.spouses,...state.sworn]
  lifeAsk('내 집',`<img class="lifeScene" src="assets/top-pond.webp" alt=""><p>${kinIds.length?kinIds.map(i=>`${heroes[i].name}(${bondName(i)} · ${townName(manOf(i).c)})`).join(' · '):'아직 의형제나 배필이 없습니다. 저택가에서 친밀도를 쌓으세요.'}</p>`,[
    ['나의 전기','지금까지의 발자취',lifeBook],['내 정보','능력·특기·명성',()=>lifeSheet(lead)],
    ['편지를 쓴다',`${apTag(1)} · 멀리 있는 벗 다섯과 친밀도 상승`,()=>{const far=lifeIds().filter(i=>i!==lead&&bondOf(i)>=25&&manOf(i).c!==herePlace()).sort((a,b)=>bondOf(b)-bondOf(a)).slice(0,5);if(!far.length)return toast('아직 편지를 보낼 벗이 없습니다.');if(!spend())return;for(const i of far)warm(i,4);lifeDone('편지',`<p>${far.map(i=>heroes[i].name).join(' · ')}에게 편지를 부쳤습니다.</p>`,lifeHome)}],
    ['은퇴하고 전기를 남긴다','이 인생을 마무리하고 평가를 봅니다',lifeRetire]])
}
function lifeBook(){
  panel(`${heroes[lead].name} 전기`,`<div class="lifeNews">${state.life.log.slice().reverse().map(l=>`<p><b>${l.y}년 ${l.m}월</b> ${l.text}</p>`).join('')}</div>`)
}
function lifeSheet(i,back){
  const me=state.life.me,m=manOf(i),h=heroes[i],own=i===lead,s=statusOf(i),fame=me.fame
  panel(own?'내 정보':h.name,`<div class="lifeSheet"><img src="${face(i)}" alt=""><div><h3>${h.name} <small>${titles[i]||''}</small></h3><p>${forceDot(m.f)}${m.f<0?'':forceName(m.f)+' '}${s}${m.f>=0?` · ${lifeRanks[manRank(i)]} ${lifeRankNames[manRank(i)]}`:''}</p><p>${townName(m.c)} · ${h.role} · Lv.${h.level}</p>${own?'':`${bondBar(i)}<small>${bondName(i)} ${bondOf(i)}${m.f===myForce()&&isLord()?` · 충성 ${Math.round(m.l)}`:''}</small>`}</div></div>
    ${Object.entries(lifeStat).map(([k,n])=>`<div class="stat"><span>${n}</span><i style="--fill:${st(i,k)}%"></i><b>${st(i,k)}</b></div>`).join('')}
    <h4>특기</h4><p>${artsOf(i).map(a=>`<b>${a}</b> ${lifeArts[a][0]}`).join('<br>')||'없음'}</p><p>장비 · ${relics[h.relic||0]}</p>
    ${own?`<h4>명성 ${fameOf()} · ${fameTitle()}</h4><div class="lifeStats"><span>무명 <b>${fame.valor}</b></span><span>문명 <b>${fame.letters}</b></span><span>덕망 <b>${fame.virtue}</b></span><span>악명 <b>${fame.villain}</b></span></div>
      ${m.f>=0?`<p>공적 ${m.m}${manRank(i)<8?` / 다음 품계 ${lifeMerit[manRank(i)+1]}`:''} · 전투 ${me.wins}승 · 일대일 ${me.duels}승 · 설전 ${me.debates}승</p>`:''}`:''}<button class="plan" id="sheetEdit">에디터로 편집</button>${back?'<button class="plan" id="sheetBack">돌아간다</button>':''}`)
  $('#sheetEdit').onclick=()=>{editSnap();lifeEditMan(i)}
  if(back)$('#sheetBack').onclick=back
}
function lifeFolk(){
  const ids=lifeIds()
  panel('천하의 인물',`<div class="lifeFilter"><input id="lifeFind" type="search" placeholder="이름 · 도시 · 신분 검색" aria-label="인물 검색"><select id="lifeSide" aria-label="구분"><option value="bond">친한 순</option><option value="mine">우리 세력</option><option value="free">재야</option><option value="all">전체</option></select></div><small id="lifeCount" role="status"></small><div class="lifePeople" id="folkList"></div>`)
  const draw=()=>{
    const q=$('#lifeFind').value.trim(),k=$('#lifeSide').value
    const list=ids.filter(i=>i!==lead&&(k==='mine'?manOf(i).f===myForce()&&myForce()>=0:k==='free'?manOf(i).f<0:true)&&`${heroes[i].name} ${townName(manOf(i).c)} ${statusOf(i)} ${forceName(manOf(i).f)}`.includes(q)).sort((a,b)=>bondOf(b)-bondOf(a))
    $('#lifeCount').textContent=`${list.length}명`
    $('#folkList').innerHTML=list.map(i=>`<button data-man="${i}"><img loading="lazy" src="${face(i)}" alt=""><span><b>${heroes[i].name}</b><small>${forceDot(manOf(i).f)}${manOf(i).f<0?'재야':forceName(manOf(i).f)+' '+statusOf(i)} · ${townName(manOf(i).c)}</small>${bondBar(i)}</span></button>`).join('')||'<p>해당하는 인물이 없습니다.</p>'
  }
  $('#lifeFind').oninput=$('#lifeSide').onchange=draw
  $('#folkList').onclick=e=>{const b=e.target.closest('[data-man]');if(b)lifeSheet(+b.dataset.man,lifeFolk)}
  draw()
}
function lifePowers(){
  const L=state.life,rank=L.forces.map((_,i)=>i).filter(i=>townsOf(i).length).sort((a,b)=>townsOf(b).length-townsOf(a).length||forceMen(b)-forceMen(a))
  panel('천하의 세력',`<p>${state.year}년 ${state.month}월 · 세력 ${rank.length} · 주인 없는 도시 ${L.towns.filter(t=>t.f<0).length}</p><div class="lifePeople wide">${rank.map(i=>`<button data-man="${forceOf(i).lord}"><img loading="lazy" src="${face(forceOf(i).lord)}" alt=""><span><b>${forceDot(i)}${forceName(i)}${i===myForce()?' (우리)':''}</b><small>도시 ${townsOf(i).length} · 병력 ${forceMen(i).toLocaleString('ko')} · 장수 ${menOf(i).length}</small><small>${townsOf(i).map(townName).join(' ')}</small></span></button>`).join('')}</div>`)
  for(const b of document.querySelectorAll('.lifePeople [data-man]'))b.onclick=()=>lifeSheet(+b.dataset.man,lifePowers)
}
// ---------- 도시로 가는 길 ----------
function lifeTownCard(t){
  const T=state.life.towns[t],here=t===herePlace()&&heroField()===null,men=menIn(t),n=heroNeed(t),path=here?[]:routeTo(t)
  lifeAsk(townName(t),`<p>${forceDot(T.f)}<b>${forceName(T.f)}</b> · 내구 ${landTough(t)}${T.gov!==null&&T.gov!==undefined?' · 태수 '+heroes[T.gov].name:''}</p><p>병력 ${T.men.toLocaleString('ko')} · 훈련 ${Math.round(T.drill)} · 농업 ${Math.round(T.farm)} · 상업 ${Math.round(T.trade)} · 기술 ${Math.round(T.craft)} · 치안 ${Math.round(T.order)} · 방비 ${Math.round(T.wall)}</p><p>머무는 장수 ${men.length}명${men.length?': '+men.slice(0,12).map(i=>heroes[i].name).join(' · ')+(men.length>12?' …':''):''}</p>`,[
    here?['도시로 들어간다','',()=>{state.life.view='city';$('#panel').close();closeWar();openLife()},!!manOf(lead).out]:['이곳으로 간다',`${n?apTag(n):'행동력을 쓰지 않습니다'} · ${path.map(townName).join(' → ')}`,()=>heroSetOut(t),state.life.me.ap<n||!!manOf(lead).out],
    ...(commands(t)?[[here?'출진한다':'이 도시에 출진을 명한다','군사를 이끌고 성문을 나섭니다',()=>lifeMarch(t)]]:[]),...keepOptions(t)])
}
function lifeGate(){
  lifeAsk(`${townName(herePlace())} 성문`,`<img class="lifeScene" src="assets/top-wall.webp" alt=""><p>어디로 떠납니까? 먼 도시는 지도에서 고를 수 있습니다.</p>`,[...lifeNear[herePlace()].map(n=>[`${forceDot(state.life.towns[n].f)}${townName(n)}`,`${forceName(state.life.towns[n].f)} · 머무는 장수 ${menIn(n).length}명 · ${travelCost(n)?apTag(travelCost(n)):'행동력을 쓰지 않습니다'}`,()=>heroSetOut(n),state.life.me.ap<travelCost(n)]),['지도를 편다','천하 지도에서 고릅니다',()=>{$('#panel').close();openLand(landTowns[herePlace()])}]])
}
const landTough=t=>`${Math.round(cityHp(t)).toLocaleString('ko')} / ${Math.round(cityMax(t)).toLocaleString('ko')}`
// ---------- 마무리 ----------
function lifeEnding(f){
  const mine=f===myForce()&&f>=0
  lifeLog(`${forceName(f)}이 천하를 하나로 거두다.`)
  if(!mine)return lifeAsk('천하통일',sayBox(forceOf(f).lord,'긴 싸움이 끝났소. 이제 칼을 녹여 쟁기를 만듭시다.')+`<p>${forceName(f)}이 천하를 통일했습니다.</p>`,[['전기를 마무리한다','',lifeRetireNow],['조금 더 살아 본다','',closeAsk]],true)
  playScene('천하통일',[['keep',20,'마지막 성에서 인장이 도착했습니다. 더 이상 봉화를 올릴 곳이 없습니다.',[[lead,38,65],[20,73,65]]],['court',lead,'오늘은 북을 치지 마라. 모두 늦잠을 자게 두어라.',[[lead,42,63],[20,60,66]]],['valley',null,`${state.year}년, ${heroes[lead].name}의 이름은 새 나라의 첫 장에 적혔다.`]],()=>{openLife();lifeRetireNow()})
}
const lifeRetire=()=>notice('이 인생을 마무리할까요?','지금까지의 발자취로 평가를 남깁니다. 자동 저장된 이 이야기는 끝납니다. 직접 저장한 기록은 유지됩니다.','마무리',lifeRetireNow)
function lifeRetireNow(){
  const [title,line]=lifeVerdict(),{n,years}=lifeRating(),me=state.life.me
  let hall=[];try{hall=JSON.parse(localStorage.getItem('chronicle.lives'))||[]}catch{}
  hall.push({name:heroes[lead].name,title,n,era:lifeEras[state.life.era].name});hall.sort((a,b)=>b.n-a.n);hall=hall.slice(0,10)
  try{localStorage.setItem('chronicle.lives',JSON.stringify(hall))}catch{}
  panel(`${heroes[lead].name} 전기`,`<div class="endCard"><img src="${face(lead)}" alt=""><small>一代列傳</small><h2>${title}</h2><p>${line}</p><div>${years}년 · 평가 ${n.toLocaleString('ko')}점 · 전투 ${me.wins}승 · 도시 ${me.cities}곳 공략 · 의형제 ${state.sworn.length}명</div></div>
    <h4>이름난 인생들</h4><div class="lifeNews">${hall.map((h,i)=>`<p><b>${i+1}. ${h.name.replace(/</g,'')}</b> ${h.title} · ${h.era} · ${h.n.toLocaleString('ko')}점</p>`).join('')}</div>
    <div class="modes"><button id="lifeAgain" class="on">새 인생</button><button id="lifeKeep">조금 더 산다</button><button id="lifeTitle">시작 화면</button></div>`)
  $('#lifeKeep').onclick=closeAsk
  const end=go=>()=>{localStorage.removeItem(lifeKey);$('#life').hidden=true;$('#panel').close();lead=0;mode='history';load();showTitle();go?.()}
  $('#lifeTitle').onclick=end();$('#lifeAgain').onclick=end(lifeEraMenu)
}
function lifeHelp(){
  notice('장수제 도움말',`<h4>한 달</h4>행동력을 다 쓰거나 ‘다음 달’을 누르면 한 달이 지납니다. 다른 세력과 장수도 매달 일하고, 싸우고, 자리를 옮깁니다.
  <h4>신분</h4>재야에서는 의뢰와 봉사로 이름을 높이고, 관청에서 출사합니다. 장수가 되면 석 달마다 평정에서 임무를 받습니다. 7품부터 태수, 6품부터 군사가 될 수 있습니다. 태수는 출진을 명하거나 독립할 수 있고, 군주는 인사·외교·계략을 모두 맡습니다.
  <h4>거병</h4>재야에서 명성 150과 금 600이 있으면 깃발을 들 수 있습니다. 주인 없는 도시라면 곧바로 군주가 되고, 아니면 방랑군의 두령이 됩니다. 친밀도 65 이상으로 같은 도시에 있는 재야의 벗과 의형제가 따라옵니다.
  <h4>사람</h4>친밀도 20부터 대련과 설전, 50부터 특기 전수, 60부터 의형제, 75부터 청혼을 할 수 있습니다. 서로 잘 맞는 사람은 더 빨리 친해집니다.
  <h4>일대일 승부와 설전</h4>상대의 몸짓을 보고 다음 수를 짐작합니다. 지력이 높을수록 몸짓이 정확합니다. 첫 번째 수는 두 번째를, 두 번째는 세 번째를, 세 번째는 첫 번째를 이깁니다. 기세 셋이 모이면 필살을 씁니다.
  <h4>천하 지도</h4>위쪽 ‘천하’를 누르면 온 나라가 한 장으로 펼쳐집니다. 군사를 내면 부대가 지도 위를 행군하고, 열흘마다 한 번 움직입니다. 자세한 것은 지도의 도움말에 있습니다.
  <h4>전투</h4>출진과 수성은 직접 지휘하거나 맡길 수 있습니다. 육각 전장에서 병기의 전법과 계략, 시설로 싸우며, 도시의 방비는 성문에, 기술은 공격과 건설에, 훈련은 기력에 반영됩니다.
  <h4>에디터</h4>위쪽 ‘에디터’에서 장수·도시·세력·내 자원을 바꾸고 새 장수를 추가할 수 있습니다. ‘편집 전으로’를 누르면 에디터를 열기 전 상태로 돌아갑니다. 바꾼 값은 이 이야기에만 적용됩니다.
  <h4>끝</h4>천하가 통일되면 이야기가 끝나고, 언제든 ‘내 집’에서 은퇴해 평가를 남길 수 있습니다.`)
}
