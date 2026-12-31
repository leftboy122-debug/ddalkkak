// The detailed figures of the open country, many at a time, on foot and in the saddle. Every move is recorded into a
// texture the first time a suit is needed; after that a man is a place, a heading, a frame, a size and a dye.
const fineCrowd=(()=>{
  const W=2048,foot={idle:[0,4,1],walk:[4,10,1],run:[14,10,1],slash:[24,8],thrust:[32,8],reel:[40,4],cheer:[44,4]},ride={idle:[0,4,1],walk:[4,10,1],run:[14,10,1],slash:[24,8],thrust:[32,8],reel:[40,4],cheer:[44,4]},FRAMES=48
  function pack(g,cell,held,long){
    const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uvl,b=g.attributes.skinIndex,ix=g.index,seen=new Map(),to=new Int32Array(p.count),keep=[]
    for(let i=0;i<p.count;i++){const h=held.has(b.getX(i)),s=h?long?.011:cell*.5:u.getZ(i)>19.5?cell*.45:cell,k=Math.round(p.getX(i)/s)+','+Math.round(p.getY(i)/(h&&long?cell*1.6:s))+','+Math.round(p.getZ(i)/s)+','+b.getX(i)+','+u.getZ(i)+','+(n.getZ(i)>0);let q=seen.get(k);if(q===undefined){q=keep.length;keep.push(i);seen.set(k,q)}to[i]=q}
    const out=[],N=ix?ix.count:p.count,at=i=>to[ix?ix.getX(i):i],used=new Set();for(let i=0;i<N;i+=3){const x=at(i),y=at(i+1),z=at(i+2);if(x!==y&&y!==z&&x!==z){const t=[x,y,z].sort((a,b)=>a-b).join();if(!used.has(t)){used.add(t);out.push(x,y,z)}}}
    return {keep,index:out}
  }
  const books=new Map(),keyOf=(model,mounted,cell,armed)=>[model,mounted?1:0,cell,armed?1:0].join('.')
  function record(model,mounted,cell,armed){
    const key=keyOf(model,mounted,cell,armed);if(books.has(key))return books.get(key)
    let suit;try{suit=Workshop.dress(model,mounted,true)}catch{suit=undefined}
    const m=Workshop.model(model,mounted,suit),g=m.mesh.geometry,A=g.attributes,{keep,index}=pack(g,cell,new Set([m.mesh.skeleton.bones.indexOf(m.nodes.gear)]),['glaive','serpent','spear','halberd','staff'].includes(m.suit.weapon)),V=keep.length,H=Math.ceil(V*FRAMES*2/W),data=new Float32Array(W*H*4),tags=new Set,el={act:null,classList:{contains:c=>tags.has(c)}};m.el=el
    const bones=m.mesh.skeleton.bones,inv=m.mesh.skeleton.boneInverses,E=bones.map(()=>new T.Matrix4())
    const shot=(frame,set)=>{m.held=null;set();m.root.updateMatrixWorld(true);bones.forEach((b,i)=>E[i].multiplyMatrices(b.matrixWorld,inv[i]))
      for(let k=0;k<V;k++){const i=keep[k],px=A.position.getX(i),py=A.position.getY(i),pz=A.position.getZ(i),nx=A.normal.getX(i),ny=A.normal.getY(i),nz=A.normal.getZ(i);let x=0,y=0,z=0,a=0,b=0,c=0;for(let e=0;e<4;e++){const w=A.skinWeight.getComponent(i,e);if(!w)continue;const M=E[A.skinIndex.getComponent(i,e)].elements;x+=w*(M[0]*px+M[4]*py+M[8]*pz+M[12]);y+=w*(M[1]*px+M[5]*py+M[9]*pz+M[13]);z+=w*(M[2]*px+M[6]*py+M[10]*pz+M[14]);a+=w*(M[0]*nx+M[4]*ny+M[8]*nz);b+=w*(M[1]*nx+M[5]*ny+M[9]*nz);c+=w*(M[2]*nx+M[6]*ny+M[10]*nz)}
        const l=Math.hypot(a,b,c)||1,o=(k+V*frame*2)*4,r=(k+V*(frame*2+1))*4;data[o]=x;data[o+1]=y;data[o+2]=z;data[r]=a/l;data[r+1]=b/l;data[r+2]=c/l}}
    const blade=on=>{if(m.drawn)m.drawn.scale.setScalar(on?1:.001);m.gear.scale.setScalar(m.drawn&&on?.001:1)}
    const stand=(t,walk,phase,v)=>{m.v=v;tags[walk?'add':'delete']('moving');Workshop.pose(m,t,walk,0,false,phase);m.person.scale.setScalar(1);if(armed||m.drawn)blade(armed)}
    const act=(kind,k)=>()=>{stand(0,0,0,0);for(let i=0;i<14;i++){el.act={kind,at:0,time:1000};duelStage.pose(el,m,k*1000)}blade(true)}
    if(armed)act('slash',0)();for(let i=0;i<4;i++)shot(i,()=>stand(i*.9,0,0,0));for(let i=0;i<10;i++)shot(4+i,()=>stand(i/10,1,i/10,mounted?1.5:1.25));for(let i=0;i<10;i++)shot(14+i,()=>stand(i/10,1,i/10,mounted?6.2:4.2))
    const full=(name,k)=>()=>{act('slash',0)();if(!mounted)roamAction.still(m,name,k)}
    for(let i=0;i<8;i++){const s=[0,.18,.34,.46,.53,.68,.84,1][i],t=[0,.14,.26,.35,.43,.6,.8,1][i];shot(24+i,mounted?act('slash',s):full(i%2?'n1':'n1',s));shot(32+i,mounted?act('thrust',t):full('n3',t))}
    for(let i=0;i<4;i++)shot(40+i,()=>{act('hurt',[.08,.24,.5,.9][i])();if(!mounted)m.person.rotation.set(0,0,0)});if(!mounted){m.person.rotation.set(0,0,0);m.person.position.x=m.person.position.z=0}for(let i=0;i<4;i++)shot(44+i,mounted?act('slash',.3):act('raise',.2+i*.22))
    m.root.userData.release();const geo={},take=(a,n)=>{const o=new Float32Array(V*n);keep.forEach((i,k)=>{for(let e=0;e<n;e++)o[k*n+e]=a.getComponent(i,e)});return new T.BufferAttribute(o,n)}
    for(const [n,k] of [['position',3],['normal',3],['uvl',3],['color',3],['finish',2]])geo[n]=take(A[n],k);const beast=new Set(m.ride?['horse','mane','tail','thFL','knFL','thFR','knFR','thBL','knBL','thBR','knBR'].map(n=>bones.indexOf(m.nodes[n])):[]);geo.dyed=new T.BufferAttribute(Float32Array.from(keep,i=>beast.has(A.skinIndex.getX(i))?0:1),1);geo.vid=new T.BufferAttribute(Float32Array.from(keep,(_,k)=>k),1);const wrap=suitPaint.pick(g,keep)
    const r={geo,index,data,H,V,wrap,model,tri:index.length/3};books.set(key,r);return r
  }
  const head='uniform highp sampler2D reel;uniform float count;attribute float vid,dyed;attribute vec4 spot,move,look;\nvec3 cell(float f,float k){int i=int(vid+count*(f*2.+k)+.5);return texelFetch(reel,ivec2(i%2048,i/2048),0).xyz;}\nvec3 both(float k){return mix(cell(move.x,k),cell(move.y,k),move.z);}\nmat3 turn(){float a=spot.w,c=cos(a),s=sin(a),t=move.w,ct=cos(t),st=sin(t);return mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,ct,st,0.,-st,ct);}\n'
  const make=(scene,{cap=60,raw=false,shadows=false,gain=1,limit=1e9}={})=>{
    const lots=new Map(),dyes=new Map();let budget=0,all=1e9
    function cloth(r,tex){
      const base=Workshop.materials().material,m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:.9});m.customProgramCacheKey=()=>'finefolk'+raw
      m.onBeforeCompile=s=>{base.onBeforeCompile(s);s.uniforms.reel={value:tex};s.uniforms.count={value:r.V}
        s.vertexShader=head+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
          if(look.x>=0.&&dyed>.5&&uvl.z>3.5&&uvl.z<19.5){float hi=max(vColor.r,max(vColor.g,vColor.b)),lo=min(vColor.r,min(vColor.g,vColor.b)),l=dot(vColor.rgb,vec3(.3,.59,.11));vColor.rgb=mix(vColor.rgb,look.rgb*(.12+2.1*l),.82*smoothstep(.10,.42,(hi-lo)/max(hi,.02)));if(l>.22)vColor.rgb=mix(vColor.rgb,look.rgb*.5+vec3(.05),.55);}`).replace('#include <beginnormal_vertex>','vec3 objectNormal=turn()*both(1.);').replace('#include <begin_vertex>','vec3 transformed=turn()*both(0.)*look.w+spot.xyz;')
        if(!s.vertexShader.includes('vUvl=uvl'))s.vertexShader=s.vertexShader.replace('vec3 transformed=','vUvl=uvl;vFinish=finish;vWrap=wrap;vec3 transformed=')
        // Dyed uniforms keep the colours of their house: only faces and hands are painted.
        s.vertexShader=s.vertexShader.replace('#include <project_vertex>','if(look.x>=0.&&dyed>.5&&uvl.z>3.5&&uvl.z<19.5)vWrap.zw=vec2(0.);\n#include <project_vertex>')
        if(raw)s.fragmentShader=s.fragmentShader.replace(/#include <(colorspace|encodings)_fragment>/,`gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb*${gain.toFixed(2)},0.,1.),vec3(1./2.2));`)}
      return m
    }
    function lot(model,mounted,cell,armed){
      const key=keyOf(model,mounted,cell,armed);let l=lots.get(key);if(l){suitPaint.hang(l.g,l.wrap,model);return l}if(!books.has(key)){if(budget<1)return null;budget--}
      const r=record(model,mounted,cell,armed),g=new T.InstancedBufferGeometry(),tex=new T.DataTexture(r.data,W,r.H,T.RGBAFormat,1015);tex.minFilter=tex.magFilter=1003;tex.generateMipmaps=false;tex.needsUpdate=true
      for(const k in r.geo)g.setAttribute(k,new T.BufferAttribute(r.geo[k].array,r.geo[k].itemSize));suitPaint.hang(g,r.wrap,model);g.setIndex(r.index);for(const k of ['spot','move','look'])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(35048));g.instanceCount=0
      const mesh=new T.Mesh(g,cloth(r,tex));mesh.frustumCulled=false;mesh.receiveShadow=shadows;if(shadows){mesh.castShadow=true;const d=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{reel:{value:tex},count:{value:r.V}},vertexShader:head+'void main(){vec3 p=turn()*both(0.)*look.w+spot.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'});mesh.customDepthMaterial=d}
      scene.add(mesh);l={mesh,g,tex,k:0,tri:r.tri,wrap:r.wrap};lots.set(key,l);return l
    }
    const dye=c=>{if(!c)return null;if(c.isColor)return c.fine??=new T.Color().setRGB(c.r,c.g,c.b,T.SRGBColorSpace);let v=dyes.get(c);if(!v){v=new T.Color(c);dyes.set(c,v)}return v}
    return {begin(records=1){budget=records;all=0;for(const l of lots.values())l.k=0},
      // False when the suit is not recorded yet: the caller may draw something plainer this once.
      put(model,x,y,z,yaw,clip,t,{mounted=false,cell=.075,armed=false,scale=1,color=null,tilt=0}={}){
        const l=lot(model,mounted,cell,armed);if(!l||l.k>=cap||all+l.tri>limit)return false;const [first,n,loop]=(mounted?ride:foot)[clip],f=loop?((t%1)+1)%1*n:Math.min(n-1.001,Math.max(0,t)*(n-1)),a=Math.floor(f),b=loop?(a+1)%n:Math.min(n-1,a+1),c=dye(color),G=l.g.attributes
        G.spot.setXYZW(l.k,x,y,z,yaw);G.move.setXYZW(l.k,first+a,first+b,f-a,tilt);G.look.setXYZW(l.k,c?c.r:-1,c?c.g:0,c?c.b:0,scale);l.k++;all+=l.tri;return true},
      end(){for(const l of lots.values()){l.g.instanceCount=l.k;l.mesh.visible=l.k>0;if(l.k)for(const k of ['spot','move','look'])l.g.attributes[k].needsUpdate=true}},
      warm(list){budget=1e3;for(const [model,o={}] of list)lot(model,!!o.mounted,o.cell||.075,!!o.armed)},
      free(){for(const l of lots.values()){scene.remove(l.mesh);l.g.dispose();l.tex.dispose();l.mesh.material.dispose();l.mesh.customDepthMaterial?.dispose()}lots.clear()},get triangles(){return all}}
  }
  make.triangles=(model,cell)=>record(model,false,cell,false).tri
  // A figure turned to stone: one instant of a suit, as plain geometry in the building kit's own terms.
  make.stone=(model,hex,layer,{scale=1,y=0,frame=0,cell=.045}={})=>{
    const r=record(model,false,cell,false),n=r.index.length,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*3),c=new T.Color(hex);for(let i=0;i<n;i++){const k=r.index[i],o=(k+r.V*frame*2)*4,q=(k+r.V*(frame*2+1))*4;P.set([r.data[o]*scale,r.data[o+1]*scale+y,r.data[o+2]*scale],i*3);N.set([r.data[q],r.data[q+1],r.data[q+2]],i*3);C.set([c.r,c.g,c.b],i*3);U[i*3+2]=layer}
    const g=new T.BufferGeometry();for(const [m,a] of [['position',P],['normal',N],['color',C],['uvl',U]])g.setAttribute(m,new T.BufferAttribute(a,3));return g
  }
  return make
})()
