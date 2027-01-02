const titles=['현덕','운장','익덕','자룡','한승','맹기','공명','공근','중모','백부','맹덕','문약','백약','봉선','백언','문원','중강','자의']
reinforcements.forEach((row,i)=>titles[firstNewOfficer+i]=row[6])
const face=id=>heroes[id]?.picture||art[id]
// Direction of the painted busts. Keep custom portraits in their original orientation.
const portraitFacesRight=new Set([0,1,4,5,7,11,13,14,15,18,20])
const castName=id=>heroes[id]?.name||npcNames[id]
const sceneNames={field:'전장',hall:'대전',inn:'주막',hut:'초당',street:'탁현 · 관아 앞',peach:'탁현 · 도원',army:'전선',court:'대청',valley:'산중',camp:'군영',gate:'관아 앞',town:'성문',village:'마을',market:'거리',ferry:'나루',war:'강 위',training:'교외',keep:'성곽'}
const speakerName=({0:place,1:id,3:actor,alias})=>alias||(id===null?sceneNames[place]||setNames[place]:place==='field'?actor.name:castName(id))
const profiles=[
  '현덕 · 탁현에서 짚신을 삼던 의병장. 푸른 전포와 쌍고검으로 군사들을 이끈다.',
  '운장 · 해현 출신. 상투 아래 푸른 건을 매고 대춧빛 얼굴에 긴 수염을 늘어뜨렸다. 그의 무기는 청룡언월도다.',
  '익덕 · 탁현의 호걸. 고리눈에 호랑이 수염, 천둥 같은 목소리로 이름났다. 흑마 위에서 장팔사모를 휘두른다.',
  '자룡 · 상산에서 온 백마의 장수. 은빛 투구와 갑옷을 입고 긴 창으로 적진을 헤친다.',
  '한승 · 백발의 명궁. 활시위가 울리면 멀리 있는 적장도 안심하지 못한다.',
  '맹기 · 서량의 기병을 이끄는 금마초. 백색 술이 달린 투구가 그의 표식이다.',
  '공명 · 융중에 은거하던 책사. 손에 든 백우선을 가볍게 움직여 진세를 바꾼다.',
  '공근 · 강동 수군의 지휘관. 붉은 전포를 두르고 바람을 읽는다.',
  '중모 · 형의 뒤를 이은 강동의 군주. 신하의 말을 먼저 듣고 칼을 뽑는다.',
  '백부 · 강동의 소패왕. 앞장서서 적진을 찌르는 젊은 기병장이다.',
  '맹덕 · 병법과 시를 함께 익힌 위의 군주. 금관과 자줏빛 망토를 걸치고 한 수 앞을 읽는다.',
  '문약 · 영천의 명사. 조조를 도와 허창에 조정을 세우고 군량과 인재를 모았다.',
  '백약 · 천수에서 태어나 촉에 귀순한 장수. 제갈량의 뜻을 이어 북벌에 나섰다.',
  '봉선 · 적토마를 타고 방천화극을 휘두르는 기수. 호로관 앞에서 연합군을 막았다.',
  '백언 · 강동의 유생 출신 지휘관. 이릉에서 긴 기다림 끝에 화공을 펼쳤다.',
  '문원 · 기습과 돌파에 능한 위의 장수. 합비에서 소수의 결사대로 손권군을 흔들었다.',
  '중강 · 맨손으로 소의 꼬리를 끌었다는 장사. 호치라 불리며 조조의 곁을 지켰다.',
  '자의 · 동래 출신 명궁. 북해의 포위를 뚫고 구원을 청했고, 뒤에 손책과 뜻을 함께했다.'
]
function officerBook(ids){
  const list=[...new Set(ids)].filter(i=>heroes[i])
  panel('등장 장수',`<div class="modes"><button id="brushed">채색 인물</button><button id="sculpted">3D 인물</button></div>`+list.map(i=>`<div class="brief officer"><img data-face="${i}" alt=""><div><b>${castName(i)}　${titles[i]}</b>
    <p>${profiles[i]||`${heroes[i].role} · ${classes[heroes[i].role].desc}`}</p></div></div>
    ${i===2?'<figure class="archive"><img src="assets/changban.webp" alt="장판교에서 흑마를 탄 장비"><figcaption>장판교의 장비 · 쓰키오카 요시토시, 1884년경 · LACMA</figcaption></figure>':''}`).join(''))
  document.querySelectorAll('[data-face]').forEach(el=>el.src=face(+el.dataset.face))
  $('#brushed').classList.toggle('on',stage3D.illustrated)
  $('#sculpted').classList.toggle('on',!stage3D.illustrated)
  for(const key of ['brushed','sculpted'])$('#'+key).onclick=()=>{
    stage3D.style(key==='brushed')
    $('#panel').close()
  }
}
const oath=[
  ['street',0,'「황건의 무리를 막을 의병을 구함. 뜻이 있는 자는 성문 앞에 이름을 적으라.」',[[0,40,88,-7,95],[19,73,81,85,84]],'read'],
  ['street',19,'그 방이 붙은 지 사흘이오. 종이는 벌써 해졌는데, 밑에 적힌 이름은 하나도 없구려.',[[0,42,89],[19,61,84]]],
  ['street',0,'성 밖엔 노인과 아이들뿐인데…… 저 많은 사람을 누가 지켜 준단 말인가.',[[0,42,89],[19,111,80]]],
  ['street',2,'여보시오! 한숨으로 도적을 쫓을 수 있다면 내 술집에서 천 명은 모아 주리다!',[[0,42,89],[2,62,89,109,91]]],
  ['street',0,'탁현의 유비라 합니다. 앞장서고는 싶으나 제게 있는 것이라곤 팔고 남은 짚신뿐이오.',[[0,46,89],[2,60,89]]],
  ['street',2,'내 이름은 장비요. 말과 쇠는 내가 댈 테니, 그 짚신은 멀리 걸어갈 병사들에게 주시오.',null,'bow'],
  ['street',1,'잠깐. 그 짚신, 내 발에 맞는 것도 한 켤레 있겠소?',[[1,36,92,-10,87],[0,49,89],[2,63,89]]],
  ['street',1,'해현에서 온 관우라 하오. 오는 길에 불탄 마을을 세 곳이나 지나쳤소. 오늘은 더 걷더라도 그저 지나치진 않겠소.',[[1,42,92],[0,52,88],[2,65,92]],'bow'],
  ['street',2,'허, 오늘은 술독을 열 날이군! 두 분, 우리 집 뒤뜰로 갑시다. 마침 꽃도 피었소.'],
  ['street',null,'장비가 앞장서 골목으로 접어들었다. 방 아래 빈 종이에는 나란히 세 이름이 남았다.',[[1,111,85],[0,128,83],[2,145,81]],'exit'],
  ['peach',null,'중평 원년, 봄. 복사꽃이 잔에 떨어졌다. 세 사람은 술상을 가운데 두고 저마다 지키고 싶은 이의 이름을 말했다.',[[1,29,92,-10,95],[0,50,73,35,76],[2,71,92,110,95]]],
  ['peach',0,'이 잔을 나누면 남의 고향이 불타는 일도 내 집이 타는 일로 여기겠소. 두 분, 내 형제가 되어 주시겠소?',null,'bow'],
  ['peach',1,'형님이 가시는 길에 제 칼이 먼저 서겠습니다.',[[1,32,92],[0,50,73],[2,68,92]],'bow'],
  ['peach',2,'그럼 난 맨 뒤에 서겠소. 한 사람도 뒤에 남지 않게 말이오!',null,'bow'],
  ['town',20,'성 동쪽에 누런 깃발입니다! 아직 마을 사람들이 다 건너오지 못했습니다!',[[0,38,86,32,82],[1,15,92,9,88],[2,60,91,48,85],[20,85,88,113,76]],'run'],
  ['town',0,'익덕아, 방금 한 말을 벌써 지켜야겠구나. 자, 성문을 열어라!',[[0,40,86],[1,17,92],[2,63,91],[20,86,88]]],
  ['town',null,'성루 위의 북이 세 번 울렸다. 장비가 창을 치켜들자, 짚신을 신은 의병들이 그 뒤를 따랐다.',[[0,50,70],[1,50,70],[2,50,70],[20,50,70]],'march']
]
const interludes={
  광종:[[0,'호송 수레를 세우시오! 저 안에 계신 분은 내 스승이오.'],[1,'형님, 쇠사슬을 자르는 데는 한 칼이면 됩니다.'],[0,'……아니다. 선생께서 외면하시는 뜻을 알겠다. 성 아래 사람들이 먼저다.']],
  호로관:[[2,'저 녀석이 벌써 몇 번째냐! 내 말 가져오너라.'],[1,'혼자 가면 저 긴 창에 먼저 닿는다. 내가 옆을 맡으마.'],[0,'둘만 보낼 듯싶으냐. 오늘은 내가 고삐를 잡겠다.']],
  평원:[[19,'벼슬아치가 새로 오셨다길래 왔습니다. 이번에는 세금을 얼마나 더 내야 합니까?'],[0,'오히려 어르신께서 적어 주셔야겠습니다. 봄에 뿌릴 종자가 얼마나 모자랍니까?']],
  북해:[[17,'공융 어른이 그 많은 군웅 중에서도 먼저 그대에게 가라 하셨소.'],[0,'북해에서 내 이름을 안단 말이오? 운장, 내 말도 함께 내오너라.']],
  서주:[[1,'우리가 서주에 발을 들이면 조조에게는 적이 하나 더 생기는 겁니다.'],[0,'그래도 이쪽 강가에서 부르는 소리를 못 들은 체할 수는 없지.']],
  소패:[[2,'형님, 제가 성을 잃었습니다. 벌을 내리십시오.'],[0,'그 칼로 아직 할 일이 많다. 우선 저 아이가 오를 수레부터 끌어다오.']],
  장판:[[3,'흰 천을 두른 수레가 행렬에 없습니다. 제가 돌아가겠습니다.'],[2,'자룡! 네가 돌아올 때까지 이 다리는 내가 맡으마.'],[0,'나는 강가에서 배를 모으겠다. 반드시 함께 건너야 한다.']],
  적벽:[[7,'불을 붙이고 나면 아군도 돌아갈 길이 없을 수 있소.'],[6,'돌아갈 길은 강물에 있지 않습니다. 저 깃발이 움직이면 배를 띄우십시오.']],
  성도:[[0,'내일 성문이 열리면 제일 먼저 무엇을 해야 하겠소?'],[6,'먼저 군사를 문밖에 세워 두십시오. 새 주인을 약탈로 기억하게 할 수는 없습니다.']],
  이릉:[[0,'두 자리를 비워 두었더니 회의가 이렇게 조용하구나.'],[20,'동쪽 숲에 불이 붙었습니다. 바람이 이쪽으로 붑니다!']],
  관도:[[10,'남은 곡식이 며칠 치인가? 돌려 말할 것 없다.'],[11,'우리가 버틸 날보다 원소가 곡식을 잃고 버틸 날이 짧습니다. 오소를 치십시오.']],
  오장원:[[12,'승상, 바람이 찹니다. 지도를 거두겠습니다.'],[6,'아니, 강유. 저 산 너머의 길을 네가 짚어 보아라. 이제부터는 네가 알려 주어야 한다.']]
}
const encounters={
  3:[[3,'진 앞에 버린 깃발부터 주워 오겠습니다.'],[0,'그 깃발을 든다고 흩어진 병사가 모두 돌아오겠소?'],[3,'모두가 아니어도 좋습니다. 길 잃은 한 사람이 돌아올 곳은 있어야지요.']],
  4:[[0,'노장께서 쏘신 세 발 중 마지막 한 발만 과녁을 벗어났소.'],[4,'한 발은 그 뒤에서 뛰어 나온 아이를 피한 겁니다.'],[0,'내게 필요한 사람은 바로 그 한 발을 거둘 줄 아는 사람이오.']],
  5:[[20,'서량에서 가장 빠른 말을 끌고 왔습니다.'],[5,'다리 저는 저 녀석부터 물을 먹여라. 내 아버지의 편지를 가져온 말이다.'],[20,'봉인을 뜯지 않으십니까?'],[5,'봉투에 묻은 피부터 씻고 싶구나.']],
  6:[[0,'오늘도 주무시고 계셨다면 내일 다시 올 생각이었습니다.'],[6,'이 작은 집을 찾는 일보다 어려운 길이 기다립니다. 형주와 익주를 얻기 전까지 어찌 견디시겠습니까?'],[0,'그 길을 몰라 세 번을 찾아왔습니다. 이제는 선생과 함께 걷고 싶습니다.']],
  7:[[9,'공근, 저 강 너머로 먼저 건너가는 사람이 오늘 술값을 내자꾸나.'],[7,'그렇다면 난 늦게 건너겠네. 자네가 데려갈 배까지 챙겨야 하니 말일세.'],[9,'배까지 가져왔다고? 역시 내 사람 보는 눈이 틀리지 않았군!']],
  8:[[8,'형님의 칼이 내 손에는 너무 무겁소.'],[7,'그 칼로 직접 싸우셨던 분입니다. 주군께서는 그 칼을 쥘 사람을 고르시면 됩니다.'],[8,'그럼 첫 번째는 공근이오. 강하로 가 주시오.']],
  9:[[9,'부친이 남긴 옥새는 원술의 손에 넘겼네. 돌아갈 곳이 없어졌어.'],[7,'그러면 자네가 돌아올 곳을 만들면 되지. 저 강 남쪽에는 아직 우리를 기억하는 사람들이 있네.']],
  10:[[10,'그대는 이름을 적지 않고 망치만 내려놓는구나.'],[20,'성 안에 대장장이가 저 하나입니다. 제가 나가면 내일 싸울 사람들의 칼은 누가 벼립니까?'],[10,'좋다. 그대의 대장간을 우리 군의 첫 진영으로 삼겠다.']],
  11:[[10,'원소의 창고는 가득 찼다는데 왜 하필 이곳으로 왔소?'],[11,'그곳에서는 곡식을 쌓을 자리만 묻습니다. 여기서는 그 곡식을 먹을 사람부터 물으시더군요.'],[10,'그럼 열흘 치 양식을 들고 한 달을 버틸 방법을 함께 찾아봅시다.']],
  12:[[12,'저는 어제까지 위의 녹을 먹었습니다. 어찌 첫날부터 제게 지도를 맡기십니까?'],[6,'여기 개울 하나가 빠져 있네. 자네가 나고 자란 땅이지 않은가.'],[12,'……이 물은 여름에도 마르지 않습니다. 군사들을 이쪽으로 보내십시오.']]
}
const autoMoveSpeed=1.35
const storyRevision=8
let autoDialogue=false
try{autoDialogue=localStorage.getItem('dowon.autoScene')==='on'}catch{}
function playScene(heading,lines,done,step){
  const stage=$('#stage'),cast=$('#cast'),speech=$('#speech')
  const serial=Number.isInteger(step)
  stopScene?.()
  leaveCity()
  stage.hidden=false
  stage3D.start(stage)
  $('#sceneTools .openMenu').hidden=!serial
  for(const el of $('#game').children)if(el!==stage)el.inert=true
  cast.replaceChildren()
  const preview=step==='preview',autoButton=$('#autoScene')
  // Replaying a chapter keeps the answers already given.
  const picks=serial&&(state.scene?.picks||state.picked?.chapter===state.chapter&&state.picked.picks)||{}
  let idx=serial?step-1:-1,waiting=false,previous='',closed=false,motion=[],autoFrame,auto=preview||autoDialogue
  showFunds($('#funds'))
  function showAuto(){
    autoButton.setAttribute('aria-pressed',String(auto))
    autoButton.innerHTML=toolIcon(auto?'pause':'play')+`<span>${auto?'정지':'자동'}</span>`
    speech.classList.toggle('playing',auto)
    for(const a of motion)a.playbackRate=auto?autoMoveSpeed:1
  }
  showAuto()
  autoButton.onclick=e=>{
    e.stopPropagation()
    auto=!auto
    if(!preview){
      autoDialogue=auto
      try{localStorage.setItem('dowon.autoScene',auto?'on':'off')}catch{}
    }
    showAuto()
    cancelAnimationFrame(autoFrame)
    if(auto&&!waiting&&!speech.classList.contains('quiet'))schedule(900)
  }
  // Only count time while the player can see the line. Keep a single clock
  // for the progress bar and advancement, including after a manual tap.
  let lastRead
  function resetClock(){lastRead=performance.now()}
  document.addEventListener('visibilitychange',resetClock)
  function schedule(duration=Math.max(1650,lines[idx][2].length*60)){
    if(!auto||closed||waiting)return
    let elapsed=0
    resetClock()
    speech.style.setProperty('--progress',0)
    function tick(now){
      if(!auto||closed)return
      if(!document.hidden&&!$('dialog[open]'))elapsed+=Math.max(0,now-lastRead)
      lastRead=now
      if(elapsed>=duration)return next()
      speech.style.setProperty('--progress',elapsed/duration)
      autoFrame=requestAnimationFrame(tick)
    }
    autoFrame=requestAnimationFrame(tick)
  }
  $('#sceneHeroes').onclick=()=>officerBook([...[...cast.children].map(el=>+el.dataset.actor),...lines.map(l=>l[1]).filter(n=>n!==null),lead])
  $('#sceneLog').onclick=()=>panel('대화록',lines.slice(0,idx+1).map((line,i)=>`<h4>${speakerName(line)}</h4><p>${line[2]}</p>${picks[i]===undefined?'':`<p class="answer">› ${line.choice[picks[i]].label}</p><p>${line.choice[picks[i]].reply}</p>`}`).join(''))
  $('#advanceScene').onclick=e=>{e.stopPropagation();next()}
  function close(finish=true){
    if(closed)return
    closed=true
    cancelAnimationFrame(autoFrame)
    stopScene=null
    weather.stop()
    stage3D.stop()
    if(previous==='field')fieldSpeaker(null)
    for(const el of $('#game').children)el.inert=false
    stage.hidden=true
    stage.onclick=null
    document.removeEventListener('keydown',key)
    document.removeEventListener('visibilitychange',resetClock)
    cast.replaceChildren()
    speech.replaceChildren()
    if(finish){
      if(serial){
        delete state.scene
        state.picked={chapter:state.chapter,picks}
        store()
      }
      done()
      if(!$('#inside').hidden&&!$('#game').hidden&&!stopScene)stage3D.start($('.cityart'))
    }
  }
  stopScene=()=>close(false)
  async function next(){
    cancelAnimationFrame(autoFrame)
    if(motion.length){
      motion.forEach(a=>a.finish())
      return
    }
    if(waiting)return
    idx++
    if(idx>=lines.length)return close()
    const [place,id,text,actors,action]=lines[idx]
    const intro=lines[0]===oath[0]
    const end=idx===lines.length-1
    $('#advanceScene').innerHTML=end&&serial&&mode==='history'?toolIcon('flag')+'<span>군의</span>':toolIcon('next')+`<span>${end?'계속':'진행'}</span>`
    if(serial){
      state.scene={step:idx,rev:storyRevision,picks}
      store()
    }
    speech.classList.add('quiet')
    if(previous==='field'&&place!=='field')fieldSpeaker(null)
    if(place==='field'){
      weather.stop()
      stage.dataset.set='field'
      stage.dataset.tilt='false'
      $('#scene').replaceChildren()
      fieldSpeaker(actors)
      previous=place
    }else if(place!==previous){
      const set=chooseSet(lines,idx,intro)
      stage.dataset.set=set.startsWith('iso-')?set:'iso-'+set
      stage.dataset.room=String(indoorSets.has(set))
      stage.dataset.tilt=String(tilted(set))
      $('#scene').innerHTML=`<img src="${setImage(set)}" alt="">`
      weather.start(set)
      if(intro&&place==='town')$('#scene').insertAdjacentHTML('beforeend',
        '<img class="gateLeaf" src="assets/iso-shut.webp" alt=""><img class="gateLeaf" src="assets/iso-shut.webp" alt="">')
      if(stage.dataset.set==='iso-peach')$('#scene').insertAdjacentHTML('beforeend',Array.from({length:19},(_,i)=>`<i style="left:${i*5}%;animation-delay:-${i*1.7}s"></i>`).join(''))
      cast.replaceChildren()
      previous=place
    }
    $('#scenePlace').textContent=place==='field'?places[selected].name+' 전장':portOpen?towns[portOpen].city:place==='peach'&&!intro?'후원':sceneNames[place]||setNames[place]
    gauge($('#sceneGauge'),(idx+1)/lines.length)
    $('#caption').textContent=heading
    let marks=actors
    // Lines without blocking inherit the last positions, even after loading a slot.
    for(let k=idx-1;!marks&&k>=0&&lines[k][0]===place;k--)marks=lines[k][3]
    if(!marks&&id!==null)marks=[[id,56,86]]
    const instant=idx===step&&step>0||matchMedia('(prefers-reduced-motion: reduce)').matches
    const arrival=place==='field'?null:action==='march'?marchOut(cast,motion,instant||!cast.children.length):
      stageActors(cast,marks||[],id,action,motion,instant,place,intro,lines[idx].names)
    if(auto)for(const a of motion)a.playbackRate=autoMoveSpeed
    await arrival
    if(closed)return
    motion=[]
    stage3D.refresh()
    speech.className=id!==null&&cast.querySelector(`[data-actor="${id}"]`)?.classList.contains('faceLeft')?'right':id===null?'tale':''
    speech.classList.toggle('playing',auto)
    const debut=intro&&idx===3
    speech.innerHTML=`${id!==null?'<img alt="">':''}<div class="word">
      ${id===null?'':`<strong>${speakerName(lines[idx])} <small>${lines[idx].alias?'':titles[id]||''}${debut?' · 탁현의 호걸':''}</small></strong>`}
      <div class="bubble"><p>${text}</p><button id="readOn" aria-label="${idx===lines.length-1?'계속':'다음'}">▼</button></div></div>`
    if(id!==null){
      const image=speech.querySelector('img')
      image.src=face(id)
      if(!heroes[id]?.picture&&portraitFacesRight.has(id)===speech.classList.contains('right'))image.classList.add('mirror')
      if(heroes[id])image.onclick=e=>{e.stopPropagation();officerBook([id])}
    }
    if(lines[idx].choice)decide()
    else schedule()
  }
  // Decisions wait for the player, apply once, and are saved with the scene.
  function decide(){
    const {choice}=lines[idx]
    const answer=()=>{
      const {reply}=choice[picks[idx]],[,name,words]=reply.match(/^([^:]{1,9}): ([\s\S]+)$/)||[,null,reply]
      const [who,alias]=name?speakerId(name):[null]
      const image=speech.querySelector('img')
      if(image&&who!==null){image.src=face(who);image.onclick=heroes[who]?e=>{e.stopPropagation();officerBook([who])}:null}
      const title=speech.querySelector('strong')
      if(title)title.textContent=alias||(who===null?'':castName(who))
      speech.querySelector('p').innerHTML=words
      speech.querySelector('.replies')?.remove()
      for(const el of cast.children)el.classList.toggle('speaking',+el.dataset.actor===who)
      $('#readOn').hidden=false
      waiting=false
      schedule(Math.max(1650,words.length*60))
    }
    if(picks[idx]!==undefined)return answer()
    waiting=true
    $('#readOn').hidden=true
    speech.insertAdjacentHTML('beforeend',`<div class="replies"><img src="${face(lead)}" alt=""><div class="bubble">${choice.map((c,i)=>`<button data-choice="${i}">${i+1}. ${c.label}</button>`).join('')}</div></div>`)
    for(const b of speech.querySelectorAll('[data-choice]'))b.onclick=e=>{
      e.stopPropagation()
      if(picks[idx]!==undefined)return
      picks[idx]=+b.dataset.choice
      if(serial)state.scene={step:idx,rev:storyRevision,picks}
      const notes=applyEffect(choice[picks[idx]].effect||'')
      store()
      showFunds($('#funds'))
      if(notes)toast(notes)
      tone(620)
      answer()
    }
  }
  // Skipping still stops at decisions that have not been made.
  function skip(){
    if(waiting)return toast('답을 고르면 계속 건너뛸 수 있습니다.')
    // Actors may still be walking to their marks for the next decision.
    if(lines[idx]?.choice&&picks[idx]===undefined)return motion.forEach(a=>a.finish())
    const ahead=lines.findIndex((line,i)=>i>idx&&line.choice&&picks[i]===undefined)
    if(ahead<0)return close()
    motion.forEach(a=>a.finish())
    motion=[]
    idx=ahead-1
    next()
  }
  function key(e){
    if($('dialog[open]')||e.target.closest?.('#stageBar,.replies')||e.repeat||![' ','Enter','ArrowRight'].includes(e.key))return
    e.preventDefault()
    next()
  }
  document.addEventListener('keydown',key)
  stage.onclick=e=>{
    if(e.target.closest('#skip'))skip()
    else if(!e.target.closest('#stageBar,.replies'))next()
  }
  next()
}
async function marchOut(cast,motion,instant){
  const doors=document.querySelectorAll('.gateLeaf')
  if(!instant){
    doors.forEach((el,i)=>motion.push(el.animate([
        {clipPath:getComputedStyle(el).clipPath},
      {clipPath:i?'inset(0% 55% 0% 45%)':'inset(0% 77% 0% 23%)'}
    ],{duration:850,easing:'ease-in-out',fill:'forwards'})))
    const party=[0,1,2,20].map(id=>cast.querySelector(`[data-actor="${id}"]`))
    for(let i=0;i<6;i++){
      const recruit=makeActor(20)
      recruit.className='militia'
      recruit.dataset.phase=i*.16
      recruit.style.left=(i%2?52:45)+'%'
      recruit.style.top='108%'
      cast.append(recruit)
      party.push(recruit)
    }
    party.forEach((el,i)=>{
      el.classList.add('marcher')
      el.classList.toggle('faceLeft',parseFloat(el.style.left)>50)
      const lane=i<4?0:i%2?1.6:-1.6
      const approach=[[44,58],[38,60],[51,55],[56,54]][i]||[47+lane,74]
      const {frames,duration}=trail(el,[[parseFloat(el.style.left),parseFloat(el.style.top)],approach,[41+lane,49],[36+lane,39],[32.5+lane,32.5]],{pace:i<4?2.5:1.9,longest:9,finish:false})
      frames.forEach((f,k)=>{
        const deep=Math.max(0,Math.min(1,(58-parseFloat(f.top))/25))
        f.transform=`translate(-50%,-100%) scale(${1-.19*deep})`
        f.opacity=Math.max(0,Math.min(1,(frames.length-1-k)/(frames.length*.12)))
      })
      motion.push(el.animate(frames,{duration,delay:i<4?500+i*620:2700+Math.floor(i/2)*620,fill:'forwards'}))
    })
    await Promise.all(motion.map(a=>a.finished))
  }
  doors.forEach(el=>el.remove())
  cast.replaceChildren()
}
// All marks and waypoints are percentages of the uncropped background, at ground level.
// Seen from above, the company stands in two files that face each other across the slant of the floor.
function slantMarks(marks){
  const set=$('#stage').dataset.set.replace('iso-',''),[cx,cy]=slantCentre[set]||[50,56],U=[4.96,-4.9],V=[4.16,5.84]
  const here=marks.filter(m=>m[1]<=100).sort((a,b)=>a[1]-b[1]),gone=marks.filter(m=>m[1]>100).map(([who])=>[who,112,14])
  let left=here.filter(m=>m[1]<50),right=here.filter(m=>m[1]>=50)
  if(here.length===1)return [[here[0][0],cx,cy],...gone]
  if(!left.length||!right.length||Math.abs(left.length-right.length)>2){const n=Math.ceil(here.length/2);left=here.slice(0,n);right=here.slice(n)}
  const gap=here.length>5?1.02:1.25,file=(list,s)=>list.map(([who],i)=>{const v=(i-(list.length-1)/2)*gap;return [who,+(cx+s*1.35*U[0]+v*V[0]).toFixed(1),+(cy+s*1.35*U[1]+v*V[1]).toFixed(1)]})
  return [...file(left,-1),...file(right,1),...gone]
}
function groundMark([who,x,y],place,intro){
  const set=$('#stage').dataset.set
  if(x>100)return [who,x,64]
  if(place==='peach'&&who<3&&intro)return [who,who===0?49:who===1?35:64,who===0?64:56]
  if(intro&&place==='town')return [who,...({0:[44,62],1:[30,69],2:[58,55],20:[72,48]})[who]]
  if(place==='street'&&intro){
    if(who===2)return [who,Math.max(64,x),54]
    if(who===1)return [who,32,69]
    if(who===0)return [who,Math.max(41,x),x<48?63:61]
    return [who,Math.min(70,x),54]
  }
  x=Math.min(72,Math.max(29,x))
  if(slantSets.has(set))return [who,x,Math.round(68-(x-29)*.42)]
  return [who,x,Math.min(63,y-8)]
}
async function stageActors(cast,marks,id,action,motion,instant,place,intro,names={}){
  const tilt=$('#stage').dataset.tilt==='true'
  marks=tilt?slantMarks(marks):marks.map(mark=>groundMark(mark,place,intro))
  for(const el of [...cast.children]){
    if(!marks.some(([i])=>i===+el.dataset.actor))el.remove()
  }
  for(const [who,x,y] of marks){
    const set=$('#stage').dataset.set,room=$('#stage').dataset.room==='true'
    const mounted=place==='army'&&!room||set==='iso-town'&&place==='town'&&who!==19||intro&&place==='street'&&who===2
    let el=cast.querySelector(`[data-actor="${who}"]`)
    const route=[]
    if(!el){
      el=makeActor(who,mounted)
      cast.append(el)
      const [west,east]=wings(cast)
      if(set==='iso-town'){
        // Enter between the foreground rocks and stone railing, then fan out.
        const lane=x<39?43:x<52?46:x<66?50:54
        route.push([lane,104],[lane,78])
        if(x>52)route.push([x-5,66])
      }else if(intro&&set==='iso-street')x<53?route.push([west,71],[25,69]):route.push([east,57],[84,54])
      else if(intro&&set==='iso-peach')x<53?route.push([west,70],[26,69]):route.push([east,63],[81,63])
      else if(tilt)route.push(x<50?[west,Math.min(104,y+(x-west)*.988)]:[east,Math.max(4,y-(east-x)*.988)])
      else route.push(x<50?[west,Math.min(66,y+3)]:[east,Math.min(66,y+3)])
    }else{
      route.push([parseFloat(el.style.left),parseFloat(el.style.top)])
      if(!tilt&&x>100&&route[0][0]<100)route.push([79,63])
      if(!tilt&&place==='army'&&(route[0][0]-50)*(x-50)<0)route.push([50,x>50?51:64])
    }
    el.querySelector('b').textContent=names[who]||castName(who)
    const [[from,start]]=route
    el.style.left=x+'%'
    el.style.top=y+'%'
    el.style.zIndex=y
    el.style.setProperty('--depth',tilt?1:slantSets.has(set)?Math.min(1.08,.98+(y-55)*.005):Math.min(1.12,.96+(y-55)*.014))
    el.classList.remove('speaking','bow')
    delete el.dataset.yaw
    delete el.dataset.look
    delete el.dataset.sidle
    if(instant||(from===x&&start===y))continue
    route.push([x,y])
    const gaits=mounted?{pace:action==='run'?5.4:3.1,longest:3.4,top:5.8}:{pace:action==='run'?3:1.8,longest:3.3,top:3.1}
    const {frames,duration,length}=trail(el,route,gaits)
    // A step or two is taken without turning away from the company.
    if(length<(mounted?2:1.1))el.dataset.sidle=''
    else el.classList.toggle('faceLeft',x<from)
    el.classList.add('moving')
    const travel=el.animate(frames,{duration})
    travel.onfinish=()=>el.classList.remove('moving')
    motion.push(travel)
  }
  await Promise.all(motion.map(a=>a.finished))
  const speaker=marks.find(([who])=>who===id)
  for(const el of cast.children){
    const who=+el.dataset.actor,x=parseFloat(el.style.left)
    const listener=marks.find(m=>m[0]!==who&&m[1]<100)
    const target=who===id||!speaker?marks.find(m=>m[0]===lead&&who!==lead&&m[1]<100)||listener:speaker
    el.classList.remove('moving')
    delete el.dataset.sidle
    const reading=who===id&&action==='read'
    el.classList.toggle('faceLeft',reading||(target?target[1]<x:x>50))
    if(target&&!reading)el.dataset.look=target[0]
    if(reading)el.dataset.yaw='1.65'
    el.classList.toggle('speaking',who===id)
    if(who===id&&action==='bow')el.classList.add('bow')
  }
}
function chapterPassage(saved=true){
  const {note,joined,strategy}=state.chapterReport
  const arcs=storyNow().arcs,previous=arcs[state.chapter-1],next=currentArc()
  const enough=state.rice>=60
  const hook=lead===0&&!state.tale&&!sagaOf(next)?liuBeiJourney[next.place]||next.crisis:next.crisis
  function leave(depart){
    delete state.chapterReport
    if(!depart)return enterCity(state.seat)
    showMap(state.seat)
    continueStory()
  }
  notice(`제${state.chapter}화 승리 · ${previous.place}`,`<div class="passage">
      <p class="spoils">${note} · ${strategyBonus(strategy)}</p>
      ${[].concat(joined??[]).length?`<div class="joined">${[].concat(joined).map(i=>`<figure><img src="${face(i)}" alt=""><figcaption>${heroes[i].name}</figcaption></figure>`).join('')}<b>새로 합류 · 출전 부대에 배치했습니다</b></div>`:''}
      <div class="journey" role="img" aria-label="${previous.place}에서 ${next.place}까지 진군">
        <span>${previous.place}</span><span>${next.place}</span>
        <svg viewBox="0 0 240 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 44 C68 44 50 9 120 21 S192 42 240 9"/>
          <path d="M0 44 C68 44 50 9 120 21 S192 42 240 9"/>
        </svg>
        <img src="assets/unit-h${castId(lead)}.webp" onerror="this.onerror=null;this.src='assets/unit-${castId(lead)}.webp'" alt="">
      </div>
      <small>${state.tale?taleLabel(state):heroes[lead].name+'전'}${state.tale||!actAt(lead,state.chapter)?'':`　제${actAt(lead,state.chapter).n}부 ${actAt(lead,state.chapter).title}`}　${state.chapter+1} / ${arcs.length}화　·　${next.year}년</small>
      <h4>제${state.chapter+1}화　${next.title}</h4>
      <p>${hook}</p>
      <div class="nextGoal">${next.place} · ${storyObjective(next)}</div>
      ${enough?`<button id="depart" class="primary full">제${state.chapter+1}화 시작 · ${next.place} 출진　›</button>`:'<p>군량 60이 필요합니다. 성에서 군량을 매입하거나 다음 달로 진행하세요.</p>'}
      ${saved?'':'<p>기기에 저장하지 못했습니다.</p>'}
    </div>`,`${previous.place}에서 정비`,()=>leave(false),true)
  $('#notice').scrollTop=0
  if(enough)$('#depart').onclick=()=>{
    $('#notice').close()
    leave(true)
  }
}
function continueStory(step=0){
  if(state.realm)return warCouncil()
  if(!currentArc())return finale('story')
  if(!Number.isInteger(step))step=0
  const film=taleFilm(step)
  if(film)return playTale(film.part,film.text,()=>continueStory())
  const a=currentArc(),h=storyNow(),other=h.team[0],script=sagaOf(a)
  if(state.heard===state.chapter&&!state.scene)return council(a)
  // Scenes saved by an older script restart from their first line.
  if(state.scene&&state.scene.rev!==storyRevision){step=0;delete state.scene}
  const where=['적벽','유수'].includes(a.place)?'war':a.task==='방어'?'town':a.task==='돌파'?'ferry':'army'
  const bg=a.place==='적벽'?'camp':a.year<196?'gate':'court'
  const actors=[[lead,40,65],[other,64,65]]
  const heading=`${a.year}년 · 제${state.chapter+1}화　${a.title}`
  const lines=[],act=state.tale?null:actAt(lead,state.chapter)
  if(act?.starts)lines.push(['valley',null,`제${act.n}부 · ${act.title}`])
  if(state.chapter===0&&lead<3&&!state.tale)lines.push(...oath)
  else if(script?.before){
    if(state.chapter===0&&!state.tale)lines.push(['valley',null,h.opening])
    lines.push(...parseScript(script.before,bg))
  }else{
    if(state.chapter===0)lines.push(['valley',null,h.opening])
    lines.push([where,null,a.crisis])
    const uniqueDialogue=state.chapter===0?encounters[lead]:interludes[a.place]
    if(uniqueDialogue){
      const people=[...new Set(uniqueDialogue.map(a=>a[0]))]
      uniqueDialogue.forEach(([id,t],i)=>lines.push([bg,id,t,people.map((n,k)=>[n,people.length===3?24+26*k:34+32*k+(i&&n===id?(k?-8:8):0),64]),i===1?'bow':'']))
    }else {
      const detail=a.task==='방어'?'북쪽 망루에서 횃불이 셋 올랐습니다. 적이 물러날 때까지 우리가 버텨야 합니다.':
        a.task==='돌파'?'길 끝에 아군의 깃발이 보입니다. 제가 앞을 열 테니 깃발까지 달리십시오.':'정찰병이 대장의 기치를 찾아냈습니다. 지휘부만 무너뜨리면 됩니다.'
      lines.push([bg,other,`${a.foe}의 군사들이 보입니다. ${detail}`,actors])
      lines.push([bg,lead,`이곳이 ${a.place}인가. 대열의 끝까지 내 명을 전해 다오. 갈 때보다 돌아올 때 서로의 얼굴을 잘 살피라고.`,[[lead,50,64],[other,72,64]]])
    }
    lines.push([where,20,`${a.place}의 길잡이가 도착했습니다. 어느 쪽에 병력을 두시겠습니까?`,[[lead,42,64],[20,64,65]]])
  }
  lines.push(...councilLines(a))
  playScene(heading,lines,()=>{
    state.heard=state.chapter
    store()
    council(a)
  },step)
}
function freeCampaign(step=0){
  const companion=storyFor(lead).team[0]
  playScene(`가상 열전 · ${heroes[lead].name}의 깃발`,[
    ['keep',null,`${places[baseCity()].name}의 성루에 홀로 깃발이 올랐다. 제후들의 사자들은 떠나고, 탁자 위에는 누구의 인장도 찍히지 않은 지도가 남았다.`],
    ['court',companion,'어느 쪽에도 답을 보내지 않으셨군요. 동맹 없이 이 작은 성 하나로 어찌 버티실 생각입니까?',[[lead,36,60],[companion,63,60]]],
    ['court',lead,'천하를 나누자는 편지에는 한결같이 이 마을의 이름이 빠져 있더군. 그렇다면 우리가 직접 적으면 될 일이지.',[[lead,47,60],[companion,65,60]]],
    ['town',20,`정찰을 마쳤습니다. ${neighbors(baseCity()).slice(0,3).map(i=>places[i].name).join(' · ')} 방면으로 길이 열려 있습니다.`,[[lead,40,65],[20,68,64]]],
    ['town',companion,`먼저 ${places[seatOf(district[baseCity()])]?.name||'적'}의 본영을 치면 이 일대의 성들이 따를 겁니다. 군략에서 진군할 곳을 정해 주십시오.`,[[lead,40,65],[companion,63,65]]]
  ],()=>showMap(),step)
}
function journal(){
  const items=state.records.slice().reverse()
  panel('열전 · 전과 기록',`<div class="realmBanner"><b>${state.tale?taleLabel(state):heroes[lead].name+'전'} · ${state.year}년 ${state.month}월</b>
    <p>${mode==='history'?`열전 ${state.chapter} / ${storyNow().arcs.length}화 · `:''}거점 ${state.owned.length} · 장수 ${state.allies.length}명</p></div>
    ${mode==='history'&&!currentArc()?'<button class="plan" data-ending="story">열전 결말 다시 보기</button>':''}
    ${unified()?'<button class="plan" data-ending="unity">천하통일 결말 다시 보기</button>':''}
    ${mode==='history'&&!state.tale&&stories[lead]?.acts?`<h4>열전의 길</h4>${stories[lead].acts.map((_,i)=>{const a=actAt(lead,stories[lead].acts[i][1]),n=a.to-a.from,k=Math.max(0,Math.min(n,state.chapter-a.from));return `<p>${k===n?'✓':k||state.chapter===a.from?'›':'·'} 제${a.n}부 ${a.title} <small>${k} / ${n}</small></p>`}).join('')}`:''}
    ${items.map(r=>`<h4>${r.title}</h4><p>${r.note}</p>`).join('')||'<p>첫 전투를 마치면 이곳에 전과가 기록됩니다.</p>'}`)
  for(const b of document.querySelectorAll('[data-ending]'))b.onclick=()=>{$('#panel').close();finale(b.dataset.ending)}
}
