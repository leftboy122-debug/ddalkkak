// Short films between the battles. One script line is one shot: "@place hour weather" builds the set,
// "kind who who > against | 이름: words" places the cast, the ranks and the camera.
const Film=(()=>{
  const {clamp,lerp,ease,hash,noise}=roamLand,TAU=Math.PI*2,phone=matchMedia('(pointer:coarse)').matches
  const HOUSE={촉:['漢',0x23703f],위:['魏',0x27489a],오:['吳',0xb0281c],원소:['袁',0xb98a1e],여포:['呂',0x6a2478],동탁:['董',0x33303a],서량:['馬',0x8f949c],유장:['劉',0x5f7a2c],한중:['張',0x7a5a2a],한:['漢',0x9a2f20],조조:['曹',0x27489a]}
  const kindsOfFlag=new Map(),smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
  let R=null,playing=null
  // ---------------------------------------------------------------- script
  function parse(text){
    const shots=[];let set=['plain',9,'']
    for(const row of text.trim().split('\n').map(s=>s.trim()).filter(Boolean)){
      if(row[0]==='@'){const [n,h=9,w='']=row.slice(1).split(/\s+/);set=[n,+h,w];if(!sets[n])throw Error('No such set: '+row);continue}
      const m=row.match(/^(\w+)([^|]*)\|\s*(.+)$/);if(!m||!kinds[m[1]])throw Error('Unreadable shot: '+row)
      const ids=s=>(s||'').trim().split(/\s+/).filter(Boolean).map(n=>{const [id,alias]=speakerId(n);if(alias&&stands[alias]===undefined)throw Error('No such actor: '+n);return id}),[a,b]=m[2].split('>')
      const w=m[3].match(/^([가-힣]{1,6}): (.+)$/),who=w?speakerId(w[1]):[null]
      shots.push({kind:m[1],a:ids(a),b:ids(b),set,who:who[0],name:w?who[1]||castName(who[0]):'',text:w?w[2]:m[3]})
    }
    const lone=text.includes('여포')&&(text.includes('밧줄이 너무')||!/동탁|이유|이각|왕윤|초평|낙양|호로관|사수관/.test(text));for(const s of shots)s.lone=lone
    return shots
  }
  // ---------------------------------------------------------------- the studio
  async function open(host){
    await roamLand.load()
    const canvas=document.createElement('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,1500),sun=Workshop.lighting(scene,renderer);renderer.toneMappingExposure=1.06
    const hemi=scene.children.find(o=>o.isHemisphereLight);for(const o of [...scene.children])if(o.isLight&&o!==sun&&o!==hemi)scene.remove(o)
    sun.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:160});sun.shadow.normalBias=.04;scene.add(sun.target)
    scene.fog=new T.FogExp2(0xffffff,.0018)
    const air=await roam3D.studio(scene,sun,hemi),lamp=new T.PointLight(0xffa050,0,40,1.6);scene.add(lamp)
    host.prepend(canvas)
    R={canvas,renderer,scene,camera,sun,air,lamp,rigs:new Map(),troops:{},flags:[],set:null,clock:0,at:[0,0,0]}
    R.blob=blobs();R.shaft=shafts();for(const k of ['ours','theirs','guard'])R.troops[k]=roamCrowd.troop(scene,{ours:12,theirs:20,guard:16}[k],phone?90:190)
  }
  function close(){
    if(!R)return
    clearSet();for(const m of R.rigs.values()){m.root.userData.release();m.mesh.geometry.dispose()}for(const t of Object.values(R.troops))t.close()
    R.renderer.dispose();R.renderer.forceContextLoss?.();R.canvas.remove();R=null
  }
  function blobs(){
    const n=phone?260:560,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5],3));g.setIndex([0,2,1,0,3,2]);g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(n*4),4))
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 spot;varying vec2 vU;void main(){vU=position.xz*2.;gl_Position=projectionMatrix*viewMatrix*vec4(position*spot.w+spot.xyz,1.);}',fragmentShader:'varying vec2 vU;void main(){gl_FragColor=vec4(0.02,0.02,0.01,.5*smoothstep(1.,.2,length(vU)));}'}));m.frustumCulled=false;m.renderOrder=1;R.scene.add(m);return {m,a:g.attributes.spot,n:0,max:n}
  }
  function shafts(){
    const g=new T.InstancedBufferGeometry(),b=new T.BoxGeometry(.03,.03,.95);g.setAttribute('position',b.attributes.position);g.setIndex(b.index);g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(480),4));g.setAttribute('aim',new T.InstancedBufferAttribute(new Float32Array(360),3))
    const m=new T.Mesh(g,new T.ShaderMaterial({vertexShader:'attribute vec4 spot;attribute vec3 aim;void main(){vec3 f=normalize(aim),r=normalize(cross(vec3(0.,1.,.01),f)),u=cross(f,r);gl_Position=projectionMatrix*viewMatrix*vec4(spot.xyz+(r*position.x+u*position.y)*1.6+f*position.z,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.10,.07,.05,1.);}'}));m.frustumCulled=false;m.visible=false;R.scene.add(m);return m
  }
  // Flame, smoke and sparks live wholly on the graphics card: every quad only knows its source and its seed.
  function blaze(list){
    const each=phone?16:26,n=list.length*each,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
    const at=new Float32Array(n*4),sd=new Float32Array(n*4);list.forEach(([x,y,z,s=1],i)=>{for(let k=0;k<each;k++){const o=(i*each+k)*4,q=(a)=>hash(i*31+k*7+a,k*13+a*5);at.set([x+(q(1)-.5)*1.8*s,y,z+(q(2)-.5)*1.8*s,s],o);sd.set([q(3),.7+q(4)*.7,k%5===4?2:k%5>2?1:0,q(5)],o)}})
    g.setAttribute('at',new T.InstancedBufferAttribute(at,4));g.setAttribute('sd',new T.InstancedBufferAttribute(sd,4))
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:5,blendSrc:201,blendDst:205,uniforms:{uTime:R.air.uniforms.uTime,uPower:{value:1},uNoise:R.air.uniforms.uNoise},
      vertexShader:`attribute vec4 at,sd;uniform float uTime,uPower;varying vec2 vU;varying float vK,vT,vS;
        void main(){float kind=sd.z,k=fract(uTime*sd.y*(kind<.5?.75:kind<1.5?.20:.33)+sd.x);vU=position.xy;vK=kind;vT=k;vS=sd.w;
        float r=(kind<.5?mix(1.15,.30,k):kind<1.5?mix(.9,3.4,k):.055)*at.w*uPower;vec3 p=at.xyz;p.y+=k*(kind<.5?2.6:kind<1.5?11.:7.)*at.w*uPower;p.x+=k*k*(kind<.5?.5:kind<1.5?5.5:3.)*at.w+sin(uTime*2.+sd.x*40.)*.22*k*at.w*(kind>1.5?4.:1.);
        vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*r*vec2(1.,kind<.5?1.5:1.);gl_Position=projectionMatrix*v;}`,
      fragmentShader:`uniform sampler2D uNoise;uniform float uTime;varying vec2 vU;varying float vK,vT,vS;
        void main(){float d=length(vU);if(d>1.)discard;float n=texture2D(uNoise,vU*.16+vec2(vS*7.,vS*3.-uTime*(vK<.5?.42:.06))).b;
        if(vK<.5){float a=smoothstep(1.,.0,d+(n-.5)*1.5+.10)*smoothstep(0.,.12,vT)*(1.-vT);gl_FragColor=vec4(mix(vec3(1.,.20,.02),vec3(1.,.72,.26),smoothstep(.25,.85,a))*a*1.7,a*.35);}
        else if(vK<1.5){float a=smoothstep(1.,.15,d+(n-.5)*1.1)*smoothstep(0.,.2,vT)*(1.-vT)*.50;gl_FragColor=vec4(mix(vec3(.16,.09,.06),vec3(.10,.10,.11),vT)*a,a);}
        else{float a=smoothstep(1.,.1,d)*(1.-vT);gl_FragColor=vec4(vec3(1.,.58,.18)*a*2.,0.);}}`}))
    m.frustumCulled=false;m.renderOrder=6;return m
  }
  function weather(kind){
    const n=(phone?.5:1)*(kind==='rain'?1500:1100)|0,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=hash(i,i*3+1);g.setAttribute('at',new T.InstancedBufferAttribute(a,4))
    const rain=kind==='rain',petal=kind==='petal'
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:R.air.uniforms.uTime,uEye:R.air.uniforms.uEye},vertexShader:`attribute vec4 at;uniform float uTime;uniform vec3 uEye;varying vec2 vU;varying float vF;void main(){vec3 b=vec3(26.,15.,26.),v=vec3(${rain?'-1.6,-19.,0.':petal?'1.6,-.8,.4':'.9,-1.5,.3'});vec3 p=at.xyz*b+v*uTime*(.8+.4*at.w);p.x+=sin(uTime*1.2+at.w*30.)*${rain?'0.':'.5'};vec3 c=uEye-vec3(0.,1.,0.);p=mod(p-c+b*.5,b)-b*.5+c;vU=position.xy;vec4 q=viewMatrix*vec4(p,1.);vF=smoothstep(1.,3.,-q.z);q.xy+=position.xy*${rain?'vec2(.006,.34)':petal?'vec2(.045,.03)*(.6+.4*sin(uTime*4.+at.w*20.))':'vec2(.028)*(.5+at.w)'};gl_Position=projectionMatrix*q;}`,
      fragmentShader:`varying vec2 vU;varying float vF;void main(){float a=${rain?'.30*(1.-abs(vU.x))*(1.-abs(vU.y))':'smoothstep(1.,.35,length(vU))'};gl_FragColor=vec4(${rain?'.75,.84,.95':petal?'1.,.66,.76':'1.,1.,1.'},a*vF);}`}))
    m.frustumCulled=false;m.renderOrder=7;return m
  }
  // ---------------------------------------------------------------- flags
  const flagShape=()=>R.flagGeo??=new T.PlaneGeometry(1.75,2.5,8,5).translate(.875,0,0)
  function flagOf(house){
    if(!kindsOfFlag.has(house)){
      const [ch,hex]=HOUSE[house]||HOUSE.촉,c=document.createElement('canvas');c.width=180;c.height=256;const g=c.getContext('2d'),css='#'+hex.toString(16).padStart(6,'0');g.fillStyle=css;g.fillRect(0,0,180,256);g.fillStyle='#0003';for(let i=0;i<40;i++)g.fillRect(0,i*7,180,2);g.strokeStyle='#e6bd62';g.lineWidth=9;g.strokeRect(8,8,164,240)
      g.fillStyle='#fff3cf';g.beginPath();g.arc(90,128,62,0,7);g.fill();g.fillStyle=css;g.font='900 92px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,90,134)
      const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;kindsOfFlag.set(house,t)
    }
    return kindsOfFlag.get(house)
  }
  function flag(i,house,x,y,z,high=6,scale=1){
    let f=R.flags[i];if(!f){const g=new T.Group(),pole=new T.Mesh(new T.CylinderGeometry(.045,.06,1,7).translate(0,.5,0),new T.MeshStandardMaterial({color:0x4a2d18,roughness:.8})),tip=new T.Mesh(new T.ConeGeometry(.1,.45,6),new T.MeshStandardMaterial({color:0xd9b25a,metalness:.8,roughness:.3})),cloth=new T.Mesh(flagShape(),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.85}));pole.castShadow=cloth.castShadow=true;g.add(pole,tip,cloth);R.scene.add(g);f=R.flags[i]={g,pole,tip,cloth}}
    if(f.house!==house){f.house=house;f.cloth.material.map=flagOf(house);f.cloth.material.needsUpdate=true}
    f.g.visible=true;f.g.position.set(x,y,z);f.g.rotation.set(0,0,0);f.g.scale.setScalar(scale);f.pole.scale.y=high;f.tip.position.y=high+.2;f.cloth.position.y=high-1.4;f.cloth.rotation.y=-.5+hash(i,3)*.5;return f
  }
  function wave(){const p=flagShape().attributes.position,t=R.clock;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,.17*x*Math.sin(x*3.1-t*5.2+p.getY(i)*.6))}p.needsUpdate=true;R.flagGeo.computeVertexNormals()}
  // ---------------------------------------------------------------- sets
  const box=(w,h,d,x,y,z,hex,rx=0,ry=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed();return tone_(g,x,y,z,hex,rx,ry,rz)}
  function tone_(g,x,y,z,hex,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){g=g.index?g.toNonIndexed():g;g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g}
  const solid=parts=>{const m=new T.Mesh(T.mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}));m.castShadow=m.receiveShadow=true;return m}
  function tents(S,list){
    const p=[];for(const [x,z,s=1,hex=0xb79a6a] of list){const y=S.h(x,z);p.push(tone_(new T.ConeGeometry(2.6,2.7,10,1,true),x,y+2.55,z,hex,0,0,0,s,s,s),tone_(new T.CylinderGeometry(2.45,2.6,1.4,10,1,true),x,y+.6,z,hex*1,0,0,0,s,s,s),box(.09,4.6*s,.09,x,y+2.2*s,z,0x4a2d18),box(1.1*s,1.7*s,.12,x,y+.8*s,z+2.45*s,0x2a1c12));S.burn.push([x,y+1.4,z,1.7*s])}
    const m=solid(p);m.userData.skip=true;S.tents=list;S.group.add(m)
  }
  function palisade(S,x0,x1,z){const p=[];for(let x=x0;x<=x1;x+=.42){if(Math.abs(x)<3)continue;const y=S.h(x,z),h=2.7+hash(x*10|0,z|0)*.4;p.push(tone_(new T.CylinderGeometry(.14,.17,h,6),x,y+h/2-.2,z,0x5b3d22),tone_(new T.ConeGeometry(.14,.35,6),x,y+h-.05,z,0x7a5734))}for(const s of [-1,1])p.push(box(.4,5.4,.4,s*3,S.h(s*3,z)+2.5,z,0x4a2d18));p.push(box(7.4,.35,.5,0,S.h(0,z)+5,z,0x5b3d22));S.group.add(solid(p))}
  function wall(S,z,grand){
    const y=0;S.lot.put(grand?'gateGrand':'gate',0,y,z);for(const s of [-1,1])for(let i=0;i<15;i++){const x=s*(6.4+i*3.42);S.lot.put(i%6===5?'tower':'wall',x,y,z)}S.wallZ=z;S.burn.push([-9,7.6,z,1.5],[10,7.6,z,1.7],[0,11,z,2.2],[-24,7.6,z,1.4],[26,7.6,z,1.5])
    const p=[box(2.95,4.6,.3,-1.5,2.3,z+.4,0x4e2718),box(2.95,4.6,.3,1.5,2.3,z+.4,0x4e2718)];for(let i=0;i<4;i++)for(let j=0;j<5;j++)for(const s of [-1,1])p.push(box(.15,.15,.1,s*(.5+i*.7),.6+j*.85,z+.6,0xc99b3c));S.group.add(solid(p))
  }
  function fleet(S,list){S.ships=list.map(([x,z,s,lead],i)=>{const g=sea3D.junk(i%3?1:2,!!lead);g.scale.setScalar(s);g.position.set(x,0,z);S.group.add(g);S.burn.push([x-2,s*.2,z,1.9],[x+3,s*.24,z,2.2]);return {g,x,z,s,i}})}
  const far=(x,z)=>ease(75,230,Math.hypot(x,z))*(noise(x/85+3,z/85)*.7+noise(x/33,z/33+7)*.3)*78
  const sets={
    plain:{tint:0,h:(x,z)=>far(x,z)+ease(24,60,Math.hypot(x,z))*(noise(x/18,z/18)-.3)*2.2,trees:170,build(){}},
    siege:{tint:1,h:(x,z)=>z<-31?0:far(x,z)*ease(-36,10,z)+ease(26,60,z)*(noise(x/18,z/18)-.3)*2,trees:120,keep:(x,z)=>z>6||Math.abs(x)>66,build(S){wall(S,-36,true);for(let i=0;i<7;i++)S.lot.put(['hallGrand','loft','belfry','houseA','pagoda','houseB','loft'][i],(i-3)*15,0,-62-(i%2)*14)}},
    river:{tint:2,h:(x,z)=>z>2?1.2+far(x,z*.8)*ease(30,90,z)+ease(3,14,z)*.5:z<-150?ease(-150,-240,z)*(12+noise(x/50,z/40)*70)-1:-3.2+ease(-1,2.5,z)*4.4,water:0,trees:90,keep:(x,z)=>z>17,build(S){fleet(S,[[-6,-15,8,1],[13,-24,7.5],[-25,-27,7.5],[31,-38,7],[-2,-42,7],[-46,-47,7],[52,-55,7],[20,-62,6.5],[-20,-66,6.5]])}},
    pass:{tint:1,h:(x,z)=>ease(9,52,Math.abs(z+Math.sin(x/26)*3))*(34+noise(x/20,z/20)*34)+far(x,z)*.3+noise(x/7,z/7)*.3,trees:240,keep:(x,z)=>Math.abs(z)>13,rock:.55,build(){}},
    forest:{tint:1,h:(x,z)=>far(x,z)+ease(12,50,Math.hypot(x,z))*noise(x/20,z/20)*4,trees:430,keep:(x,z)=>Math.abs(z)>6.5&&(z<8||Math.abs(x)>11),build(S){tents(S,[[-13,-9],[-4,-13,.9],[8,-12],[18,-9,.95],[27,-15],[-24,-15]])}},
    camp:{tint:0,h:(x,z)=>far(x,z)+ease(34,80,Math.hypot(x,z))*noise(x/20,z/20)*3,trees:110,keep:(x,z)=>Math.hypot(x,z)>46,bare:true,build(S){tents(S,[[-14,-10,1.1],[-5,-15,1.35,0x9c5340],[8,-15],[17,-10,1.1],[-23,-17],[27,-18],[0,-27],[-12,-27],[13,-28],[-31,-7],[33,-8]]);palisade(S,-44,44,-36)}},
    palace:{tint:0,h:(x,z)=>far(x,z),trees:60,keep:(x,z)=>Math.hypot(x,z)>60,paved:true,build(S){S.lot.put('palace',0,.4,-34);for(const s of [-1,1]){for(let i=0;i<4;i++)S.lot.put('wing',s*31,0,-24+i*16,-s*Math.PI/2);S.lot.put('belfry',s*27,0,-48);for(let i=0;i<4;i++)S.lot.put('lantern',s*6.5,0,-12+i*6)}}},
    town:{tint:2,h:(x,z)=>far(x,z),trees:50,keep:(x,z)=>Math.hypot(x,z)>62,paved:true,build(S){wall(S,-40);for(let i=0;i<6;i++)for(const s of [-1,1])S.lot.put(['houseA','booth','loft','houseB','houseC','boothGrand'][(i+(s>0?2:0))%6],s*(11.5+i%2),0,-28+i*10.5,-s*Math.PI/2);for(let i=0;i<5;i++)for(const s of [-1,1])S.lot.put('lantern',s*5.6,0,-24+i*9)}}
  }
  const TINT=[[[.36,.42,.17],[.55,.46,.24]],[[.23,.36,.14],[.36,.38,.18]],[[.27,.42,.14],[.42,.45,.20]]]
  function clearSet(){const S=R.set;if(!S)return;S.houses?.free();R.scene.remove(S.group);S.group.traverse(o=>{if(o.isMesh&&o!==S.keepMesh){if(!o.isInstancedMesh)o.geometry.dispose()}});R.set=null}
  function build([name,hour,sky]){
    clearSet();const D=sets[name],S=R.set={key:[name,hour,sky]+'',name,hour,sky,h:D.h,group:new T.Group(),lot:roamKit.lot(),burn:[],ships:[],placed:[]},snow=sky==='snow'
    // One sheet of ground, fine underfoot and coarse on the horizon.
    const n=phone?110:150,m=n+1,P=new Float32Array(m*m*3),C=new Float32Array(m*m*3),W=new Float32Array(m*m*4),ix=[],q=i=>{const u=i/n*2-1;return Math.sign(u)*(Math.abs(u)*46+Math.pow(Math.abs(u),4)*400)},t=TINT[D.tint]
    for(let b=0;b<m;b++)for(let a=0;a<m;a++){
      const k=b*m+a,x=q(a),z=q(b),h=D.h(x,z),slope=Math.hypot(D.h(x+1,z)-D.h(x-1,z),D.h(x,z+1)-D.h(x,z-1))/2,r=Math.hypot(x,z),v=clamp(noise(x/55,z/55)*.7+noise(x/16+9,z/16)*.3),rock=clamp(ease(.55,1.1,slope+(D.rock||0)*noise(x/9,z/9)))
      const path=1-ease(2,7,Math.abs(z+1.5+noise(x/14,4)*3)),bare=clamp(Math.max(D.paved?1-ease(40,56,r):0,D.bare?1-ease(24,50,r+noise(x/6,z/6)*14):0,path*.8,D.water!==undefined?1-ease(1,7,z):0,ease(.62,.8,v)*.6))
      P.set([x,h,z],k*3);W.set([clamp(1-bare-rock),bare*(1-rock),rock,snow?clamp(.92-rock*.5-path*.35):0],k*4);for(let c=0;c<3;c++)C[k*3+c]=D.paved&&r<48?.30:lerp(t[0][c],t[1][c],v*.8)*.46
    }
    for(let b=0;b<n;b++)for(let a=0;a<n;a++){const k=b*m+a;ix.push(k,k+m,k+1,k+1,k+m,k+m+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('blend',new T.BufferAttribute(W,4));g.setIndex(ix);g.computeVertexNormals();const land=new T.Mesh(g,R.air.ground);land.receiveShadow=true;S.group.add(land)
    if(D.paved){const p=[];for(let i=-12;i<=12;i++)for(let j=-11;j<=9;j++)p.push(tone_(new T.BoxGeometry(2.93,.12,2.93),i*3,-.03,j*3,[0x8c8677,0x968f7e,0x827c6f][Math.floor(hash(i+40,j+40)*3)]));const f=solid(p);f.castShadow=false;f.userData.kind='deck';S.group.add(f)}
    const put=S.lot.put;S.lot.put=(...a)=>{S.placed.push(a);put(...a)};D.build(S);R.scene.add(S.group);S.houses=S.lot.raise(S.group,60);S.houses.near(0,0,true)
    R.air.water.visible=true;R.air.water.position.set(0,D.water??-6,0)
    // Trees and tufts share the open country's own plants.
    const T_=R.air.trees.geometry,A=T_.attributes,keep=D.keep||((x,z)=>z<-17||z>24||Math.abs(x)>34);let c=0;for(let i=0;c<D.trees*(phone?.7:1)&&i<4000;i++){const x=(hash(i,7)-.5)*(name==='forest'?90:210),z=(hash(i,19)-.62)*(name==='forest'?74:190);if(!keep(x,z)||S.wallZ&&z<S.wallZ+5&&Math.abs(x)<66)continue;const h=D.h(x,z);if(D.water!==undefined&&h<.9)continue;A.place.setXYZW(c,x,h-.12,z,.75+hash(i,3)*.6);A.kind.setXY(c,(D.tint===1?[1,2,4,0]:D.tint===2?[0,4,3,7]:[0,2,3,7])[Math.floor(hash(i,31)*4)],hash(i,5)>.5?1:-1);c++}
    T_.instanceCount=c;A.place.needsUpdate=A.kind.needsUpdate=true
    const G=R.air.grass.geometry,B=G.attributes;c=0;if(!D.paved&&!snow)for(let i=0;c<(phone?1100:2600)&&i<9000;i++){const r=3+Math.pow(hash(i,41),.8)*34,a=hash(i,43)*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r,h=D.h(x,z);if(h<.9&&D.water!==undefined||Math.abs(z+1.5)<3.4&&hash(i,2)<.92||D.bare&&hash(i,9)<.8)continue;const v=noise(x/16,z/16);B.place.setXYZW(c,x,h-.04,z,.28+hash(i,47)*.42);B.tone.setXYZ(c,...t[0].map((e,w)=>lerp(e,t[1][w],v)*.72));c++}
    G.instanceCount=c;B.place.needsUpdate=B.tone.needsUpdate=true
    if(sky==='fire'){S.fire=blaze(S.burn);S.group.add(S.fire)}else if(sky){S.group.add(weather(sky))}
    return S
  }
  // ---------------------------------------------------------------- cast
  function rig(id,ride){
    const key=(ride?'h':'')+id;let m=R.rigs.get(key);if(m)return m
    m=Workshop.model(castId(id),ride);m.mesh.castShadow=m.mesh.receiveShadow=true;m.phase=hash(id,3);m.walk=0;m.v=0;const tags=new Set;m.el={act:null,classList:{contains:c=>tags.has(c)},tags};m.who=id;roamAction.sheen(m);R.scene.add(m.root);m.root.visible=false;R.rigs.set(key,m);return m
  }
  // o: v speed, act [move,k], bow, speak, kneel, armed, y
  function stand(m,x,z,face,dt,o={}){
    const v=o.v||0;m.root.visible=true;m.root.position.set(x,o.y??R.set.h(x,z)+(sets[R.set.name].paved?.03:0),z);m.root.rotation.set(0,face,0,'YXZ');m.v=v;const going=v>.15;m.walk+=((going?1:0)-m.walk)*Math.min(1,dt*9);if(dt>1)m.walk=going?1:0
    m.phase+=v*Math.min(dt,.1)/Workshop.gait(!!m.ride,Math.max(.6,v)).length;m.el.tags[going?'add':'delete']('moving');Workshop.pose(m,R.clock+m.who,m.walk,o.bow||0,!!o.speak,m.phase)
    if(o.act||o.armed){m.person.scale.setScalar(1);duelStage.pose(m.el,m,performance.now());if(m.drawn)m.drawn.scale.setScalar(1);else m.gear.scale.setScalar(1);if(o.act)roamAction.still(m,o.act[0],clamp(o.act[1]))}
    else{if(m.drawn)m.drawn.scale.setScalar(.001);m.gear.scale.setScalar(1);roamAction.rest(m)}
    if(o.kneel){const k=smooth(o.kneel);m.person.position.y=lerp(m.person.position.y,.07+.42*(m.long||1),k);m.body.rotation.x+=.16*k;m.neck.rotation.x+=.22*k*(o.proud?-.6:1)
      for(const l of m.legs){l.leg.rotation.set(-.05*k,0,l.s*.10);l.shin.rotation.set(1.62*k,0,0);l.foot.rotation.set(.5*k,0,0)}
      if(!o.armed){for(const a of m.arms){a.arm.rotation.set(.62*k,0,a.s*.16);a.elbow.rotation.set(-.75*k,a.s*.6*k,0)}m.gear.scale.setScalar(.001);if(m.drawn)m.drawn.scale.setScalar(.001)}}
    if(m.who!==undefined)dot(x,m.root.position.y,z,m.ride?2.6:1.3)
  }
  const dot=(x,y,z,s=1.25)=>{const b=R.blob;if(b.n<b.max)b.a.setXYZW(b.n++,x,y+.05,z,s)}
  function man(side,x,z,face,clip='idle',t=0,up=0,tilt=0){
    if(clip==='lift')clip='slash'
    const c=R.camera.position,d=Math.hypot(x-c.x,z-c.z);if(d<1.5)return;const y=R.set.h(x,z);R.men?.push([{ours:12,theirs:20,guard:16}[side],x,y+up,z,face,tilt,clip,t]);R.troops[side].add(x,y+up,z,face,tilt,clip,t,d<(phone?8:12)?1:d>40?2:0);if(d<60)dot(x,y,z)
  }
  // Ranks standing or moving as one, with a little human untidiness.
  function ranks(side,x,z,cols,rows,o={}){
    const g=o.gap||1.5,lim=phone?.6:1,face=o.face||0;rows=Math.max(1,Math.round(rows*lim));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i-(cols-1)/2)*g+(hash(i,j+3)-.5)*.35,v=j*g+(hash(j,i+9)-.5)*.35,p=hash(i*3,j*7);if(o.skip?.(x+u,z-v))continue
      const clip=o.up&&p<.45?'lift':o.clip==='fight'?(p<.5?'slash':'thrust'):o.clip||'idle';man(side,x+u,z-v,face+(hash(i,j)-.5)*.12,clip,clip==='lift'?.13+.05*Math.sin(R.clock*4+p*6):clip==='run'?R.clock*(o.rate||1.35)+p:clip==='idle'?R.clock*.3+p:clip==='cheer'?.5+.5*Math.sin(R.clock*3+p*6):(R.clock*.85+p)%1.25)}
  }
  function hide(){for(const m of R.rigs.values())m.root.visible=false;for(const f of R.flags)f&&(f.g.visible=false);R.shaft.visible=false}
  // ---------------------------------------------------------------- the camera
  function look(px,py,pz,tx,ty,tz,fov=36){
    const c=R.camera,tall=c.aspect<1,up=R.set.name==='river'?Math.max(0,R.set.h(tx,tz)):0;py+=up;ty+=up;c.fov=tall?Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1.85,.95/c.aspect**.55))*360/Math.PI:fov;c.position.set(px,Math.max(py,R.set.h(px,pz)+.5),pz);c.lookAt(tx,ty,tz);c.updateProjectionMatrix();R.at=[tx,0,tz]
  }
  // Conversations are watched from 45 degrees above and off to the left. H: metres of picture from top to bottom.
  function above(x,z,H,k,yaw=.70){const d=H*lerp(1.05,.97,smooth(k))/(2*Math.tan(13*Math.PI/180))*Math.SQRT1_2,a=yaw-.07*smooth(k);look(x-Math.sin(a)*d,.8+d,z+Math.cos(a)*d,x,.8,z,26)}
  // Two files facing each other; whoever speaks is nearest the middle of the picture.
  function facing(A,B,shot,dt,z0,more){let l=A,r=B;if(!r.length&&l.length>1){const n=Math.ceil(l.length/2);[l,r]=[A.slice(0,n),A.slice(n)]}if(!l.length)[l,r]=[r,l];const lone=!r.length,gx=lone?0:.92,at={};for(const [f,q] of [[l,-1],[r,1]])f.forEach((m,i)=>{const x=q*gx,z=z0+(i-(f.length-1)/2)*1.12;at[m.who]=[x,z];stand(m,x,z,lone?-.35:q<0?.95:-1.25,dt,{speak:shot.who===m.who,...more?.(m,q,i)})});const p=at[shot.who]||[0,z0],n=Math.max(l.length,r.length);return [p[0]*.45,z0+(p[1]-z0)*.45,lone?3.3:3.9+.55*(n-1)]}
  const drift=(k,a,b)=>a.map((v,i)=>lerp(v,b[i],k))
  const houseOf=l=>{let f=factions[l[0]?.who];if(f==='동탁'&&R.lone)f='여포';return HOUSE[f]?f:'촉'}
  // ---------------------------------------------------------------- shots. Each sets up once and then answers (k, dt, t).
  const spread=(n,gap)=>Array.from({length:n},(_,i)=>(i-(n-1)/2)*gap)
  const kinds={
    wide(A,B){const h=houseOf(A),side=B.length?1:0,S=R.set;return (k,dt)=>{
      const toWall=S.wallZ!==undefined,f=toWall?Math.PI:0;if(S.name==='river'){ranks('ours',0,13,9,2,{face:Math.PI,gap:1.7});for(let i=0;i<4;i++)flag(i,h,-9+i*6,S.h(-9+i*6,8),8,6)}
      else{ranks('ours',S.name==='pass'?-6:-9,-4,8,6,{face:f});ranks('guard',S.name==='pass'?8:8,-4,7,5,{face:f});if(side)ranks('theirs',0,-24,22,3,{face:0});for(let i=0;i<6;i++){const x=-14+i*5.6,z=-3.2;flag(i,i%2&&side?houseOf(B):h,x,S.h(x,z),z,6)}}
      A.forEach((m,i)=>stand(m,spread(A.length,2.4)[i],S.name==='river'?7:1.5,S.name==='river'?Math.PI:f,dt));const p=drift(smooth(k),[-24,11,30],[9,6,23]);look(...p,...drift(k,[2,3,-12],[-1,2.5,-9]),40)}},
    march(A){const h=houseOf(A),S=R.set;return (k,dt,t)=>{const x=-13+t*1.7,z=S.name==='river'?9:0;A.forEach((m,i)=>stand(m,x-i*2.7,z+(i%2?1.5:0),Math.PI/2,dt,{v:1.7}));for(let j=0;j<(phone?16:26);j++)for(let i=0;i<3;i++)man(i%2?'ours':'guard',x-A.length*2.7-2-j*1.7,z-1.6+i*1.5,Math.PI/2,'run',R.clock*.62+hash(j,i)*.25)
      for(let i=0;i<4;i++)flag(i,h,x-A.length*2.7-1-i*8,S.h(x-9-i*8,z-2.3),z-2.4,5.4);look(x+4.4-k*2,1.5+k*.6,z+5.4,x-1.2,1.72,z,36)}},
    charge(A,B,shot){const h=houseOf(A),e=houseOf(B);return (k,dt,t)=>{const x=-26+t*6.2;A.forEach((m,i)=>stand(m,x-Math.abs(i-(A.length-1)/2)*1.6,spread(A.length,2.7)[i],Math.PI/2,dt,{v:6.2,act:i%3===0?['n1',.18+.75*((t*.62)%1)]:i%3===1?['roar',.55+.1*Math.sin(t*3)]:['n3',.1+.5*((t*.5)%1)],armed:true}));for(let i=0;i<(phone?44:96);i++){const u=hash(i,3)*30,z=(hash(i,8)-.5)*26;if(Math.abs(z)<3.2&&u<4)continue;man('ours',x-3-u,z,Math.PI/2,'run',R.clock*1.6+hash(i,2))}
      if(B.length)B.forEach((m,i)=>stand(m,x+21-t*1.2,spread(B.length,2.7)[i],-Math.PI/2,dt,{armed:true}));ranks('theirs',x+26-t*1.6,9,2,12,{face:-Math.PI/2,clip:'thrust'})
      flag(0,h,x-5,R.set.h(x-5,-4),-4,5.6);flag(1,h,x-8,R.set.h(x-8,4),4.6,5.6);if(B.length)flag(2,e,x+27-t*1.6,R.set.h(x+20,-6),-6,5.6);const c=smooth(k);const sd=shot.text.length%2?-1:1;look(x+lerp(5.4,4.1,c),lerp(.95,1.25,c),sd*lerp(3.3,2.4,c),x-.5,1.78,.1*sd,42)}},
    pose(A){const S=R.set,z0=S.name==='river'?9:0;return (k,dt,t)=>{stand(A[0],0,z0,.35,dt,{armed:true,act:[['n1',.50],['n3',.44],['roar',.62],['n5',.56]][A[0].who%4]});for(let i=0;i<34;i++){const x=(hash(i,2)-.5)*24,z=z0-5-hash(i,5)*13,c=['slash','thrust'][i%2],q=(R.clock*.8+hash(i,7))%1.2;man('ours',x-.8,z,Math.PI/2,c,q);man('theirs',x+.8,z,-Math.PI/2,i%3?c:'reel',(q+.5)%1.2)}flag(0,houseOf(A),-3.4,S.h(-3.4,z0-5),z0-5,5.6);const s=smooth(k),a=lerp(-.35,.15,s);look(Math.sin(a)*3.1,lerp(.75,.95,s),z0+Math.cos(a)*3.1,0,1.10,z0,38)}},
    joust(A,B){let last=-1;return (k,dt,t)=>{const w=2.6,q=(t%w)/w,n=Math.floor(t/w),s=n%2?-1:1,x=s*lerp(-13,13,q);if(q>.44&&n!==last){last=n;clang()}stand(A[0],x,.95*s,s*Math.PI/2,dt,{v:9,armed:true,act:q>.26&&q<.66?['n1',(q-.26)/.4]:null});stand(B[0],-x,-.95*s,-s*Math.PI/2,dt,{v:9,armed:true,act:q>.26&&q<.66?['n2',(q-.26)/.4]:null});rows(A,B);look(Math.sin(t*.22-.3)*8.4,1.9+k*.6,Math.cos(t*.22-.3)*8.4,0,1.7,0,38)}},
    clash(A,B){const plan=[['n1','parry'],['parry','n3'],['n4','parry'],['n5','n2']];let last=-1,from;return (k,dt,t)=>{if(window.cineStill){from??=t;t=3.28+.82*.47+(t-from)}const w=.82,n=Math.floor(t/w),q=(t%w)/w,[a,b]=plan[n%4];if(q>.45&&n!==last){last=n;clang()}const g=A[0]&&B[0]?1.02+.12*Math.cos(q*TAU):1;stand(A[0],-g,0,Math.PI/2,dt,{armed:true,act:[a,q]});if(B[0])stand(B[0],g,.12,-Math.PI/2,dt,{armed:true,act:[b,q]});A.slice(1).forEach((m,i)=>stand(m,-4.6-i,-3-i*1.6,1.3,dt,{armed:true,act:['n2',(t*.7+i*.3)%1]}));B.slice(1).forEach((m,i)=>stand(m,4.6+i,-3-i*1.6,-1.3,dt,{armed:true,act:['n3',(t*.7+i*.4)%1]}))
      melee();const a0=window.cineStill?.72:-.55+t*.17,r=window.cineStill?3.7:4.9;look(Math.sin(a0)*r,window.cineStill?1.0:1.35+k*.5,Math.cos(a0)*r,0,window.cineStill?1.28:1.18,0,window.cineStill?42:36)}},
    talk(A,B,shot){const z0=R.set.name==='river'?9:1.2;return (k,dt)=>{const [x,z,H]=facing(A,B,shot,dt,z0);court(z0,houseOf([...A,...B]));above(x,z-.25,H,k)}},
    close(A,B,shot){const z0=R.set.name==='river'?9:1;return (k,dt)=>{stand(A[0],0,z0,-.35,dt,{speak:shot.who===A[0].who});court(z0,houseOf(A));above(0,z0-.2,3.1,k,.55)}},
    fire(A){const S=R.set,river=S.name==='river',z0=river?8.5:4;return (k,dt,t)=>{R.lamp.intensity=(river?500:260)*(1+.25*Math.sin(t*13)*Math.sin(t*7.3));R.lamp.position.set(0,6,river?-8:-8);A.forEach((m,i)=>stand(m,spread(A.length,1.6)[i]-1.4,z0,Math.PI-.25+i*.2,dt));for(let i=0;i<(phone?26:56)&&!river;i++){const u=hash(i,4)*TAU,r=4+t*2.6*(.6+hash(i,6))+hash(i,7)*8;man('theirs',Math.cos(u)*r,-9+Math.sin(u)*r*.5,Math.atan2(Math.cos(u),Math.sin(u)*.5),i%7===0?'fly':'run',R.clock*1.5+hash(i,1),i%7===0?.15:0,i%7===0?-1.4:0)}
      S.ships.forEach((s,i)=>{s.g.position.y=-Math.max(0,k-.35)*s.s*(i%2?.12:.05);s.g.rotation.z=.05*Math.sin(t+i)+(i%2?.1*k:0)});look(...drift(smooth(k),river?[-9,5,18]:[-7,2.6,13],river?[7,7.5,16]:[5,3.6,11.5]),river?2:.5,2.5,river?-20:-8,42)}},
    flood(A,B){const S=R.set;return (k,dt,t)=>{R.air.water.position.y=lerp(-1.4,1.25,smooth(k*1.25));for(let i=0;i<(phone?40:90);i++){const x=-16+hash(i,3)*34+t*2.2*hash(i,5),z=-16+hash(i,9)*18,deep=R.air.water.position.y>.7;man('theirs',x,z,Math.PI/2+hash(i,1)-.5,deep&&i%2?'fly':'run',R.clock*1.2+hash(i,2),deep&&i%2?.7+.15*Math.sin(t*3+i):0,deep&&i%2?-1.2:0)}
      A.forEach((m,i)=>stand(m,-3+i*1.8,17,Math.PI,dt,{y:3.2}));if(A.length){if(!S.knoll){S.knoll=new T.Mesh(new T.CylinderGeometry(6,10,4,24),R.set.group.children[0].material.clone());S.knoll.material=new T.MeshStandardMaterial({color:0x5a5238,roughness:1});S.knoll.position.set(-1,1.2,17.5);S.knoll.receiveShadow=true;S.group.add(S.knoll)}}
      look(...drift(smooth(k),[-8,6.2,25],[-4,7.4,23]),2,1.6,-6,40)}},
    kneel(A,B,shot){return (k,dt,t)=>{const [x,z,H]=facing(A,B,shot,dt,.6,(m,q)=>B.includes(m)?{kneel:clamp(t*1.4),proud:true}:{});court(.6,houseOf(A));above(x,z-.2,H,k)}},
    blade(A,B){let cut=false;return (k,dt,t,host)=>{
      const done=k>.60;if(!done){stand(B[0],.35,.1,.35,dt,{kneel:1,proud:true});stand(A[0],-.5,-1.25,.55,dt);ranks('guard',0,-5.5,10,1,{face:0});flag(0,houseOf(B),1.9,0,-3,4.4);look(-1.9+k*1.2,1.15,5.4-k*.6,.3,1.5,-.4,34)}
      else{if(!cut){cut=true;host.classList.add('dark');clang(true);setTimeout(()=>host.classList.remove('dark'),1100)}const q=clamp((k-.68)/.2),f=flag(0,houseOf(B),4.5,0,-3,6);f.g.rotation.z=-1.5*q*q;look(1.4,1.1+(1-q)*.8,5.2,6.6,2.1-1.3*q,-3,36)}}},
    flag(A){const S=R.set,h=houseOf(A);return (k,dt,t)=>{const z0=S.name==='river'?8:-2,f=flag(0,h,0,S.h(0,z0),z0,8.4,1.15);f.cloth.position.y=lerp(1.6,7,smooth(k*1.7));if(S.wallZ!==undefined)for(let i=0;i<8;i++){const x=(i-3.5)*8;flag(i+1,h,x,7,S.wallZ+.6,4.4)}A.forEach((m,i)=>stand(m,spread(A.length,1.9)[i]+(A.length===1?1.5:0),z0+2.6,.1,dt,{}));if(S.name!=='river')ranks('ours',0,z0-3.5,12,7,{clip:'idle',up:k>.38,face:0});else ranks('ours',-9,14,5,2,{up:true,face:2.6})
      const s=smooth(k);look(lerp(-5.6,-2.6,s),lerp(1.5,2.6,s),z0+lerp(9,11.4,s),.3,lerp(2,4.2,s),z0,40)}},
    ride(A){const S=R.set;return (k,dt,t)=>{const x=2+t*2.3,z0=S.name==='river'?9:0;A.forEach((m,i)=>stand(m,x-i*2.1,z0+(i%2?1.9:-.4*i),Math.PI/2,dt,{v:2.3}));if(A.length>2)for(let i=0;i<30;i++)man('ours',x-3-Math.floor(i/3)*1.8,z0-6.5-i%3*1.5,Math.PI/2,'run',R.clock*.8+hash(i,1));look(-6.5,1.3+k*2.6,z0+2.9,x+3,1.9+k*.8,z0,34)}},
    arrows(A,B){const S=R.set;return (k,dt,t)=>{A.forEach((m,i)=>stand(m,-12,1+spread(A.length,2)[i],Math.PI/2,dt,{armed:true,act:['roar',clamp(t)]}));ranks('ours',-17,8,5,9,{face:Math.PI/2,clip:t%2<.8?'thrust':'idle'});for(let i=0;i<(phone?40:80);i++){const p=hash(i,4),x=16+hash(i,5)*13,z=(p-.5)*20,hit=t>1.5+hash(i,6)*3&&i%3;man('theirs',x-(hit?0:t*.9),z,-Math.PI/2,hit?'fly':i%2?'run':'idle',hit?p:R.clock*1.3+p,hit?.14:0,hit?-1.45:0)}B.forEach((m,i)=>stand(m,12.5-t*.4,spread(B.length,2.4)[i],-Math.PI/2,dt,{armed:true,v:.4,act:['parry',(t*.9+i*.3)%1]}))
      const a=R.shaft.geometry.attributes;for(let i=0;i<120;i++){const q=((t*.62+hash(i,2))%1),sx=-15+hash(i,8)*5,ex=11+hash(i,12)*14,z=(hash(i,14)-.5)*18,H=9+hash(i,3)*3;a.spot.setXYZW(i,lerp(sx,ex,q),1.6+4*H*q*(1-q),z,1);a.aim.setXYZ(i,ex-sx,4*H*(1-2*q),0)}R.shaft.geometry.instanceCount=120;a.spot.needsUpdate=a.aim.needsUpdate=true;R.shaft.visible=true;look(...drift(smooth(k),[4,2,15],[1,2.8,13.5]),3,3.6,0,46)}},
    sail(A){const S=R.set,lead=S.ships[0];if(!lead)throw Error('No ships here');lead.g.scale.setScalar(13);return (k,dt,t)=>{S.ships.forEach((s,i)=>{const x=s.x-8+t*2.1;s.g.position.set(x,.12*Math.sin(t*1.1+i)-.1,s.z-6);s.g.rotation.set(.025*Math.sin(t*.9+i),0,.018*Math.sin(t*1.2+i));s.g.userData.sails.forEach((q,n)=>q.rotation.y=.42+.05*Math.sin(t+n))});const g=lead.g.position;A.slice(0,3).forEach((m,i)=>stand(m,g.x+[4.4,2.7,5.9][i],g.z+[2.75,2.95,2.3][i],[.55,.25,.8][i],dt,{y:g.y+3.55}));for(let i=0;i<4;i++)flag(i,houseOf(A),g.x-14-i*9,1,g.z-9-i*7,.01,.01)
      const s=smooth(k);look(g.x+lerp(8,6.4,s),lerp(5.9,5.5,s),g.z+lerp(9.6,7.0,s),g.x+4.2,lerp(4.75,4.7,s),g.z+2.6,34);R.at[1]=g.y+3.55}},
    bow(A,B,shot){const z0=R.set.name==='river'?9:0;return (k,dt,t)=>{const b=Math.sin(clamp((t-.7)/2.4)*Math.PI),[x,z,H]=facing(A,B,shot,dt,z0,()=>({bow:b}));court(z0,houseOf(A));above(x,z-.2,H,k)}},
    fall(A,B,shot,){const S=R.set;return (k,dt,t,host)=>{stand(A[0],0,S.name==='river'?9:0,.35,dt,{armed:true,kneel:clamp(t*.7),speak:shot.who===A[0].who&&k<.7});R.canvas.style.filter=`grayscale(${(smooth(k)*.75).toFixed(2)}) brightness(${(1-.25*smooth((k-.6)*2.5)).toFixed(2)})`;for(let i=0;i<16;i++){const a=i/16*TAU,r=6+hash(i,2)*2;man('theirs',Math.cos(a)*r,Math.sin(a)*r+(S.name==='river'?9:0),Math.atan2(-Math.cos(a),-Math.sin(a)),'idle',R.clock*.3+hash(i,1))}flag(0,houseOf(A),-2.2,0,(S.name==='river'?9:0)-1.4,5.6);const s=smooth(k),z=S.name==='river'?9:0;look(lerp(1.3,2.0,s),lerp(1.35,2.9,s),z+lerp(3.2,5.0,s),0,lerp(.95,.85,s),z,34)}}
  }
  // Guards and banners just behind the talkers, inside the high frame.
  function court(z0,h){const S=R.set;if(S.name==='river'){for(let i=0;i<3;i++)flag(i,h,-5+i*5,S.h(-5+i*5,5),4.6,5.5);return}ranks('guard',-.4,z0-3.1,5,1,{gap:1.25});for(const s of [0,1]){const x=s?3.4:-2.2,z=z0-(s?2.2:3.9);flag(s,h,x,S.h(x,z),z,4.4)}}
  function behind(z0,h){const S=R.set;if(S.name==='river'){for(let i=0;i<3;i++)flag(i,h,-5+i*5,S.h(-5+i*5,5),4.6,5.5);return}ranks('guard',-4.6,z0-5,3,2,{gap:1.35});ranks('guard',4.6,z0-5,3,2,{gap:1.35});for(const s of [0,1]){const x=s?3.1:-3.1;flag(s,h,x,S.h(x,z0-4.4),z0-4.4,5.6)}}
  function rows(A,B){ranks('ours',-5,-8,7,4,{face:.2});ranks('theirs',7,-8,7,4,{face:-.2});flag(0,houseOf(A),-4,0,-7.4,6);flag(1,houseOf(B),4,0,-7.4,6)}
  function melee(){for(let i=0;i<(phone?18:40);i++){const x=(hash(i,2)-.5)*32,z=-5-hash(i,5)*15,c=['slash','thrust'][i%2],t=(R.clock*.8+hash(i,7))%1.2;man('ours',x-.8,z,Math.PI/2,c,t);man('theirs',x+.8,z,-Math.PI/2,i%3?c:'reel',(t+.5)%1.2)}}
  function clang(heavy){if(!playing)return;tone(heavy?70:1180);if(!heavy)setTimeout(()=>tone(1480),45);const f=playing.root.querySelector('.filmFlash');f.animate([{opacity:heavy?.9:.42},{opacity:0}],{duration:heavy?700:170})}
  // ---------------------------------------------------------------- playing it
  function render(s,k,dt,t){
    for(const q of Object.values(R.troops))q.begin();R.blob.n=0;hide();R.lamp.intensity=0;s.run(k,dt,t,playing?.root||document.body);wave()
    for(const q of Object.values(R.troops))q.end();R.blob.m.geometry.instanceCount=R.blob.n;R.blob.a.needsUpdate=true
    const S=R.set,dark=S.hour<6||S.hour>19;if(dark&&!R.lamp.intensity){R.lamp.position.set(R.at[0]+2.6,4.2,R.at[2]+4.4);R.lamp.intensity=46+5*Math.sin(R.clock*9)*Math.sin(R.clock*5.1)}
    R.air.light(S.hour,R.at[0],0,R.at[2],R.clock,R.camera.position);if(S.sky==='rain'||S.sky==='snow'){R.sun.intensity*=.55}
    R.renderer.render(R.scene,R.camera)
  }
  function size(host){const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight,d=Math.min(phone?1.5:1.6,devicePixelRatio||1),c=R.canvas;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){R.renderer.setPixelRatio(d);R.renderer.setSize(w,h,false);R.camera.aspect=w/h}}
  function prepare(shot){
    const [n,h,w]=shot.set,mounted=['march','charge','joust','ride'].includes(shot.kind);if(R.set?.key!==[n,h,w]+'')build(shot.set)
    R.canvas.style.filter='';const cast=l=>l.map(id=>rig(id,mounted));for(const s of R.set.ships){s.g.scale.setScalar(s.s);s.g.position.set(s.x,0,s.z);s.g.rotation.set(0,0,0)}const D=sets[n];R.air.water.position.y=D.water??-6
    R.lone=shot.lone;const A_=cast(shot.a),B_=cast(shot.b),crest=shot.kind==='fire'?' ':(HOUSE[houseOf(A_.length?A_:B_)]||['漢'])[0];for(const s of R.set.ships)for(const q of s.g.userData.sails)for(const o of q.children){const map=o.material?.map,c=map?.image;if(!c?.getContext||c.width!==128||c.crest===crest)continue;const g=c.getContext('2d');g.clearRect(0,0,128,128);g.fillStyle='#ffe9b0';g.fillText(crest,64,70);c.crest=crest;map.needsUpdate=true}
    shot.run=kinds[shot.kind](A_,B_,shot)
  }
  // ---------------------------------------------------------------- shots path-traced in Blender beforehand
  // Each picture travels with a map of how every point in it moves with the bones beneath, and how far away it is.
  function screen(root){
    const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:false,antialias:false});if(!gl)return null
    canvas.className='filmPlate';root.prepend(canvas);const air=document.createElement('canvas'),g=air.getContext('2d');air.className='filmAir';canvas.after(air)
    const make=(k,t)=>{const h=gl.createShader(k);gl.shaderSource(h,t);gl.compileShader(h);return h},prog=gl.createProgram()
    gl.attachShader(prog,make(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'))
    gl.attachShader(prog,make(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 v;uniform sampler2D pic,map;uniform vec2 view,pan,cam;uniform float zoom,near,sway,dim;
      vec2 move(vec3 m){vec2 f=m.rg*2.-1.;f=sign(f)*max(abs(f)-.006,0.);f=sign(f)*f*f*.06;return f*min(1.,.011/max(length(f),1e-5));}
      vec3 at(vec2 q){vec2 e=vec2(.009,.016);vec3 m=texture2D(map,q).rgb*2.;m+=texture2D(map,q+e*vec2(1.,0.)).rgb+texture2D(map,q-e*vec2(1.,0.)).rgb+texture2D(map,q+e*vec2(0.,1.)).rgb+texture2D(map,q-e*vec2(0.,1.)).rgb;m+=texture2D(map,q+e*.7).rgb+texture2D(map,q-e*.7).rgb+texture2D(map,q+e*vec2(.7,-.7)).rgb+texture2D(map,q+e*vec2(-.7,.7)).rgb;return m*.1;}
      void main(){vec2 u=.5+pan+(v-.5)*view,q=u;for(int i=0;i<4;i++){vec3 m=at(q);float d=min(m.b*m.b-near,.05);q=.5+(u-.5)*(1.-zoom*(.55+d))+cam*d-move(m)*sway;}
      vec3 c=texture2D(pic,clamp(q,.001,.999)).rgb;float e=length((v-.5)*vec2(1.,.8));gl_FragColor=vec4(c*(1.-.34*smoothstep(.36,.78,e))*dim,1.);}`));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){canvas.remove();air.remove();return null}
    gl.useProgram(prog);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const at=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0)
    const U=n=>gl.getUniformLocation(prog,n),u=Object.fromEntries(['pic','map','view','pan','cam','zoom','near','sway','dim'].map(n=>[n,U(n)])),tex=[0,1].map(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,w] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,w);return t})
    gl.uniform1i(u.pic,0);gl.uniform1i(u.map,1);let shot,near=0,side=1,bits=[]
    return {
      show(s,pic,map,i){
        shot=s;side=i%2?-1:1;for(const [k,img] of [[0,pic],[1,map]]){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,tex[k]);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)}
        const c=document.createElement('canvas');c.width=16;c.height=9;const q=c.getContext('2d');q.drawImage(map,0,0,16,9);const d=q.getImageData(5,3,6,5).data;let m=0;for(let k=2;k<d.length;k+=4)m=Math.max(m,d[k]/255);near=m*m*.85
        const sky=s.set[2],n={rain:150,snow:120,fire:80,petal:46}[sky]||26;bits=Array.from({length:n},(_,k)=>[hash(k,1),hash(k,2),hash(k,3),hash(k,4)]);canvas.hidden=air.hidden=false
      },
      hide(){canvas.hidden=air.hidden=true},
      draw(k,t){
        const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight,d=Math.min(2,devicePixelRatio||1);for(const c of [canvas,air])if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
        const A=w/h/(16/9),e=smooth(k),vx=Math.min(1,A)*.93,vy=Math.min(1,1/A)*.93,free=(.95-vx)/2,fast=['charge','joust','clash','arrows'].includes(shot.kind),still=['talk','close','kneel','blade','fall','bow'].includes(shot.kind)
        const sway=fast?lerp(-.8,.9,k):['march','ride','flood','fire'].includes(shot.kind)?lerp(-1.4,2,k):.5-.5*Math.cos(t*1.45)
        gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(u.view,vx,vy);gl.uniform2f(u.pan,Math.max(-free,Math.min(free,side*lerp(-1,1,e)*(still?.035:.30))),shot.kind==='flag'&&A>1?(1-vy)/2*lerp(.85,.1,e):0);gl.uniform2f(u.cam,side*lerp(-1,1,e)*(still?.026:.055),lerp(.012,-.010,e));gl.uniform1f(u.zoom,lerp(.0,still?.075:.11,e));gl.uniform1f(u.near,near);gl.uniform1f(u.sway,sway);gl.uniform1f(u.dim,Math.min(1,t*3.2)*(shot.kind==='blade'?1-smooth((k-.6)/.16):1));gl.drawArrays(gl.TRIANGLES,0,3)
        const W=air.width,H=air.height,sky=shot.set[2];g.clearRect(0,0,W,H);g.globalCompositeOperation=sky==='fire'?'lighter':'source-over'
        for(const [a,b,c,z] of bits){
          const size=(.5+c)*H/540
          if(sky==='rain'){const y=(b+t*(1.5+c))%1.1-.05,x=(a-t*.10+2)%1;g.strokeStyle=`rgba(205,220,235,${.10+.22*c})`;g.lineWidth=size;g.beginPath();g.moveTo(x*W,y*H);g.lineTo(x*W-H*.010,y*H+H*(.05+.05*c));g.stroke();continue}
          let x,y,r=size*1.6,col
          if(sky==='snow'){x=a+t*.035*(1+c)+.012*Math.sin(t*1.3+z*30);y=b+t*(.06+.09*c);r=size*(1.1+1.9*c);col=`rgba(255,255,255,${.35+.5*c})`}
          else if(sky==='fire'){x=a+t*.05*(.4+c)+.02*Math.sin(t*2+z*20);y=b-t*(.08+.16*c);col=`rgba(255,${120+90*c|0},50,${.35+.6*Math.abs(Math.sin(t*3+z*9))})`;r=size*1.3}
          else if(sky==='petal'){x=a+t*.05*(1+c);y=b+t*(.04+.05*c);col='rgba(255,190,205,.8)';r=size*2.4}
          else{x=a+t*.012*(c-.3);y=b-t*.008*c;col=`rgba(255,238,205,${.10+.16*c})`}
          x=(x%1+1)%1;y=(y%1+1)%1;g.fillStyle=col;g.beginPath();g.ellipse(x*W,y*H,r,sky==='petal'?r*.5:r,t+z*6,0,7);g.fill()}
      },
      close(){gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove();air.remove()}
    }
  }
  const picture=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error('No picture '+src));i.src=src})
  const lengthOf=s=>Math.max({blade:7.5,joust:6,fall:7,flag:5.5,fire:5.5,flood:6}[s.kind]||4.4,1.9+s.text.length*.088)
  // Resolves when the last shot ends or the viewer skips. Without WebGL the same script is told on the painted stage.
  function play(text,title='',reel=''){
    const shots=parse(text);if(playing)return Promise.resolve()
    return new Promise(async done=>{
      const root=document.createElement('section');root.id='film';root.setAttribute('aria-label','이야기 영상');root.innerHTML=`<div class="filmFlash"></div><div class="filmBar top"><b></b><button class="filmSkip">건너뛰기</button></div><div class="filmBar low"><img alt="" hidden><p><b></b><span></span></p></div><div class="filmVeil"><b></b><small>장면을 준비하는 중…</small></div><i class="filmLine"></i>`
      root.querySelector('.top b').textContent=root.querySelector('.filmVeil b').textContent=title;document.body.append(root)
      const veil=root.querySelector('.filmVeil'),line=root.querySelector('.filmLine'),low=root.querySelector('.low'),img=low.querySelector('img');let ended=false,go=null,plates=null
      const ready=i=>reel&&typeof filmPlates!=='undefined'&&filmPlates.has(`${reel}-${i}`),kept=new Map(),fetchShot=i=>{if(!ready(i))return null;if(!kept.has(i)){const p=Promise.all([picture(`assets/film/${reel}-${i}.webp?2`),picture(`assets/film/${reel}-${i}-m.webp?2`)]);p.catch(()=>{});kept.set(i,p)}return kept.get(i)}
      playing={root,skip:()=>finish(),next:()=>go?.()};const key=e=>{if([' ','Enter','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();go?.()}else if(e.key==='Escape'){e.preventDefault();finish()}}
      function finish(){if(ended)return;ended=true;go?.();document.removeEventListener('keydown',key,true);root.classList.add('leave');setTimeout(()=>{plates?.close();close();root.remove();playing=null;done()},260)}
      root.querySelector('.filmSkip').onclick=e=>{e.stopPropagation();finish()};root.onclick=()=>go?.();document.addEventListener('keydown',key,true)
      try{
        await new Promise(r=>setTimeout(r,60));fetchShot(0);if(shots.some((_,i)=>ready(i)))plates=screen(root)
        let warm=false;const studio=async()=>{if(warm)return;warm=true;await open(root);size(root);if(ended){close();return}
        for(const s of shots)for(const id of [...s.a,...s.b]){rig(id,['march','charge','joust','ride'].includes(s.kind));if(ended)return;await new Promise(r=>setTimeout(r))}}
        if(!plates||!shots.every((_,i)=>ready(i)))await studio();if(ended)return
        for(let i=0;i<shots.length&&!ended;i++){
          const s=shots[i],pics=plates&&await Promise.resolve(fetchShot(i)).catch(()=>null);fetchShot(i+1);if(!pics)await studio();if(ended)return
          const fresh=pics?!i||shots[i-1].set+''!==s.set+'':!R.set||R.set.key!==s.set+'';if(fresh){veil.classList.add('on');if(i)await new Promise(r=>setTimeout(r,240))}
          if(R)R.canvas.hidden=!!pics;if(pics){plates.show(s,...pics,i);plates.draw(0,0)}else{plates?.hide();prepare(s);R.clock+=3;render(s,0,2,0);for(let w=0;w<3;w++)render(s,0,.016,0)}
          low.classList.toggle('tale',s.who===null);img.hidden=s.who===null;if(s.who!==null)img.src=face(s.who);low.querySelector('p b').textContent=s.name;low.querySelector('p span').textContent=s.text;low.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:360})
          veil.classList.remove('on');veil.classList.add('gone');tone(s.who===null?131:196)
          const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,total=lengthOf(s);let t=0,last=performance.now()
          await new Promise(next=>{go=()=>{go=null;next()};const tick=now=>{if(!go||ended)return;const dt=Math.min(.06,(now-last)/1000);last=now;if(!document.hidden){t+=dt;if(pics)plates.draw(calm?.5:Math.min(1,t/total),calm?1.2:t);else{R.clock+=dt;size(root);render(s,calm?.5:Math.min(1,t/total),dt,calm?1.2:t)}line.style.width=`${((i+Math.min(1,t/total))/shots.length*100).toFixed(1)}%`}if(t>=total){go=null;return next()}requestAnimationFrame(tick)};requestAnimationFrame(tick)})
        }
        finish()
      }catch(e){console.error(e);ended=true;document.removeEventListener('keydown',key,true);try{plates?.close();close()}catch{R=null}root.remove();playing=null;playScene(title||'이야기',shots.map(s=>[{river:'war',siege:'keep',palace:'court',town:'town',camp:'camp',pass:'cliff',forest:'forest',plain:'army'}[s.set[0]],s.who,s.text]),done)}
    })
  }
  // For tests: hold one shot at one moment.
  async function hold(host,text,i,k,log){if(!R)await open(host);size(host);const s=parse(text)[i];prepare(s);const t=lengthOf(s)*k,n=24;render(s,0,2,0);for(let j=1;j<=n;j++){R.clock+=t/n;if(log)R.men=[];render(s,k*j/n,t/n,t*j/n)}api.last={s,k,t};return s.text}
  // One small step further along the held shot, to learn how everything in it moves.
  function step(dt){const {s,k,t}=api.last,L=lengthOf(s);R.clock+=dt;R.men=[];render(s,k+dt/L,dt,t+dt)}
  const api={play,parse,hold,step,flagOf,close,sets,kinds,get playing(){return playing},get R(){return R}}
  return api
})()
