// Draws the open country around the traveller: terrain in shrinking tiles, water, woods, towns and sky.
const roam3D=(()=>{
  const {clamp,lerp,ease,hash,noise}=roamLand
  const phone=matchMedia('(pointer:coarse)').matches
  let renderer,scene,camera,sun,hemi,sky,water,ready,host,uniforms
  const VIEW=phone?1100:1700
  // ---------------------------------------------------------------- terrain
  const SEG=16,tiles=new Map(),queue=[]
  const tint={ // meadow, dry, wood-shade
    wei:[[.36,.42,.17],[.55,.46,.24]],shu:[[.23,.36,.14],[.36,.38,.18]],wu:[[.27,.42,.14],[.42,.45,.20]],jungle:[[.17,.36,.11],[.30,.38,.14]],
    steppe:[[.47,.47,.22],[.60,.52,.30]],desert:[[.74,.57,.33],[.80,.64,.40]],taiga:[[.30,.36,.20],[.46,.44,.28]],ice:[[.55,.60,.66],[.62,.66,.70]]
  }
  function build(size,i,j){
    const step=size/SEG,n=SEG+3,x0=i*size-step,z0=j*size-step,H=new Float32Array(n*n),info=[]
    for(let b=0;b<n;b++)for(let a=0;a<n;a++){const o={};H[b*n+a]=roamLand.ground(x0+a*step,z0+b*step,o);info.push(o)}
    const m=SEG+1,total=m*m+m*4,P=new Float32Array(total*3),N=new Float32Array(total*3),C=new Float32Array(total*3),W=new Float32Array(total*4)
    for(let b=0;b<m;b++)for(let a=0;a<m;a++){
      const k=(b*m+a),q=(b+1)*n+a+1,x=a*step,z=b*step,h=H[q],wx=x0+(a+1)*step,wz=z0+(b+1)*step
      P.set([x,h,z],k*3)
      const nx=H[q-1]-H[q+1],nz=H[q-n]-H[q+n],l=Math.hypot(nx,2*step,nz);N.set([nx/l,2*step/l,nz/l],k*3)
      const kind=roamLand.biome(wx,wz),slope=1-2*step/l,o=info[q],t=tint[kind],v=clamp(noise(wx/55,wz/55)*.7+noise(wx/16+9,wz/16)*.3)
      const shore=1-ease(.4,2,h),rock=ease(.13,.30,slope+(noise(wx/9,wz/9)-.5)*.1),road=o.road<30?1-ease(2,4.4,o.road):0
      const bare=clamp(Math.max(road*.95,shore*.9,ease(.25,.75,o.town+(noise(wx/7,wz/7)-.5)*.7)*.95*(o.town>0?1:0),ease(.62,.8,v)*(kind==='jungle'?.35:.6),kind==='desert'?.85:0))*(kind==='ice'?.25:1)
      const snow=kind==='ice'?clamp((1-rock*.6)*(1-road*.55)*ease(-.6,.4,h)*(.86+.2*noise(wx/24,wz/24))):ease(62,88,h+(noise(wx/30,wz/30)-.5)*22)*(1-rock*.55)*(kind==='jungle'?0:1)+(kind==='taiga'?ease(.30,.62,noise(wx/38,wz/38)*.6+noise(wx/11,wz/11)*.4)*.85*(1-road)*(h>1?1:0):0)
      W.set([clamp(1-bare-rock),bare*(1-rock),rock,snow],k*4)
      const g=v*.8;for(let c=0;c<3;c++)C[k*3+c]=lerp(t[0][c],t[1][c],g)*(kind==='desert'?.62:.46)
    }
    // Skirts hide the seams between tiles of different size.
    let s=m*m;const ring=[];for(let a=0;a<m;a++)ring.push(a);for(let b=0;b<m;b++)ring.push(b*m+m-1);for(let a=m-1;a>=0;a--)ring.push((m-1)*m+a);for(let b=m-1;b>=0;b--)ring.push(b*m)
    const drop=size*.05+.6,index=[]
    for(const k of ring){for(const [A,d] of [[P,3],[N,3],[C,3],[W,4]])for(let c=0;c<d;c++)A[s*d+c]=A[k*d+c];P[s*3+1]-=drop;s++}
    for(let b=0;b<SEG;b++)for(let a=0;a<SEG;a++){const k=b*m+a;(a+b)%2?index.push(k,k+m,k+1,k+1,k+m,k+m+1):index.push(k,k+m,k+m+1,k,k+m+1,k+1)}
    for(let r=0;r<ring.length-1;r++){const a=ring[r],b=ring[r+1],c=m*m+r,d=c+1;index.push(a,b,c,b,d,c)}
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('blend',new T.BufferAttribute(W,4));g.setIndex(index)
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,groundMaterial);mesh.position.set(i*size,0,j*size);mesh.receiveShadow=size<=128;mesh.matrixAutoUpdate=false;mesh.updateMatrix()
    return mesh
  }
  let groundMaterial
  function groundOf(tex){
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0,envMapIntensity:.25})
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{gGrass:{value:tex.grass},gEarth:{value:tex.earth},gRock:{value:tex.rock},gLeaf:{value:tex.leaf}})
      s.vertexShader='attribute vec4 blend;varying vec4 vB;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvB=blend;vP=(modelMatrix*vec4(position,1.)).xyz;')
      s.fragmentShader='uniform sampler2D gGrass,gEarth,gRock,gLeaf;varying vec4 vB;varying vec3 vP;\nvec3 two(sampler2D t,vec2 p){vec3 a=texture2D(t,p).rgb,b=texture2D(t,p*.137+.31).rgb,m=texture2D(t,p,9.).rgb;return (a/m)*mix(vec3(1.),b/m,.55);}\n'+
        s.fragmentShader.replace('#include <color_fragment>',`
          vec4 w=max(vB,0.);vec2 p=vP.xz;
          vec3 g=two(gGrass,p*.23),e=two(gEarth,p*.16),l=two(gLeaf,p*.12);
          vec3 r=two(gRock,vec2(p.x+p.y*.6,vP.y*1.1)*.075);
          float ge=dot(g,vec3(.33)),ee=dot(e,vec3(.33));
          // The taller texture wins at a border, so grass breaks up along the road.
          float a=w.x*(.35+ge),b=w.y*(.35+ee),c=w.z*1.4,top=max(a,max(b,c))-.22;a=max(a-top,0.);b=max(b-top,0.);c=max(c-top,0.);
          vec3 meadow=vColor.rgb*mix(g,l,.35),soil=mix(vec3(.30,.205,.115),vColor.rgb,.28)*e,stone=vec3(.20,.185,.16)*r;
          vec3 land=(meadow*a+soil*b+stone*c)/max(a+b+c,.001);
          float drift=.5+.5*sin(p.x*.34+p.y*.12+sin(p.y*.21)*1.6+ge*2.);land=mix(land,vec3(.60,.66,.75)*(.80+.17*ee+.10*drift+.10*ge),clamp(w.w*1.3-.15*ge,0.,1.));
          land*=1.-.35*smoothstep(.7,-.6,vP.y);
          diffuseColor.rgb=land;`)
    }
    return m
  }
  const keyOf=(s,i,j)=>s+','+i+','+j
  function want(x,z){
    const show=[],need=[]
    const visit=(size,i,j)=>{
      const cx=(i+.5)*size,cz=(j+.5)*size,d=Math.max(Math.abs(cx-x),Math.abs(cz-z))-size/2
      if(d>VIEW)return true
      const own=tiles.get(keyOf(size,i,j))
      if(size>32&&d<size*(phone?.75:1.05)){
        const start=show.length;let all=true
        for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]])if(!visit(size/2,i*2+a,j*2+b))all=false
        if(all)return true
        if(own){show.length=start;show.push(own);return true}
        need.push([d-size,size,i,j]);return false
      }
      if(own){show.push(own);return true}
      need.push([d,size,i,j]);return false
    }
    const S=1024;for(let j=Math.floor((z-VIEW)/S);j<=Math.floor((z+VIEW)/S);j++)for(let i=Math.floor((x-VIEW)/S);i<=Math.floor((x+VIEW)/S);i++)visit(S,i,j)
    need.sort((a,b)=>a[0]-b[0])
    return {show,need}
  }
  let shown=new Set()
  function terrain(x,z,budget){
    const {show,need}=want(x,z),t=performance.now()
    let made=0
    for(const [,size,i,j] of need){if(made&&performance.now()-t>budget)break;tiles.set(keyOf(size,i,j),Object.assign(build(size,i,j),{used:0}));made++}
    const now=new Set(show)
    for(const m of shown)if(!now.has(m))scene.remove(m)
    for(const m of now){if(!shown.has(m))scene.add(m);m.used=performance.now()}
    shown=now
    if(tiles.size>420){const old=[...tiles].filter(([,m])=>!now.has(m)).sort((a,b)=>a[1].used-b[1].used).slice(0,80);for(const [k,m] of old){m.geometry.dispose();tiles.delete(k)}}
    return need.length-made
  }
  // ---------------------------------------------------------------- woods: painted trees that turn to the viewer
  let trees,rocks,grass
  const woodCells=new Map(),W=48
  const groves={wei:[[0,.5],[2,.28],[3,.14],[7,.08]],shu:[[1,.4],[2,.2],[4,.25],[0,.15]],wu:[[0,.32],[4,.24],[3,.30],[7,.14]],jungle:[[5,.5],[0,.3],[4,.2]],steppe:[[0,1]],desert:[[5,.6],[6,.4]],taiga:[[1,.85],[2,.15]]}
  function grove(i,j){
    const k=i+','+j;let c=woodCells.get(k);if(c)return c
    c=[];const o={}
    for(let n=0;n<34;n++){
      const x=(i+hash(i*71+n,j*37))*W,z=(j+hash(j*53+n,i*29+7))*W,kind=roamLand.biome(x,z);if(kind==='ice')continue
      const dense=ease(.44,.68,noise(x/120+40,z/120)*.75+noise(x/37,z/37+4)*.25)*{wei:.62,shu:1,wu:.8,jungle:1.1,steppe:.10,desert:.09,taiga:.8}[kind]+.025
      if(hash(n*13+i,j*17+3)>dense)continue
      const h=roamLand.ground(x,z,o);if(h<1.4||h>78||o.road<6||o.town>.02)continue
      const e=roamLand.ground(x+2,z)-roamLand.ground(x-2,z),f=roamLand.ground(x,z+2)-roamLand.ground(x,z-2);if(Math.hypot(e,f)>4.4)continue
      let q=hash(n+i*3,j*5),t=0;for(const [a,b] of groves[kind]){t=a;if((q-=b)<0)break}
      c.push([x,h-.12,z,t,.78+hash(n,i+j)*.55,hash(i,n+j)>.5?1:-1])
    }
    woodCells.set(k,c);if(woodCells.size>1600)woodCells.delete(woodCells.keys().next().value)
    return c
  }
  let woodSpot='';const planted=new Map()
  function garden(key,list){list?planted.set(key,list):planted.delete(key);woodSpot=''}
  function woods(x,z){
    const i0=Math.round(x/W),j0=Math.round(z/W),key=i0+','+j0;if(key===woodSpot)return;woodSpot=key
    const R=phone?8:12,a=trees.geometry.attributes,max=a.place.count;let n=0
    const cells=[];for(let j=-R;j<R;j++)for(let i=-R;i<R;i++)if(i*i+j*j<R*R)cells.push([i*i+j*j,i,j]);cells.sort((p,q)=>p[0]-q[0])
    solid.length=0
    for(const l of planted.values())for(const t of l){if(n>=max)break;if(Math.hypot(t[0]-x,t[2]-z)>W*R)continue;a.place.setXYZW(n,t[0],t[1],t[2],t[4]);a.kind.setXY(n,t[3],t[5]);n++}
    for(const [d,i,j] of cells)for(const t of grove(i0+i,j0+j)){if(n>=max)break;a.place.setXYZW(n,t[0],t[1],t[2],t[4]);a.kind.setXY(n,t[3],t[5]);n++;if(d<5)solid.push([t[0],t[2],t[3]===6?.1:.42*t[4]])}
    trees.geometry.instanceCount=n;a.place.needsUpdate=a.kind.needsUpdate=true
  }
  const solid=[]
  // Kind: sheet column, height in metres, width in metres.
  const treeKinds=[[8.25,6.6],[8.6,6.88],[8.25,6.6],[7.75,6.2],[8.2,6.56],[8.5,6.8],[3,2.4],[7.4,5.92]]
  function plantTrees(map){
    const g=new T.InstancedBufferGeometry(),max=phone?2600:5200
    // Two crossed cards share one trunk.
    g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
    g.setAttribute('place',new T.InstancedBufferAttribute(new Float32Array(max*4),4));g.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array(max*2),2));g.instanceCount=0
    const m=new T.ShaderMaterial({uniforms:{...uniforms,map:{value:map},sizes:{value:treeKinds.map(a=>new T.Vector2(...a))}},side:T.DoubleSide,
      vertexShader:`attribute vec4 place;attribute vec2 kind;uniform vec2 sizes[8];uniform float uTime;uniform vec3 uEye;varying vec2 vU;varying float vD,vS,vH;
        void main(){vec2 s=sizes[int(kind.x+.5)]*place.w;float a=place.x*1.7+place.z*2.3;vec3 q=position;q.x*=s.y*kind.y;q.z*=s.y;q.y*=s.x;
        vec3 c=vec3(q.x*cos(a)-q.z*sin(a),q.y,q.x*sin(a)+q.z*cos(a));c.xz+=vec2(sin(uTime*1.3+place.x*.3),cos(uTime*1.1+place.z*.3))*.045*position.y*position.y*s.x*.3;
        vec3 w=place.xyz+c;vU=vec2((uv.x+kind.x)/8.,uv.y);vD=distance(uEye,w);vS=.86+.28*fract(sin(place.x*12.98+place.z*78.2)*43758.5);vH=position.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`uniform sampler2D map;uniform vec3 uSunColor,uSky,uHaze;uniform float uFar;varying vec2 vU;varying float vD,vS,vH;
        void main(){vec4 t=texture2D(map,vU,-.6);if(t.a<.42)discard;float n=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));if(smoothstep(4.5,10.,vD)<n)discard;vec3 c=mix(vec3(dot(t.rgb,vec3(.3,.6,.1))),t.rgb,.80)*vec3(1.62,1.52,1.36)*vS*(uSunColor*(.30+.26*vH)+uSky*(.30+.22*vH));
        c=mix(c,uHaze,1.-exp(-pow(vD/uFar,1.7)));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`})
    trees=new T.Mesh(g,m);trees.frustumCulled=false;scene.add(trees)
  }
  // Tufts of grass near the feet.
  let grassSpot='';const G=9,grassCells=new Map()
  function plantGrass(map){
    const g=new T.InstancedBufferGeometry(),max=phone?2600:5400
    g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
    g.setAttribute('place',new T.InstancedBufferAttribute(new Float32Array(max*4),4));g.setAttribute('tone',new T.InstancedBufferAttribute(new Float32Array(max*3),3));g.instanceCount=0
    const m=new T.ShaderMaterial({uniforms:{...uniforms,map:{value:map}},side:T.DoubleSide,
      vertexShader:`attribute vec4 place;attribute vec3 tone;uniform float uTime;uniform vec3 uEye,uFoot;varying vec2 vU;varying float vD,vH;varying vec3 vT;
        void main(){float a=place.x*7.7+place.z*3.1,s=place.w;vec3 q=position*vec3(s*2.3,s,s*2.3);vec3 c=vec3(q.x*cos(a)-q.z*sin(a),q.y,q.x*sin(a)+q.z*cos(a));
        float b=position.y*position.y*s;c.xz+=vec2(sin(uTime*2.1+place.x*.5+place.z*.2),cos(uTime*1.7+place.z*.6))*.13*b;
        vec2 push=place.xz-uFoot.xz;float n=length(push);c.xz+=push/max(n,.1)*b*.9*smoothstep(1.1,.2,n);
        vec3 w=place.xyz+c;vU=uv;vD=distance(uEye,w);vH=position.y;vT=tone;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`uniform sampler2D map;uniform vec3 uSunColor,uSky,uHaze;uniform float uFar;varying vec2 vU;varying float vD,vH;varying vec3 vT;
        void main(){vec4 t=texture2D(map,vU);if(t.a<.38+.5*smoothstep(26.,44.,vD))discard;float l=dot(t.rgb,vec3(.3,.6,.1));vec3 c=vT*(.55+l*2.2)*(uSunColor*(.18+.32*vH)+uSky*(.32+.16*vH));
        c=mix(c,uHaze,1.-exp(-pow(vD/uFar,1.7)));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`})
    grass=new T.Mesh(g,m);grass.frustumCulled=false;scene.add(grass)
  }
  function turf(x,z){
    const i0=Math.round(x/G),j0=Math.round(z/G),key=i0+','+j0;if(key===grassSpot)return;grassSpot=key
    const R=phone?4:5,a=grass.geometry.attributes,max=a.place.count;let n=0;const o={}
    for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){
      if(i*i+j*j>R*R+1)continue
      const ci=i0+i,cj=j0+j,k=ci+','+cj;let c=grassCells.get(k)
      if(!c){
        c=[];const h=(u,v)=>roamLand.ground(u,v,o),x0=ci*G,z0=cj*G,q=[h(x0,z0),h(x0+G,z0),h(x0,z0+G),h(x0+G,z0+G)]
        const kind=roamLand.biome(x0,z0),dense={wei:52,shu:56,wu:60,jungle:64,steppe:60,desert:4,taiga:16,ice:0}[kind]
        if(o.road<99||o.town>=0)for(let b=0;b<dense;b++){const u=hash(b+ci*9,cj*3),v=hash(cj+b*5,ci),px=x0+u*G,pz=z0+v*G,y=lerp(lerp(q[0],q[1],u),lerp(q[2],q[3],u),v);const f={};if(y<.9)continue;const real=roamLand.ground(px,pz,f);if(f.road<4.2||f.town>.1)continue;const t=tint[kind],m=clamp(noise(px/55,pz/55)*.7+noise(px/16+9,pz/16)*.3)*.8;if(m>.52&&hash(b,ci+cj)>.35)continue
          c.push([px,real-.04,pz,.32+hash(b,cj)*.5,...t[0].map((e,w)=>lerp(e,t[1][w],m)*.72)])}
        grassCells.set(k,c);if(grassCells.size>900)grassCells.delete(grassCells.keys().next().value)
      }
      for(const t of c){if(n>=max)break;a.place.setXYZW(n,t[0],t[1],t[2],t[3]);a.tone.setXYZ(n,t[4],t[5],t[6]);n++}
    }
    grass.geometry.instanceCount=n;a.place.needsUpdate=a.tone.needsUpdate=true
  }
  // ---------------------------------------------------------------- sky, light and water
  const hours=[ // hour, sun colour, sky light, haze, zenith
    [0,[.16,.22,.42],[.10,.14,.26],[.05,.07,.13],[.010,.018,.05]],[5,[.30,.28,.42],[.20,.22,.34],[.22,.20,.28],[.04,.06,.16]],[6.5,[1.5,.86,.46],[.48,.46,.52],[.86,.62,.46],[.20,.30,.52]],
    [9,[1.62,1.36,1.02],[.56,.66,.80],[.70,.78,.86],[.16,.34,.68]],[13,[1.72,1.56,1.30],[.60,.72,.90],[.66,.78,.90],[.12,.32,.72]],[17,[1.66,1.24,.80],[.56,.60,.70],[.84,.74,.62],[.20,.34,.62]],
    [18.7,[1.45,.62,.28],[.44,.38,.46],[.90,.50,.32],[.20,.20,.42]],[20,[.26,.26,.44],[.17,.19,.32],[.16,.15,.24],[.03,.05,.13]],[24,[.16,.22,.42],[.10,.14,.26],[.05,.07,.13],[.010,.018,.05]]]
  function daylight(hour,x,y,z){
    let k=hours.findIndex(h=>h[0]>hour)-1;if(k<0)k=0
    const a=hours[k],b=hours[k+1],t=(hour-a[0])/(b[0]-a[0]),q=n=>a[n].map((v,i)=>lerp(v,b[n][i],t))
    const s=q(1),l=q(2),h=q(3),e=q(4),day=hour>5.6&&hour<19.4,arc=day?(hour-5.6)/13.8*Math.PI:((hour+24-19.4)%24)/10.2*Math.PI,up=Math.max(.16,Math.sin(arc))
    uniforms.uSun.value.set(-Math.cos(arc)*.8,up,.42).normalize()
    uniforms.uSunColor.value.setRGB(...s);uniforms.uSky.value.setRGB(...l);uniforms.uHaze.value.setRGB(...h);uniforms.uZenith.value.setRGB(...e);uniforms.uNight.value=day?0:clamp(Math.min(Math.abs(hour-19.4),Math.abs(hour-5.6))*1.2)
    sun.color.setRGB(...s);sun.intensity=1.9;hemi.color.setRGB(...l);hemi.groundColor.setRGB(l[0]*.55,l[1]*.5,l[2]*.38);hemi.intensity=1.25
    roamKit.uniforms.uLamp.value=ease(17.2,19.2,hour)+1-ease(5.4,7,hour);scene.environmentIntensity=clamp(l[1]*.7,.08,.55);scene.fog.color.setRGB(...h)
    sun.target.position.set(x,y,z);sun.position.set(x,y,z).addScaledVector(uniforms.uSun.value,70)
  }
  function heavens(){
    sky=new T.Mesh(new T.SphereGeometry(1,32,18),new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,depthTest:false,
      vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*500.,1.);gl_Position=p.xyww;}',
      fragmentShader:`precision highp float;varying vec3 vD;uniform vec3 uSun,uSunColor,uSky,uHaze,uZenith;uniform float uTime,uNight;uniform sampler2D uNoise;
        void main(){vec3 d=normalize(vD);float u=max(d.y,0.);vec3 c=mix(uHaze,uZenith,pow(clamp(u*1.9,0.,1.),.62));float s=max(dot(d,uSun),0.);
        c+=uSunColor*(pow(s,420.)*5.+pow(s,24.)*.16+pow(s,5.)*.07)*(1.-uNight*.6);
        if(d.y>.015){vec2 p=d.xz/(d.y+.12);float a=texture2D(uNoise,p*.045+uTime*.0007).b*.62+texture2D(uNoise,p*.14+uTime*.0014).b*.27+texture2D(uNoise,p*.43).b*.13;vec2 q=p+uSun.xz*.25;float b=texture2D(uNoise,q*.045+uTime*.0007).b*.62+texture2D(uNoise,q*.14+uTime*.0014).b*.27;
          float m=smoothstep(.465,.66,a)*smoothstep(.015,.2,d.y);vec3 k=mix(uSky*.62+uHaze*.25,uSunColor*.55+uSky*.35,clamp(.62+(a-b)*3.4,0.,1.));c=mix(c,k,m*.85);
          vec2 g=floor(d.xz/(d.y+.4)*190.);float h=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);c+=uNight*(1.-m)*step(.9966,h)*(.5+.5*sin(uTime*2.+h*900.))*.9;}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`}));sky.frustumCulled=false;sky.renderOrder=-9;scene.add(sky)
    water=new T.Mesh(new T.PlaneGeometry(VIEW*2.2,VIEW*2.2,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
      vertexShader:'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
      fragmentShader:`precision highp float;varying vec3 vW;uniform vec3 uSun,uSunColor,uSky,uHaze,uZenith,uEye;uniform float uTime,uFar;uniform sampler2D uNoise;
        void main(){vec2 p=vW.xz;float d=distance(uEye,vW);vec2 n=(texture2D(uNoise,p*.028+uTime*vec2(.006,.004)).rg+texture2D(uNoise,p*.075-uTime*vec2(.008,-.005)).rg+texture2D(uNoise,p*.21+uTime*vec2(-.02,.014)).rg*.7-1.35);
        n*=mix(.55,.12,smoothstep(40.,500.,d));vec3 N=normalize(vec3(n.x,1.,n.y)),E=normalize(uEye-vW);float f=.04+.96*pow(1.-max(dot(N,E),0.),5.);
        vec3 R=reflect(-E,N);vec3 s=mix(uHaze,uZenith,pow(clamp(R.y*1.4,0.,1.),.6));vec3 c=mix(vec3(.035,.115,.105)*(uSunColor*.55+uSky*.7),s,f);c+=uSunColor*pow(max(dot(R,uSun),0.),220.)*2.2;
        c=mix(c,uHaze,1.-exp(-pow(d/uFar,1.7)));gl_FragColor=vec4(c,mix(.80,.98,f));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`}));water.renderOrder=2;water.position.y=.35;scene.add(water)
  }
  // ---------------------------------------------------------------- setup
  async function picture(name,tile=true,colour=true){const i=new Image();i.src='assets/'+name+'.webp';await i.decode();const t=new T.CanvasTexture(i);if(tile)t.wrapS=t.wrapT=T.RepeatWrapping;if(colour)t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=phone?2:6;t.needsUpdate=true;return t}
  // A clump of grass, blade by blade, drawn as light on dark so the ground can colour it.
  function blades(){
    const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),R=(i,k)=>hash(i*17+3,k*29+1)
    for(let i=0;i<64;i++){const x=14+R(i,1)*228,h=(38+R(i,2)*82)*(1-.45*Math.abs(x/128-1)),b=(R(i,3)-.5)*46,w=2+R(i,4)*2.2,l=Math.round(70+i/64*80+R(i,5)*40),q=g.createLinearGradient(0,128,0,128-h);q.addColorStop(0,`rgb(${l*.45},${l*.45},${l*.45})`);q.addColorStop(1,`rgb(${l},${l},${l*.9})`);g.fillStyle=q;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x-w*.6+b*.2,128-h*.6,x+b,128-h);g.quadraticCurveTo(x+w*.8+b*.2,128-h*.6,x+w,128);g.fill()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;return t
  }
  function grain(){
    const n=256,H=new Float32Array(n*n)
    for(let o=0,f=4,a=1;o<6;o++,f*=2,a*=.52)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=Math.floor(u),j=Math.floor(v),s=t=>t*t*(3-2*t),q=(c,d)=>hash((i+c)%f+o*17,(j+d)%f+o*31);H[y*n+x]+=a*lerp(lerp(q(0,0),q(1,0),s(u-i)),lerp(q(0,1),q(1,1),s(u-i)),s(v-j))}
    let lo=9,hi=-9;for(const h of H){lo=Math.min(lo,h);hi=Math.max(hi,h)}
    const d=new Uint8Array(n*n*4),at=(x,y)=>(H[(y+n)%n*n+(x+n)%n]-lo)/(hi-lo)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)d.set([128+(at(x+1,y)-at(x-1,y))*900,128+(at(x,y+1)-at(x,y-1))*900,at(x,y)*255,255],(y*n+x)*4)
    const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
  }
  // The same sky, water, soil and plants for another stage with its own scene.
  let shelf
  const pictures=()=>shelf??=Promise.all([picture('field-grass'),picture('field-earth'),picture('field-rock'),picture('field-leaf'),picture('roam-trees',false),blades(),roamKit.load()])
  const freshUniforms=()=>({uSun:{value:new T.Vector3},uSunColor:{value:new T.Color},uSky:{value:new T.Color},uHaze:{value:new T.Color},uZenith:{value:new T.Color},uEye:{value:new T.Vector3},uFoot:{value:new T.Vector3(0,-99,0)},uTime:{value:0},uNight:{value:0},uFar:{value:phone?520:780},uNoise:{value:null}})
  async function studio(scene_,sun_,hemi_){
    const [g,e,r,l,t,b]=await pictures(),u=freshUniforms();u.uNoise.value=roamKit.uniforms.uGrain.value??=grain()
    const mine=[scene,uniforms,sky,water,trees,grass,sun,hemi];scene=scene_;uniforms=u;sun=sun_;hemi=hemi_;heavens();plantTrees(t);plantGrass(b)
    const out={uniforms:u,sky,water,trees,grass,ground:groundOf({grass:g,earth:e,rock:r,leaf:l}),light(hour,x,y,z,time,eye){const keep=[scene,uniforms,sun,hemi];scene=scene_;uniforms=u;sun=sun_;hemi=hemi_;u.uTime.value=time;u.uEye.value.copy(eye);daylight(hour,x,y,z);[scene,uniforms,sun,hemi]=keep}}
    ;[scene,uniforms,sky,water,trees,grass,sun,hemi]=mine
    return out
  }
  async function init(){
    await roamLand.load()
    const canvas=document.createElement('canvas');canvas.id='roamView'
    renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
    scene=new T.Scene();camera=new T.PerspectiveCamera(55,1,.15,VIEW*1.6)
    sun=Workshop.lighting(scene,renderer);renderer.toneMappingExposure=1
    hemi=scene.children.find(o=>o.isHemisphereLight)
    // One sun only; the studio's extra lamps stay in the studio.
    for(const o of [...scene.children])if(o.isLight&&o!==sun&&o!==hemi)scene.remove(o)
    sun.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:160});sun.shadow.normalBias=.05;scene.add(sun,sun.target)
    scene.fog=new T.FogExp2(0xffffff,1)
    uniforms={uSun:{value:new T.Vector3},uSunColor:{value:new T.Color},uSky:{value:new T.Color},uHaze:{value:new T.Color},uZenith:{value:new T.Color},uEye:{value:new T.Vector3},uFoot:{value:new T.Vector3},uTime:{value:0},uNight:{value:0},uFar:{value:phone?520:780},uNoise:{value:roamKit.uniforms.uGrain.value??=grain()}}
    // Same mist for built things and for painted ones.
    scene.fog.density=1/(uniforms.uFar.value*1.08)
    roamKit.uniforms.uGrain.value=uniforms.uNoise.value;const [g,e,r,l,t,b]=await Promise.all([picture('field-grass'),picture('field-earth'),picture('field-rock'),picture('field-leaf'),picture('roam-trees',false),blades(),roamKit.load()])
    groundMaterial=groundOf({grass:g,earth:e,rock:r,leaf:l})
    heavens();plantTrees(t);plantGrass(b)
    return true
  }
  function frame(host,x,y,z,hour,time){
    const w=host.clientWidth,h=host.clientHeight,c=renderer.domElement,dpr=Math.min(phone?1.5:1.75,devicePixelRatio||1)
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?66:55;camera.updateProjectionMatrix()}
    uniforms.uTime.value=time;uniforms.uEye.value.copy(camera.position);uniforms.uFoot.value.set(x,y,z)
    daylight(hour,x,y,z);water.position.x=x;water.position.z=z
    terrain(x,z,phone?5:7);woods(x,z);turf(x,z)
    renderer.render(scene,camera)
  }
  function settle(x,z){let n=0;while(terrain(x,z,40)>0&&n++<200);woodSpot=grassSpot='';woods(x,z);turf(x,z)}
  // A quick likeness of someone standing in the scene.
  function portrait(root,face){const w=renderer.domElement.width,h=renderer.domElement.height,c=new T.PerspectiveCamera(24,w/h,.1,60),p=root.position,s=root.scale.y,y=p.y+1.56*s;c.position.set(p.x+Math.sin(face+.25)*1.35,y+.05,p.z+Math.cos(face+.25)*1.35);c.lookAt(p.x,y,p.z);renderer.render(scene,c);const o=document.createElement('canvas');o.width=200;o.height=220;const k=Math.min(w,h/1.1);o.getContext('2d').drawImage(renderer.domElement,(w-k)/2,(h-k*1.1)/2,k,k*1.1,0,0,200,220);return o.toDataURL('image/jpeg',.86)}
  return {studio,garden,portrait,get grain(){return uniforms.uNoise.value},init:()=>ready??=init(),frame,settle,solid,phone,get scene(){return scene},get camera(){return camera},get canvas(){return renderer.domElement},get renderer(){return renderer},get tiles(){return tiles.size}}
})()
