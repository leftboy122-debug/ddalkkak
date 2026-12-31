// The hero on the country map: always to be seen, and free to ride to any city, hill, wood or shore.
// Way-finding over hexagons is shared with the lands met on the world voyage (landing.js).
const hexWay=(text,cols,from,to,cost)=>{
  const rows=text.length/cols,D=new Float64Array(text.length).fill(1e9),back=new Int32Array(text.length).fill(-1),heap=[[0,from]];D[from]=0
  const near=p=>{const x=p%cols,y=p/cols|0,o=y&1,out=[];for(const [a,b] of [[1,0],[-1,0],[o,1],[o-1,1],[o,-1],[o-1,-1]]){const X=x+a,Y=y+b;if(X>=0&&X<cols&&Y>=0&&Y<rows)out.push(Y*cols+X)}return out}
  const push=x=>{let i=heap.push(x)-1;while(i){const j=i-1>>1;if(heap[j][0]<=heap[i][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}},pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){let k=2*i+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[i][0]<=heap[k][0])break;[heap[i],heap[k]]=[heap[k],heap[i]];i=k}}return top}
  while(heap.length){const [n,p]=pop();if(p===to)break;if(n>D[p])continue;for(const q of near(p)){const m=n+cost(text[p],text[q]);if(m<D[q]){D[q]=m;back[q]=p;push([m,q])}}}
  if(D[to]>=1e8)return null;const path=[];for(let p=to;p>=0;p=back[p])path.unshift(p);return {path,cost:D[to],at:D}
}
const footing=(a,b)=>({d:.7,b:.8,c:.8,'.':1,f:1.7,h:1.7,m:3,r:2.2,s:1.3}[b]??1)+((a==='s')!==(b==='s')?2:0)
const groundName={'.':'들판',f:'숲',h:'언덕',m:'산',r:'강',d:'길',s:'바다',b:'다리',c:'성'}
// A round portrait on a pin above somebody who matters.
function heroPin(g,x,y,id,name,k=1){
  g.save();g.translate(x,y);g.scale(k,k);g.fillStyle='#ffd866';g.beginPath();g.moveTo(-6,-10);g.lineTo(6,-10);g.lineTo(0,0);g.fill();g.beginPath();g.arc(0,-25,18,0,7);g.fill();g.save();g.beginPath();g.arc(0,-25,15.5,0,7);g.clip();g.fillStyle='#3a3226';g.fillRect(-16,-41,32,32);const img=plateFace(id);if(img)g.drawImage(img,0,0,img.naturalWidth,img.naturalWidth,-16,-41,32,32);g.restore()
  g.font='700 12px "Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(name).width+12;g.fillStyle='#1a130bea';g.beginPath();g.roundRect(-w/2,-60,w,16,4);g.fill();g.fillStyle='#ffe6a3';g.fillText(name,0,-51.500);g.restore()
}
// ---------- where the hero is ----------
// me.at is a hexagon in the open; without it the hero is inside the city of manOf(lead).c.
function heroField(){const me=state.life?.me;if(!me||me.at===undefined)return null;if(manOf(lead).out||me.near!==herePlace()){delete me.at;delete me.near;return null}return me.at}
const heroHex=()=>heroField()??landTowns[herePlace()]
const heroShown=()=>state.life&&!manOf(lead).out
const STEP_=7
function heroWay(to){
  const from=heroHex(),t=landTownAt(to),way=hexWay(landText,LC,from,to,footing);if(!way||way.path.length<2)return null
  const me=state.life.me;way.town=t;way.ap=heroField()===null&&t>=0?travelCost(t):Math.max(0,Math.ceil((way.cost-(me.stride||0))/STEP_-1e-6));way.reach=way.path.length-1
  if(way.ap>me.ap){const can=(me.stride||0)+me.ap*STEP_;let k=0;for(let i=1;i<way.path.length;i++)if(way.at[way.path[i]]<=can)k=i;way.reach=k}
  return way
}
const heroNeed=t=>{if(heroField()===null)return t===herePlace()?0:travelCost(t);return heroWay(landTowns[t])?.ap??99}
// ---------- choosing a place ----------
function heroAsk(p){
  const ui=warUI,way=heroWay(p),me=state.life.me;if(p===heroHex()||!way){ui.plan=null;ui.info=null;return warCard()}
  ui.plan=way;ui.stale=true;const near=landTowns.map((q,t)=>[hexFar(q,p),t]).sort((a,b)=>a[0]-b[0])[0],short=way.ap>me.ap,boat=way.path.some(q=>landText[q]==='s')
  $('#warCard').innerHTML=`<div class="warFace"><img src="${face(lead)}" alt=""><div><b>${groundName[landText[p]]||'들판'}</b> ${townName(near[1])}에서 ${near[0]}칸<small>${way.path.length-1}칸 길${boat?' · 배를 탑니다':''} · ${way.ap?'행동력 '+way.ap:'행동력을 쓰지 않습니다'} (지금 ${me.ap})</small></div></div>
    <div class="warArts"><button id="hGo" class="on" ${short&&!way.reach?'disabled':''}><b>${short?way.reach?'갈 수 있는 데까지 간다':'행동력이 모자랍니다':'이곳으로 간다'}</b><small>${short?`${way.reach}칸 · 다음 달에 이어서 갑니다`:'가는 길을 지켜봅니다'}</small></button><button id="hNo"><b>취소</b></button></div>`
  $('#hGo').onclick=()=>heroRide(way);$('#hNo').onclick=()=>{ui.plan=null;ui.stale=true;warCard()}
}
// ---------- the ride itself ----------
async function heroRide(way){
  const ui=warUI,me=state.life.me;if(!ui||ui.busy)return;const whole=way.reach>=way.path.length-1,path=way.path.slice(0,way.reach+1);if(path.length<2)return
  ui.busy=true;ui.sel=ui.info=null;ui.plan={...way,path};ui.moving=(ui.moving||0)+1;let skip=false
  $('#warCard').innerHTML=`<div class="warFace"><img src="${face(lead)}" alt=""><div><b>${heroes[lead].name}</b> ${way.town>=0&&whole?townName(way.town)+'(으)로':'길을 따라'} 가는 중<small id="hRoad"></small></div></div><div class="warArts"><button id="hSkip"><b>건너뛰기</b></button></div>`;$('#hSkip').onclick=()=>skip=true
  const pts=path.map(p=>hexXY(p));if(landTownAt(path[0])>=0)pts[0]=[pts[0][0]+50,pts[0][1]+40];if(landTownAt(path.at(-1))>=0)pts[pts.length-1]=[pts.at(-1)[0],pts.at(-1)[1]+34]
  const each=(ui.quick?.5:1)*Math.max(190,Math.min(1000,8200/path.length)),total=each*(path.length-1),t0=performance.now(),far0=ui.flat?0:field3D.lens.far,far1=Math.min(far0,7.4),h=ui.hero={x:pts[0][0],y:pts[0][1],turn:0,go:1}
  try{await new Promise((ok,no)=>{const f=()=>{
    if(ui.gone)return no('gone');const k=skip?1:Math.min(1,(performance.now()-t0)/total),n=k*(path.length-1),i=Math.min(path.length-2,Math.floor(n)),u=n-i,[ax,ay]=pts[i],[bx,by]=pts[i+1];h.x=ax+(bx-ax)*u;h.y=ay+(by-ay)*u;const c=landText[path[u<.5?i:i+1]];h.ground=c
    const a=Math.atan2(-(field3D.vz(by)-field3D.vz(ay)),field3D.vx(bx)-field3D.vx(ax));h.turn+=Math.atan2(Math.sin(a-h.turn),Math.cos(a-h.turn))*(i||u>.2?.18:1);if(!ui.flat)field3D.lens.far+=(far1-field3D.lens.far)*.06;landFocus(h.x,h.y);const e=$('#hRoad');if(e&&e.now!==c){e.now=c;e.textContent=`${groundName[c]||'들판'}${c==='s'?' · 배로 건넙니다':c==='m'?' · 말에서 내려 산을 넘습니다':''}`}
    ui.stale=true;k<1?requestAnimationFrame(f):ok()};f()})
  }catch(e){if(e!=='gone')throw e;return}finally{ui.moving--}
  h.go=0;ui.busy=false;ui.plan=null;const end=path.at(-1),town=landTownAt(end),paid=whole?way.ap:me.ap;if(heroField()!==null||way.town<0||!whole){me.stride=Math.max(0,(me.stride||0)+paid*STEP_-way.at[end])}
  if(town>=0){
    if(town!==herePlace()){me.ap+=travelCost(town);travel(town)}delete me.at;delete me.near;me.ap=Math.max(0,me.ap-paid);ui.hero=null;store();warSay(`${townName(town)}에 닿았습니다.`);await pause(450);if(ui.gone)return
    state.life.view='city';closeWar();return openLife()
  }
  me.ap=Math.max(0,me.ap-paid);const near=landTowns.map((q,t)=>[hexFar(q,end),t]).sort((a,b)=>a[0]-b[0])[0][1];if(near!==herePlace()){const e=me.errand;me.errand=null;me.ap+=travelCost(near);travel(near);me.errand=e}
  me.at=end;me.near=herePlace();ui.hero=null;store();landRefresh();warCard();warSay(whole?`${groundName[landText[end]]||'들판'}에 닿았습니다. 지도 아무 곳이나 눌러 계속 갈 수 있습니다.`:'행동력이 다했습니다. ‘다음 순’으로 달이 바뀌면 이어서 갑니다.')
}
// From a gate or a card: open the map if need be, then set out.
async function heroSetOut(t){
  $('#panel').open&&$('#panel').close();if(!warUI?.land||warUI.gone){await openLand(heroHex());for(let i=0;i<600&&$('dialog[open]');i++)await pause(200)}
  if(!warUI?.land)return;const way=heroWay(landTowns[t]);if(way)return heroRide(way)
}
// ---------- what the open country holds ----------
const wildFinds={
  m:['절벽 아래에서 귀한 약초를 캤다.|gold+90','산꼭대기에서 해가 뜰 때까지 창을 휘둘렀다.|valor+14','눈 밑에서 솟는 샘을 찾아 나무꾼들에게 알려 주었다.|virtue+12'],f:['사냥한 사슴을 산촌 사람들과 나누었다.|virtue+10 gold+30','멧돼지와 맞닥뜨려 단창으로 쓰러뜨렸다.|valor+12 gold+40','숲속 초막의 은자와 밤새 병법을 논했다.|letters+14'],
  h:['언덕 위에서 지형을 그려 두었다.|letters+10','양 떼를 잃은 목동을 도와 온 언덕을 뒤졌다.|virtue+10'],'.':['비에 쓰러진 볏단을 농부들과 함께 세웠다.|virtue+10','들판에서 말을 달리며 활을 쏘았다.|valor+10','버려진 우물에서 낡은 돈꾸러미를 건졌다.|gold+110'],
  d:['길가 주막에서 상인들의 셈을 도왔다.|letters+8 gold+40','부서진 수레바퀴를 함께 고쳐 주었다.|virtue+8 gold+30'],s:['그물을 던져 큰 물고기를 잡아 팔았다.|gold+70','별을 보고 뱃길 읽는 법을 배웠다.|letters+12'],r:['여울에서 낚은 잉어를 저녁으로 구웠다.|gold+30 virtue+6','떠내려가는 나룻배를 헤엄쳐 붙잡았다.|valor+12']
}
function heroLook(){
  const me=state.life.me,p=heroField();if(p===null||me.ap<1)return toast('행동력이 모자랍니다.');const key=state.year*36+state.month*3+W.decade+'.'+p;if(me.looked===key)return toast('이곳은 이미 둘러보았습니다.');me.looked=key;me.ap--;const c=landText[p]
  if('mfhd.'.includes(c)&&Math.random()<.24){const n=2+Math.floor(Math.random()*4),odds=clamp(.35+(st(lead,'force')-55)/90-n*.03,.12,.96);store();return lifeAsk('산적을 만났다',`${sayBox(20,'가진 것을 다 내놓으면 목숨은 살려 주지!')}<p>산적 ${n*4}명이 길을 막았습니다. 이길 가능성 ${Math.round(odds*100)}%</p>`,[['맞서 싸운다','이기면 금과 무명',()=>{const win=Math.random()<odds;lifeDone(win?'산적을 물리치다':'겨우 빠져나오다',`<p>${win?'두목이 무릎을 꿇자 나머지는 흩어졌습니다.':'상처를 입고 말을 달려 벗어났습니다.'}</p><p class="prize">${lifeEffect(win?`gold+${60+n*25} valor+${12+n*2}`:`gold-${Math.min(state.gold,60+n*15)} valor+3`)}</p>`,()=>{closeAsk();heroCard()})}],['말을 돌려 피한다','',()=>{closeAsk();heroCard()}]])}
  const [text,gain]=anyOf(wildFinds[c]||wildFinds['.']).split('|');lifeDone(`${groundName[c]||'들판'}을 둘러보다`,`<p>${text}</p><p class="prize">${lifeEffect(gain)}</p>`,()=>{closeAsk();heroCard()});store()
}
const heroCard=()=>{if(warUI?.land)warCard()}
function heroIdle(){
  if(!heroShown())return '';const p=heroField(),me=state.life.me;if(p===null){const t=herePlace();setTimeout(()=>{const a=$('#hBuild'),b=$('#hIn');if(a)a.onclick=homeMenu;if(b)b.onclick=()=>$('#landCity').click()});return `<div class="warFace"><img src="${face(lead)}" alt=""><div><b>${heroes[lead].name}</b> ${townName(t)}에 머무는 중<small>행동력 ${me.ap} / ${maxAp()} · 지도 아무 곳이나 누르면 그곳으로 갑니다</small></div></div><div class="warArts"><button id="hBuild" class="on"><b>성 밖에 짓는다</b><small>논 · 벽 · 망루</small></button><button id="hIn"><b>성안으로</b><small>${townName(t)}</small></button></div>`}
  const near=landTowns.map((q,t)=>[hexFar(q,p),t]).sort((a,b)=>a[0]-b[0])[0];setTimeout(()=>{const a=$('#hLook'),b=$('#hHome'),c=$('#hBuild');if(c)c.onclick=homeMenu;if(a)a.onclick=()=>!warUI.busy&&heroLook();if(b)b.onclick=()=>!warUI.busy&&heroAsk(landTowns[near[1]])})
  return `<div class="warFace"><img src="${face(lead)}" alt=""><div><b>${heroes[lead].name}</b> ${groundName[landText[p]]||'들판'} · ${townName(near[1])}에서 ${near[0]}칸<small>행동력 ${me.ap} / ${maxAp()} · 지도 아무 곳이나 누르면 그곳으로 갑니다</small></div></div><div class="warArts"><button id="hLook" class="on" ${me.ap?'':'disabled'}><b>둘러본다</b><small>행동력 1</small></button><button id="hBuild"><b>짓는다</b><small>성 · 논 · 벽</small></button><button id="hHome"><b>${townName(near[1])}(으)로</b><small>가까운 성</small></button></div>`
}
// ---------- drawing ----------
function heroSpot(){const h=warUI.hero;if(h)return h;const p=heroHex(),[x,y]=hexXY(p),t=landTownAt(p);const home=t>=0&&heroField()===null;return {x:x+(home?50:0),y:y+(home?40:0),turn:-.9,go:0,ground:t>=0?'c':landText[p]}}
function heroThing(now,near){
  if(!heroShown())return;const F=field3D,h=heroSpot(),X=F.vx(h.x),Z=F.vz(h.y);if(!near(X,Z,.5)||F.lens.far>26)return
  const k=Math.max(1.65,F.lens.far/5.6);if(h.ground==='s')return F.put('배',X,-.05+Math.sin(now/600)*.012,Z,h.turn,1.25*Math.max(1,k*.65),F.paint('#c0392b'));const foot=h.ground==='m';F.shade(X,Z,.19*k);F.person(castId(lead),X,Z,h.turn,h.go?foot?'walk':'run':'idle',h.go?now/1000*(foot?1.1:1.5):now/5000,{mounted:!foot,scale:foot?k*1.2:k})
}
function heroMark(g){if(!heroShown())return;const h=heroSpot(),[x,y]=field3D.toScreen(h.x,h.y,.17*Math.max(1.65,field3D.lens.far/5.6)+(h.ground==='s'?.25:0));heroPin(g,x,y,lead,heroes[lead].name,field3D.lens.far>20?.75:1)
  const way=warUI.plan;if(way){g.save();g.setLineDash([9,8]);g.lineDashOffset=-performance.now()/45;g.strokeStyle='#ffe07ae0';g.lineWidth=3;g.beginPath();way.path.forEach((p,i)=>{const [a,b]=field3D.toScreen(...hexXY(p),.05);i?g.lineTo(a,b):g.moveTo(a,b)});g.stroke();g.restore()}}
