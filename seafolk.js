// Everyone else on the world chart: merchantmen, warships and pirates at sea, caravans, travellers, patrols, robbers and
// thieves on the roads. They keep to real routes between the known towns, chase or flee, and can be met.
const seaFolk=(()=>{
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const kinds={
    trader:{sea:1,name:'무역선',speed:.42,mark:'商'},navy:{sea:1,name:'군선',speed:.5,mark:'兵'},fisher:{sea:1,name:'고깃배',speed:.22,mark:'漁'},pirate:{sea:1,name:'해적선',speed:.5,mark:'賊',bad:1},
    caravan:{name:'상단',speed:.24,mark:'商'},walker:{name:'나그네',speed:.17,mark:'客'},patrol:{name:'기마대',speed:.42,mark:'兵'},bandit:{name:'산적',speed:.34,mark:'賊',bad:1},thief:{name:'도적',speed:.4,mark:'盜',bad:1}
  }
  const hullOf={rome:'galley',egypt:'galley',persia:'dhow',india:'dhow',desert:'dhow',market:'dhow',britain:'longship',forest:'longship',taiga:'longship',maya:'canoe',andes:'canoe',prairie:'canoe',outback:'canoe',coast:'canoe'},hues=[0xb8412c,0x2f5f9a,0xc78f2a,0x3f7a4a,0x7a3f86,0x2f8088,0xa3552a]
  const hueOf=k=>hues[(k||'').split('').reduce((s,c)=>s+c.charCodeAt(0),0)%hues.length],hex=n=>'#'+n.toString(16).padStart(6,'0')
  let fine=null,kitted=false,list=[],crowd=null,at=null,spawnAt=0,tags=new Map(),chase=null,chaseAt=0,meeting=null,serial=0
  const lanes=new Map(),V=()=>state.voyage,where=e=>({lat:e.lat,lon:e.lon}),calm=()=>state.view!=='voyage'||!$('#stage').hidden||$('dialog[open]')||portOpen||busy
  // ---------- roads and sea lanes ----------
  function lane(){
    const v=V(),near=Object.keys(towns).filter(k=>!offChart(towns[k])&&span(v,towns[k])<34).sort((a,b)=>span(v,towns[a])-span(v,towns[b])).slice(0,9);if(near.length<2)return
    const a=pick(near.slice(0,5)),b=pick(near.filter(k=>k!==a)),key=[a,b].sort().join('|');if(lanes.has(key))return;let path=route.find(towns[a],towns[b]);path=path?[{lat:towns[a].lat,lon:towns[a].lon,sea:path[0]?.sea},...path]:[]
    const parts=[];let run=[];path.forEach((p,i)=>{if(run.length&&run.at(-1).sea!==p.sea){if(run.length>1)parts.push(run);run=[]}run.push(p);if(i===path.length-1&&run.length>1)parts.push(run)});lanes.set(key,parts);if(lanes.size>60)lanes.delete(lanes.keys().next().value)
  }
  const owner=p=>Object.keys(nations).filter(k=>!offChart(nations[k])).sort((a,b)=>span(nations[a],p)-span(nations[b],p))[0]
  // A place on some lane, out of sight or nearly so.
  function place(sea,near=5,wide=11){
    const v=V(),spots=[];for(const parts of lanes.values())for(const run of parts){if(!!run[0].sea!==sea)continue;for(let i=1;i<run.length;i++){const a=run[i-1],b=run[i],n=Math.max(1,Math.ceil(span(a,b)/1.5));for(let k=0;k<n;k++){const p={lat:a.lat+(b.lat-a.lat)*k/n,lon:a.lon+lonGap(a.lon,b.lon)*k/n},d=span(v,p);if(d>near&&d<wide&&route.isSea(p.lat,p.lon)===sea)spots.push([p,run,i])}}}
    if(spots.length)return pick(spots);for(let i=0;i<14;i++){const a=rand(0,6.28),r=rand(near,wide),p={lat:v.lat+Math.sin(a)*r,lon:v.lon+Math.cos(a)*r};if(p.lat<70&&p.lat>-45&&route.isSea(p.lat,p.lon)===sea)return [p,null,0]}
  }
  function add(kind,spot){
    const k=kinds[kind];spot??=place(!!k.sea,list.length<6?2.6:5);if(!spot)return;const [p,run,i]=spot,nation=owner(p),n=nations[nation],home=homePorts.includes(Object.keys(towns).filter(k=>!offChart(towns[k])).sort((a,b)=>span(towns[a],p)-span(towns[b],p))[0])||!!lands()[nation],back=Math.random()<.5,e={id:++serial,kind,home:home&&!k.bad,lat:p.lat,lon:((p.lon+540)%360)-180,h:rand(0,6.28),nation,seed:Math.random(),v:0,rest:0,tired:0,run,i:run?back?i-1:i:0,way:back?-1:1,power:k.bad?Math.min(3,1+(Math.random()<.45+Math.min(.3,V().days/900)?1:0)+(Math.random()<.22?1:0)):Math.max(1,Math.round(n.power/6))}
    e.hull=kind==='pirate'?'junk':kind==='fisher'?'canoe':hullOf[n.set]||'junk';if(kind!=='fisher'&&e.hull==='canoe')e.hull=kind==='navy'?'longship':'dhow';e.hue=k.bad?0x2a2422:hueOf(nation);if(e.home){e.hue=0x2f5fae;if(kinds[kind].sea&&kind!=='fisher')e.hull='junk'}e.name=k.bad||kind==='walker'||kind==='fisher'?k.name:`${e.home?'우리':nation} ${k.name}`
    if(kind==='trader'||kind==='caravan'){const near=Object.values(towns).filter(t=>!offChart(t)&&span(t,p)<40).sort(()=>Math.random()-.5);e.goods=near[0]?.goods||n.goods}
    list.push(e);return e
  }
  // ---------- life on the chart ----------
  function step(dt){
    const v=V();if(!v)return;const v0=v.lat+v.lon;void v0;spawnAt-=dt;if(spawnAt<0){spawnAt=.55;if(lanes.size<8||Math.random()<.12)lane();fill()}
    const town=nearTown()
    for(const e of [...list]){
      const K=kinds[e.kind],d=span(v,e),same=(v.mode==='sea')===!!K.sea;e.d=d;if(d>17&&e!==chase||e.gone){drop(e);continue}e.rest-=dt;let aim=null,speed=K.speed;e.tired=Math.max(0,e.tired-dt)
      const angry=K.bad||(e.kind==='navy'||e.kind==='patrol')&&!e.home&&atWar(e.nation)
      // Pursuit begins only while the traveller is on the move, and never at a town's gate.
      if(e.stolen){aim=Math.atan2(e.lat-v.lat,lonGap(e.lon,v.lon)*-1);speed=1.45;e.flee=(e.flee||0)+dt;if(e.flee>26||d>9){toast('도적이 멀리 달아났습니다.');drop(e);continue}}
      else if(e.hunt>0){e.hunt-=dt;aim=Math.atan2(e.lat-v.lat,lonGap(e.lon,v.lon));speed=1.9;if(e.hunt<=0||!same||town&&d>1.5){e.hunt=0;e.tired=22;if(d>1.5)toast(`${e.name}${josa(e.name,'을','를')} 따돌렸습니다.`)}}
      else if(angry&&same&&course&&!town&&d<4.2&&!e.tired&&!e.prey&&v.food>0&&(calmAt??0)<v.days){e.hunt=9;toast(e.kind==='thief'?'누군가 뒤를 밟습니다…':`${e.name}${josa(e.name,'이','가')} 뒤쫓아 옵니다!`);tone(150)}
      else if(e.prey){const p=e.prey;if(p.gone||!list.includes(p))e.prey=null;else{aim=Math.atan2(e.lat-p.lat,lonGap(e.lon,p.lon));speed=span(e,p)<.7?.05:.95;p.rest=Math.max(p.rest,.4);if(span(e,p)<.7){e.raid=(e.raid||0)+dt;p.hurt=1;if(e.raid>45){p.gone=1;e.prey=null;e.raid=0}}}}
      else if(K.bad&&e.kind!=='thief'&&Math.random()<dt*.05){const p=list.find(q=>(q.kind==='trader'||q.kind==='caravan')&&!!kinds[q.kind].sea===!!K.sea&&span(q,e)<5);if(p)e.prey=p}
      if(aim===null&&e.rest<=0){
        if(e.run){const t=e.run[e.i];if(!t||span(e,t)<.25){e.i+=e.way;if(!e.run[e.i]){e.way*=-1;e.i+=e.way*2;e.rest=rand(1,5);if(!e.run[e.i])e.run=null}}if(e.run?.[e.i]){const q=e.run[e.i];aim=Math.atan2(e.lat-q.lat,lonGap(e.lon,q.lon))}}
        else{e.turn=(e.turn||0)+rand(-1,1)*dt;aim=e.h+e.turn*dt;if(Math.abs(e.turn)>.5)e.turn*=.9}
      }
      const go=e.rest>0&&!e.hunt&&!e.stolen?0:aim===null?0:speed*Math.min(2,Math.max(1,pace*.7));e.v+=(go-e.v)*Math.min(1,dt*2);if(aim!==null)e.h+=wrapA(aim-e.h)*Math.min(1,dt*2.6)
      if(e.v>.01){const l=e.v*dt,lat=e.lat-Math.sin(e.h)*l,lon=e.lon+Math.cos(e.h)*l/Math.max(.35,Math.cos(e.lat*Math.PI/180))*.9;if(e.run&&!e.hunt&&!e.stolen&&!e.prey||route.isSea(lat,lon)===!!K.sea&&lat<74&&lat>-46){e.lat=lat;e.lon=((lon+540)%360)-180}else{e.h+=1.7*dt*8;e.v*=.5;if(e.hunt&&(e.stuck=(e.stuck||0)+dt)>2){e.hunt=0;e.stuck=0;e.tired=15}}}
      if(same&&d<.62&&(e.hunt>0||chase===e||e.stolen)){contact(e);return}
    }
    // The ship we asked to follow keeps moving, so the course does too.
    if(chase&&(chaseAt-=dt)<0){if(!list.includes(chase)){chase=null}else{chaseAt=.35;const d=span(v,chase),sea=!!kinds[chase.kind].sea;if(d<(landing.open?.9:3.4)&&(v.mode==='sea')===sea){course=[{...where(chase),sea}];goalTown=null}else if(landing.open&&!sea){if((chaseAt=1.2)&&!landing.follow(chase))chase=null}else if(!course)chase=null}}
  }
  function fill(){
    const count=f=>list.filter(f).length,sea=e=>kinds[e.kind].sea,bad=e=>kinds[e.kind].bad;if(count(sea)<7){const r=Math.random();add(count(e=>sea(e)&&bad(e))<1&&r<.22?'pirate':r<.55?'trader':r<.78?'fisher':'navy')}
    if(count(e=>!sea(e))<7){const r=Math.random();add(count(e=>!sea(e)&&bad(e))<2&&r<.3?r<.2?'bandit':'thief':r<.58?'caravan':r<.84?'walker':'patrol')}
  }
  function drop(e){list=list.filter(q=>q!==e);if(chase===e)chase=null;const t=tags.get(e.id);if(t){t.remove();tags.delete(e.id)}if(e.mesh){e.mesh.parent?.remove(e.mesh);e.mesh=null}}
  let calmAt=0,eye=null,bound=null
  // ---------- drawing ----------
  // Suits for each calling, and whether they ride.
  const suits={기수:[28,1],농부:[19],상인:[30],여인:[23],선비:[14],창:[20],극:[16],기:[20,1],두목:[18,1],칼:[38,0,1],객상:[37],부인:[39]};let beat=0
  function draw(t,dt,n,grow){
    const I=sea3D.inner;if(!V())return;if(!crowd||at!==I.scene){at=I.scene;crowd=folkCrowd(I.scene,{수레:14},new T.Vector3(-.5,.75,.42).normalize());fine=fineCrowd(I.scene,{cap:34});list.forEach(e=>e.mesh=null);shipwright.ready().then(()=>kitted=true);worldTowns.ready().then(()=>{if(V()&&sea3D.opened){laid='';layTowns()}}).catch(()=>{})}
    landing.watch();if(!calm())step(dt);crowd.begin(t);fine.begin(++beat%4?0:1);const far=I.view.dist>46,wide=grow
    for(const e of list){
      const K=kinds[e.kind],x=I.local(I.X(e.lon)),z=I.Z(e.lat),fx=Math.cos(e.h),fz=Math.sin(e.h),face=Math.atan2(fx,fz)
      if(K.sea){
        if(!kitted)continue;if(!e.mesh){e.mesh=shipwright.ship(e.hull,e.hue,{pirate:e.kind==='pirate',fine:.5});e.mesh.traverse(q=>q.castShadow=false);I.scene.add(e.mesh)}const k=(e.hull==='canoe'?.05:.052)*wide*(e.kind==='navy'?1.12:1),q=t*1.4+e.seed*9;e.mesh.visible=!far;e.mesh.scale.setScalar(k);e.mesh.position.set(x,.045*wide+.012*Math.sin(q)*wide,z);e.mesh.rotation.set(.03*Math.sin(q*.9),face,.05*Math.sin(q),'YXZ')
      }else if(!far){
        const s=2.9*wide,put=(kind,back,side,color,ph=0,k=1)=>{const X=x-fx*back*wide-fz*side*wide,Z=z-fz*back*wide+fx*side*wide,u=suits[kind];if(u){const go=e.v>.03,run=e.hunt>0||e.stolen;fine.put(u[0],X,I.height(X,Z),Z,face,go?run?'run':'walk':'idle',go?t*(run?1.5:u[1]?.8:.95)+e.seed+ph:t*.2+ph,{mounted:!!u[1],armed:!!u[2],cell:.1,scale:.25*wide*k,color:kind==='창'||kind==='극'||kind==='기'?color:null});return}crowd.put(kind,X,I.height(X,Z),Z,face,s*k,color,e.seed+ph,clamp(e.v*4))},c=hex(e.hue)
        if(e.kind==='caravan'){put('기수',-.55,0,c);put('수레',0,0,'#8a7752',.2);put('수레',.62,.02,'#6a5a72',.5);put('상인',.25,.26,c,.4);put('창',.9,-.2,c,.7)}else if(e.kind==='walker'){const w=['농부','상인','여인','선비','객상','부인'];put(w[e.id%6],0,0,'#7c6a52');if(e.id%3)put(w[(e.id+2)%6],.2,.16,'#4c627a',.5)}
        else if(e.kind==='patrol')for(let i=0;i<4;i++)put('기',i*.36-(i%2)*.1,i%2?.17:-.17,c,i*.23);else if(e.kind==='bandit'){put('두목',-.35,0,'#4a2a22');for(let i=0;i<5;i++)put(i%3===2?'칼':i%2?'극':'창',(i>>1)*.22,(i%2?.15:-.15),'#5a3328',i*.21)}else{put('기수',0,0,'#33303a',0,.95);put('기수',.34,.2,'#3a3432',.4,.95)}
      }
    }
    crowd.end();fine.end();label()
  }
  function label(){
    const box=$('#seaFolk'),I=sea3D.inner,show=(eye||I.view.dist<34)&&!portOpen&&!meeting&&!chartView;box.style.display=show?'':'none';if(!show)return;const placed=[]
    for(const e of [...list].sort((a,b)=>(b.hunt>0||b===chase)-(a.hunt>0||a===chase)||(a.d||0)-(b.d||0))){let b=tags.get(e.id);if(!b){b=document.createElement('button');b.innerHTML=`<i>${kinds[e.kind].mark}</i><span></span>`;b.onclick=ev=>{ev.stopPropagation();follow(e)};box.append(b);tags.set(e.id,b)}
      const text=e.hunt>0?'추격 중!':e.stolen?'달아나는 도적!':e.hurt&&list.some(q=>q.prey===e)?'도와주시오!':e.prey&&e.raid?'약탈 중':e.name;if(b.text!==text){b.text=text;b.lastChild.textContent=text}const cls=`${kinds[e.kind].bad||!e.home&&atWar(e.nation)&&(e.kind==='navy'||e.kind==='patrol')?'bad':''}${e.hunt>0||e.stolen?' hot':''}${e===chase?' on':''}${e.hurt&&text==='도와주시오!'?' help':''}`;if(b.className!==cls)b.className=cls
      if(eye&&kinds[e.kind].sea){b.style.visibility='hidden';continue}const p=(eye||sea3D).project(e.lat,e.lon,(kinds[e.kind].sea?.95:.55)*Math.max(1,I.grow*.8)),hit=placed.some(q=>Math.abs(q[0]-p.x)<74&&Math.abs(q[1]-p.y)<24);b.style.visibility=p.seen&&!hit?'visible':'hidden';if(p.seen&&!hit){placed.push([p.x,p.y]);b.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`}}
  }
  function follow(e){
    const v=V();if(!list.includes(e)||busy)return;const sea=!!kinds[e.kind].sea;if((v.mode==='sea')===sea&&span(v,e)<.8)return contact(e);const path=(v.mode==='sea')===sea&&span(v,e)<4?[{...where(e),sea}]:route.find(v,where(e));if(!path)return toast('그곳까지 이어진 길이 없습니다.')
    if(landing.open){if(sea)return toast('바다에 있는 배입니다. 먼저 배로 출항하세요.');if(!landing.follow(e))return toast('그쪽으로는 이어진 땅이 없습니다.')}else course=path;goalTown=null;chase=e;chaseAt=.3;sea3D.follow();tone(480);toast(`${e.name}${josa(e.name,'을','를')} 따라갑니다`)
  }
  // ---------- meetings ----------
  const talk={
    trader:['바람이 좋습니다! 창고가 가득이라 배가 거북이처럼 갑니다. 하나 덜어 주시겠소?','먼 길에서 돛을 만나면 반갑지요. 물건도 있고, 소문도 있습니다.','요즘 검은 돛이 자주 보인답니다. 그대 배 옆에 있으니 마음이 놓이는군요.'],
    caravan:['낙타가 먼저 멈추더군요. 좋은 손님이라는 뜻입니다. 짐을 풀어 볼까요?','산길에 도적이 들끓어 값이 조금 올랐습니다. 그래도 도시보다는 쌉니다.','이 고개를 넘으면 사흘은 물이 없습니다. 거래부터 하고 물 이야기를 하지요.'],
    fisher:['오늘은 그물이 찢어질 뻔했소! 싱싱한 놈으로 가져가시오.','저 안개 너머에 섬이 있다오. 아버지도 봤고, 나도 봤지.'],
    walker:['길에서 만난 사람은 모두 스승이라 했습니다. 어디까지 가십니까?','고향을 떠난 지 열두 해째요. 이야기라면 봇짐보다 무겁게 지고 다니지요.','발이 부르텄지만 저 산 너머 해 지는 모습은 볼 만했습니다.'],
    navy:['멈추시오! 이 바다는 우리가 지킨다. 돛의 문양을 밝히시오.','순찰 중이오. 수상한 배를 보면 봉화를 올려 주시오.'],patrol:['말에서 내리지 않아도 좋소. 어디서 와서 어디로 가는 길이오?','이 길은 우리 기마대가 지킨다. 산적을 보았거든 알려 주시오.'],
    pirate:['어이, 좋은 배로군! 짐의 반을 두고 가면 물고기 밥은 면하게 해 주지!','바다에는 관청이 없다! 있는 건 내 칼뿐이지!','돛을 내려라! 세는 건 우리가 하겠다. 네 금화 말이다!'],
    bandit:['이 산은 내가 깎았고 이 길은 내가 닦았다! 지나가려면 통행료를 내라!','말은 두고 가라. 걸어가면 건강에도 좋다!','난세가 끝났다고? 우리 산채에는 아직 소식이 안 왔는데!'],thief:['……들켰군. 손이 빠른 만큼 발도 빠르다고!']
  }
  function sheet(e,line,options,who){
    busy=true;meeting=e;const box=$('#meet'),K=kinds[e.kind],img=who??(K.bad?art[237]:e.kind==='trader'||e.kind==='caravan'?art[236]:e.kind==='navy'||e.kind==='patrol'?art[20]:e.kind==='fisher'?art[235]:art[201])
    box.className=K.bad?'bad':'';box.innerHTML=`<img src="${img}" alt=""><div><h3>${e.name}</h3><p>${line}</p><div class="meetKeys"></div></div>`;const keys=box.querySelector('.meetKeys');for(const [label,fn,note,off] of options){const b=document.createElement('button');b.innerHTML=`<b>${label}</b>${note?`<small>${note}</small>`:''}`;b.disabled=!!off;b.onclick=fn;keys.append(b)}box.hidden=false
  }
  function part(e,gone,away=true){$('#meet').hidden=true;meeting=null;busy=false;course=null;chase=null;if(e){e.hunt=0;e.tired=30;e.rest=0;if(gone)drop(e)}if(away)calmAt=V().days+3;V().quiet=0;store();drawVoyageHud();
    // Take up the road that was broken off.
    const b=bound;bound=null;if(b&&V().food>0&&state.view==='voyage'&&!$('#seaFight')){if(landing.open)landing.resume(b.goal,b.town);else steer(b.goal,b.town)}}
  const room=()=>shipYard[V().rank].hold-Object.values(V().cargo).reduce((s,n)=>s+n,0)
  function contact(e){
    const v=V();if(!meeting)bound=chase||!course?.length?null:{goal:{...course.at(-1)},town:goalTown};course=null;chase=null;goalTown=null;v.heading=e.h;tone(kinds[e.kind].bad?140:620)
    if(e.kind==='thief'&&!e.stolen){if(e.hunt>0&&state.gold>60){const n=Math.min(260,Math.round(40+state.gold*.05));state.gold-=n;e.stolen=n;e.hunt=0;e.flee=0;e.tired=0;updateHUD();drawVoyageHud();store();toast(`도적이 금 ${n}을 훔쳐 달아납니다! 이름표를 눌러 쫓으세요!`);const a=e.h;e.lat-=Math.sin(a)*.9;e.lon+=Math.cos(a)*.9;return}return robbers(e)}
    if(e.stolen){const n=e.stolen,more=Math.round(n*.5);state.gold+=n+more;state.fame+=1;updateHUD();return sheet(e,`(먼지투성이로 붙잡혔다) 졌다, 졌어! 돈주머니는 여기 있소. 다른 데서 훔친 것까지 드리리다.`,[['꾸짖고 놓아준다',()=>{state.fame+=1;part(e,true);toast(`금 ${n+more}을 되찾았습니다 · 명성 +2`)},`금 +${n+more} · 명성 +2`],['우리 군사로 거둔다',()=>{state.reserve+=6;part(e,true);toast(`금 ${n+more}을 되찾고 예비병 6명을 얻었습니다`)},`금 +${n+more} · 예비병 +6`]])}
    if(kinds[e.kind].bad)return robbers(e)
    if((e.kind==='navy'||e.kind==='patrol')&&!e.home&&atWar(e.nation))return sheet(e,`${e.nation}의 적이다! 북을 울려라, 한 놈도 놓치지 마라!`,[['맞서 싸운다',()=>fight(e),'이기면 전리품'],['달아난다',()=>escape(e),'보급 −8일']],face(nations[e.nation].lord))
    if(e.hurt&&list.some(q=>q.prey===e)){const foe=list.find(q=>q.prey===e);return sheet(e,'살려 주시오! 짐을 다 빼앗기게 생겼소! 은혜는 잊지 않겠소!',[['도적을 물리친다',()=>{foe.saves=e;$('#meet').hidden=true;meeting=null;fight(foe)},'명성과 사례금'],['못 본 척 지나간다',()=>part(e)]])}
    const news=['소문을 듣는다',()=>{e.told=1;const r=rumours(1);sheet(e,r[0]||'이제 저보다 많이 아시는군요. 다음에는 제가 듣겠습니다.',[['고맙소. 살펴 가시오',()=>part(e)]])},'새 도시나 유적',e.told]
    if(e.kind==='trader'||e.kind==='caravan')return sheet(e,pick(talk[e.kind]),[['거래한다',()=>deal(e),e.goods],news,['습격한다',()=>notice('정말 습격할까요?',`평범한 상인입니다. 물건은 얻지만 명성이 6, ${e.nation}${josa(e.nation,'과','와')}의 친교가 25 떨어집니다.`,'습격한다',()=>fight(e,true)),'명성·친교 하락',e.home],['길을 비켜 준다',()=>part(e)]])
    if(e.kind==='fisher')return sheet(e,pick(talk.fisher),[['생선을 산다',()=>{state.gold-=15;v.food=Math.min(shipYard[v.rank].food,v.food+18);updateHUD();part(e);toast('보급 +18일')},'금 15 · 보급 +18일',state.gold<15],news,['손을 흔들어 준다',()=>part(e)]])
    if(e.kind==='walker')return sheet(e,pick(talk.walker),[['밥을 나눈다',()=>{v.food=Math.max(0,v.food-4);state.fame+=1;const g=Math.random();if(g<.3){state.reserve+=4;toast('나그네가 함께 가기로 했습니다 · 명성 +1 · 예비병 +4')}else toast('따뜻한 이야기가 오갔습니다 · 명성 +1');part(e,g<.3)},'보급 −4일 · 명성 +1',v.food<6||e.fed],news,['인사하고 지나간다',()=>part(e)]])
    const pal=e.home||voyageDone().has(e.nation),rel=v.rel[e.nation]||0;return sheet(e,e.home?'충! 이 길은 저희가 지키고 있습니다. 물과 식량을 채워 가십시오!':pal?'벗의 깃발이군! 길을 열어라. 물과 식량을 나누어 드려라!':pick(talk[e.kind]),[[pal?'보급을 받는다':'예물을 건넨다',()=>{if(pal){v.food=Math.min(shipYard[v.rank].food,v.food+25);toast('보급 +25일')}else{state.gold-=60;v.rel[e.nation]=Math.min(100,rel+4);toast(`${e.nation}${josa(e.nation,'과','와')} 친교 +4`)}e.gift=1;updateHUD();part(e)},pal?'보급 +25일':'금 60 · 친교 +4',e.gift||!pal&&state.gold<60],news,['겨루자고 한다',()=>notice('정말 싸울까요?',`${e.nation}의 정규군입니다. 친교가 35 떨어집니다.`,'싸운다',()=>fight(e,true)),'친교 −35',pal],['인사하고 지나간다',()=>part(e)]],pal&&!e.home?face(nations[e.nation].lord):undefined)
  }
  function robbers(e){
    const v=V(),toll=100+e.power*70,sea=kinds[e.kind].sea,held=e.prey;sheet(e,held?'뭐야, 구경꾼이냐? 이 물건은 우리가 먼저 봤다!':pick(talk[e.kind]),[[sea?'해전을 벌인다':'맞서 싸운다',()=>{if(held)e.saves=held;fight(e)},`세력 ${'★'.repeat(e.power)}${'☆'.repeat(3-e.power)}`],
      ['통행료를 준다',()=>{state.gold-=toll;updateHUD();part(e);toast('껄껄 웃으며 길을 비켜 줍니다.')},`금 ${toll}`,state.gold<toll],['술을 권해 본다',()=>{e.drunk=1;const luck=Math.random()<.35+heroes[lead].guard/400;if(luck){state.fame+=2;const r=rumours(1);sheet(e,`……난세가 끝났다고? 그럼 나도 고향에 갈 수 있겠군. 좋은 이야기 하나 해 주지. ${r[0]||''}`,[['잘 가시오',()=>{part(e,true)},'명성 +2']])}else sheet(e,'술은 잘 마셨다! 그런데 술로 내 칼을 살 수는 없지!',[['맞서 싸운다',()=>fight(e)],['달아난다',()=>escape(e),'보급 −8일']])},'말로 풀어 본다',e.drunk],['달아난다',()=>escape(e),'보급 −8일']])
  }
  function escape(e){const v=V(),quick=(v.mode==='sea'?.45+v.rank*.14:.62);v.food=Math.max(0,v.food-8);if(Math.random()<quick){const a=e.h;part(e);e.lat+=Math.sin(a)*1.6;e.lon-=Math.cos(a)*1.6;toast('멀찍이 따돌렸습니다.')}else sheet(e,'어딜 도망가! 이미 늦었다!',[['맞서 싸운다',()=>fight(e)]])}
  function deal(e){
    const v=V(),t=towns[goodsHome[e.goods]],cost=Math.round(t.cost*1.12),free=room(),n=Math.min(free,Math.floor(state.gold/cost)),near=Object.keys(towns).sort((a,b)=>span(towns[a],e)-span(towns[b],e))[0],sell=Object.entries(v.cargo).filter(([g,c])=>c&&g!==e.goods).map(([g,c])=>[g,c,Math.round(price(g,near)*.92)]).sort((a,b)=>b[1]*b[2]-a[1]*a[2]).slice(0,2),again=()=>{updateHUD();drawVoyageHud();store();deal(e)}
    sheet(e,`<b>${e.goods}</b>, 상자당 금 ${cost}. 그대 짐칸은 ${free}칸 비었고 주머니에는 금 ${state.gold.toLocaleString('ko')}이 있군요.`,[...[...new Set([1,Math.min(5,n),n])].filter(k=>k>0).map(k=>[`${k}상자 산다`,()=>{state.gold-=k*cost;v.cargo[e.goods]=(v.cargo[e.goods]||0)+k;tone(700);again()},`금 ${(k*cost).toLocaleString('ko')}`]),...sell.map(([g,c,p])=>[`${g} ${c}상자 판다`,()=>{state.gold+=c*p;delete v.cargo[g];tone(760);again()},`금 +${(c*p).toLocaleString('ko')}`]),['거래를 마친다',()=>part(e)]])
  }
  // ---------- into battle and out again ----------
  async function fight(e,wrong){
    const v=V(),sea=!!kinds[e.kind].sea,n=nations[e.nation],bad=kinds[e.kind].bad,power=bad?e.power*3+Math.min(6,Math.floor(v.days/120)):e.kind==='trader'||e.kind==='caravan'?2:Math.round(n.power*.8);$('#meet').hidden=true;meeting=null;busy=true;course=null;chase=null
    const kit=(name,k,h=1)=>({kind:e.hull==='canoe'?'longship':e.hull,hue:e.hue,name,hull:Math.round((70+power*7)*h),crew:Math.round((20+power*2.6)*h),speed:8.2,boss:k}),civil=e.kind==='trader',foes=bad?[kit('두목의 배',true),...Array.from({length:Math.max(0,e.power-1)},(_,i)=>kit('해적선 '+(i+1),false,.7))]:civil?[kit('무역선',true,.7)]:[kit('기함',true),...(power>8?[kit('군선',false,.75)]:[])]
    const boats=[{kind:'junk',hue:0xb8412c,name:'기함',hull:[0,120,170,230][v.rank],crew:[0,34,48,64][v.rank],speed:[0,10,10.6,11.4][v.rank]},...Array.from({length:v.rank>1?2:1},()=>({kind:'junk',hue:0x2f5f8f,name:'호위선',hull:80,crew:22,speed:9.4}))]
    const captain=bad?{id:237,name:sea?'해적 두목':e.kind==='thief'?'도적 우두머리':'산적 두목'}:{id:e.kind==='navy'||e.kind==='patrol'?n.lord:236,name:e.kind==='navy'?'적 선장':e.kind==='patrol'?'기마대장':'호위대장'};void 0
    if(!bad)captain.id=20
    sea3D.set(v.lat,v.lon,v.heading,v.mode,false);const r=await seaFight.start({land:!sea,climate:n.climate,colour:bad?'#4a2a22':hex(e.hue),foes,boats,men:36,crew:14+power*3,power,name:e.name,captain,boards:!civil,line:sea?'바다를 눌러 배를 움직이세요':'적을 물리치세요!'}).catch(err=>{console.error(err);return null})
    busy=false;if(!r){part(e);return toast('싸움을 피해 지나갔습니다.')}settle(e,r,power,wrong)
  }
  function settle(e,r,power,wrong){
    const v=V(),lost=Math.round(r.fell*(kinds[e.kind].sea?26:14)),out=[],bad=kinds[e.kind].bad;state.reserve=Math.max(0,state.reserve-lost);v.deeds??={win:0};if(wrong){state.fame=Math.max(0,state.fame-(e.kind==='trader'||e.kind==='caravan'?6:2));v.rel[e.nation]=Math.max(0,(v.rel[e.nation]||0)-(e.kind==='trader'||e.kind==='caravan'?25:35))}
    if(r.result==='win'){
      v.deeds.win++;const gold=Math.round((90+power*26)*(1+r.took*.35)),t=e.goods||nations[e.nation].goods,box=Math.min(room(),(e.goods?4:1)+r.took*2+(power>6?1:0));state.gold+=gold;out.push(`금 +${gold}`);if(box>0){v.cargo[t]=(v.cargo[t]||0)+box;out.push(`${t} ${box}상자`)}if(r.took)out.push(`나포 ${r.took}척`);if(bad){state.fame+=2;out.push('명성 +2')}
      if(e.saves&&list.includes(e.saves)){const q=e.saves,k=Math.round(120+power*14);state.gold+=k;state.fame+=2;q.hurt=0;out.push(`사례금 ${k}`);if(!q.home){v.rel[q.nation]=Math.min(100,(v.rel[q.nation]||0)+8);out.push(`${q.nation} 친교 +8`)}}
      if(bad&&Math.random()<.5){const s=rumours(1);if(s[0])out.push(s[0])}if(v.deeds.win%5===0)state.records.push({title:`${kinds[e.kind].sea?'바다':'길'} 위의 싸움 ${v.deeds.win}승`,note:`${state.year}년 ${state.month}월`,win:true})
    }else if(r.result==='lose'){const g=Math.round(state.gold*.12);state.gold-=g;v.food=Math.max(12,v.food*.6);out.push(`금 −${g}`,'보급이 줄었습니다');const top=Object.entries(v.cargo).sort((a,b)=>b[1]-a[1])[0];if(top){const n=Math.ceil(top[1]/2);v.cargo[top[0]]-=n;if(!v.cargo[top[0]])delete v.cargo[top[0]];out.push(`${top[0]} ${n}상자를 빼앗겼습니다`)}}
    else{v.food=Math.max(8,v.food-10);out.push('보급 −10일')}
    if(lost)out.push(`예비병 −${lost}`);const name=e.name;part(e,r.result!=='flee');updateHUD()
    notice(r.result==='win'?`${name} 격파`:r.result==='lose'?'패배 · 겨우 빠져나왔습니다':'물러났습니다',`<ul class="seaSpoils">${out.map(s=>`<li>${s}</li>`).join('')}</ul>`,'길을 계속 간다',()=>{checkWorldEnd()})
  }
  // The old chance meeting with black sails now happens on the chart itself.
  function ambush(kind){const v=V(),spot=place(v.mode==='sea',2.4,4)||null,e=spot&&add(kind||(v.mode==='sea'?'pirate':'bandit'),spot);if(e){e.hunt=11;toast(`${e.name}${josa(e.name,'이','가')} 나타나 뒤쫓아 옵니다!`);tone(150)}return e}
  function init(){
    const a=document.createElement('div');a.id='seaFolk';$('#seaLabels').after(a);const m=document.createElement('section');m.id='meet';m.hidden=true;$('#voyage').append(m);sea3D.extra=draw;corsairs=function(){ambush()}
    const go=steer;steer=function(...q){chase=null;bound=null;return go(...q)};const open=openVoyage;openVoyage=async function(...q){if($('#seaFight'))return;$('#meet').hidden=true;if(meeting){meeting=null;busy=false}const r=await open(...q),hold=sea3D.hold;sea3D.hold=()=>!!$('#seaFight')||landing.open||hold?.();if(V()&&!lanes.size)for(let i=0;i<5;i++)lane();if(V()&&sea3D.opened)for(let i=0;i<9&&list.length<11;i++)fill();return r}
    const shut=closeSea;closeSea=function(){for(const e of [...list])drop(e);chase=null;if(meeting){meeting=null;busy=false;$('#meet').hidden=true}return shut()}
  }
  return {init,label,tick(dt){if(!calm())step(dt)},forget(){chase=null},afloat:e=>!!kinds[e.kind].sea,set eye(v){eye=v},add,ambush,contact,follow,fight,get list(){return list},get chase(){return chase},get meeting(){return meeting}}
})()
