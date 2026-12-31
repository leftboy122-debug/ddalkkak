// Fighting at sea and on the road: ships that manoeuvre, shoot, ram and burn; hooks thrown and decks stormed on foot;
// and the same close fighting against robbers on land. One unit is one metre. It borrows the chart's own renderer.
const folkCrowd=(()=>{
  // Instanced figures from fieldFolk, lit for a scene with tone mapping.
  const vert=`attribute vec4 paint;attribute vec4 stir;${fieldKit.vertHead}${fieldFolk.vertHead}varying vec3 vC,vN,vW;uniform float uTime;
    void main(){vec3 p=position,n=normal;vec3 own=vec3(.5);float t=uTime*9.+stir.x*6.2832,go=stir.y;${fieldFolk.vertBody}p.y+=abs(cos(t))*go*.0045;
      p.x+=p.y*stir.z;p.y-=p.y*abs(stir.z)*.22;
      #ifdef USE_INSTANCING_COLOR
      own=instanceColor;
      #endif
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(instanceMatrix)*n);vC=mix(paint.rgb,own,paint.a);${fieldKit.vertBody}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
  const frag=`precision highp float;varying vec3 vC,vN,vW;${fieldKit.fragHead}uniform vec3 uSun,uFogC;uniform float uFogD;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=pow(max(surface(vC),0.),vec3(2.2));float s=max(dot(n,uSun),0.);
      c*=vec3(2.5,2.25,1.85)*s*(1.-.7*vDim)+mix(vec3(.42,.36,.28),vec3(.62,.72,.86),n.y*.5+.5)*(1.-.4*vDim);
      if(uFogD>0.)c=mix(c,uFogC,smoothstep(.25,1.,distance(vW,cameraPosition)/uFogD));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  const shapes=new Map(),shape=k=>{if(!shapes.has(k))shapes.set(k,(fieldFolk.army[k]||fieldFolk.folk[k])());return shapes.get(k)}
  return (scene,caps,sun,fog=[new T.Color(1,1,1),0])=>{
    const uniforms={uTime:{value:0},uSun:{value:sun},uFogC:{value:fog[0]},uFogD:{value:fog[1]}},mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide}),pools={}
    for(const k in caps){const g=shape(k).clone(),m=new T.InstancedMesh(g,mat,caps[k]);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(caps[k]*3).fill(.5),3);m.stir=new T.InstancedBufferAttribute(new Float32Array(caps[k]*4),4);g.setAttribute('stir',m.stir);m.count=0;m.frustumCulled=false;scene.add(m);pools[k]=m}
    const M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),R=new T.Quaternion(),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),Sc=new T.Vector3(),C=new Map(),hue=c=>{let v=C.get(c);if(!v){v=new T.Color().setStyle(c,'srgb-linear');C.set(c,v)}return v}
    return {begin(t){uniforms.uTime.value=t;for(const k in pools)pools[k].count=0},
      // face: the way they look, as sin and cos of an angle from +z. fall: 0 upright, 1 on the back.
      put(k,x,y,z,face,scale,color,phase=0,go=0,lean=0,fall=0){const m=pools[k];if(!m||m.count>=caps[k])return;Q.setFromAxisAngle(Y,face-Math.PI/2);if(fall)Q.multiply(R.setFromAxisAngle(Z,fall*1.5));m.setMatrixAt(m.count,M.compose(P.set(x,y,z),Q,Sc.setScalar(scale)));m.setColorAt(m.count,hue(color));m.stir.setXYZW(m.count,phase,go,lean,0);m.count++},
      end(){for(const k in pools){const m=pools[k];m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=m.stir.needsUpdate=true}},
      free(){for(const k in pools){scene.remove(pools[k]);pools[k].geometry.dispose()}mat.dispose()}}
  }
})()

const seaFight=(()=>{
  const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a)),MAN=11.6
  const phone=matchMedia('(pointer:coarse)').matches
  let G=null
  const swell=(x,z,t)=>.34*Math.sin(x*.061+z*.043+t*.9)+.22*Math.sin(-x*.092+z*.071+t*1.25)+.12*Math.sin(x*.17+z*.21+t*1.9)
  // ---------- ships ----------
  // The yard's own surface, except that whatever stands between the eye and a deck fight thins away.
  function shipMat(reef){
    const m=roamKit.dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,envMapIntensity:.6})),dress=m.onBeforeCompile;m.customProgramCacheKey=()=>'seaship'
    m.onBeforeCompile=s=>{dress(s);s.uniforms.uReef=reef;s.fragmentShader='uniform float uReef;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(uReef>.5&&vAt.y>1.75){float d=length(vViewPosition);if(d<9.&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.98,78.23)))*43758.5)>smoothstep(5.,9.,d))discard;}')}
    return m
  }
  const beam={junk:3.3,galley:3.3,dhow:3.3,longship:2.5},stern=k=>k==='junk'?-5.2:k==='galley'?-6.3:-9.2
  const wide=(k,z)=>{const v=clamp(z/24+.5);return beam[k]*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),k==='junk'&&v<.5?5:2.5)),.62)*.93-.42}
  const washShape=new T.PlaneGeometry(17,42).rotateX(-Math.PI/2)
  const washMat=w=>w.washes??=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:w.uTime},vertexShader:'varying vec2 vP;varying float vV;void main(){vP=position.xz;vV=modelMatrix[1][1];vec4 p=modelMatrix*vec4(position.x,0.,position.z,1.);gl_Position=projectionMatrix*viewMatrix*p;gl_Position.z-=.0006*gl_Position.w;}',
    fragmentShader:`precision highp float;varying vec2 vP;varying float vV;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float v=clamp(vP.y/24.+.5,0.,1.),w=2.9*pow(max(0.,1.-pow(abs(v*2.-1.),3.)),.6),d=abs(vP.x)-w,sp=clamp(vV-1.,0.,1.);if(abs(vP.y)>12.)d=length(vec2(max(0.,abs(vP.x)-.2),abs(vP.y)-12.));vec2 q=vP+vec2(0.,uTime*(1.+sp*7.));float f=n(q*1.5)*.55+n(q*4.1+3.)*.3+n(q*9.)*.15;
      float edge=smoothstep(1.1+1.2*sp,0.,d)*smoothstep(-1.2,-.1,d),fan=sp*smoothstep(.55,0.,abs(abs(vP.x)-(1.2+(11.-vP.y)*.24))/(.5+(11.-vP.y)*.05))*smoothstep(12.,9.,vP.y)*smoothstep(-20.,2.,vP.y),stern=sp*smoothstep(2.6,.4,abs(vP.x))*smoothstep(-10.5,-13.,vP.y)*smoothstep(-21.,-13.,vP.y);
      float a=clamp((edge+fan*.8+stern)*smoothstep(.34,.66,f+.2*edge),0.,1.);gl_FragColor=vec4(vec3(.82,.9,.93),a*.85);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})
  // ---------- the scene ----------
  const skies={sea:[[.25,.45,.72],[.70,.80,.86]],green:[[.27,.47,.72],[.74,.80,.78]],desert:[[.36,.52,.72],[.90,.80,.64]],snow:[[.45,.56,.68],[.84,.88,.92]],dusk:[[.30,.36,.58],[.95,.66,.44]],day:[[.27,.47,.74],[.76,.82,.86]]}
  function world(o){
    const {renderer}=sea3D.inner,scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.2,1400),sun=Workshop.lighting(scene,renderer),[top,low]=skies[o.land?o.climate:o.climate==='dusk'?'dusk':'sea']||skies.day,far=o.land?170:620,haze=new T.Color(...low)
    scene.fog=new T.Fog(haze,far*.25,far);sun.castShadow=true;sun.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:140});sun.shadow.normalBias=.05;sun.shadow.bias=-.0005;scene.add(sun.target)
    const dir=new T.Vector3(-.5,.72,.48).normalize(),uTime={value:0}
    const dome=new T.Mesh(new T.SphereGeometry(1100,24,14),new T.ShaderMaterial({side:1,depthWrite:false,uniforms:{uTop:{value:new T.Color(...top)},uLow:{value:haze},uSun:{value:dir},uTime},vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
      fragmentShader:`precision highp float;varying vec3 vP;uniform vec3 uTop,uLow,uSun;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 d=normalize(vP);float y=max(d.y,0.);vec3 c=mix(uLow,uTop,pow(y,.55));if(d.y>.02){vec2 q=d.xz/(d.y+.12)*1.6+uTime*.012;float k=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;c=mix(c,vec3(1.05,1.03,1.),smoothstep(.52,.78,k)*.75*smoothstep(.02,.2,d.y));}float s=max(dot(d,uSun),0.);c+=vec3(1.,.85,.6)*(pow(s,260.)*2.+pow(s,9.)*.16);gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));dome.frustumCulled=false;dome.renderOrder=-5;scene.add(dome)
    const w={scene,camera,sun,dir,uTime,haze,far,reef:{value:0}};w.wood=shipMat(w.reef)
    if(o.land)ground(w,o);else{
      w.sea=new T.Mesh(new T.PlaneGeometry(1300,1300,phone?190:260,phone?190:260).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{uTime,uSun:{value:dir},uTop:{value:new T.Color(...top)},uLow:{value:haze},uFar:{value:far},uAt:{value:new T.Vector2()}},
        vertexShader:`uniform float uTime;uniform vec2 uAt;varying vec3 vW;float sw(vec2 p){return .34*sin(p.x*.061+p.y*.043+uTime*.9)+.22*sin(-p.x*.092+p.y*.071+uTime*1.25)+.12*sin(p.x*.17+p.y*.21+uTime*1.9);}void main(){vec3 p=position;p.xz=uAt+p.xz*mix(.25,1.,smoothstep(0.,650.,length(p.xz)));p.y=sw(p.xz);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader:`precision highp float;varying vec3 vW;uniform float uTime,uFar;uniform vec3 uSun,uTop,uLow;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float f(vec2 p){return n(p*.35+uTime*vec2(.35,.2))*1.1+n(p*.9-uTime*vec2(.4,.55))*.5+n(p*2.3+uTime*vec2(.7,-.5))*.2;}
        void main(){float d=distance(vW,cameraPosition),e=max(.12,d*.004);vec2 p=vW.xz;float a=f(p),b=f(p+vec2(e,0.)),c0=f(p+vec2(0.,e));float k=.55/(1.+d*.012);
          vec3 N=normalize(vec3(-(b-a)/e*k-.021*cos(p.x*.061+p.y*.043+uTime*.9),1.,-(c0-a)/e*k-.016*cos(-p.x*.092+p.y*.071+uTime*1.25)));vec3 V=normalize(cameraPosition-vW);
          float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);vec3 sky=mix(uLow,uTop,pow(max(R.y,0.),.55));
          vec3 deep=mix(vec3(.004,.045,.075),vec3(.015,.16,.19),clamp(vW.y*.8+.45+(a-.9)*.35,0.,1.));vec3 c=mix(deep*(.7+.6*max(dot(N,uSun),0.)),sky,fr*.85);
          c+=vec3(1.,.86,.62)*pow(max(dot(R,uSun),0.),240.)*3.;float foam=smoothstep(1.42,1.62,a+vW.y*.3)*(.4+.6*n(p*3.1))*smoothstep(160.,30.,d);c=mix(c,vec3(.8,.88,.9),foam*.6);
          c=mix(c,uLow,smoothstep(uFar*.25,uFar,d));gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}));w.sea.frustumCulled=false;scene.add(w.sea)
    }
    w.crowd=fineCrowd(scene,{cap:phone?26:40,shadows:true});w.puffs=puffs(scene);w.arrows=arrows(scene);w.blots=blots(scene)
    return w
  }
  const landTint={green:0x7f8a62,desert:0xb8a27a,snow:0xcfd6da,dusk:0x94875c,day:0x8b8f66}
  function ground(w,o){
    const tint=landTint[o.climate]||landTint.day,g=new T.PlaneGeometry(420,420,90,90).rotateX(-Math.PI/2),p=g.attributes.position,uv=g.attributes.uv,col=new Float32Array(p.count*3),c=new T.Color(),hill=(x,z)=>{const r=Math.hypot(x,z);return Math.max(0,r-52)*.10*(1+.8*Math.sin(x*.05+1)*Math.cos(z*.043))+.12*Math.sin(x*.21)*Math.cos(z*.17)}
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hill(x,z));uv.setXY(i,x/7,z/7);const road=Math.abs(z+3*Math.sin(x*.05))<2.6;c.set(road?0xa88f63:tint).multiplyScalar(1.5+.35*Math.sin(x*.13+z*.09)*Math.sin(z*.07));col.set([c.r,c.g,c.b],i*3)}
    g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,color:0xffffff}),mesh=new T.Mesh(g,m);mesh.receiveShadow=true;w.scene.add(mesh);w.hill=hill
    const img=new Image();img.onload=()=>{const t=new T.CanvasTexture(img);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;m.map=t;m.color.setScalar(1.25);m.needsUpdate=true};img.src=`assets/ground-${o.climate==='desert'?'desert':o.climate==='snow'?'snow':'day'}.webp`
    // Painted trees stand facing the eye; stones and scrub lie between them.
    const stone=[[.9,.25,0,0,0x77736a],[.5,.12,.95,.4,0x868177]].map(([r,y,x,z,hex])=>{const q=new T.SphereGeometry(r,14,10),k=q.attributes.position;for(let i=0;i<k.count;i++){const a=k.getX(i),b=k.getY(i),d=k.getZ(i),s=1+.13*Math.sin(a*4.1+b*3)+.1*Math.sin(d*6.3-b*4);k.setXYZ(i,a*s,b*s*.62,d*s)}q.computeVertexNormals();const h=new T.Color(hex),c_=new Float32Array(k.count*3);for(let i=0;i<k.count;i++){const s=.8+.35*Math.abs(Math.sin(i*1.7));c_.set([h.r*s,h.g*s,h.b*s],i*3)}q.setAttribute('color',new T.BufferAttribute(c_,3));return q.translate(x,y,z)})
    const rocks=new T.InstancedMesh(T.mergeGeometries(stone),new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),26),M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0);for(let j=0;j<26;j++){const a=rand(0,6.28),r=rand(22,90),x=Math.cos(a)*r,z=Math.sin(a)*r,s=rand(.5,1.4);rocks.setMatrixAt(j,M.compose(new T.Vector3(x,hill(x,z)-.05,z),Q.setFromAxisAngle(Y,rand(0,6)),new T.Vector3(s,s*rand(.7,1.1),s)))}rocks.receiveShadow=true;rocks.frustumCulled=false;w.scene.add(rocks)
    const kinds=o.climate==='desert'?[[5,.25],[6,.75]]:o.climate==='snow'?[[1,.7],[6,.3]]:o.climate==='green'?[[0,.4],[4,.25],[5,.2],[3,.15]]:[[0,.45],[3,.2],[2,.2],[1,.1],[7,.05]],N=o.climate==='desert'?34:96,bush=new T.InstancedBufferGeometry(),flat=new T.PlaneGeometry(1,1),box=new Float32Array(N*4),kind_=new Float32Array(N*2);bush.index=flat.index;bush.setAttribute('position',flat.attributes.position);bush.setAttribute('uv',flat.attributes.uv)
    for(let j=0;j<N;j++){let u=Math.random(),k=0;for(const [q,p] of kinds){k=q;if((u-=p)<0)break}const a=rand(0,6.28),r=k===6?rand(14,70):rand(33,96),x=Math.cos(a)*r,z=Math.sin(a)*r,s=k===6?rand(1.4,2.6):rand(7,12);box.set([x,hill(x,z)-.1,z,s],j*4);kind_.set([k,rand(.72,1.08)],j*2)}
    bush.setAttribute('aAt',new T.InstancedBufferAttribute(box,4));bush.setAttribute('aKind',new T.InstancedBufferAttribute(kind_,2));bush.instanceCount=N
    if(o.climate!=='desert'&&o.climate!=='snow'){const n=phone?2600:6500,blades=[],bc=[],root=new T.Color(landTint[o.climate]||landTint.day).multiplyScalar(.62),tip=new T.Color(o.climate==='dusk'?0x9a8748:0x7d9446);for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*.1*(i%3),z=Math.sin(a)*.1*(i%3),l=.2+.045*(i%4),dx=Math.cos(a+1)*.09,dz=Math.sin(a+1)*.09,q=.014;blades.push(x-q,0,z,x+q,0,z,x+dx,l,z+dz);bc.push(root.r,root.g,root.b,root.r,root.g,root.b,tip.r,tip.g,tip.b)}
      const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(blades,3));bg.setAttribute('color',new T.Float32BufferAttribute(bc,3));bg.setAttribute('normal',new T.Float32BufferAttribute(blades.map((_,i)=>i%3===1?1:0),3));const turf=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});turf.customProgramCacheKey=()=>'turf';turf.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};const lawn=new T.InstancedMesh(bg,turf,n);let k=0;while(k<n){const a=rand(0,6.28),r=Math.sqrt(Math.random())*46,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z+3*Math.sin(x*.05))<2.4&&Math.random()<.93){n;continue}const s=rand(.5,1.35);lawn.setMatrixAt(k++,M.compose(new T.Vector3(x,hill(x,z)-.01,z),Q.setFromAxisAngle(Y,a*7),new T.Vector3(s,s*rand(.7,1.2),s)))}lawn.receiveShadow=true;lawn.frustumCulled=false;w.scene.add(lawn)}
    fieldImage('roam-trees').then(img=>{if(!G||G.w!==w)return;const map=new T.CanvasTexture(img);map.anisotropy=4;const trees=new T.Mesh(bush,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:map},uFogC:{value:w.haze},uFar:{value:w.far},uTime:w.uTime},vertexShader:`attribute vec4 aAt;attribute vec2 aKind;uniform float uTime;varying vec2 vU;varying float vS,vD,vY;void main(){vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float y=position.y+.5;vec3 p=aAt.xyz+r*position.x*aAt.w*.8+vec3(0.,y*aAt.w,0.);p.x+=sin(uTime*1.2+aAt.x)*.05*y*y*aAt.w*.2;vU=vec2((aKind.x+.02+uv.x*.96)/8.,uv.y);vS=aKind.y;vY=y;vec4 q=viewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader:`precision highp float;uniform sampler2D map;uniform vec3 uFogC;uniform float uFar;varying vec2 vU;varying float vS,vD,vY;void main(){vec4 c=texture2D(map,vU);if(c.a<.45)discard;vec3 k=pow(c.rgb,vec3(2.2))*vS*(1.5+1.1*vY)*vec3(1.08,1.,.86);k=mix(k,uFogC,smoothstep(uFar*.25,uFar,vD));gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));trees.frustumCulled=false;w.scene.add(trees);w.trees=map;w.shade=[...Array(N).keys()].filter(j=>kind_[j*2]!==6&&Math.hypot(box[j*4],box[j*4+2])<72).slice(0,42).map(j=>[box[j*4],box[j*4+1]+.1,box[j*4+2],box[j*4+3]*.3])}).catch(()=>{})
  }
  // Smoke, spray, sparks and fire.
  function puffs(scene){
    const N=phone?260:420,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const at=new T.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(35048),hue=new T.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(35048);g.setAttribute('aAt',at);g.setAttribute('aHue',hue);g.instanceCount=0
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 aAt,aHue;varying vec2 vU;varying vec4 vH;void main(){vU=position.xy;vH=aHue;vec4 p=viewMatrix*vec4(aAt.xyz,1.);p.xy+=position.xy*aAt.w;gl_Position=projectionMatrix*p;}',fragmentShader:`precision highp float;varying vec2 vU;varying vec4 vH;void main(){float r=length(vU);float a=smoothstep(1.,.15,r)*vH.a;if(a<.01)discard;gl_FragColor=vec4(vH.rgb,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));m.frustumCulled=false;m.renderOrder=8;scene.add(m)
    const list=[],looks={spray:[.86,.93,.96,.6],smoke:[.12,.11,.10,.42],fire:[4,1.35,.22,.8],dust:[.52,.42,.3,.4],spark:[5,3.2,1.2,1],red:[.5,.03,.02,.7]}
    return {add(k,x,y,z,vx=0,vy=0,vz=0,size=.5,life=.8,grow=1.5){if(list.length>=N)list.shift();list.push({k,x,y,z,vx,vy,vz,size,life,age:0,grow})},
      burst(k,x,y,z,n,s=2,size=.4,life=.7){for(let i=0;i<n;i++)this.add(k,x,y,z,rand(-s,s),rand(.3,1.4)*s,rand(-s,s),size*rand(.6,1.3),life*rand(.7,1.3))},
      step(dt){let n=0;for(let i=list.length-1;i>=0;i--){const p=list[i];p.age+=dt;if(p.age>=p.life){list.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.k==='spray'||p.k==='spark'||p.k==='red')p.vy-=9*dt}for(const p of list){const u=p.age/p.life,h=looks[p.k];at.setXYZW(n,p.x,p.y,p.z,p.size*(1+p.grow*u));hue.setXYZW(n,h[0],h[1],h[2],h[3]*(1-u));n++}g.instanceCount=n;at.needsUpdate=hue.needsUpdate=true}}
  }
  function arrows(scene){
    const N=200,g=T.mergeGeometries([new T.CylinderGeometry(.022,.022,1,4).rotateX(Math.PI/2),new T.ConeGeometry(.05,.16,4).rotateX(Math.PI/2).translate(0,0,.55)]),m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x5c4427,roughness:.8}),N),list=[],M=new T.Matrix4(),Q=new T.Quaternion(),F=new T.Vector3(0,0,1),V=new T.Vector3(),P=new T.Vector3(),S=new T.Vector3();m.frustumCulled=false;m.count=0;scene.add(m)
    return {add(a,b,time,hit,fire,size=1){if(list.length<N)list.push({a,b,time,t:-rand(0,.35),hit,fire,size})},
      step(dt,fx){let n=0;for(let i=list.length-1;i>=0;i--){const r=list[i];r.t+=dt;if(r.t>=r.time){list.splice(i,1);r.hit?.(r.b)}}for(const r of list){if(r.t<0)continue;const u=r.t/r.time,h=r.time*r.time*2.6;P.set(lerp(r.a[0],r.b[0],u),lerp(r.a[1],r.b[1],u)+4*h*u*(1-u)*.5,lerp(r.a[2],r.b[2],u));V.set(r.b[0]-r.a[0],r.b[1]-r.a[1]+2*h*(1-2*u),r.b[2]-r.a[2]).normalize();Q.setFromUnitVectors(F,V);m.setMatrixAt(n++,M.compose(P,Q,S.setScalar(r.size)));if(r.fire&&Math.random()<.5)fx.add('fire',P.x,P.y,P.z,0,.4,0,.32*r.size,.35,.4)}m.count=n;m.instanceMatrix.needsUpdate=true}}
  }
  function blots(scene){const N=90,m=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;varying vec2 vU;void main(){gl_FragColor=vec4(0.,0.,0.,.42*smoothstep(1.,.1,length(vU)));}'}),N),M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3();m.frustumCulled=false;m.renderOrder=1;scene.add(m);return {begin(){m.count=0},put(x,y,z,s){if(m.count<N)m.setMatrixAt(m.count++,M.compose(P.set(x,y+.03,z),Q,S.set(s,1,s)))},end(){m.instanceMatrix.needsUpdate=true}}}
  // ---------- officers in full figure ----------
  function officer(id,mounted){const m=Workshop.model(id,mounted),tags=new Set;m.mesh.castShadow=true;m.el={act:null,classList:{contains:c=>tags.has(c)},tags};m.phase=0;m.walk=0;m.v=0;G.w.scene.add(m.root);return m}
  function show(m,u,dt,t){
    const v=u.v||0,go=v>.2;m.root.position.set(u.x,u.y,u.z);m.root.rotation.set(0,u.face,0);m.v=Math.max(.6,v);m.walk+=((go?1:0)-m.walk)*Math.min(1,dt*9);m.phase+=v*dt/Workshop.gait(!!m.ride,Math.max(.6,v)).length;m.el.tags[go?'add':'delete']('moving');Workshop.pose(m,t,m.walk,0,false,m.phase);m.person.scale.setScalar(1);duelStage.pose(m.el,m,performance.now());if(m.drawn)m.drawn.scale.setScalar(1);else m.gear.scale.setScalar(1)
    if(u.act)roamAction.still(m,u.act.move,clamp(u.act.t/u.act.time));else roamAction.rest(m)
    if(u.hp<=0){const k=clamp(u.gone*2);m.root.rotation.set(-1.5*k,u.face,0,'YXZ');m.root.position.y+=.15*k}
  }
  // ---------- entry ----------
  // o: {land, climate, title, foes:[{kind,hue,crew,hull,boss}], men, power, name, line, captain, boats}
  async function start(o){
    const wait=document.createElement('div');wait.id='seaFight';wait.className='sfWait';wait.textContent=o.land?'싸움터로 달려가는 중…':'돛을 올리는 중…';$('#voyage').append(wait);await new Promise(r=>setTimeout(r,60))
    try{await shipwright.ready();await fieldImage('roam-trees').catch(()=>{})}finally{wait.remove()}
    return new Promise(done=>{
      const el=document.createElement('section');el.id='seaFight';el.innerHTML=`<div class="sfTop"><div class="sfMine"><img src="${face(lead)}" alt=""><div><b>${heroes[lead].name}</b><span class="sfBar hp"><i></i></span><small></small></div></div><div class="sfFoes"></div></div><div class="sfWord" role="status"></div><div class="sfNos"></div><div class="sfStick" hidden><i></i></div><div class="sfKeys"></div><button class="sfAuto">자동</button><button class="sfRun">물러나기</button><div class="sfFade"></div>`
      $('#voyage').append(el);const canvas=sea3D.inner.renderer.domElement,home=canvas.parentNode;el.prepend(canvas)
      G={o,el,done,canvas,home,t:0,phase:o.land?'melee':'sail',auto:false,yaw:0,pitch:.42,look:0,stick:[0,0],keys:new Set,ships:[],men:[],speed:1,shake:0,hero:null,tally:{down:0,lost:0,took:0,sunk:0}};G.w=world(o);G.w.crowd.warm(suitsFor(o));bind()
      const most=110+Math.round(heroes[lead].guard*.9);G.hero={me:true,side:0,x:0,z:0,y:0,face:0,v:0,hp:most,most,rage:0,power:13+heroes[lead].force*.17,combo:0,rig:officer(castId(lead),!!o.land),ride:!!o.land}
      if(o.land)landing();else fleet();word(o.line||'',2600);G.last=performance.now();G.frame=requestAnimationFrame(loop)
    })
  }
  function finish(result){
    if(!G||G.over)return;G.over=true;const g=G;word({win:'승리!',lose:'패배…',flee:'물러났다'}[result],2000,true);tone(result==='win'?880:160)
    setTimeout(()=>{
      cancelAnimationFrame(g.frame);removeEventListener('keydown',g.down);removeEventListener('keyup',g.up);const fell=g.o.land?g.fell||0:Math.max(0,1-g.ships.filter(s=>s.side===0&&!s.sunk).reduce((n,s)=>n+s.crew,0)/g.start)
      for(const m of [g.hero.rig,...g.men.map(u=>u.rig)])if(m){g.w.scene.remove(m.root);m.root.userData.release()}g.w.crowd.free();g.w.trees?.dispose();for(const s of g.ships){g.w.scene.remove(s.mesh);g.w.scene.remove(s.wash)}g.w.washes?.dispose();g.w.wood.dispose();g.w.scene.traverse(q=>{if(q.geometry&&!q.isSkinnedMesh)q.geometry.dispose();if(q.material&&!q.isSkinnedMesh){q.material.map?.dispose();q.material.dispose()}});g.w.scene.environment?.dispose?.()
      g.home.prepend(g.canvas);g.el.remove();G=null;g.done({result,fell,took:g.tally.took,sunk:g.tally.sunk,down:g.tally.down,hp:g.hero.hp/g.hero.most})
    },1700)
  }
  // ---------- hands ----------
  function bind(){
    const {el,canvas}=G,g=G;g.down=e=>{if(e.key===' '){e.preventDefault();hit()}else if(e.key==='Shift')roll();else if(e.key==='q')rage();g.keys.add(e.key.toLowerCase())};g.up=e=>g.keys.delete(e.key.toLowerCase());addEventListener('keydown',g.down);addEventListener('keyup',g.up)
    const touch=new Map();let moved=0;const old=[canvas.onpointerdown,canvas.onpointermove,canvas.onpointerup,canvas.onpointercancel,canvas.onwheel];void old
    const pad=document.createElement('div');pad.className='sfPad';canvas.after(pad);pad.onpointerdown=e=>{try{pad.setPointerCapture(e.pointerId)}catch{}if(e.isPrimary)touch.clear();touch.set(e.pointerId,[e.clientX,e.clientY]);moved=touch.size>1?99:0};pad.onpointermove=e=>{const p=touch.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);touch.set(e.pointerId,[e.clientX,e.clientY]);if(moved>8&&touch.size===1){g.yaw-=dx*.006;g.pitch=clamp(g.pitch+dy*.004,.18,1.1);g.look=g.t+3.5}}
    pad.onpointerup=pad.onpointercancel=e=>{const tap=moved<=8&&e.type==='pointerup'&&touch.size===1;touch.delete(e.pointerId);if(!tap)return;if(g.phase==='sail')order(e.clientX,e.clientY);else if(g.phase==='melee')hit()}
    const stick=el.querySelector('.sfStick'),knob=stick.firstChild;const lean=e=>{const b=stick.getBoundingClientRect(),r=b.width/2;let x=(e.clientX-b.left-r)/r,y=(e.clientY-b.top-r)/r;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}g.stick=[x,y];knob.style.transform=`translate(${x*r*.6}px,${y*r*.6}px)`};stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.on=true;lean(e)};stick.onpointermove=e=>stick.on&&lean(e);stick.onpointerup=stick.onpointercancel=()=>{stick.on=false;g.stick=[0,0];knob.style.transform=''}
    el.querySelector('.sfAuto').onclick=e=>{g.auto=!g.auto;e.target.classList.toggle('on',g.auto);word(g.auto?'알아서 싸웁니다':'직접 지휘합니다',900)};el.querySelector('.sfRun').onclick=()=>{if(!g.over&&g.phase!=='cut')finish('flee')};keys()
  }
  function keys(){
    const box=G.el.querySelector('.sfKeys'),set=(...list)=>{box.replaceChildren(...list.map(([id,label,fn,sub])=>{const b=document.createElement('button');b.dataset.key=id;b.innerHTML=`<i></i><b>${label}</b><small>${sub||''}</small>`;b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();fn()};return b}))};G.el.dataset.phase=G.phase;G.el.querySelector('.sfStick').hidden=G.phase!=='melee'
    if(G.phase==='sail')set(['arrow','화살',()=>volley(flag()),'일제 사격'],['fire','불화살',()=>volley(flag(),true),'배를 태운다'],['ram','충각',ram,'돌진'],['hook','갈고리',()=>hook(),'배에 오른다']);else if(G.phase==='melee')set(['hit','공격',hit],['heavy','강공',heavy],['roll','피하기',roll],['rage','필살',rage])
  }
  let wordTimer;function word(t,ms=1200,big){const e=G?.el.querySelector('.sfWord');if(!e||!t)return;clearTimeout(wordTimer);e.textContent=t;e.classList.toggle('huge',!!big);e.classList.add('on');wordTimer=setTimeout(()=>e.classList.remove('on'),ms)}
  // Who wears what: our spears, shields and bows; robbers in borrowed mail or none.
  const rough=o=>o.colour==='#4a2a22',suitOf=(u,o)=>u.side?u.kind==='노'?17:rough(o)&&u.seed>.6?38:u.kind==='극'?16:20:u.kind==='노'?17:u.kind==='극'?15:12
  const suitsFor=o=>[[12],[15],[17],[16],[20],...(rough(o)?[[38,{armed:true}]]:[]),...(o.land?[[20,{mounted:true}]]:[]),...(phone?[]:[[12,{cell:.045}],[15,{cell:.045}],[20,{cell:.045}],[16,{cell:.045}]])]
  function soldier(u,t,dt){
    const {w,o}=G,armed=!!u.side&&rough(o)&&u.kind!=='노'&&u.seed>.6&&u.kind!=='기',mounted=u.kind==='기',eye=w.camera.position,near=!phone&&!mounted&&!armed&&u.kind!=='노'&&Math.hypot(u.x-eye.x,u.z-eye.z)<12;let clip='idle',f=t*.22+u.seed,tilt=0,y=u.y;u.step=(u.step||u.seed)+u.v*dt/(mounted?3.6:2.5)
    if(u.hp<=0){const k=clamp(u.gone*2.6);clip='reel';f=.4+.5*k;tilt=mounted?0:-1.48*k*k;y+=.16*k-(u.gone>3.5?(u.gone-3.5)*.5:0)-(mounted?k*.75:0)}else if(u.yield_){clip='reel';f=.35}else if(u.lunge>0){clip=u.kind==='창'||u.kind==='노'?'thrust':'slash';f=1-u.lunge/.6}else if(u.reel>0){clip='reel';f=1-u.reel/.22}else if(u.v>.35){clip='run';f=u.step}
    w.crowd.put(mounted?20:suitOf(u,o),u.x,y,u.z,u.face,clip,f,{mounted,armed,cell:near?.045:.075,color:u.side?(rough(o)?armed?null:['#5b2a1e','#4a3a26','#3c3430'][u.seed*3|0]:o.colour||'#7a2a20'):'#2456b4',scale:.97+u.seed*.07,tilt})
  }
  const V3=()=>new T.Vector3();let vP
  function number(x,y,z,n,cls=''){vP??=V3();vP.set(x,y,z).project(G.w.camera);if(vP.z>1)return;const box=G.el.querySelector('.sfNos');if(box.childElementCount>22)return;const s=document.createElement('span');s.className=cls;s.textContent=n;s.style.left=(vP.x+1)*50+'%';s.style.top=(1-vP.y)*50+'%';box.append(s);s.onanimationend=()=>s.remove();setTimeout(()=>s.remove(),1100)}
  // ---------- ships at sea ----------
  const flag=()=>G.ships[0],fleetOf=s=>G.ships.filter(q=>q.side===s&&!q.sunk&&!q.taken),far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  const nearest=s=>fleetOf(1-s.side).sort((a,b)=>far(s,a)-far(s,b))[0]
  function vessel(side,o,x,z,h){const mesh=shipwright.ship(o.kind,o.hue,{flagship:!side&&!G.ships.length,pirate:o.hue===0x2a2422,material:G.w.wood});G.w.scene.add(mesh);const wash=new T.Mesh(washShape,washMat(G.w));wash.renderOrder=2;G.w.scene.add(wash);const s={side,kind:o.kind,name:o.name,x,z,h,v:3,hull:o.hull,most:o.hull,crew:o.crew,full:o.crew,top:o.speed,boss:!!o.boss,reload:rand(1,3),hot:0,boost:-99,burn:0,grab:0,mesh,wash,mood:rand(0,6)};G.ships.push(s);return s}
  function fleet(){
    const {o}=G;G.yaw=0;o.boats.forEach((b,i)=>vessel(0,b,i?i%2?-26:26:0,i?-16:0,0));o.foes.forEach((b,i)=>vessel(1,b,(i-(o.foes.length-1)/2)*34,120+Math.abs(i-(o.foes.length-1)/2)*14,Math.PI));G.start=G.ships.filter(s=>!s.side).reduce((n,s)=>n+s.crew,0)
    G.goal=null;keys()
  }
  function order(cx,cy){const b=G.canvas.getBoundingClientRect(),c=G.w.camera;vP??=V3();vP.set((cx-b.left)/b.width*2-1,1-(cy-b.top)/b.height*2,.5).unproject(c).sub(c.position);if(vP.y>=-.01)return word('배 앞의 바다를 누르세요');const t=-c.position.y/vP.y,x=c.position.x+vP.x*t,z=c.position.z+vP.z*t,foe=fleetOf(1).find(s=>Math.hypot(s.x-x,s.z-z)<17);G.goal=foe?{ship:foe}:{x,z};G.mark={x:foe?foe.x:x,z:foe?foe.z:z,at:G.t};tone(420)}
  function wound(s,n,kind){if(s.sunk)return;s.hull=Math.max(0,s.hull-n);number(s.x,5,s.z,Math.round(n),kind);if(!s.hull)sink(s)}
  function sink(s){s.sunk=G.t;if(s.side)G.tally.sunk++;word(s===flag()?'기함이 가라앉는다!':s.side?`${s.name} 침몰!`:'호위선이 가라앉습니다!',1600);G.w.puffs.burst('spray',s.x,1,s.z,40,7,1.1,1.6);tone(90);G.shake=.6
    if(s===flag())return finish('lose');if(!fleetOf(1).length)finish('win')}
  function volley(s,fire){
    if(!G||G.phase!=='sail'||!s||s.sunk)return;const foe=nearest(s),wait=fire?'hot':'reload';if(!foe||s[wait]>0)return;const d=far(s,foe);if(d>92)return s===flag()&&!G.auto&&word('너무 멉니다 · 더 다가가세요');s[wait]=fire?11:s===flag()?3.2:4.6
    const n=phone?14:20,side=Math.abs(Math.sin(Math.atan2(foe.x-s.x,foe.z-s.z)-s.h)),luck=clamp(1.25-d/130)*(.55+.45*side),time=d/46+.35,lead_=[foe.x+Math.sin(foe.h)*foe.v*time*.8,foe.z+Math.cos(foe.h)*foe.v*time*.8];if(s===flag())tone(fire?300:560)
    for(let i=0;i<n;i++){const k=(i/n-.5)*18,a=[s.x+Math.sin(s.h)*k,2.4,s.z+Math.cos(s.h)*k],on=Math.random()<luck,q=(Math.random()-.5)*19,b=on?[lead_[0]+Math.sin(foe.h)*q+rand(-2,2),rand(1.2,4),lead_[1]+Math.cos(foe.h)*q+rand(-2,2)]:[lead_[0]+rand(-14,14),0,lead_[1]+rand(-14,14)]
      G.w.arrows.add(a,b,time,p=>{if(!G)return;if(!on)return G.w.puffs.burst('spray',p[0],.2,p[2],2,1.6,.3,.5);if(foe.sunk)return;if(fire&&Math.random()<.34){foe.burn=Math.min(9,foe.burn+2.6);G.w.puffs.burst('fire',...p,3,1,.7,.6)}foe.crew=Math.max(2,foe.crew-(Math.random()<.42?1:0));wound(foe,fire?.9:.6*(s.side?1:1+heroes[lead].guard/220))},fire,1.7)}
  }
  function ram(){const s=flag();if(!s||G.phase!=='sail')return;if(s.boost>-7)return word(`노 젓는 병사들이 숨을 고릅니다`);s.boost=3.4;const f=nearest(s);if(f)G.goal={ship:f};word('노를 저어라! 들이받는다!');tone(220)}
  function hook(from){
    if(!G||G.phase!=='sail')return;const s=flag(),foe=from||nearest(s);if(!foe)return;if(!from&&far(s,foe)>27)return word('갈고리가 닿지 않습니다 · 더 붙으세요');G.phase='cut';word(from?'적이 갈고리를 걸었다! 맞서라!':'갈고리를 걸어라! 돌격!',1700,true);tone(260);G.el.querySelector('.sfFade').classList.add('on');const g=G
    setTimeout(()=>{if(G!==g||g.over)return;board(foe);g.el.querySelector('.sfFade').classList.remove('on')},900)
  }
  function board(foe){
    const s=flag();G.sea={ships:G.ships.map(q=>[q,q.x,q.z,q.h])};G.foe=foe;G.phase='melee';G.w.reef.value=1;const gap=beam[s.kind]+beam[foe.kind]+.12;G.deck={a:s.kind,b:foe.kind,gap};s.x=s.z=s.h=0;s.v=0;foe.x=gap;foe.z=0;foe.h=0;foe.v=0;s.burn=foe.burn=0
    let i=0;for(const q of G.ships)if(q!==s&&q!==foe&&!q.sunk&&!q.taken){const a=1.9+i++*1.3;q.x=Math.cos(a)*85;q.z=60+Math.sin(a)*60;q.h=a}
    const h=G.hero;Object.assign(h,{x:-.6,z:0,face:Math.PI/2,act:null,v:0});troop(s.crew,foe.crew,[[-1.6,1.4],[gap-1.4,gap+1.6]],G.o.power+(foe.boss?3:0),foe);G.yaw=Math.PI/2;G.pitch=.5;keys();word(foe.boss?`${G.o.name}의 기함에 올랐다!`:'적선에 올랐다!',1500)
  }
  function unboard(win){
    const s=flag(),foe=G.foe,left=k=>clamp(G.men.filter(m=>m.side===k&&!m.rig&&m.hp>0).length/(G.troops[k]||1));s.crew=Math.max(4,Math.round(s.crew*(.35+.65*left(0))));if(win){foe.taken=true;G.tally.took++;foe.crew=0}
    if(!win)return finish('lose');if(!fleetOf(1).length)return finish('win')
    G.phase='cut';word(`${foe.name}을 빼앗았다!`,1700,true);G.el.querySelector('.sfFade').classList.add('on');const g=G;setTimeout(()=>{if(G!==g)return;for(const [q,x,z,h] of g.sea.ships)Object.assign(q,{x,z,h});for(const m of g.men)if(m.rig){g.w.scene.remove(m.rig.root);m.rig.root.userData.release()}g.men=[];g.chief=null;g.w.reef.value=0;g.phase='sail';g.goal=null;g.hero.hp=Math.min(g.hero.most,g.hero.hp+g.hero.most*.3);for(const q of fleetOf(1))q.grab=-6;keys();g.el.querySelector('.sfFade').classList.remove('on')},1100)
  }
  // ---------- close fighting ----------
  function troop(mine,theirs,xs,power,foe){
    const size=n=>clamp(Math.round(n/3.2),5,phone?12:15);G.men=[];G.troops=[size(mine),size(theirs)];const tough=1+power*.045,kinds=['창','극','노','창','극']
    for(const side of [0,1])for(let i=0;i<G.troops[side];i++){const row=i%3,z=-4.5+(i/G.troops[side])*11;G.men.push({side,kind:kinds[i%5],x:rand(...xs[side]),z:z+row*.2,y:1,face:side?-Math.PI/2:Math.PI/2,hp:side?46*tough:46,v:0,cool:rand(.4,1.8),lean:0,seed:Math.random(),gone:0})}
    mates([[-1.2,-2.4],[-1.2,2.6]]);captain(xs[1][1]-.6,-3,power,foe?.boss!==false)
  }
  function mates(spots){(state.deployed||[]).filter(i=>i!==lead&&heroes[i]).slice(0,phone?1:2).forEach((id,i)=>{const [x,z]=spots[i];G.men.push({mate:true,side:0,name:heroes[id].name,kind:'극',x,z,y:1,face:G.o.land?0:Math.PI/2,hp:95+heroes[id].guard*.6,most:1,v:0,cool:1+i*.5,gone:0,seed:.5,power:10+heroes[id].force*.09,rig:officer(castId(id),!!G.o.land)})})}
  function captain(x,z,power,real){if(!real){G.chief=null;return}const {o}=G;G.chief={chief:true,side:1,name:o.captain?.name||'두목',x,z,y:1,face:-Math.PI/2,hp:200+power*26,most:200+power*26,v:0,cool:2,gone:0,power:12+power*1.3,rig:officer(castId(o.captain?.id??237),!!o.captain?.ride)};G.men.push(G.chief)}
  function landing(){
    const {o}=G,n=clamp(Math.round(o.men/3.5),6,phone?10:13),m=clamp(Math.round(o.crew/3),5,phone?14:18);G.troops=[n,m];const tough=1+o.power*.04
    for(let i=0;i<n;i++)G.men.push({side:0,kind:i%2?'기':'창',x:(i-n/2)*2.1,z:-9-(i%2)*2.2,y:0,face:0,hp:48,v:0,cool:rand(.5,2),lean:0,seed:Math.random(),gone:0});for(let i=0;i<m;i++)G.men.push({side:1,kind:['극','창','노','창','극','기'][i%6],x:(i-m/2)*2.2,z:17+(i%3)*2.4,y:0,face:Math.PI,hp:62*tough,v:0,cool:rand(.5,2),lean:0,seed:Math.random(),gone:0})
    mates([[-3.2,-6],[3.2,-6]]);captain(0,24,o.power,true);G.chief.y=0;G.chief.face=Math.PI;Object.assign(G.hero,{x:0,z:-5,face:0});G.yaw=0;G.pitch=.36;keys()
  }
  // Where a foot may stand, and how high it is there.
  function settle(u){
    if(G.o.land){const r=Math.hypot(u.x,u.z);if(r>50){u.x*=50/r;u.z*=50/r}u.y=G.w.hill(u.x,u.z);return}
    const {a,b,gap}=G.deck,za=stern(a),zb=stern(b);u.z=clamp(u.z,Math.max(-9.4,Math.min(za,zb)),9.6);const wa=wide(a,u.z),wb=wide(b,u.z),L=wa,R=gap-wb;u.x=clamp(u.x,-wa,gap+wb);const onB=u.x>(L+R)/2;if(u.z<(onB?zb:za))u.z=onB?zb:za
    if(u.x>L&&u.x<R){if(Math.abs(u.z)>6.4)u.x=onB?R:L;const k=clamp((u.x-L)/Math.max(.1,R-L));u.y=1.02+.72*Math.sin(k*Math.PI)}else u.y=1.02
  }
  const foesOf=u=>G.men.concat(u.side?G.hero:[]).filter(m=>m.side!==u.side&&m.hp>0)
  const reachOf=u=>(u.kind==='노'?15:u.kind==='기'?2.9:u.rig?u.rig.ride?3:2.5:2.2)
  function harm(u,n,by,push=.5){
    if(u.hp<=0||u.safe>0||G.over)return;u.hp-=n;const dx=u.x-by.x,dz=u.z-by.z,l=Math.hypot(dx,dz)||1;if(!u.me||push>1){u.x+=dx/l*push;u.z+=dz/l*push;settle(u)}G.w.puffs.burst('spark',u.x,u.y+1.2,u.z,by.me?6:3,2.4,.09,.3);if(u.side||u.me)number(u.x,u.y+2,u.z,Math.round(n),u.me?'mine':by.me?'big':'');u.reel=.22
    if(u.me){G.hero.rage=Math.min(100,G.hero.rage+5);G.shake=Math.max(G.shake,.22);G.el.classList.remove('hurt');void G.el.offsetWidth;G.el.classList.add('hurt')}
    if(u.hp<=0){u.hp=0;u.gone=.001;u.act=null;if(u.side)G.tally.down++;if(u.chief){word(`${u.name}${josa(u.name,'을','를')} 쓰러뜨렸다! 적이 무기를 버린다!`,1900,true);G.slow=1.1;for(const m of G.men)if(m.side&&m.hp>0&&!m.chief)m.yield_=true;tone(720)}}
  }
  function swing(move,k=1,reach=2.7){const h=G.hero;if(G.phase!=='melee'||h.hp<=0||h.act&&h.act.t<h.act.time*.62)return false;const M={n1:[.4,[.44],2.7],n2:[.38,[.44],2.9],n3:[.42,[.42],1.7],n4:[.52,[.42,.66],6.3],n5:[.6,[.52],2.4],down:[.86,[.62],6.3],whirl:[1.05,[.18,.34,.5,.66,.84],6.3]}[move];const f=foesOf(h).map(u=>[u,Math.hypot(u.x-h.x,u.z-h.z)]).sort((a,b)=>a[1]-b[1])[0];if(f&&f[1]<5.5&&(!h.v||f[1]<3))h.face=Math.atan2(f[0].x-h.x,f[0].z-h.z);h.act={move,t:0,time:M[0],hits:[...M[1]],arc:M[2],k,reach:reach+(h.ride?1.1:0)};tone(200+Math.random()*60);return true}
  function hit(){const h=G?.hero;if(!h||G.over)return;if(swing(['n1','n2','n3','n4'][h.combo%4],h.combo%4===3?1.4:1)){h.combo++;h.comboAt=G.t}}
  function heavy(){if(G&&!G.over&&G.hero.heavy>G.t)return;if(G&&!G.over&&swing(G.hero.ride?'n5':'down',2.1,3.6))G.hero.heavy=G.t+2.6}
  function rage(){const h=G?.hero;if(!h||G.over||G.phase!=='melee')return;if(h.rage<100)return word('기합이 아직 차지 않았습니다',800);if(swing('whirl',1.7,4.8)){h.rage=0;h.safe=1.2;word(`${heroes[lead].name} · 회천무쌍!`,1200,true)}}
  function roll(){const h=G?.hero;if(!h||G.over||G.phase!=='melee'||h.dash>0||h.hp<=0)return;h.dash=.3;h.safe=.42;h.act=null;G.w.puffs.burst('dust',h.x,h.y+.1,h.z,5,1.2,.4,.5)}
  function strike(u,foe){u.cool=u.rig?rand(1.1,1.9):rand(1.4,2.7)*(u.side?1:1.05);if(u.rig){u.act={move:['n1','n3','n5','n4'][Math.random()*4|0],t:0,time:.95};setTimeout_(u,.45,()=>{const h=foe;if(u.hp>0&&Math.hypot(h.x-u.x,h.z-u.z)<reachOf(u)+.9)harm(h,u.power*rand(.8,1.25),u,1.1)});return}
    u.lunge=.6;if(u.kind==='노'){G.w.arrows.add([u.x,u.y+1.3,u.z],[foe.x+rand(-.4,.4),foe.y+1.1,foe.z+rand(-.4,.4)],Math.hypot(foe.x-u.x,foe.z-u.z)/24,()=>{if(G&&foe.hp>0&&Math.random()<.62)harm(foe,foe.me?rand(4,8):rand(6,11),u,.1)});return}
    setTimeout_(u,.27,()=>{if(foe.hp>0&&u.hp>0&&Math.hypot(foe.x-u.x,foe.z-u.z)<reachOf(u)+.8)harm(foe,foe.me?rand(5,9)*(1+G.o.power*.05):rand(8,14)*(u.side?1+G.o.power*.03:1),u,.25)})}
  const later=[];function setTimeout_(u,s,fn){later.push([G,G.t+s,fn])}
  function melee(dt){
    const h=G.hero,all=G.men.concat(h);for(const d of [...later])if(d[0]!==G||d[1]<=G.t){later.splice(later.indexOf(d),1);if(d[0]===G)d[2]()}
    // The hero.
    h.safe=Math.max(0,(h.safe||0)-dt);h.dash=Math.max(0,(h.dash||0)-dt);h.rage=Math.min(100,h.rage+dt*1.6);if(h.combo&&G.t-(h.comboAt||0)>1.1)h.combo=0
    if(h.hp>0){let [sx,sy]=G.stick;const K=G.keys;if(K.has('a')||K.has('arrowleft'))sx=-1;if(K.has('d')||K.has('arrowright'))sx=1;if(K.has('w')||K.has('arrowup'))sy=-1;if(K.has('s')||K.has('arrowdown'))sy=1;let wx,wz;const l=Math.min(1,Math.hypot(sx,sy))
      if(G.auto&&l<.1){const f=foesOf(h).map(u=>[u,Math.hypot(u.x-h.x,u.z-h.z)+(u.chief?1.5:0)]).sort((a,b)=>a[1]-b[1])[0];if(f){const [u,d]=f;if(d>2.3){wx=(u.x-h.x)/d;wz=(u.z-h.z)/d}else if(!h.act||h.act.t>h.act.time*.75){if(h.rage>=100)rage();else if(!(h.heavy>G.t)&&Math.random()<.3)heavy();else hit()}}}
      else if(l>.1){const a=Math.atan2(-sx,-sy)+G.yaw;wx=Math.sin(a)*l;wz=Math.cos(a)*l}
      const top=(h.ride?9:5)*(h.act?.32:1);if(h.dash>0){const a=wx!==undefined?Math.atan2(wx,wz):h.face;h.x+=Math.sin(a)*13*dt;h.z+=Math.cos(a)*13*dt;h.v=7}else if(wx!==undefined){h.v=lerp(h.v,top*Math.hypot(wx,wz),Math.min(1,dt*9));if(!h.act)h.face+=wrapA(Math.atan2(wx,wz)-h.face)*Math.min(1,dt*12);h.x+=wx*top*dt;h.z+=wz*top*dt}else h.v=lerp(h.v,0,Math.min(1,dt*12))
      if(h.act){const a=h.act;a.t+=dt;while(a.hits.length&&a.t/a.time>=a.hits[0]){a.hits.shift();let n=0;for(const u of foesOf(h)){const dx=u.x-h.x,dz=u.z-h.z,d=Math.hypot(dx,dz);if(d<a.reach&&Math.abs(wrapA(Math.atan2(dx,dz)-h.face))<a.arc/2){harm(u,h.power*a.k*rand(.85,1.2),h,a.k>1.3?1.7:.7);n++}}if(n){h.rage=Math.min(100,h.rage+4*n);G.shake=Math.max(G.shake,a.k>1.3?.35:.12);tone(130)}if(a.k>1.6)G.w.puffs.burst('dust',h.x,h.y+.1,h.z,9,3,.6,.7)}if(a.t>=a.time)h.act=null}
      settle(h)
    }else{h.gone+=dt;if(!G.over)G.o.land?finish('lose'):unboard(false)}
    // Everybody else.
    for(const u of G.men){
      if(u.hp<=0){u.gone+=dt;continue}u.reel=Math.max(0,(u.reel||0)-dt);u.lunge=Math.max(0,(u.lunge||0)-dt);if(u.act){u.act.t+=dt;if(u.act.t>=u.act.time)u.act=null}u.cool-=dt;let vx=0,vz=0;if(u.yield_){u.v=0;u.lean=-.25;continue}
      if(!u.foe||u.foe.hp<=0||(u.seek??0)<G.t){u.seek=G.t+rand(.5,.9);u.foe=foesOf(u).map(q=>[q,Math.hypot(q.x-u.x,q.z-u.z)+(q.me?-.6:0)]).sort((a,b)=>a[1]-b[1])[0]?.[0];if(u.side&&(u.seed<.34||u.chief)&&G.hero.hp>0&&Math.hypot(G.hero.x-u.x,G.hero.z-u.z)<14)u.foe=G.hero}
      const f=u.foe;if(f&&!u.reel){const dx=f.x-u.x,dz=f.z-u.z,d=Math.hypot(dx,dz)||1,want=reachOf(u)*(u.kind==='노'?1:.86);u.face+=wrapA(Math.atan2(dx,dz)-u.face)*Math.min(1,dt*7);if(d>want){vx=dx/d;vz=dz/d}else if(u.kind==='노'&&d<4){vx=-dx/d*.5;vz=-dz/d*.5}if(d<=want+.2&&u.cool<=0)strike(u,f)}
      for(const q of all)if(q!==u&&q.hp>0){const dx=u.x-q.x,dz=u.z-q.z,d=Math.hypot(dx,dz),r=u.kind==='기'||q.kind==='기'?1.5:.85;if(d<r&&d>.001){const k=(r-d)*4;vx+=dx/d*k;vz+=dz/d*k}}
      const s=(u.kind==='기'?6:u.mate?u.rig.ride?7:3.8:u.chief?3.4:3)*(u.act?.2:1),l=Math.hypot(vx,vz),m=Math.min(1,l);if(l>.05){u.x+=vx/l*m*s*dt;u.z+=vz/l*m*s*dt}u.v=lerp(u.v,l>.15?m*s:0,Math.min(1,dt*8));settle(u)}
    if(!G.over&&h.hp>0&&!G.men.some(m=>m.side&&m.hp>0&&!m.yield_)){if(G.won===undefined)G.won=G.t+1.6;else if(G.t>G.won){G.won=undefined;G.fell=clamp(1-G.men.filter(m=>!m.side&&!m.rig&&m.hp>0).length/G.troops[0]);G.o.land?finish('win'):unboard(true)}}
  }
  function sailing(dt){
    for(const s of G.ships){
      if(s.sunk||s.taken)continue;s.reload-=dt;s.hot-=dt;s.boost-=dt;const foe=nearest(s),me=s===flag();if(!foe)continue;let aim=null,push=1;const d=far(s,foe),to=Math.atan2(foe.x-s.x,foe.z-s.z)
      if(me&&!G.auto){if(G.goal){const g=G.goal.ship||G.goal;if(G.goal.ship&&(g.sunk||g.taken))G.goal=null;else{const l=Math.hypot(g.x-s.x,g.z-s.z);aim=Math.atan2(g.x-s.x,g.z-s.z);if(!G.goal.ship&&l<7){G.goal=null;aim=null}else if(G.goal.ship&&l<21&&s.boost<=0)push=.35}}else push=.45}
      else{const close=me?22:s.boss?20:40;if(d>close+26)aim=to;else if(d>close)aim=to+(s.mood%2<1?1:-1)*.75;else if(me||s.boss)aim=to+.35;else aim=to+Math.PI/2*(s.mood%2<1?1:-1);if(d<25&&(me||s.boss))push=.5;if(!s.side||Math.random()<.6)volley(s);if(s.boss&&s.hot<=0&&G.t>14&&Math.random()<dt*.35)volley(s,true);if(me&&s.hot<=0&&d<80)volley(s,true);if(me&&d<26&&G.t>6&&(foe.crew<s.crew*1.25||foe.hull<foe.most*.6)){hook();return}}
      const top=s.top*(s.boost>0?1.75:1)*(.55+.45*s.hull/s.most)*push;s.v=lerp(s.v,top,Math.min(1,dt*.7));if(aim!==null){const k=wrapA(aim-s.h);s.lean=lerp(s.lean||0,clamp(k,-1,1),dt*2);s.h+=clamp(k,-1,1)*(.62+.02*s.v)*dt}else s.lean=lerp(s.lean||0,0,dt*2);s.x+=Math.sin(s.h)*s.v*dt;s.z+=Math.cos(s.h)*s.v*dt
      if(s.v>1.5&&Math.random()<dt*24*s.v/9){const e=rand(-1,1),b=Math.random()<.45;G.w.puffs.add('spray',s.x+Math.sin(s.h)*(b?11.5:-11)+Math.cos(s.h)*e*2,.25,s.z+Math.cos(s.h)*(b?11.5:-11)-Math.sin(s.h)*e*2,Math.cos(s.h)*e*2.2,b?1.7:.3,-Math.sin(s.h)*e*2.2,.6,b?.7:1.9,2)}
      if(s.burn>0){s.burn-=dt;wound_(s,dt*1.6);if(Math.random()<dt*20){const k=rand(-8,8);G.w.puffs.add('fire',s.x+Math.sin(s.h)*k,rand(1.4,4),s.z+Math.cos(s.h)*k,rand(-.4,.4),2.4,rand(-.4,.4),1,.6,.3);if(Math.random()<.4)G.w.puffs.add('smoke',s.x+Math.sin(s.h)*k,4,s.z+Math.cos(s.h)*k,1.2,3,0,1.3,2.4,2)}}
      // A robber captain throws his own hooks once he lies alongside.
      if(s.boss&&s.side&&G.o.boards!==false){if(far(s,flag())<23)s.grab+=dt;else s.grab=Math.max(Math.min(0,s.grab),s.grab-dt);if(s.grab>4.5&&G.phase==='sail'){s.grab=-9;hook(s);return}}
    }
    for(let i=0;i<G.ships.length;i++)for(let j=i+1;j<G.ships.length;j++){const a=G.ships[i],b=G.ships[j];if(a.sunk||b.sunk||a.taken||b.taken)continue;let hitAt=null,m=9;for(const p of [-8,0,8])for(const q of [-8,0,8]){const dx=a.x+Math.sin(a.h)*p-b.x-Math.sin(b.h)*q,dz=a.z+Math.cos(a.h)*p-b.z-Math.cos(b.h)*q,d=Math.hypot(dx,dz);if(d<m){m=d;hitAt=[dx/(d||1),dz/(d||1),p,q]}}if(m<7){const [nx,nz,p,q]=hitAt,k=(7-m)*.5;a.x+=nx*k;a.z+=nz*k;b.x-=nx*k;b.z-=nz*k
      if(a.side!==b.side)for(const [x,y,o,e] of [[a,b,p,-1],[b,a,q,1]])if(o===8&&x.v>6&&(x.bump||0)<G.t&&(Math.sin(x.h)*nx+Math.cos(x.h)*nz)*e>.55){x.bump=G.t+4;const n=x.v*(x.boost>0?3.4:1.5);wound(y,n,'big');wound(x,n*.16);y.crew=Math.max(2,y.crew-3);x.v*=.25;G.shake=.6;G.w.puffs.burst('spray',(x.x+y.x)/2,1.5,(x.z+y.z)/2,26,6,.8,1);word(x.side?'적선이 들이받았다!':'적선의 옆구리를 들이받았다!');tone(80);x.boost=Math.min(x.boost,0)}}}
  }
  const wound_=(s,n)=>{s.hull=Math.max(0,s.hull-n);if(!s.hull&&!s.sunk)sink(s)}
  // ---------- a frame ----------
  function loop(ms){
    if(!G)return;G.frame=requestAnimationFrame(loop);if(ms-G.last<(phone?24:14)||document.hidden){if(document.hidden)G.last=ms;return}let dt=Math.min(.05,(ms-G.last)/1000);G.last=ms;G.slow=Math.max(0,(G.slow||0)-dt);if(G.slow)dt*=.35;const {w,hero:h}=G;for(let k=0;k<G.speed&&G;k++){G.t+=dt;if(!$('dialog[open]')){if(G.phase==='sail'&&!G.over)sailing(dt);else if(G.phase==='melee')melee(dt)}}if(!G)return;const t=G.t;w.uTime.value=t
    const afloat=G.phase!=='melee'&&!G.o.land,calm=G.phase==='melee'?.25:1
    for(const s of G.ships){const m=s.mesh;m.userData.up.visible=G.phase!=='melee'||s!==flag()&&s!==G.foe;s.wash.visible=!s.sunk&&!s.taken;if(s.taken&&G.phase==='sail'){m.visible=false;continue}s.wash.position.set(s.x,swell(s.x,s.z,t)*calm+.12,s.z);s.wash.rotation.y=s.h;s.wash.scale.y=1+clamp(s.v/9)*(G.phase==='sail'?1:0);const down=s.sunk?t-s.sunk:0;m.visible=down<9;const y=swell(s.x,s.z,t)*calm;m.position.set(s.x,y*.7*calm-down*1.1,s.z);m.rotation.set((swell(s.x+Math.sin(s.h)*8,s.z+Math.cos(s.h)*8,t)-swell(s.x-Math.sin(s.h)*8,s.z-Math.cos(s.h)*8,t))*-.06*calm-down*.07,s.h,(s.lean||0)*.12*calm+Math.sin(t*.9+s.mood)*.025*calm+down*.06,'YXZ');if(s.sunk&&down<5&&Math.random()<.3)w.puffs.add('spray',s.x+rand(-6,6),.3,s.z+rand(-6,6),0,1,0,1,1.4,2)}
    // People: crews on the decks from a distance, or the fight itself.
    w.crowd.begin(1);w.blots.begin();for(const q of w.shade||[])w.blots.put(...q)
    if(afloat){for(const s of G.ships){if(s.sunk||s.taken)continue;const n=clamp(Math.round(s.crew/4),2,9),c=Math.cos(s.h),q=Math.sin(s.h);for(let i=0;i<n;i++){const z=stern(s.kind)+1+i*1.55,x=(i%2?1:-1)*Math.max(.4,wide(s.kind,z)*.72);w.crowd.put([12,17,15][i%3],s.x+x*c+z*q,1+s.mesh.position.y,s.z-x*q+z*c,s.h+(i%2?1.57:-1.57),s.reload>2.4&&s.reload<3.2?'thrust':'idle',s.reload>2.4?(3.2-s.reload)/.8:t*.2+i*.3,{cell:.13,color:s.side?(rough(G.o)?'#5b2a1e':G.o.colour):'#2456b4'})}}}
    else for(const u of G.men){if(u.chief||u.gone>5)continue;if(u.rig)continue;soldier(u,t,dt);if(!u.gone)w.blots.put(u.x,u.y,u.z,u.kind==='기'?1.25:.6)}
    if(!afloat){for(const u of [h,...G.men.filter(m=>m.rig)]){if(u.gone>4){u.rig.root.visible=false;continue}show(u.rig,u,dt,t);if(!(u.hp<=0))w.blots.put(u.x,u.y,u.z,u.rig.ride?1.3:.7)}h.rig.root.visible=true}else h.rig.root.visible=false
    w.crowd.end();w.blots.end();w.arrows.step(dt,w.puffs);w.puffs.step(dt);view(dt);hud()
  }
  let eye,at_
  function view(dt){
    const {w,canvas:c,el}=G,W=el.clientWidth,H=el.clientHeight,{renderer:r}=sea3D.inner,dpr=Math.min(phone?1.5:1.6,devicePixelRatio||1);if(!W||!H)return;if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){r.setPixelRatio(dpr);r.setSize(W,H,false)}w.camera.aspect=W/H;w.camera.fov=W<H?58:46;w.camera.updateProjectionMatrix()
    eye??=V3();at_??=V3();const sail=G.phase!=='melee'&&!G.o.land,f=sail?flag():G.hero,s=.0+G.shake;G.shake=Math.max(0,G.shake-dt*1.6);let dist,lift;if(sail){const foe=nearest(f);if(G.look<G.t&&foe)G.yaw+=wrapA(Math.atan2(foe.x-f.x,foe.z-f.z)-G.yaw)*Math.min(1,dt*1.3);const d=foe?far(f,foe):60;dist=clamp(34+d*.22,38,66);lift=2+G.pitch*dist*.8;at_.set(f.x+Math.sin(G.yaw)*Math.min(d*.42,46),3,f.z+Math.cos(G.yaw)*Math.min(d*.42,46))}else{if(G.o.land&&G.look<G.t&&(G.auto||G.stick[0]||G.stick[1]))G.yaw+=wrapA(G.hero.face-G.yaw)*Math.min(1,dt*.8);dist=G.o.land?11:9.4;lift=G.pitch*dist*1.15+1.2;at_.set(f.x+Math.sin(G.yaw)*2.4,f.y+1.2,f.z+Math.cos(G.yaw)*2.4)}
    dist*=G.near||1;lift*=G.near||1;eye.set(f.x-Math.sin(G.yaw)*dist,(sail?0:f.y)+lift,f.z-Math.cos(G.yaw)*dist);if(G.o.land)eye.y=Math.max(eye.y,w.hill(eye.x,eye.z)+1.5);const k=G.cut===G.phase?Math.min(1,dt*(sail?3:9)):1;G.cut=G.phase;w.camera.position.lerp(eye,k);if(s>0){w.camera.position.x+=rand(-s,s)*.5;w.camera.position.y+=rand(-s,s)*.4}(G.aim??=at_.clone()).lerp(at_,k);w.camera.lookAt(G.aim);w.camera.updateMatrixWorld()
    if(w.sea)w.sea.material.uniforms.uAt.value.set(Math.round(f.x/4)*4,Math.round(f.z/4)*4);const z=sail?56:G.o.land?24:17;Object.assign(w.sun.shadow.camera,{left:-z,right:z,top:z,bottom:-z});w.sun.shadow.camera.updateProjectionMatrix();w.sun.target.position.set(f.x,0,f.z);w.sun.position.copy(w.sun.target.position).addScaledVector(w.dir,70);r.render(w.scene,w.camera)
  }
  let hudAt=0
  function hud(){
    if(performance.now()-hudAt<120)return;hudAt=performance.now();const {el,hero:h}=G,mel=G.phase==='melee',q=s=>el.querySelector(s),f=flag();q('.sfMine .sfBar i').style.width=100*(mel||G.o.land?h.hp/h.most:f.hull/f.most)+'%';q('.sfMine small').textContent=mel||G.o.land?`우리 편 ${G.men.filter(m=>!m.side&&m.hp>0).length}명`:`기함 · 병사 ${f.crew}명${fleetOf(0).length>1?` · 호위선 ${fleetOf(0).length-1}척`:''}`
    q('.sfFoes').innerHTML=mel?(G.chief?`<div><b>${G.chief.name}</b><span class="sfBar foe"><i style="width:${100*Math.max(0,G.chief.hp)/G.chief.most}%"></i></span></div>`:'')+`<small>남은 적 ${G.men.filter(m=>m.side&&m.hp>0&&!m.yield_).length}명</small>`:G.ships.filter(s=>s.side).map(s=>`<div class="${s.sunk||s.taken?'out':''}"><b>${s.name}</b><span class="sfBar foe"><i style="width:${s.taken?0:100*s.hull/s.most}%"></i></span><small>${s.sunk?'침몰':s.taken?'나포':`${s.crew}명 · ${Math.round(far(f,s))}보`}</small></div>`).join('')
    const key=(id,left,full,ready=true)=>{const b=q(`[data-key=${id}]`);if(!b)return;b.firstChild.style.transform=`scaleY(${clamp(left/full)})`;b.classList.toggle('dim',!ready||left>0);b.classList.toggle('glow',ready&&left<=0&&(id==='hook'||id==='rage'))}
    if(mel){key('heavy',(h.heavy||0)-G.t,2.6);key('rage',100-h.rage,100);key('roll',h.dash||0,.3)}else if(!G.o.land){const e=nearest(f),d=e?far(f,e):999;key('arrow',f.reload,3.2,d<92);key('fire',f.hot,11,d<92);key('ram',f.boost+7,10.4);key('hook',0,1,d<27)}
  }
  return {start,zoom(k){if(G)G.near=clamp((G.near||1)/k,.55,2)},get state(){return G}}
})()
