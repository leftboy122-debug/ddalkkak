// Ashore on the world voyage: the country round the landing place, raised from the relief of the globe as hexagons, and
// ridden across on the same ground, with the same people, as the officer's map.
const landing=(()=>{
  const C=46,R=52,DEG=.3,RZ=.8660254,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),wide=C+.5,deep=(R-1)*RZ
  let box=null,ink,open=false,frame=0,last=0,centre=null,text='',cities=[],roads=[],pan=null,leaving=false,serial=0,hud=0,tap=null,busyOpen=false,lens0=null,extra=[]
  const V=()=>state.voyage,shown=()=>open&&box&&!box.hidden
  const X=lon=>wide/2+lonGap(centre.lon,lon)/DEG*centre.k,Z=lat=>deep/2+(centre.lat-lat)/DEG,lonAt=x=>((centre.lon+(x-wide/2)*DEG/centre.k+540)%360)-180,latAt=z=>centre.lat-(z-deep/2)*DEG
  const hexAt=(x,z)=>{const j=clamp(Math.round(z/RZ),0,R-1),i=clamp(Math.round(x-(j&1?1:.5)),0,C-1);return j*C+i},hexPos=p=>{const j=p/C|0;return [p%C+(j&1?1:.5),j*RZ]},spotOf=p=>{const [x,z]=hexPos(p);return {lat:latAt(z),lon:lonAt(x)}}
  const h2=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5;return s-Math.floor(s)}
  // ---------- raising the ground ----------
  function draft(at){
    centre={lat:at.lat,lon:at.lon,k:Math.max(.45,Math.cos(at.lat*Math.PI/180))};const probe=sea3D.inner.probe,out=[]
    for(let j=0;j<R;j++)for(let i=0;i<C;i++){const x=i+(j&1?1:.5),z=j*RZ,lat=latAt(z),lon=lonAt(x);if(lat>75||lat<-47){out.push('s');continue}const q=probe(lat,lon);if(q.shore<=0){out.push('s');continue}
      let low=1,high=0;for(const [a,b] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]){const v=probe(lat+a,lon+b).high;low=Math.min(low,v);high=Math.max(high,v)}const rough=high-low,wood=(q.g-q.r)/60+.42-(q.r+q.g+q.b)/900,r=h2(Math.round(lat/DEG),Math.round(lon/DEG))
      out.push(q.high>.5&&rough>.05||rough>.17?'m':q.high>.36&&rough>.03||rough>.085?'h':r<wood*.42?'f':'.')}
    const V_=V(),known=k=>V_.known.includes(k);cities=[]
    for(const [k,t] of Object.entries(towns)){if(offChart(t)||!known(k))continue;const x=X(t.lon),z=Z(t.lat);if(x<1||z<1||x>wide-1||z>deep-1)continue;let p=hexAt(x,z);if(out[p]==='s'||cities.some(c=>c.p===p)){let best=1e9;for(let q=0;q<out.length;q++)if(out[q]!=='s'&&!cities.some(c=>c.p===q)){const [a,b]=hexPos(q),d=(a-x)**2+(b-z)**2;if(d<best){best=d;p=q}}if(best>9)continue}out[p]='c';const [a,b]=hexPos(p);cities.push({k,t,p,x:a,z:b})}
    // Nobody builds against a cliff: level the hexagons round each town.
    for(const c of cities)for(let q=0;q<out.length;q++)if('mhf'.includes(out[q])){const [a,b]=hexPos(q);if(Math.hypot(a-c.x,b-c.z)<1.3)out[q]='.'}
    // Roads run between neighbouring towns wherever the ground allows.
    text=out.join('');roads=[];for(const c of cities){const near=cities.filter(o=>o!==c).map(o=>[Math.hypot(o.x-c.x,o.z-c.z),o]).sort((a,b)=>a[0]-b[0]).slice(0,2);for(const [,o] of near){if(roads.some(r=>r.a===o&&r.b===c||r.a===c&&r.b===o))continue;const w=hexWay(text,C,c.p,o.p,(a,b)=>b==='s'?1e9:footing(a,b));if(w)roads.push(Object.assign(w.path,{a:c,b:o}))}}
    const road=new Set(roads.flat());text=[...text].map((c,p)=>road.has(p)&&c!=='c'&&c!=='m'?'d':c).join('')
  }
  let dune;const sandPicture=async()=>{if(!dune){const img=await fieldImage('ground-desert'),c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.drawImage(img,0,0,512,512);g.globalCompositeOperation='multiply';g.fillStyle='#b9a98c';g.fillRect(0,0,512,512);dune=new T.CanvasTexture(c);dune.wrapS=dune.wrapT=T.RepeatWrapping;dune.anisotropy=4}return dune}
  let picture;const mapPicture=async()=>{if(!picture){const img=await fieldImage('worldmap');picture=new T.CanvasTexture(img);picture.keep=true}return picture}
  async function raise(at){
    draft(at);const lat=centre.lat,west=((lonAt(0)+25)%360+360)%360,k=DEG/centre.k,plan={key:'landing'+(++serial),text,cols:C,rows:R,pad:3,cities:true,polar:lat>58,north:lat>36,dry:0,tint:await mapPicture(),tintBox:[-west/k,-(76-latAt(0))/DEG,360/k,124/DEG],roads:roads.map(r=>r.map(p=>hexPos(p))),seed:Math.round(centre.lon*3+centre.lat*7)&255}
    let sand=0,all=0;for(let i=0;i<60;i++){const q=sea3D.inner.probe(latAt((.25+h2(i,1)*.5)*deep),lonAt((.25+h2(i,2)*.5)*wide));if(q.shore>0){all++;if(q.r>q.g+6&&q.r>165)sand++}}plan.dry=all&&sand/all>.5?1:0;if(plan.dry){plan.turf=await sandPicture();plan.tintBox=undefined}
    await worldTowns.ready().catch(()=>{});if(!await field3D.open(box,plan))return false;extra=[];if(worldTowns.up)for(const c of cities){const m=worldTowns.town(c.t,{raw:true});m.position.set(c.x,field3D.seat(c.x,c.z,.45)+.012,c.z);m.scale.setScalar(c.t.minor?.94:1.16);field3D.scene.add(m);extra.push(c.k)}return true
  }
  // ---------- opening and closing ----------
  let berth=null
  async function show(at){
    if(open||busyOpen||field3D.broken||state.view!=='voyage'||portOpen)return false;busyOpen=true;const wait=$('#seaWait');wait.textContent='뭍에 오르는 중…';wait.hidden=false;await pause(60)
    try{
      const v=V();if(at){v.lat=at.lat;v.lon=at.lon}v.mode='land';if(!box)make();lens0??={...field3D.lens};W={land:true,fac:{},fires:{},units:[],walk:[]};warUI={view:new Map(),stale:false,fx:[],landing:true};box.hidden=false
      if(!await raise(v)){box.hidden=true;W=null;warUI=null;return false}
      open=true;$('#voyage').classList.add('ashore');field3D.lens.far=innerWidth<innerHeight?9.5:8;look(true);v.heading??=0;last=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(loop);seaFolk.eye={project:(lat,lon,up)=>{const x=X(lon),z=Z(lat);if(x<-1||z<-1||x>wide+1||z>deep+1)return {x:0,y:0,seen:false};const [a,b,c]=field3D.toScreen(field3D.wx(x),field3D.wy(z),.3);return {x:a,y:b,seen:c&&a>-20&&b>60&&a<box.clientWidth+20&&b<box.clientHeight-40}}};keys();return true
    }catch(e){console.error(e);if(box)box.hidden=true;W=null;warUI=null;open=false;return false}finally{wait.hidden=true;wait.textContent='바다를 펼치는 중…';busyOpen=false}
  }
  function hide(){
    leaving=false;tap=null;if(!open)return;open=false;cancelAnimationFrame(frame);box.hidden=true;field3D.canvas?.remove();$('#voyage').classList.remove('ashore');seaFolk.eye=null;if(warUI?.landing){warUI=null;W=null}const v=V();if(v&&state.view==='voyage'&&sea3D.opened){sea3D.set(v.lat,v.lon,v.heading,v.mode,false);sea3D.follow()}
  }
  function make(){
    box=document.createElement('div');box.id='landing';box.hidden=true;box.innerHTML='<canvas id="landingInk"></canvas>';$('#seaLabels').after(box);ink=box.firstChild
    const touch=new Map();let moved=0,gap=0
    ink.onpointerdown=e=>{try{ink.setPointerCapture(e.pointerId)}catch{}if(e.isPrimary)touch.clear();touch.set(e.pointerId,[e.clientX,e.clientY]);moved=touch.size>1?99:0;gap=0}
    ink.onpointermove=e=>{const p=touch.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];touch.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);if(touch.size===2){const [a,b]=[...touch.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(d/gap);gap=d;return}if(moved<9)return;const l=field3D.lens,k=2*l.far*Math.tan(.288)/box.clientHeight;pan??=[l.x,l.z];l.x=pan[0]=clamp(l.x-dx*k,1,wide-1);l.z=pan[1]=clamp(l.z-dy*k/Math.sin(l.tilt),1,deep-1)}
    ink.onpointerup=ink.onpointercancel=e=>{const t=touch.size===1&&moved<9&&e.type==='pointerup';touch.delete(e.pointerId);gap=0;if(t){const b=ink.getBoundingClientRect(),[x,y]=field3D.fromScreen(e.clientX-b.left,e.clientY-b.top);choose(field3D.vx(x),field3D.vz(y))}}
    ink.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))}
    const go=document.createElement('button');go.id='sailOut';go.textContent='배로 출항';go.onclick=()=>V().mode==='sea'&&!open?ashore():depart();$('#voyage').append(go)
    const near=document.createElement('button');near.id='lookNear';near.textContent='가까이 보기';near.onclick=()=>show();$('#voyage').append(near)
  }
  const zoom=k=>{field3D.lens.far=clamp(field3D.lens.far/k,4.2,17)}
  // ---------- going about ----------
  function to(p,town){const v=V(),from=hexAt(X(v.lon),Z(v.lat)),way=hexWay(text,C,from,p,(a,b)=>b==='s'?1e9:footing(a,b));if(!way)return null;const pts=way.path.slice(1).map(q=>({...spotOf(q),sea:false}));if(town)Object.assign(pts.at(-1)||(pts[0]={sea:false}),{lat:towns[town].lat,lon:towns[town].lon});return pts}
  function choose(x,z){
    if(busy||portOpen||$('dialog[open]')||!$('#meet').hidden)return;const c=cities.filter(c=>Math.hypot(c.x-x,c.z-z)<.75).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0],p=c?c.p:hexAt(x,z);leaving=false;seaFolk.forget();pan=null
    if(text[p]==='s')return depart(p);const v=V();if(c&&Math.hypot(X(v.lon)-c.x,Z(v.lat)-c.z)<1.1)return enterPort(c.k);const way=to(p,c?.k);if(!way?.length)return toast('그쪽으로는 이어진 땅이 없습니다. 배를 타세요.')
    course=way;goalTown=c?.k||null;tap={x:c?c.x:hexPos(p)[0],z:c?c.z:hexPos(p)[1]};tone(480);toast(c?`${c.t.city}${josa(c.t.city,'으로','로')} 갑니다`:`${groundName[text[p]]||'들판'}${josa(groundName[text[p]]||'들판','으로','로')} 갑니다`)
  }
  // Down to the nearest water, or to the water that was pointed at.
  function depart(p){
    const v=V(),from=hexAt(X(v.lon),Z(v.lat));let best=null
    const d=hexWayAll(from);for(let q=0;q<text.length;q++){if(text[q]!=='s'||d[q]>=1e8)continue;const s=spotOf(q);if(!openSea(s))continue;const [a,b]=hexPos(q),far=p!==undefined?Math.hypot(a-hexPos(p)[0],b-hexPos(p)[1])*3+d[q]*.2:d[q];if(!best||far<best[0])best=[far,q]}
    if(!best)return toast('이 근처에는 배를 댈 바다가 없습니다. 해도를 펴서 바다까지 가세요.');const q=best[1],s=spotOf(q);leaving={at:nearSea(s)};goalTown=null;const w=hexWay(text,C,from,q,(a,b)=>a==='s'?1e9:b==='s'?1:footing(a,b));course=w.path.slice(1,-1).map(k=>({...spotOf(k),sea:false}));if(!course.length)return embark();tap={x:hexPos(q)[0],z:hexPos(q)[1]};toast('바닷가로 내려가 배를 띄웁니다');tone(480)
  }
  const nearSea=s=>{for(let r=0;r<2.4;r+=.25)for(let a=0;a<12;a++){const q={lat:s.lat+Math.sin(a*.5236)*r,lon:s.lon+Math.cos(a*.5236)*r};if(route.isSea(q.lat,q.lon))return q}return null},openSea=s=>!!nearSea(s)
  function hexWayAll(from){const D=new Float64Array(text.length).fill(1e9),q=[from];D[from]=0;for(let i=0;i<q.length;i++){const p=q[i];if(text[p]==='s')continue;const x=p%C,y=p/C|0,o=y&1;for(const [a,b] of [[1,0],[-1,0],[o,1],[o-1,1],[o,-1],[o-1,-1]]){const X_=x+a,Y=y+b;if(X_<0||Y<0||X_>=C||Y>=R)continue;const k=Y*C+X_,n=D[p]+footing(text[p],text[k]);if(n<D[k]){D[k]=n;q.push(k)}}}return D}
  function embark(){const v=V(),s=leaving?.at;leaving=false;if(!s)return;hide();v.lat=s.lat;v.lon=s.lon;v.mode='sea';course=null;goalTown=null;if(sea3D.opened){sea3D.set(v.lat,v.lon,v.heading,'sea',false);sea3D.follow();sea3D.zoom(11)}toast('닻을 올려라! 배가 바다로 나갑니다.');tone(620);store();drawVoyageHud();keys()}
  // From the deck to the nearest shore.
  function shoreNear(r=2.2){const v=V(),probe=sea3D.inner.probe;for(let d=.2;d<=r;d+=.2)for(let a=0;a<20;a++){const q={lat:v.lat+Math.sin(a*.314)*d,lon:v.lon+Math.cos(a*.314)*d};if(q.lat<74&&q.lat>-46&&probe(q.lat,q.lon).shore>.03)return q}return null}
  function ashore(){const q=shoreNear();if(!q)return toast('배를 댈 뭍이 가까이에 없습니다.');course=null;goalTown=null;seaFolk.forget();berth={lat:V().lat,lon:V().lon};{const d=Math.hypot(berth.lat-q.lat,lonGap(q.lon,berth.lon))||1,k=Math.min(1,.42/d);berth={lat:q.lat+(berth.lat-q.lat)*k,lon:q.lon+lonGap(q.lon,berth.lon)*k}}toast('배를 대고 뭍에 오릅니다');tone(420);return show(q).then(ok=>{if(ok){store();unveil(true)}})}
  function look(now){const v=V(),l=field3D.lens;if(pan)return;const x=X(v.lon),z=Z(v.lat);if(now){l.x=x;l.z=z}else{l.x+=(x-l.x)*.12;l.z+=(z-l.z)*.12}}
  // The buttons that lead from deck to shore and back.
  function keys(){
    if(!box)make();const a=$('#sailOut'),b=$('#lookNear'),v=V(),on=state.view==='voyage'&&v&&!portOpen&&!busy&&!chartView;a.hidden=!on||(open?!text.includes('s'):v.mode!=='sea'||!!course||!shoreNear(1.6));a.textContent=open?'⛵ 배로 출항':'상륙한다';b.hidden=!on||open||v.mode!=='land'||field3D.broken;$('#seaMe').textContent=open?'내 위치':'내 배'
  }
  // ---------- each frame ----------
  function loop(ms){
    if(!open)return;frame=requestAnimationFrame(loop);const v=V();if(state.view!=='voyage'){hide();return}if($('#seaFight')||document.hidden||portOpen||!$('#stage').hidden){last=ms;return}if(ms-last<(course?24:42))return
    const dt=Math.min(.06,(ms-last)/1000);last=ms;const still=$('dialog[open]')||busy
    if(!still){seaFolk.tick(dt);if(course){const was=!!course;v.mode='land';sailTick(dt*.4);if(!open)return;v.mode='land';if(was&&!course&&!portOpen){tap=null;if(leaving)return embark();store()}}
      // Near the rim of this sheet the next one is raised.
      const x=X(v.lon),z=Z(v.lat);if((x<5||z<5||x>wide-5||z>deep-5)&&!busyOpen){busyOpen=true;const goal=course?.at(-1),town=goalTown,wait=$('#seaWait');wait.textContent='다음 고장으로 들어서는 중…';wait.hidden=false;setTimeout(async()=>{try{await raise(v);look(true);tap=null;if(goal){const gx=X(goal.lon),gz=Z(goal.lat);if(gx>0&&gz>0&&gx<wide&&gz<deep){course=to(hexAt(gx,gz),town);goalTown=town}else course=null}}finally{busyOpen=false;wait.hidden=true;last=performance.now()}},40);return}
    }
    if(busyOpen)return;look();const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;const F=field3D,now=ms,t=ms/1000
    F.frame(now,w,h,null,near=>{
      for(const c of cities){if(!near(c.x,c.z,1.5))continue;const own=homePorts.includes(c.k)||voyageDone().has(c.k),color=own?'#2f5fae':c.t.lord?'#a8331d':'#8a7a4a';if(!extra.includes(c.k))F.put('성'+(c.t.lord||homePorts.includes(c.k)?3:c.t.minor?1:2),c.x,F.land.height(c.x,c.z),c.z,0,1.04,F.paint(color));F.hoist(c.x+.78,F.land.height(c.x+.78,c.z+.6),c.z+.6,.9,(c.t.lord?c.k:c.t.city)[0],color)}
      // Our own riders, the hero in front.
      const x=X(v.lon),z=Z(v.lat),turn=-v.heading,go=!!course&&!still,crew=[lead,...state.deployed.filter(i=>i!==lead).slice(0,2)];crew.forEach((id,i)=>{const back=i?.2:0,side=i===1?.13:i===2?-.13:0,a=x-Math.cos(v.heading)*back-Math.sin(v.heading)*side,b=z-Math.sin(v.heading)*back+Math.cos(v.heading)*side;F.shade(a,b,.2);F.person(castId(id),a,b,turn,go?'run':'idle',go?t*1.5+i*.3:t*.2+i*.4,{mounted:true,scale:i?1.35:1.6})})
      for(const e of seaFolk.list){const a=X(e.lon),b=Z(e.lat);if(seaFolk.afloat(e)||a<0||b<0||a>wide||b>deep||!near(a,b,.5))continue;walkers(e,a,b,t)}
      if(berth){const a=X(berth.lon),b=Z(berth.lat);if(a>-1&&b>-1&&a<wide+1&&b<deep+1&&near(a,b,1))F.put('배',a,-.05+Math.sin(ms/700)*.012,b,.5,1.35,F.paint('#b8412c'))}
      if(tap){F.shade(tap.x,tap.z,.5)}
    });
    const q=Math.min(2,devicePixelRatio||1);if(ink.width!==Math.round(w*q)||ink.height!==Math.round(h*q)){ink.width=Math.round(w*q);ink.height=Math.round(h*q)}const g=ink.getContext('2d');g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,w,h)
    if(course){g.setLineDash([9,8]);g.lineDashOffset=-ms/45;g.strokeStyle='#ffe07ae0';g.lineWidth=3;g.beginPath();const at=(x,z)=>F.toScreen(F.wx(x),F.wy(z),.05);let [a,b]=at(X(v.lon),Z(v.lat));g.moveTo(a,b);for(const p of course){[a,b]=at(X(p.lon),Z(p.lat));g.lineTo(a,b)}g.stroke();g.setLineDash([])}
    for(const c of cities){const [a,b]=F.toScreen(F.wx(c.x),F.wy(c.z-.35),.55);if(a<-60||b<0||a>w+60||b>h+40)continue;const own=homePorts.includes(c.k)||voyageDone().has(c.k),name=c.t.city,sub=c.t.lord?c.k:c.t.goods;g.font='700 13px "Malgun Gothic",sans-serif';const l=Math.max(64,g.measureText(name).width+24);g.fillStyle='#1a242bea';g.beginPath();g.roundRect(a-l/2,b-30,l,31,3);g.fill();g.strokeStyle=own?'#ffd866':'#93a7ae';g.lineWidth=1.3;g.stroke();g.fillStyle=own?'#2f5fae':c.t.lord?'#a8331d':'#8a7a4a';g.fillRect(a-l/2+1.500,b-28.500,5,28);g.textAlign='left';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(name,a-l/2+11,b-21);g.font='600 10px sans-serif';g.fillStyle='#ffe3a0';g.fillText(sub,a-l/2+11,b-8)}
    const [a,b]=F.toScreen(F.wx(X(v.lon)),F.wy(Z(v.lat)),.3);heroPin(g,a,b,lead,heroes[lead].name,.9);seaFolk.label();hud+=dt;if(hud>.25){hud=0;drawVoyageHud();keys();$('#seaPlace').textContent=`${v.lat>=0?'북위':'남위'} ${Math.abs(v.lat).toFixed(0)}° ${v.lon>=0?'동경':'서경'} ${Math.abs(v.lon).toFixed(0)}°`;$('#seaSpeed').textContent=course?'말 달리는 중':'머무는 중'}
  }
  const suits={merchant:[28,30,37],walker:[19,30,23,14,37,39]}
  function walkers(e,x,z,t){
    const F=field3D,c=Math.cos(e.h),s=Math.sin(e.h),go=e.v>.03,run=e.hunt>0||e.stolen,put=(m,back,side,o={},ph=0)=>{const a=x-c*back-s*side,b=z-s*back+c*side;F.shade(a,b,o.mounted?.18:.1);F.person(m,a,b,-e.h,go?run?'run':'walk':'idle',go?t*(run?1.5:.95)+ph:t*.2+ph,{scale:1.12,...o})},hue='#'+(e.hue||0x7a6a52).toString(16).padStart(6,'0')
    if(e.kind==='caravan'){put(28,-.34,0,{mounted:true});for(const b of [0,.36]){const a=x-c*b,d=z-s*b;F.shade(a,d,.26);F.put('큰수레',a,F.land.height(a,d),d,-e.h,1.1,F.paint('#8a7752'),b,go?1:0)}put(30,.1,.17,{},.4);put(20,.6,-.12,{color:hue},.7)}
    else if(e.kind==='patrol')for(let i=0;i<4;i++)put(20,i*.2,i%2?.1:-.1,{mounted:true,color:hue},i*.23);else if(e.kind==='bandit'){put(18,-.2,0,{mounted:true,color:'#4a2a22'});for(let i=0;i<5;i++)put([20,16,38][i%3],(i>>1)*.13,i%2?.09:-.09,{color:i%3===2?null:'#5a3328',armed:i%3===2},i*.21)}
    else if(e.kind==='thief'){put(28,0,0,{mounted:true,color:'#33303a'});put(28,.2,.12,{mounted:true,color:'#3a3432'},.4)}else{put(suits.walker[e.id%6],0,0);if(e.id%3)put(suits.walker[(e.id+2)%6],.11,.09,{},.5)}
  }
  function init(){
    make();$('#sailOut').hidden=$('#lookNear').hidden=true
    const chart=$('#seaChart').onclick;$('#seaChart').onclick=()=>{if(open){hide();keys()}chart()};const me=$('#seaMe').onclick;$('#seaMe').onclick=()=>{if(open){pan=null;return}me();keys()}
    const stop=$('#seaStop').onclick;$('#seaStop').onclick=()=>{leaving=false;tap=null;stop()}
    const shut=closeSea;closeSea=function(){hide();return shut()}
    // Leaving a town: by the gate if we rode in, by the quay if we came by ship.
    const enter=enterPort;enterPort=function(k){enter(k);const b=$('#leavePort');if(!b)return;const v=V(),land=v.mode==='land'||!openSea(towns[k]);if(land){b.textContent='성문을 나선다 ›';b.onclick=()=>{closePort();v.mode='land';drawVoyageHud();if(!open)show({lat:v.lat,lon:v.lon});else{last=performance.now();keys()}}}if(openSea(towns[k])&&land){const s=document.createElement('button');s.id='portSail';s.textContent='⛵ 배로 출항';s.onclick=()=>{const q=nearSea(towns[k]);closePort();leaving={at:q};embark()};$('#port').append(s)}else if(!land){const s=document.createElement('button');s.id='portSail';s.textContent='뭍길로 나선다';s.onclick=()=>{closePort();show({lat:towns[k].lat-.35,lon:towns[k].lon})};$('#port').append(s)}}
    const begin=openVoyage;openVoyage=async function(...a){hide();const r=await begin(...a),v=V();keys();if(v?.mode==='land'&&sea3D.opened&&!portOpen&&!v.pending&&$('#stage').hidden&&!$('dialog[open]'))show();return r}
  }
  // Told by the chart each time it moves: a keel on the sand opens the country behind the beach.
  let before=null,ticks=0;function watch(){const v=V();if(!v||open)return;if(++ticks%20===0)keys();if(before==='sea'&&v.mode==='land'&&!busyOpen&&!chartView){const rest=course?.at(-1);if(!rest||!route.isSea(rest.lat,rest.lon)){const goal=rest,town=goalTown;course=null;before=v.mode;show().then(ok=>{if(!ok){if(goal)steer(goal,town);return}if(goal){const x=X(goal.lon),z=Z(goal.lat);if(x>0&&z>0&&x<wide&&z<deep){course=to(hexAt(x,z),town);goalTown=course?town:null}else{const dx=x-X(v.lon),dz=z-Z(v.lat),k=Math.min(1,19/Math.hypot(dx,dz));const p=hexAt(X(v.lon)+dx*k,Z(v.lat)+dz*k);if(text[p]!=='s')course=to(p)}}})}}before=v.mode}
  // Go on toward a place that may lie beyond this sheet.
  function resume(goal,town){const v=V(),x=X(goal.lon),z=Z(goal.lat);let p;if(x>0&&z>0&&x<wide&&z<deep)p=hexAt(x,z);else{const dx=x-X(v.lon),dz=z-Z(v.lat),k=Math.min(1,18/Math.hypot(dx,dz));p=hexAt(clamp(X(v.lon)+dx*k,0,wide-1),clamp(Z(v.lat)+dz*k,0,deep-1));town=null}if(text[p]==='s')return;const w=to(p,town);if(w?.length){course=w;goalTown=town||null}}
  return {init,show,hide,resume,ashore,depart,zoom,watch,choose,follow(e){const p=hexAt(X(e.lon),Z(e.lat)),w=to(p);if(!w)return false;course=w.length?w:null;goalTown=null;return true},get open(){return open},get text(){return text},get cities(){return cities},hexPos,at:()=>[X(V().lon),Z(V().lat)]}
})()
