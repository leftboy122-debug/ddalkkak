// The editor of 장수제. Every change belongs to the life being played, never to the shared book of officers.
let editBefore=null
function editSnap(){editBefore??={turn:state.life.turn,text:JSON.stringify(state)}}
function editUndo(){
  if(!editBefore)return
  state=JSON.parse(editBefore.text);editBefore=null;wakeLife();loadOfficers();store();renderLife();lifeEditor();toast('에디터를 열기 전 상태로 되돌렸습니다.')
}
const plain=s=>s.replace(/[<>&"'`]/g,'').trim()
const pickList=(id,label,rows,now)=>`<label class="editPick"><span>${label}</span><select id="${id}">${rows.map(([v,t])=>`<option value="${v}" ${String(v)===String(now)?'selected':''}>${t}</option>`).join('')}</select></label>`
const numField=([k,label,min,max],v)=>`<div class="editNum"><label for="ed-${k}">${label}</label><input type="range" min="${min}" max="${max}" value="${v}" data-for="${k}" aria-label="${label} 조절"><input id="ed-${k}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${v}" data-num="${k}"></div>`
function wireNums(){
  const box=$('#panelBody')
  box.querySelectorAll('[data-for]').forEach(r=>r.oninput=()=>{$('#ed-'+r.dataset.for).value=r.value})
  box.querySelectorAll('[data-num]').forEach(n=>n.oninput=()=>{const r=box.querySelector(`[data-for="${n.dataset.num}"]`);r.value=n.value})
}
// An empty or impossible number falls back to the nearest legal value.
const numOf=(k,was)=>{const e=$('#ed-'+k),v=e.value.trim()===''?NaN:Math.round(+e.value);return Number.isFinite(v)?clamp(v,+e.min,+e.max):was}
const setNum=(k,v)=>{$('#ed-'+k).value=v;$(`#panelBody [data-for="${k}"]`).value=v}
const editKeys=(more='')=>`<div class="modes editKeys">${more}<button id="edBack">목록으로</button><button id="edSave" class="on">저장</button></div>`
const liveForces=()=>state.life.forces.map((_,i)=>i).filter(i=>townsOf(i).length||menOf(i).includes(forceOf(i).lord)&&i===myForce())
const editTabs=[['me','내 인생'],['men','장수'],['towns','도시'],['forces','세력']]
let editTab='me'
function lifeEditor(tab=editTab){
  editTab=tab
  // A snapshot from an earlier month would undo real play, so it is taken afresh.
  if(editBefore&&editBefore.turn!==state.life.turn)editBefore=null
  editSnap()
  panel('장수제 에디터',`<div class="modes">${editTabs.map(([k,n])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${n}</button>`).join('')}</div><div id="editPage"></div><button class="plan" id="edUndo">편집 전으로<small>에디터를 열기 전 상태로 되돌립니다</small></button>`)
  for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>lifeEditor(b.dataset.tab)
  $('#edUndo').onclick=()=>notice('편집 전으로 돌릴까요?','에디터를 연 뒤 이번 달에 한 일이 모두 되돌려집니다.','되돌리기',editUndo)
  ;({me:editMe,men:editMen,towns:editTowns,forces:editForces})[tab]()
}
function editMe(){
  const me=state.life.me,rows=[['gold','금',0,999999],['ap','행동력',0,30],['valor','무명',0,9999],['letters','문명',0,9999],['virtue','덕망',0,9999],['villain','악명',0,9999],['merit','공적',0,9999]]
  const now={gold:state.gold,ap:me.ap,...me.fame,merit:manOf(lead).m}
  $('#editPage').innerHTML=`${rows.map(r=>numField(r,now[r[0]])).join('')}<div class="modes"><button id="edMax">풍족하게</button><button id="edSelf">내 능력·특기</button><button id="edSave" class="on">저장</button></div>
    <div class="modes"><button id="edRelics">보물 모두 갖기</button><button id="edFriends">모든 장수와 친밀도 100</button></div>`
  wireNums()
  $('#edMax').onclick=()=>{for(const [k,v] of [['gold',99999],['ap',30],['valor',1000],['letters',1000],['virtue',1000],['villain',0],['merit',3000]])setNum(k,v)}
  $('#edSelf').onclick=()=>lifeEditMan(lead)
  $('#edSave').onclick=()=>{state.gold=numOf('gold',state.gold);me.ap=numOf('ap',me.ap);for(const k of Object.keys(me.fame))me.fame[k]=numOf(k,me.fame[k]);manOf(lead).m=numOf('merit',manOf(lead).m);if(myForce()>=0)appoint(myForce());editDone('저장했습니다.','me')}
  $('#edRelics').onclick=()=>{state.treasures=treasureBook.map((_,i)=>i);me.stock=null;editDone('시장의 ‘지닌 보물’에서 골라 착용하세요.','me')}
  $('#edFriends').onclick=()=>{for(const i of lifeIds())if(i!==lead)state.bond[i]=100;editDone('모든 장수와 친밀도가 100이 되었습니다.','me')}
}
function editDone(text,tab){store();renderLife();toast(text);if(tab)lifeEditor(tab)}
// ---------- officers ----------
let editFind=''
function editMen(){
  const absent=officerIds.filter(i=>!state.life.men[i])
  $('#editPage').innerHTML=`<div class="modes"><button id="edNew" class="on">새 장수 추가</button><button id="edCall" ${absent.length?'':'disabled'}>없는 장수 불러오기 · ${absent.length}명</button></div>
    <input id="edFind" type="search" placeholder="이름 · 도시 · 세력 · 신분 검색" aria-label="장수 검색" value="${editFind}"><small id="edCount" role="status"></small><div class="lifePeople" id="edList"></div>`
  const draw=()=>{
    editFind=plain($('#edFind').value);const words=editFind.split(/\s+/)
    const list=lifeIds().filter(i=>{const t=`${heroes[i].name} ${townName(manOf(i).c)} ${forceName(manOf(i).f)} ${statusOf(i)} ${heroes[i].role}`;return words.every(w=>t.includes(w))}).sort((a,b)=>(b===lead)-(a===lead)||heroes[a].name.localeCompare(heroes[b].name,'ko'))
    $('#edCount').textContent=`${list.length}명`
    $('#edList').innerHTML=list.map(i=>`<button data-man="${i}"><img loading="lazy" src="${face(i)}" alt=""><span><b>${heroes[i].name}${i===lead?' (나)':''}</b><small>${forceDot(manOf(i).f)}${manOf(i).f<0?'재야':forceName(manOf(i).f)+' '+statusOf(i)} · ${townName(manOf(i).c)}</small><small>${Object.keys(lifeStat).map(k=>st(i,k)).join(' / ')}</small></span></button>`).join('')||'<p>해당하는 장수가 없습니다.</p>'
  }
  $('#edFind').oninput=draw
  $('#edList').onclick=e=>{const b=e.target.closest('[data-man]');if(b)lifeEditMan(+b.dataset.man)}
  $('#edNew').onclick=()=>lifeMaker(null,addOfficer)
  $('#edCall').onclick=()=>{
    panel('에디터 · 장수 불러오기',`<p>이 시대에 없는 장수를 지금 있는 ${townName(herePlace())}에 재야로 부릅니다.</p><button class="plan" id="edAll">모두 부른다 · ${absent.length}명</button><div class="lifeChips">${absent.map(i=>`<button data-man="${i}"><img loading="lazy" src="${art[i]}" alt="">${defaults[i].name}</button>`).join('')}</div>${editKeys().replace(/<button id="edSave".*?<\/button>/,'')}`)
    const call=ids=>{for(const i of ids){state.life.men[i]={c:herePlace(),f:-1,m:0,l:0};for(const g of state.life.later)g.men=g.men.filter(x=>x!==i)}editDone(`${ids.length===1?heroes[ids[0]].name:ids.length+'명'} 등장`,'men')}
    $('#edBack').onclick=()=>lifeEditor('men');$('#edAll').onclick=()=>call(absent)
    for(const b of document.querySelectorAll('.lifeChips [data-man]'))b.onclick=()=>call([+b.dataset.man])
  }
  draw()
}
function addOfficer(c){
  const L=state.life;let id=customId+1;while(L.men[id])id++
  ;(L.extra??={})[id]={look:c.look,woman:c.woman,base:c.base,arts:[c.art]}
  dressCustom(c.look,c.name,id)
  heroes[id]={...defaults[id],name:c.name,role:c.role,force:c.force,guard:c.guard,relic:0}
  L.men[id]={c:c.town,f:-1,m:0,l:0}
  lifeLog(`${townName(c.town)}에 ${c.name}${josa(c.name,'이라는','라는')} 이름이 알려지다.`)
  editDone(`${c.name} 등장`);lifeEditMan(id)
}
function lifeEditMan(i){
  const L=state.life,h=heroes[i],m=manOf(i),lordOf=L_isLord(i),mine=i===lead
  const rows=[['force','무력',1,100],['guard','통솔',1,100],['wit','지력',1,100],['rule','정치',1,100],['charm','매력',1,100],['level','레벨',1,99],['hp','기본 체력',10,500],['move','이동력',1,6],...(mine?[]:[['bond','나와의 친밀도',0,100]]),...(m.f>=0&&!mine&&!lordOf?[['loyal','충성',0,100]]:[]),['merit','공적',0,9999]]
  const now={force:h.force,guard:h.guard,wit:st(i,'wit'),rule:st(i,'rule'),charm:st(i,'charm'),level:h.level,hp:h.hp,move:h.move,bond:bondOf(i),loyal:Math.round(m.l),merit:m.m}
  const holder=r=>heroes.findIndex((o,k)=>o&&k!==i&&L.men[k]&&o.relic===r)
  let picture=h.picture||'',arts=new Set(artsOf(i))
  panel(`에디터 · ${h.name}`,`<div class="editHead"><img id="edFace" src="${face(i)}" alt="초상"><div>
      <label class="editPick"><span>이름</span><input id="edName" maxlength="6" value="${plain(h.name)}" autocomplete="off"></label>
      ${pickList('edRole','병종',Object.keys(classes).map(r=>[r,r]),h.role)}
      <div class="modes"><label class="file">그림 변경<input id="edPic" type="file" accept="image/*"></label><button id="edOld">기본 그림</button></div></div></div>
    ${lordOf?`<p>${forceName(m.f)}의 군주입니다. 소속은 ‘세력’ 탭에서 군주를 바꾼 뒤 옮길 수 있습니다.</p>`:pickList('edForce','소속',[[-1,'재야'],...liveForces().map(f=>[f,forceName(f)])],m.f)}
    ${pickList('edTown','있는 곳',lifeTowns.map((t,k)=>[k,`${t.name} · ${forceName(L.towns[k].f)}`]),m.c)}
    ${pickList('edRelic','보물',treasureBook.map(([n],r)=>[r,r?`${n} · ${relicDescription(r)}${holder(r)>=0?` (${heroes[holder(r)].name})`:''}`:'없음']),h.relic||0)}
    ${mine?'':pickList('edTie','인연',[['','없음'],['sworn','의형제'],...(lifeWoman(i)!==lifeWoman(lead)&&!sameBlood(i,lead)?[['wed','배필']]:[])],state.spouses.includes(i)?'wed':state.sworn.includes(i)?'sworn':'')}
    ${rows.map(r=>numField(r,now[r[0]])).join('')}
    <h4>특기 <small id="edArtCount"></small></h4><div class="lifeChips" id="edArts">${artNames.map(a=>`<button data-art="${a}" title="${lifeArts[a][0]}">${a}<small>${lifeArts[a][0]}</small></button>`).join('')}</div>
    ${editKeys('<button id="edMax">능력 최대</button>')}`)
  wireNums()
  const drawArts=()=>{for(const b of $('#edArts').children){const on=arts.has(b.dataset.art);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}$('#edArtCount').textContent=arts.size+'개'}
  drawArts()
  $('#edArts').onclick=e=>{const b=e.target.closest('[data-art]');if(!b)return;arts.has(b.dataset.art)?arts.delete(b.dataset.art):arts.add(b.dataset.art);drawArts()}
  $('#edMax').onclick=()=>{for(const [k,,,max] of rows)if(!['bond','loyal','merit'].includes(k))setNum(k,max)}
  $('#edBack').onclick=()=>lifeEditor('men')
  $('#edOld').onclick=()=>{picture='';$('#edFace').src=art[i]}
  $('#edPic').onchange=async e=>{
    const file=e.target.files[0];if(!file)return
    const url=URL.createObjectURL(file),img=new Image();img.src=url
    try{await img.decode();const c=document.createElement('canvas');c.width=400;c.height=520;const k=Math.max(400/img.width,520/img.height);c.getContext('2d').drawImage(img,(400-img.width*k)/2,(520-img.height*k)/2,img.width*k,img.height*k);picture=c.toDataURL('image/jpeg',.82);if($('#edFace'))$('#edFace').src=picture}
    catch{toast('그림을 열 수 없습니다. JPG 또는 PNG로 시도해 주세요.')}finally{URL.revokeObjectURL(url)}
  }
  $('#edSave').onclick=()=>{
    const name=plain($('#edName').value);if(!name)return toast('이름을 입력하세요.')
    const keep=JSON.stringify(state)
    h.name=name;h.role=$('#edRole').value
    if(picture)h.picture=picture;else delete h.picture
    for(const k of ['force','guard','level','hp','move'])h[k]=numOf(k,h[k])
    const e=((L.edit??={})[i]??={});for(const k of ['wit','rule','charm']){const v=numOf(k,now[k]);if(mine)delete L.me.plus[k];e[k]=v}
    if(mine)L.me.arts=[...arts];else e.arts=[...arts]
    const relic=+$('#edRelic').value;if(relic&&relic!==h.relic)for(const o of heroes)if(o&&o!==h&&o.relic===relic)o.relic=0
    h.relic=relic;if(mine&&relic&&!state.treasures.includes(relic))state.treasures.push(relic)
    if(!mine){
      state.bond[i]=numOf('bond',bondOf(i));const tie=$('#edTie').value
      state.sworn=state.sworn.filter(x=>x!==i);state.spouses=state.spouses.filter(x=>x!==i)
      if(tie==='sworn')state.sworn.push(i);if(tie==='wed')state.spouses=[i]
      if(tie)state.bond[i]=Math.max(state.bond[i],80)
      if($('#ed-loyal'))m.l=numOf('loyal',m.l)
    }
    m.m=numOf('merit',m.m)
    moveMan(i,lordOf?m.f:+$('#edForce').value,+$('#edTown').value)
    if(!store()){state=JSON.parse(keep);wakeLife();loadOfficers();store();return lifeEditMan(i)}
    renderLife();toast(`${name} 저장`);lifeEditMan(i)
  }
}
// Put someone in a service and a place that agree with each other.
function moveMan(i,f,c){
  const m=manOf(i),was=m.f,here=m.c
  if(was!==f){
    m.f=f;m.l=f>=0?Math.max(70,m.l):0
    if(was>=0){const F=forceOf(was);if(F.marshal===i)F.marshal=null;if(F.advisor===i)F.advisor=null}
    if(i===lead){state.life.me.task=null;lifeLog(f>=0?`${forceName(f)}에 몸담다.`:'재야로 돌아가다.')}
  }
  m.c=c
  // An officer serving elsewhere would idle in a foreign town; send them to their own side.
  if(f>=0&&i!==lead&&state.life.towns[c].f!==f){const own=townsOf(f);m.c=own.includes(here)?here:own[0]??manOf(forceOf(f).lord).c}
  if(i===lead)state.seat=lifeTowns[m.c].place
  for(const x of new Set([was,f]))if(x>=0)appoint(x)
}
// ---------- cities ----------
function editTowns(){
  $('#editPage').innerHTML=`<input id="edFind" type="search" placeholder="도시 · 세력 검색" aria-label="도시 검색"><div class="lifePeople" id="edList"></div>`
  const draw=()=>{const q=$('#edFind').value.trim();$('#edList').innerHTML=lifeTowns.map((t,i)=>[t,i,state.life.towns[i]]).filter(([t,,T])=>(t.name+' '+forceName(T.f)).includes(q)).map(([t,i,T])=>`<button data-town="${i}"><span><b>${forceDot(T.f)}${t.name}</b><small>${forceName(T.f)} · 병력 ${T.men.toLocaleString('ko')}</small></span></button>`).join('')||'<p>해당하는 도시가 없습니다.</p>'}
  $('#edFind').oninput=draw
  $('#edList').onclick=e=>{const b=e.target.closest('[data-town]');if(b)editTown(+b.dataset.town)}
  draw()
}
function editTown(t){
  const L=state.life,T=L.towns[t],rows=[['men','병력',0,99999],['drill','훈련',0,100],['farm','농업',0,100],['trade','상업',0,100],['craft','기술',0,100],['order','치안',0,100],['wall','방비',0,100]],last=T.f>=0&&townsOf(T.f).length===1
  const free=lifeIds().filter(i=>!L_isLord(i)&&(i!==lead)).sort((a,b)=>heroes[a].name.localeCompare(heroes[b].name,'ko'))
  panel(`에디터 · ${townName(t)}`,`${pickList('edOwner','주인',[[-1,'주인 없음'],...liveForces().map(f=>[f,forceName(f)]),['new','새 세력을 세운다']],T.f)}
    <div id="edNewLord" hidden>${pickList('edLord','새 군주',free.map(i=>[i,`${heroes[i].name} · ${forceName(manOf(i).f)}`]),'')}</div>
    ${last?`<p>${forceName(T.f)}의 마지막 도시입니다. 주인을 바꾸면 그 세력은 무너집니다.</p>`:''}
    ${pickList('edGov','태수',[['','자동'],...(T.f>=0?menIn(t,T.f).map(i=>[i,heroes[i].name]):[])],T.gov??'')}
    ${rows.map(r=>numField(r,Math.round(T[r[0]]))).join('')}${editKeys('<button id="edMax">모두 최대</button>')}`)
  wireNums()
  $('#edOwner').onchange=()=>{$('#edNewLord').hidden=$('#edOwner').value!=='new'}
  $('#edMax').onclick=()=>{for(const [k,,,max] of rows)setNum(k,k==='men'?Math.max(T.men,lifeTowns[t].size*11000):max)}
  $('#edBack').onclick=()=>lifeEditor('towns')
  $('#edSave').onclick=()=>{
    for(const [k] of rows)T[k]=numOf(k,T[k])
    const v=$('#edOwner').value
    if(v==='new'){
      const lord=+$('#edLord').value;if(!L.men[lord])return
      const used=new Set(liveForces().map(f=>forceOf(f).color))
      L.forces.push({lord,color:lifeColors.find(c=>!used.has(c))||lifeColors[L.forces.length%lifeColors.length],gold:1500,rice:4000,pact:{},advisor:null,marshal:null})
      const f=L.forces.length-1;giveTown(t,f);moveMan(lord,f,t);manOf(lord).m=Math.max(3000,manOf(lord).m);appoint(f)
    }else if(+v!==T.f)giveTown(t,+v)
    else if(T.f>=0){const g=$('#edGov').value;T.gov=g===''?null:+g;appoint(T.f)}
    checkUnity();editDone(`${townName(t)} 저장`)
    L.queue.length&&L.queue.some(q=>['fallen','masterless','unity'].includes(q.kind))?closeAsk():editTown(t)
  }
}
// Hand a city over without a battle: the old household moves on, or scatters with its last city.
function giveTown(t,f){
  state.life.towns[t].hp=undefined
  const T=state.life.towns[t],old=T.f,people=old>=0?menIn(t,old):[]
  T.f=f;T.gov=null
  if(old>=0){const own=townsOf(old);if(own.length){for(const i of people)if(i!==lead||isLord())manOf(i).c=anyOf(own);if(people.includes(lead))state.seat=lifeTowns[herePlace()].place;appoint(old)}else ruin(old,-1)}
  if(f>=0){
    if(f===myForce())state.life.me.band=0
    if(townsOf(f).length===1)for(const i of menOf(f))if(i!==lead)manOf(i).c=t
    appoint(f)
  }
}
// ---------- forces ----------
function editForces(){
  $('#editPage').innerHTML=`<div class="lifePeople wide">${liveForces().map(f=>`<button data-force="${f}"><img loading="lazy" src="${face(forceOf(f).lord)}" alt=""><span><b>${forceDot(f)}${forceName(f)}${f===myForce()?' (우리)':''}</b><small>도시 ${townsOf(f).length} · 장수 ${menOf(f).length} · 금 ${Math.round(forceOf(f).gold).toLocaleString('ko')} · 군량 ${Math.round(forceOf(f).rice).toLocaleString('ko')}</small></span></button>`).join('')||'<p>남은 세력이 없습니다.</p>'}</div><p>새 세력은 ‘도시’에서 주인을 ‘새 세력을 세운다’로 바꾸면 만들어집니다.</p>`
  for(const b of document.querySelectorAll('[data-force]'))b.onclick=()=>editForce(+b.dataset.force)
}
function editForce(f){
  const F=forceOf(f),men=menOf(f).sort((a,b)=>worth(b)-worth(a)),names=men.map(i=>[i,heroes[i].name]),others=liveForces().filter(i=>i!==f)
  panel(`에디터 · ${forceName(f)}`,`${pickList('edLord','군주',names,F.lord)}${pickList('edAdvisor','군사',[['','없음'],...names],F.advisor??'')}${pickList('edMarshal','도독',[['','없음'],...names],F.marshal??'')}
    ${numField(['gold','금',0,999999],Math.round(F.gold))}${numField(['rice','군량',0,999999],Math.round(F.rice))}
    <h4>화친 <small>누르면 12달 동안 서로 공격하지 않습니다</small></h4><div class="lifeChips" id="edPacts">${others.map(i=>`<button data-pact="${i}" class="${F.pact[i]?'on':''}" aria-pressed="${!!F.pact[i]}">${forceDot(i)}${forceName(i)}</button>`).join('')||'<p>다른 세력이 없습니다.</p>'}</div>
    <div class="modes"><button id="edLoyal">신하 충성 모두 100</button><button id="edTroops">모든 도시 병력·훈련 최대</button></div>${editKeys('<button id="edMax">자원 최대</button>')}`)
  wireNums()
  const pacts=new Set(others.filter(i=>F.pact[i]))
  $('#edPacts').onclick=e=>{const b=e.target.closest('[data-pact]');if(!b)return;const i=+b.dataset.pact;pacts.has(i)?pacts.delete(i):pacts.add(i);b.classList.toggle('on',pacts.has(i));b.setAttribute('aria-pressed',pacts.has(i))}
  $('#edMax').onclick=()=>{setNum('gold',999999);setNum('rice',999999)}
  $('#edLoyal').onclick=()=>{for(const i of men)manOf(i).l=100;editDone('신하들의 충성이 100이 되었습니다.')}
  $('#edTroops').onclick=()=>{for(const t of townsOf(f)){const T=state.life.towns[t];T.men=Math.max(T.men,lifeTowns[t].size*11000);T.drill=100}editDone('모든 도시의 병력과 훈련을 채웠습니다.')}
  $('#edBack').onclick=()=>lifeEditor('forces')
  $('#edSave').onclick=()=>{
    const lord=+$('#edLord').value,pick=id=>{const v=$(id).value;return v===''||+v===lord?null:+v}
    if(lord!==F.lord){F.lord=lord;manOf(lord).m=Math.max(3000,manOf(lord).m);if(lord===lead)state.life.me.task=null;lifeLog(`${heroes[lord].name}${josa(heroes[lord].name,'이','가')} 세력의 군주가 되다.`)}
    F.advisor=pick('#edAdvisor');F.marshal=pick('#edMarshal');F.gold=numOf('gold',F.gold);F.rice=numOf('rice',F.rice)
    for(const i of others){if(pacts.has(i)){const n=F.pact[i]||12;F.pact[i]=n;forceOf(i).pact[f]=n}else{delete F.pact[i];delete forceOf(i).pact[f]}}
    appoint(f);editDone(`${forceName(f)} 저장`);editForce(f)
  }
}
