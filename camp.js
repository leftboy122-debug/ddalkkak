// Life between battles: scenario scripts, supplies, companions and the people of the town.
const npcNames={18:'황건군 장수',19:'마을 어른',20:'전령',200:'상인',201:'주막 주인',202:'대장장이',203:'노파',204:'피난민',205:'서생',206:'점술가',207:'병사',208:'아낙',209:'어부'}
// Passing characters borrow a townsman's face and keep their own name.
const passing={장저:207,환관:205,한현:200,포신:207,하후패:207,
  장춘화:208,단이:201,'문지기 노인':206,마을어른:19,사마랑:38,사마부:33,최염:54,조상:100,하안:90,조방:61,장제:36,환범:35,진군:92,신비:128,관구검:27,맹달:66,신의:70,이승:205,왕릉:67,헌제:151,왕필:29,강단:110,위평:30,가허:28,장정:29,진규:50}
const womenIds=new Set(Array.from({length:16},(_,i)=>133+i))
const isWoman=id=>womenIds.has(id)||[201,203,208].includes(id)
// Korean particles depend on whether the name ends in a consonant.
const josa=(word,closed,open)=>(word.charCodeAt(word.length-1)-44032)%28>0?closed:open
const rosterId=name=>name==='주인공'?lead:defaults.findIndex(h=>h?.name===name)
const idOf=name=>{const id=rosterId(name);return id<0&&state?.tale&&stands[name]!==undefined?stands[name]:id}
function speakerId(name){
  const id=rosterId(name)
  if(id>=0)return [id]
  if(typeof stands!=='undefined'&&stands[name]!==undefined)return [stands[name],name]
  const npc=Object.keys(npcNames).find(k=>npcNames[k]===name)
  if(npc)return [+npc]
  return [passing[name]??207,name]
}
const scripts=new Map()
function parseScript(text,fallback='court'){
  const key=fallback+lead+text
  if(scripts.has(key))return scripts.get(key)
  const lines=[]
  let place=fallback,group=[],groups=[]
  const close=()=>{if(group.length)groups.push(group);group=[]}
  for(const row of text.trim().split('\n').map(s=>s.trim()).filter(Boolean)){
    if(row[0]==='@'){close();place=row.slice(1);continue}
    let line
    if(row.startsWith('- '))line=[place,null,row.slice(2)]
    else{
      const m=row.match(/^([가-힣]+(?: [가-힣]+)?)([:*?])\s*(.+)$/)
      if(!m)throw Error('Unreadable script line: '+row)
      const [id,alias]=speakerId(m[1])
      line=[place,id,m[3],null,m[2]==='*'?'bow':'']
      if(alias)line.alias=alias
      if(m[2]==='?'){
        const [ask,...options]=m[3].split(' | ')
        line[2]=ask
        line.choice=options.map(o=>{const [label,reply,effect='']=o.split(' > ');return {label,reply,effect}})
      }
    }
    lines.push(line);group.push(line)
  }
  close()
  for(const g of groups){
    const cast=[...new Set(g.filter(l=>l[1]!==null).map(l=>l[1]))]
    // Whoever lends a face here carries the name of the part on the plate overhead.
    const names={};for(const l of g){if(l.alias)names[l[1]]=l.alias;l.names=names}
    const n=Math.min(5,cast.length),spots=[[50],[38,62],[32,50,68],[29,43,57,71],[29,39.5,50,60.5,71]][n-1]
    const first=cast.map(id=>g.findIndex(l=>l[1]===id))
    g.forEach((line,i)=>{
      line[3]=spots?spots.flatMap((x,slot)=>{
        const queue=cast.map((id,k)=>k).filter(k=>k%5===slot)
        const latest=k=>g.findLastIndex((l,n)=>n<=i&&l[1]===cast[k])
        const k=queue.filter(k=>first[k]<=i).sort((a,b)=>latest(a)-latest(b)).at(-1)??(slot<3?queue[0]:undefined)
        return k===undefined?[]:[[cast[k],x,slot%2?70:64]]
      }):[]
    })
  }
  scripts.set(key,lines)
  return lines
}
const sagaOf=a=>a.script||saga[sagaSide[lead]?.[a.place]||a.place]
function prepareCampaign(){
  // Added fields for saves made before supplies and companions existed.
  state.items??={만두:3,상처약:1}
  state.bond??={}
  state.sworn??=lead<3?[0,1,2].filter(i=>i!==lead):[]
  state.spouses??=[]
  for(const i of state.sworn)state.bond[i]??=80
  state.fame??=0
  state.seen??=[]
}
const dateKey=()=>state.year*12+state.month
function chance(salt,n){
  let v=dateKey()*7919+salt*104729+lead*31+state.records.length*17
  v=(v^(v>>>7))*2654435761>>>0
  return v%n
}
function enlist(ids){
  const fresh=[...new Set(ids)].filter(i=>i>=0&&heroes[i]&&!state.allies.includes(i))
  state.allies=state.allies.concat(fresh)
  state.deployed=state.deployed.concat(fresh.filter(i=>!state.deployed.includes(i)))
  return fresh
}
const bondOf=id=>state.bond[id]||0
const isKin=id=>state.sworn.includes(id)||state.spouses.includes(id)
const inFamily=id=>id===lead||isKin(id)
function befriend(id,n){
  if(id===lead||!heroes[id])return
  state.bond[id]=Math.max(0,Math.min(100,bondOf(id)+n))
}
const bondName=id=>state.spouses.includes(id)?'배필':state.sworn.includes(id)?'의형제':
  bondOf(id)>=85?'지기':bondOf(id)>=60?'신뢰':bondOf(id)>=35?'친분':bondOf(id)>=12?'안면':'초면'
function applyEffect(text){
  const notes=[]
  for(const part of text.trim().split(/\s+/).filter(Boolean)){
    const m=part.match(/^(\w+)(?::?([가-힣]+))?([+-]\d+)?$/)
    if(!m)throw Error('Unreadable effect: '+part)
    const [,kind,name,num]=m,n=Number(num||0)
    const stock={gold:'금',rice:'군량',reserve:'예비병',fame:'명성'}[kind]
    if(stock){
      const before=state[kind]
      state[kind]=Math.max(0,before+n)
      const change=state[kind]-before
      if(change)notes.push(`${stock} ${change>0?'+':'−'}${Math.abs(change)}`)
    }else if(kind==='item'){
      state.items[name]=(state.items[name]||0)+n
      notes.push(`${name} +${n}`)
    }else if(kind==='sail')state.voyage.pending=name
    else if(kind==='bond'){befriend(idOf(name),n);notes.push(`${name} 친밀도 +${n}`)}
    else if(kind==='join'){if(enlist([idOf(name)]).length)notes.push(`${name} 합류`)}
    else if(kind==='wed'){
      const id=idOf(name)
      const joined=enlist([id]).length
      // The question may be put to another lord whose campaign we are sharing.
      if(husbands[id]!==undefined&&husbands[id]!==lead){if(joined)notes.push(`${name} 합류`);continue}
      if(!state.spouses.includes(id))state.spouses.push(id)
      befriend(id,100)
      notes.push(`${name}${josa(name,'과','와')} 백년가약`)
    }
  }
  return notes.join(' · ')
}

// ---------- Supplies ----------
const goods={
  만두:{cost:60,type:'도구',use:'ally',about:'2칸 안의 아군 한 명 체력 60 회복',run:u=>mend(u,60)},
  상처약:{cost:150,type:'도구',use:'ally',about:'2칸 안의 아군 한 명 체력 150 회복',run:u=>mend(u,150)},
  약초탕:{cost:320,type:'도구',use:'all',about:'아군 전원 체력 50 회복',run:()=>alive(false).forEach(u=>mend(u,50))},
  신령주:{cost:180,type:'도구',use:'ally',about:'2칸 안의 아군 한 명 병법 2회 회복',run:u=>{u.mp=Math.min((u.maxMp??2)+2,u.mp+2);battleEffects.show(active,u,'왕좌지재')}},
  용기주:{cost:200,type:'도구',use:'ally',about:'2칸 안의 아군 한 명, 이번 전투 공격 +12',run:u=>{u.attack+=12;battleEffects.show(active,u,'북벌')}},
  철벽부:{cost:200,type:'도구',use:'ally',about:'2칸 안의 아군 한 명, 이번 전투 방어 +12',run:u=>{u.defense+=12;battleEffects.show(active,u,'철벽')}},
  화염병:{cost:220,type:'도구',use:'foe',about:'4칸 안의 적과 주변 1칸에 피해 45',run:u=>alive(true).filter(v=>distance(u.pos,v.pos)<=1).forEach(v=>hit(active,v,45,'화전'))},
  연막탄:{cost:240,type:'도구',use:'foe',about:'4칸 안의 적 한 부대 1턴 혼란',run:u=>{u.stunned=true;battleEffects.show(active,u,'팔진도')}},
  회생단:{cost:450,type:'도구',use:'fallen',about:'퇴각한 아군 한 명을 체력 절반으로 복귀',run:u=>{
    const free=[...reachable(active,6).keys()].filter(p=>p!==active.pos&&!occupant(p)).sort((a,b)=>distance(a,active.pos)-distance(b,active.pos))
    u.pos=free[0]??u.pos;u.hp=Math.ceil(u.max/2);u.done=true;battleEffects.show(active,u,'인덕',u.hp)
  }},
  명주:{cost:120,type:'선물',about:'무장이 좋아하는 술 · 친밀도 +10~18'},
  서책:{cost:120,type:'선물',about:'책사와 군주가 좋아하는 책 · 친밀도 +10~18'},
  비단:{cost:160,type:'선물',about:'누구에게나 무난한 비단 · 친밀도 +14'},
  옥비녀:{cost:300,type:'선물',about:'청혼에 필요한 예물 · 여성에게 선물하면 친밀도 +20'}
}
function mend(u,n){
  const gain=Math.min(n,u.max-u.hp)
  u.hp+=gain
  battleEffects.show(active,u,'보충',gain)
}
function shop(kind='도구',back){
  // The month and place decide which three heirlooms the caravan carries.
  const size=commonRelics-1,start=(state.seat*13+dateKey()*7)%size
  const offers=Array.from({length:size},(_,i)=>1+(start+i*17)%size).filter(i=>!state.treasures.includes(i)).slice(0,5)
  const worth=i=>300+50*Object.keys(treasureBook[i][2]).length+50*(i%4)
  panel('상점',`<div class="brief"><img src="${art[200]}" alt=""><div><b>상인</b><p>어서 오십시오! 전장에서 쓸 물건도, 마음을 전할 선물도 다 있습니다.</p></div></div>
    <p>보유 금 <b class="purse">${state.gold.toLocaleString('ko')}</b></p>
    <div class="modes">${['도구','선물','보물'].map(k=>`<button data-kind="${k}" class="${k===kind?'on':''}">${k}</button>`).join('')}</div>
    <div class="ware"><div class="entry wareHead"><span>이름</span><span>효과</span><span>${kind==='보물'?'종류':'보유'}</span><span>가격</span></div>${kind==='보물'?offers.map(i=>`<div class="entry"><b>${treasureBook[i][0]}</b><small>${relicDescription(i)}</small><span class="held">${treasureBook[i][1]}</span>
        <div class="buys"><button data-relic="${i}" ${state.gold<worth(i)?'disabled':''}>${worth(i)}</button></div></div>`).join('')||'<p>이미 모든 보물을 모으셨습니다!</p>':
      Object.entries(goods).filter(([,g])=>g.type===kind).map(([name,g])=>`<div class="entry"><b>${name}</b><small>${g.about}</small><span class="held">${state.items[name]||0}</span>
        <div class="buys"><button data-buy="${name}" data-n="1" ${state.gold<g.cost?'disabled':''}>${g.cost}</button>
        <button data-buy="${name}" data-n="5" ${state.gold<g.cost*5?'disabled':''}>×5</button></div></div>`).join('')}</div>
    <p>${kind==='도구'?'전투에서 장수의 ‘도구’ 명령으로 사용합니다. 사용하면 그 장수의 행동이 끝납니다.':kind==='선물'?'‘인연’에서 장수에게 건네세요.':'물건은 매달 바뀝니다. 구입한 보물은 편성에서 장착합니다.'}</p>
    ${back?'<button class="primary full" id="shopBack">군의로 돌아가기</button>':''}`)
  const buy=(cost,give)=>{
    if(state.gold<cost)return
    state.gold-=cost
    give()
    store()
    tone(660)
    updateHUD()
    shop(kind,back)
  }
  for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>shop(b.dataset.kind,back)
  for(const b of document.querySelectorAll('.ware [data-buy]'))b.onclick=()=>{
    const {buy:name,n}=b.dataset
    buy(goods[name].cost*n,()=>state.items[name]=(state.items[name]||0)+Number(n))
  }
  for(const b of document.querySelectorAll('[data-relic]'))b.onclick=()=>buy(worth(+b.dataset.relic),()=>state.treasures.push(+b.dataset.relic))
  if(back)$('#shopBack').onclick=back
}
function itemMenu(){
  if(!active||locked||delegated)return
  const user=active
  const targets=g=>g.use==='ally'?alive(false).filter(u=>distance(u.pos,user.pos)<=2):g.use==='foe'?alive(true).filter(u=>distance(u.pos,user.pos)<=4):
    g.use==='fallen'?units.filter(u=>!u.enemy&&!u.hp):[user]
  const stock=Object.entries(goods).filter(([name,g])=>g.use&&state.items[name]>0)
  panel('도구 사용',`<p>${user.name}의 행동을 사용합니다.</p>${stock.map(([name,g])=>`<button class="plan" data-item="${name}" ${targets(g).length?'':'disabled'}>${name} × ${state.items[name]}<small>${g.about}${targets(g).length?'':g.use==='fallen'?' · 퇴각한 아군 없음':' · 범위 안에 대상 없음'}</small></button>`).join('')||'<p>가진 도구가 없습니다. 성안 상점이나 군의에서 구입하세요.</p>'}`)
  const use=(name,target)=>{
    $('#panel').close()
    if(active!==user||!(state.items[name]>0))return
    state.items[name]--
    goods[name].run(target)
    $('#log').textContent=`${user.name} · ${name} 사용${goods[name].use==='all'?'':' → '+target.name}`
    finishAction()
  }
  for(const b of document.querySelectorAll('[data-item]'))b.onclick=()=>{
    const name=b.dataset.item,g=goods[name],list=targets(g)
    if(g.use==='all')return use(name,user)
    panel(`${name} · 대상`,`<p>${g.about}</p><div class="officerList">${list.map((u,i)=>`<button data-target="${i}" class="${u.enemy?'hostile':''}"><img alt=""><span>${u.name}<small>${u.role} · 체력 ${u.hp}/${u.max}${u.enemy?'':` · 병법 ${u.mp}`}</small></span><b>선택 ›</b></button>`).join('')}</div>`)
    for(const t of document.querySelectorAll('[data-target]')){
      const u=list[+t.dataset.target]
      t.querySelector('img').src=unitPortrait(u)
      t.onclick=()=>use(name,u)
    }
  }
}
// Sworn siblings and spouses close by join an ordinary attack.
function supportAttack(target){
  if(active.enemy||!target.hp||!inFamily(active.id))return
  const partners=alive(false).filter(u=>u!==active&&inFamily(u.id)&&distance(u.pos,target.pos)<=Math.max(2,attackRange(u,u.pos)))
  for(const [i,u] of partners.slice(0,2).entries()){
    if(!target.hp)break
    hit(u,target,Math.max(4,Math.round(damage(u,target)*.45)),'협공',340+i*220)
  }
}

// ---------- Council ----------
const plans={
  guard:['후미를 지킨다','성문 쪽 밀집 배치 · 방어 +5 · 승리 시 군량 +160'],
  rush:['선봉을 내보낸다','양 날개 전진 배치 · 공격 +7 · 승리 시 금 +160'],
  fire:['화계로 흔든다','적 전군 체력 −15%로 시작 · 승리 시 금 +160'],
  scout:['길을 먼저 살핀다','복병 차단 · 아군 이동 +1 · 승리 시 금 +160']
}
const strategyBonus=k=>k==='guard'?'군량 +160':'금 +160'
function councilLines(a){
  const words=sagaOf(a)?.plan,lines=words?parseScript(words,a.year<196?'camp':'court').slice():[]
  const place=lines[0]?.[0]||'court'
  const n=5+Math.min(4,Math.floor(state.chapter/2))
  const report=[place,20,`${a.foe}의 군사가 진을 쳤습니다. 깃발은 ${n}부대, ${n>6?'책사와 기병까지 섞여 있습니다':'앞줄에 궁병, 뒷줄에 기병이 있습니다'}. ${
    a.task==='방어'?'다섯 차례의 공세만 버티면 물러갈 겁니다.':a.task==='돌파'?'북쪽 깃발까지 길을 열면 이깁니다.':'적장만 꺾으면 나머지는 흩어질 겁니다.'}`,[[20,64,64],[lead,38,70]]]
  const spoken=new Set(lines.map(l=>l[1]))
  const extra=state.deployed.filter(i=>i!==lead&&!spoken.has(i))
  const offset=extra.length?chance(3,extra.length):0
  const remarks=extra.slice(offset).concat(extra.slice(0,offset)).slice(0,spoken.size?2:4).map(id=>{
    const h=heroes[id]
    return [place,id,(voices[h.name]||roleVoices[h.role])[0],[[lead,34,64],[id,64,70]]]
  })
  const closing=[place,lead,'모두의 생각은 잘 들었소. 어느 길로 갈지 정하겠소.',[[lead,50,64]]]
  if(lead===2)closing[2]='좋소, 좋아! 머리 쓰는 말은 잘 들었소. 이제 정합시다!'
  if([5,9].includes(lead))closing[2]='말은 충분히 들었다. 이제 길을 고르겠다.'
  return [report,...lines,...remarks,closing]
}
function council(a){
  // Match each proposal with someone in the ranks who would plausibly make it.
  const pick=(roles,skip=[])=>state.deployed.find(i=>i!==lead&&roles.includes(heroes[i].role)&&!skip.includes(i))
  const guard=pick(['방패병','군주','창병']),rush=pick(['기병','창병'],[guard]),fire=pick(['책사','궁병']),scout=pick(['기병','궁병','책사'],[rush,fire])
  const advisers={guard,rush,fire,scout}
  panel('군의 · '+a.place,`<div class="brief"><img src="${face(lead)}" alt=""><div><b>${a.foe} 부대</b>
    <p>${a.task==='돌파'?'북쪽 깃발에 주인공 도달 또는 적 전멸':a.task==='방어'?'5턴 동안 주인공 생존 또는 적 전멸':'적장 격파 · 주인공 생존'}</p></div></div>
    <p>누구의 진언을 따르시겠습니까?</p>
    <div class="plans">${Object.entries(plans).map(([k,[name,about]])=>`<button id="${k}" class="plan advice"><img src="${face(advisers[k]??lead)}" alt=""><span>${name}<small>${heroes[advisers[k]??lead].name}의 진언 · ${about}</small></span></button>`).join('')}</div>
    <div class="modes"><button id="councilShop">도구 구입</button><button id="councilTalk">장수와 상의</button><button id="hearAgain">이야기 다시 보기</button></div>`)
  for(const k of Object.keys(plans))$('#'+k).onclick=()=>{
    strategy=k
    $('#panel').close()
    prepare('story',cityId(a.place))
  }
  $('#councilShop').onclick=()=>shop('도구',()=>council(a))
  $('#councilTalk').onclick=()=>consult(a)
  $('#hearAgain').onclick=()=>{$('#panel').close();delete state.heard;continueStory()}
}
function consult(a){
  const list=state.deployed.filter(i=>i!==lead)
  panel('장수와 상의',`<p>출전할 장수에게 의견을 물어봅니다. 이번 화에 처음 묻는 장수와는 친밀도가 오릅니다.</p>
    <div class="officerList">${list.map(i=>`<button data-ask="${i}"><img loading="lazy" src="${face(i)}" alt=""><span>${heroes[i].name} · ${heroes[i].role}<small>${bondName(i)} · ${classes[heroes[i].role].skill}</small></span><b>${state.asked?.chapter===state.chapter&&state.asked.ids.includes(i)?'상의함':'묻기 ›'}</b></button>`).join('')||'<p>아직 함께 출전할 동료가 없습니다.</p>'}</div>
    <button class="primary full" id="consultBack">군의로 돌아가기</button>`)
  $('#consultBack').onclick=()=>council(a)
  for(const b of document.querySelectorAll('[data-ask]'))b.onclick=()=>{
    const id=+b.dataset.ask,h=heroes[id]
    $('#panel').close()
    if(state.asked?.chapter!==state.chapter)state.asked={chapter:state.chapter,ids:[]}
    if(!state.asked.ids.includes(id)){state.asked.ids.push(id);befriend(id,4)}
    store()
    const strong={창병:'기병',기병:'궁병',궁병:'창병',책사:'방패병'}[h.role]
    const terrainTip={기병:'들판을 고르십시오. 숲에 들어가면 말이 힘을 못 씁니다.',궁병:'언덕을 하나만 내주십시오. 사거리가 한 칸 늘어납니다.',창병:'두 칸 떨어져 찌를 수 있으니 방패 뒤에 세워 주십시오.',
      방패병:'다리목이나 진지에 세워 주시면 바위처럼 서 있겠습니다.',책사:'낙뢰로 적장의 손발을 먼저 묶겠습니다.',군주:'다친 이들이 모이면 제가 한 번에 북돋우겠습니다.'}[h.role]
    playScene(`군의 · ${h.name}`,[
      ['court',lead,`${h.name}${isWoman(id)?' ':' 장군, '}이번 싸움을 어찌 보시오?`,[[lead,38,64],[id,62,70]]],
      ['court',id,(voices[h.name]||roleVoices[h.role])[0]],
      ['court',id,`${strong?`적의 ${strong} 부대가 보이면 제게 맡기십시오. `:''}${terrainTip}`],
      ['court',lead,'든든하구려. 그 말대로 해 봅시다.']
    ],()=>consult(a))
  }
}

// ---------- Companions ----------
const kinBan={0:[147],1:[147,141,142],2:[147,141,142],8:[133,136],9:[133]}
const husbands={135:6,136:9,137:7,138:32,139:122,141:0,142:0,144:8,145:2,146:10,133:0}
function canWed(id){
  if(!isWoman(id)||kinBan[lead]?.includes(id)||state.spouses.includes(id)||state.sworn.includes(id))return false
  return mode!=='history'||husbands[id]===undefined||husbands[id]===lead
}
const talkedNow=id=>state.talked?.key===dateKey()&&state.talked.ids.includes(id)
function markTalk(id){
  if(state.talked?.key!==dateKey())state.talked={key:dateKey(),ids:[]}
  state.talked.ids.push(id)
}
const temperReply={
  군주:['함께 걱정해 주시니 짐이 반으로 줄어드는구려.','하하, 그대 덕분에 오늘 처음 웃었소.','길게 보아야 하오. 오늘 이겨도 내일 굶으면 진 것이니.'],
  창병:['그 말씀, 창대에 새겨 두겠습니다.','으하하! 싱거우시기는! 그래도 싫지 않습니다.','창은 팔이 아니라 발로 찌르는 겁니다. 보여 드리지요.'],
  기병:['말도 알아듣는 것 같습니다. 고개를 끄덕이는군요.','그 농담, 말에게 들려줬더니 콧방귀를 뀝니다.','언덕을 내려올 때는 고삐를 풀어야 합니다. 겁내면 넘어집니다.'],
  궁병:['……고맙습니다. 그런 말은 과녁 한가운데 맞은 것 같군요.','후후, 그 농담은 과녁을 조금 빗나갔습니다.','숨을 반쯤 내쉬고 멈추십시오. 활도 사람도 그때가 가장 고요합니다.'],
  방패병:['그 말씀만으로 하루는 더 버티겠습니다.','하하, 웃다가 방패를 떨어뜨릴 뻔했습니다.','막는 것은 물러서지 않는 것이 아니라, 물러설 때를 아는 것입니다.'],
  책사:['마음을 알아주시는 분께는 숨긴 계책까지 내놓게 됩니다.','그 농담, 병서 여백에 적어 두지요. 아무도 못 보게.','적의 처지에서 하룻밤 자 보십시오. 계책은 그때 나옵니다.']
}
function talkTo(id,done=()=>{}){
  const h=heroes[id],level=bondOf(id),place=chance(id,3)===0?'inn':'gate'
  const first=!talkedNow(id),taste=id%3
  const warm=isKin(id)?state.spouses.includes(id)?'오늘은 일찍 오셨네요. 얼굴 보니 마음이 놓여요.':'의형제끼리 새삼스럽게 인사는 무슨. 어서 앉으시지요.':
    level>=60?'기다리고 있었습니다. 어쩐지 오실 것 같더군요.':level>=30?'아, 오셨습니까. 마침 이야기 나눌 사람이 필요하던 참입니다.':'저를 찾으셨습니까?'
  const marks=[[lead,38,64],[id,62,70]]
  const lines=[[place,id,warm,marks],[place,id,(voices[h.name]||roleVoices[h.role])[1],marks]]
  const answer=temperReply[h.role]
  const ask=[place,lead,'(어떤 말을 건넬까?)',marks]
  ask.choice=['마음을 헤아려 위로한다','가벼운 농담을 건넨다','무예와 병법을 묻는다'].map((label,i)=>({label,reply:`${h.name}: ${answer[i]}`,effect:first?`bond:${defaults[id].name}+${i===taste?14:7}`:''}))
  lines.push(ask)
  if(first&&level<60&&level+14>=60)lines.push([place,id,'주공과는 피를 나눈 사이보다 더 가깝다 느껴질 때가 있습니다. 언젠가 제대로 잔을 나누시지요.',marks])
  if(first)markTalk(id)
  playScene(`${h.name}${josa(h.name,'과','와')}의 대화`,lines,()=>{store();done()})
}
function companions(filter=''){
  const ids=state.allies.filter(i=>i!==lead).sort((a,b)=>Number(isKin(b))-Number(isKin(a))||bondOf(b)-bondOf(a))
  panel('인연',`<p>대화와 선물로 친해지세요. 친밀도 60이면 의형제, 70이면 청혼할 수 있습니다. 의형제와 배필은 전투에서 가까이 있을 때 <b>협공</b>합니다.</p>
    <p class="kinLine">의형제 ${state.sworn.map(i=>heroes[i].name).join(' · ')||'없음'}　배필 ${state.spouses.map(i=>heroes[i].name).join(' · ')||'없음'}　명성 ${state.fame}</p>
    <button class="plan" id="toHome">가족과 이웃 만나기<small>양어머니 · 양아버지 · 의형제 · 혼인 · 백성과 실존 인물</small></button>
    <input id="search" type="search" placeholder="이름 · 세력 · 병종 검색" aria-label="인연 검색">
    <div class="officerList" id="friends"></div>`)
  const draw=()=>{
    const words=$('#search').value.trim().split(/\s+/)
    const shown=ids.filter(i=>matchesOfficer(i,words))
    $('#friends').innerHTML=shown.map(i=>`<button data-friend="${i}"><img loading="lazy" src="${face(i)}" alt=""><span>${heroes[i].name}<small>${bondName(i)} · ${bondOf(i)}/100</small><i class="affinity" style="--p:${bondOf(i)}%"></i></span><b>${talkedNow(i)?'만남':'만나기 ›'}</b></button>`).join('')||'<p>해당 장수가 없습니다.</p>'
    for(const b of document.querySelectorAll('[data-friend]'))b.onclick=()=>companion(+b.dataset.friend)
  }
  $('#search').value=filter
  $('#search').oninput=draw
  $('#toHome').onclick=()=>household()
  draw()
}
function companion(id){
  const h=heroes[id],level=bondOf(id),woman=isWoman(id)
  const gifts=Object.entries(goods).filter(([n,g])=>g.type==='선물'&&state.items[n]>0)
  panel(h.name,`<div class="brief"><img src="${face(id)}" alt=""><div><b>${h.name}　${titles[id]||''}</b><p>${bondName(id)} · 친밀도 ${level}/100</p><i class="affinity" style="--p:${level}%"></i></div></div>
    <button class="plan" id="meet">이야기를 나눈다<small>${talkedNow(id)?'이번 달에는 이미 깊은 이야기를 나눴습니다. 대화만 할 수 있습니다.':'매달 한 번 친밀도 상승'}</small></button>
    <button class="plan" id="gift" ${gifts.length?'':'disabled'}>선물을 건넨다<small>${gifts.map(([n])=>`${n} ${state.items[n]}`).join(' · ')||'상점에서 선물을 구입하세요'}</small></button>
    ${isKin(id)?`<p>${state.spouses.includes(id)?'평생을 약속한 배필입니다.':'생사를 함께하기로 맹세한 의형제입니다.'} 전투에서 같은 적 가까이에 있으면 협공합니다.</p>`:
      `<button class="plan" id="swear" ${level>=60&&state.sworn.length<5?'':'disabled'}>${woman?'의남매':'의형제'}를 맺는다<small>친밀도 60 필요 · ${state.sworn.length}/5명</small></button>`}
    ${canWed(id)?`<button class="plan" id="propose" ${level>=70&&state.items.옥비녀>0&&state.gold>=500&&!married()?'':'disabled'}>청혼한다<small>${married()?'이미 배필이 있습니다':'친밀도 70 · 옥비녀 1개 · 금 500 필요'}</small></button>`:''}
    <button class="full" id="friendsBack">인연 목록</button>`)
  $('#friendsBack').onclick=()=>companions()
  $('#meet').onclick=()=>{$('#panel').close();talkTo(id,()=>companion(id))}
  $('#gift').onclick=()=>giftMenu(id,gifts)
  if($('#swear'))$('#swear').onclick=()=>{$('#panel').close();swearOath(id)}
  if($('#propose'))$('#propose').onclick=()=>{$('#panel').close();propose(id)}
}
function giftMenu(id,gifts){
  const h=heroes[id]
  panel(`${h.name}에게 선물`,gifts.map(([n,g])=>`<button class="plan" data-gift="${n}">${n} × ${state.items[n]}<small>${g.about}</small></button>`).join('')+'<button class="full" id="giftBack">돌아가기</button>')
  $('#giftBack').onclick=()=>companion(id)
  for(const b of document.querySelectorAll('[data-gift]'))b.onclick=()=>{
    const name=b.dataset.gift,thinker=['책사','군주'].includes(h.role)
    const loved=name==='명주'&&!thinker&&!isWoman(id)||name==='서책'&&thinker||name==='옥비녀'&&isWoman(id)
    const gain=name==='비단'?14:name==='옥비녀'?isWoman(id)?20:6:loved?18:10
    state.items[name]--
    befriend(id,gain)
    store()
    $('#panel').close()
    const thanks=loved?{명주:'이 향은…… 진짜로군! 오늘 밤은 혼자 마시지 않겠습니다. 같이 드시지요!',서책:'구하려 해도 구하지 못하던 책입니다. 오늘은 잠을 못 자겠군요.',옥비녀:'이렇게 고운 것을 제게……. 소중히 간직할게요.'}[name]:
      name==='비단'?'고운 비단이군요. 겨울옷을 지어 병사들과 나누어도 되겠습니까?':'마음만으로도 충분한데, 감사히 받겠습니다.'
    playScene('선물',[['gate',lead,`별것 아니오. ${name}인데, 보자마자 생각이 나서.`,[[lead,38,64],[id,62,70]]],['gate',id,thanks,null,'bow']],()=>{toast(`${h.name} 친밀도 +${gain}`);companion(id)})
  }
}
function guestsFor(...skip){
  return state.deployed.filter(i=>i!==lead&&!skip.includes(i)).slice(0,3)
}
function swearOath(id){
  const h=heroes[id],me=heroes[lead],woman=isWoman(id),guests=guestsFor(id)
  const marks=[[lead,40,64],[id,60,70],...guests.slice(0,2).map((g,i)=>[g,i?71:29,60])]
  const lines=[
    ['peach',null,'복사꽃이 핀 뜰에 향을 피우고 잔 두 개를 놓았다.',marks],
    ['peach',lead,`${h.name}, 우리가 함께 넘은 산이 몇이고 건넌 강이 몇이오. 오늘부터는 이름이 아니라 형제로 부르고 싶소.`,marks],
    ['peach',id,woman?'핏줄로 받은 가족은 전쟁이 데려갔지만, 제가 고른 가족은 지키겠어요.':'성도 고향도 다르지만, 돌아갈 곳을 묻는다면 저는 이제 이 뜰이라 답하겠습니다.',marks],
    ...guests.slice(0,1).map(g=>['peach',g,'두 분의 맹세, 제가 증인이 되겠습니다. 어기시면 제가 먼저 화낼 겁니다.',marks]),
    ['peach',lead,'한날한시에 태어나지는 못했으나, 서로의 어려움을 제 일로 여길 것을 하늘과 땅에 고하오.',marks,'bow'],
    ['peach',id,'의를 저버리고 은혜를 잊는다면 하늘과 사람이 함께 벌하소서.',marks,'bow'],
    ['peach',null,`두 사람은 잔을 비우고 나란히 절했다. ${me.name}${josa(me.name,'과','와')} ${h.name}${josa(h.name,'은','는')} 이날부터 ${woman?'의남매':'의형제'}가 되었다.`,marks]
  ]
  playScene(woman?'의남매의 맹세':'의형제의 맹세',lines,()=>{
    state.sworn.push(id)
    befriend(id,100)
    state.records.push({title:woman?'의남매의 맹세':'의형제의 맹세',note:`${state.year}년 ${state.month}월, ${me.name}${josa(me.name,'과','와')} ${h.name}${josa(h.name,'이','가')} 형제의 연을 맺었다.`})
    store()
    notice('의형제의 연',`${me.name} · ${h.name}<p>같은 적 가까이에 있으면 서로의 공격에 <b>협공</b>합니다.</p>`)
  })
}
function propose(id){
  const h=heroes[id],me=heroes[lead],guests=guestsFor(id).slice(0,2)
  const brave=['창병','기병','궁병','방패병'].includes(h.role)
  const pair=[[lead,40,64],[id,60,70]],party=[...pair,...guests.slice(0,2).map((g,i)=>[g,i?71:29,60])]
  const blessing={2:'이런 날 안 마시면 언제 마시나! 오늘 술은 내가 다 비우겠소!',1:'두 분의 앞길에 의가 함께하기를.',6:'오늘의 바람은 계책이 아니라 축복입니다.',129:'신랑 얼굴이 술 한 모금 안 마시고도 벌겋구먼!'}
  const lines=[
    ['gate',lead,`${h.name}. 싸움이 끝나면 돌아가고 싶은 곳을 떠올려 보았는데, 언제부턴가 그곳에 그대가 있었소.`,pair],
    ['gate',id,brave?'……갑옷 입은 사람에게 그런 말을 하시면 창을 놓치잖아요.':'……그 말씀, 전장에 나가시기 전이 아니라 지금 해 주셔서 다행이에요.',pair],
    ['gate',lead,'이 옥비녀를 받아 주겠소?',pair,'bow'],
    ['gate',id,brave?'좋아요. 대신 전장에서 제 등 뒤에 숨기 없기예요. 나란히 서는 겁니다.':'네. 돌아오실 때마다 등불을 켜 둘게요. 그러니 꼭 돌아오세요.',pair,'bow'],
    ['peach',null,'좋은 날을 골라 뜰에 붉은 등을 걸었다. 군영의 북이 처음으로 싸움이 아닌 일로 울렸다.',party],
    ...guests.map(g=>['peach',g,blessing[g]||({군주:'두 분이 화목하면 나라가 화목합니다. 축하하오.',책사:'백 년을 함께할 계책은 단 하나, 서로 져 주는 것입니다.',기병:'제일 좋은 말 두 필에 붉은 끈을 매어 두었습니다!',궁병:'하늘로 쏜 화살은 비켜 두었습니다. 오늘은 꽃만 떨어질 겁니다.',창병:'신방 앞은 제가 지키겠습니다! 아무도 못 엿듣습니다!',방패병:'축하드립니다. ……눈에 먼지가 들어갔습니다. 정말입니다.'})[heroes[g].role],party]),
    ['peach',id,'저는 이제 이 군영의 식구예요. 모두 다친 데 없이, 매번 이만큼 모여 앉아 밥 먹기로 약속해요.',party],
    ['peach',lead,'들었느냐, 다들. 부인의 군령이다. 어기는 자는 저녁이 없다!',party],
    ['peach',null,`웃음소리가 성벽을 넘었다. ${me.name}${josa(me.name,'과','와')} ${h.name}${josa(h.name,'은','는')} 맞절을 올리고 부부가 되었다.`,party]
  ]
  playScene('백년가약',lines,()=>{
    state.gold-=500
    state.items.옥비녀--
    state.spouses.push(id)
    befriend(id,100)
    state.records.push({title:'백년가약',note:`${state.year}년 ${state.month}월, ${me.name}${josa(me.name,'과','와')} ${h.name}${josa(h.name,'이','가')} 혼례를 올렸다.`})
    store()
    notice('백년가약',`${me.name} ♥ ${h.name}<p>전투에서 가까이 있으면 <b>협공</b>하고, 3칸 안에 있으면 매 턴 서로 체력을 12 회복합니다.</p>`)
  })
}

// ---------- Town ----------
const folkLines={
  200:['요즘은 만두가 제일 잘 나갑니다. 전장에서 식어도 맛있다나요.','북쪽 길이 막혀 말값이 올랐습니다. 싸움은 장사꾼도 싸우게 만듭니다.','비단 한 필 보시겠습니까? 마음 전하기에는 말보다 낫습니다.'],
  202:['쇠는 두드릴수록 단단해지고 사람은 두드릴수록 멀어지지요. 헷갈리면 안 됩니다.','이 칼은 이가 빠져도 버리지 마십시오. 낫으로 다시 태어날 겁니다.','관 장군의 칼을 벼려 봤습니다. 들다가 허리를 다쳤지요.'],
  203:['아이고, 얼굴이 반쪽이네. 싸움도 밥은 먹고 해야지.','우리 영감도 군대 갔다가 스무 해 만에 왔어. 그날 내가 제일 먼저 뭐라 한 줄 아나? 신발 벗고 들어오라고.','달이 밝구먼. 이런 날은 멀리 간 자식도 같은 달을 보겠지.'],
  204:['고향은 불탔지만 씨앗은 주머니에 넣어 왔습니다. 어디든 심으면 고향이지요.','아이가 이 성에 와서 처음으로 웃었습니다. 그 말씀을 드리고 싶었습니다.','저도 싸우겠습니다. 이제 지킬 집이 생겼으니까요.'],
  205:['과거라는 게 언젠가 생기면 좋겠습니다. 가문 말고 글로 겨루는 날이요.','공자께서는 배우고 때로 익히면 즐겁다 하셨는데, 저는 배고프고 때로 졸립니다.','요즘 이 성의 이야기를 글로 적고 있습니다. 제목은 아직 고민 중이고요.'],
  206:['허허, 그대의 별은 혼자 빛나지 않는구먼. 곁에 있는 별들이 제법이야.','조만간 비가 오겠소. 무릎이 그러는군.','점괘는 동전이 아니라 묻는 이의 얼굴에 나온다오.'],
  207:['교대까지 한 시진 남았습니다. 오늘 저녁은 국밥이랍니다!','지난번 전투에서 옆 사람이 저를 끌어냈습니다. 이름도 모르는데, 오늘 찾았습니다.','고향에 편지를 쓰려는데 글을 몰라서…… 아, 써 주신다고요?'],
  208:['천이 모자라면 말씀하세요. 부상병 붕대는 저희가 짭니다.','장군님들 옷은 어깨부터 해져요. 짐을 많이 지셔서 그런가 봐요.','아이 이름을 지어야 하는데, 평(平) 자가 어떨까요? 평화로우라고.'],
  209:['오늘은 고기가 안 잡힙니다. 강 위로 배가 너무 많이 다녀서요.','물은 거짓말을 안 합니다. 색이 변하면 사흘 안에 큰물이 집니다.','잡은 것 중 제일 큰 놈은 놓아줬습니다. 내년에도 잡아야지요.']
}
const folkGifts={200:'item:명주+1',202:'gold+60',203:'item:만두+2',204:'reserve+20',205:'item:서책+1',206:'fame+1',207:'reserve+15',208:'item:상처약+1',209:'rice+70'}
function chat(id){
  const key=`${dateKey()}:${id}`,fresh=!(state.greets||[]).includes(key)
  const pool=folkLines[id],line=pool[chance(id,pool.length)]
  const marks=[[lead,38,64],[id,62,70]]
  const lines=[['gate',id,line,marks]]
  const ask=['gate',lead,'(뭐라고 답할까?)',marks]
  ask.choice=[
    {label:'살림에 어려움은 없는지 묻는다',reply:`${npcNames[id]}: 물어봐 주시는 것만으로 힘이 납니다. 이거라도 받아 주십시오.`,effect:fresh?folkGifts[id]:''},
    {label:'요즘 떠도는 소문을 묻는다',reply:`${npcNames[id]}: ${rumour()}`,effect:fresh?'fame+1':''}
  ]
  lines.push(ask)
  if(fresh)state.greets=[...(state.greets||[]).filter(k=>k.startsWith(dateKey()+':')),key]
  playScene(`${places[state.seat].name}성 · ${npcNames[id]}`,lines,()=>{
    store()
    enterCity(state.seat)
  })
}
function rumour(){
  const next=mode==='history'&&!state.realm&&currentArc()
  const guest=tavernGuests()[0]
  const pool=[
    ...(next?[`${next.place} 쪽에서 온 사람이 그러는데 ${next.foe}의 군사가 움직인답니다. ${next.task==='방어'?'오래 버틸 준비를 하셔야겠어요.':next.task==='돌파'?'길을 막고 있다니 발 빠른 분이 필요하겠지요.':'대장만 잡으면 된다고들 합니다.'}`]:[]),
    ...(guest!==undefined?[`주막에 ${heroes[guest].name}이라는 분이 묵고 있답니다. 보통 사람이 아니에요.`]:[]),
    '언덕을 먼저 차지한 궁병은 세 배로 무섭다더군요.','보급창 두 곳을 빼앗긴 군대는 싸우기도 전에 배가 고파진답니다.','의형제끼리 나란히 싸우면 적 하나에 칼이 셋이라지요.'
  ]
  return pool[chance(77,pool.length)]
}
function tavernGuests(){
  const free=officerIds.filter(i=>!state.allies.includes(i)&&i!==lead)
  if(!free.length)return []
  const local=free.filter(i=>meetingPlaces[defaults[i].name]===state.seat)
  const start=chance(5,free.length)
  return [...new Set([...local.slice(0,2),free[start],free[(start+37)%free.length],free[(start+71)%free.length]])].slice(0,3)
}
// Meetings with a story of their own. Everyone else answers from their own temper.
const meets={
  화타:`
@inn
화타: 거기 앉은 분, 왼쪽 어깨가 결리지요? 오래된 화살 자리요.
주인공: 보기만 하고 아신단 말이오?
화타: 걷는 모습에 다 쓰여 있소. 나는 화타라 하오. 관직도 금도 사양하지만, 다친 사람은 사양한 적이 없소.
주인공? 우리 군영에는 다친 사람이 많소. | 함께 가 달라고 청한다 > 화타: 좋소. 다만 적군이라도 다친 자는 치료하리다. 그게 내 조건이오. > join:화타 fame+1 | 병사들 약값을 드린다 > 화타: 이 돈이면 천 명은 살리겠소. 약을 나누어 드리지요. > gold-100 item:상처약+3`,
  사마휘:`
@hut
사마휘: 뽕잎을 따던 참이오. 좋지, 좋아.
주인공: 선생, 난세에 뽕잎이 웬 말씀입니까.
사마휘: 누에는 난세에도 고치를 짓는다오. 그대는 무엇을 짓고 있소?
주인공? (선생이 웃으며 대답을 기다린다) | 사람이 돌아올 집을 짓고 있습니다 > 사마휘: 좋구려! 그 집, 나도 구경 가 보리다. > join:사마휘 fame+2 | 아직 터를 고르는 중입니다 > 사마휘: 그것도 좋지. 터를 볼 때 읽을 책을 하나 드리리다. > item:서책+2 bond:사마휘+20`,
  초선:`
@inn
- 비파 소리가 멎자 주막이 조용해졌다.
초선: 이 노래의 끝을 아시는 분이 계실 줄 몰랐어요. 낙양이 불타기 전의 노래거든요.
주인공: 슬픈 노래인데 어찌 웃으며 부르시오?
초선: 웃는 법을 먼저 배웠어요. 아버지 같던 분이 나라를 구하려면 그래야 한다 하셔서. 이제는…… 제 노래를 부르고 싶어요.
주인공? 갈 곳이 있으시오? | 여기서는 그대의 노래를 부르시오 > 초선: 누구의 계책도 아닌 제 발로 걷는 길, 처음이네요. 함께 갈게요. > join:초선 bond:초선+15 | 노잣돈을 건넨다 > 초선: 값을 바라지 않는 돈은 처음 받아 봐요. 잊지 않을게요. > gold-80 bond:초선+25`,
  채염:`
@inn
채염: 〈호가십팔박〉이에요. 변방에서 열두 해를 살았습니다. 두 아이를 두고 돌아왔지요.
주인공: ……말씀을 듣고 나니 잔을 들기가 어렵구려.
채염: 드세요. 슬픔은 마셔도 줄지 않지만 함께 마시면 가벼워집니다.
주인공? 채 부인, 앞으로 무엇을 하고 싶으시오? | 아버님의 책을 다시 쓸 방을 마련해 드린다 > 채염: 사백 편을 외우고 있습니다. 손이 마를 때까지 적겠습니다. > join:채염 item:서책+1 | 거문고 한 곡을 더 청한다 > 채염: 이 곡은 아이들에게 들려주던 노래예요. > bond:채염+22`,
  왕이:`
@inn
왕이: 앉으시려면 등을 벽에 붙이세요. 문을 등지고 앉는 장수는 오래 못 삽니다.
주인공: 활 솜씨가 이름난 왕이 부인이시군. 아직 싸움이 끝나지 않으셨소?
왕이: 끝났는데 몸이 모릅니다. 밤마다 성루에 서는 꿈을 꿔요.
주인공? (그의 손은 활시위 자국으로 단단하다) | 지킬 성루를 하나 맡긴다 > 왕이: ……이번에는 복수가 아니라 지키는 활이겠군요. 좋습니다. > join:왕이 bond:왕이+10 | 오늘 밤 불침번은 우리가 서겠다고 한다 > 왕이: 그렇다면 오늘은…… 자 보겠습니다. 고맙습니다. > bond:왕이+25`,
  여령기:`
@inn
여령기: 뭘 봐요? 여포의 딸이라고 도망갈 거면 지금 가요.
주인공: 도망갈 거였으면 앉지도 않았소. 만두 하나 더 하겠소?
여령기: ……두 개요. 아버지는 강했지만 아무도 믿지 못했어요. 나는 강하면서 믿는 사람이 되고 싶어요.
주인공? (그가 화극을 세워 두고 만두를 먹는다) | 등을 맡길 자리를 내준다 > 여령기: 내 등도 맡길게요. 약속은…… 배신하지 않는 걸로. > join:여령기 bond:여령기+15 | 겨루기를 청한다 > 여령기: 하하! 이 사람 진짜네. 다음엔 안 봐줘요! > bond:여령기+22 fame+1`,
  간옹:`
@inn
간옹: 어, 앉게 앉게. 이 집 술은 셋째 잔부터 맛있어. 지금이 일곱째 잔이고.
주인공: 초면에 자리를 권하시니 고맙소만, 뉘시오?
간옹: 간옹. 말로 먹고사는 사람일세. 싸움 한 번 안 하고 성문을 연 적이 세 번쯤 있지.
주인공? 우리 군영에 와서 그 이야기를 마저 해 주시겠소? | 술은 매일 대접하겠다 > 간옹: 그 말 한마디면 됐네! 내일부터는 내 의자 하나 놔두게. 눕기 좋은 걸로. > join:간옹 item:명주+1 | 오늘은 이야기만 듣는다 > 간옹: 좋지. 옛날 옛적 탁현에 짚신장수가 하나 살았는데……. > bond:간옹+15`
}
const oldLoyalty={위:'북쪽',촉:'서쪽',오:'강동',한:'도성'}
function meet(id){
  const h=heroes[id],name=defaults[id].name,done=()=>{
    store()
    enterCity(state.seat)
    if(state.allies.includes(id))toast(`${h.name} 합류 · 출전 부대에 배치했습니다`)
  }
  if(meets[name])return playScene(`주막 · ${h.name}`,parseScript(meets[name],'inn'),done)
  const marks=[[lead,38,64],[id,62,70]],v=voices[name]||roleVoices[h.role]
  const opener=['잔이 하나 비어 있기에 앉았습니다. 방해가 되었습니까?','그 얼굴, 소문으로 듣던 분이군요.','조용한 자리를 찾아왔는데 주인보다 유명한 손님이 계셨군요.'][id%3]
  const answers={
    군주:'한 고을을 다스려 보았으나 천하는 혼자 다스리는 게 아니더이다. 그대의 뜻에 힘을 보태겠소.',창병:'돌려 말하지 않으셔서 좋습니다. 이 창, 오늘부터 여기 세워 두지요.',기병:'말은 문밖에 매어 두었습니다. 언제든 달릴 수 있습니다!',
    궁병:'저는 제가 본 것만 믿습니다. 방금 잔을 먼저 따라 주시는 것을 보았습니다.',방패병:'지킬 만한 분을 찾고 있었습니다. 여기 계셨군요.',책사:'세 가지를 여쭈려 했는데, 이미 다 답하셨습니다. 따르겠습니다.'}
  const lines=[
    ['inn',id,opener,marks],
    ['inn',lead,`${h.name}${titles[id]&&titles[id]!==h.name?`, 자는 ${titles[id]}`:''}. 이름은 익히 들었소. ${oldLoyalty[factions[id]]||factions[id]+' 땅'}에 계신 줄 알았는데.`,marks],
    ['inn',id,v[1],marks]
  ]
  const ask=['inn',lead,'(어떻게 할까?)',marks]
  ask.choice=[
    {label:'함께 천하를 걸어 보자고 청한다',reply:`${h.name}: ${answers[h.role]}`,effect:`join:${name} bond:${name}+10`},
    {label:'술을 사며 이야기를 듣는다 (금 60)',reply:`${h.name}: ${v[0]} 다음에는 제가 사지요.`,effect:`gold-60 bond:${name}+18`},
    {label:'다음을 기약한다',reply:`${h.name}: 인연이 있으면 또 뵙겠지요.`,effect:''}
  ]
  lines.push(ask)
  playScene(`주막 · ${h.name}`,lines,done)
}
// Comrades around one table. The first unheard pair whose members are both here speaks up.
const banter=[
  ['관우 장비',`
@inn
장비: 형님, 솔직히 말해 보시오. 화웅 벨 때 그 술, 식었소 안 식었소?
관우: 따뜻했다.
장비: 정말로? 병사들은 미지근했다던데?
관우: ……미지근했다. 어디 가서 말하지 마라.
장비: 으하하하! 여기 다 들었소!`],
  ['조운 황충',`
@inn
황충: 자룡, 자네는 왜 장가를 안 가나? 계양 태수가 형수를 소개했다면서.
조운: 천하에 여인은 많으나, 제 이름이 부끄러워질까 두려웠습니다.
황충: 허! 내 활보다 곧은 사람일세. 그래서 화살처럼 혼자구먼.`],
  ['제갈량 방통',`
@inn
방통: 와룡은 누워 있고 봉추는 병아리니, 우리 둘 다 이름은 참 볼품없지 않나?
제갈량: 누워 있으니 하늘이 보였고, 병아리니 날 일만 남았지.
방통: 자네 말은 늘 내 말보다 한 줄 길어. 그래서 술은 늘 내가 한 잔 더 마시지.`],
  ['장비 마초',`
@inn
마초: 가맹관의 그날 밤, 횃불이 몇 개였는지 기억하십니까?
장비: 천 개! 아니, 싸우느라 안 셌지. 자네는?
마초: 저도 안 셌습니다. 그날만은 아버지 생각을 하지 않았거든요.
장비: ……그럼 내일 또 붙자고! 횃불은 내가 사지!`],
  ['간옹 손건 미축',`
@inn
간옹: 간손미가 다 모였군. 자, 오늘 안건은 술값을 누가 내느냐일세.
손건: 화친하시지요. 제가 문서를 쓰겠습니다. 미축 공이 내는 걸로.
미축: 저는 매번 이 회담에서 집니다.`],
  ['감녕 능통',`
@inn
능통: 방울 좀 떼고 앉아라. 잔이 흔들린다.
감녕: 이 소리가 나야 내가 온 줄 알지. 뒤에서 놀라 칼 뽑지 말라고.
능통: ……이제는 안 뽑는다.
감녕: 알아. 그래서 안 떼는 거다.`],
  ['손책 주유',`
@inn
손책: 공근, 우리가 늙으면 뭘 하고 있을까?
주유: 자네는 사냥, 나는 거문고. 그리고 자네가 활로 내 악보를 맞히겠지.
손책: 하하! 그럼 오래 살아야겠군. 약속해.
주유: 자네나 약속하게.`],
  ['하후돈 하후연',`
@inn
하후연: 형님, 눈을 삼켰다는 소문 정말이오?
하후돈: 부모님이 주신 것이라 버릴 수 없었다.
하후연: ……맛은 어땠소?
하후돈: 너는 정말 매를 버는구나.`],
  ['조조 곽가',`
@inn
곽가: 승상, 내기하시겠습니까? 원소의 두 아들이 해를 넘기기 전에 싸웁니다.
조조: 자네와 내기해서 이긴 적이 없는데.
곽가: 그래서 술값이 굳습니다. 콜록…….
조조: 봉효, 이번엔 약으로 거세. 약을 마시면 내가 진 걸로 하지.`],
  ['손상향 여령기',`
@inn
손상향: 화극 무겁지 않아요? 나도 한번 들어 봐도 돼요?
여령기: 떨어뜨리면 발등 깨져요. ……오, 드네?
손상향: 흥, 활만 쏘는 줄 알았죠? 내일 새벽 훈련장!
여령기: 좋아요. 지는 사람이 아침밥.`],
  ['황월영 제갈량',`
@inn
황월영: 여보, 나무 소가 또 뒷걸음질해요.
제갈량: 혀를 돌리면 멈추지 않소?
황월영: 그건 어제 고쳤고요. 오늘은 울어요.
제갈량: ……우는 기능은 넣은 적이 없는데.`],
  ['허저 전위',`
@inn
전위: 자네가 소 꼬리를 끌었다며? 나는 깃대를 한 손으로 들었네.
허저: 밥 몇 그릇 먹고?
전위: 두 말.
허저: ……졌다. 형님으로 모시겠습니다.`]
]
function drinkTogether(){
  if(state.gold<60)return toast('술값 금 60이 부족합니다.')
  const mates=state.allies.filter(i=>i!==lead)
  if(!mates.length)return toast('함께 마실 동료가 아직 없습니다.')
  if(state.drank===dateKey())return toast('이번 달에는 이미 잔치를 열었습니다.')
  state.gold-=60
  state.drank=dateKey()
  const names=new Set(state.allies.map(i=>defaults[i].name))
  const talk=banter.find(([who])=>!state.seen.includes('b:'+who)&&who.split(' ').every(n=>names.has(n)))
  let lines
  if(talk){state.seen.push('b:'+talk[0]);lines=parseScript(talk[1],'inn')}
  else{
    const start=chance(9,mates.length),guests=[...mates.slice(start),...mates.slice(0,start)].slice(0,3)
    const marks=[[lead,32,64],...guests.map((g,i)=>[g,[50,68,59][i],i%2?60:70])]
    lines=[['inn',lead,'오늘은 직위도 군령도 문밖에 두고 오시오. 여기 있는 건 술친구뿐이오.',marks],
      ...guests.map(g=>['inn',g,(voices[defaults[g].name]||roleVoices[heroes[g].role])[1],marks]),
      ['inn',201,'안주는 덤입니다! 이렇게 웃는 소리를 들은 게 얼마 만인지.',[[lead,32,64],[201,62,60]]]]
  }
  for(const i of state.deployed)befriend(i,6)
  store()
  playScene('주막의 밤',lines,()=>{enterCity(state.seat);toast('출전 장수 전원 친밀도 +6')})
}
function tavern(){
  const guests=tavernGuests()
  panel('주막',`<div class="brief"><img src="${art[201]}" alt=""><div><b>주막 주인</b><p>${rumour()}</p></div></div>
    <button class="plan" id="feast">동료들과 한잔한다<small>금 60 · 출전 장수 전원 친밀도 +6 · 매달 한 번</small></button>
    <h4>묵고 있는 손님</h4><div class="officerList">${guests.map(i=>`<button data-guest="${i}"><img src="${face(i)}" alt=""><span>${heroes[i].name} · ${heroes[i].role}<small>${factions[i]} · 무력 ${heroes[i].force} 통솔 ${heroes[i].guard}</small></span><b>합석 ›</b></button>`).join('')||'<p>이름난 인재가 모두 이 군영에 모였습니다.</p>'}</div>
    <p>손님은 매달 바뀝니다. 관청의 ‘인재 등용’에서는 모든 장수를 바로 부를 수 있습니다.</p>`)
  $('#feast').onclick=()=>{$('#panel').close();drinkTogether()}
  for(const b of document.querySelectorAll('[data-guest]'))b.onclick=()=>{$('#panel').close();meet(+b.dataset.guest)}
}
// Monthly incidents wait in the town until visited, and never repeat before the list runs out.
const incidents={
  호랑이:['호랑이 발자국',`
@village
아낙: 뒷산에 호랑이가 내려왔어요! 나무하러 간 아이가 아직 안 돌아왔습니다!
병사: 스무 명을 모았습니다만, 솔직히 다리가 떨립니다.
주인공? 날이 저물기 전에 움직여야 한다. | 내가 직접 앞장선다 > 아낙: 아이가 나무 위에 있었어요! 장군님이 이름을 불러 주셔서 울음을 그쳤대요. > fame+3 | 북과 횃불로 쫓아낸다 > 병사: 밤새 북을 쳤더니 호랑이보다 제가 더 놀랐습니다. 무사합니다! > reserve+30 fame+1`],
  가뭄:['마른 우물',`
@village
마을 어른: 석 달째 비가 없습니다. 우물 바닥에서 하늘이 비칩니다.
어부: 강에서 물길을 끌어오면 됩니다만, 돈과 사람이 듭니다.
주인공? (논이 갈라지는 소리가 들린다) | 금을 들여 물길을 낸다 > 마을 어른: 물이다! 물이 들어온다! 이 물길에 장군의 이름을 붙이겠습니다! > gold-150 rice+320 fame+2 | 군사들이 물동이를 나른다 > 병사: 어깨가 다 벗겨졌지만 웃는 얼굴을 보니 싸움보다 낫습니다. > reserve-20 fame+3 | 창고를 열어 나눈다 > 노파: 이 은혜를 언제 다 갚누. 만두라도 받아 가시게. > rice-120 fame+3 item:만두+4`],
  도둑:['창고의 도둑',`
@court
병사: 군량을 훔치던 자를 잡았습니다! 군법대로면 목을 베어야 합니다.
피난민: ……동생들이 닷새를 굶었습니다. 벌은 달게 받겠습니다. 다만 이 쌀만은 전해 주십시오.
주인공? (사내의 손에는 쌀 한 줌뿐이다) | 창고지기로 삼는다 > 피난민: 배고픈 도둑의 마음은 제가 압니다. 한 톨도 새지 않게 하겠습니다! > rice+160 fame+2 | 군법을 세우되 동생들은 돌본다 > 병사: 엄하면서도 따뜻한 판결이라고 다들 수군거립니다. > reserve+50 rice-40 | 모른 척 놓아준다 > 피난민: 반드시…… 반드시 갚으러 오겠습니다. > rice-30 fame+1`],
  명마:['날뛰는 말',`
@village
상인: 이놈이 하루 천 리를 간다는데 아무도 못 탑니다! 다섯 명이 떨어졌어요!
대장장이: 저 눈 좀 보십시오. 성난 게 아니라 겁먹은 눈입니다.
주인공? (말이 코를 불며 앞발을 구른다) | 천천히 다가가 물을 먹인다 > 상인: 허, 세상에. 고개를 묻네요. 말이 주인을 골랐으니 값은 깎아 드리지요. > gold-120 reserve+20 bond:조운+10 fame+1 | 훌쩍 올라탄다 > 대장장이: 으악! ……어, 안 떨어지셨네? 온 성이 구경 나왔습니다! > fame+3`],
  축제:['등불 놀이',`
@gate
아낙: 정월도 아닌데 등을 달았어요. 살아 있는 날이 명절이라고요!
서생: 등에 소원을 적어 띄웁니다. 장군께서도 한 줄 쓰시지요.
주인공? (붓을 들었다) | 「모두 집으로 돌아가기를」 > 서생: 글씨를 읽은 사람마다 말이 없어졌습니다. 저 등은 제일 멀리 날아갔습니다. > fame+3 item:명주+1 | 「함께 웃을 날이 많기를」 > 아낙: 오늘이 그날이네요! 자, 이것 좀 드세요! > item:만두+3 bond:손상향+5 | 「한 하늘 아래 하나의 나라」 > 병사: 저희도 같은 걸 썼습니다! 글자는 틀렸지만요! > reserve+70`],
  점괘:['거리의 점술가',`
@gate
점술가: 멈추시오. 그대 뒤에 그림자가 둘이오. 하나는 이룰 것이고, 하나는 잃을 것이오.
주인공? (점술가가 대나무 통을 내민다) | 이룰 것을 묻는다 > 점술가: 혼자서는 못 이루오. 곁에 앉은 사람의 이름을 먼저 외우시오. > fame+2 | 잃을 것을 묻는다 > 점술가: 허허, 그걸 묻는 사람은 덜 잃지. 이 약을 품고 다니시오. > item:회생단+1 | 웃으며 복채만 준다 > 점술가: 복채가 후하면 점괘도 후해지는 법! 오늘은 대길이오! > gold-50 item:신령주+1`],
  상단:['비를 만난 상단',`
@gate
상인: 폭우에 수레가 무너졌습니다. 사흘만 창고를 빌려 주시면 물건의 일부를 드리겠습니다.
병사: 적의 첩자일 수도 있습니다. 어찌할까요?
주인공? (비에 젖은 짐꾼들이 떨고 있다) | 따뜻한 국부터 내준다 > 상인: 평생 여러 성을 다녔지만 짐보다 사람을 먼저 들인 곳은 처음입니다. > gold+220 fame+2 rice-30 | 짐을 살핀 뒤 들인다 > 상인: 당연한 일입니다. 여기, 약속한 물건입니다. > item:화염병+2 item:연막탄+1`],
  편지:['글 모르는 병사',`
@camp
병사: 저…… 편지 한 장만 써 주실 수 있습니까? 어머니께 살아 있다고만.
주인공: 부르시오. 받아 적겠소.
병사: 밥은 잘 먹고…… 아니, 요즘 조금 모자라지만 그건 빼 주십시오. 장군이 좋은 분이라고, 그건 꼭 써 주십시오.
주인공? (편지를 접으며 무어라 할까) | 봄에 휴가를 약속한다 > 병사: 정말입니까! 이 소식에 온 부대가 창을 닦습니다! > reserve+40 fame+2 | 군량을 넉넉히 풀라 이른다 > 병사: 그럼 밥 이야기도 써 주십시오. 배부르다고! > rice-80 fame+3`],
  의원:['역병의 소문',`
@village
노파: 아랫마을에 열병이 돌아. 의원은 다들 도망갔지 뭐야.
서생: 물을 끓여 마시게 하고 앓는 사람을 따로 눕혀야 합니다. 책에서 읽었습니다!
주인공? 지금 가장 필요한 것은? | 약재를 사들인다 > 노파: 손주 열이 내렸어! 이 약초, 남은 건 자네가 가져가게. > gold-120 item:상처약+3 fame+3 | 서생에게 전권을 준다 > 서생: 책이 사람을 살리는 걸 처음 보았습니다. 저도, 이 군영에서 일하겠습니다. > fame+2 item:서책+1`],
  결투:['장터의 주먹다짐',`
@gate
대장장이: 말리지 마쇼! 이 사기꾼이 무쇠를 강철이라 속여 팔았다고!
상인: 저도 속은 겁니다! 억울합니다!
주인공? (구경꾼이 두 사람을 둘러싸고 있다) | 두 사람을 주막에 앉힌다 > 상인: 술 세 잔에 진짜 사기꾼의 이름이 나왔습니다! 잡으러 가시지요! > gold+140 fame+1 | 칼을 직접 부딪쳐 시험한다 > 대장장이: 허, 두 동강이 났네. 이제 다들 제 강철만 찾겠군요. 이건 답례입니다. > item:용기주+1 item:철벽부+1`]
}
function drawIncident(){
  if(state.incident)return
  if(chance(41,10)<3)return
  let pool=Object.keys(incidents).filter(k=>!state.seen.includes('i:'+k))
  if(!pool.length){state.seen=state.seen.filter(k=>!k.startsWith('i:'));pool=Object.keys(incidents)}
  state.incident=pool[chance(43,pool.length)]
}
function playIncident(){
  const key=state.incident,[title,text]=incidents[key]
  state.seen.push('i:'+key)
  delete state.incident
  playScene(title,parseScript(text,'gate'),()=>{
    store()
    enterCity(state.seat)
  })
}
// Townspeople stand on road tiles away from the building labels.
const folkSpots=[[57,37],[41,36],[71,31],[36,48]]
function populateTown(){
  const city=$('.cityart')
  const mates=state.allies.filter(i=>i!==lead),people=Object.keys(folkLines).map(Number).filter(i=>i<900)
  const cast=[people[chance(11,people.length)],people[(chance(11,people.length)+4)%people.length]]
  for(let k=0;k<2&&k<mates.length;k++)cast.push(mates[(chance(13,mates.length)+k*Math.max(1,Math.floor(mates.length/2)))%mates.length])
  const neighbour=kinInTown()
  if(neighbour)cast[1]=neighbour
  ;[...new Set(cast)].forEach((id,i)=>{
    const actor=makeActor(id),[x,y]=folkSpots[i]
    actor.classList.add('folk')
    actor.classList.toggle('faceLeft',x>50)
    placeWalker(actor,[x,y])
    city.append(actor)
    const b=document.createElement('button')
    b.className='folkTag'+(kinPeople[id]?' home':heroes[id]?' mate':'')
    b.dataset.folk=id
    b.textContent=castName(id)
    b.style.cssText=`left:${x}%;top:${y}%`
    b.onclick=()=>kinPeople[id]?kinTalk(id,()=>{enterCity(state.seat);kinDoor(id)}):heroes[id]?talkTo(id,()=>enterCity(state.seat)):chat(id)
    city.append(b)
  })
  if(state.incident){
    const b=document.createElement('button')
    b.id='incident'
    b.innerHTML=`<i>!</i>${incidents[state.incident][0]}`
    b.onclick=playIncident
    $('#inside').append(b)
  }
}
