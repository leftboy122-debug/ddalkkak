let aiming=false,commandOpen=false
let cols,rows,exitCell,aidCell,terrain,overview=false,showThreat=false,fieldZoom=1
const tile=(x,y)=>y*cols+x
const distance=(a,b)=>Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols))
let units,active,round,locked,casting,shield,woods,walls,rocks,river,bridges,blocked,ambush,duelled,wonDuel,aid
const alive=enemy=>units.filter(u=>u.hp>0&&u.enemy===enemy)
const occupant=pos=>units.find(u=>u.hp>0&&u.pos===pos)
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const cellAt=p=>$('#field').children[p]
const chief=()=>units.find(u=>u.boss)
const escapeGoal=()=>isStory()&&currentArc().task==='돌파'
const canSiege=()=>terrain.depots.length>0&&!escapeGoal()&&!defenseMission()
const siegeWon=()=>canSiege()&&terrain.taken.length===2&&occupant(terrain.hq)?.enemy===false
const battleGoal=()=>canSiege()?`적장 격파 또는 보급창 ${terrain.taken.length}/2 확보 후 적 본영 점령`:goal()
function configureField(saved){
  // Older saves retain their original coordinates, objectives and terrain.
  cols=saved?saved.cols||(saved.terrain?28:12):64
  rows=saved?saved.rows||(saved.terrain?22:10):50
  exitCell=tile(cols/2,0)
  aidCell=cols===12?77:cols===28?tile(13,15):tile(31,38)
  terrain=saved?.terrain||{hills:[],forts:[],depots:[],taken:[],camp:-1,hq:-1}
  overview=showThreat=false
  fieldZoom=1
  $('#threat').setAttribute('aria-pressed','false')
  if(saved)return
  const wide=escapeGoal()||['적벽','강하','유수','한수'].includes(places[selected].name)||selected%3===1
  const defense=defenseMission(),bend=selected%3-1
  const line=defense?36:14
  terrain.hq=tile(32,5)
  terrain.camp=tile(32,43)
  terrain.depots=[tile(13+bend,18),tile(50+bend,18)]
  terrain.forts=[[22,line],[31,line],[41,line],[13+bend,30],[50+bend,30],[31,29],[26,35],[37,35],
    [19,10],[44,10],[31,20],[32,8]].map(([x,y])=>tile(x,y))
  walls=[]
  for(let x=16;x<=47;x++)if(![21,22,30,31,32,33,41,42].includes(x))walls.push(tile(x,line))
  for(const x of [25,39])for(let y=3;y<=8;y++)walls.push(tile(x,y))
  for(let x=26;x<=38;x++)if(Math.abs(x-32)>1)walls.push(tile(x,8))
  river=[];bridges=[]
  const crossings=[6,13+bend,22,31,32,41,50+bend,57]
  for(let x=0;x<cols;x++){
    const y=23+Math.round(1.6*Math.sin((x-32)*.21+bend*.7))
    for(let dy=0;dy<(wide?4:2);dy++)
      (crossings.includes(x)?bridges:river).push(tile(x,y+dy))
  }
  const area=(x,y,rx,ry)=>{
    const cells=[]
    for(let v=-ry;v<=ry;v++)for(let u=-rx;u<=rx;u++)
      if((u/rx)**2+(v/ry)**2<=1)cells.push(tile(x+u,y+v))
    return cells
  }
  const reserved=new Set([...walls,...river,...bridges,...terrain.forts,...terrain.depots,terrain.camp,terrain.hq,exitCell,aidCell])
  const ridges=groups=>groups.flatMap(args=>area(...args)).filter(p=>!reserved.has(p)&&!crossings.includes(p%cols))
  rocks=ridges([[5,4,5,4],[58,4,5,4],[18+bend,5,3,4],[45+bend,5,3,4],
    [3,16,3,6],[60,16,3,6],[18+bend,19,2,3],[45+bend,19,2,3],[26,21,2,3],[37,21,2,3],
    [4,35,4,8],[59,35,4,8],[17+bend,32,3,4],[46+bend,32,3,4],[21,42,3,5],[42,42,3,5],
    [11,46,6,3],[52,46,6,3],[29,48,2,1],[37,48,2,1]])
  blocked=new Set([...rocks,...walls,...river])
  terrain.hills=ridges([[10,12,3,2],[53,12,3,2],[24,11,2,2],[39,11,2,2],[26,17,2,2],[37,17,2,2],
    [10,21,2,2],[53,21,2,2],[28,28,2,2],[35,28,2,2],[24,32,2,2],[39,32,2,2],
    [11,37,3,3],[52,37,3,3],[26,39,2,1],[37,39,2,1],[28,5,1,2],[36,5,1,2]]).filter(p=>!blocked.has(p))
  woods=[]
  for(let i=0;i<rows*cols;i++){
    const x=i%cols,y=Math.floor(i/cols)
    if(reserved.has(i)||blocked.has(i)||terrain.hills.includes(i)||x>=30&&x<=33||crossings.includes(x))continue
    if(x===0||x===cols-1||y===0||y===rows-1||Math.sin(x*.83+y*.42+selected)+Math.cos(y*.91-x*.3)>1.06)woods.push(i)
  }
}
function ground(pos){
  if(pos===aidCell&&isStory()&&!aid)return '길잡이 · 체력 +24, 2턴 내 구출 시 복병 차단'
  if(pos===exitCell&&escapeGoal())return '돌파 지점 · 주인공 도달 시 승리'
  if(terrain.depots.includes(pos))return terrain.taken.includes(pos)?'확보한 보급창 · 적 공격 −4':'보급창 · 이동 확정 시 적 공격 −4, 예비병 +60'
  if(pos===terrain.hq)return '적 본영 · 방어 +6'+(canSiege()?' · 보급창 2곳 확보 후 점령하면 승리':'')
  if(pos===terrain.camp)return '아군 군영 · 주변 1칸 아군 매 턴 체력 +24'
  if(terrain.forts.includes(pos))return '진지 · 방어 +12'
  if(terrain.hills.includes(pos))return '산 · 방어 +7, 궁병 사거리 +1, 이동 2'
  if(bridges.includes(pos))return '다리 · 방어 −6'
  if(woods.includes(pos))return '숲 · 방어 +6, 기병 이동 2'
  if(rocks.includes(pos))return '돌산 · 통행 불가'
  if(river.includes(pos))return '강 · 다리로만 건널 수 있음'
  if(walls.includes(pos))return '성벽 · 통행 불가'
  return '들판 · 이동 1'
}
const cover=p=>terrain.forts.includes(p)?12:terrain.hills.includes(p)?7:woods.includes(p)||p===terrain.hq?6:bridges.includes(p)?-6:0
const moveCost=(u,p)=>terrain.hills.includes(p)||u.role==='기병'&&woods.includes(p)?2:1
const attackOf=u=>u.attack-(u.enemy?terrain.taken.length*4:0)
function secureDepot(u){
  if(u.enemy||!u.hp||!terrain.depots.includes(u.pos)||terrain.taken.includes(u.pos))return
  terrain.taken.push(u.pos)
  state.reserve+=60
  $('#log').textContent=`보급창 ${terrain.taken.length}/2 확보 · 적 공격 −${4*terrain.taken.length} · 예비병 +60`
  toast($('#log').textContent)
}
let delegated=false,orderTimer
function delegate(on){
  clearTimeout(orderTimer)
  delegated=on
  if(on)closeFoe()
  $('#delegate').textContent=on?'중지':'위임'
  $('#command').disabled=on||locked||!active
  $('#delegate').setAttribute('aria-pressed',String(on))
  $('#field').inert=$('#orders').inert=$('#mapNames').inert=on||locked
  $('#pass').disabled=$('#retreat').disabled=$('#battle .openMenu').disabled=locked||on
  $('#fieldSave').disabled=$('#fieldLoad').disabled=$('#inspect').disabled=$('#unitList').disabled=locked||on
  if(on&&!locked&&active)orderTimer=setTimeout(autoOrder,state.deployed.length>15?25:240)
}
async function autoOrder(){
  if(!delegated||locked||!active)return
  const unit=active
  locked=true
  casting=false
  delegate(true)
  const escape=escapeGoal()&&unit===units[0]
  const targets=alive(true)
  const paths=reachable(unit,cols*rows)
  let best=Infinity,route=[]
  if(!unit.moved){
    for(const [pos,path] of paths){
      const reach=range(unit,pos)
      const cost=escape?distance(pos,exitCell)*4+path.cost:
        Math.min(...targets.map(t=>4*Math.max(0,distance(pos,t.pos)-reach)+path.cost+
          (t.boss&&!defenseMission()&&!escapeGoal()?0:2)))-cover(pos)*.12
      if(cost<best){best=cost;route=path}
    }
  }
  if(route.length){
    unit.origin=unit.pos
    await walk(unit,marchSteps(unit,route))
    unit.moved=true
    if(checkEnd())return
    if(unit.pos===aidCell&&isStory()&&!aid)rescue(false)
  }
  locked=false
  if(!delegated)return render()
  const team=alive(false)
  const focus=targets.slice().sort((a,b)=>Number(b.boss)-Number(a.boss)||a.hp-b.hp)
  const hitTarget=focus.find(t=>inRange(unit,t))
  const role=unit.role
  if(unit.mp){
    if(role==='군주'&&team.some(a=>a.hp<a.max*.62)||role==='창병'&&hitTarget||
       role==='방패병'&&!shield&&targets.some(t=>distance(unit.pos,t.pos)<=4))return magic()
    if(['기병','책사','궁병'].includes(role)){
      casting=true
      const target=focus.find(t=>inRange(unit,t))
      if(target)return strike(target)
      casting=false
    }
  }
  if(hitTarget)return strike(hitTarget)
  unit.waiting=true
  finishAction()
}
function marchSteps(u,route){
  let left=u.move
  const steps=[]
  for(const p of route){
    left-=moveCost(u,p)
    if(left<0)break
    steps.push(p)
  }
  return steps
}
function reachable(u,limit){
  const occupied=new Set(units.filter(v=>v.hp>0).map(v=>v.pos))
  const paths=new Map([[u.pos,Object.assign([],{cost:0})]])
  const buckets=[[u.pos]]
  for(let cost=0;cost<buckets.length;cost++){
    for(const pos of buckets[cost]||[]){
      const path=paths.get(pos)
      if(path.cost!==cost||cost>=limit)continue
      for(const n of [pos-cols,pos+cols,pos+1,pos-1]){
        if(n<0||n>=cols*rows||distance(pos,n)!==1||blocked.has(n)||occupied.has(n))continue
        const next=cost+moveCost(u,n)
        if(next>limit||paths.get(n)?.cost<=next)continue
        // Long-range planning needs total cost but only this turn's steps.
        paths.set(n,Object.assign(cost>=u.move?path.slice():[...path,n],{cost:next}))
        ;(buckets[next]??=[]).push(n)
      }
    }
  }
  return paths
}
function damage(a,b){
  const adv={창병:'기병',기병:'궁병',궁병:'창병',책사:'방패병'}
  const rate=adv[a.role]===b.role?1.3:1
  const def=defenseOf(b)
  return Math.max(4,Math.round(attackOf(a)*rate)-def)
}
function range(u,p=u.pos){
  return attackRange(u,p,casting&&u===active)
}
function attackRange(u,p,skill=false){
  const base=skill?(u.role==='기병'?3:4):classes[u.role].range
  return base+(gear(u).reach||0)+(u.role==='궁병'&&terrain.hills.includes(p)?1:0)
}
function skillText(u){
  const {desc}=classes[u.role]
  if(['군주','방패병'].includes(u.role))return desc
  const r=attackRange(u,u.pos,['기병','궁병','책사'].includes(u.role))
  return desc.replace(/두 칸|세 칸/,r+'칸').replace('사거리 4','사거리 '+r)
}
const defenseOf=u=>u.defense+cover(u.pos)+(u.waiting?6:0)
function meters(u){
  const bar=(label,num,max)=>`<span style="--fill:${100*num/max}%">${label} ${num}/${max}</span>`
  return `<span class="meters">${bar('체력',u.hp,u.max)}${u.enemy?'':bar('병법',u.mp,u.maxMp??spellCount(u))}</span>`
}
const inRange=(a,b)=>distance(a.pos,b.pos)<=range(a)
function threatZone(){
  const danger=new Set()
  if(!showThreat||locked)return danger
  for(const enemy of alive(true)){
    if(enemy.stunned)continue
    for(const p of reachable(enemy,enemy.move).keys()){
      const r=range(enemy,p)
      for(let y=-r;y<=r;y++)for(let x=Math.abs(y)-r;x<=r-Math.abs(y);x++){
        const n=p+y*cols+x
        if(n>=0&&n<cols*rows&&distance(n,p)<=r&&!blocked.has(n))danger.add(n)
      }
    }
  }
  return danger
}
function render(){
  $('#turn').innerHTML=`<b>${mission()}</b><b><i>턴 수</i>${round} / ${defenseMission()?5:18}</b>`
  closeFoe()
  delegate(delegated)
  saveBattle()
  const paths=active&&!active.moved&&!casting?reachable(active,active.move):new Map()
  const danger=threatZone()
  const field=$('#field')
  if(field.children.length!==rows*cols){
    field.innerHTML=Array.from({length:rows*cols},(_,i)=>`<button class="cell" data-pos="${i}"></button>`).join('')
  }
  const cells=field.children
  const present=new Map(units.filter(u=>u.hp>0).map(u=>[u.pos,u]))
  const reach=active?range(active):0
  for(let i=0;i<rows*cols;i++){
    const unit=present.get(i)
    const canAttack=active&&(!unit||unit.enemy)&&distance(active.pos,i)<=reach&&!blocked.has(i)
    const target=canAttack&&unit
    const mark=target?'target':unit&&unit===active?'active':!unit&&paths.has(i)?'move':''
    const label=unit?`${unit.name} 체력 ${unit.hp}`:`${Math.floor(i/cols)+1}행 ${i%cols+1}열`
    const site=i===aidCell&&isStory()&&!aid?'구출':i===exitCell&&escapeGoal()?'돌파':i===terrain.camp?'군영':i===terrain.hq?'적 본영':
      terrain.depots.includes(i)?terrain.taken.includes(i)?'확보':'보급창':terrain.forts.includes(i)?'진지':''
    const cell=cells[i],style=`cell ${mark}${canAttack&&!unit&&(casting||aiming)?' reach':''}${target&&(casting||aiming)?' aimed':''}${danger.has(i)?' risk':''}`
    if(cell.className!==style)cell.className=style
    if(!unit&&!site&&!cell.firstChild&&cell.hasAttribute('aria-label'))continue
    const stamp=unit?`${label}:${unit.max}:${unit.done}:${unit.stunned}:${unit.left}:${unit.role}:${unit.enemy}:${unit.boss}:${unit.id}:${site}`:site
    if(cell.stamp===stamp&&!cell.style.zIndex)continue
    cell.stamp=stamp
    cell.style.zIndex=''
    cell.setAttribute('aria-label',`${label} ${ground(i)}`)
    cell.innerHTML=`${site?`<b class="site ${i===terrain.hq?'hostile':i===terrain.camp||terrain.taken.includes(i)?'held':site==='진지'?'outpost':''}">${site}</b>`:''}${unit?`
      <span class="piece ${unit.enemy?'enemy':''} ${unit.done?'done':''} ${unit.boss?'boss':''}">
        ${soldier(unit)}${unit.boss?'<em>帥</em>':''}<small>${unit.stunned?'혼란':unit.name}</small>
        <i style="width:${100*unit.hp/unit.max}%"></i></span>`:''}`
  }
  $('#supply span').textContent=terrain.depots.length?`보급${terrain.taken.length}/2`:'지형'
  miniature(false)
  if(overview)mapNames()
  const orders=$('#orders')
  const inspect=$('#inspect')
  if(!active){
    inspect.innerHTML=`<span class="fieldName"><b>${locked?'적군 행동 중':'명령 대기'}</b><small>아군 ${alive(false).length} · 적군 ${alive(true).length}</small></span>`
    orders.hidden=true
    orders.replaceChildren()
    return
  }
  const skill=classes[active.role]
  inspect.innerHTML=`<img alt=""><span class="fieldName"><b>${active.name}</b> Lv.${active.level}
    <small>${active.role} · ${ground(active.pos).split(' · ')[0]}</small></span>${meters(active)}<span class="infoSeal">정보</span>`
  inspect.querySelector('img').src=face(active.id)
  const single=casting||aiming,row=(key,pic,label,off)=>`<button id="${key}" ${off?'disabled':''}>${toolIcon(pic)}<span>${label}</span>${toolIcon(pic)}</button>`
  const near=alive(true).some(u=>distance(active.pos,u.pos)<=attackRange(active,active.pos))
  orders.hidden=overview||!(commandOpen||single||active.moved)
  orders.innerHTML=single?row(casting?'magic':'aimOff','back','취소'):
    row('attackOrder','sword','공격',!near)+row('magic','leaf',`${skill.skill} ${active.mp}`,!active.mp)+
    (active===units[0]&&!active.used?row('special','star',heroArt()[0]):'')+
    row('useItem','bag','도구')+row('rest','heart','보충')+row('wait','boot','대기')+
    row('undo','back',active.moved?'이동 취소':'닫기',active.moved&&occupant(active.origin))
  placeBeside(orders,active.pos)
  if($('#magic'))$('#magic').onclick=magic
  if(single){
    if(aiming)$('#aimOff').onclick=()=>{aiming=false;render()}
    return
  }
  $('#attackOrder').onclick=()=>{
    aiming=true
    $('#log').textContent=`붉은 칸의 적을 고르십시오 · 사거리 ${reach}칸`
    render()
    const foes=alive(true).filter(u=>inRange(active,u))
    if(foes.length===1)targetDialog(foes[0])
  }
  $('#useItem').onclick=itemMenu
  $('#wait').onclick=()=>{active.waiting=true;finishAction()}
  $('#undo').onclick=()=>{
    commandOpen=false
    if(!active.moved)return render()
    active.pos=active.origin;active.left=active.originLeft;active.moved=casting=false
    render()
    center(active.pos)
  }
  $('#rest').onclick=()=>{
    const n=Math.min(state.reserve,active.max-active.hp,55)
    if(!n)return toast('체력이 가득 찼거나 예비병이 부족합니다.')
    active.hp+=n
    battleEffects.show(active,active,'보충',n)
    state.reserve-=n
    store()
    $('#log').textContent=`병력 ${n} 보충 · 예비병 ${state.reserve}명`
    finishAction()
  }
  if($('#special'))$('#special').onclick=()=>notice(heroArt()[0],heroArt()[1]+'<br>전투당 한 번 사용할 수 있습니다.','병법 사용',power)
}
function power(){
  const team=alive(false),foes=alive(true)
  const heal=(u,n)=>u.hp=Math.min(u.max,u.hp+n)
  const near=foes.slice().sort((a,b)=>distance(a.pos,active.pos)-distance(b.pos,active.pos))
  const name=heroArt()[0]
  const strikeArt=(u,amount)=>hit(active,u,amount,name)
  battleEffects.show(active,active,name)
  if([0,3,5,8,10,11,12].includes(heroArtKind()))for(const unit of team)if(unit!==active)battleEffects.show(active,unit,name)
  if([6,10].includes(heroArtKind()))for(const unit of foes)battleEffects.show(active,unit,name)
  active.used=true
  switch(heroArtKind()){
    case 0: units.filter(u=>!u.enemy).forEach(u=>{
      if(!u.hp&&occupant(u.pos)){
        const free=Array.from({length:cols*rows},(_,i)=>i).filter(i=>!blocked.has(i)&&!occupant(i))
        u.pos=free.sort((a,b)=>distance(a,u.pos)-distance(b,u.pos))[0]
        u.moved=false
      }
      heal(u,55)
    });break
    case 1: near.slice(0,2).forEach(u=>strikeArt(u,active.attack));break
    case 2: near.filter(u=>distance(u.pos,active.pos)<=3).forEach(u=>{strikeArt(u,25);u.stunned=true});break
    case 3: strikeArt(foes.sort((a,b)=>a.hp-b.hp)[0],active.attack);team.forEach(u=>heal(u,25));break
    case 4: strikeArt(foes.sort((a,b)=>b.hp-a.hp)[0],100);break
    case 5: foes.forEach(u=>strikeArt(u,30));team.forEach(u=>u.move++);break
    case 6: foes.forEach(u=>u.stunned=true);break
    case 7: foes.forEach(u=>strikeArt(u,woods.includes(u.pos)?65:32));break
    case 8: team.forEach(u=>{u.defense+=8;heal(u,30)});break
    case 9: active.attack+=20;strikeArt(near[0]);break
    case 10: foes.forEach(u=>u.defense-=8);team.forEach(u=>u.attack+=8);break
    case 11: team.forEach(u=>{u.moved=u.done=false;u.mp=u.maxMp??spellCount(u)});break
    case 12: team.forEach(u=>{u.attack+=12;u.move++});break
  }
  $('#log').textContent=`${active.name} · ${heroArt()[0]} 발동!`
  finishAction()
}
function difficulty(){
  if(sortie==='life')return lifePower()
  if(sortie==='world')return worldPower()
  if(state.realm&&sortie!=='practice')return victories()+Math.min(4,Math.floor(state.realm.turn/6))+(warlord()?1:0)
  return sortie==='practice'?0:isStory()?state.tale?6+Math.round(state.chapter*1.6):Math.max(0,state.chapter-(state.ease||0)):Math.min(24,state.owned.length-1)
}
function foe(role,pos,boss=false){
  const n=difficulty()
  const rival=warlord()
  if(boss&&rival)role=rival.role
  const name=boss?(isStory()?currentArc().foe:rival?.lord||(sortie==='practice'?'교위':'태수')):role
  const elite=rival?.role===role
  const hp=(boss?94:48)+n*4+(elite&&role==='창병'?32:0)
  const id=boss&&rival?.id||(boss&&isStory()&&state.tale?idOf(name):heroes.findIndex(h=>h?.name===name))
  return {name,role,pos,boss,id:id<0?18:id,regional:!!rival&&sortie!=='world',enemy:true,hp,max:hp,attack:(boss?45:37)+2*n+(elite?({궁병:6,책사:8})[role]||0:0),
    defense:(role==='방패병'?16:10)+n+(elite&&role==='방패병'?8:0),move:role==='기병'?elite?8:7:5}
}
function formationCells(count){
  const rush=strategy==='rush'
  const initial=rush?[[31,37],[26,35],[37,35],[29,37],[34,37]]:[[31,41],[29,40],[33,40],[29,42],[33,42]]
  const cells=initial.map(([x,y])=>tile(x,y))
  if(count<=cells.length)return cells.slice(0,count)
  // Leave open ranks, central lanes and the rescue/ambush squares clear.
  const reserved=new Set([...cells,terrain.camp,aidCell,tile(39,34),tile(25,40)])
  const choices=[]
  for(let y=34;y<rows;y+=2)for(let x=4;x<cols-4;x++){
    const p=tile(x,y)
    if(y===36||blocked.has(p)||reserved.has(p)||x===31||x===32||x%6===0)continue
    choices.push({p,score:Math.abs(x-31.5)+Math.abs(y-(rush?37:41))*3+(y===34&&!rush?100:0)})
  }
  choices.sort((a,b)=>a.score-b.score)
  // Reserve continuous paths to the front before placing any additional soldiers.
  const adjacent=p=>[p-1,p+1,p-cols,p+cols]
  const occupied=new Set([...cells,...choices.map(c=>c.p)]),free=new Set([tile(31,33)])
  for(const p of free)for(const q of adjacent(p)){
    if(q>=29*cols&&q<rows*cols&&distance(p,q)===1&&!occupied.has(q)&&!blocked.has(q))free.add(q)
  }
  return cells.concat(choices.filter(c=>adjacent(c.p).some(q=>free.has(q))).slice(0,count-cells.length).map(c=>c.p))
}
// A long campaign gathers a great host, so the other side brings one as well.
function moreFoes(near){
  const extra=Math.min(9,Math.floor((state.deployed.length-7)/2)),roles=['창병','궁병','기병','방패병','책사'];let k=0
  for(let r=2;r<9&&k<extra;r++)for(const p of near){
    if(k>=extra)break
    for(const q of [p-r,p+r]){const y=Math.floor(q/cols);if(k<extra&&y===Math.floor(p/cols)&&!blocked.has(q)&&!woods.has?.(q)&&!units.some(u=>u.pos===q)&&!near.includes(q)){units.push(foe(roles[k%5],q));k++}}
  }
}
function start(){
  if(sortie==='conquest'&&!canInvade(selected))return toast('현재 공략할 수 없는 거점입니다.')
  if(sortie!=='practice'&&sortie!=='relief'&&sortie!=='life'){
    if(state.rice<60)return toast('군량 60이 필요합니다. 입성 후 다음 달로 진행하세요.')
    state.rice-=60
    store()
  }
  tone(340)
  viewScreen('battle')
  configureField()
  const layout=formationCells(state.deployed.length)
  const synergies=activeBonds()
  units=state.deployed.map((id,i)=>{
    const h=heroes[id],a=calculated(h)
    a.move=h.move+3+(h.role==='기병'?2:0)+(gear(h).move||0)
    a.mp=spellCount(h)
    for(const [,team,buff] of synergies)if(team.split(' ').includes(h.name)){
      for(const [key,n] of Object.entries(buff))a[key==='hp'?'max':key]+=n
    }
    // Letters from home are carried under the breastplate.
    if(id===lead)for(const [key,n] of Object.entries(kinPerks()))if(key!=='regen')a[key==='hp'?'max':key]+=n
    if(strategy==='rush')a.attack+=7
    if(strategy==='guard')a.defense+=5
    if(strategy==='scout')a.move++
    return {...h,...a,id,enemy:false,maxMp:a.mp,hp:a.max,pos:layout[i]}
  })
  const rival=warlord()
  const flank=(rival?.key??selected)%3-1
  const positions=(defenseMission()?[[32,19],[28,29],[35,29],[31,31],[32,31],[22,30],[41,30],[13,29],[50,29]]:
    [[32+flank,6],[30,17],[33,17],[22,20],[41,20],[32,12],[13,16],[50,16],[31,14]]).map(([x,y])=>tile(x,y))
  const roles=['군주','궁병','창병','기병','방패병','책사','궁병','기병','창병']
  if(rival)roles[2]=roles[5]=rival.role
  positions.slice(0,5+Math.min(4,Math.floor(difficulty()/2))).forEach((pos,i)=>units.push(foe(roles[i],pos,!i)))
  if(isStory()&&!state.tale)moreFoes(positions)
  taleRivals()
  lifeLine()
  if(strategy==='fire')for(const u of units)if(u.enemy)u.hp=Math.ceil(u.max*.85)
  round=1
  active=units[0]
  locked=casting=shield=ambush=duelled=wonDuel=aid=false
  if(strategy==='scout')ambush=true
  $('#log').textContent=battleGoal()
  commandOpen=aiming=false
  $('#season').innerHTML=scenery(state.month)
  paintField()
  render()
  battleOpening(rival,synergies)
}
function battleOpening(rival,synergies){
  const shout=sortie==='world'?worldFoe==='해적'?'갈고리를 걸어라! 저 배의 비단은 오늘부터 우리 것이다!':worldCry():rival?`${rival.formation} · ${formations[rival.role]}`:
    isStory()&&!state.tale&&state.chapter===0&&lead<3?'저것들이 의병이냐? 성문을 열었으니 통째로 밀어 버려라!':
    escapeGoal()?'북쪽 길을 막아라! 저 깃발을 놓쳐서는 안 된다.':
    defenseMission()?'해가 지기 전에 성문을 연다. 방패를 앞세우고 나를 따르라!':
    sortie==='practice'?'몸을 낮추고 진형을 지켜라. 훈련이라도 빈틈을 보이면 당한다!':'다리와 보급창을 지켜라. 한 명도 지나가게 두지 마라!'
  notice(mission(),`<div class="fieldBrief"><img alt=""><div><b>${chief().name}</b>
    <small>아군 ${alive(false).length} · 적군 ${alive(true).length}${synergies.length?' · 인연 '+synergies.length:''}</small>
    <p>${shout}</p><strong>${battleGoal()}</strong>
    ${isStory()?'<small>'+(strategy==='scout'?'정찰 완료 · 복병 차단':strategy==='fire'?'화계 성공 · 적 체력 85%로 시작':'2턴 안에 길잡이 구출 시 복병 차단')+'</small>':''}</div></div>`,'전투 시작',()=>fieldSpeaker(null),true)
  $('#message .fieldBrief img').src=face(chief().id)
  fieldSpeaker(chief())
}
function fieldSpeaker(u){
  $('#field .talking')?.classList.remove('talking')
  if(u)cellAt(u.pos).classList.add('talking')
  center((u||active).pos,false,u ? .32 : .50)
}
function center(pos,smooth=false,anchor=.5){
  const board=$('#board'),map=$('#battleMap')
  board.scrollTo({left:map.clientWidth*(pos%cols+.5)/cols-board.clientWidth/2,top:map.clientHeight*(Math.floor(pos/cols)+.5)/rows-board.clientHeight*anchor,behavior:smooth?'smooth':'instant'})
  if(active)placeBeside($('#orders'),active.pos)
}
function resizeField(pos=active?.pos??units[0].pos){
  const board=$('#board'),map=$('#battleMap')
  // An open window must not stretch the scrollable area.
  if(!$('#foeCard').hidden)closeFoe()
  $('#orders').style.left=$('#orders').style.top=0
  const size=overview?Math.min(board.clientWidth/cols,board.clientHeight/rows):
    Math.max(42,Math.min(90,Math.max(57,board.clientWidth/14,board.clientHeight/11))*fieldZoom)
  map.style.width=size*cols+'px'
  map.style.height=size*rows+'px'
  map.style.setProperty('--cols',cols)
  map.style.setProperty('--rows',rows)
  map.classList.toggle('overview',overview)
  mapNames()
  $('#overview span').textContent=overview?'복귀':'전체'
  $('#mini').hidden=overview
  if(overview)$('#orders').hidden=true
  center(pos)
}
function hit(a,b,amount=damage(a,b),art=battleEffects.normal[a.role]){
  if(a.enemy&&shield)amount=Math.ceil(amount*.3)
  b.hp=Math.max(0,b.hp-amount)
  tone(({궁병:580,책사:770,방패병:105,군주:260,기병:145,창병:340})[a.role])
  $('#log').textContent=`${a.name} → ${b.name}　피해 ${amount}${b.hp?'':' · 격파!'}`
  battleEffects.show(a,b,art,-amount,art==='반격'?310:0)
}
function magic(){
  if(!active.mp)return
  const role=active.role
  if(role==='군주'){
    alive(false).forEach(u=>{
      battleEffects.show(active,u,'고무',Math.min(36,u.max-u.hp))
      u.hp=Math.min(u.max,u.hp+36)
    })
    $('#log').textContent='고무 · 전군 체력 회복'
  }else if(role==='방패병'){
    shield=true
    alive(false).forEach(u=>battleEffects.show(active,u,'철벽'))
    $('#log').textContent='철벽 · 적의 피해 70% 감소'
  }else if(role==='창병'){
    const targets=alive(true).filter(u=>inRange(active,u))
    if(!targets.length)return toast(`${range(active)}칸 이내로 접근하세요.`)
    targets.forEach(u=>hit(active,u,Math.round(active.attack*.85),'횡소'))
    $('#log').textContent=`횡소 · 적 ${targets.length}부대 타격`
  }else{
    casting=!casting
    aiming=false
    if(!casting)commandOpen=true
    if(casting&&!alive(true).some(u=>inRange(active,u))){
      casting=false
      return toast('사거리 안에 적이 없습니다.')
    }
    return render()
  }
  active.mp--
  finishAction()
}
async function walk(unit,path){
  if(!path.length)return
  const origin=cellAt(unit.pos),piece=origin.querySelector('.piece'),strip=gaitStrip(unit)
  await strip.decode().catch(()=>{})
  unit.originLeft=unit.left??unit.enemy
  let left=unit.originLeft
  const turns=path.map((pos,i)=>{
    const dx=pos%cols-(i?path[i-1]:unit.pos)%cols
    if(dx)left=dx<0
    return {offset:i/path.length,transform:`scaleX(${left?-1:1})`,easing:'step-end'}
  })
  turns.push({...turns.at(-1),offset:1})
  const destination=path.at(-1)
  if(overview||matchMedia('(prefers-reduced-motion: reduce)').matches){
    unit.left=left
    unit.pos=destination
    if(!overview)center(destination)
    return
  }
  const keys=[unit.pos,...path].map(n=>{
    const dest=cellAt(n)
    return {transform:`translate(${dest.offsetLeft-origin.offsetLeft}px,${dest.offsetTop-origin.offsetTop}px)`}
  })
  origin.style.zIndex=10
  piece.classList.add('walking')
  const sprite=document.createElement('span')
  sprite.className='mini'
  sprite.append(strip)
  piece.querySelector('.mini').replaceWith(sprite)
  const riding=unit.role==='기병'
  const duration=delegated&&state.deployed.length>60?70:delegated&&state.deployed.length>15?175:delegated?Math.min(380,150+path.length*45):
    path.length*(unit.enemy?180:riding?235:295)
  const cycles=Math.min(path.length*(riding?.72:1),duration/170)
  center(destination,!delegated)
  sprite.animate(turns,{duration,fill:'forwards'})
  const stride=strip.animate([{transform:'translateX(0)'},{transform:'translateX(-100%)'}],
    {duration:duration/cycles,iterations:Infinity,easing:`steps(${gaitFrames})`})
  await piece.animate(keys,{duration,fill:'forwards'}).finished
  stride.cancel()
  unit.left=left
  unit.pos=destination
  sprite.outerHTML=soldier(unit)
  piece.classList.remove('walking')
  marched.set(unit,piece)
}
function closeFoe(){
  const card=$('#foeCard')
  card.hidden=true
  card.replaceChildren()
  $('#field .marked')?.classList.remove('marked')
}
function targetDialog(u){
  closeFoe()
  const canDuel=u.boss&&!duelled&&!casting&&distance(active.pos,u.pos)===1
  const counter=inRange(u,active)&&!casting&&!u.stunned
  const canHit=inRange(active,u),hurt=damage(active,u),card=$('#foeCard')
  const back=counter&&hurt<u.hp?Math.ceil(damage(u,active)*.55):0
  $('#orders').hidden=true
  cellAt(u.pos).classList.add('marked')
  card.hidden=false
  card.innerHTML=`<div class="foeHead"><b>${u.name}</b><span>${u.role}${u.stunned?' · 혼란':''}</span></div>
    <div class="vital">${toolIcon('heart')}<i style="--fill:${100*u.hp/u.max}%"></i><b>${u.hp} / ${u.max}</b></div>
    <p><em>공격</em>${attackOf(u)} <em>방어</em>${u.defense+cover(u.pos)} <em>사거리</em>${range(u)}</p>
    <p>${canHit?casting?`<em>책략</em>${classes[active.role].skill}`:`<em>피해</em>${hurt} <em>반격</em>${back}`:'<em>사거리 밖</em>'}</p>
    <div class="foeKeys">${canHit?`<button id="strike">${casting?classes[active.role].skill:'공격'}</button>`:''}${canDuel?`<button id="duelOrder">일기토 <small>${duelOdds(active)}</small></button>`:''}<button id="inspectEnemy">정보</button><button id="foeClose" aria-label="닫기">×</button></div>`
  placeBeside(card,u.pos)
  $('#foeClose').onclick=()=>{aiming=casting=false;render()}
  $('#inspectEnemy').onclick=()=>warBook(u)
  if(canHit)$('#strike').onclick=()=>{
    closeFoe()
    strike(u)
  }
  if(canDuel)$('#duelOrder').onclick=()=>{
    closeFoe()
    fightDuel(active,u).then(()=>finishAction())
  }
}
function strike(u){
  if(!casting){
    hit(active,u)
    supportAttack(u)
    if(u.hp&&!u.stunned&&inRange(u,active))hit(u,active,Math.ceil(damage(u,active)*.55),'반격')
  }else{
    active.mp--
    if(active.role==='궁병')alive(true).filter(v=>distance(u.pos,v.pos)<=1).forEach(v=>hit(active,v,active.attack,'화전'))
    if(active.role==='기병')hit(active,u,damage(active,u)*2,'돌격')
    if(active.role==='책사'){hit(active,u,active.attack+Math.round(active.guard/4),'낙뢰');u.stunned=true}
  }
  finishAction()
}
async function finishAction(){
  const remaining=battleEffects.remaining()
  if(remaining){
    locked=true
    delegate(delegated)
    await pause(remaining)
    locked=false
  }
  secureDepot(active)
  active.done=true
  casting=aiming=commandOpen=false
  active=alive(false).find(u=>!u.done)||null
  render()
  if(checkEnd())return
  if(!active)enemies()
  else center(active.pos)
}
function checkEnd(){
  const win=escapeGoal()?units[0].pos===exitCell||!alive(true).length:
    defenseMission()?!alive(true).length:!chief().hp||siegeWon()
  if(!units[0].hp||win){result(win&&!!units[0].hp);return true}
  return false
}
function result(win){
  locked=true
  delegate(false)
  delete state.battle
  delete state.preparation
  state.view='world'
  if(sortie==='life')return lifeResult(win)
  if(sortie==='world')return abroad(win)
  if(!win){
    if(sortie==='relief')advance()
    store()
    return notice('퇴각',sortie==='relief'?state.realm.news.join('<br>'):'군세가 흩어졌습니다. 병력을 재정비하거나 군의에서 다른 진형을 고르세요.','귀환',()=>showMap(),true)
  }
  const fighters=state.deployed.slice()
  const title=mission(),reward=earning(),arc=isStory()?currentArc():null,script=arc&&sagaOf(arc)
  let joined=[]
  const prize=wonDuel&&!state.treasures.includes(6)?6:relics.findIndex((_,i)=>i>0&&i<commonRelics&&!state.treasures.includes(i))
  const found=prize>0&&sortie!=='practice'
  if(found)state.treasures.push(prize)
  const before=unified(),annex=takeLand(selected)
  if(sortie==='relief')delete state.realm.raid
  state.seat=selected
  advance()
  state.gold+=reward
  if(arc){
    state.chapter++
    if(strategyBonus(strategy).startsWith('군량'))state.rice+=160
    else state.gold+=160
    state.year=Math.max(state.year,currentArc()?.year||arc.year)
    joined=enlist((script?.join||'').split(' ').filter(Boolean).map(idOf))
  }
  if(arc&&!state.tale)for(const id of joined)heroes[id].level=Math.max(heroes[id].level,Math.min(99,heroes[lead].level-1))
  for(const id of fighters){
    heroes[id].level=Math.min(99,heroes[id].level+1)
    befriend(id,3)
  }
  const supply=sortie==='practice'?null:['만두','상처약','화염병','신령주','연막탄','철벽부'][chance(17,6)]
  if(supply)state.items[supply]=(state.items[supply]||0)+1
  const note=`${round}턴 승리${siegeWon()?' · 보급로 차단과 본영 점령':''} · 금 +${reward} · 출진 장수 Lv.+1${found?' · '+relics[prize]:''}${supply?' · '+supply+' +1':''}${aid?' · 길잡이 구출':''}${annex?' · '+annex:''}`
  state.records.push({title,note:arc?arc.after+' '+note:note,win:true})
  if(arc&&!currentArc())state.ending='story'
  else if(!before&&unified())state.ending='unity'
  if(arc&&!state.ending)state.chapterReport={note,joined,strategy}
  const saved=store()
  const summary=()=>state.chapterReport?chapterPassage(saved):notice(state.ending==='unity'?'천하통일':state.ending==='story'?state.tale?'전쟁의 끝':'열전 완결':annex?'주 평정':'전투 승리',
    `${title} · ${places[selected].name} 귀환<p>${note}</p>${arc?strategyBonus(strategy):''}
     ${joined.length?`<h4>${joined.map(i=>heroes[i].name).join(' · ')} 합류</h4>`:''}
     ${state.realm?.news.length?'<h4>군보</h4>'+state.realm.news.join('<br>'):''}
     ${saved?'':'<p>기기에 저장하지 못했습니다.</p>'}`,state.ending?'결말 보기':'입성',()=>state.ending?finale(state.ending):enterCity(selected),true)
  if(!arc)return summary()
  playScene(title,[
    ...(aid?[['ferry',19,'배를 다리 아래에 숨겨 두었습니다. 오늘은 저 배로 다친 분들을 나르겠습니다.']]:[]),
    ...(script?.after?parseScript(script.after,'town'):[
      ['town',19,'마지막 수레까지 무사히 성에 들었습니다. 이 곡식은 마을에서 보낸 것입니다.',[[lead,39,65],[19,63,65]]],
      ['valley',null,arc.after]
    ])
  ],summary)
}
function abroad(win){
  if(!win){store();return worldResult(false,'')}
  const reward=520+30*worldPower()
  state.gold+=reward
  for(const id of state.deployed){heroes[id].level=Math.min(99,heroes[id].level+1);befriend(id,3)}
  const supply=['만두','상처약','화염병','신령주','연막탄','철벽부'][chance(17,6)]
  state.items[supply]=(state.items[supply]||0)+1
  worldResult(true,`${round}턴 승리 · 금 +${reward} · 출진 장수 Lv.+1 · ${supply} +1`)
}
async function enemies(){
  if(locked)return
  alive(false).forEach(secureDepot)
  if(checkEnd())return
  locked=true
  casting=aiming=commandOpen=false
  active=null
  render()
  if(round===2&&!ambush&&sortie!=='practice'){
    ambush=true
    const pos=cols===12?(strategy==='guard'?47:84):cols===28?(strategy==='guard'?tile(23,15):tile(5,17)):strategy==='guard'?tile(39,34):tile(25,40)
    if(!occupant(pos)&&!blocked.has(pos)){
      units.push(foe('창병',pos))
      render()
      center(pos)
      if(delegated)$('#log').textContent='복병 출현 · 적 창병이 합류했습니다!'
      else await new Promise(resolve=>notice('복병 출현',strategy==='guard'?'우측 숲에 매복한 창병이 나타났습니다.':'적이 비어 있는 후미로 파고들었습니다!','계속',resolve,true))
    }
  }
  for(const enemy of alive(true)){
    if(!enemy.hp)continue
    if(enemy.stunned){enemy.stunned=false;continue}
    if(enemy.boss&&round<3&&!alive(false).some(u=>distance(u.pos,enemy.pos)<=3))continue
    const allies=alive(false)
    let route=[],best=Infinity
    for(const [pos,path] of reachable(enemy,rows*cols)){
      if(!allies.some(a=>distance(a.pos,pos)<=range(enemy,pos)))continue
      const score=path.cost-cover(pos)*.16
      if(score<best){best=score;route=path}
    }
    if(route.length)await walk(enemy,marchSteps(enemy,route))
    await duelDare(enemy)
    if(!enemy.hp){render();if(checkEnd())return;continue}
    const target=allies.filter(a=>inRange(enemy,a)).sort((a,b)=>a.hp-b.hp)[0]
    if(target){
      hit(enemy,target)
      if(target.hp&&inRange(target,enemy))hit(target,enemy,Math.ceil(damage(target,enemy)*(55+(gear(target).counter||0))/100),'반격')
      await pause(delegated?105:Math.max(230,battleEffects.remaining()))
    }
    render()
    if(checkEnd())return
  }
  if(defenseMission()&&round===5)return result(true)
  if(round===18)return result(false)
  round++
  shield=locked=false
  await taleEvent()
  alive(false).forEach(u=>{
    u.done=u.moved=u.waiting=false
    u.hp=Math.min(u.max,u.hp+(gear(u).regen||0))
    if(terrain.camp>=0&&distance(u.pos,terrain.camp)<=1)u.hp=Math.min(u.max,u.hp+24)
  })
  const self=units[0]
  for(const u of alive(false))if(state.spouses.includes(u.id)&&distance(u.pos,self.pos)<=3){
    for(const one of [u,self]){
      const gain=Math.min(12,one.max-one.hp)
      if(!gain)continue
      one.hp+=gain
      battleEffects.show(u,one,'인연',gain)
    }
  }
  active=alive(false)[0]
  render()
  center(active.pos)
}
function focusTroop(u){
  if(locked||delegated||!u.hp)return
  overview=false
  if(!u.enemy&&!u.done){
    active=u
    casting=aiming=commandOpen=false
    render()
  }
  resizeField(u.pos)
  $('#log').textContent=`${u.enemy?'적군':'아군'} ${u.name} · 체력 ${u.hp}/${u.max} · ${ground(u.pos)}`
}
// Compare actual combat values against the best surviving unit on each axis.
function troopChart(unit){
  const axes=[
    ['공격',attackOf],['방어',defenseOf],['이동',u=>u.move],
    ['사거리',u=>attackRange(u,u.pos)],['체력',u=>u.max]
  ]
  const present=units.filter(u=>u.hp)
  const points=axes.map(([label,get],i)=>{
    const angle=i*2*Math.PI/5-Math.PI/2
    const value=get(unit),best=Math.max(1,...present.map(get))
    return {label,value,ratio:Math.max(0,value/best),x:Math.cos(angle),y:Math.sin(angle)}
  })
  const polygon=scale=>points.map(p=>`${110+p.x*59*(scale??p.ratio)},${90+p.y*59*(scale??p.ratio)}`).join(' ')
  return `<svg viewBox="0 0 220 172" role="img" aria-label="생존 부대 최고 수치 대비 능력">
    ${[1,.75,.5,.25].map(s=>`<polygon points="${polygon(s)}"/>`).join('')}
    ${points.map(p=>`<path d="M110 90l${59*p.x} ${59*p.y}"/>`).join('')}
    <polygon class="ability" points="${polygon()}"/>
    ${points.map(p=>`<text x="${110+84*p.x}" y="${94+78*p.y}">${p.label} ${p.value}</text>`).join('')}
  </svg>`
}
function warBook(unit){
  if(locked||delegated||!unit)return
  const book=$('#warBook'),page=$('#warPage')
  const teams={ally:alive(false),enemy:alive(true)}
  const selectedUnit={ally:active,enemy:teams.enemy.find(u=>u.boss)??teams.enemy[0]}
  const side=unit.enemy?'enemy':'ally'
  selectedUnit[side]=unit
  function profile(group,u){
    selectedUnit[group]=u
    const list=teams[group],index=list.indexOf(u)
    const rail=$('#warRail')
    for(const b of rail.children)b.setAttribute('aria-pressed',+b.dataset.pick===index)
    const pick=rail.children[index]
    rail.scrollLeft=pick.offsetLeft-(rail.clientWidth-pick.offsetWidth)/2
    const stateText=u.stunned?'혼란':u.enemy?u.boss?'적장':'적군':u.waiting?'수비 대기':u.done?'행동 완료':u.moved?'이동 완료':'행동 가능'
    const known=heroes[u.id]?.name===u.name
    const bio=known?profiles[u.id]||`${titles[u.id]?titles[u.id]+' · ':''}${places[meetingPlaces[defaults[u.id]?.name??u.name]].name}에 연고가 있는 ${factions[u.id]}의 ${u.role}.`:
      `${ground(u.pos)} · ${inRange(u,active)?'현재 아군이 공격 범위 안에 있습니다.':`선택한 아군까지 ${distance(u.pos,active.pos)}칸`}`
    const links=u.enemy?[]:activeBonds().filter(([,names])=>names.split(' ').includes(u.name))
    const skill=classes[u.role]
    $('#warProfile').innerHTML=`<div class="warIdentity"><img alt=""><div><h3>${u.name} <small>${u.role}${u.level?' · Lv.'+u.level:''}</small></h3>
      ${meters(u)}<b>${stateText} · ${ground(u.pos).split(' · ')[0]}</b></div></div>
      <div class="warRadar">${troopChart(u)}<small>바깥선 · 양군 최고치</small></div>
      <div class="warNotes"><p>${bio}</p><p><b>장비</b> ${relics[u.relic||0]}</p>
      <p><b>${u.enemy?'전술':skill.skill}</b> ${u.enemy?`일반 공격 · 사거리 ${range(u)}칸${u.stunned?' · 다음 행동 불가':''}`:skillText(u)}</p>
      ${u===units[0]?`<p><b>${heroArt()[0]}</b> ${u.used?'사용 완료':heroArt()[1]}</p>`:''}
      ${links.length?`<p><b>인연</b> ${links.map(([name])=>name).join(' · ')}</p>`:''}
      </div>`
    $('#warProfile img').src=unitPortrait(u)
    $('#warFocus').textContent=`${u.pos%cols+1}열 ${Math.floor(u.pos/cols)+1}행 · ${u.enemy||u.done?'위치 보기':'부대 선택'} ›`
    $('#warFocus').onclick=()=>{book.close();focusTroop(u)}
    $('#warCount').textContent=`${index+1} / ${list.length}`
    for(const b of page.querySelectorAll('[data-shift]')){
      b.disabled=list.length===1
      b.onclick=()=>profile(group,list[(index+Number(b.dataset.shift)+list.length)%list.length])
    }
    $('#warProfile').scrollTop=0
  }
  function draw(group){
    for(const b of book.querySelectorAll('[data-army]'))b.setAttribute('aria-pressed',b.dataset.army===group)
    if(group==='plans')return battlePlans(book,page)
    if(group==='goods')return fieldGoods(page)
    const list=teams[group]
    page.innerHTML=`<div class="warStrip"><button data-shift="-1" aria-label="이전 부대">‹</button>
      <div id="warRail">${list.map((u,i)=>`<button data-pick="${i}"><img alt="" loading="lazy"><span>${u.name}</span></button>`).join('')}</div>
      <button data-shift="1" aria-label="다음 부대">›</button></div>
      <div id="warProfile"></div>
      <div class="warFoot"><b id="warCount"></b><button id="warList">명단 검색</button><button id="warFocus"></button></div>`
    for(const b of $('#warRail').children){
      const u=list[+b.dataset.pick]
      b.querySelector('img').src=unitPortrait(u)
      b.onclick=()=>profile(group,u)
    }
    $('#warList').onclick=()=>{book.close();troopDirectory(group==='enemy'?'enemies':'allies')}
    profile(group,selectedUnit[group])
  }
  for(const b of book.querySelectorAll('[data-army]')){
    const group=b.dataset.army
    if(teams[group])b.textContent=`${group==='enemy'?'적군':'아군'} ${teams[group].length}`
    b.onclick=()=>draw(group)
  }
  book.showModal()
  draw(side)
}
function battlePlans(book,page){
  const sites=[[units[0].pos,units[0].name]]
  if(chief().hp)sites.push([chief().pos,chief().name])
  if(escapeGoal())sites.push([exitCell,'돌파 지점'])
  if(isStory()&&!aid)sites.push([aidCell,'길잡이'])
  if(canSiege())sites.push([terrain.hq,'적 본영'])
  for(const p of terrain.depots)sites.push([p,terrain.taken.includes(p)?'보급창 확보':'보급창'])
  page.innerHTML=`<section class="warScroll"><h3>${mission()} · ${round}/${defenseMission()?5:18}턴</h3>
    <p><b>승리</b> ${battleGoal()}</p><p><b>패배</b> ${units[0].name} 퇴각${defenseMission()?'':' 또는 제한 턴 초과'}</p>
    ${isStory()?`<p><b>별동 임무</b> ${aid?'길잡이 구출 완료':ambush?'복병 출현 · 구출 시 체력 회복':'2턴 안에 길잡이를 구하면 복병 차단'}</p>`:''}
    <p><b>군세</b> 아군 ${alive(false).length} · 적군 ${alive(true).length} · 예비병 ${state.reserve}</p>
    <div class="warSites">${sites.map(([p,label])=>`<button data-go="${p}">${label} · ${p%cols+1}열 ${Math.floor(p/cols)+1}행 ›</button>`).join('')}</div>
    <div class="warSites"><button id="warMap">전체 지도</button><button id="warSave">저장</button><button id="warLoad">불러오기</button></div></section>`
  for(const b of page.querySelectorAll('[data-go]'))b.onclick=()=>{book.close();overview=false;resizeField(+b.dataset.go)}
  $('#warMap').onclick=()=>{book.close();overview=true;resizeField()}
  $('#warSave').onclick=()=>{book.close();savePanel(true)}
  $('#warLoad').onclick=()=>{book.close();savePanel(false)}
}
function fieldGoods(page){
  // Offers depend on the battlefield and campaign progress, so reloading cannot reroll them.
  const size=commonRelics-1,stock=new Set(state.treasures)
  const start=(selected*13+state.records.length*7)%size
  const offers=Array.from({length:size},(_,i)=>1+(start+i*17)%size).filter(i=>!stock.has(i)).slice(0,3)
  const price=i=>300+50*Object.keys(treasureBook[i][2]).length+50*(i%4)
  page.innerHTML=`<section class="warScroll"><h3>군상단 · 금 ${state.gold.toLocaleString('ko')}</h3>
    <p>${offers.length?'구입한 보물은 다음 편성 때 장착할 수 있습니다.':'보물 도감을 완성했습니다.'}</p>
    ${offers.map(i=>`<div class="warItem"><span>${relics[i]}</span><button data-buy="${i}" ${state.gold<price(i)?'disabled':''}>금 ${price(i)}</button></div>`).join('')}
    <p id="tradeNote" role="status"></p>
    <h3>보물 도감 · ${stock.size-1}/${relics.length-1}</h3>
    <input id="goodsQuery" type="search" aria-label="보물 검색" placeholder="이름 · 종류 · 효과 · 착용자 검색">
    <div id="goodsList"></div></section>`
  function catalog(){
    const q=$('#goodsQuery').value.trim()
    $('#goodsList').innerHTML=treasureBook.map(([,type],i)=>{
      if(!i)return ''
      const who=stock.has(i)?heroes.find(h=>h?.relic===i)?.name||'보유':'미보유'
      if(!`${relics[i]} ${type} ${who}`.includes(q))return ''
      return `<div class="warItem"><span>${relics[i]}</span><b>${who}</b></div>`
    }).join('')||'검색 결과가 없습니다.'
  }
  $('#goodsQuery').oninput=catalog
  catalog()
  for(const b of page.querySelectorAll('[data-buy]'))b.onclick=()=>{
    const i=+b.dataset.buy,cost=price(i)
    notice('보물 구입',`${relics[i]}<p>금 ${state.gold} → ${state.gold-cost}</p>`,'구입',()=>{
      if(state.gold<cost||state.treasures.includes(i))return
      state.gold-=cost
      state.treasures.push(i)
      if(!store()){
        state.gold+=cost
        state.treasures.pop()
        $('#tradeNote').textContent='저장 실패 · 구입을 취소했습니다.'
        return
      }
      fieldGoods(page)
      $('#tradeNote').textContent=treasureBook[i][0]+' 구입 완료'
    })
  }
}
function troopDirectory(side='allies'){
  const allies=alive(false),enemies=alive(true)
  panel('부대 일람',`<p>이름을 누르면 그 위치로 이동합니다. 행동 가능한 아군은 바로 선택합니다.</p>
    <input id="search" type="search" placeholder="이름 · 병종 검색" aria-label="부대 검색">
    <div class="modes"><button data-side="allies">아군 ${allies.length}</button>
    <button data-side="ready">미행동 ${allies.filter(u=>!u.done).length}</button><button data-side="enemies">적군 ${enemies.length}</button></div>
    <div class="officerList" id="troops"></div>`)
  const draw=()=>{
    const q=$('#search').value.trim()
    for(const b of document.querySelectorAll('[data-side]'))b.classList.toggle('on',b.dataset.side===side)
    const group=(side==='enemies'?enemies:allies).filter(u=>(side!=='ready'||!u.done)&&`${u.name} ${u.role}`.includes(q))
    $('#troops').innerHTML=group.map(u=>`<button data-troop="${units.indexOf(u)}" class="${u.enemy?'hostile':''}">
      <img loading="lazy" alt=""><span>${u.name} · ${u.role}<small>체력 ${u.hp}/${u.max} · ${u.boss?'적장':u.enemy?'적군':u.done?'행동 완료':'행동 가능'}</small></span>
      <small>${u.pos%cols+1}열 ${Math.floor(u.pos/cols)+1}행 ›</small></button>`).join('')||'<p>해당 부대가 없습니다.</p>'
    for(const b of document.querySelectorAll('[data-troop]')){
      const u=units[+b.dataset.troop]
      b.querySelector('img').src=unitPortrait(u)
      b.onclick=()=>{$('#panel').close();focusTroop(u)}
    }
  }
  $('#search').oninput=draw
  for(const b of document.querySelectorAll('[data-side]'))b.onclick=()=>{side=b.dataset.side;draw()}
  draw()
}
function mapNames(){
  const layer=$('#mapNames')
  layer.replaceChildren()
  if(!overview)return
  const w=layer.clientWidth,h=layer.clientHeight
  const allies=alive(false),enemies=alive(true)
  const compact=allies.length>Math.max(7,Math.floor(w/45))
  const show=[...new Set([active,chief(),units[0],...enemies,...(compact?allies.slice(0,5):allies)])].filter(u=>u?.hp)
  const dots=units.filter(u=>u.hp).map(u=>({u,x:(u.pos%cols+.5)*w/cols,y:(Math.floor(u.pos/cols)+.5)*h/rows}))
  const origin=layer.getBoundingClientRect()
  const labels=[...$('#field').querySelectorAll('.site:not(.outpost)')].map(el=>{
    const rect=el.getBoundingClientRect()
    return {l:rect.left-origin.left,t:rect.top-origin.top,r:rect.right-origin.left,b:rect.bottom-origin.top}
  }),lines=[]
  if(compact)labels.push({l:0,t:0,r:84,b:24})
  function label(text,u,open){
    const {x,y}=dots.find(p=>p.u===u)
    const width=14+text.length*11,height=20
    for(let r=0;r<5;r++)for(const dx of [0,-1,1,-2,2])for(const side of [-1,1]){
      const l=Math.max(1,Math.min(w-width-1,x-width/2+dx*(width+3)*.65))
      const t=y+side*(20+r*21)-height/2
      if(t<0||t+height>h||labels.some(b=>b.l<l+width+2&&b.r>l-2&&b.t<t+height+2&&b.b>t-2))continue
      if(dots.some(p=>p.x>l-3&&p.x<l+width+3&&p.y>t-3&&p.y<t+height+3))continue
      labels.push({l,t,r:l+width,b:t+height})
      const b=document.createElement('button')
      b.textContent=text
      b.className=u.enemy?'hostile':u===active?'current':''
      b.style.cssText=`left:${l}px;top:${t}px;width:${width}px`
      b.onclick=open
      layer.append(b)
      lines.push(`<path stroke="${u.enemy?'#ffad86':'#e3f8ff'}" d="M${x} ${y}L${l+width/2} ${t+height/2}"/>`)
      return
    }
  }
  for(const u of show)label(u.name,u,()=>focusTroop(u))
  if(compact){
    const count=document.createElement('button')
    count.textContent=`아군 ${allies.length}명 ›`
    count.style.cssText='top:3px;left:3px;padding:0 6px'
    count.onclick=()=>troopDirectory()
    layer.append(count)
  }
  layer.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true">${lines.join('')}</svg>`)
}
function initBattle(){
  $('#fieldSave').onclick=()=>savePanel(true)
  $('#fieldLoad').onclick=()=>savePanel(false)
  $('#inspect').onclick=()=>warBook(active)
  $('#unitList').onclick=()=>troopDirectory()
  new ResizeObserver(()=>{
    if($('#battle').hidden||!units?.length)return
    resizeField()
    const speaker=$('#field .talking')
    if(speaker)center(+speaker.dataset.pos,false,.32)
  }).observe($('#board'))
  $('#overview').onclick=()=>{
    overview=!overview
    resizeField()
    $('#log').textContent=overview?`아군 ${alive(false).length} · 적군 ${alive(true).length} · 이름 또는 부대 일람으로 위치 찾기`:battleGoal()
  }
  for(const [id,step] of [['zoomIn',.25],['zoomOut',-.25]])$('#'+id).onclick=()=>{
    const b=$('#board'),map=$('#battleMap')
    const x=Math.floor((b.scrollLeft+b.clientWidth/2)*cols/map.clientWidth)
    const y=Math.floor((b.scrollTop+b.clientHeight/2)*rows/map.clientHeight)
    fieldZoom=Math.max(.75,Math.min(1.75,fieldZoom+step))
    const pos=overview?undefined:tile(Math.min(x,cols-1),Math.min(y,rows-1))
    overview=false
    resizeField(pos)
  }
  $('#focusUnit').onclick=()=>{overview=false;resizeField()}
  $('#threat').onclick=()=>{
    if(locked||delegated)return
    showThreat=!showThreat
    $('#threat').setAttribute('aria-pressed',String(showThreat))
    $('#log').textContent=showThreat?'빗금 · 현재 적의 이동 후 일반 공격 예상 범위':battleGoal()
    render()
  }
  $('#supply').onclick=()=>{
    if(locked||delegated)return
    const sites=[terrain.hq,...terrain.depots,terrain.camp].filter(p=>p>=0)
    panel('지형과 보급',`<h4>${battleGoal()}</h4>
      ${sites.map(p=>`<button class="plan" data-site="${p}">${ground(p)}<small>${p%cols+1}열 · ${Math.floor(p/cols)+1}행 보기 ›</small></button>`).join('')}
      <p>보급창 위에서 공격·대기하거나 턴을 마치면 해당 전투 내내 보급로를 차단합니다. 적의 공격력 감소는 중첩됩니다.</p>
      <h4>지형 효과</h4><p>들판은 이동 1. 산은 이동 2, 방어 +7, 궁병 사거리 +1. 숲은 방어 +6, 기병 이동 2. 진지는 방어 +12, 대기 시 추가 +6. 돌산·성벽은 통과할 수 없습니다. 강은 다리로만 건너며 다리 위에서는 방어 −6입니다.</p>`)
    for(const button of document.querySelectorAll('[data-site]'))button.onclick=()=>{
      $('#panel').close()
      overview=false
      resizeField(+button.dataset.site)
    }
  }
  $('#delegate').onclick=()=>delegate(!delegated)
  $('#retreat').onclick=()=>notice('퇴각할까요?','이미 사용한 군량과 예비병은 돌려받지 못합니다.','퇴각',()=>sortie==='life'?result(false):sortie==='world'?worldResult(false,''):showMap())
  $('#pass').onclick=enemies
  $('#field').onclick=async e=>{
    const cell=e.target.closest('.cell')
    if(!cell||locked||!active)return
    const pos=+cell.dataset.pos,unit=occupant(pos)
    $('#log').textContent=ground(pos)
    if(overview){
      if(unit)return focusTroop(unit)
      overview=false
      return resizeField(pos)
    }
    if(unit?.enemy)return targetDialog(unit)
    if(unit){
      if(unit.done)return warBook(unit)
      // A second press on the selected troop opens its orders.
      commandOpen=unit===active&&!aiming&&!casting?!commandOpen:false
      active=unit
      casting=aiming=false
    }else if(cell.classList.contains('move')){
      locked=true
      $('#battle').inert=true
      active.origin=active.pos
      await walk(active,reachable(active,active.move).get(pos))
      active.moved=commandOpen=true
      locked=false
      $('#battle').inert=false
      if(checkEnd())return
      if(!aid&&isStory()&&active.pos===aidCell)return rescue(true)
      tone(400)
    }else{
      if(!$('#foeCard').hidden)render()
      return
    }
    render()
  }
  $('#command').onclick=()=>{
    if(!active||locked||delegated)return
    overview=false
    aiming=casting=false
    commandOpen=$('#orders').hidden
    render()
    resizeField(active.pos)
  }
  $('#board').addEventListener('scroll',()=>{
    cancelAnimationFrame(miniFrame)
    miniFrame=requestAnimationFrame(()=>miniature(false))
  },{passive:true})
}
let miniFrame
function rescue(scene){
  aid=true
  const late=ambush
  ambush=true
  active.origin=active.pos
  alive(false).forEach(u=>u.hp=Math.min(u.max,u.hp+24))
  paintField(true)
  const info=()=>$('#log').textContent=late?'길잡이 구출 · 체력 +24':'길잡이 구출 · 복병 차단 · 체력 +24'
  if(!scene)return info()
  render()
  playScene('길잡이 구출',[
    ['field',19,late?'저쪽 숲에서 복병이 나왔습니다. 부상자들을 이리로 옮기십시오!':'저쪽 둔덕을 넘지 마십시오! 아까부터 숲에서 갑옷 부딪히는 소리가 납니다.',{name:'길잡이',pos:aidCell}],
    ['field',active.id,late?'늦지 않았습니다. 부상병에게 나눠 줄 약초가 있습니까?':'길을 알려 주셔서 고맙습니다. 저들이 움직이기 전에 숲을 막겠습니다.',active]
  ],info)
}
