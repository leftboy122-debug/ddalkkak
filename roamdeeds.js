// Errands, the great map, and a horse that knows the road.
const roamDeeds=(()=>{
  const {clamp,lerp,hash}=roamLand,TAU=Math.PI*2
  let api,beam=null,path=null,goal=null,stuck=0,mark=null,dodge=0,shownText=''
  const quest=()=>state.roam?.quest
  const compass=(x,z)=>['북쪽','북동쪽','동쪽','남동쪽','남쪽','남서쪽','서쪽','북서쪽'][Math.round(((Math.atan2(x,-z)/TAU+1)%1)*8)%8]
  // ---------------------------------------------------------------- finding somewhere fit for a fight
  // Can a horse get there in a straight line: no deep water, no cliff?
  function clearWay(a,x,z){const l=Math.hypot(x-a.x,z-a.z),n=Math.ceil(l/4);let y=roamLand.ground(a.x,a.z);for(let i=1;i<=n;i++){const h=roamLand.ground(lerp(a.x,x,i/n),lerp(a.z,z,i/n));if(h<-.9||Math.abs(h-y)/(l/n)>1.1)return false;y=h}return true}
  function spot(from,near,far){
    const o={};for(let i=0;i<160;i++){const a=Math.random()*TAU,r=near+Math.random()*(far-near)*(.4+i/160),x=from.x+Math.cos(a)*r,z=from.z+Math.sin(a)*r,h=roamLand.ground(x,z,o)
      if(h<2||h>70||o.road<16||o.town>0||roamLand.cities.some(c=>Math.hypot(c.x-x,c.z-z)<c.half+34))continue
      if([[5,0],[-5,0],[0,5],[0,-5]].some(([u,v])=>Math.abs(roamLand.ground(x+u,z+v)-h)>2.2))continue
      const c=roamLand.nearCity(x,z,9e9);if(!clearWay(from,x,z)||!clearWay(c,x,z))continue
      return [Math.round(x),Math.round(z)]}
    return null
  }
  const foes={wei:'wolf',shu:'tiger',wu:'boar',jungle:'tiger',steppe:'wolf',desert:'wolf',taiga:'wolf',ice:'polar'},monsters={wei:'fox',wu:'fox',shu:'glutton',jungle:'glutton',steppe:'yaksha',desert:'yaksha',taiga:'chief',ice:'chief'}
  function offer(who,hero){
    const me=api.me,zone=roamLand.biome(me.x,me.z),roll=Math.random()
    if(roll<.26){
      const far=roamLand.cities.map(c=>({c,d:Math.hypot(c.x-me.x,c.z-me.z)})).filter(q=>q.d>260&&q.d<900),pick=far[Math.random()*far.length|0]
      if(pick){const c=pick.c;return {type:'letter',who,city:c.i,x:c.x,z:c.z,title:`${c.name}${c.key?'':'성'}에 편지 전하기`,gold:120+Math.round(pick.d/6),fame:1,ask:hero?`${c.name}성에 급히 전할 편지가 있소. 믿을 만한 사람이 그대뿐이구려.`:`${c.name}성에 사는 아들에게 편지 좀 전해 주시겠습니까? 글은 서생이 써 주었습니다.`}}
    }
    const boss=hero&&roll>.74,camp=!boss&&roll>.48,p=spot(me,boss?240:170,boss?520:380);if(!p)return null
    if(boss){const kind=mode==='history'?'chief':monsters[roamLand.biome(...p)],n=api.kinds[kind].name;return {type:'boss',who,kind,left:1,x:p[0],z:p[1],title:`${n} 토벌`,gold:600,fame:4,ask:mode==='history'?'사람을 해치는 거대한 이리가 있소. 사냥꾼 열이 가서 셋이 돌아왔소. 함께 이름을 걸어 보지 않겠소?':`밤마다 ${n}${josa(n,'이','가')} 나타나 마을이 비어 가오. 병사로는 안 되오. 그대라면 벨 수 있을 것이오.`}}
    if(camp)return {type:'camp',who,left:0,x:p[0],z:p[1],title:'도적 산채 소탕',gold:320,fame:2,ask:hero?'저 너머에 도적이 산채를 틀었소. 백성의 곡식을 되찾아 주시오.':'도적들이 겨울 날 곡식을 다 가져갔습니다. 제발 산채를 쳐 주십시오.'}
    const kind=foes[zone],k=api.kinds[kind],n=kind==='wolf'?4:kind==='boar'?3:1
    return {type:'hunt',who,kind,left:n,x:p[0],z:p[1],title:`${k.name} ${n}마리 사냥`,gold:110+n*25+(kind==='tiger'?110:0),fame:1,ask:`${k.name}${josa(k.name,'이','가')} 자꾸 내려와 밭일을 못 나갑니다. ${n}마리만 잡아 주시면 은혜를 잊지 않겠습니다.`}
  }
  // Choices added to anyone's conversation.
  function choices(who,hero,say){
    const q=quest();if(q)return [['맡은 일을 확인한다',()=>say(`${q.title}. 여기서 ${compass(q.x-api.me.x,q.z-api.me.z)}으로 ${Math.round(Math.hypot(q.x-api.me.x,q.z-api.me.z))}걸음쯤입니다.`,[['계속하겠습니다',()=>roamFolk.hush()],['그만두겠습니다',()=>{delete state.roam.quest;halt();light();api.save();say('사정이 있으셨겠지요. 다른 이에게 맡겨 보겠습니다.')}]])]]
    return [['부탁할 일이 있는지 묻는다',()=>{const o=offer(who,hero);if(!o)return say('지금은 별일 없습니다. 마음만 고맙게 받겠습니다.')
      say(`${o.ask} (보답: 금 ${o.gold} · 명성 ${o.fame}${hero?' · 친밀도':''})`,[['맡겠습니다',()=>{const {ask,...keep}=o;state.roam.quest=keep;api.save();roamFolk.hush();api.banner(o.title,'노란 빛기둥을 따라가세요');light()}],['다음에 하지요',()=>say('그렇군요. 마음이 바뀌시면 다시 찾아 주십시오.')]])}]]
  }
  function finish(){
    const q=quest();if(!q)return;delete state.roam.quest;state.roam.deeds=(state.roam.deeds||0)+1;state.gold+=q.gold;state.fame+=q.fame;if(heroes[q.who]&&q.who!==lead)befriend(q.who,15)
    api.banner('부탁 완수!',`${q.title} · 금 +${q.gold} · 명성 +${q.fame}`);api.cheer();if(goal?.quest)halt();light();api.save()
  }
  function light(){
    const q=quest();if(!q){if(beam){api.scene.remove(beam);beam.geometry.dispose();beam.material.dispose();beam=null}return}
    if(!beam){beam=new T.Mesh(new T.CylinderGeometry(1.1,1.6,90,18,1,true).translate(0,45,0),new T.MeshBasicMaterial({color:0xffc84a,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}));beam.renderOrder=3;api.scene.add(beam)}
    beam.position.set(q.x,roamLand.ground(q.x,q.z)-1,q.z)
  }
  function step(dt){
    const q=quest(),me=api.me
    if(q){
      const d=Math.hypot(q.x-me.x,q.z-me.z);if(beam){beam.visible=d>14;beam.material.opacity=clamp((d-10)/60,.05,.34)*(.85+.15*Math.sin(api.clock()*2))}
      if(q.type==='letter'){const c=roamLand.cities[q.city];if(Math.max(Math.abs(c.x-me.x),Math.abs(c.z-me.z))<c.half+9)finish()}
      else if(d<118&&!api.beasts().some(b=>b.lair==='quest'&&!b.gone))api.raise(q)
    }
  }
  function slain(b){const q=quest();if(!q||b.lair!=='quest'||q.type==='letter')return;if(q.type==='camp'){if(!api.beasts().some(o=>o.lair==='quest'&&!o.dead))finish()}else if(--q.left<=0)finish();else api.save()}
  // ---------------------------------------------------------------- the road home
  const edge=(c,u,v)=>Math.max(Math.abs(u-c.x),Math.abs(v-c.z)),around=c=>c.half*1.42+8
  // The path under the walls: a square ring, walked the shorter way round.
  function ring(c,p,q){const R=c.half+6.3,on=([x,z])=>{let u=x-c.x,v=z-c.z;const m=Math.max(Math.abs(u),Math.abs(v),.01);u*=R/m;v*=R/m;return Math.abs(v)>=R-.01?(v<0?u+R:4*R+(R-u)):(u>0?2*R+v+R:6*R+(R-v))},at=s=>{s=(s%(8*R)+8*R)%(8*R);const k=s%(2*R);return s<2*R?[c.x-R+k,c.z-R]:s<4*R?[c.x+R,c.z-R+k]:s<6*R?[c.x+R-k,c.z+R]:[c.x-R,c.z+R-k]},a=on(p),b=on(q);let w=((b-a)%(8*R)+8*R)%(8*R);if(w>4*R)w-=8*R;const out=[at(a)],dir=Math.sign(w);if(w)for(let k=dir>0?Math.floor(a/(2*R))+1:Math.ceil(a/(2*R))-1;(k*2*R-a)*dir<Math.abs(w);k+=dir)out.push(at(k*2*R));out.push(at(b));return out}
  function plan(x,z){
    // From inside a town, leave by the gate that faces the goal. The magistracy closes off the north.
    const home=roamLand.cities.find(c=>Math.max(Math.abs(c.x-api.me.x),Math.abs(c.z-api.me.z))<c.half+2),lead_=[];let me=api.me
    if(home){const g=[[0,1],[1,0],[-1,0],...(home.posts?[[0,-1]]:[])].map(([a,b])=>[home.x+a*(home.half+6.3),home.z+b*(home.half+6.3)]).sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z))[0];const way=roamTown.route(home,[me.x-home.x,me.z-home.z],[g[0]-home.x,g[1]-home.z]);if(way)for(const p of way.slice(1))lead_.push([p[0]+home.x,p[1]+home.z,1]);else lead_.push([home.x,home.z]);lead_.push(g);me={x:g[0],z:g[1]}}
    const close=(u,v)=>roamLand.cities.reduce((a,c)=>Math.hypot(c.x-u,c.z-v)<Math.hypot(a.x-u,a.z-v)?c:a),A=close(me.x,me.z),B=close(x,z),out=[]
    if(Math.hypot(x-me.x,z-me.z)>280&&A!==B){
      const dist=new Map([[A.i,0]]),from=new Map(),open=new Set([A.i]),shut=new Set()
      while(open.size){let i=[...open].reduce((a,b)=>dist.get(a)<dist.get(b)?a:b);open.delete(i);shut.add(i);if(i===B.i)break
        roamLand.roads.forEach((r,k)=>{const j=r.a===i?r.b:r.b===i?r.a:-1;if(j<0||shut.has(j))return;const c=roamLand.cities,l=dist.get(i)+Math.hypot(c[i].x-c[j].x,c[i].z-c[j].z);if(l<(dist.get(j)??1e9)){dist.set(j,l);from.set(j,[i,k]);open.add(j)}})}
      if(from.has(B.i)){const legs=[];for(let i=B.i;i!==A.i;){const [p,k]=from.get(i),r=roamLand.roads[k];legs.unshift(r.a===p?r.pts:[...r.pts].reverse());i=p}
        const all=legs.flat().map(p=>[p[0],p[1]]);let s=0,b=1e9;legs[0].forEach((p,i)=>{const d=Math.hypot(p[0]-me.x,p[1]-me.z);if(d<b){b=d;s=i}});out.push(...all.slice(s))}
    }
    out.push([x,z])
    // Ride round towns rather than through their walls.
    const pts=[[me.x,me.z],...out],done=[];const nearTown=(u,v)=>roamLand.cities.find(c=>edge(c,u,v)<c.half+6)
    for(let i=1;i<pts.length;i++){
      const last=i===pts.length-1,c=nearTown(...pts[i]);if(!c){done.push(pts[i]);continue}
      if(last){done.push(pts[i]);continue}
      let j=i;while(j<pts.length-1&&nearTown(...pts[j])===c)j++
      const p=done.at(-1)||pts[0],q=pts[j];if(edge(c,...q)<c.half+6){done.push(q);break}
      done.push(...ring(c,p,q));i=j-1
    }
    return [...lead_,...done]
  }
  function travel(x,z,o={}){goal={x,z,...o};path=plan(x,z);stuck=feel=side=0;mark=null;dodge=0;api.toast(`${o.name||'목적지'}${josa(o.name||'지','으로','로')} 자동 이동 · 조작하면 멈춥니다`)}
  let side=0,hug=0,feel=0,lost=0
  function halt(t){if(goal&&t)api.toast(t);goal=null;path=null}
  function steer(dt){
    if(!goal)return null;const me=api.me,left=Math.hypot(goal.x-me.x,goal.z-me.z)
    if(left<(goal.reach||7)){halt('도착했습니다');return null}
    // Street corners are turned on the spot; out in the open a wide sweep will do.
    while(path.length>1&&(Math.hypot(path[0][0]-me.x,path[0][1]-me.z)<(path[0][2]?2:9)||(!path[0][2]||Math.hypot(path[0][0]-me.x,path[0][1]-me.z)<4.5)&&Math.hypot(path[1][0]-me.x,path[1][1]-me.z)<Math.hypot(path[1][0]-path[0][0],path[1][1]-path[0][1])))path.shift()
    if(!mark||(mark.t+=dt)>2.2){if(path[0][2]&&(mark&&Math.hypot(me.x-mark.x,me.z-mark.z)<4||(lost=(lost||0)+1)>7)){lost=0;path=plan(goal.x,goal.z);if(++stuck>9){halt('길이 막혔습니다');return null}}else if(mark&&!path[0][2]&&Math.hypot(me.x-mark.x,me.z-mark.z)<4){if(feel<=0&&Math.floor(stuck)%3<2)feel=14;else{feel=0;dodge=1.5}stuck++;if(stuck>9){halt('길이 막혔습니다');return null}}else if(mark)stuck=Math.max(0,stuck-.3);mark={x:me.x,z:me.z,t:0}}
    dodge=Math.max(0,dodge-dt);const want=Math.atan2(path[0][0]-me.x,path[0][1]-me.z)
    if(dodge>0)return want+(Math.floor(stuck)%2?1.5:-1.5)
    if((feel-=dt)<=0){side=0;return want}
    // Feel ahead for banks too steep to climb and follow their foot, keeping to one side until the way opens.
    const far=Math.min(9,Math.hypot(path[0][0]-me.x,path[0][1]-me.z)),open=a=>{let h=roamLand.floor(me.x,me.z);for(let d=1.5;d<=far;d+=1.5){const y=roamLand.floor(me.x+Math.sin(a)*d,me.z+Math.cos(a)*d);if(y-h>.95||y<.35)return false;h=y}return true}
    if(open(want)){if((hug-=dt)<=0)side=0;if(!side||hug<=0)return want}
    else hug=1.2
    if(!side){let L=9,R=9;for(let k=1;k<=8;k++){if(L===9&&open(want+k*.3))L=k;if(R===9&&open(want-k*.3))R=k}side=L<=R?1:-1}
    for(let k=1;k<=8;k++)if(open(want+side*k*.3))return want+side*k*.3
    side=-side;return want+side*1.5
  }
  // ---------------------------------------------------------------- the great map
  let sheet=null,box=null
  const K=.42
  function chart(){
    if(sheet)return sheet
    const home=roamLand.cities.filter(c=>!c.key),xs=home.map(c=>c.x),zs=home.map(c=>c.z);box={x:Math.min(...xs)-260,z:Math.min(...zs)-220,X:Math.max(...xs)+260,Z:Math.max(...zs)+220}
    const w=Math.round((box.X-box.x)*K),h=Math.round((box.Z-box.z)*K),c=document.createElement('canvas'),S=10,small=document.createElement('canvas');c.width=w;c.height=h;small.width=Math.ceil(w/S);small.height=Math.ceil(h/S)
    const g=small.getContext('2d'),d=g.createImageData(small.width,small.height),tone={wei:[200,186,122],shu:[138,160,98],wu:[164,184,112],jungle:[112,150,88],steppe:[196,190,134],desert:[222,190,130],taiga:[196,206,196],ice:[232,238,243]}
    for(let j=0;j<small.height;j++)for(let i=0;i<small.width;i++){const x=box.x+(i+.5)*S/K,z=box.z+(j+.5)*S/K,y=roamLand.wild(x,z),m=roamLand.steepness(x,z);const near=[[0,0],[95,40],[-95,-40],[40,-95],[-40,95]].map(([u,v])=>tone[roamLand.biome(x+u,z+v)]),mean=[0,1,2].map(c=>near.reduce((s,t)=>s+t[c],0)/5);let q=y<.2?[104,152,176]:mean.map(v=>v*(1-m*.38)+(roamLand.wild(x-12,z-12)<y?10:-8));d.data.set([...q,255],(j*small.width+i)*4)}
    g.putImageData(d,0,0);const q=c.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(small,0,0,small.width*S,small.height*S);const at=(x,z)=>[(x-box.x)*K,(z-box.z)*K]
    q.lineJoin=q.lineCap='round';q.strokeStyle='#6898b0';for(const r of roamLand.rivers){q.lineWidth=Math.max(3,r.wide*2*K);q.beginPath();r.pts.forEach(p=>q.lineTo(...at(p[0],p[1])));q.stroke()}
    q.strokeStyle='#7d5429';q.lineWidth=1.6;q.setLineDash([6,3]);for(const r of roamLand.roads){if(roamLand.cities[r.a].key&&roamLand.cities[r.b].key)continue;q.beginPath();r.pts.forEach(p=>q.lineTo(...at(p[0],p[1])));q.stroke()}
    return sheet=c
  }
  function openMap(){
    const root=api.root();if(root.querySelector('.roamChart'))return
    api.pause(true);const src=chart(),e=document.createElement('section');e.className='roamChart';e.innerHTML='<div class="chartSheet"><canvas></canvas></div><header><b>천하 지도</b><span>성을 누르면 말이 길을 따라 데려다줍니다</span><button class="turn">세계 지도</button><button class="shut">닫기</button></header><footer hidden></footer>';root.append(e)
    const c=e.querySelector('canvas'),g=c.getContext('2d'),me=api.me,at=(x,z)=>[(x-box.x)*K,(z-box.z)*K];c.width=src.width;c.height=src.height;g.drawImage(src,0,0);g.textAlign='center'
    for(const h of roamLand.harbours){const [x,y]=at(h.x,h.z);g.font='900 20px sans-serif';g.fillStyle='#14507a';g.fillText('⚓',x,y+7)}
    for(const t of roamLand.cities){if(t.key)continue;const [x,y]=at(t.x,t.z),own=owned(t.i),been=state.roam.visited?.includes(t.i);g.fillStyle=own?'#1f57b0':been?'#9c2a1c':'#6d5a48';const e=3+t.tier*1.3;g.fillRect(x-e,y-e,e*2,e*2);g.strokeStyle=t.tier>4?'#ffcf4a':'#fff3d0';g.lineWidth=t.tier>3?2.4:1.5;g.strokeRect(x-e,y-e,e*2,e*2);g.font=`${t.tier>3?900:800} ${12+t.tier*1.6}px serif`;g.lineWidth=3;g.strokeStyle='#f6ebc8';const label=t.tier>4?'★'+t.name:t.name;g.strokeText(label,x,y-e-4);g.fillStyle=t.tier>4?'#8a1f10':'#2b1a0c';g.fillText(label,x,y-e-4)}
    const q=quest();if(q){const [x,y]=at(q.x,q.z);g.font='900 26px serif';g.lineWidth=4;g.strokeStyle='#5a2a00';g.strokeText('★',x,y+9);g.fillStyle='#ffc21a';g.fillText('★',x,y+9)}
    {const [x,y]=at(me.x,me.z);g.save();g.translate(x,y);g.rotate(Math.PI-me.face);g.fillStyle='#0f63d6';g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.moveTo(0,-13);g.lineTo(9,10);g.lineTo(0,5);g.lineTo(-9,10);g.closePath();g.stroke();g.fill();g.restore()
    const s=e.querySelector('.chartSheet');s.scrollLeft=x-s.clientWidth/2;s.scrollTop=y-s.clientHeight/2}
    const foot=e.querySelector('footer'),shut=()=>{e.remove();api.pause(false)},time=d=>{const s=Math.round(d*1.2/13);return s<60?`약 ${s}초`:`약 ${Math.round(s/60)}분`}
    e.querySelector('.turn').onclick=()=>{shut();roamAbroad.worldMap()};e.querySelector('.shut').onclick=shut;e.querySelector('.chartSheet').onclick=ev=>{
      const r=c.getBoundingClientRect(),u=(ev.clientX-r.left)/K+box.x,v=(ev.clientY-r.top)/K+box.z;let t=null,b=26/K;for(const k of roamLand.cities){if(k.key)continue;const d=Math.hypot(k.x-u,k.z-v);if(d<b){b=d;t=k}}
      const star=q&&Math.hypot(q.x-u,q.z-v)<Math.min(b,24/K);if(!t&&!star){foot.hidden=true;return}
      const X=star?q.x:t.x,Z=star?q.z:t.z,d=Math.hypot(X-me.x,Z-me.z),who=star?[]:officerLocations().filter(o=>o.city===t.i&&!o.ours).map(o=>o.name);foot.hidden=false
      foot.innerHTML=`<p><b>${star?q.title:t.name}</b> ${star?'':`<i>${roamLand.tierOf(t)}</i> `+cityRule(t.i)}<small>${Math.round(d)}m · 말로 ${time(d)}${who.length?' · 만날 수 있는 영웅: '+who.slice(0,5).join(', '):''}</small></p><button class="go">자동 이동</button>${!star&&(owned(t.i)||state.roam.visited?.includes(t.i))?'<button class="jump">바로 가기</button>':''}`
      foot.querySelector('.go').onclick=()=>{shut();star?travel(X,Z,{name:'부탁받은 곳',quest:true,reach:16}):travel(X,Z+t.half+13,{name:t.name+'성',reach:8})}
      const j=foot.querySelector('.jump');if(j)j.onclick=()=>{shut();halt();api.put(t.x+3,t.z+t.half+14,Math.PI)}
    }
  }
  function panel(){
    const e=api.root()?.querySelector('.roamTask');if(!e)return;const q=quest(),me=api.me;e.hidden=!q&&!goal;if(e.hidden)return
    const t=q?`<b>${q.title}${q.type==='hunt'?` · ${q.left}마리 남음`:''}</b><small>${compass(q.x-me.x,q.z-me.z)} ${Math.round(Math.hypot(q.x-me.x,q.z-me.z))}m · ${goal?'이동 중 (눌러서 멈춤)':'눌러서 자동 이동'}</small>`:`<b>자동 이동 중</b><small>${goal.name} ${Math.round(Math.hypot(goal.x-me.x,goal.z-me.z))}m · 눌러서 멈춤</small>`
    if(t!==shownText||!e.innerHTML){e.innerHTML=t;shownText=t}
    e.onclick=()=>goal?halt('멈췄습니다'):q&&travel(q.x,q.z,{name:'부탁받은 곳',quest:true,reach:q.type==='letter'?undefined:16})
  }
  return {begin(a){api=a;goal=path=null;shownText='';if(beam)beam=null;light()},end(){goal=path=null;if(beam){api.scene.remove(beam);beam.geometry.dispose();beam.material.dispose();beam=null}},step,steer,halt,travel,choices,slain,openMap,panel,offer,plan,get quest(){return quest()},get going(){return !!goal},pace(face,aim){if(!path?.[0]?.[2])return 1;const d=Math.abs(Math.atan2(Math.sin(aim-face),Math.cos(aim-face)));return d>1?.22:d>.4?.4:.62}}
})()
