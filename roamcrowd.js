// Hundreds of soldiers in a handful of draws. Each suit's moves are recorded once, frame by frame,
// into a texture; every man on the field then only needs a place, a heading and a frame number.
const roamCrowd=(()=>{
  const phone=matchMedia('(pointer:coarse)').matches,W=2048
  const clips={idle:[0,4,1.1],run:[4,10,1.5],slash:[14,8,1.6],thrust:[22,8,1.7],cheer:[30,6,1.2],fly:[36,4,1.7],reel:[40,4,1]},FRAMES=44
  // Merge near vertices and pack what is left.
  function pack(g,cell){
    const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uvl,b=g.attributes.skinIndex,w=g.attributes.skinWeight,c=g.attributes.color,f=g.attributes.finish,ix=g.index,seen=new Map(),to=new Int32Array(p.count),keep=[]
    for(let i=0;i<p.count;i++){const s=p.getY(i)>1.45?cell*.6:cell,k=Math.round(p.getX(i)/s)+','+Math.round(p.getY(i)/s)+','+Math.round(p.getZ(i)/s)+','+b.getX(i)+','+u.getZ(i)+','+(n.getZ(i)>0);let q=seen.get(k);if(q===undefined){q=keep.length;keep.push(i);seen.set(k,q)}to[i]=q}
    const out=[],N=ix?ix.count:p.count,at=i=>to[ix?ix.getX(i):i],used=new Map();for(let i=0;i<N;i+=3){const x=at(i),y=at(i+1),z=at(i+2);if(x!==y&&y!==z&&x!==z){const t=[x,y,z].sort((a,b)=>a-b).join();if(!used.has(t)){used.set(t,1);out.push(x,y,z)}}}
    return {keep,index:out,src:{p,n,u,b,w,c,f}}
  }
  const recorded=new Map()
  function record(model,cell){
    const key=model+'.'+cell;if(recorded.has(key))return recorded.get(key)
    const m=Workshop.model(model,false,Workshop.dress(model,false,true)),g=m.mesh.geometry,{keep,index,src}=pack(g,cell),V=keep.length,H=Math.ceil(V*FRAMES*2/W),data=new Float32Array(W*H*4)
    const tags=new Set,el={act:null,classList:{contains:c=>tags.has(c)}},M=new T.Matrix4(),bones=m.mesh.skeleton.bones,inv=m.mesh.skeleton.boneInverses,mats=bones.map(()=>new T.Matrix4()),v=new T.Vector3(),q=new T.Vector3(),s=new T.Vector3()
    const shot=(frame,set)=>{
      m.held=null;set();m.root.updateMatrixWorld(true);bones.forEach((b,i)=>mats[i].multiplyMatrices(b.matrixWorld,inv[i]))
      keep.forEach((i,k)=>{s.set(0,0,0);q.set(0,0,0);for(let e=0;e<4;e++){const w=src.w.getComponent(i,e);if(!w)continue;M.copy(mats[src.b.getComponent(i,e)]);v.set(src.p.getX(i),src.p.getY(i),src.p.getZ(i)).applyMatrix4(M);s.addScaledVector(v,w);v.set(src.n.getX(i),src.n.getY(i),src.n.getZ(i)).transformDirection(M);q.addScaledVector(v,w)}q.normalize();const o=(k+V*frame*2)*4,r=(k+V*(frame*2+1))*4;data.set([s.x,s.y,s.z,1],o);data.set([q.x,q.y,q.z,0],r)})
    }
    const stand=(t,walk,phase,v)=>{m.v=v;tags[walk?'add':'delete']('moving');Workshop.pose(m,t,walk,0,false,phase)}
    const act=(kind,k)=>()=>{stand(0,0,0,0);el.act={kind,at:0,time:1000};for(let i=0;i<14;i++){el.act={kind,at:0,time:1000};duelStage.pose(el,m,k*1000)}}
    for(let i=0;i<4;i++)shot(i,()=>{stand(i*.9,0,0,0);if(m.drawn)m.drawn.scale.setScalar(.001);m.gear.scale.setScalar(1)})
    for(let i=0;i<10;i++)shot(4+i,()=>stand(i/10,1,i/10,4.4))
    // Soldiers strike with the whole body too, and are thrown with loose limbs.
    const full=(name,k)=>()=>{act('slash',0)();roamAction.still(m,name,k)};for(let i=0;i<8;i++)shot(14+i,full('n5',[0,.18,.34,.46,.53,.68,.84,1][i]));for(let i=0;i<8;i++)shot(22+i,full('n3',[0,.14,.26,.35,.43,.6,.8,1][i]));for(let i=0;i<4;i++)shot(36+i,full('fly',i/4));for(let i=0;i<4;i++)shot(40+i,()=>{act('hurt',[.08,.24,.5,.9][i])();m.person.rotation.set(0,0,0)});m.person.rotation.set(0,0,0);m.person.position.x=m.person.position.z=0;for(let i=0;i<6;i++)shot(30+i,act('raise',.1+i/7))
    m.root.userData.release()
    const geo=new T.InstancedBufferGeometry(),take=(a,n)=>{const o=new Float32Array(V*n);keep.forEach((i,k)=>{for(let e=0;e<n;e++)o[k*n+e]=a.getComponent(i,e)});return new T.BufferAttribute(o,n)}
    geo.setAttribute('position',take(src.p,3));geo.setAttribute('normal',take(src.n,3));geo.setAttribute('uvl',take(src.u,3));geo.setAttribute('color',take(src.c,3));geo.setAttribute('finish',take(src.f,2));geo.setAttribute('vid',new T.BufferAttribute(Float32Array.from(keep,(_,k)=>k),1));geo.setIndex(index);const wrap=suitPaint.pick(g,keep);suitPaint.hang(geo,wrap,model)
    const tex=new T.DataTexture(data,W,H,T.RGBAFormat,1015);tex.minFilter=tex.magFilter=1003;tex.generateMipmaps=false;tex.needsUpdate=true
    const r={geo,tex,V,wrap,tri:index.length/3};recorded.set(key,r);return r
  }
  function clothOf(r){
    const base=Workshop.materials().material,m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:.8})
    m.customProgramCacheKey=()=>'crowd'
    m.onBeforeCompile=s=>{
      base.onBeforeCompile(s);s.uniforms.reel={value:r.tex};s.uniforms.count={value:r.V}
      s.vertexShader='uniform highp sampler2D reel;uniform float count;attribute float vid;attribute vec4 spot;attribute vec4 move;varying float vLit;\nvec3 cell(float f,float k){int i=int(vid+count*(f*2.+k)+.5);return texelFetch(reel,ivec2(i%2048,i/2048),0).xyz;}\nvec3 both(float k){return mix(cell(move.x,k),cell(move.y,k),move.z);}\nmat3 turn(){float a=spot.w,c=cos(a),s=sin(a),t=move.w,ct=cos(t),st=sin(t);return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,ct,st,0.,-st,ct);}\n'+
        s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=turn()*both(1.);').replace('#include <begin_vertex>','vec3 transformed=turn()*both(0.)+spot.xyz;')
    }
    return m
  }
  // One suit, two weights of cloth: close and far.
  function troop(scene,model,max){
    const lots=[[phone?.045:.03,phone?12:24],[phone?.10:.075,max],[phone?.17:.13,max]].map(([cell,n])=>{
      const r=record(model,cell);suitPaint.hang(r.geo,r.wrap,model);const g=new T.InstancedBufferGeometry();for(const [k,a] of Object.entries(r.geo.attributes))g.setAttribute(k,a);g.setIndex(r.geo.index)
      g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(n*4),4));g.setAttribute('move',new T.InstancedBufferAttribute(new Float32Array(n*4),4));g.instanceCount=0
      const mesh=new T.Mesh(g,clothOf(r));mesh.frustumCulled=false;mesh.receiveShadow=!phone;scene.add(mesh);return {mesh,g,n,k:0,tri:r.tri}
    })
    return {
      begin(){for(const l of lots)l.k=0},
      add(x,y,z,yaw,tilt,clip,t,near){
        let l=lots[near===2?2:near&&lots[0].k<lots[0].n?0:1];if(l.k>=l.n)return
        const [first,n]=clips[clip],loop=clip==='run'||clip==='idle'||clip==='fly',f=loop?((t%1)+1)%1*n:Math.min(n-1.001,Math.max(0,t)*(n-1)),a=Math.floor(f),b=loop?(a+1)%n:Math.min(n-1,a+1)
        l.g.attributes.spot.setXYZW(l.k,x,y,z,yaw);l.g.attributes.move.setXYZW(l.k,first+a,first+b,f-a,tilt);l.k++
      },
      end(){for(const l of lots){l.g.instanceCount=l.k;l.mesh.visible=l.k>0;l.g.attributes.spot.needsUpdate=l.g.attributes.move.needsUpdate=true}},
      close(){for(const l of lots){scene.remove(l.mesh);l.mesh.material.dispose();l.g.deleteAttribute('spot');l.g.deleteAttribute('move')}},
      get weight(){return lots.map(l=>l.tri)}
    }
  }
  return {troop,record,phone}
})()
