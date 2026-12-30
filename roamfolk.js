// The people of the open country: townsfolk, guards, travellers on the roads, famous officers, and companions.
const roamFolk=(()=>{
  const {clamp,lerp,hash}=roamLand,TAU=Math.PI*2,phone=matchMedia('(pointer:coarse)').matches
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),turn=(a,b,m)=>a+clamp(wrap(b-a),-m,m)
  const MOST=phone?20:44,SEE=phone?85:140
  let api,people=[],roster=new Map(),labels=new Map(),talking=null,think=0,chatter=3,friends=[],bubble=null
  // ---------------------------------------------------------------- lighter bodies for people further off
  // Vertices sharing a small cell, a bone, a texture layer and a facing collapse into one.
  function thin(g,cell){
    const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uvl,b=g.attributes.skinIndex,ix=g.index,seen=new Map(),to=new Uint32Array(p.count),out=[]
    for(let i=0;i<p.count;i++){
      // Faces keep twice the detail; eyes and brows matter from across a street.
      const c=p.getY(i)>1.42?cell*.5:cell
      const k=Math.round(p.getX(i)/c)+','+Math.round(p.getY(i)/c)+','+Math.round(p.getZ(i)/c)+','+b.getX(i)+','+u.getZ(i)+','+(n.getX(i)>0?1:0)+(n.getZ(i)>0?1:0)
      const s=seen.get(k);if(s===undefined){seen.set(k,i);to[i]=i}else to[i]=s
    }
    const count=ix?ix.count:p.count,at=i=>to[ix?ix.getX(i):i]
    for(let i=0;i<count;i+=3){const x=at(i),y=at(i+1),z=at(i+2);if(x!==y&&y!==z&&x!==z)out.push(x,y,z)}
    const q=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))q.setAttribute(k,a);q.setIndex(out);return q
  }
  const wardrobe=new Map()
  function clothes(model,ride){
    const key=(ride?'h':'')+model;let c=wardrobe.get(key);if(c){wardrobe.delete(key);wardrobe.set(key,c);return c}
    const m=Workshop.model(model,ride),g=m.mesh.geometry;m.root.userData.release()
    c=[g,thin(g,.024),thin(g,.055)];wardrobe.set(key,c)
    // Everyone has clothes of their own now: hang up only the most recent, and none that are being worn.
    if(wardrobe.size>(phone?14:40)){const worn=new Set([key]);roam3D.scene?.traverse(o=>{if(o.isMesh)worn.add(o.geometry)});for(const [k,v] of wardrobe){if(wardrobe.size<=(phone?10:30))break;if(k===key||v.some(q=>worn.has(q)))continue;v.forEach(q=>q.dispose());wardrobe.delete(k)}}
    return c
  }
  const dressed=(model,ride)=>wardrobe.has((ride?'h':'')+model)
  function rigOf(who,ride,exact){const model=exact?who:castId(who),c=clothes(model,ride),m=api.rig(model,ride,c[phone?1:0]);m.coats=c;return m}
  function wear(q,d){const k=d<(phone?4:8)?0:d<(phone?13:24)?1:2;if(q.rig.coat!==k){q.rig.coat=k;q.rig.mesh.geometry=q.rig.coats[k]}q.rig.mesh.castShadow=d<26}
  // Townspeople do not all buy from the same tailor.
  const outfits={208:[22,23,24,25],205:[6,11,14],204:[19,14,11],209:[14,19],206:[19,6]}
  function suitOf(f){if(f.suit===undefined){const l=!f.hero&&f.role!=='post'&&outfits[f.who],k=String(f.key);let n=7;for(let i=0;i<k.length;i++)n=(n*31+k.charCodeAt(i))%9973;f.suit=l?l[n%(phone?Math.min(2,l.length):l.length)]:castId(f.who)}return f.suit}
  // ---------------------------------------------------------------- who lives where
  const free=id=>!state.allies.includes(id)&&id!==lead
  const byCity=()=>{const m=new Map();for(const o of officerLocations()){if(o.id===lead||o.city===undefined||friends.some(f=>f.who===o.id))continue;const a=m.get(o.city)||[];a.push(o);m.set(o.city,a)}return m}
  let homes=null,homesAt=-99
  // Everyone the town plan set down: hawkers and buyers, neighbours talking, pupils, drilling soldiers, horses in their stalls.
  function cast_(c,add){for(const [i,o] of (c.cast||[]).entries()){const {who,small,...e}=o;add('s'+i,{who:small&&![204,205,208].includes(who)?i%2?205:208:who,small,role:'stand',...e})}for(const [i,o] of (c.civic||[]).entries())add('u'+i,{who:o.who,role:'post',post:'civic',civic:o.kind,label:o.label,spot:o.spot,look:o.look})}
  function stroller(add,i,who,r){const k=r(i+500),small=k<.10?.66+k:0;add('w'+i,{who:small?i%2?205:208:who,small,role:'walk',prop:small?0:k>.86?'pole':k>.76?'basket':k>.70&&who===204?'sack':0,quick:small?1.5:0})}
  function townFolk(c){
    if(c.key)return roamAbroad.folk(c)
    const S=c.half,r=k=>hash(c.i*17+k,k*5+3),out=[],add=(key,o)=>out.push({key:`c${c.i}.${key}`,city:c,...o})
    for(const s of [-1,1])add('g'+s,{who:207,role:'guard',spot:[s*4.4,S+3.1],look:0})
    cast_(c,add);const n=(phone?[0,6,8,11,14,18]:[0,9,14,24,36,50])[c.tier];for(let i=0;i<n;i++)stroller(add,i,[203,204,205,206,208,19,200,201,208,209,205][(i+Math.floor(r(9)*11))%11],r)
    if(c.tier>3)for(let i=0;i<4;i++)add('p'+i,{who:207,role:'walk'})
    add('p',{who:207,role:'walk'})
    if(c.posts){const P=c.posts,at=(k,who,name,look)=>add('b'+k,{who,role:'post',post:k,board:true,label:name,spot:P[k],look});at('inn',201,'주막',Math.PI);at('smith',202,'대장간',Math.PI);at('shop',200,'상점',0);at('camp',207,'병영',0);add('office',{who:19,role:'post',post:'office',label:'관아 주부',spot:[2.6,P.hall[0]+P.hall[1]/2-1.8],look:0})
      const l=cityLord(c.i),id=l?officerIds.find(i=>heroes[i]?.name===l):undefined;if(id!==undefined&&id!==lead&&!state.allies.includes(id))add('L'+id,{who:id,role:'stand',hero:true,spot:P.king,look:0})}
    // Officers whose home this is; those still unclaimed come first.
    const W=c.street?.A||3.6,Zb=c.street?.B||3.3
    const lords=(homes.get(c.i)||[]).sort((a,b)=>a.ours-b.ours||hash(a.id,c.i)-hash(b.id,c.i)).slice(0,6)
    const posts=[[2.7,S+7],[-W+1,Zb+.6],[W-1,-Zb-.6],[-W+.9,Math.min(17,S-12)],[W-.9,Math.min(11,S-14)],[-W+1.2,-Zb-3.2]]
    lords.forEach((o,k)=>add('h'+o.id,{who:o.id,role:k%3===2?'walk':'stand',hero:true,spot:posts[k],look:posts[k][0]>0?-Math.PI/2:Math.PI/2,mounted:k===0&&heroes[o.id].role==='기병'}))
    return out
  }
  const spans=new Map()
  function span(r){let a=spans.get(r);if(a)return a;a=[0];for(let i=1;i<r.pts.length;i++)a.push(a[i-1]+Math.hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));spans.set(r,a);return a}
  function onRoad(r,s){const a=span(r);let i=1;while(i<a.length-1&&a[i]<s)i++;const p=r.pts[i-1],q=r.pts[i],t=clamp((s-a[i-1])/(a[i]-a[i-1]||1)),dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)||1;return [lerp(p[0],q[0],t),lerp(p[1],q[1],t),dx/l,dz/l]}
  function roadFolk(r,k){
    const L=span(r).at(-1),margin=Math.max(roamLand.cities[r.a].half,roamLand.cities[r.b].half)+26,out=[];if(L<margin*2+20)return out
    const n=Math.max(1,Math.floor((L-margin*2)/62)),day=Math.floor(api.clock()/900)
    for(let i=0;i<n;i++){
      const h=hash(k*31+i,day+5),kind=hash(k*13+i*7,day);if(h>.86)continue
      const s=margin+(i+hash(k,i*3))*(L-margin*2)/n,way=hash(i,k)>.5?1:-1
      const add=(j,who,lag,side,o={})=>out.push({key:`r${k}.${i}.${j}.${day}`,road:r,who,role:'road',s:s-way*lag,way,side:side,pace:1.25,...o})
      if(kind<.34){const pool=officerIds.filter(free);if(pool.length){const who=pool[Math.floor(hash(k*5+i,day*3+1)*pool.length)],fast=heroes[who].role!=='책사';add('h',who,0,.4,{hero:true,mounted:fast});if(kind<.2){add(1,207,3.4,-.4);add(2,207,3.4,1.4)}}}
      else if(kind<.52)for(let j=0;j<3;j++)add(j,207,j*1.9,.9)
      else if(kind<.70){add(0,200,0,.8);add(1,204,2,1.1)}
      else if(kind<.84){add(0,204,0,.7);add(1,208,1.3,1.5);add(2,203,2.7,.6)}
      else add(0,[205,206,209,19][Math.floor(h*37)%4],0,.8)
    }
    return out
  }
  // Shopkeepers and officers get a place in the crowd before passers-by do.
  const rank=f=>away(f)-(f.hero?34:f.role==='post'?16:0)
  function gather(){
    if(roamWar.on){if(people.length){for(const f of people)drop(f);people=[]}return}
    const me=api.me;if(!homes||api.clock()-homesAt>8){homes=byCity();homesAt=api.clock()}
    const want=[]
    for(const c of roamLand.cities){const d=Math.hypot(c.x-me.x,c.z-me.z);if(d<SEE+c.half){let l=roster.get('c'+c.i);if(!l&&(l=townFolk(c))&&c.posts)roster.set('c'+c.i,l);if(l&&c.posts)want.push(...l)}}
    for(const h of roamLand.harbours)if(Math.hypot(h.x-me.x,h.z-me.z)<SEE+50){const k='h'+h.city.i;let l=roster.get(k);if(!l&&(l=roamAbroad.harbourFolk(h)))roster.set(k,l);if(l)want.push(...l)}
    roamLand.roads.forEach((r,k)=>{const a=r.pts[0],b=r.pts.at(-1),m=r.pts[r.pts.length>>1],L=span(r).at(-1);if(Math.min(...[a,b,m].map(p=>Math.hypot(p[0]-me.x,p[1]-me.z)))<SEE+L/2){const key='r'+k+'.'+Math.floor(api.clock()/900);want.push(...(roster.get(key)||roster.set(key,roadFolk(r,k)).get(key)))}})
    for(const f of want)if(f.x===undefined)place(f)
    // An officer is only ever in one place at a time.
    const taken=new Set(friends.map(f=>f.who)),list=want.filter(f=>!f.gone).sort((a,b)=>rank(a)-rank(b)).filter(f=>{if(!f.hero)return true;if(taken.has(f.who))return false;taken.add(f.who);return true})
    const keep=new Set(list.filter(f=>away(f)<SEE).slice(0,MOST))
    people=people.filter(f=>{if(keep.has(f))return true;drop(f);return false})
    // Dress newcomers a couple at a time so nothing hitches.
    let cost=0;for(const f of keep)if(!f.rig){if(cost>=1)break;cost+=dressed(suitOf(f),!!f.mounted||!!f.horse)?.12:1;f.rig=rigOf(suitOf(f),!!f.mounted||!!f.horse,true);trim(f);people.push(f)}
  }
  // Small bodies, loads and tools: what makes one passer-by differ from the next.
  let wares=null
  function goods(kind){
    wares??={};if(wares[kind])return wares[kind];const {box,rod,at,paint,solidMesh}=roam.kit,p=[],straw=0x9a7842,wood=0x6a4526,basket=(x,y,z,s=1)=>{p.push(rod(.21*s,.15*s,.22*s,x,y,z,straw,12),rod(.225*s,.225*s,.03*s,x,y+.11*s,z,0x7a5a2e,12));for(let i=0;i<6;i++)p.push(paint(at(new T.SphereGeometry(.065*s,7,5),x+Math.cos(i*2.4)*.09*s,y+.13*s,z+Math.sin(i*2.4)*.09*s),[0xb8442a,0xd09a34,0x6f8f3c][(i+(x>0))%3]))}
    if(kind==='pole'){p.push(at(rod(.018,.018,1.7,0,0,0,wood,7),0,1.47,-.02,Math.PI/2));for(const s of [-1,1]){basket(0,.72,s*.78-.02,1.15);for(const e of [-1,1])p.push(at(rod(.006,.006,.66,0,0,0,straw,4),e*.09,1.13,s*.78-.02,0,0,e*.27))}}
    if(kind==='basket')basket(0,1.02,.30,1)
    if(kind==='sack')p.push(paint(at(new T.SphereGeometry(.24,12,9),0,1.36,-.24,.3,0,0,.85,1.25,.75),0xb09a6c,.08))
    if(kind==='broom'||kind==='hoe'){p.push(at(rod(.014,.016,1.35,0,0,0,wood,6),-.16,.72,.34,-.42));if(kind==='broom')p.push(at(rod(.05,.14,.36,0,0,0,straw,10),-.16,.13,.62,-.42));else p.push(box(.16,.03,.14,-.16,.12,.66,0x4a4a4c))}
    return wares[kind]=solidMesh(p).geometry
  }
  function trim(f){const m=f.rig;if(f.horse){m.empty=true;return}const k=f.small||.955+hash(f.key.length*3+f.who,f.key.charCodeAt(f.key.length-1)*17+(f.city?.i||0))*.085;if(!f.hero){m.root.scale.setScalar(k);if(f.small&&m.neck)m.neck.scale.setScalar(1.22)}if(f.prop){const o=new T.Mesh(goods(f.prop),wood_??=roam.kit.solidMesh([roam.kit.box(1,1,1,0,0,0,0xffffff)]).material);o.castShadow=true;m.root.add(o);m.load=o}}
  let wood_=null
  const away=f=>Math.hypot(f.x-api.me.x,f.z-api.me.z)
  function drop(f){if(f.rig){api.scene.remove(f.rig.root);f.rig.root.userData.release();f.rig=null}labels.get(f)?.remove();labels.delete(f);if(bubble?.f===f){bubble.e.remove();bubble=null}}
  function place(f){
    f.v=0;f.seed=hash(f.key.length*7+f.who,f.key.charCodeAt(f.key.length-1)*13+f.key.charCodeAt(1))*100
    if(f.road)return walkRoad(f,0)
    const c=f.city;let p=f.spot;if(f.role==='walk'&&!f.hero&&!f.tour||!p){p=errand(f,true);const q=roamTown.route(c,p,p);if(q)p=q[0]}
    f.x=c.x+p[0];f.z=c.z+p[1];f.y=height(f);f.face=f.look??f.seed;f.path=[];f.wait=f.seed%9
  }
  const height=f=>{const c=f.city;if(f.up)return c.y+f.up;if(f.abroad||f.post||f.hero||f.y_)return roamLand.floor(f.x,f.z);return c&&Math.max(Math.abs(f.x-c.x),Math.abs(f.z-c.z))<c.half+6?c.y:roamLand.floor(f.x,f.z)}
  // Streets make a cross: people keep to the avenue or the lane, and change over where the two meet.
  function errand(f,first){let k=0;return roamTown.stroll(f.city,first?()=>hash(f.who*7+f.key.length+k++*13,f.key.charCodeAt(f.key.length-1)*7+f.key.charCodeAt(f.key.length-2)*31+f.city.i*3):Math.random)}
  function route(f){if(f.tour){f.path=[f.tour[Math.random()*f.tour.length|0]];return}const c=f.city;if(plotted){f.wait=.2;return}plotted=true;f.path=(roamTown.route(c,[f.x-c.x,f.z-c.z],errand(f))||[]).slice(1);if(!f.path.length)f.wait=3}
  let plotted=false
  function walkRoad(f,dt){
    const L=span(f.road).at(-1),stop=f.stopped;if(!stop)f.s+=f.way*(f.pace||1.25)*(f.mounted&&!f.key.includes('.1.')?1.0:1)*dt
    const end=Math.min(L/2-1,Math.max(roamLand.cities[f.road.a].half,roamLand.cities[f.road.b].half)+16);if(f.s>L-end)f.way=-1;if(f.s<end)f.way=1
    const [x,z,dx,dz]=onRoad(f.road,f.s);f.x=x-dz*f.way*f.side;f.z=z+dx*f.way*f.side;const y=roamLand.floor(f.x,f.z);f.y=f.y===undefined?y:y;f.v=stop?0:f.pace;const a=Math.atan2(dx*f.way,dz*f.way);f.face=f.face===undefined?a:stop?f.face:turn(f.face,a,dt*3)
  }
  function live(f,dt){
    const me=api.me,d=away(f),near=d<(me.mounted?4.2:3)&&me.v<4||talking?.f===f
    f.stopped=near
    // Soldiers do not stand by while beasts or robbers are about.
    if(f.who===207){
      let foe=null,b=12;for(const q of api.beasts())if(!q.dead&&q.mode==='stalk'){const l=Math.hypot(q.x-f.x,q.z-f.z);if(l<b){b=l;foe=q}}
      const old=[f.x,f.z];let to=null,stop=.3
      if(foe){to=[foe.x,foe.z];stop=1.5+foe.kind.size*.5;f.off=true;f.cool=(f.cool||.5)-dt;if(b<stop+.5&&f.cool<0){f.cool=1.4+Math.random()*.7;f.rig.el.act={kind:'thrust',at:performance.now(),time:520};api.wound(foe,6+Math.random()*7|0,f.x,f.z)}}
      else if(f.off){if(f.road)walkRoad(f,0);else [f.x,f.z]=[f.city.x+(f.spot||[0,8])[0],f.city.z+(f.spot||[0,8])[1]];to=[f.x,f.z];[f.x,f.z]=old;if(Math.hypot(to[0]-f.x,to[1]-f.z)<.5){f.off=false;f.path=[]}}
      if(to){const dx=to[0]-f.x,dz=to[1]-f.z,l=Math.hypot(dx,dz);f.v=l>stop?foe?4.6:3:0;f.face=turn(f.face,Math.atan2(dx,dz),dt*7);if(f.v){[f.x,f.z]=api.block(f,f.x+dx/l*f.v*dt,f.z+dz/l*f.v*dt,.32)}f.y=height(f);wear(f,d);f.rig.root.visible=!api.behind(f.x,f.z,3);api.pose(f.rig,f.x,f.y,f.z,f.face,f.v,dt,0);return}
    }
    if(f.road)walkRoad(f,dt)
    else if(f.role==='walk'){
      if(near)f.v=0
      else if(f.path.length){const c=f.city,[tx,tz]=f.path[0],dx=c.x+tx-f.x,dz=c.z+tz-f.z,l=Math.hypot(dx,dz);if(l<.35){f.path.shift();if(!f.path.length)f.wait=2+Math.random()*7}else{f.v+=((f.quick||(f.hero?1.35:1.05+f.seed%.4))-f.v)*Math.min(1,dt*4);f.face=turn(f.face,Math.atan2(dx,dz),dt*4);f.x+=dx/l*f.v*dt;f.z+=dz/l*f.v*dt}}
      else{f.v=0;if((f.wait-=dt)<0)route(f)}
      f.y=height(f)
    }
    if(near||f.role==='guard'&&d<9||f.hero&&!f.road&&d<8&&f.v<.1)f.face=turn(f.face,Math.atan2(me.x-f.x,me.z-f.z),dt*3.4)
    else if(f.look!==undefined&&f.role!=='walk')f.face=turn(f.face,f.look,dt*2)
    // Chatter, worship, drill and chores.
    if(f.rig){f.rig.speak=talking?.f===f||f.talk&&!near&&Math.sin(api.clock()*.35+f.seed)>-.35;f.rig.bow=f.bow?Math.max(0,Math.sin(api.clock()*.8+f.seed))*.9:f.work||f.prop==='broom'?.22+.16*Math.sin(api.clock()*2.4+f.seed):f.prop==='sack'?.3:0;if(f.sway)f.face=f.look+.5*Math.sin(api.clock()*.9+f.seed)
      if(f.drill!==undefined&&!near){const k=(api.clock()+f.drill)%2.4;if(k<.2&&!f.did){f.did=true;f.rig.el.act={kind:['thrust','slash','sweep'][Math.floor(api.clock()/7.2)%3],at:performance.now(),time:760};f.rig.hot=0}else if(k>1)f.did=false}}
    wear(f,d);const back=api.behind(f.x,f.z,3)
    f.rig.root.visible=!back;if(back)return
    // Far figures move at half or a third of the frames; no one can tell.
    f.skip=(f.skip||0)+1;f.hold=(f.hold||0)+dt;if(d>45&&f.skip%3||d>20&&f.skip%2){f.rig.root.position.set(f.x,f.y,f.z);return}
    api.pose(f.rig,f.x,f.y,f.z,f.face,f.v,f.hold,0);f.hold=0
  }
  // ---------------------------------------------------------------- companions ride along and fight
  const PARTY=2
  function call(id){const w=state.roam.with||[];if(w.includes(id))return;state.roam.with=[...w,id].slice(-PARTY);people=people.filter(f=>{if(f.who!==id)return true;drop(f);return false});homes=null;roster.clear();muster()}
  function dismiss(id){state.roam.with=(state.roam.with||[]).filter(i=>i!==id);friends=friends.filter(f=>{if(f.who!==id)return true;drop(f);return false});homes=null;roster.clear()}
  function muster(){for(const [k,id] of (state.roam.with||[]).filter(i=>state.allies.includes(i)&&i!==lead).entries())if(!friends.some(f=>f.who===id)){const a=api.me.face+Math.PI+(k?-.7:.7);friends.push({key:'f'+id,who:id,hero:true,friend:true,x:api.me.x+Math.sin(a)*3,z:api.me.z+Math.cos(a)*3,y:api.me.y,face:api.me.face,v:0,cool:1,seed:id})}}
  function follow(f,k,dt){
    const me=api.me;f.slot=k;if(me.ship){if(f.rig)f.rig.root.visible=false;f.x=me.x;f.z=me.z;f.y=me.y;return}if(f.rig)f.rig.root.visible=true
    if(!f.rig||f.mounted!==me.mounted){if(f.rig)drop(f);f.mounted=me.mounted;f.rig=rigOf(f.who,me.mounted)}
    const a=me.face+Math.PI+[.75,-.75,1.45,-1.45][k%4],r=(me.mounted?3.6:2.3)+(roamWar.on?2.4:0);let tx=me.x+Math.sin(a)*r,tz=me.z+Math.cos(a)*r,foe=null,best=13
    for(const b of api.beasts())if(!b.dead&&b.mode==='stalk'){const d=Math.hypot(b.x-f.x,b.z-f.z);if(d<best){best=d;foe=b}}
    f.cool-=dt;let stop=.6
    if(!foe&&roamWar.on){const s=roamWar.seek(f.x,f.z,11);if(s){foe={x:s.x,z:s.z,kind:{size:1},crowd:true}}}
    if(foe){tx=foe.x;tz=foe.z;stop=1.5+foe.kind.size*.5+(me.mounted?.7:0)}
    const dx=tx-f.x,dz=tz-f.z,l=Math.hypot(dx,dz)
    if(l>48){f.x=tx;f.z=tz;f.y=roamLand.floor(tx,tz)}
    const top=me.mounted?15:6.4,want=l<stop?0:Math.min(top,foe?top*.8:Math.max(me.v,1)*(l>r+1?1.25:.95)+Math.max(0,l-3)*.5)
    f.v+=(want-f.v)*Math.min(1,dt*(me.mounted?2.4:7));if(l>.4&&f.v>.1||foe)f.face=turn(f.face,Math.atan2(dx,dz),dt*(me.mounted?3.2:8));else if(l<=stop)f.face=turn(f.face,me.face,dt*2)
    let nx=f.x+Math.sin(f.face)*f.v*dt,nz=f.z+Math.cos(f.face)*f.v*dt;const mx=nx-me.x,mz=nz-me.z,m=Math.hypot(mx,mz),gap=me.mounted?1.5:.8;if(m<gap&&m>.01){nx=me.x+mx/m*gap;nz=me.z+mz/m*gap}
    ;[nx,nz]=api.block(f,nx,nz,me.mounted?.6:.34);if(roamLand.floor(nx,nz)>-1.15||l>12){f.x=nx;f.z=nz}
    f.y+=(roamLand.floor(f.x,f.z)-f.y)*Math.min(1,dt*15)
    if(foe&&l<stop+.7&&f.cool<=0){const h=heroes[f.who];f.cool=1.15+Math.random()*.5;f.hit={at:.22,b:foe,v:Math.round((8+h.force*.13+h.level*.8)*(.85+Math.random()*.3))};f.rig.el.act={kind:['slash','thrust','sweep'][Math.random()*3|0],at:performance.now(),time:520}}
    if(f.hit&&(f.hit.at-=dt)<=0){const h=f.hit;f.hit=null;if(h.b.crowd)roamWar.strikeNear(f.x+Math.sin(f.face)*1.2,f.z+Math.cos(f.face)*1.2,2.9,h.v*1.7);else if(!h.b.dead)api.wound(h.b,h.v,f.x,f.z)}
    wear(f,Math.max(0,l-6));api.pose(f.rig,f.x,f.y,f.z,f.face,f.v,dt,0)
  }
  // ---------------------------------------------------------------- names over heads and passing remarks
  function tags(dt){
    const box=api.root().querySelector('.roamNos')
    for(const f of [...people,...friends]){
      const d=away(f),show=(f.hero||f.label&&!f.board)&&d<(f.hero?30:22)&&!talking,e=labels.get(f);if(!show){if(e)e.hidden=true;continue}
      let n=e;if(!n){n=document.createElement('em');n.className='roamName'+(f.friend?' mine':state.allies.includes(f.who)?' ours':'');n.textContent=f.label||heroes[f.who].name;box.append(n);labels.set(f,n)}
      const s=api.screen(f.x,f.y+(f.mounted?2.95:2.12),f.z);n.hidden=!s||!f.rig?.root.visible;if(s){n.style.transform=`translate(${s[0]}px,${s[1]}px) translate(-50%,-100%)`;n.style.opacity=clamp((30-d)/8)}
    }
    chatter-=dt
    if(!bubble&&chatter<0&&!talking){const l=people.filter(f=>away(f)<11&&f.rig?.root.visible&&(folkLines[f.who]||f.hero||f.abroad));if(l.length){const f=l[Math.random()*l.length|0],e=document.createElement('q');e.className='roamSay';e.textContent=remark(f).split(/(?<=[.!?])\s/)[0];box.append(e);bubble={f,e,t:0}}chatter=4+Math.random()*5}
    if(bubble){bubble.t+=dt;const f=bubble.f,s=api.screen(f.x,f.y+(f.mounted?3.25:f.hero?2.4:2.05),f.z);bubble.e.hidden=!s||!!talking;if(s)bubble.e.style.transform=`translate(${s[0]}px,${s[1]}px) translate(-50%,-100%)`;if(bubble.t>3.8||away(f)>16){bubble.e.remove();bubble=null}}
  }
  const remark=f=>{if(f.abroad)return f.say[Math.random()*f.say.length|0];if(f.hero){const h=heroes[f.who],v=voices[h.name]||roleVoices[h.role];return v[Math.random()*Math.min(2,v.length)|0]}
    if(f.role==='guard'){const l=cityLord(f.city.i);return owned(f.city.i)?'주공, 어서 오십시오! 성문은 이상 없습니다.':l?`여기는 ${l} 님의 성이오. 소란은 삼가시오.`:'주인 없는 성이지만 문은 우리가 지킵니다.'}
    if(f.road&&f.who===207)return ['순찰 중입니다. 밤길에는 늑대를 조심하십시오.','이 길은 저희가 살피고 있습니다.','발이 부르텄습니다. 다음 성까지만 가면 국밥입니다.'][Math.random()*3|0]
    const p=folkLines[f.who]||['바람이 좋습니다. 먼 길 살펴 가십시오.'];return p[Math.random()*p.length|0]}
  // ---------------------------------------------------------------- conversation, without leaving the field
  const compass=(x,z)=>['북쪽','북동쪽','동쪽','남동쪽','남쪽','남서쪽','서쪽','북서쪽'][Math.round(((Math.atan2(x,-z)/TAU+1)%1)*8)%8]
  function rumourHere(){
    const me=api.me,c=api.chests().filter(c=>!c.open&&!c.hint).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0]
    if(c&&Math.random()<.75){c.hint=true;return `여기서 ${compass(c.x-me.x,c.z-me.z)}으로 ${Math.max(10,Math.round(Math.hypot(c.x-me.x,c.z-me.z)/10)*10)}걸음쯤 가면 낡은 궤짝이 있다던데요. 지도에 표시해 드리지요.`}
    const near=[...homes].map(([i,l])=>({c:roamLand.cities[i],o:l.find(o=>!o.ours)})).filter(q=>q.o).map(q=>({...q,d:Math.hypot(q.c.x-me.x,q.c.z-me.z)})).filter(q=>q.d>70).sort((a,b)=>a.d-b.d)[Math.random()*4|0]
    return near?`${compass(near.c.x-me.x,near.c.z-me.z)} ${near.c.name}성에 ${heroes[near.o.id].name}${josa(heroes[near.o.id].name,'이라는','라는')} 분이 머문답니다. 보통 인물이 아니에요.`:rumour()
  }
  function speak(f,text,choices){
    talking={f};const id=f.who,root=api.root();let e=root.querySelector('.roamTalk');if(!e){e=document.createElement('div');e.className='roamTalk';root.append(e)}
    const h=f.hero&&heroes[id];e.innerHTML=`<img src="${face(id)}" alt=""><div><b>${f.civic?f.label:castName(id)}${h?`<small>${titles[id]&&titles[id]!==h.name?titles[id]+' · ':''}${h.role} · 무력 ${h.force} · ${state.allies.includes(id)?bondName(id):'미등용'}</small>`:''}</b><p></p><div class="picks"></div></div>`
    e.querySelector('p').textContent=text;for(const [k,[label,go]] of choices.entries()){const b=document.createElement('button');b.textContent=label;b.dataset.key=k+1;b.onclick=ev=>{ev.stopPropagation();go()};e.querySelector('.picks').append(b)}
    root.classList.add('talking')
  }
  function hush(){talking=null;const r=api.root();r?.classList.remove('talking');r?.querySelector('.roamTalk')?.remove()}
  const note=x=>[].concat(x||[]).filter(Boolean).join(' · ')
  function talk(f){
    if(f.civic)return civic(f);if(f.abroad)return roamAbroad.talk(f);if(f.post)return office(f)
    const id=f.who,bye=['작별한다',hush]
    if(!f.hero){
      const key=`${dateKey()}:${f.city?.i??f.key}:${id}`,done=(state.roam.gifts||[]).includes(key),again=t=>speak(f,t,menu),menu=[]
      menu.push(['안부를 묻는다',()=>{if((state.roam.gifts||[]).includes(key))return again('늘 마음 써 주셔서 고맙습니다. 조심히 다니십시오.');state.roam.gifts=[...(state.roam.gifts||[]).filter(k=>k.startsWith(dateKey()+':')),key];const got=note(applyEffect(folkGifts[id]||'fame+1'));api.save();again('물어봐 주시는 것만으로 힘이 납니다. 이거라도 받아 주십시오.'+(got?` (${got})`:''))}])
      menu.push(['소문을 묻는다',()=>again(rumourHere())])
      if([200,201,208].includes(id))menu.push(['만두를 사 먹는다 · 금 20',()=>{if(state.gold<20)return again('외상은 어렵습니다. 저도 먹고살아야지요.');state.gold-=20;api.heal(999);api.save();again('방금 찐 것입니다. 뜨거우니 천천히 드세요. (체력 모두 회복)')}])
      if([19,200,203,204,208].includes(id))menu.push(...roamDeeds.choices(id,false,(t,own)=>speak(f,t,own||menu)))
      menu.push(bye);return speak(f,remark(f),menu)
    }
    const h=heroes[id],mine=state.allies.includes(id),v=voices[h.name]||roleVoices[h.role],again=t=>speak(f,t,options())
    const answers={군주:'한 고을을 다스려 보았으나 천하는 혼자 다스리는 게 아니더이다. 그대의 뜻에 힘을 보태겠소.',창병:'돌려 말하지 않으셔서 좋습니다. 이 창, 오늘부터 그대 곁에 세우지요.',기병:'마침 말이 몸을 풀고 싶어 하던 참입니다. 어디로 달릴까요!',궁병:'저는 제가 본 것만 믿습니다. 오늘 본 것으로 충분합니다.',방패병:'지킬 만한 분을 찾고 있었습니다. 여기 계셨군요.',책사:'세 가지를 여쭈려 했는데, 이미 다 답하셨습니다. 따르겠습니다.'}
    function options(){
      const now=state.allies.includes(id),along=(state.roam.with||[]).includes(id),o=[]
      if(!now)o.push(['함께 가자고 청한다',()=>{enlist([id]);befriend(id,10);call(id);api.save();const n=friends.find(q=>q.who===id);if(n)f=n;api.banner(`${h.name} 합류`,'이제 곁에서 함께 싸웁니다');again(answers[h.role]||'함께 가겠습니다.')}])
      else if(!along)o.push(['동행을 부탁한다',()=>{const old=state.roam.with||[],out=old.length>=PARTY?heroes[old[0]].name:'';if(out)dismiss(old[0]);call(id);api.save();const n=friends.find(q=>q.who===id);if(n)f=n;again('앞장서십시오. 뒤는 제가 맡겠습니다.'+(out?` (${out} 귀환)`:''))}])
      else o.push(['성으로 돌려보낸다',()=>{dismiss(id);api.save();hush();api.toast(`${h.name} 귀환`)}])
      o.push(['이야기를 나눈다',()=>{const first=!talkedNow(id);if(first){markTalk(id);befriend(id,10);api.save()}again((bondOf(id)>=35?(temperReply[h.role]||v)[Math.random()*3|0]:v[Math.random()*Math.min(2,v.length)|0])+(first?' (친밀도 +10)':''))}])
      if(!isWoman(id)||h.force>=70)o.push(['일기토를 청한다',()=>bout(f)])
      o.push(...roamDeeds.choices(id,true,(t,own)=>speak(f,t,own||options())))
      o.push(bye);return o
    }
    const pair=duelPairs[heroes[lead].name+'|'+h.name]
    speak(f,mine?(bondOf(id)>=60?'기다리고 있었습니다. 어쩐지 오실 것 같더군요.':'부르셨습니까? 어디든 따르겠습니다.'):pair?pair[1]:v[0],options())
  }
  // Shops and offices of our own towns open the same books as the city screen.
  function office(f){
    const c=f.city,mine=owned(c.i),run=fn=>()=>{hush();if(mine){state.seat=c.i;selected=c.i}fn()},m=[],say=t=>speak(f,t,m),k={inn:2,shop:2,smith:4,camp:1,office:5}[f.post]
    if(f.post==='inn'){m.push(['국밥을 먹는다 · 금 20',()=>{if(state.gold<20)return say('외상은 어렵습니다.');state.gold-=20;api.heal(999);api.save();say('뜨거울 때 드십시오. (체력 모두 회복)')}],['손님들을 만난다',run(()=>tavern())],['하룻밤 묵는다',()=>{hush();roam.hour=8;api.heal(999);api.toast('푹 잤습니다. 아침 해가 밝았습니다');api.save()}],['소문을 묻는다',()=>say(rumourHere())])}
    if(f.post==='shop')m.push(['물건을 본다',run(()=>shop())])
    if(mine){m.push([{inn:'시장을 넓힌다',shop:'시장을 넓힌다 · 군량 매입',smith:'무기를 벼린다 · 대장간 증축',camp:'모병 · 조련 · 병영 증축',office:'태수 임명 · 등용 · 관청 증축'}[f.post],run(()=>upgrade(c.i,k))]);if(f.post==='office')m.push(['농지와 수확을 살핀다',run(()=>upgrade(c.i,3))],['성벽을 살핀다',run(()=>upgrade(c.i,0))])}
    else if(f.post==='smith')m.push(['무기를 손질한다',run(()=>cityActions(state.seat)[4][0][2]())]);else if(f.post==='camp'||f.post==='office')m.push(['이 성의 사정을 묻는다',()=>say(cityLord(c.i)?`${cityLord(c.i)} 님이 다스리는 성이오. 볼일이 없으면 물러가시오.`:'주인 없는 성입니다. 누구라도 와서 백성을 돌봐 주면 좋겠습니다.')])
    m.push(['작별한다',hush]);say({inn:'어서 오십시오! 자리 있습니다. 창가가 좋으십니까, 화덕 옆이 좋으십니까?',shop:'어서 오십시오! 전장에서 쓸 물건도, 마음을 전할 선물도 다 있습니다.',smith:'쇳소리가 시끄러워도 참으십시오. 좋은 칼은 조용히 태어나지 않습니다.',camp:mine?'교위입니다! 신병들이 마당에 모여 있습니다. 명을 내려 주십시오!':'여기는 병영이오. 용건을 말하시오.',office:mine?'장부는 정리해 두었습니다. 무엇부터 보시겠습니까?':'관아에 무슨 일로 오셨습니까?'}[f.post])
  }
  // What the larger towns have besides: temple, school, drill yard, stable, theatre, healer.
  function civic(f){
    const c=f.city,me=api.me,m=[],say=t=>speak(f,t,m),pay=(n,fn)=>()=>{if(state.gold<n)return say('금이 모자라십니다. 다음에 다시 오십시오.');state.gold-=n;fn();api.save()}
    if(f.civic==='temple')m.push(['향을 올린다',()=>{api.heal(999);me.rage=100;say('마음이 맑아지셨군요. (체력 모두 회복 · 필살 게이지 가득)')}],['마음가짐을 묻는다',()=>say(['칼을 드는 손보다 칼을 거두는 손이 더 어렵습니다.','성은 돌로 쌓지만 나라는 사람으로 쌓습니다.','급히 가는 길일수록 신발 끈부터 고쳐 매십시오.'][Math.random()*3|0])])
    if(f.civic==='school')m.push(['글을 배운다',()=>say(['지피지기면 백전불태라 했습니다. 싸우기 전에 상대의 병종부터 보십시오.','성을 칠 때는 거점을 먼저 빼앗아야 충차가 나갑니다.','군량이 마르면 용맹도 마릅니다. 농지를 먼저 돌보십시오.','사람을 얻으려면 세 번이라도 찾아가야 합니다.'][Math.random()*4|0])],['소문을 묻는다',()=>say(rumourHere())])
    if(f.civic==='drill')m.push(['함께 몸을 푼다',()=>{me.rage=100;say('좋은 자세입니다! 병사들도 보고 배울 것입니다. (필살 게이지 가득)')}],['싸움의 요령을 묻는다',()=>say(['강공은 위로 올려치면 적을 띄우고, 아래로 내려치면 쓰러뜨립니다.','구르기로 피한 직후가 가장 좋은 틈입니다.','말 위에서는 달리는 힘을 그대로 창끝에 실으십시오.'][Math.random()*3|0])])
    if(f.civic==='stable')m.push(['말을 손본다',()=>{hush();if(!me.mounted)roam.mount();api.toast('편자를 갈고 여물을 먹였습니다')}],['길 사정을 묻는다',()=>say(rumourHere())])
    if(f.civic==='theatre')m.push(['공연을 본다 · 금 10',pay(10,()=>{api.heal(999);say(['오늘 이야기는 도원의 맹세입니다. 복사꽃 아래 세 사람이 한날한시에 죽기를 맹세했지요!','오늘 이야기는 장판의 단기필마! 품에 아기를 안고 백만 대군을 뚫었답니다.','오늘 이야기는 적벽의 불길입니다. 동남풍이 불자 강이 온통 붉어졌지요!'][Math.random()*3|0]+' (체력 모두 회복)')})])
    if(f.civic==='healer')m.push(['약을 짓는다 · 금 10',pay(10,()=>{api.heal(999);say('쓰지만 잘 듣습니다. (체력 모두 회복)')})])
    m.push(['작별한다',hush]);say({temple:'어서 오십시오. 먼 길에 먼지가 많았겠습니다.',school:'글 읽는 소리가 시끄럽지요? 듣기 좋은 시끄러움입니다.',drill:'하나! 둘! 창끝이 흔들린다! …아, 손님이셨군요.',stable:'명마는 눈을 보면 압니다. 저 녀석, 손님을 마음에 들어 하네요.',theatre:'자자, 앞자리가 비었습니다! 곧 막이 오릅니다!',healer:'맥이 조금 빠르시군요. 앉으십시오.'}[f.civic])
  }
  async function bout(f){
    const id=f.who,h=heroes[id],m=heroes[lead],score=x=>x.force+x.level*2+(gear(x).duel||0)+Math.random()*22,win=score(m)>=score(h),pair=duelPairs[m.name+'|'+h.name]
    hush();api.pause(true);selected=roamLand.nearCity(api.me.x,api.me.z,9e9).i
    try{await duelScene({a:{id:lead,name:m.name,role:m.role},b:{id,name:h.name,role:h.role},win,lines:pair||duelCalls[(id+lead)%duelCalls.length]})}finally{api.pause(false)}
    const key=dateKey()+':'+id,fresh=!(state.roam.bouts||[]).includes(key);if(fresh)state.roam.bouts=[...(state.roam.bouts||[]).filter(k=>k.startsWith(dateKey()+':')),key]
    if(win){if(fresh){state.fame+=2;state.gold+=120}befriend(id,12);api.banner('일기토 승리',fresh?'명성 +2 · 금 +120':'')}else{api.heal(-Math.round(api.me.hp*.4));befriend(id,5);api.banner('일기토 패배','다음에는 이길 수 있습니다')}
    api.save();if(!api.isOpen())return
    talk(f);const p=api.root().querySelector('.roamTalk p');if(p)p.textContent=win?'훌륭한 솜씨요! 졌지만 속이 다 시원하오. 그대 같은 이를 만나고 싶었소.':'좋은 승부였소. 그 눈빛이면 머지않아 나를 넘을 것이오.'
  }
  function near(){
    const me=api.me;let best=null,b=me.mounted?3.9:2.7;for(const f of [...people,...friends]){if(f.horse)continue;const d=away(f)+(f.hero&&!f.friend?-.6:0)+(f.friend?1.4:0);if(f.rig&&d<b){b=d;best=f}}
    return best&&{text:`${best.civic?best.label:castName(best.who)}${josa(best.civic?best.label:castName(best.who),'과','와')} 이야기`,go:()=>talk(best)}
  }
  // The line of officers in a siege; null sends everyone but the two companions home.
  function enlistLine(ids){if(ids===null){for(const f of friends)drop(f);friends=[];muster();homes=null;roster.clear();return}if(!ids.length)return;for(const [k,id] of ids.entries())if(!friends.some(f=>f.who===id)){const a=api.me.face+Math.PI+k-1.5;friends.push({key:'f'+id,who:id,hero:true,friend:true,x:api.me.x+Math.sin(a)*4,z:api.me.z+Math.cos(a)*4,y:api.me.y,face:api.me.face,v:0,cool:1,seed:id})}}
  return {rigOf,wear,enlist:enlistLine,speak,
    begin(a){api=a;people=[];friends=[];roster.clear();homes=null;labels.clear();bubble=null;talking=null;state.roam.with??=[];homes=byCity();muster();friends.forEach((f,k)=>follow(f,k,.001));for(let i=0;i<(phone?14:26);i++)gather()},
    step(dt){plotted=false;if((think+=dt)>.12){think=0;gather()}for(const f of people)live(f,dt);friends.forEach((f,k)=>follow(f,k,dt))},
    tags,near,talk,hush,call,dismiss,
    crowd(x,z,nx,nz,r){for(const f of people){const dx=nx-f.x,dz=nz-f.z,l=Math.hypot(dx,dz),k=r+(f.mounted?.75:.32);if(l<k&&l>.001){nx=f.x+dx/l*k;nz=f.z+dz/l*k}}return [nx,nz]},
    reset(){roster.clear();for(const f of people)drop(f);people=[]},
    settle(){this.reset();for(let i=0;i<40;i++)gather()},
    end(){hush();for(const f of [...people,...friends])drop(f);people=[];friends=[]},
    get people(){return people},get friends(){return friends},get talking(){return !!talking}
  }
})()
