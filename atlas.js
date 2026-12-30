// Approximate modern longitude/latitude. The road graph is a game abstraction.
const regions = {
  유주:'탁현116.0/39.5 계116.4/39.9 어양116.8/40.4 북평118.8/40.0 양평123.2/41.3 요서121.1/40.9 대군114.5/39.8 상곡115.5/40.4 역경115.5/39.3',
  기주:'업성114.4/36.3 남피116.7/38.0 발해117.5/38.3 신도115.6/37.6 중산115.0/38.5 상산114.5/38.1 안희115.3/38.4 계교115.3/37.1 거록115/37 광종115.1/36.9 감릉115.7/36.8 한단114.5/36.6',
  병주:'진양112.5/37.8 상당113.1/36.2 서하111.2/37.4 안문112.9/39.5 오원108.3/41.1 정양110.0/40.6 운중111.6/40.4 상군109.7/38.3 평양111.5/36.1',
  청주:'평원116.4/37.2 북해119.2/36.7 제남117.1/36.7 임치118.3/36.8 동래120.3/37.6 낙안117.7/37.2 고당116.2/36.9',
  연주:'복양115/35.7 진류114.5/34.7 견성115.5/35.6 동군114.9/35.4 동평116.5/35.9 태산117.1/36.2 산양116.3/35.4 제북116.7/36.5 백마114.6/35.5 연진114.2/35.2',
  서주:'서주117.2/34.3 하비117.9/34.1 소패116.9/34.7 낭야118.3/35.1 동해118.7/34.5 광릉119.4/32.4 회음119.0/33.6 하구117.8/34.9',
  사례:'낙양112.5/34.7 장안108.9/34.3 하내113.0/35.1 홍농110.9/34.5 하동110.8/35.1 해현110.9/34.9 형양113.4/34.8 호로관113.1/34.9 동관110.3/34.6 무관110.6/33.5 풍익109.9/34.9 함곡관110.9/34.6',
  예주:'허창113.8/34.0 영천113.5/34.2 여남114.4/33.0 초현115.8/33.8 진군114.9/33.7 양국115.6/34.4 노국117/35.6 관도114/34.8 오소114.4/35.1 패국116.6/34.2',
  '양주(涼)':'무위102.6/37.9 천수105.7/34.6 안정106.7/35.5 서평101.8/36.6 금성103.8/36.1 장액100.5/38.9 주천98.5/39.7 돈황94.7/40.1 농서104.6/35.0 무도104.9/33.4 북지107.8/36.0 기성105.4/34.7 가정106.1/35.0 기산105.1/34.2 진창107.4/34.4 오장원107.6/34.3 미현107.8/34.3 위수108.1/34.4 서량102.1/38.3 적도103.9/35.4 단곡105.9/34.4 조수103.8/35.2 곡산104.3/34.5',
  익주:'한중107/33.1 성도104.1/30.7 재동105.2/31.6 부성104.7/31.5 낙성104.3/31 검각105.5/32.2 가맹105.8/32.4 강유104.8/31.8 강주106.5/29.6 파서106.1/30.8 와구106.2/31.6 영안109.5/31 백제성109.6/31.1 강양105.4/28.9 건녕103.8/25.5 운남100.2/25.6 영창99.2/25.1 남중102.7/25 월수102.3/28 가녕106.7/26.6 장가107/27.5 음평104.7/33 양평관106.1/33.1 정군산106.7/33.1 한수106.8/32.9 기곡107.2/33.7',
  형주:'완112.5/33 신야112.4/32.5 양양112.1/32 번성112.2/32.1 융중112/32 박망112.7/33.2 상용110/32.6 방릉110.7/32.1 강릉112.2/30.4 남군112.3/30.4 장판111.8/30.8 이릉111.3/30.7 공안112.2/30 강하114.3/30.6 적벽113.6/29.9 무릉111.7/29 장사113/28.2 영릉111.6/26.4 계양113/25.8 시상115.9/29.7 남향111.5/33.1 강진112.4/30.3',
  '양주(揚)':'수춘116.8/32.6 여강116.6/31.3 합비117.3/31.9 환성116.6/30.6 유수118/31.4 횡강118.4/31.7 건업118.8/32.1 말릉118.8/31.8 오군120.6/31.3 회계120.6/30 곡아119.6/32.0 신정119.8/31.5 단양118.8/30.9 예장115.9/28.7 서현116.95/31.45 건안118.3/27.0 파양116.7/29 무창114.9/30.4',
  교주:'남해113.3/23.1 창오111.3/23.5 합포109.2/21.7 울림110.1/22.6 교지105.9/21.1 구진105.8/19.8 일남106.6/17.5'
}
const places = Object.entries(regions).flatMap(([province,items])=>items.split(' ').map(item=>{
  const [,name,lng,lat]=item.match(/^([가-힣]+)([\d.]+)\/([\d.]+)$/)
  return {name,province,x:(+lng-91)*77,y:(45-lat)*88}
}))
const cityId = name=>places.findIndex(a=>a.name===name)
const pairs = new Set()
const distanceXY = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
// Use the relative-neighbourhood graph plus local routes, so even the outlying
// western and southern cities can be reached. Separate labels after building roads.
places.forEach((a,i)=>{
  places.forEach((b,j)=>{
    if(j<=i)return
    const d = distanceXY(a,b)
    if(!places.some(c=>c!==a&&c!==b&&Math.max(distanceXY(a,c),distanceXY(b,c))<d*.89))pairs.add(i+':'+j)
  })
})
for(const path of ['탁현 중산 상산 계교 업성 백마 복양 진류 허창 완 신야 양양 장판 강릉 이릉 영안 강주 성도','계 탁현 역경 남피 평원 제남 북해','장안 동관 홍농 낙양 형양 관도 진류 양국 소패 서주 하비 광릉','성도 부성 재동 검각 가맹 양평관 한중 상용 양양','허창 여남 수춘 합비 건업 오군 회계','양양 강하 적벽 시상 건업','장안 진창 천수 농서 금성 무위 장액 주천 돈황','무릉 장사 계양 남해']){
  const route=path.split(' ').map(cityId)
  for(let k=1;k<route.length;k++)pairs.add([route[k-1],route[k]].sort((a,b)=>a-b).join(':'))
}
const routes = [...pairs].map(s=>s.split(':').map(Number))
const neighbors = i=>routes.filter(pair=>pair.includes(i)).map(([a,b])=>i===a?b:a)
// Keep labels around the Bohai and Yellow Sea bays inland as they repel each other.
const easternShore=[2291,2268,2200,2176,2073,2050,2048,2079,2158,2153,2172,2357,2302,2241,2234,2202,2183,2170,2231,2259,2270,2283,2297,2299,2338,2262,2314,2353,2375,2331,2261]
for(let pass=0;pass<180;pass++){
  for(const [i,a] of places.entries())for(let j=0;j<i;j++){
    const b=places[j],dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy*1.08)
    if(d>=99)continue
    const shift=(100-d)/(d||1)*.48
    a.x+=dx*shift; a.y+=dy*shift; b.x-=dx*shift; b.y-=dy*shift
  }
  for(const p of places){
    const k=(p.y-390)/30,j=Math.floor(k)
    if(j>=0&&j<easternShore.length-1&&p.x>1900)
      p.x=Math.min(p.x,easternShore[j]+(easternShore[j+1]-easternShore[j])*(k-j)-32)
  }
}
// Scenario meeting points for free officers, not a second army or a recruitment restriction.
const meetingPlaces={}
for(const line of [
  '탁현 유비 장비 노식','해현 관우','상산 조운','장사 황충','서량 마초 마대','융중 제갈량','여강 주유',
  '오군 손권 손책','진류 조조 전위','영천 순욱 순유 곽가','천수 강유','오원 여포','건업 육손','안문 장료',
  '초현 허저 하후돈 하후연 조인 조홍 조휴','동래 태사자','하내 사마의 사마사 사마소','동군 악진',
  '태산 우금','하동 서황','업성 조창 조비 조식 조예','허창 조진 유엽','동평 정욱','무위 가후','수춘 문앙',
  '농서 방덕','계교 장합','신야 등애','낙양 종회 동탁','진창 학소','태산 장패','여남 만총',
  '양양 방통 마량 마속','장판 위연','한중 법정 왕평','성도 장완 유선 동윤 비의','강릉 관평 주창',
  '이릉 관흥 장포','신야 서서','영안 이엄','강주 엄안','남군 요화','파서 장익 황권','서주 미축',
  '기곡 조통','남중 관색','장사 손견','강하 감녕 황조','공안 여몽','시상 노숙','합비 능통',
  '유수 주태','북평 정보','적벽 황개 한당','광릉 서성','여강 장흠','무창 정봉','강릉 반장',
  '하비 장소','건업 제갈근 제갈각 고옹','이릉 육항 손환','오군 주환 손정','회계 우번','곡아 태사향','수춘 여범',
  '남피 원소','수춘 원술','계 공손찬','거록 장각','광종 장보','하구 장량','양양 유표','성도 유장','한중 장로',
  '무위 마등','금성 한수','하비 고순','완 장수','백마 안량','연진 문추','계교 국의','복양 진궁','업성 전풍 저수',
  '탁현 간옹','북해 손건 공융','서주 미방 미부인 도겸 진등','장사 유봉','건업 손상향 보연사','장안 초선','융중 황월영',
  '여강 대교 소교','업성 견씨 변씨','건녕 축융부인','기성 왕이','소패 감부인','진류 채염','초현 하후씨 화타','공안 관은병','하비 여령기',
  '강하 유기','양양 사마휘','관도 허유','형양 서영','낙성 장임','남중 맹획','운남 올돌골','호로관 화웅','여남 기령','역경 공손범'
]){
  const [city,...names]=line.split(/\s+/)
  for(const name of names)meetingPlaces[name]=cityId(city)
}
function officerLocations(){
  const posts=new Map(Object.entries(state.governors||{}).map(([city,id])=>[id,+city]))
  const allied=new Set(state.allies),ready=new Set(state.deployed)
  return officerIds.map(id=>{
    const h=heroes[id],ours=allied.has(id),post=posts.get(id)
    const city=ours?(post??state.seat):meetingPlaces[defaults[id].name]
    const status=ours?[id===lead?'주인공':'',post!==undefined?'태수':'',ready.has(id)?'출전':'대기'].filter(Boolean).join(' · '):'미등용'
    return {id,city,status,ours,name:h.name}
  })
}
function findOfficers(city){
  const entries=officerLocations().filter(o=>city===undefined||o.city===city)
  let group='all'
  panel(city===undefined?'장수 위치':`${places[city].name} · 장수 ${entries.length}명`,`
    <p>${city===undefined?'':cityRule(city)+' · '}태수는 임지, 나머지 아군은 현재 성, 미등용 장수는 연고지에 표시합니다.</p>
    <input id="search" type="search" aria-label="장수 위치 검색" placeholder="이름 · 자 · 성 · 병종 검색">
    <div class="modes"><button data-group="all">전체 ${entries.length}</button><button data-group="ours">아군 ${entries.filter(o=>o.ours).length}</button><button data-group="free">미등용</button></div>
    <div class="officerList" id="foundOfficers"></div>`)
  const draw=()=>{
    const words=$('#search').value.trim().split(/\s+/)
    for(const b of document.querySelectorAll('[data-group]'))b.classList.toggle('on',b.dataset.group===group)
    const found=entries.filter(o=>(group==='all'||o.ours===(group==='ours'))&&words.every(word=>
      matchesOfficer(o.id,[word])||`${places[o.city].name} ${places[o.city].province} ${o.status}`.includes(word)))
    $('#foundOfficers').innerHTML=found.map(o=>`<button data-find="${o.id}">
      <img loading="lazy" alt=""><span>${o.name} · ${heroes[o.id].role}<small>${o.status} · ${places[o.city].province}</small></span>
      <b>${places[o.city].name} ›</b></button>`).join('')||'<p>해당 장수가 없습니다.</p>'
    for(const b of document.querySelectorAll('[data-find]')){
      const o=entries.find(v=>v.id===+b.dataset.find)
      b.querySelector('img').src=face(o.id)
      b.onclick=()=>{
        $('#panel').close()
        selected=o.city
        setZoom(Math.max(zoom,1),true)
        chooseCity(o.city,o)
      }
    }
  }
  $('#search').oninput=draw
  for(const b of document.querySelectorAll('[data-group]'))b.onclick=()=>{group=b.dataset.group;draw()}
  draw()
}
let zoom=1
function drawMap(){
  const atlas=$('#atlas')
  const people=places.map(()=>[])
  for(const o of officerLocations())people[o.city].push(o)
  $('#findOfficer').onclick=()=>findOfficers()
  const destination=storyDestination()
  const path=routes.map(([i,j])=>{
    const a=places[i],b=places[j]
    return `<path d="M${a.x} ${a.y} L${b.x} ${b.y}" class="${owned(i)||owned(j)?'front':''}"/>`
  }).join('')
  atlas.innerHTML=`<div id="mapbox"><div id="terrain">
    <svg viewBox="0 0 2800 2600" class="roads">${path}</svg>
    ${places.map((city,i)=>{
      const lord=cityLord(i),danger=raidTarget()===i,peace=lord&&!owned(i)&&truce(district[i])
      const residents=people[i],first=residents.find(o=>o.ours&&o.id!==lead)||residents[0]
      return `<button class="fort ${owned(i)?'ally':available(i)&&lord?'enemy':''}" data-node="${i}" style="left:${city.x}px;top:${city.y}px" aria-label="${city.name} ${cityRule(i)} ${i===destination?'제'+(state.chapter+1)+'화 목적지':owned(i)?'아군':available(i)?'진군 가능':'미접경'}">
      <i></i><span class="banner ${danger?'danger':owned(i)?'ours':peace?'peace':'capital'}">${danger?'急':owned(i)?'我':peace?'和':isCapital(i)?'帥':''}</span>
      ${i===destination?`<span class="storyFlag">제${state.chapter+1}화</span>`:''}
      ${first?`<span class="whoHere ${first.ours?'ours':''}">${first.name}${residents.length>1?' +'+(residents.length-1):''}</span>`:''}
      <b>${city.name}<span class="lord ${lord?'':'empty'}">${lord||'빈 성'}</span></b></button>`
    }).join('')}
    </div></div>`
  atlas.querySelectorAll('.fort').forEach(b=>b.onclick=()=>chooseCity(+b.dataset.node))
  // Native touch scrolling and mouse dragging share the same scroll position.
  let drag
  atlas.onpointerdown=e=>{
    if(e.pointerType==='mouse')drag=[e.clientX+atlas.scrollLeft,e.clientY+atlas.scrollTop,e.clientX,e.clientY]
  }
  atlas.onpointermove=e=>{
    if(!drag||!e.buttons)return
    if(Math.hypot(e.clientX-drag[2],e.clientY-drag[3])>5){
      atlas.setPointerCapture(e.pointerId)
      atlas.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)
    }
  }
  atlas.onpointerup=atlas.onpointercancel=()=>drag=null
  setZoom(zoom,true)
  chooseCity(selected)
}
function setZoom(n,center=false){
  const a=$('#atlas')
  const x=center?places[selected].x:(a.scrollLeft+a.clientWidth/2)/zoom
  const y=center?places[selected].y:(a.scrollTop+a.clientHeight/2)/zoom
  zoom=Math.min(1.55,Math.max(.42,n))
  $('#mapbox').style.cssText=`width:${2800*zoom}px;height:${2600*zoom}px`
  $('#terrain').style.transform=`scale(${zoom})`
  a.scrollTo(x*zoom-a.clientWidth/2,y*zoom-a.clientHeight/2)
}
function chooseCity(id,person){
  selected=id
  $('.fort.picked')?.classList.remove('picked')
  $(`[data-node="${id}"]`).classList.add('picked')
  const c=places[id],here=owned(id)
  const r=district[id],danger=raidTarget()===id
  const story=id===storyDestination()
  const residents=officerLocations().filter(o=>o.city===id)
  const names=residents.slice(0,2).map(o=>o.name).join('·')
  const status=story?storyObjective(currentArc()):here?danger?'적군 접근 · 다음 달 침공':`아군 · 성 등급 ${cityLevel(id)}`:
    state.realm?`${isCapital(id)?'본영 · ':''}${truce(r)?'휴전 중':!available(id)?'진군로 필요':isCapital(id)?'승리 시 주 전체 평정':garrisoned(id)?'공략 가능':'파견 가능'}`:
    available(id)?'접경 · 승전 시 금 '+earning():'인접 거점 확보 필요'
  $('#location').innerHTML=`<div><h3>${c.name} <small>${c.province}</small></h3>
    <strong class="cityRule">${cityRule(id)}</strong><p>${status}</p>
    ${residents.length?`<button id="cityOfficers">${person?person.name+' · '+person.status:names+(residents.length>2?' 외 '+(residents.length-2)+'명':'')} ›</button>`:''}</div>
    ${story?`<button class="primary" id="mapStory">제${state.chapter+1}화 시작</button>`:''}
    ${danger?'<button id="respond">수성</button>':here?'<button id="practice">훈련전</button>':state.realm&&available(id)&&!garrisoned(id)?'<button id="dispatch">파견</button>':''}
    ${story&&!available(id)?'':`<button id="cityAction" class="${story?'':'primary'}" ${available(id)?'':'disabled'}>${here?'입성':isCapital(id)?'결전':story?'일반 공략':'공략'}</button>`}`
  if(story)$('#mapStory').onclick=continueStory
  if($('#cityOfficers'))$('#cityOfficers').onclick=()=>findOfficers(id)
  if($('#cityAction'))$('#cityAction').onclick=()=>here?enterCity(id):prepare('conquest',id)
  if($('#practice'))$('#practice').onclick=()=>prepare('practice',id)
  if($('#respond'))$('#respond').onclick=()=>prepare('relief',id)
  if($('#dispatch'))$('#dispatch').onclick=()=>dispatch(id)
}
function directory(ours=false,front=false){
  const people=officerLocations()
  panel('거점 일람',`<input type="search" id="search" placeholder="성 · 지역 · 군주 · 태수 · 장수 검색" aria-label="성 검색">
    <div class="modes"><button id="allCities">전체 ${places.length}</button><button id="nearby">공략 가능</button><button id="mine">아군 ${state.owned.length}</button></div><div id="list"></div>`)
  let kind=ours?'mine':front?'nearby':'allCities'
  const draw=()=>{
    const q=$('#search').value.trim()
    document.querySelectorAll('#panel .modes button').forEach(b=>b.classList.toggle('on',b.id===kind))
    $('#list').innerHTML=places.map((c,i)=>{
      const lord=cityLord(i),governor=owned(i)&&heroes[state.governors?.[i]]
      const match=q&&people.find(o=>o.city===i&&o.name.includes(q))
      if(!match&&!`${c.name} ${c.province} ${cityRule(i)}`.includes(q)||kind==='nearby'&&(!available(i)||owned(i))||kind==='mine'&&!owned(i))return ''
      return `<button data-place="${i}">${c.name}<strong class="cityRule">${lord?'군주 '+lord:'빈 성'}</strong>${governor?`<small>태수 ${governor.name}</small>`:''}${match?`<small>${match.name} · ${match.status}</small>`:''}<small>${c.province} · ${owned(i)?'아군':isCapital(i)?'본영':available(i)?'접경':'미접경'}</small></button>`
    }).join('')||'<p>해당 거점이 없습니다.</p>'
    document.querySelectorAll('#list [data-place]').forEach(b=>b.onclick=()=>{
      $('#panel').close()
      const i=+b.dataset.place
      if(ours&&owned(i))enterCity(i)
      else showMap(i)
    })
  }
  $('#search').oninput=draw
  document.querySelectorAll('#panel .modes button').forEach(b=>b.onclick=()=>{kind=b.id;draw()})
  draw()
}
