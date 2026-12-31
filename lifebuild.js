// Building in the open country: paddies, cottages, walls and towers set down hexagon by hexagon, and castles of
// one's own, which are cities like any other from the day the gate is hung.
const OLD_TOWNS=48,oldRoads=landRoads.length,oldNear=lifeNear.map(a=>[...a])
// 일손: 행동력 하나가 셋. gold, hp, ground it may stand on, turns until it is finished, words
const homeWorks={
  논:{hands:2,gold:100,hp:300,on:'.h',wait:0,text:'다달이 군량과 금을 낸다 · 9월에는 큰 수확'},
  민가:{hands:3,gold:180,hp:350,on:'.hd',wait:0,text:'다달이 세금을 내고, 가까운 우리 성에 장정이 모인다'},
  목책:{hands:1,gold:30,hp:600,on:'.fhd',wait:0,text:'길을 막는 통나무 울타리 · 이웃한 벽과 이어진다'},
  성벽:{hands:1,gold:90,hp:2200,on:'.fhd',wait:1,text:'벽돌로 쌓은 두꺼운 벽 · 한 순 뒤에 완성된다'},
  궁노대:{hands:2,gold:140,hp:700,on:'.fhd',wait:1,text:'순마다 세 칸 안의 적에게 화살을 쏜다'},
  투석대:{hands:3,gold:240,hp:700,on:'.fhd',wait:1,text:'순마다 두세 칸 밖의 적에게 돌을 날린다'},
  막사:{hands:2,gold:150,hp:800,on:'.fhd',wait:1,text:'곁에서 쉬는 우리 부대의 병사와 기력이 돌아온다'},
  함정:{hands:1,gold:20,hp:1,on:'.fhd',wait:0,text:'밟은 적은 멈추고 다친다 · 적에게는 보이지 않는다'}
}
const homeMax=45,keepMax=6
const isWall=f=>f&&(f.k==='목책'||f.k==='성벽')
const softWork=k=>k==='함정'||k==='논'||k==='민가'
// What an unattached hero has built is nobody's enemy; once they carry a flag it is.
const workFoe=(f,s)=>f.s>=0&&foeSide(f.s,s)
const homeMine=()=>Object.entries(W.fac).filter(([,f])=>f.own)
const homeOwner=()=>{for(const [,f] of homeMine())f.s=myForce()}
// ---------- the purse and the hands ----------
const homeRich=()=>isLord()&&myForce()>=0?Math.floor(forceOf(myForce()).gold)+state.gold:state.gold
function homePay(n){if(isLord()&&myForce()>=0){const F=forceOf(myForce()),a=Math.min(n,Math.floor(F.gold));F.gold-=a;n-=a}state.gold-=n}
const homeHands=()=>(state.life.me.hands||0)+state.life.me.ap*3
function homeToil(n){const me=state.life.me;me.hands=me.hands||0;while(me.hands<n){me.ap--;me.hands+=3}me.hands-=n}
const homeLeft=()=>`행동력 ${state.life.me.ap}${state.life.me.hands?` · 남은 일손 ${state.life.me.hands}`:''} · 금 ${homeRich().toLocaleString('ko')}`
// ---------- setting things down ----------
function homeOk(p,k){
  const h=homeWorks[k],me=heroHex();if(p<0||hexFar(p,me)>2||!h.on.includes(W.g[p])||wAt(p)||workAt(p)||W.fires[p])return false
  if(!softWork(k)&&p===me)return false
  return !landTowns.some((q,t)=>hexFar(q,p)<2&&state.life.towns[t].f!==myForce()&&!(softWork(k)&&state.life.towns[t].f<0))
}
const homeSpots=k=>{const me=heroHex(),out=[];for(let p=0;p<LC*LR;p++)if(Math.abs(hy(p)-hy(me))<3&&homeOk(p,k))out.push(p);return out}
function homeMenu(){
  const ui=warUI;if(ui.busy)return;ui.plan=null;ui.mode=null;ui.stale=true;const full=homeMine().length>=homeMax,box=$('#warCard')
  box.innerHTML=`<div class="warFace"><img src="${face(lead)}" alt=""><div><b>무엇을 지을까요?</b> 둘레 두 칸 안<small>${homeLeft()}</small><small>행동력 하나가 일손 셋 · 지은 것 ${homeMine().length} / ${homeMax}</small></div></div>
    <div class="warArts homeKinds"><button id="kNew" class="on"><b>내 성을 쌓는다</b><small>새 도시가 생긴다</small></button>${Object.entries(homeWorks).map(([k,h])=>{const can=!full&&homeRich()>=h.gold&&homeHands()>=h.hands;return `<button data-home="${k}" ${can?'':'disabled'} title="${h.text}"><b>${k}</b><small>금 ${h.gold} · 일손 ${h.hands}</small></button>`}).join('')}<button id="hNo"><b>그만둔다</b></button></div>`
  for(const b of box.querySelectorAll('[data-home]'))b.onclick=()=>homePick(b.dataset.home);$('#kNew').onclick=keepAsk;$('#hNo').onclick=()=>warCard()
}
function homePick(k){
  const ui=warUI,h=homeWorks[k];ui.spots=homeSpots(k);ui.marked=false;ui.stale=true
  if(!ui.spots.length){ui.mode=null;warSay(`둘레에 ${k}${josa(k,'을','를')} 놓을 빈터가 없습니다.`);return homeMenu()}
  ui.mode='home:'+k;$('#warCard').innerHTML=`<div class="warFace"><div><b>${k}</b> 금 ${h.gold} · 일손 ${h.hands}<small>${h.text}</small><small>보랏빛 칸을 누르면 바로 짓습니다. 이어서 여러 칸을 누를 수 있습니다.</small><small>${homeLeft()}</small></div></div><div class="warKeys"><button id="hBack">다른 것</button><button id="hNo" class="on">다 지었다</button></div>`
  $('#hBack').onclick=homeMenu;$('#hNo').onclick=()=>{ui.mode=null;ui.stale=true;ui.marked=false;warCard()}
}
function homeSet(p,k){
  const ui=warUI,h=homeWorks[k];if(!homeOk(p,k))return
  if(homeRich()<h.gold||homeHands()<h.hands||homeMine().length>=homeMax){ui.mode=null;toast(homeRich()<h.gold?'금이 모자랍니다.':homeHands()<h.hands?'행동력이 모자랍니다. 다음 달에 이어서 지으세요.':'더 지을 수 없습니다. 쓰지 않는 것을 허물어 주세요.');return homeMenu()}
  homePay(h.gold);homeToil(h.hands);const hp=Math.round(h.hp*(hasArt(lead,'축성')?1.5:1));W.fac[p]={k,s:myForce(),hp,max:hp,own:1,age:0,wait:hasArt(lead,'축성')?0:h.wait}
  if(k==='논'||k==='민가')state.life.me.fame.virtue+=2;if(myForce()>=0&&!isLord())addMerit(4);train(k==='논'||k==='민가'?'rule':'guard',3)
  warWord(...hexXY(p),k,'#ffe9ad');landHead();store();homePick(k)
}
// A look at something already standing.
function homeCard(p){
  const f=workAt(p),h=homeWorks[f.k],ui=warUI,fix=f.hp<f.max?Math.max(10,Math.round(h.gold*(1-f.hp/f.max))):0,near=hexFar(p,heroHex())<=2
  $('#warCard').innerHTML=`<div class="warFace"><div><b>내 ${f.k}</b>${f.wait?' · 짓는 중':''}<small>${h.text}</small><small>${f.max>1?`내구 ${Math.max(0,f.hp).toLocaleString('ko')} / ${f.max.toLocaleString('ko')}`:''}${near?'':' · 고치거나 허물려면 두 칸 안으로 가세요'}</small></div></div>
    <div class="warArts">${fix?`<button id="hFix" ${near&&homeRich()>=fix&&homeHands()>=1?'':'disabled'}><b>고친다</b><small>금 ${fix} · 일손 1</small></button>`:''}<button id="hRaze" ${near?'':'disabled'}><b>허문다</b><small>금 ${Math.round(h.gold*.4)}을 되찾는다</small></button><button id="hGoTo"><b>이곳으로 간다</b></button><button id="hNo"><b>닫기</b></button></div>`
  if(fix)$('#hFix').onclick=()=>{homePay(fix);homeToil(1);f.hp=f.max;store();homeCard(p)};$('#hRaze').onclick=()=>{delete W.fac[p];state.gold+=Math.round(h.gold*.4);ui.stale=true;store();warCard()}
  $('#hGoTo').onclick=()=>heroAsk(p);$('#hNo').onclick=()=>warCard()
}
// ---------- the yield of a month ----------
function homeMonth(){
  landOn();homeOwner();const all=homeMine().filter(([,f])=>!f.wait),n=k=>all.filter(([,f])=>f.k===k).length,rice=n('논'),huts=n('민가');if(!rice&&!huts)return
  const f=myForce(),crop=state.month===9,L=state.life;let gold=0,grain=0
  if(f<0)gold=rice*(crop?90:14)+huts*30;else{grain=rice*(crop?700:70);gold=isLord()?huts*34:rice*(crop?40:6)+huts*16;forceOf(f).rice+=grain;if(!isLord())addMerit(rice+huts)}
  if(f>=0&&isLord())forceOf(f).gold+=gold;else state.gold+=gold
  // Hands and harvest find their way to the nearest city of the same flag.
  if(f>=0)for(const [p,w] of all){const t=landTowns.map((q,i)=>[hexFar(q,+p),i]).filter(([d,i])=>d<=4&&L.towns[i].f===f).sort((a,b)=>a[0]-b[0])[0]?.[1];if(t===undefined)continue;const T=L.towns[t];if(w.k==='논')T.farm=Math.min(100,T.farm+.7);else if(w.k==='민가'){T.trade=Math.min(100,T.trade+.5);if(T.men<lifeTowns[t].size*11000)T.men+=25}}
  news(`${crop&&rice?'가을걷이가 끝났습니다. ':''}내 ${[rice?`논 ${rice}곳`:'',huts?`민가 ${huts}곳`:''].filter(Boolean).join('과 ')}에서 ${[grain?`군량 ${grain.toLocaleString('ko')}`:'',gold?`금 ${gold.toLocaleString('ko')}`:''].filter(Boolean).join(' · ')}${gold?josa('금','을','를').replace('을',''):''} 거두었습니다.`,crop&&rice>0)
}
// ---------- castles ----------
// Every table that lists the cities is put back as it was and the castles of this life are written in again.
function keepsWake(){
  const list=state?.life?.keeps||[],was=[WC,WR]
  lifeTowns.length=landTowns.length=OLD_TOWNS;lifeRoads.length=landRoads.length=oldRoads;oldNear.forEach((a,i)=>lifeNear[i]=[...a]);lifeNear.length=OLD_TOWNS;landText=landBase
  useGrid(LC,LR);for(const k of list)keepWrite(k);useGrid(...was)
  landChunks.clear();landLeagues.clear();landWays.clear();turnOf.clear();landExtra=null;if(state?.life?.land?.g)state.life.land.g=landText;if(W?.land)W.g=landText
}
function keepWrite(k){
  const t=lifeTowns.length,text=[...landText];lifeTowns.push({name:k.name,size:k.size,place:lifeTowns[k.links[0].t].place,keep:k});landTowns.push(k.p);lifeNear.push([])
  for(const {t:o,path} of k.links){lifeNear[t].push(o);lifeNear[o].push(t);lifeRoads.push([t,o]);landRoads.push(path);for(const p of path.slice(1,-1))if(text[p]==='.')text[p]='d'}
  text[k.p]='c';landText=text.join('')
}
// Roads to the two or three nearest cities, by land only.
function keepLinks(p){
  const cost=(a,b)=>'sm'.includes(b)?1e9:b==='c'?30:footing(a,b),near=landTowns.map((q,t)=>[hexFar(q,p),t]).sort((a,b)=>a[0]-b[0]).slice(0,7),out=[]
  for(const [d,t] of near){if(out.length>2||out.length&&d>13)break;const w=hexWay(landText,LC,p,landTowns[t],cost);if(w&&w.cost<200&&!w.path.slice(1,-1).some(q=>landText[q]==='c'))out.push({t,path:w.path})}
  return out
}
function keepWhy(p){
  if(heroField()===null)return '성 밖으로 나가 터를 고르세요. 지도에서 들판을 누르면 그곳으로 갑니다.'
  if(!'.dfh'.includes(W.g[p]))return '이곳에는 성을 쌓을 수 없습니다. 들판·숲·언덕·길 위에서 쌓을 수 있습니다.'
  const near=Math.min(...landTowns.map(q=>hexFar(q,p)));if(near<3)return `다른 성과 너무 가깝습니다. 세 칸은 떨어져야 합니다. (지금 ${near}칸)`
  if((state.life.keeps||[]).length>=keepMax)return `한 사람이 쌓을 수 있는 성은 ${keepMax}개까지입니다.`
  if(wAt(p))return '이 칸에 부대가 있습니다.'
  if(hexNear[p].filter(q=>!'ms'.includes(W.g[q])).length<4)return '산과 물에 둘러싸여 드나들 길이 좁습니다.'
  if(!keepLinks(p).length)return '다른 도시로 이어지는 길을 낼 수 없는 곳입니다.'
  return ''
}
const KEEP_GOLD=800,KEEP_AP=3
function keepAsk(){
  const p=heroHex(),why=keepWhy(p),me=state.life.me;if(why)return lifeDone('내 성을 쌓는다',sayBox(lead,why),()=>{delete $('#panel').dataset.locked;$('#panel').close();warCard()})
  const s=statusOf(lead),free=s==='재야',band=s==='두령',can=homeRich()>=KEEP_GOLD&&me.ap>=KEEP_AP,near=landTowns.map((q,t)=>[hexFar(q,p),t]).sort((a,b)=>a[0]-b[0])[0][1]
  panel('내 성을 쌓는다',`${sayBox(lead,`${groundName[landText[p]]||'들판'}이라. 물이 가깝고 하늘이 넓군. 여기에 문을 세우자.`)}
    <p>${townName(near)} 가까운 이 자리에 새 도시가 생깁니다. 군사를 모으고, 장수를 두고, 출진도 할 수 있습니다. 여덟 달 동안은 아무도 넘보지 않지만, 그 뒤에는 다른 세력이 쳐들어올 수 있습니다.</p>
    <p>드는 것 <b>금 ${KEEP_GOLD}</b> (지금 ${homeRich().toLocaleString('ko')}) · <b>행동력 ${KEEP_AP}</b> (지금 ${me.ap})</p>
    <label class="editPick"><span>성 이름</span><input id="keepName" maxlength="4" value="${plain(heroes[lead].name).slice(0,2)}성" autocomplete="off"></label>
    ${s!=='군주'?`<label class="editPick" id="keepLand"><span>나라 이름</span><input id="keepRealm" maxlength="5" placeholder="비우면 ${heroes[lead].name}군" autocomplete="off"></label>`:''}
    <div class="lifeAsk">${s==='군주'||band?`<button class="plan" data-how="own" ${can?'':'disabled'}><b>쌓는다</b><small>${band?'이 성의 주인이 되어 군주로 섭니다':'우리 나라의 새 성이 됩니다'}</small></button>`:`${free?'':`<button class="plan" data-how="serve" ${can?'':'disabled'}><b>${forceName(myForce())}의 성으로 쌓는다</b><small>공적 +200 · 내가 이 성의 태수가 됩니다</small></button>`}<button class="plan" data-how="rise" ${can?'':'disabled'}><b>새 나라를 세운다</b><small>${free?'군주가 되어 천하에 이름을 겁니다':'주군을 떠나 독립합니다 · 악명이 오르고 옛 주군과 적이 됩니다'}</small></button>`}<button class="plan" id="keepNo"><b>그만둔다</b></button></div>`)
  $('#keepNo').onclick=()=>$('#panel').close();for(const b of document.querySelectorAll('[data-how]'))b.onclick=()=>{const name=plain($('#keepName').value)||heroes[lead].name.slice(0,2)+'성';if(lifeTowns.some(t=>t.name===name))return toast('이미 있는 이름입니다. 다른 이름을 지어 주세요.');keepBuild(p,name,b.dataset.how,plain($('#keepRealm')?.value||''))}
}
const realmName=n=>n?/[국군]$/.test(n)?n:n+'국':''
async function keepBuild(p,name,how,realm){
  const L=state.life,me=L.me;if(keepWhy(p)||homeRich()<KEEP_GOLD||me.ap<KEEP_AP)return
  const pals=how==='rise'?comrades():[],was=myForce(),near=herePlace();homePay(KEEP_GOLD);me.ap-=KEEP_AP
  const k={p,name,size:1,links:keepLinks(p),y:state.year,m:state.month,calm:L.turn+8};(L.keeps??=[]).push(k);delete W.fac[p];delete W.fires[p]
  const t=lifeTowns.length;L.towns.push({f:-1,gov:null,men:700,drill:35,farm:28,trade:22,craft:12,order:72,wall:34});keepsWake();landOn()
  delete me.at;delete me.near;manOf(lead).c=t;state.seat=lifeTowns[t].place;const T=L.towns[t]
  if(how==='rise'){if(was>=0){lifeEffect('villain+40');state.bond[forceOf(was).lord]=0;const F=forceOf(was);if(F.marshal===lead)F.marshal=null;if(L.towns[near].gov===lead)L.towns[near].gov=null}raise(true,pals);if(realmName(realm))forceOf(myForce()).title=realmName(realm);if(was>=0)appoint(was)}
  else{T.f=myForce();T.gov=lead;if(how==='own'&&me.band){T.men+=me.band;me.band=0;if(realmName(realm))forceOf(myForce()).title=realmName(realm);if(menOf(myForce()).length)for(const i of menOf(myForce()))if(!manOf(i).out)manOf(i).c=t}if(how==='serve')addMerit(200);appoint(myForce())}
  homeOwner();me.fame.virtue+=20;me.fame.valor+=10;me.cities++;lifeLog(`${townName(near)} 가까운 들에 ${name}${josa(name,'을','를')} 쌓다.${how==='rise'?` ${forceName(myForce())}의 깃발을 올리다.`:''}`)
  store();$('#panel').close();closeWar();L.view='land';await openLand(p)
  lifeDone(how==='rise'?'나라를 세우다':'성이 서다',`<img class="lifeScene" src="assets/top-wall.webp" alt="">${sayBox(lead,how==='rise'?`오늘부터 이 땅의 이름은 ${forceName(myForce())}이다. 문을 열어 두어라. 갈 곳 없는 이가 먼저 올 것이다.`:'첫 연기가 오르는군. 이제 이곳에도 저녁이 있다.')}<p class="gain">${name} · 병력 ${T.men.toLocaleString('ko')} · 덕망 +20 · 무명 +10${pals.length?`</p><p>${pals.slice(0,6).map(i=>heroes[i].name).join(' · ')}${pals.length>6?' 등':''}이 함께합니다.`:''}</p><p>성 둘레에 논과 성벽을 지어 키우세요. 도시로 들어가 <b>관청</b>에서 장정을 모으고 사람을 부를 수 있습니다.</p>`,()=>{delete $('#panel').dataset.locked;$('#panel').close();warCard()})
}
// A castle grows with the fields around it.
const keepFields=t=>homeMine().filter(([p,f])=>f.k==='논'&&hexFar(+p,landTowns[t])<=4).length
function keepOptions(t){
  const T=state.life.towns[t],K=lifeTowns[t].keep,out=[],rule=T.f===myForce()&&T.f>=0&&(isLord()||T.gov===lead);if(!rule)return out
  if(K&&K.size<3){landOn();const gold=K.size===1?1500:4000,need=K.size===1?3:6,have=keepFields(t);out.push(['성을 넓힌다',`${K.size===1?'중간':'큰'} 성으로 · 금 ${gold.toLocaleString('ko')} (지금 ${homeRich().toLocaleString('ko')}) · 네 칸 안의 내 논 ${have}/${need}`,()=>{homePay(gold);K.size++;lifeTowns[t].size=K.size;T.wall=Math.min(100,T.wall+15);T.hp=Math.round(cityMax(t));lifeLog(`${townName(t)}의 성벽을 넓히다.`);store();warUI&&(warUI.stale=true);lifeDone('성을 넓히다',`<p>새 성벽 안으로 골목이 하나 더 생겼습니다. 모을 수 있는 병력과 세금이 늘어납니다.</p>`,()=>lifeTownCard(t))},homeRich()<gold||have<need])}
  if(K)out.push(['성 이름을 바꾼다','',()=>keepRename('성 이름',K.name,4,n=>{if(lifeTowns.some(x=>x.name===n))return toast('이미 있는 이름입니다.');K.name=lifeTowns[t].name=n;return true},t)])
  if(isLord()&&t===herePlace())out.push(['나라 이름을 정한다',`지금 ${forceName(myForce())}`,()=>keepRename('나라 이름',forceOf(myForce()).title||'',5,n=>{forceOf(myForce()).title=realmName(n);lifeLog(`나라 이름을 ${realmName(n)}이라 정하다.`);return true},t)])
  return out
}
function keepRename(label,now,max,set,t){panel(label,`<label class="editPick"><span>${label}</span><input id="keepName" maxlength="${max}" value="${now}" autocomplete="off"></label><div class="modes"><button id="keepNo">취소</button><button id="keepOk" class="on">정한다</button></div>`);$('#keepNo').onclick=()=>lifeTownCard(t);$('#keepOk').onclick=()=>{const n=plain($('#keepName').value);if(!n)return toast('이름을 적어 주세요.');if(set(n)){store();warUI&&(warUI.stale=true);lifeTownCard(t)}}}
// ---------- how it all looks ----------
const homeKit=(()=>{
  const PLANK=3,BRICK=1,PAVE=5,EARTH=9,LOG=11,THATCH=8
  return {
    // A flooded terrace: water between low banks, rows of seedlings, a watcher's hut.
    논(){const b=fieldKit.make();b.box(0,-.06,0,.9,.062,.78,0x7a6a42,0,.97,EARTH);const X=[-.42,-.13,.15,.42],Z=[-.36,-.12,.13,.36];for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x0=X[i]+.014,x1=X[i+1]-.014,z0=Z[j]+.014,z1=Z[j+1]-.014,y=.006+.004*((i+j)%3);b.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0x5d7f86,0x6d8f86,0x56787c][(i*2+j)%3]);for(let n=0;n<35;n++){const x=x0+.012+(x1-x0-.024)*(n%7)/6,z=z0+.014+(z1-z0-.028)*(n/7|0)/4;b.post(x,y-.002,z,.0055,.026,[0x7fae3e,0x93b84a,0x6a9a36][(n+i)%3],3,0,.011)}}
      for(let i=0;i<4;i++)b.box(X[i],-.002,0,.022,.022,.76,0x8d7a4c,0,.7,EARTH);for(let j=0;j<4;j++)b.box(0,-.002,Z[j],.88,.022,.022,0x8d7a4c,0,.7,EARTH);const hx=.33,hz=-.26;for(const a of [-1,1])for(const e of [-1,1])b.post(hx+a*.045,.01,hz+e*.04,.006,.1,0x6b4a26,5);b.box(hx,.05,hz,.11,.012,.1,0x8a6238,0,1,PLANK).post(hx,.105,hz,.085,.06,0xb59a58,8,0,.006,THATCH);b.bar([-.28,.02,.24],[-.28,.12,.24],.005,0x6b4a26).bar([-.33,.09,.24],[-.23,.09,.24],.005,0x6b4a26).box(-.28,.05,.24,.045,.05,.016,0xb8412c,.4).post(-.28,.115,.24,.026,.024,0xc9a85a,7,0,.004,THATCH);return b.done()},
    // Half a length of wall, from the middle of a hexagon to its edge along +x.
    성벽(){const b=fieldKit.make(),L=.51,h=.17;b.box(L/2,-.09,0,L,.12,.2,0x837a66,0,1,BRICK).box(L/2,.02,0,L,h,.13,0x8f8b80,0,1,BRICK,PAVE,0xa8a294);for(const k of [1,-1])for(let i=0;i<6;i++)b.box(.042+i*.085,.02+h,k*.054,.05,.036,.022,0x97938a,0,1,BRICK,0,0xb4afa2);b.bar([L*.55,.19,-.0],[L*.55,.36,0],.0045,0x3b2814).quad([L*.55,.28,0],[L*.55+.075,.28,0],[L*.55+.075,.355,0],[L*.55,.355,0],0x999999,1,6);return b.done()},
    성벽탑(){const b=fieldKit.make();b.box(0,-.09,0,.24,.36,.24,0x8a867b,0,.92,BRICK,PAVE,0xa8a294);for(const k of [1,-1])for(let i=0;i<3;i++){b.box(-.075+i*.075,.27,k*.098,.045,.034,.022,0x97938a,0,1,BRICK).box(k*.098,.27,-.075+i*.075,.022,.034,.045,0x97938a,0,1,BRICK)}for(const a of [-1,1])for(const e of [-1,1])b.post(a*.062,.27,e*.062,.008,.09,0x7a2c1c,5);b.hall(0,.355,0,.22,.22,.075,0x4b5a5c,{ridge:.25,lift:.2,nu:4});return b.done()},
    목책(){const b=fieldKit.make();for(let i=0;i<11;i++){const x=.022+i*.047,h=.15+.02*((i*7)%4)/3;b.post(x,-.05,((i*5)%3-1)*.004,.021,h+.03,[0x7b5530,0x8a6238,0x6c4826][i%3],6,0,.02,LOG).post(x,h-.02,((i*5)%3-1)*.004,.02,.032,0xa58050,6,0,.001)}for(const y of [.035,.1])b.bar([0,y,.024],[.51,y,.024],.0085,0x5b3a1c,0,LOG);for(let i=0;i<3;i++)b.bar([.08+i*.17,0,-.1],[.08+i*.17,.1,-.015],.008,0x6b4826,0,LOG);return b.done()},
    목책탑(){const b=fieldKit.make();b.post(0,-.05,0,.036,.27,0x6c4826,8,0,.033,LOG).post(0,.215,0,.034,.045,0xa58050,8,0,.002);return b.done()}
  }
})()
// Which way each length of wall runs: toward other walls, a gate, or a cliff it can lean on.
function wallArms(p){const link=[],lean=[];for(let d=0;d<6;d++){const q=hexStep(p,d);if(q<0)continue;if(isWall(workAt(q))||W.g[q]==='c')link.push(d);else if('ms'.includes(W.g[q]))lean.push(d)}if(link.length>1)return link;if(link.length){const far=lean.find(d=>Math.min((d-link[0]+6)%6,(link[0]-d+6)%6)>1);return [link[0],far??(link[0]+3)%6]}return lean.length>1?lean.slice(0,2):[0,3]}
// Draws what the common pieces cannot; true when it has.
function homeDraw(p,f,X,Z,put,seat,land,paint){
  if(f.k==='논'){put('논',X,seat(X,Z,.3)-.002,Z,((p*13)%7-3)*.05,1,null);return true}
  if(f.k==='민가'){put('마을',X,seat(X,Z,.28)-.002,Z,((p*13)%7-3)*.12,1,null);return true}
  if(!isWall(f))return false
  const grow=f.wait?.55:1,y=land.height(X,Z);for(const d of wallArms(p)){const a=-d*Math.PI/3,ex=X+Math.cos(a)*.5,ez=Z-Math.sin(a)*.5,tilt=(y+land.height(ex,ez))/2;put(f.k,X,Math.max(-.02,tilt)-.004,Z,a,new T.Vector3(1,grow,1),paint)}put(f.k+'탑',X,Math.max(-.02,y)-.004,Z,0,new T.Vector3(1,grow,1),paint);return true
}
// The same on the flat map of phones without a stage.
function homeFlat(g,x,y,f){
  if(f.k==='논'){g.fillStyle='#7d6c42';g.fillRect(x-36,y-24,72,48);for(let i=0;i<3;i++)for(let j=0;j<2;j++){g.fillStyle='#5f8790';g.fillRect(x-33+i*23,y-21+j*22,20,19);g.fillStyle='#86b148';for(let n=0;n<12;n++)g.fillRect(x-31+i*23+(n%4)*5,y-18+j*22+(n>>2)*6,2,3)}return true}
  if(f.k==='민가'){for(const [a,b] of [[-20,-6],[14,-10],[-2,10]]){g.fillStyle='#d8c69c';g.fillRect(x+a-9,y+b-4,18,11);g.fillStyle='#9a7f48';g.beginPath();g.moveTo(x+a-13,y+b-3);g.lineTo(x+a,y+b-15);g.lineTo(x+a+13,y+b-3);g.fill()}return true}
  if(isWall(f)){const wood=f.k==='목책';for(let i=0;i<8;i++){g.fillStyle=wood?(i%2?'#7b5530':'#8a6238'):i%2?'#8f8b80':'#a5a196';g.fillRect(x-40+i*10,y-16-(wood&&i%2?3:0),9.500,28)}g.fillStyle=wood?'#5b3a1c':'#b4afa2';g.fillRect(x-40,y-(wood?4:19),80,4);return true}
  return false
}
