// Walking, riding, hunting and treasure in the open country.
const roam=(()=>{
  const {clamp,lerp,ease,hash,noise}=roamLand,TAU=Math.PI*2
  const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a)),toward=(a,b,most)=>a+clamp(wrapAngle(b-a),-most,most)
  let root,frameId,last=0,clock=0,open=false,busy=false
  const me={x:0,z:0,y:0,face:0,v:0,vy:0,hp:100,most:100,mounted:true,roll:0,hurt:0,rage:0,air:false}
  const steed={x:0,z:0,y:0,face:0,v:0,called:false}
  const eye={yaw:0,pitch:.30,dist:6.4,auto:0}
  const input={x:0,y:0,run:false,keys:new Set()}
  let foot,rider,bare,beasts=[],chests=[],drops=[],towns=new Map(),sparks,numbers=[],target=null
  const store_=()=>{state.roam={...state.roam,x:Math.round(me.x),z:Math.round(me.z),face:+me.face.toFixed(2),hp:Math.round(me.hp),mounted:me.mounted,sail:!!me.ship,hour:+hour.toFixed(2)};store()}
  let hour=9
  // ---------------------------------------------------------------- shapes
  const paint=(g,hex,vary=0)=>{g=g.index?g.toNonIndexed():g;const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){const k=1+(hash(Math.floor(i/6),n)-.5)*vary;a.set([c.r*k,c.g*k,c.b*k],i*3)}g.setAttribute('color',new T.BufferAttribute(a,3));for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k);return g}
  const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)))
  const box=(w,h,d,x,y,z,hex,ry=0,v=.1)=>paint(at(new T.BoxGeometry(w,h,d),x,y,z,0,ry),hex,v)
  const rod=(a,b,h,x,y,z,hex,n=10)=>paint(at(new T.CylinderGeometry(a,b,h,n),x,y,z),hex,.06)
  const shade=(hex,k)=>[16,8,0].reduce((s,b)=>s|Math.round(clamp((hex>>b&255)*k,0,255))<<b,0)
  function skin(nu,nv,f,colour,cover){
    const p=[],w=[],c=[],ix=[],k=new T.Color();for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...f(i/nu,j/nv));if(cover)w.push(...cover(i/nu,j/nv));k.set(colour(i/nu,j/nv));c.push(k.r,k.g,k.b)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;ix.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));if(cover)g.setAttribute('uvl',new T.Float32BufferAttribute(w,3));g.setIndex(ix);g.computeVertexNormals();return g.toNonIndexed()
  }
  const painted=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,envMapIntensity:.5}),grainOf={value:null}
  // Plaster, brick, timber and tile come from the shared surfaces.
  roamKit.dress(painted)
  const solidMesh=parts=>{const m=new T.Mesh(T.mergeGeometries(parts.map(g=>roamKit.wear(g))),painted);m.castShadow=m.receiveShadow=true;return m}
  // A tiled roof: two sagging slopes with upturned corners, ridge and eave tiles.
  function roof(p,x,y,z,w,d,h,hex,ry=0){
    const turn=g=>at(g,x,0,z,0,ry),row=7
    for(const s of [-1,1])p.push(turn(skin(row*2,7,(u,v)=>{const a=(u-.5)*w,k=Math.pow(1-v,1.45),lift=Math.pow(Math.abs(u-.5)*2,5)*.42*v*v;return [a*(1+.03*v),y+h*k+lift,s*v*d/2]},()=>hex,(u,v)=>[(u-.5)*w/1.28,-v*Math.hypot(d/2,h)/1.28,roamKit.TILE])))
    const add=g=>p.push(turn(g));add(box(w*1.0,.24,.26,0,y+h+.1,0,shade(hex,.62)));for(const s of [-1,1])add(at(box(.22,.5,.3,s*w*.5,y+h+.26,0,shade(hex,.55)),0,0,0))
    for(const s of [-1,1])for(const e of [-1,1]){const g=box(.12,.12,d*.52,0,0,0,0x5a2418);add(at(g,s*w*.47,y+h*.42,e*d*.25,e*Math.atan2(h*.92,d/2),0,0))}
    // Gable walls under the slopes
    for(const s of [-1,1]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([s*w*.42,y,-d*.4,s*w*.42,y,d*.4,s*w*.42,y+h*.9,0],3));g.computeVertexNormals();add(paint(g,0xcdbd9c))}
  }
  function house(p,x,z,w,d,h,o={}){
    const ry=o.ry||0,y=o.y||0,put=g=>p.push(at(g,x,0,z,0,ry)),wall=o.wall||0xd9c8a2,post=o.post||0x6b2f1c,b=o.base??.35
    put(box(w+.9,b+.6,d+.9,0,y+b/2-.3,0,0x9d978a));put(box(w,h,d,0,y+b+h/2,0,wall,0,.04))
    const n=Math.max(2,Math.round(w/1.9));for(let i=0;i<=n;i++)for(const s of [-1,1])put(rod(.11,.12,h,-w/2+i*w/n,y+b+h/2,s*(d/2+.05),post,8))
    for(const s of [-1,1]){put(box(w+.2,.2,.18,0,y+b+h-.12,s*(d/2+.05),post));put(box(w+.2,.12,.14,0,y+b+.5,s*(d/2+.05),post))}
    for(let i=0;i<n;i++){const c=-w/2+(i+.5)*w/n,door=i===Math.floor(n/2);put(box(w/n*.62,door?h*.78:h*.42,.07,c,y+b+(door?h*.39:h*.6),d/2+.04,door?0x3c1d12:0xe9d9ae,0,.02))
      if(!door)for(let k=-1;k<=1;k++)put(box(.045,h*.42,.05,c+k*w/n*.17,y+b+h*.6,d/2+.09,post));else put(box(.05,h*.78,.05,c,y+b+h*.39,d/2+.09,0x8a5a2a))}
    if(b>.3)for(let i=0;i<2;i++)put(box(1.8,b*(1-i*.45),.42,0,y+b*(1-i*.45)/2,d/2+.62+i*.4,0xaaa496))
    roof(p,x,y+b+h,z,w+1.7,d+2.1,o.rise||Math.min(1.9,d*.36),o.tile||0x4b4f52,ry)
  }
  // ---------------------------------------------------------------- towns
  const walls=[] // solid rectangles near the traveller: x0,z0,x1,z1
  // Still water in garden ponds.
  const pondMat=new T.MeshStandardMaterial({color:0x1f4a44,roughness:.08,metalness:.15,envMapIntensity:1.1,transparent:true,opacity:.93})
  function buildTown(c){
    const g=new T.Group(),p=[],S=c.half,stone=c.province.startsWith('양주(涼)')?0xb08a5c:0x8c887e,blocks=[],cap=c.tier>2
    const K=roamKit.lot(),half=Math.PI/2,solid=(x,z,w,d)=>blocks.push([x-w/2,z-d/2,x+w/2,z+d/2]),gap=3.6,len=S-gap
    for(const [ax,az,ry] of [[0,1,0],[0,-1,Math.PI],[1,0,half],[-1,0,-half]]){
      const x=ax*S,z=az*S,to=u=>[x+u*Math.cos(ry),z-u*Math.sin(ry)];K.put(cap?'gateGrand':'gate',x,0,z,ry)
      const a=4.85,b=S-2.4,n=Math.round((b-a)/3),L=(b-a)/n
      for(const s of [-1,1]){for(let i=0;i<n;i++){const [u,v]=to(s*(a+(i+.5)*L));K.put('wall',u,0,v,ry,L/3)}
        // Long walls carry bastions with watch houses.
        if(S>56)for(const k of S>80?[.36,.68]:[.52]){const [u,v]=to(s*S*k);K.put('tower',u,0,v,ry);solid(u,v,5.4,5.4)}
        const [u,v]=to(s*(gap+len/2));ax?solid(u,v,3.2,len):solid(u,v,len,3.2)
        const [q,e]=to(s*4.08);ax?solid(q,e,4.8,1.66):solid(q,e,1.66,4.8)}}
    for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){K.put('tower',a*S,0,b*S);solid(a*S,b*S,5.4,5.4)}
    const yd=roamAbroad.yard(),st={...(c.key?roamAbroad.styleOf(c):roamAbroad.styles.han),tile:cap?0x2f5d58:0x3f5560,stone},board=[[0,S+2.52,0],[0,-S-2.52,Math.PI],[S+2.52,0,half],[-S-2.52,0,-half]].map(([x,z,ry])=>({text:c.name,x,y:6.18,z,ry,w:1.7}))
    const plan=roamTown.build(c,{K,p,blocks,board,yd,st,paint,box,rod,at,solidMesh})
    p.push(...yd.p);blocks.push(...yd.blocks);Object.assign(c,{posts:plan.posts,cast:plan.cast,civic:plan.civic,street:plan.plan,facilities:plan.facilities});roamLand.setDecks('t'+c.i,c.x,c.z,S+20,yd.decks.map(d=>({...d,x:d.x+c.x,z:d.z+c.z,y:d.y+c.y})))
    const fine=new T.Group();g.add(fine);const unsign=roamAbroad.signs(fine,board),lit=roamAbroad.lights(fine,plan.fires),unhang=eastPalaces.hang(fine,plan.pics)
    fine.add(solidMesh(p));const water=plan.pools.map(([x,z,w,d])=>{const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-half),pondMat);m.position.set(x,.26,z);m.receiveShadow=true;fine.add(m);return m})
    roam3D.garden('t'+c.i,plan.trees.map(t=>[t[0]+c.x,t[1]+c.y,t[2]+c.z,...t.slice(3)]))
    const raised=K.raise(g,S);g.userData.near=(x,z,f,yaw)=>{fine.visible=!raised.near(x-c.x,z-c.z,f,yaw)}
    // Banners carry the ruler's name.
    const lord=c.key?c.key:typeof cityLord==='function'?cityLord(c.i):null,ours=c.key?roamAbroad.friendly(c):owned(c.i),cloth=document.createElement('canvas');cloth.width=64;cloth.height=112
    const q=cloth.getContext('2d');q.fillStyle=ours?'#2258a8':lord?'#a82a1e':'#8b8371';q.fillRect(0,0,64,112);q.strokeStyle='#e9c76a';q.lineWidth=5;q.strokeRect(3,3,58,106);q.fillStyle='#fff3d0';q.font='900 40px serif';q.textAlign='center';q.fillText(lord?lord[0]:'空',32,70)
    const tex=new T.CanvasTexture(cloth);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.8});g.userData.flags=[]
    for(const [x,z] of [[6.4,S+2.6],[-6.4,S+2.6],[6.4,-S-2.6],[-6.4,-S-2.6],[S+2.6,6.4],[-S-2.6,6.4]]){const pole=solidMesh([rod(.06,.08,7,0,3.5,0,0x5b351c,7),paint(at(new T.ConeGeometry(.13,.4,8),0,7.2,0),0xd6a43c)]);pole.position.set(x,0,z);const f=new T.Mesh(new T.PlaneGeometry(1.5,2.7,6,1).translate(.8,0,0),mat);f.position.set(x,5.4,z);f.castShadow=true;fine.add(pole,f);g.userData.flags.push(f)}
    g.position.set(c.x,c.y,c.z);c.solids=blocks;g.userData.reach=S;g.userData.blocks=blocks.map(([a,b,d,e])=>[a+c.x,b+c.z,d+c.x,e+c.z]);g.userData.release=()=>{roamLand.setDecks('t'+c.i);roam3D.garden('t'+c.i);raised.free();unsign();unhang();lit();g.traverse(o=>{if(!o.isInstancedMesh)o.geometry?.dispose()});tex.dispose();mat.dispose()}
    return g
  }
  const siteMesh=new Map()
  function lod(){for(const g of towns.values())g.userData.near?.(me.x,me.z,false,eye.yaw)}
  function keepTowns(){
    const far=roam3D.phone?420:620;let made=false
    for(const s of roamAbroad.sites()){const d=Math.hypot(s.x-me.x,s.z-me.z),g=siteMesh.get(s.id);if(!g&&d<far&&!made){showSite(s);made=true}else if(g&&d>far*1.3){roam3D.scene.remove(g);g.userData.release();siteMesh.delete(s.id)}}
    let first=null,least=far;for(const c of roamLand.cities){const away=roamWar.gone(c.i),d=away?1e9:Math.max(0,Math.hypot(c.x-me.x,c.z-me.z)-c.half),g=towns.get(c.i);if(!g&&d<least){least=d;first=c}else if(g&&d>far*1.3){roam3D.scene.remove(g);g.userData.release();towns.delete(c.i)}}
    if(first&&(!made||least<60)){const n=first.key&&!roamAbroad.tiled(first)?roamAbroad.town(first):buildTown(first);towns.set(first.i,n);roam3D.scene.add(n)}
    lod()
    walls.length=0;for(const g of [...towns.values(),...siteMesh.values()])if(Math.max(Math.abs(g.position.x-me.x),Math.abs(g.position.z-me.z))<(g.userData.reach||60)+60)for(const w of [...g.userData.blocks,...(g.userData.gates||[])])if(w[0]<me.x+62&&w[2]>me.x-62&&w[1]<me.z+62&&w[3]>me.z-62)walls.push(w)
  }
  function showSite(s){if(typeof s==='string')s=roamAbroad.sites().find(q=>q.id===s);if(!s||siteMesh.has(s.id))return;const g=s.make();siteMesh.set(s.id,g);roam3D.scene.add(g)}
  function blockedMove(o,nx,nz,r){
    for(const w of walls){if(nx>w[0]-r&&nx<w[2]+r&&nz>w[1]-r&&nz<w[3]+r){const a=nx-(w[0]-r),b=w[2]+r-nx,c=nz-(w[1]-r),d=w[3]+r-nz,m=Math.min(a,b,c,d);if(m===a)nx=w[0]-r;else if(m===b)nx=w[2]+r;else if(m===c)nz=w[1]-r;else nz=w[3]+r}}
    for(const [x,z,q] of roam3D.solid){const dx=nx-x,dz=nz-z,l=Math.hypot(dx,dz),k=q+r;if(l<k&&l>.001){nx=x+dx/l*k;nz=z+dz/l*k}}
    return [nx,nz]
  }
  // ---------------------------------------------------------------- beasts
  const kinds={
    wolf:{name:'늑대',hp:34,hit:7,pace:6.6,size:1,coat:0x6f6a60,belly:0xa59c8a,sight:20,gold:18,pack:[2,4],loot:'가죽'},
    tiger:{name:'호랑이',hp:95,hit:16,pace:8.2,size:1.5,coat:0xc7772c,belly:0xefe3cb,stripe:0x1f1712,sight:24,gold:80,pack:[1,1],loot:'호피'},
    polar:{name:'흰곰',hp:170,hit:21,pace:5.9,size:1.95,coat:0xe6e2d4,belly:0xf4f1e6,sight:17,gold:140,pack:[1,1],loot:'흰곰 가죽'},
    bear:{name:'곰',hp:130,hit:18,pace:5.6,size:1.75,coat:0x43301f,belly:0x5d452e,sight:15,gold:90,pack:[1,1],loot:'웅담'},
    boar:{name:'멧돼지',hp:58,hit:12,pace:7,size:1.1,coat:0x4a3a2c,belly:0x64503c,sight:14,gold:32,pack:[1,3],loot:'고기'},
    chief:{name:'이리왕',hp:260,hit:20,pace:7.6,size:1.9,coat:0xd8dbe0,belly:0xffffff,sight:28,gold:400,pack:[1,1],loot:'왕의 송곳니',boss:true},
    fox:{name:'구미호',hp:420,hit:18,pace:8.4,size:1.7,coat:0xf0e6da,belly:0xffffff,tip:0xc8452a,tails:9,eyes:0xff3a2a,sight:32,gold:700,pack:[1,1],loot:'여우 구슬',boss:true,spell:{n:3,r:2.3,hit:20,every:4.6,c:0x5aa8ff}},
    glutton:{name:'도철',hp:560,hit:26,pace:6.8,size:2.3,coat:0x3b2a33,belly:0x6d3a2c,horns:true,eyes:0xffc02a,sight:30,gold:800,pack:[1,1],loot:'도철의 뿔',boss:true,spell:{n:1,r:5.2,hit:30,every:5.4,c:0xff5a1e,self:true}},
    yaksha:{name:'야차',hp:480,hit:24,pace:6.2,size:1.55,man:27,sight:30,gold:750,pack:[1,1],loot:'야차의 가면',boss:true,spell:{n:4,r:1.9,hit:18,every:5,c:0xb04aff}},
    turban:{name:'황건 잔당',hp:52,hit:9,pace:4.7,size:1,man:18,sight:20,gold:30,loot:'누런 두건'},
    robber:{name:'산적',hp:60,hit:10,pace:4.6,size:1,man:29,sight:20,gold:34,loot:'산적의 도끼'},
    pirate:{name:'수적',hp:54,hit:10,pace:5,size:1,man:17,sight:20,gold:34,loot:'갈고리'},
    raider:{name:'마적',hp:66,hit:11,pace:8,size:1,man:26,ride:true,sight:26,gold:40,loot:'말갈기 술'},
    general:{name:'적장',hp:300,hit:14,pace:5.4,size:1.08,man:21,sight:30,gold:120,loot:'장수의 투구'},
    captain:{name:'도적 두목',hp:210,hit:17,pace:5.2,size:1.12,man:2,sight:22,gold:160,loot:'두목의 인장'}
  }
  const pelt=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.35})
  // Hair: short streaks along the body, in the coat's own space so they never swim.
  pelt.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vCoat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCoat=position;')
    s.fragmentShader='varying vec3 vCoat;float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat fur=n3(vCoat*vec3(120.,120.,26.))*.6+n3(vCoat*vec3(48.,48.,11.)+7.)*.4;diffuseColor.rgb*=.55+fur*.9;')
  }
  // One body lofted from chest to rump, with a separate head, tail and jointed legs.
  function makeBeast(kind){
    const k=kinds[kind],g=new T.Group(),bear=kind==='bear'||kind==='polar',boar=kind==='boar',cat=kind==='tiger'
    const furry=(u,v,y)=>{const s=k.stripe&&Math.sin(u*46+Math.sin(v*TAU*2)*1.4)>.52&&v>.05&&v<.95?1:0,b=ease(-.25,-.75,y),c=s&&b<.6?k.stripe:b>.5?k.belly:k.coat;return shade(c,.96+(y>.6?-.14:0))}
    const loft=(rings,n,colour)=>{ // rings: x along spine z, y, half width, half height
      const R=rings.length-1;return skin(R*7,n*2,(u,v)=>{const q=u*R,i=Math.min(R-1,Math.floor(q)),f=q-i,t=f*f*(3-2*f),a=v*TAU,w=j=>lerp(rings[i][j],rings[i+1][j],t),c=Math.cos(a),s=Math.sin(a),ruff=(hash(Math.floor(u*60),Math.floor((v%1)*30))-.5)*.004;return [s*(w(2)+ruff),w(1)+c*(w(3)+ruff),w(0)]},(u,v)=>colour(u,v,Math.cos(v*TAU)))}
    const deep=bear?1.35:boar?1.25:1,body=loft([[-.56,.62,.02,.02],[-.52,.64,.10,.12],[-.36,.66,.155*deep,.17*deep],[-.08,.66,.14*deep,.155*deep],[.20,.66,.175*deep,.215*deep],[.40,.72,.13*deep,.17*deep],[.52,.80,.105*deep,.125*deep]],18,furry)
    const torso=new T.Mesh(body,pelt),head=new T.Group(),snout=boar?.34:bear?.25:cat?.20:.29
    const skull=[loft([[-.10,0,.10,.11],[.02,.03,.125*(cat||bear?1.15:1),.125],[.12,.02,.10,.095],[.12+snout*.5,-.025,.055*(boar?1.3:1),.055],[.12+snout,-.035,.042*(boar?1.5:1),.036],[.14+snout,-.035,.005,.005]],14,(u,v,y)=>u>.93?0x15110f:furry(u*.5,v,y))]
    if(k.horns)for(const s of [-1,1])skull.push(paint(at(new T.ConeGeometry(.045,.34,9),s*.15,.20,-.02,-.5,0,-s*.75),0xd9c9a4),paint(at(new T.ConeGeometry(.022,.13,7),s*.05,-.09,snout+.05,2.7,0,s*.2),0xeee6d2))
    for(const s of [-1,1]){skull.push(paint(at(new T.ConeGeometry(cat||bear?.05:.046,cat||bear?.07:.14,8),s*.075,cat||bear?.135:.155,-.01,-.1,0,-s*.18),shade(k.coat,.75)),paint(at(new T.SphereGeometry(.017,8,6),s*.072,.055,.105),0xe8b530),paint(at(new T.SphereGeometry(.009,6,5),s*.078,.056,.117),0x0b0908));if(boar)skull.push(paint(at(new T.ConeGeometry(.013,.11,6),s*.06,-.02,.40,.3,0,s*.4),0xeee6d2))}
    head.add(new T.Mesh(T.mergeGeometries(skull),pelt));const jaw=new T.Mesh(T.mergeGeometries([loft([[0,0,.045,.018],[snout*.6,0,.038,.016],[snout*.95,.004,.02,.01]],8,()=>shade(k.belly,.8)),...[-1,1].map(s=>paint(at(new T.ConeGeometry(.007,.035,5),s*.024,.028,snout*.82),0xf5efe0))]),pelt);jaw.position.set(0,-.065,.09);head.add(jaw);head.position.set(0,.86,.55);if(k.eyes)for(const s of [-1,1]){const e=new T.Mesh(new T.SphereGeometry(.024,8,6),new T.MeshBasicMaterial({color:k.eyes}));e.position.set(s*.074,.057,.108);head.add(e)}
    const legs=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([s,f])=>{
      const hip=new T.Group(),knee=new T.Group(),w=bear?1.5:cat?1.25:1,limb=(a,b,l,hex)=>paint(at(new T.CylinderGeometry(a,b,l,14),0,-l/2,0),hex)
      hip.position.set(s*.10*deep,.60,f>0?.27:-.36);hip.add(new T.Mesh(T.mergeGeometries([paint(at(new T.SphereGeometry(.10*w,16,12),-s*.022,-.005,0,0,0,0,.62,1.5,f>0?1.05:1.35),k.coat),at(limb(.066*w,.046*w,.33,k.coat),0,0,0),paint(at(new T.SphereGeometry(.047*w,10,8),0,-.31,0),k.coat)]),pelt));knee.position.y=-.30
      knee.add(new T.Mesh(T.mergeGeometries([limb(.045*w,.032*w,.27,shade(k.coat,.88)),paint(at(new T.SphereGeometry(.042*w,9,7),0,-.275,.025,0,0,0,1,.6,1.4),shade(k.coat,.6))]),pelt));hip.add(knee);g.add(hip);return {hip,knee,s,f}})
    const tail=new T.Group(),tl=boar||bear?.14:.46;tail.add(new T.Mesh(loft([[0,0,.03,.03],[-tl*.5,-.02,cat?.03:.06,cat?.03:.06],[-tl,0,.008,.008]],8,furry),pelt));tail.position.set(0,.68,-.52);if(k.tails){tail.clear();for(let i=0;i<k.tails;i++){const a=(i/(k.tails-1)-.5)*2.5,t=new T.Mesh(loft([[0,0,.03,.03],[-.22,.05,.065,.065],[-.52,.20,.085,.085],[-.78,.44,.05,.05],[-.90,.60,.006,.006]],10,(u,v,y)=>u>.72?k.tip:furry(.5,v,-1)),pelt);t.rotation.set(.55-Math.abs(a)*.28,a*.62,0);tail.add(t)}}
    g.add(torso,head,tail);g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.scale.setScalar(k.size*1.12)
    g.userData={torso,head,jaw,legs,tail};return g
  }
  function moveBeast(b,dt){
    if(b.rig){pose(b.rig,b.x,b.y+(b.lift||0),b.z,b.face,b.v,dt,b.lift>.2||b.stun>.9?-.3:0);return}
    const u=b.mesh.userData,run=clamp(b.v/4),q=b.phase,len=1.5*b.kind.size+b.v*.18;b.phase+=dt*b.v/len
    const gait=b.v>3.4
    for(const l of u.legs){const o=gait?(l.f>0?0:.5)+(l.s>0?.09:0):(l.s*l.f>0?0:.5),a=Math.sin((q+o)*TAU),lift=Math.max(0,Math.cos((q+o)*TAU));l.hip.rotation.x=-a*(.28+.42*run)*clamp(b.v*2)+(b.lunge>0?-.7*l.f*b.lunge:0);l.knee.rotation.x=(l.f>0?-1:1)*(.10+lift*(.5+.5*run)*clamp(b.v*2))*(l.f>0?1:.9)}
    const flex=gait?Math.sin(q*TAU):0;u.torso.rotation.x=flex*.07;u.torso.position.y=Math.abs(Math.sin(q*TAU))*.05*run;u.head.rotation.x=-flex*.1+(b.mode==='stalk'?.32:0)+(b.lunge>0?-.35:0)+Math.sin(clock*1.3+b.seed)*.05;u.head.rotation.y=Math.sin(clock*.7+b.seed*3)*(b.mode==='roam'?.35:.05);u.jaw.rotation.x=b.lunge>0||b.mode==='stalk'?.35+.15*Math.sin(clock*14):.05;u.tail.rotation.set(.35-run*.35,Math.sin(clock*2.4+b.seed)*.3,0)
  }
  const inCity=(x,z,m=8)=>roamLand.cities.some(c=>Math.abs(c.x-x)<c.half+m&&Math.abs(c.z-z)<c.half+m)||roamLand.harbours.some(h=>Math.hypot(h.x-x,h.z-z)<46+m)
  function spawn(){
    if(me.ship)return
    if(roamWar.on){beasts=beasts.filter(b=>{if(!b.gone&&b.lair==='war')return true;freeBeast(b);return false});return}
    // Lairs lie on a fixed grid, so the same valley always holds the same danger.
    const S=110,i0=Math.floor(me.x/S),j0=Math.floor(me.z/S),day=Math.floor(clock/420)
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const a=i0+i,b=j0+j,key=a+','+b;if(beasts.some(q=>q.lair===key)||(cleared_.get(key)??-1e9)>clock-240)continue
      if(hash(a*13+5,b*17)>.62)continue
      const x=(a+.2+.6*hash(a,b*3))*S,z=(b+.2+.6*hash(a*7,b))*S,d=Math.hypot(x-me.x,z-me.z);if(d<34||d>120||inCity(x,z,16)||roamLand.floor(x,z)<1.6)continue
      const zone=roamLand.biome(x,z);if(zone==='ice'&&z>0)continue;const r=hash(a*3+day,b*11),boss=hash(a*41,b*23)<.045,kind=boss?(mode==='history'||hash(a,b)<.3?'chief':{wei:'fox',wu:'fox',shu:'glutton',jungle:'glutton',steppe:'yaksha',desert:'yaksha',taiga:'chief',ice:'polar'}[zone]):{ice:'polar',taiga:r<.6?'wolf':'bear',wei:r<.6?'wolf':'boar',shu:r<.35?'tiger':r<.6?'bear':'boar',wu:r<.6?'boar':'wolf',jungle:r<.55?'tiger':'boar',steppe:'wolf',desert:'wolf'}[zone],k=kinds[kind];if(!boss&&zone!=='ice'&&hash(a*29,b*37)<.3){addCamp(x,z,key);continue}
      const n=k.pack[0]+Math.floor(hash(b,a*5)*(k.pack[1]-k.pack[0]+1));for(let q=0;q<n;q++)addBeast(kind,x+Math.cos(q*2.4)*3*q**.5,z+Math.sin(q*2.4)*3*q**.5,key)
    }
    beasts=beasts.filter(b=>{const d=Math.hypot(b.x-me.x,b.z-me.z);if(d<170&&!b.gone)return true;freeBeast(b);return false})
    camps=camps.filter(c=>{if(Math.hypot(c.x-me.x,c.z-me.z)<230)return true;roam3D.scene.remove(c.mesh);c.mesh.traverse(o=>o.geometry?.dispose());return false})
  }
  function freeBeast(b){roam3D.scene.remove(b.mesh);if(b.rig)b.mesh.userData.release();else b.mesh.traverse(o=>o.geometry?.dispose())}
  // A robbers' camp: tents round a fire, stolen goods in the middle.
  let camps=[]
  function addCamp(x,z,key){
    const zone=roamLand.biome(x,z),kind={wei:'turban',shu:'robber',wu:'pirate',jungle:'robber',steppe:'raider',desert:'raider',taiga:'robber'}[zone],n=3+Math.floor(hash(x|0,z|0)*2)+(roam3D.phone?0:1)
    if(!camps.some(c=>c.key===key&&Math.hypot(c.x-x,c.z-z)<5)){
      const p=[],y0=roamLand.floor(x,z),h=(u,v)=>roamLand.floor(x+u,z+v)-y0
      for(let i=0;i<3;i++){const a=i*2.1+.6,u=Math.cos(a)*6.4,v=Math.sin(a)*6.4,g=skin(12,4,(s,t)=>{const w=s*TAU,r=2.1*(1-t*.96);return [Math.cos(w)*r*(1+.06*Math.cos(w*6)),t*2.7-.25,Math.sin(w)*r*(1+.06*Math.cos(w*6))]},(s,t)=>shade(i%2?0xa58a5c:0x8a6a48,(s*12%1<.5?1:.86)*(1-.2*t)));p.push(at(g,u,h(u,v),v));p.push(at(box(.8,1.25,.08,0,.5,1.62,0x241710,0),u,h(u,v),v,0,-a-Math.PI/2));p.push(rod(.05,.05,.7,u,h(u,v)+2.7,v,0x4c2f1a,6))}
      for(let i=0;i<9;i++){const a=i/9*TAU;p.push(paint(at(new T.IcosahedronGeometry(.2,1),Math.cos(a)*.8,.05,Math.sin(a)*.8),0x77736b,.2))}for(let i=0;i<4;i++)p.push(at(rod(.07,.09,1.3,0,0,0,0x3a2415,7),0,.22,0,1.25,i*.8,0))
      for(const [u,v] of [[2.6,-1.6],[3.2,-1.1],[2.9,-2.3]])p.push(at(paint(new T.SphereGeometry(.42,10,8),0xb09a6a,.1),u,h(u,v)+.28,v,0,0,0,1,.8,1))
      const g=new T.Group();g.add(solidMesh(p));const fire=new T.Group();for(let i=0;i<5;i++){const f=new T.Mesh(new T.ConeGeometry(.16+i%2*.1,.7+i*.12,7),new T.MeshBasicMaterial({color:[0xffd25a,0xff8a2a,0xff5a1a][i%3],transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false,fog:false}));f.position.set(Math.cos(i*2.4)*.17,.45,Math.sin(i*2.4)*.17);fire.add(f)}
      g.add(fire);g.position.set(x,y0,z);roam3D.scene.add(g);camps.push({x,z,key,mesh:g,fire})
      const id='camp.'+Math.round(x)+'.'+Math.round(z);if(!state.roam.opened?.includes(id)&&!chests.some(c=>c.key===id))addChest(x-2.6,z+1.4,id,hash(z|0,x|0)<.3)
    }
    for(let i=0;i<n;i++)addBeast(kind,x+Math.cos(i*TAU/n)*3.1,z+Math.sin(i*TAU/n)*3.1,key);addBeast('captain',x+.4,z-2,key)
  }
  // Marked ground: the glow fills, then it strikes. Step out or roll through.
  let dangers=[]
  function mark(x,z,s,wait){const g=skin(30,5,(u,v)=>{const a=u*TAU,q=s.r*v;return [Math.cos(a)*q,roamLand.floor(x+Math.cos(a)*q,z+Math.sin(a)*q)+.12,Math.sin(a)*q]},(u,v)=>shade(s.c,v>.85?1:.32)),m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(x,0,z);roam3D.scene.add(m);dangers.push({x,z,s,m,t:-wait})}
  function menace(dt){
    dangers=dangers.filter(d=>{d.t+=dt;d.m.material.opacity=d.t<0?0:.25+.6*Math.min(1,d.t);if(d.t<1.05)return true
      burst(d.x,roamLand.floor(d.x,d.z)+.4,d.z,30);for(let i=0;i<14;i++){const a=i/14*TAU;burst(d.x+Math.cos(a)*d.s.r*.7,roamLand.floor(d.x,d.z)+.3,d.z+Math.sin(a)*d.s.r*.7,2)}
      if(Math.hypot(d.x-me.x,d.z-me.z)<d.s.r+.2&&me.roll<=.05)hurtMe(d.s.hit);else shake=Math.max(shake,.12);roam3D.scene.remove(d.m);d.m.geometry.dispose();d.m.material.dispose();return false})
    for(const c of camps)c.fire.children.forEach((f,i)=>{f.scale.y=.8+.35*Math.sin(clock*9+i*2);f.rotation.y=clock*2+i})
  }
  function raise(q){if(q.type==='camp')addCamp(q.x,q.z,'quest');else for(let i=0;i<q.left;i++)addBeast(q.kind,q.x+Math.cos(i*2.4)*3*i**.5,q.z+Math.sin(i*2.4)*3*i**.5,'quest')}
  const cleared_=new Map()
  function addBeast(kind,x,z,lair){const k=kinds[kind],rig=k.man!==undefined?roamFolk.rigOf(k.man,!!k.ride,true):null,mesh=rig?rig.root:makeBeast(kind);if(rig)rig.root.scale.multiplyScalar(k.size);const b={rig,spell:2.5,kind:k,id:kind,mesh,x,z,y:roamLand.floor(x,z),face:hash(x,z)*TAU,v:0,hp:k.hp,phase:Math.random(),seed:Math.random()*9,mode:'roam',home:[x,z],goal:[x,z],wait:Math.random()*3,cool:1,lunge:0,stun:0,lair};mesh.position.set(x,b.y,z);roam3D.scene.add(mesh);beasts.push(b);return b}
  function think(b,dt){
    const k=b.kind,dx=me.x-b.x,dz=me.z-b.z,d=Math.hypot(dx,dz),reach=(1.15*k.size+(me.mounted?.9:.35))
    if(b.lift>0||b.vy>0){b.lift=(b.lift||0)+b.vy*dt;b.vy-=17*dt;if(b.lift<=0){b.lift=0;b.vy=0}}
    if(b.dead){b.dead+=dt;b.mesh.rotation.z=lerp(b.mesh.rotation.z,1.5,Math.min(1,dt*7));b.mesh.position.y=b.y+(b.lift||0)-Math.max(0,b.dead-2.2)*.7;if(b.dead>3.6)b.gone=true;return}
    if(b.rig)roamFolk.wear(b,d)
    if(k.spell&&b.mode==='stalk'&&(b.spell-=dt)<0&&d<18){const s=k.spell;b.spell=s.every;b.cool=Math.max(b.cool,1.2);if(b.rig)b.rig.el.act={kind:'raise',at:performance.now(),time:1100};if(s.self)mark(b.x+dx/d*2.2,b.z+dz/d*2.2,s,0);else for(let i=0;i<s.n;i++){const a=Math.random()*TAU,r=i?1.6+Math.random()*3:0;mark(me.x+Math.sin(me.face)*me.v*.7+Math.cos(a)*r,me.z+Math.cos(me.face)*me.v*.7+Math.sin(a)*r,s,i*.38)}}
    b.cool-=dt;b.stun=Math.max(0,b.stun-dt);b.lunge=Math.max(0,b.lunge-dt*2.2)
    let want=0,aim=b.face
    const war=b.lair==='war',safe=me.hp<=0||!war&&inCity(me.x,me.z,2)
    if(b.mode==='roam'){if((b.wait-=dt)<0){b.wait=3+Math.random()*5;const a=Math.random()*TAU,r=Math.random()*14;b.goal=[b.home[0]+Math.cos(a)*r,b.home[1]+Math.sin(a)*r]}const gx=b.goal[0]-b.x,gz=b.goal[1]-b.z,g=Math.hypot(gx,gz);if(g>1.2){aim=Math.atan2(gx,gz);want=1.4}if(!safe&&d<k.sight*(me.v<2&&!me.mounted?.7:1)){b.mode='stalk';b.cool=.6+Math.random();for(const o of beasts)if(o.lair===b.lair&&o.mode==='roam')o.mode='stalk'}}
    else{aim=Math.atan2(dx,dz)
      if(safe||d>k.sight*2.3||!war&&Math.hypot(b.x-b.home[0],b.z-b.home[1])>90)b.mode='roam'
      else if(d>reach+4)want=k.pace*(d>11?1.12:.9)
      else if(b.cool<=0&&!b.stun){if(d<reach+.4){b.lunge=1;if(b.rig)b.rig.el.act={kind:['slash','thrust','sweep'][Math.random()*3|0],at:performance.now(),time:b.lair==='war'?860:560};b.cool=1.5+Math.random()*1.1;b.bite=b.rig&&(b.kind.boss||b.lair==='war'||b.id==='captain')?.52:.22;if(b.bite>.3)alarm(b)}else want=k.pace*1.15}
      else{// circle and wait for an opening
        const s=b.seed>4.5?1:-1;want=2.2;aim+=s*(d<reach+1.2?2.2:1.35)}}
    if(b.bite>0&&(b.bite-=dt)<=0&&d<reach+.75&&me.roll<=.1)hurtMe(k.hit*(.85+Math.random()*.3),b)
    if(b.stun)want=0
    b.v+=(want-b.v)*Math.min(1,dt*5);if(b.lunge>.55&&!b.rig&&b.mode!=='roam')b.v=Math.max(b.v,k.pace*.8)
    b.face=toward(b.face,aim,dt*(b.lunge>0?9:4.6))
    let nx=b.x+Math.sin(b.face)*b.v*dt+(b.push?.[0]||0)*dt,nz=b.z+Math.cos(b.face)*b.v*dt+(b.push?.[1]||0)*dt;if(b.push){b.push[0]*=1-dt*7;b.push[1]*=1-dt*7}
    for(const o of beasts)if(o!==b&&!o.dead){const ex=nx-o.x,ez=nz-o.z,l=Math.hypot(ex,ez),m=.62*(k.size+o.kind.size);if(l<m&&l>.01){nx+=ex/l*(m-l)*.5;nz+=ez/l*(m-l)*.5}}
    ;[nx,nz]=blockedMove(b,nx,nz,.4*k.size);const h=roamLand.floor(nx,nz);if(h>.35){b.x=nx;b.z=nz;b.y+=(h-b.y)*Math.min(1,dt*14)}
    if(b.rig){moveBeast(b,dt);return}
    const f=roamLand.floor(b.x+Math.sin(b.face)*.6,b.z+Math.cos(b.face)*.6);b.mesh.position.set(b.x,b.y+(b.lift||0)+(b.lunge>.4?Math.sin((1-b.lunge)*Math.PI/.6)*.35:0),b.z);b.mesh.rotation.set(-Math.atan2(f-b.y,.6)*.8-(b.lunge>0?.25*b.lunge:0),b.face,0,'YXZ');moveBeast(b,dt)
  }
  // ---------------------------------------------------------------- fighting
  const power=()=>{const h=heroes[lead],r=relics[h.relic];return Math.round(9+h.force*.16+(state.levels?.[lead]||1)*1.2)}
  let chargeAt=-9,blow=null,combo=0,comboAt=-9
  function beastState(){const b=nearest(5);return b?b.lift>.35?'air':b.stun>.7?'stun':null:null}
  // Meeting an officer's blow at the last moment turns it back on them.
  function parry(){const b=beasts.find(b=>!b.dead&&b.bite>0&&b.kind.man!==undefined&&Math.hypot(b.x-me.x,b.z-me.z)<4.6);if(!b)return false;b.bite=0;b.lunge=0;b.stun=2;me.safe=.8;me.face=Math.atan2(b.x-me.x,b.z-me.z);tempo=.3;tempoAt=.42;wave(b.x,b.z,4,0xfff0b0);hint('반격!');tone_(1200);wound(b,Math.round(power()*2.6),me.x,me.z);b.stun=2;me.rage=Math.min(100,me.rage+25);begin_('parry');roamAction.play('clang');roamAction.hit(b.x-Math.sin(me.face)*.7,b.y+1.3,b.z-Math.cos(me.face)*.7,-Math.sin(me.face),-Math.cos(me.face),true);roamAction.punch(9,.05);return true}
  function finisher(){const b=beasts.find(b=>!b.dead&&(b.kind.man!==undefined||b.kind.boss)&&b.hp<b.kind.hp*.24&&Math.hypot(b.x-me.x,b.z-me.z)<4.4);return b&&{text:'마무리 일격',go:()=>{if(b.dead)return;me.face=Math.atan2(b.x-me.x,b.z-me.z);eye.yaw=me.face+.8;eye.close=1;me.safe=1.4;tempo=.2;tempoAt=.8;begin_(me.mounted?'n1':'launch',{},true);blow.t=blow.time*.27;roamAction.slam(b.x,b.z,3.2);for(let i=0;i<3;i++)roamAction.hit(b.x,b.y+1+i*.25,b.z,Math.sin(me.face+i-1),Math.cos(me.face+i-1),true);roamAction.play('heavy');roamAction.play('boom');roamAction.punch(12,.06);shake=.6;number(b,Math.round(b.hp),true);b.vy=6;b.hp=0;slay(b);roamWar.strikeNear(me.x,me.z,6,power()*2);me.rage=Math.min(100,me.rage+20)}}}
  let tempo=1,tempoAt=0,waves=[]
  function wave(x,z,r,c){const g=skin(40,2,(u,v)=>{const a=u*TAU,q=.72+.28*v;return [Math.cos(a)*q,.0,Math.sin(a)*q]},(u,v)=>v>.4?c:shade(c,.3)),m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(x,roamLand.floor(x,z)+.35,z);roam3D.scene.add(m);waves.push({m,t:0,r})}
  // One move from the book: its blows fall as the blade passes.
  let queue=null,art=null,count=0
  function begin_(name,o={},dry){
    const M=roamAction.moves[name],rate=o.rate||1,rig=me.mounted?rider:foot,base=me.mounted?3.7:3.05
    blow={move:name,t:0,time:M.time/rate,hits:dry?[]:M.hits.map(h=>({kind:'slash',mult:1,push:1,...h,at:h.t*M.time/rate,reach:base+(h.reach||0)+(o.reach||0),arc:o.special||me.mounted?TAU:h.arc,...(o.special?{special:true,launch:Math.max(h.launch||0,o.launch||1.8),mult:(h.mult||1)*(o.mult||1),stun:0,charge:false}:{}),...(o.launch&&!o.special?{launch:o.launch}:{}),slam:(h.slam||0)*(o.special?1.5:1),name})),go:me.mounted?null:M.go,special:o.special}
    blow.free=blow.hits.length?blow.hits.at(-1).at+(o.special?.05:.10):blow.time*.6;rig.el.act={move:name,blow};if(!dry)roamAction.play('swing');return blow
  }
  function special(){
    if(me.rage<100)return hint('기력이 아직 부족합니다');me.rage=0;queue=null;const n=roamAction.style(me.mounted?rider:foot);me.safe=9;roamWar.strikeNear(me.x,me.z,4.6,power()*.6);begin_('roar',{},true);blow.special=true;tempo=.05;tempoAt=.95;roamAction.play('charge');shout();root.classList.add('cutting');roamAction.shade(.55)
    roamAction.close(.95,()=>{root.classList.remove('cutting');art={list:[...(me.mounted?roamAction.mountedArt:roamAction.arts[n]),'hold'],n:0,ko:roamWar.data?.ko||0,face:me.face};blow=null;roamAction.shade(1);roamAction.punch(14);roamAction.slam(me.x,me.z,3.4);roamAction.erupt(me.x,me.z,4,roamAction.phone?8:14);roamWar.pull(me.x,me.z,17);flash_(.55);roamAction.play('boom')})
  }
  // The great art: move after move without a pause, and the last one breaks the ground.
  function perform(){
    const name=art.list[art.n++],hold=name==='hold',last=art.n===art.list.length-1
    if(!name){const n=(roamWar.data?.ko||0)-art.ko;art=null;root.classList.remove('blazing');me.safe=.8;roamAction.cutaway();roamAction.shade(0);eye.yaw=me.face;eye.auto=0;if(n>4)banner(n+'명 섬멸!',unique[lead]?.[0]||classes[heroes[lead].role].skill);return}
    roamAction.shoot(art.n-1,me.face,hold?'hold':last?'leap':'')
    if(hold){begin_('hold',{special:true,reach:1.5,launch:5});roamAction.summon(me.x+Math.sin(me.face)*1.7,me.z+Math.cos(me.face)*1.7,me.face);roamAction.erupt(me.x,me.z,4.5,roamAction.phone?8:14);roamAction.play('boom');flash_(.9);stamp();return}
    if(art.n%2===0)roamWar.pull(me.x,me.z,14)
    root.classList.add('blazing')
    const n=nearest(9)||roamWar.seek(me.x,me.z,8);if(n&&Math.hypot(input.x,input.y)<.2)me.face=Math.atan2(n.x-me.x,n.z-me.z)
    begin_(name,{special:true,reach:last?5.6:2.1,mult:last?2.3:1.05,launch:last?8.5:2.2,rate:last?.92:1.18});blow.last=last;if(last){blow.free=blow.hits[0].at+.07;roamAction.play('charge')}
  }
  function flash_(a){const e=root.querySelector('.roamFlash');e.getAnimations().forEach(x=>x.cancel());e.animate([{opacity:a},{opacity:0}],{duration:380,easing:'ease-out'})}
  // The name of the art, struck on the screen like a seal.
  function stamp(){const e=root.querySelector('.roamStamp');e.textContent=unique[lead]?.[0]||classes[heroes[lead].role].skill;e.style.setProperty('--glow','rgb('+roamAction.tint.map(v=>Math.round(v*255))+')');e.getAnimations().forEach(x=>x.cancel());e.animate([{opacity:0,transform:'scale(3.4) rotate(-9deg)'},{opacity:1,transform:'scale(1) rotate(-4deg)',offset:.11,easing:'linear'},{opacity:1,transform:'scale(1.07) rotate(-4deg)',offset:.78},{opacity:0,transform:'scale(1.25) rotate(-4deg)'}],{duration:1700,easing:'cubic-bezier(.2,.8,.2,1)'})}
  function jump(){if(me.ship||me.mounted||me.hp<=0||busy||me.roll>0||me.lift>0||art||roamFolk.talking||blow&&blow.t<blow.free)return;blow=null;me.hop=5.9;me.lift=.01;foot.el.act={move:'jump',at:clock,time:.9};roamAction.dust(me.x,me.z,5,.6,.4);roamAction.play('swing')}
  function strike(kind,mode){
    if(me.ship||art||roamAction.cut)return
    if(kind!=='special'&&me.hp>0&&!busy&&parry())return
    if(me.hp<=0||busy)return;if(kind==='special')return special()
    // A press made a little early is kept, and answered the moment the body is free.
    if(me.roll>.1||blow&&blow.t<blow.free){queue={kind,mode,at:clock};return}
    queue=null;const live=clock<comboAt,st=roamWar.state(me.x,me.z,5)||beastState(),m=me.mounted;if(!live)count=0
    const n=nearest(8)||roamWar.seek(me.x,me.z,6);if(n&&!(roamWar.on&&Math.hypot(input.x,input.y)>.2))me.face=Math.atan2(n.x-me.x,n.z-me.z);else if(Math.hypot(input.x,input.y)>.2)me.face=eye.yaw+Math.atan2(-input.x,input.y)
    if(kind==='charge'){
      const name=mode||(me.lift>.3?'down':st==='air'?'down':st==='down'?'stun':roamAction.charges[Math.min(count,5)]);begin_(m?{launch:'n1',stun:'n4',down:'n5'}[name]||'n4':name,m?{reach:.8,launch:{launch:7.5,down:4.5}[name]||2}:{});if(m)for(const h of blow.hits){h.charge=true;h.mult*=1.5;if(name==='stun')h.stun=2.2}count=0;comboAt=clock
    }else{
      const list=m?['n1','n2']:roamAction.chain[roamAction.style(foot)];let name=list[count%list.length],o={rate:roamWar.on?1.08:1}
      if(!m&&(me.lift>.3||st==='air')){name=count%2?'air2':'air1';me.hop=Math.max(me.hop||0,3);me.lift=Math.max(me.lift||0,.01)}else if(st==='down'&&!m)name='n5';else if(st==='stun'&&!m)name=count%2?'flurry':'n2'
      begin_(name,o);count=(count+1)%list.length;comboAt=clock+blow.time+.45
    }
  }
  const nearest=r=>{let best=null,b=r;for(const e of beasts){if(e.dead)continue;const d=Math.hypot(e.x-me.x,e.z-me.z);if(d<b){b=d;best=e}}return best}
  function land(){
    if(blow.slam&&!me.mounted||blow.slam&&blow.special){const q=blow.name==='stun'?.5:1.7;roamAction.slam(me.x+Math.sin(me.face)*q,me.z+Math.cos(me.face)*q,blow.slam);shake=Math.max(shake,.12*blow.slam);roamAction.play(blow.slam>3?'boom':'heavy');if(blow.slam>3)roamAction.punch(blow.special?18:9,.05)}else roamAction.play('swing');
    if(blow.special&&blow.move!=='hold'){for(const k of blow.arc>6&&!roamAction.phone?[.5,-.5]:[0])roamAction.crescent(me.x,me.z,me.face+k,1.75,22,1.1,Math.random())}else if(blow.special){const q=blow.reach;roamAction.erupt(me.x,me.z,q*.9,roamAction.phone?7:12);roamAction.slam(me.x+Math.sin(me.face)*1.7,me.z+Math.cos(me.face)*1.7,q*.55)}else if(blow.charge||blow.heavy||['n4','n5'].includes(blow.move)){roamAction.crescent(me.x,me.z,me.face,blow.charge||blow.heavy?2.3:1.5,17,1.1,blow.move==='launch'?1:Math.random());if(blow.charge)roamAction.erupt(me.x+Math.sin(me.face)*2.4,me.z+Math.cos(me.face)*2.4,1.5,roamAction.phone?3:5)}
    let n=roamWar.sweep(blow)
    for(const b of beasts){if(b.dead)continue;const dx=b.x-me.x,dz=b.z-me.z,d=Math.hypot(dx,dz);if(d>blow.reach+.45*b.kind.size)continue;if(Math.abs(wrapAngle(Math.atan2(dx,dz)-me.face))>blow.arc/2&&d>1.2)continue
      n++;const crit=Math.random()<.14,v=Math.round(power()*blow.mult*(crit?1.8:1)*(.9+Math.random()*.2));b.hp-=v;b.stun=blow.stun?(b.kind.boss?.8:1.8):blow.launch>5?1.1:b.kind.boss?.12:.42;if(blow.launch>2&&!b.kind.horns)b.vy=Math.min(6.5,blow.launch)*(b.kind.boss?.6:.85);b.push=[dx/d*(b.kind.boss?2:7),dz/d*(b.kind.boss?2:7)];b.mode=b.mode==='roam'?'stalk':b.mode;b.cool=Math.max(b.cool,.5);number(b,v,crit);roamAction.hit(b.x-dx/d*.3,b.y+(b.lift||0)+(b.rig?1.15:.75)*b.kind.size,b.z-dz/d*.3,dx,dz,crit||blow.heavy||blow.charge);if(b.rig&&(!b.kind.boss||blow.heavy||blow.charge)&&!(b.bite>0&&!blow.charge))b.rig.el.act={kind:'hurt',at:performance.now(),time:430};me.rage=Math.min(100,me.rage+(blow.special?0:9));if(b.hp<=0)slay(b)}
    // Steel meets something: the world holds its breath.
    if(n){const big=blow.heavy||blow.charge;shake=Math.max(shake,big?.42:.12+Math.min(.14,n*.012));roamAction.play(big?'heavy':'hit');roamAction.punch(big?7:1.6,(count%2?1:-1)*(big?.035:.009));if(!roamAction.cut&&tempoAt<=0){tempo=.04;tempoAt=blow.last?.16:big?.095:blow.special?.03:n>5?.055:.04}if(blow.last){tempo=.12;tempoAt=.42}}
    for(const c of chests)if(!c.open&&Math.hypot(c.x-me.x,c.z-me.z)<2.4)openChest(c)
  }
  function slay(b){
    if(b.lair==='war'){b.dead=.01;return roamWar.slain(b)}
    b.dead=.01;const k=b.kind;state.gold+=k.gold;const r=state.roam;r.kills=(r.kills||0)+1;r.bag={...r.bag,[k.loot]:(r.bag?.[k.loot]||0)+1};toast(`${k.name} 처치 · 금 +${k.gold} · ${k.loot} +1`)
    if(!beasts.some(o=>o.lair===b.lair&&!o.dead))cleared_.set(b.lair,clock)
    roamDeeds.slain(b)
    if(k.boss){dropChest(b.x,b.z,true);banner('우두머리를 쓰러뜨렸다!',k.name)}store_()
  }
  function wound(b,v,x,z,quiet){const d=Math.hypot(b.x-x,b.z-z)||1;b.hp-=v;b.stun=Math.max(b.stun,b.kind.boss?.08:.25);b.push=[(b.x-x)/d*4,(b.z-z)/d*4];if(b.mode==='roam')b.mode='stalk';if(!quiet)number(b,v,false);burst(b.x,b.y+.8*b.kind.size,b.z,10);if(b.hp<=0)slay(b)}
  const folkApi={get me(){return me},get scene(){return roam3D.scene},root:()=>root,clock:()=>clock,beasts:()=>beasts,chests:()=>chests,rig:(model,ride,coat)=>makeRig(ride,false,model,coat),pose:(...a)=>pose(...a),block:(...a)=>blockedMove(...a),screen:(...a)=>screen(...a),wound,
    kinds,raise:q=>raise(q),put:(...a)=>{roamFolk.reset();put(...a);roamFolk.settle()},cheer:()=>{burst(me.x,me.y+2.2,me.z,60,true);tone_(784)},save:()=>store_(),toast:t=>toast(t),banner:(a,b)=>banner(a,b),heal:n=>{me.hp=clamp(me.hp+n,1,me.most)},pause:v=>{held=v},isOpen:()=>open,
    behind:(x,z,m)=>{const c=roam3D.camera.position;return (x-c.x)*Math.sin(eye.yaw)+(z-c.z)*Math.cos(eye.yaw)<-m}}
  const warApi={...folkApi,get me(){return me},get scene(){return roam3D.scene},eye,addBeast:(...a)=>addBeast(...a),kit:{box,rod,at,skin,shade,paint,solidMesh},put:(...a)=>put(...a),power:()=>power(),number:(...a)=>number(...a),burst:(...a)=>burst(...a),shake:v=>{shake=Math.max(shake,v)},wave:(...a)=>wave(...a),stop:(k,t)=>{if(tempoAt<=0){tempo=k;tempoAt=t}},tone:f=>tone_(f),mark:(...a)=>mark(...a),
    cheer:()=>{burst(me.x,me.y+2.2,me.z,60,true);tone_(784)},hurt:n=>hurtMe(n),camera:()=>roam3D.camera.position,wall:(x,z,r)=>{for(const w of walls)if(x>w[0]-r&&x<w[2]+r&&z>w[1]-r&&z<w[3]+r){const a=x-w[0]+r,b=w[2]+r-x,c=z-w[1]+r,d=w[3]+r-z,m=Math.min(a,b,c,d);if(m===a)x=w[0]-r;else if(m===b)x=w[2]+r;else if(m===c)z=w[1]-r;else z=w[3]+r}return [x,z]},
    towns:()=>keepTowns(),gates:(c,list)=>{const g=towns.get(c.i);if(g){g.userData.gates=list||[];keepTowns()}},rebuild:c=>{const g=towns.get(c.i);if(g){roam3D.scene.remove(g);g.userData.release();towns.delete(c.i)}keepTowns();roamFolk.reset()},
    redress:(b,model)=>{roam3D.scene.remove(b.mesh);b.mesh.userData.release();b.rig=roamFolk.rigOf(model,false,true);b.mesh=b.rig.root;b.mesh.scale.multiplyScalar(b.kind.size);b.mesh.position.set(b.x,b.y,b.z)},
    }
  let held=false
  function eat(){
    if(me.hp<=0||me.hp>=me.most)return hint(me.hp<=0?'일어날 수 없습니다':'체력이 가득합니다')
    const k=['만두','상처약'].find(k=>state.items[k]>0);if(!k)return hint('만두나 상처약이 없습니다');state.items[k]--;me.hp=Math.min(me.most,me.hp+(k==='만두'?45:80));hint(`${k} 사용 · ${state.items[k]}개 남음`);tone_(520);store_()
  }
  function alarm(b){const e=document.createElement('b');e.className='hitNo warn';e.textContent='!';root.querySelector('.roamNos').append(e);numbers.push({e,x:b.x,y:b.y+2.3*b.kind.size-.3,z:b.z,t:.3})}
  function hurtMe(n,b){if(me.hp<=0||roamWar.guard||me.safe>0)return;me.hp=Math.max(0,me.hp-Math.round(n));if(!roamWar.on||n>6)me.hurt=.35;me.rage=Math.min(100,me.rage+6);shake=.3;const rig=me.mounted?rider:foot;if(!blow)rig.el.act={kind:'hurt',at:performance.now(),time:420};if(me.hp<=0){if(roamWar.on){banner('쓰러졌다','군사들이 그대를 업고 물러난다');setTimeout(()=>roamWar.lose(),2400)}else fallen()}}
  async function fallen(){
    busy=true;banner('쓰러졌다','가까운 성으로 옮겨집니다');await pause(2200);const c=roamLand.nearCity(me.x,me.z,9e9);const lost=Math.min(state.gold,Math.round(state.gold*.05));state.gold-=lost;me.hp=me.most;me.mounted=false;put(c.x,c.z+c.half+14,0);toast(`${c.name} 백성이 구해 주었습니다${lost?` · 치료비 금 ${lost}`:''}`);busy=false;store_()
  }
  function roll(){if(me.ship||me.mounted||me.roll>0||me.hp<=0||busy||art||roamAction.cut)return;me.roll=.62;blow=null;queue=null;foot.el.act=null;if(Math.hypot(input.x,input.y)>.2)me.face=eye.yaw+Math.atan2(-input.x,input.y);roamAction.dust(me.x,me.z,6,.7,.45);roamAction.play('swing')}
  // ---------------------------------------------------------------- treasure
  const lidMat=painted
  function chestModel(rare){const g=new T.Group(),w=rare?0x7a2418:0x6e4423,gold=0xd8a83e;const base=solidMesh([box(1.0,.46,.62,0,.23,0,w),box(1.04,.06,.66,0,.05,0,gold),...[-.4,0,.4].map(x=>box(.07,.48,.66,x,.24,0,gold))]);const lid=new T.Group(),q=[];q.push(skin(10,8,(u,v)=>{const a=v*Math.PI;return [(u-.5)*1.0,.24*Math.sin(a),.31-.31*Math.cos(a)]},(u)=>shade(w,1.1)));for(const x of [-.4,0,.4])q.push(skin(2,8,(u,v)=>{const a=v*Math.PI;return [x+(u-.5)*.08,.255*Math.sin(a),.31-.325*Math.cos(a)]},()=>gold));q.push(box(.14,.16,.05,0,-.02,.65,gold));lid.add(solidMesh(q));lid.position.set(0,.46,-.31);g.add(base,lid);g.userData={lid};return g}
  function seekChests(){
    // One hoard in each 150 m square of country, off the roads.
    const S=150,i0=Math.floor(me.x/S),j0=Math.floor(me.z/S)
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const a=i0+i,b=j0+j,key=a+'.'+b;if(chests.some(c=>c.key===key)||state.roam.opened?.includes(key)||hash(a*19,b*31)>.7)continue
      let x,z,ok=false;const o={};for(let t=0;t<12&&!ok;t++){x=(a+hash(a*5+t,b))*S;z=(b+hash(a,b*5+t))*S;const h=roamLand.floor(x,z,o);ok=h>1.8&&o.road>14&&!inCity(x,z,10)&&Math.abs(roamLand.floor(x+1.5,z)-h)<.9}if(ok)addChest(x,z,key,hash(a*3,b*7)<.16)}
    chests=chests.filter(c=>{if(Math.hypot(c.x-me.x,c.z-me.z)<330)return true;roam3D.scene.remove(c.mesh);c.mesh.traverse(o=>o.geometry?.dispose());return false})
  }
  const addChest=(x,z,key,rare)=>{const mesh=chestModel(rare),y=roamLand.floor(x,z);mesh.position.set(x,y-.03,z);mesh.rotation.y=hash(x,z)*TAU;if(rare)mesh.scale.setScalar(1.25);roam3D.scene.add(mesh);const c={x,z,y,key,rare,mesh,open:0};chests.push(c);return c}
  const dropChest=(x,z,rare)=>addChest(x+1.4,z+1.2,'boss'+Date.now(),rare)
  function openChest(c){
    if(c.open)return;c.open=.01;const r=state.roam;r.opened=[...(r.opened||[]),c.key].slice(-900);burst(c.x,c.y+.7,c.z,40,true);tone_(660)
    const missing=Object.keys(relics).map(Number).filter(i=>i>0&&i<commonRelics&&!state.treasures.includes(i)&&relics[i])
    let text,sub='';const luck=Math.random()
    if((c.rare||luck<.10)&&missing.length){const id=missing[Math.floor(Math.random()*missing.length)];state.treasures.push(id);text=relicName(id);sub='보물 획득 · 장수에게 장착할 수 있습니다'}
    else if(luck<.62){const g=60+Math.round(Math.random()*160)+(c.rare?300:0);state.gold+=g;text=`금 ${g}`;sub='옛 상인이 묻어 둔 돈궤'}
    else{const k=['만두','상처약','화염병','용기주','철벽부'][Math.floor(Math.random()*5)];state.items[k]=(state.items[k]||0)+2;text=k+' 2개';sub='전투와 들판에서 쓸 수 있습니다'}
    banner(text,sub);store_()
  }
  const relicName=i=>typeof relics[i]==='string'?relics[i]:relics[i]?.name||'옛 보물'
  // ---------------------------------------------------------------- sparks, light, words
  let shake=0
  function sparkle(){const dot=document.createElement('canvas');dot.width=dot.height=32;const dg=dot.getContext('2d'),dr=dg.createRadialGradient(16,16,0,16,16,16);dr.addColorStop(0,'#fff');dr.addColorStop(.35,'#fffa');dr.addColorStop(1,'#fff0');dg.fillStyle=dr;dg.fillRect(0,0,32,32);const n=260,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3).fill(-999),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));sparks=new T.Points(g,new T.PointsMaterial({map:new T.CanvasTexture(dot),size:.2,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));sparks.frustumCulled=false;sparks.userData={bits:[],n};roam3D.scene.add(sparks)}
  function burst(x,y,z,n,gold){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=1.5+Math.random()*4.5;sparks.userData.bits.push({p:[x,y,z],v:[Math.cos(a)*v,Math.random()*4.5,Math.sin(a)*v],t:0,life:.3+Math.random()*(gold?.9:.35),c:gold?[1.6,1.1,.3]:[1.7,1.0,.45]})}}
  let arcs=[]
  function slashLight(b){
    const wide=Math.min(b.arc,TAU*.98),r=b.reach,g=skin(26,2,(u,v)=>{const a=(u-.5)*wide,q=lerp(r*.52+r*.40*Math.pow(Math.abs(u-.5)*2,2),r,v);return [Math.sin(a)*q,(b.kind==='slash'?(u-.5)*.9:0),Math.cos(a)*q]},(u,v)=>v>.7?0xffffff:b.special?0xff7a2a:0xffd37a)
    const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}));m.position.set(me.x,me.y+(me.mounted?1.75:1.15),me.z);m.rotation.y=me.face;roam3D.scene.add(m);arcs.push({m,t:0,life:b.special?.5:.2,grow:b.special?.5:.12})
    if(b.special)for(let i=0;i<50;i++){const a=i/50*TAU;burst(me.x+Math.sin(a)*r*.8,me.y+.4,me.z+Math.cos(a)*r*.8,1)}
  }
  const v3=new T.Vector3
  function number(b,n,crit){const e=document.createElement('b');e.className='hitNo'+(crit?' crit':'');e.textContent=n;root.querySelector('.roamNos').append(e);numbers.push({e,x:b.x+(Math.random()-.5)*.6,y:b.y+1.5*b.kind.size,z:b.z,t:0})}
  const screen=(x,y,z)=>{v3.set(x,y,z).project(roam3D.camera);return v3.z<1?[(v3.x+1)/2*root.clientWidth,(1-v3.y)/2*root.clientHeight]:null}
  const tone_=f=>{try{tone?.(f)}catch{}}
  function toast(t){const e=root.querySelector('.roamToast');e.textContent=t;e.getAnimations().forEach(a=>a.cancel());e.animate([{opacity:0,transform:'translate(-50%,8px)'},{opacity:1,transform:'translate(-50%,0)',offset:.08},{opacity:1,transform:'translate(-50%,0)',offset:.8},{opacity:0,transform:'translate(-50%,0)'}],{duration:2600,fill:'forwards'})}
  const hint=toast
  function banner(a,b){if(art)return;const e=root.querySelector('.roamBanner');e.innerHTML=`<b>${a}</b><small>${b||''}</small>`;e.getAnimations().forEach(x=>x.cancel());e.animate([{opacity:0,transform:'translate(-50%,-50%) scale(1.3)'},{opacity:1,transform:'translate(-50%,-50%)',offset:.1},{opacity:1,transform:'translate(-50%,-50%)',offset:.8},{opacity:0,transform:'translate(-50%,-50%)'}],{duration:2800,fill:'forwards'})}
  function shout(){const e=root.querySelector('.roamCry');e.innerHTML=`<img src="${face(lead)}" alt=""><b>${unique[lead]?.[0]||classes[heroes[lead].role].skill}<small>${heroes[lead].name}</small></b>`;e.getAnimations().forEach(x=>x.cancel());e.animate([{transform:'translateX(-110%)'},{transform:'translateX(0)',offset:.18},{transform:'translateX(0)',offset:.75},{transform:'translateX(-110%)'}],{duration:1500,easing:'ease-out',fill:'forwards'})}
  // ---------------------------------------------------------------- the traveller
  function makeRig(mounted,empty,model=castId(lead),coat){
    const m=Workshop.model(model,mounted,coat);m.mesh.castShadow=true;m.mesh.receiveShadow=true;m.phase=0;m.walk=0;m.v=0
    const tags=new Set,el={act:null,classList:{contains:c=>tags.has(c)},tags};m.el=el;m.empty=empty;if(!coat){roamAction.sheen(m,true);if(!mounted)m.root.scale.setScalar(1.05)}else roamAction.sheen(m);roam3D.scene.add(m.root);return m
  }
  function pose(m,x,y,z,face_,v,dt,tilt){
    m.root.position.set(x,y,z);m.root.rotation.set(tilt||0,face_,0,'YXZ')
    m.v=v;const going=v>.15;m.walk+=((going?1:0)-m.walk)*Math.min(1,dt*9);m.phase+=v*dt/Workshop.gait(!!m.ride,Math.max(.6,v)).length
    m.el.tags[going?'add':'delete']('moving');Workshop.pose(m,clock,m.walk,m.bow||0,!!m.speak,m.phase)
    if(m.el.act)m.hot=clock+.55;const mine=m===(me.mounted?rider:foot),fight=!m.empty&&(m.el.act||m.hot>clock||mine&&roamWar.on&&!me.ship||m===(me.mounted?rider:foot)&&beasts.some(b=>b.mode==='stalk'&&!b.dead))
    if(fight&&m.armed!==false){m.person.scale.setScalar(1);duelStage.pose(m.el,m,performance.now());if(m.drawn)m.drawn.scale.setScalar(1);else m.gear.scale.setScalar(1);roamAction.pose(m,clock,dt)}else if(!m.empty){if(m.drawn)m.drawn.scale.setScalar(.001);m.gear.scale.setScalar(1);roamAction.rest(m)}
    if(m.empty)m.person.scale.setScalar(.0001)
  }
  function put(x,z,f=me.face){me.x=x;me.z=z;me.y=roamLand.floor(x,z);me.face=f;me.v=0;eye.yaw=f;steed.x=x+2;steed.z=z+1.4;steed.y=roamLand.floor(steed.x,steed.z);steed.face=f;roam3D.settle(x,z);keepTowns()}
  function mount(){
    if(busy||me.hp<=0)return
    if(me.ship)return roamAbroad.ashore()
    if(me.mounted){me.mounted=false;steed.x=me.x;steed.z=me.z;steed.y=me.y;steed.face=me.face;steed.called=false;const a=me.face+Math.PI/2;[me.x,me.z]=blockedMove(me,me.x+Math.sin(a)*1.1,me.z+Math.cos(a)*1.1,.35);me.v=0;return}
    const d=Math.hypot(steed.x-me.x,steed.z-me.z)
    if(d<2.6){me.mounted=true;me.x=steed.x;me.z=steed.z;me.face=steed.face;blow=null;return}
    steed.called=true;hint('휘익! 말을 불렀습니다');tone_(1400)
    if(d>70){const a=eye.yaw+Math.PI+.4;for(let r=34;r>8;r-=4){const x=me.x+Math.sin(a)*r,z=me.z+Math.cos(a)*r;if(roamLand.floor(x,z)>1.1&&!inCity(x,z,1)){steed.x=x;steed.z=z;steed.y=roamLand.floor(x,z);break}}}
  }
  function near_(){
    if(me.ship&&!roamWar.on)return roamAbroad.nearShip()
    const kill=finisher();if(kill)return kill;if(roamWar.on)return null
    const t=chests.find(q=>!q.open&&Math.hypot(q.x-me.x,q.z-me.z)<2.8);if(t)return {text:'상자 열기',go:()=>openChest(t)}
    if(roamFolk.talking)return null;const p=!beasts.some(b=>b.mode==='stalk'&&!b.dead)&&roamFolk.near();if(p)return p
    const s=roamAbroad.nearShip()||roamAbroad.sight();if(s)return s
    const c=roamLand.nearCity(me.x,me.z,150),d=c?Math.max(Math.abs(c.x-me.x),Math.abs(c.z-me.z)):99;if(c&&d<c.half+8&&d>c.half-4&&(!c.key||nations[c.key]&&atWar(c.key)))return {text:!c.key&&owned(c.i)?`${c.name}성 살림 보기`:`${c.name}성 공략하기`,go:()=>enterTown(c)}
    return null
  }
  function enterTown(c){store_();if(c.key||!owned(c.i))return roamWar.offer(null,c);close();selected=c.i;enterCity(c.i)}
  // ---------------------------------------------------------------- each frame
  function step(dt){
    const real=dt;if(tempoAt>0){tempoAt-=dt;dt*=tempo;if(tempoAt<=0)tempo=1}
    clock+=dt;me.safe=Math.max(0,(me.safe||0)-dt);if(me.hop>0||me.lift>0){me.lift=(me.lift||0)+(me.hop||0)*dt;me.hop=(me.hop||0)-13*dt;if(me.lift<=0){if(me.hop<-4)roamAction.dust(me.x,me.z,6,.7,.45);me.lift=0;me.hop=0}}
    waves=waves.filter(w=>{w.t+=dt*2.6;w.m.scale.setScalar(.3+w.r*Math.sqrt(w.t));w.m.material.opacity=.9*(1-w.t);if(w.t<1)return true;roam3D.scene.remove(w.m);w.m.geometry.dispose();w.m.material.dispose();return false})
    hour=(hour+dt/50)%24
    let ix=input.x,iy=input.y;const k=input.keys;if(k.has('KeyW')||k.has('ArrowUp'))iy=1;if(k.has('KeyS')||k.has('ArrowDown'))iy=-1;if(k.has('KeyA')||k.has('ArrowLeft'))ix=-1;if(k.has('KeyD')||k.has('ArrowRight'))ix=1
    const push=Math.min(1,Math.hypot(ix,iy)),fast=k.has('ShiftLeft')||push>.93&&input.x+input.y!==0
    if(me.ship){if(!roamFolk.talking)roamAbroad.sail(dt,ix,iy,push,fast);const [x,y,z]=roamAbroad.deckAt();foot.root.visible=true;rider.root.visible=bare.root.visible=false;pose(foot,x,y,z,me.face,0,dt)}else{
    const alive=me.hp>0&&!busy&&!roamFolk.talking;let want=0,aim=me.face
    if(push>.12&&alive){aim=eye.yaw+Math.atan2(-ix,iy);want=me.mounted?(fast?13.5:push*6.5):(fast?5.4:push*2.6)}
    let ride=null;if(push>.12){if(roamDeeds.going)roamDeeds.halt()}else if(alive&&!roamWar.on&&(ride=roamDeeds.steer(dt))!==null){aim=ride;want=me.mounted?13*roamDeeds.pace(me.face,ride):5.2}
    let surge=0
    if(blow){
      const b=blow,was=b.t;b.t+=roamAction.cut?real:dt;while(b.hits.length&&b.t>=b.hits[0].at){const h=b.hits.shift();blow=Object.assign(b,{stun:0,down:false,launch:0,slam:0,charge:false,heavy:false,keep:false},h);land();if(blow!==b)break}
      if(!me.mounted)want*=b.special?.5:.12
      if(b.go&&blow===b){const [t0,t1,far]=b.go,k=b.t/b.time;if(k>t0&&k<t1){const n=nearest(1.9);if(!n||Math.abs(wrapAngle(Math.atan2(n.x-me.x,n.z-me.z)-me.face))>1.1)surge=far/((t1-t0)*b.time)}}
      if(b.last&&!b.apex&&b.t/b.time>.40&&!me.mounted){b.apex=true;tempo=.25;tempoAt=.32}
      if(blow===b&&b.t>=b.time){blow=null;(me.mounted?rider:foot).el.act=null}
    }
    if(art){me.safe=1;if(!blow||blow.t>=blow.free)perform()}
    else if(queue){if(clock-queue.at>.5)queue=null;else if(me.roll<=.1&&(!blow||blow.t>=blow.free)){const q=queue;queue=null;strike(q.kind,q.mode)}}
    if(me.roll>0){me.roll-=dt;want=7.5}
    const slope=(roamLand.floor(me.x+Math.sin(me.face)*1.2,me.z+Math.cos(me.face)*1.2)-me.y)/1.2;want*=clamp(1.1-Math.max(0,slope)*.75,.12,1.12);const wade=me.y<-.1;if(wade)want*=.45
    me.v+=(want-me.v)*Math.min(1,dt*(me.mounted?(want>me.v?1.5:2.4):9));if(surge)me.v=surge
    const before=me.face;if((push>.12||ride!==null)&&alive)me.face=toward(me.face,aim,dt*(blow&&!me.mounted?(art?6:2):me.mounted?lerp(3.6,1.9,clamp(me.v/13)):11))
    let nx=me.x+Math.sin(me.face)*me.v*dt,nz=me.z+Math.cos(me.face)*me.v*dt;[nx,nz]=blockedMove(me,nx,nz,me.mounted?.62:.34);if(me.v<7)[nx,nz]=roamFolk.crowd(me.x,me.z,nx,nz,me.mounted?.5:.3)
    const h=roamLand.floor(nx,nz),dist=Math.hypot(nx-me.x,nz-me.z)
    const lane={};if(h<-1.15||dist>.001&&(h-me.y)/dist>1.55&&(roamLand.floor(nx,nz,lane),lane.road>5)){me.v*=.4}else{me.x=nx;me.z=nz}
    const g=roamLand.floor(me.x,me.z);me.y+=(g-me.y)*Math.min(1,dt*16);me.hurt=Math.max(0,me.hurt-dt)
    if(!beasts.some(b=>b.mode==='stalk'&&!b.dead)&&me.hp>0)me.hp=Math.min(me.most,me.hp+dt*1.6)
    // Horse
    if(!me.mounted){const dx=me.x-steed.x,dz=me.z-steed.z,d=Math.hypot(dx,dz);let w=0;if(steed.called){if(d>2.1)w=d>9?12:5;else steed.called=false}steed.v+=(w-steed.v)*Math.min(1,dt*2.6);if(w)steed.face=toward(steed.face,Math.atan2(dx,dz),dt*3.4);let x=steed.x+Math.sin(steed.face)*steed.v*dt,z=steed.z+Math.cos(steed.face)*steed.v*dt;[x,z]=blockedMove(steed,x,z,.6);steed.x=x;steed.z=z;steed.y+=(roamLand.floor(x,z)-steed.y)*Math.min(1,dt*14)}
    const lean=clamp(wrapAngle(me.face-before)/Math.max(dt,.001)*me.v*.012,-.16,.16),pitch=-Math.atan(clamp(slope,-.9,.9))*.75
    foot.root.visible=!me.mounted;rider.root.visible=me.mounted;bare.root.visible=!me.mounted&&Math.hypot(steed.x-me.x,steed.z-me.z)<160
    if(me.mounted){pose(rider,me.x,me.y,me.z,me.face,me.v,dt,pitch);rider.root.rotation.z=-lean}
    else{pose(foot,me.x,me.y+(me.lift||0),me.z,me.face,me.v,dt);if(me.roll>0){const t=1-me.roll/.62,a=t*TAU;foot.root.rotation.x=a;foot.root.position.y=me.y+.75-.75*Math.cos(a)*1;foot.root.position.x-=Math.sin(me.face)*Math.sin(a)*.75;foot.root.position.z-=Math.cos(me.face)*Math.sin(a)*.75}
      if(me.hp<=0){foot.root.rotation.x=-1.45;foot.root.position.y=me.y+.15}pose(bare,steed.x,steed.y,steed.z,steed.face,steed.v,dt)}
    }
    roamAbroad.step(dt)
    if(!roamFolk.talking)for(const b of beasts)think(b,dt);roamFolk.step(dt);if(!roamFolk.talking)menace(dt);roamWar.step(dt);if(!roamWar.on&&!me.ship)roamDeeds.step(dt)
    for(const c of chests)if(c.open&&c.open<1){c.open=Math.min(1,c.open+dt*2.2);c.mesh.userData.lid.rotation.x=-1.9*ease(0,1,c.open)}
    // Light and dust
    const u=sparks.userData,pa=sparks.geometry.attributes.position.array,ca=sparks.geometry.attributes.color.array;u.bits=u.bits.filter(b=>(b.t+=dt)<b.life).slice(-u.n);pa.fill(-999);u.bits.forEach((b,i)=>{b.v[1]-=9*dt;for(let c=0;c<3;c++){b.p[c]+=b.v[c]*dt;pa[i*3+c]=b.p[c];ca[i*3+c]=b.c[c]*(1-b.t/b.life)}});sparks.geometry.attributes.position.needsUpdate=sparks.geometry.attributes.color.needsUpdate=true
    arcs=arcs.filter(a=>{a.t+=dt;const t=a.t/a.life;a.m.material.opacity=.9*(1-t);a.m.scale.setScalar(1+a.grow*t);if(t<1)return true;roam3D.scene.remove(a.m);a.m.geometry.dispose();a.m.material.dispose();return false})
    for(const g of towns.values())g.userData.flags?.forEach((f,i)=>f.rotation.y=.25*Math.sin(clock*1.7+i)+.3)
    const rig_=me.mounted?rider:foot,on=!!blow&&!me.ship;roamAction.step(dt,rig_,on,blow?.special?1.5:1)
    look(real);lod();roamAction.view(roam3D.camera,me,me.face,real,root.clientWidth<root.clientHeight,(x,z)=>!walls.some(w=>x>w[0]-.4&&x<w[2]+.4&&z>w[1]-.4&&z<w[3]+.4))
  }
  function look(dt){
    eye.auto+=dt;if(me.v>1.2&&eye.auto>1.4)eye.yaw=toward(eye.yaw,me.face,dt*(me.mounted?1.05:.7)*Math.min(1,Math.abs(wrapAngle(me.face-eye.yaw))<2.5?1:0))
    const tall=me.ship?6.5:me.mounted?2.25:1.55,d=me.ship?eye.dist*3.7:((eye.close=Math.max(0,(eye.close||0)-dt*1.1))>0?lerp(eye.dist,3.4,Math.min(1,eye.close*2)):eye.dist+(me.mounted?1.9:0)+me.v*.10)*(root.clientWidth<root.clientHeight?1.12:1),c=roam3D.camera,p=eye.pitch;shake=Math.max(0,shake-dt*1.8)
    // Buildings push the eye in towards the rider; it eases back out when the way is clear.
    let room=1;if(walls.length)for(let i=1;i<=24;i++){const t=i/24,u=me.x-Math.sin(eye.yaw)*Math.cos(p)*d*t,v=me.z-Math.cos(eye.yaw)*Math.cos(p)*d*t,h=tall+Math.sin(p)*d*t;if(h<6.8&&walls.some(w=>u>w[0]-.35&&u<w[2]+.35&&v>w[1]-.35&&v<w[3]+.35)){room=Math.max(.16,(i-1)/24);break}}
    eye.room=eye.room===undefined||room<eye.room?room:Math.min(room,eye.room+dt*1.2);const e=d*eye.room
    let x=me.x-Math.sin(eye.yaw)*Math.cos(p)*e,z=me.z-Math.cos(eye.yaw)*Math.cos(p)*e,y=me.y+tall+Math.sin(p)*e+(1-eye.room)*.7;const top=me.y+tall*.8;for(let i=1;i<=6;i++){const t=i/6,g=roamLand.floor(lerp(me.x,x,t),lerp(me.z,z,t))+.5;y=Math.max(y,top+(g-top)/t)}eye.y=eye.y===undefined||Math.abs(eye.y-y)>12?y:eye.y+(y-eye.y)*Math.min(1,dt*(y>eye.y?14:5));y=Math.max(eye.y,roamLand.floor(x,z)+.4)
    const j=shake*.14;c.position.set(x+(Math.random()-.5)*j,y+(Math.random()-.5)*j,z+(Math.random()-.5)*j);c.lookAt(me.x+Math.sin(eye.yaw)*1.5,me.y+tall*.92,me.z+Math.cos(eye.yaw)*1.5);c.updateMatrixWorld()
  }
  let slow=0,labelAt=0
  function draw(ms){
    if(!open)return
    frameId=requestAnimationFrame(draw);if(document.hidden||ms-last<(roam3D.phone?24:12)||!$('#stage').hidden){if(!$('#stage').hidden)last=ms;return}
    const dt=Math.min(.05,(ms-last)/1000);last=ms;if(held)return;if(!document.querySelector('dialog[open]'))step(dt)
    if((slow+=dt)>.5){slow=0;keepTowns();spawn();seekChests();panel_()}
    hud(dt);roam3D.frame(root,me.x,me.y,me.z,hour,clock)
  }
  // ---------------------------------------------------------------- panels
  function hud(dt){
    root.querySelector('.hp i').style.width=me.hp/me.most*100+'%';root.querySelector('.rage i').style.width=me.rage+'%';root.querySelector('#roamSpecial').classList.toggle('full',me.rage>=100);root.classList.toggle('hurt',me.hurt>0);roamFolk.tags(dt)
    numbers=numbers.filter(n=>{n.t+=dt;const s=screen(n.x,n.y+n.t*1.3,n.z);if(n.t>.9||!s){n.e.remove();return false}n.e.style.transform=`translate(${s[0]}px,${s[1]}px) translate(-50%,-50%) scale(${1+.5*Math.max(0,.15-n.t)/.15})`;n.e.style.opacity=1-ease(.55,.9,n.t);return true})
    const b=nearest(18),f=root.querySelector('.foeBar');if(b&&b.mode==='stalk'){const s=screen(b.x,b.y+1.35*b.kind.size+.35,b.z);f.hidden=!s;if(s){f.style.transform=`translate(${s[0]}px,${s[1]}px) translate(-50%,-100%)`;f.querySelector('b').textContent=b.kind.name;f.querySelector('i').style.width=Math.max(0,b.hp/b.kind.hp*100)+'%'}}else f.hidden=true
    const a=near_(),q=root.querySelector('#roamUse');q.hidden=!a;if(a){q.textContent=a.text;q.onclick=a.go}
  }
  function panel_(){
    const c=roamLand.nearCity(me.x,me.z,9e9),d=Math.hypot(c.x-me.x,c.z-me.z),in_=Math.max(Math.abs(c.x-me.x),Math.abs(c.z-me.z))<c.half+12,zone={wei:'중원',shu:'촉의 산악',wu:'강남',jungle:'남쪽 밀림',steppe:'북방 초원',desert:'서량 사막'}[roamLand.biome(me.x,me.z)],lon=roamLand.lonOf(me.x),lat=roamLand.latOf(me.z),china=lon>96&&lon<123&&lat>19&&lat<43,wide={wei:'너른 들',shu:'깊은 숲',wu:'푸른 들',jungle:'열대 밀림',steppe:'초원',desert:'사막',taiga:'눈 덮인 침엽수림',ice:lat>0?'북극의 얼음 벌판':'남극의 얼음 벌판'}[roamLand.biome(me.x,me.z)],here=me.ship?'바다':china?zone:wide
    root.querySelector('.roamWhere').innerHTML=`<b>${in_?c.name:here}</b><small>${in_?roamLand.tierOf(c)+' · '+c.province:`${c.name} ${Math.round(d)}m`} · ${String(Math.floor(hour)).padStart(2,'0')}시</small>`
    if(in_&&!state.roam.visited?.includes(c.i)){state.roam.visited=[...(state.roam.visited||[]),c.i];toast(`${c.name}${c.key?'':'성'} 발견 (${roamLand.tierOf(c)}) · 이제 지도에서 바로 갈 수 있습니다`)}roamDeeds.panel()
    root.querySelector('#roamHorse').textContent=me.ship?'내리기':me.mounted?'내리기':Math.hypot(steed.x-me.x,steed.z-me.z)<2.6?'타기':'말 부르기'
    map_()
  }
  function map_(){
    const v=root.querySelector('.roamMap'),s=v.width=v.height=176,g=v.getContext('2d'),r=430,k=s/2/r;g.translate(s/2,s/2);g.fillStyle='#d9c391';g.beginPath();g.arc(0,0,s/2,0,TAU);g.fill();g.clip();g.rotate(eye.yaw+Math.PI)
    // North stays where the camera says it is.
    const q=(x,z)=>[(x-me.x)*k,(z-me.z)*k]
    g.strokeStyle='#5f93ad';for(const w of roamLand.rivers){g.lineWidth=Math.max(3,w.wide*2*k*1.6);g.beginPath();for(const p of w.pts)if(Math.abs(p[0]-me.x)<r*1.7&&Math.abs(p[1]-me.z)<r*1.7)g.lineTo(...q(...p));else{g.stroke();g.beginPath()}g.stroke()}
    g.fillStyle='#5f93ad';for(const l of roamLand.lakes){g.beginPath();g.ellipse(...q(l.x,l.z),l.w*k,l.h*k,0,0,TAU);g.fill()}
    g.strokeStyle='#9b6f3b';g.lineWidth=1.6;for(const w of roamLand.roads){const a=w.pts[0];if(Math.abs(a[0]-me.x)>900||Math.abs(a[1]-me.z)>900)continue;g.beginPath();for(const p of w.pts)g.lineTo(...q(p[0],p[1]));g.stroke()}
    const dot=(x,z,c,n)=>{g.fillStyle=c;g.beginPath();g.arc(...q(x,z),n,0,TAU);g.fill()};for(const b of beasts)if(!b.dead)dot(b.x,b.z,b.kind.boss?'#7b1fa2':'#c22a1c',b.kind.boss?5:3);for(const c of chests)if(!c.open&&(c.hint||Math.hypot(c.x-me.x,c.z-me.z)<120))dot(c.x,c.z,'#e0a416',3.4)
    if(roamDeeds.quest){const w=roamDeeds.quest,l=Math.hypot(w.x-me.x,w.z-me.z),n=Math.min(1,r*.9/l);dot(me.x+(w.x-me.x)*n,me.z+(w.z-me.z)*n,'#fff',7);dot(me.x+(w.x-me.x)*n,me.z+(w.z-me.z)*n,'#f0a500',5)}
    roamWar.dots(dot)
    if(!me.mounted)dot(steed.x,steed.z,'#fff',3)
    for(const f of roamFolk.people)if(f.hero)dot(f.x,f.z,'#2a7bd8',3.4);for(const f of roamFolk.friends)dot(f.x,f.z,'#2fae4a',3.4)
    g.font='700 13px sans-serif';g.textAlign='center';for(const c of roamLand.cities){if(Math.hypot(c.x-me.x,c.z-me.z)>r)continue;const [x,y]=q(c.x,c.z);g.fillStyle=(c.key?roamAbroad.friendly(c):owned(c.i))?'#1f57b0':'#9c2a1c';{const e=Math.max(5,c.half*k);g.globalAlpha=.8;g.fillRect(x-e,y-e,e*2,e*2);g.globalAlpha=1;g.strokeStyle='#fff3d0';g.lineWidth=1.2;g.strokeRect(x-e,y-e,e*2,e*2)}g.save();g.translate(x,y);g.rotate(-eye.yaw-Math.PI);g.fillStyle='#2b1a0c';g.fillText(c.name,0,-Math.max(5,c.half*k)-4);g.restore()}
    for(const h of roamLand.harbours)if(Math.hypot(h.x-me.x,h.z-me.z)<r){const [x,y]=q(h.x,h.z);g.save();g.translate(x,y);g.rotate(-eye.yaw-Math.PI);g.font='900 17px sans-serif';g.fillStyle='#14507a';g.fillText('⚓',0,6);g.restore()}
    g.rotate(-eye.yaw-Math.PI);g.rotate(-(me.face-eye.yaw));g.fillStyle='#12325f';g.beginPath();g.moveTo(0,-9);g.lineTo(6,7);g.lineTo(0,3);g.lineTo(-6,7);g.fill()
  }
  function bind(){
    const stick=root.querySelector('.stick'),knob=stick.querySelector('i');let id=null,ox=0,oy=0
    const move=e=>{const r=stick.clientWidth/2,dx=e.clientX-ox,dy=e.clientY-oy,l=Math.hypot(dx,dy),k=Math.min(1,l/r);input.x=l?dx/l*k:0;input.y=l?-dy/l*k:0;knob.style.transform=`translate(${input.x*r*.62}px,${-input.y*r*.62}px)`}
    stick.onpointerdown=e=>{id=e.pointerId;stick.setPointerCapture(id);const b=stick.getBoundingClientRect();ox=b.left+b.width/2;oy=b.top+b.height/2;move(e);e.preventDefault()};stick.onpointermove=e=>e.pointerId===id&&move(e);stick.onpointerup=stick.onpointercancel=()=>{id=null;input.x=input.y=0;knob.style.transform=''}
    const pad=root.querySelector('.roamPad'),touch=new Map;let gap=0
    pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY,0]);gap=0};pad.onpointermove=e=>{const p=touch.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;p[2]+=Math.abs(dx)+Math.abs(dy);if(touch.size===2){const [a,b]=[...touch.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)eye.dist=clamp(eye.dist*gap/d,3.2,13);gap=d;return}eye.yaw-=dx*.0062;eye.pitch=clamp(eye.pitch+dy*.0042,-.12,1.15);eye.auto=0}
    pad.onpointerup=pad.onpointercancel=e=>{const p=touch.get(e.pointerId);touch.delete(e.pointerId);if(p&&p[2]<6&&e.pointerType==='mouse'&&e.type==='pointerup')strike()};pad.onwheel=e=>{e.preventDefault();eye.dist=clamp(eye.dist*Math.exp(e.deltaY*.001),3.2,13)}
    const press=(q,f)=>{root.querySelector(q).onpointerdown=e=>{e.preventDefault();f()}}
    press('#roamHit',()=>strike());press('#roamSpecial',()=>strike('special'));{const c=root.querySelector('#roamRoll');let y0=null;c.onpointerdown=e=>{e.preventDefault();y0=e.clientY;roll()}}press('#roamJump',jump);root.querySelector('#roamSound').onclick=()=>{document.querySelector('#sound').click();ear()};const ear=()=>root.querySelector('#roamSound').textContent=sound?'소리 켬':'소리 끔';ear();{const c=root.querySelector('#roamCharge');let y0=null;c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);y0=e.clientY};c.onpointerup=e=>{if(y0===null)return;const d=e.clientY-y0;y0=null;strike('charge',d<-22?'launch':d>22?'down':undefined)}}root.querySelector('#roamHorse').onclick=mount;root.querySelector('#roamExit').onclick=()=>{if(roamWar.on)return notice('퇴각할까요?','지금까지의 전과는 남지 않습니다.','퇴각한다',()=>roamWar.lose(true));store_();close();roamAbroad.leave()}
  }
  const down=e=>{if(!open||held||document.querySelector('dialog[open]'))return;if(roamFolk.talking){const n=e.code==='Escape'?'.picks button:last-child':/^Digit[1-9]$/.test(e.code)?`[data-key="${e.code[5]}"]`:null;if(n)root.querySelector('.roamTalk '+n)?.click();e.preventDefault();return}const f={Space:()=>strike(),KeyJ:()=>strike(),KeyQ:()=>strike('special'),KeyK:()=>strike('charge'),KeyU:()=>strike('charge','launch'),KeyI:()=>strike('charge','stun'),KeyL:()=>strike('charge','down'),KeyF:mount,KeyC:roll,KeyV:jump,KeyR:eat,KeyM:()=>{if(!roamWar.on)me.ship?roamAbroad.worldMap():roamDeeds.openMap()},KeyE:()=>near_()?.go()}[e.code];if(f){e.preventDefault();if(!e.repeat)f()}if(/^(Key[WASD]|Arrow|Shift)/.test(e.code)){input.keys.add(e.code);e.preventDefault()}},up=e=>input.keys.delete(e.code)
  async function start(city){
    if(open)return
    root=document.createElement('main');root.id='roam';root.innerHTML=`<div class="roamWait"><b>천하로 나가는 중…</b></div><div class="roamPad"></div><div class="roamNos"></div><div class="foeBar" hidden><b></b><span><i></i></span></div>
      <div class="roamMe"><img src="${face(lead)}" alt=""><div><b>${heroes[lead].name}</b><span class="hp"><i></i></span><span class="rage"><i></i></span></div></div><div class="roamWhere"></div><canvas class="roamMap" aria-label="주변 지도"></canvas><div class="roamTask" hidden></div><button id="roamExit">나가기</button><button id="roamSound">소리</button><div class="roamLines"></div><div class="roamDark"></div><div class="roamFlash"></div><div class="roamStamp"></div>
      <div class="stick"><i></i></div><div class="roamKeys"><button id="roamSpecial">필살</button><button id="roamCharge">강공</button><button id="roamRoll">구르기</button><button id="roamJump">점프</button><button id="roamHorse">내리기</button><button id="roamHit">공격</button></div><button id="roamUse" hidden></button><div class="roamCry"></div><div class="roamToast"></div><div class="roamBanner"></div>`
    $('#game').append(root);open=true;bind();addEventListener('keydown',down);addEventListener('keyup',up)
    await roam3D.init();root.prepend(roam3D.canvas);state.roam??={};const s=state.roam
    grainOf.value=roam3D.grain;const landing=city?.land;if(landing)city=undefined
    if(!sparks)sparkle();if(!roamAction.ready)roamAction.build(roam3D.scene);roamAction.dress(heroes[lead].name,heroes[lead].role);blow=art=queue=null;count=0;foot=makeRig(false);rider=makeRig(true);bare=makeRig(true,true)
    me.most=80+Math.round(heroes[lead].guard*.6);me.hp=s.hp>0?Math.min(me.most,s.hp):me.most;me.mounted=s.mounted??true;me.ship=!!s.sail&&!!s.ship&&!landing&&city===undefined;hour=s.hour??9;me.rage=0
    const c=roamLand.cities[city??state.seat];roamAbroad.bind(warApi);if(landing){const q=roamAbroad.byKey(landing);roamAbroad.land(q);if(q.key)roamAbroad.arrive(q)}else if(s.x!==undefined&&city===undefined)put(s.x,s.z,s.face);else put(c.x+3,c.z+c.half+16,0);if(me.ship)eye.pitch=.24
    roamFolk.begin(folkApi);roamDeeds.begin(folkApi);roamWar.bind(warApi);root.querySelector('.roamMap').onclick=()=>{if(!roamWar.on)me.ship?roamAbroad.worldMap():roamDeeds.openMap()};held=false;root.querySelector('.roamMe').onclick=eat
    last=performance.now();spawn();seekChests();panel_();root.classList.add('ready');frameId=requestAnimationFrame(draw)
  }
  function close(){
    open=false;roamAction.clear();blow=art=queue=null;tempo=1;tempoAt=0;me.safe=0;roamWar.close();roamFolk.end();roamDeeds.end();roamAbroad.end();for(const g of siteMesh.values()){roam3D.scene.remove(g);g.userData.release()}siteMesh.clear();for(const c of camps){roam3D.scene.remove(c.mesh);c.mesh.traverse(o=>o.geometry?.dispose())}camps=[];for(const d of dangers)roam3D.scene.remove(d.m);dangers=[];for(const b of beasts)freeBeast(b);beasts=[];cancelAnimationFrame(frameId);removeEventListener('keydown',down);removeEventListener('keyup',up);input.keys.clear();input.x=input.y=0
    for(const m of [foot,rider,bare]){roam3D.scene.remove(m.root);m.root.userData.release()}for(const l of [beasts,chests])for(const b of l){roam3D.scene.remove(b.mesh);b.mesh.traverse(o=>o.geometry?.dispose())}beasts=[];chests=[];for(const g of towns.values()){roam3D.scene.remove(g);g.userData.release()}towns.clear();root.remove()
  }
  const kit={box,rod,at,skin,shade,paint,solidMesh,house,roof}
  return {towns,pond:pondMat,kit,jump,get blow(){return blow},get art(){return art},get rig(){return me.mounted?rider:foot},begin:(...a)=>begin_(...a),show:showSite,sites:siteMesh,get root(){return root},start,close,me,kinds,addCamp:(...a)=>addCamp(...a),get dangers(){return dangers},eye,input,strike,mount,roll,put,step,addBeast,addChest,openChest,get beasts(){return beasts},get chests(){return chests},get hour(){return hour},set hour(h){hour=h},get open(){return open}}
})()

