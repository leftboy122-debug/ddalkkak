// The living chart: one displaced sheet for land and sea, with the fleet, the caravan, towns and weather on it.
// One world unit is one degree. X runs east from 25°W, Z runs south from 76°N, Y is up.
const sea3D=(()=>{
  const WEST=-25,NORTH=76,SOUTH=-48,DEG=Math.PI/180
  const phone=matchMedia('(pointer:coarse)').matches,still=matchMedia('(prefers-reduced-motion: reduce)').matches
  const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
  const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
  const wrap=x=>(x%360+360)%360
  const X=lon=>wrap(lon-WEST),Z=lat=>NORTH-lat
  let host,renderer,scene,camera,sheet,clouds,sun,frame,last=0,ready,relief,tint,noise,fogMap,fogCtx,fleet,caravan,towns=[],trees,treeSpot,wake,gulls,sparkle
  const view={x:0,z:0,dist:11,goal:11,free:false,y:0}
  const mark={x:0,z:0,heading:0,mode:'sea',moving:false,lean:0}
  let storm=0,stormGoal=0,onTick,uniforms
  const near=()=>clamp((46-view.dist)/28)
  // ---------- CPU copy of the relief ----------
  async function pixels(src,w,h){
    const img=new Image();img.src=src;await img.decode()
    const c=document.createElement('canvas');c.width=w||img.width;c.height=h||img.height
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,c.width,c.height)
    return {w:c.width,h:c.height,data:g.getImageData(0,0,c.width,c.height).data,img}
  }
  function read(map,x,z,k){
    const u=wrap(x)/360*map.w-.5,v=clamp(z/(NORTH-SOUTH),0,.9999)*map.h-.5,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j
    const q=(a,b)=>map.data[(clamp(j+b,0,map.h-1)*map.w+(i+a+map.w)%map.w)*4+k]
    return (q(0,0)*(1-f)+q(1,0)*f)*(1-g)+(q(0,1)*(1-f)+q(1,1)*f)*g
  }
  const lift=()=>1+.9*(1-near())
  const coast=(x,z)=>(read(relief,x,z,2)-128)/127*1.6
  // The bare facts of a place, for whoever raises ground of their own.
  const facts=(lat,lon)=>{const x=X(lon),z=Z(lat);return {shore:coast(x,z),high:read(relief,x,z,0)/255,r:read(tint,x,z,0),g:read(tint,x,z,1),b:read(tint,x,z,2)}}
  // A town of another part of the world, lit for a scene that writes its own gamma. None where eastern walls will do.
  let plainKit;function abroad(set){const k=kitOf[set]||'east';if(k==='east')return null;plainKit??=(()=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});m.keep=true;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace(/#include <(colorspace|encodings)_fragment>/,'gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));')};m.customProgramCacheKey=()=>'plainkit';return m})();return new T.Mesh(townModel(set).geometry.clone(),plainKit)}
  const height=(x,z)=>{const s=coast(x,z);return s<=0?0:1.5*Math.pow(read(relief,x,z,0)/255,1.3)*clamp(s/.14)*lift()+.015}
  // A tiling height field with its slope, reused for swell, cloud and ground grain.
  function grain(){
    const n=256,H=new Float32Array(n*n)
    for(let o=0,f=4,a=1;o<6;o++,f*=2,a*=.52){
      const p=Float32Array.from({length:f*f},(_,i)=>hash(i%f+o*17,Math.floor(i/f)+o*31))
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const u=x/n*f,v=y/n*f,i=Math.floor(u),j=Math.floor(v),s=t=>t*t*(3-2*t),a1=s(u-i),b1=s(v-j),q=(c,d)=>p[(j+d)%f*f+(i+c)%f]
        H[y*n+x]+=a*lerp(lerp(q(0,0),q(1,0),a1),lerp(q(0,1),q(1,1),a1),b1)
      }
    }
    let lo=9,hi=-9;for(const h of H){lo=Math.min(lo,h);hi=Math.max(hi,h)}
    const d=new Uint8Array(n*n*4),at=(x,y)=>(H[(y+n)%n*n+(x+n)%n]-lo)/(hi-lo)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=(y*n+x)*4;d[k]=128+(at(x+1,y)-at(x-1,y))*900;d[k+1]=128+(at(x,y+1)-at(x,y-1))*900;d[k+2]=at(x,y)*255;d[k+3]=255}
    const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
    return t
  }
  function picture(img,colour){
    const t=new T.CanvasTexture(img);t.wrapS=T.RepeatWrapping;t.wrapT=colour==='tile'?T.RepeatWrapping:t.wrapT
    if(colour)t.colorSpace=T.SRGBColorSpace
    t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
    return t
  }
  const common=`
    uniform sampler2D uRelief,uNoise;uniform float uTime,uStorm,uNear,uLift;
    const vec2 SPAN=vec2(360.,124.);
    vec2 chart(vec2 p){return vec2(p.x/SPAN.x,1.-p.y/SPAN.y);}
    vec4 land(vec2 p){return texture2D(uRelief,chart(p));}
    float coastOf(vec4 r){return (r.b*255.-128.)/127.*1.6;}
    float rise(vec4 r,float s){return s<=0.?0.:1.5*pow(r.r,1.3)*clamp(s/.14,0.,1.)*uLift+.015;}`
  const vertex=`
    uniform vec2 uCentre;uniform vec2 uSize;varying vec3 vW;varying float vS;${common}
    void main(){
      vec2 p=uCentre+position.xy*uSize;vec4 r=land(p);float s=coastOf(r);
      float y=rise(r,s);
      if(s<=0.){float deep=clamp(-s*3.,0.,1.);y=deep*uNear*(.018+.085*uStorm)*(sin(p.x*3.1+uTime*1.3)+sin(p.y*4.3-uTime*1.7+p.x*1.4)+.7*sin(p.x*7.+p.y*5.+uTime*2.6));}
      vW=vec3(p.x,y,p.y);vS=s;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
    }`
  const fragment=`
    precision highp float;varying vec3 vW;varying float vS;${common}
    uniform sampler2D uLand,uGrass,uEarth,uRock,uLeaf,uFog;uniform vec3 uSun,uEye,uSunColor,uSky;uniform vec2 uShip;uniform float uHaze;
    vec3 grainOf(sampler2D t,vec2 p){return texture2D(t,p).rgb/(texture2D(t,p,9.).rgb+.02);}
    void main(){
      vec2 p=vW.xz;vec4 r=land(p);vec4 n1=texture2D(uNoise,p*.21),n2=texture2D(uNoise,p*.83+.37);
      float s=coastOf(r)+((n1.b-.5)*.16+(n2.b-.5)*.07)*uNear;
      float px=fwidth(s)+.004;float isLand=smoothstep(-px,px,s);
      vec3 eye=normalize(uEye-vW);float cloud=smoothstep(.56,.76,texture2D(uNoise,p*.017+uTime*vec2(.0016,.0007)).b+uStorm*.2);
      float shade=1.-.36*cloud;
      // Ground
      float e=.17;vec2 q=vec2(e,0.);
      float hx=rise(land(p+q),1.)-rise(land(p-q),1.),hz=rise(land(p+q.yx),1.)-rise(land(p-q.yx),1.);
      vec3 grit=(n2.rgb-.5)*vec3(1.,1.,0.)*(.35+.9*r.r)*uNear+(n1.rgb-.5)*vec3(1.,1.,0.)*.5*r.r;
      vec3 N=normalize(vec3(-hx/(2.*e)*1.6-grit.x,1.,-hz/(2.*e)*1.6-grit.y));
      vec3 base=texture2D(uLand,chart(p)).rgb;base=mix(vec3(dot(base,vec3(.3,.59,.11))),base,1.12);base*=mix(vec3(1.),vec3(.60,.80,.50),clamp((base.g-base.r)*7.+.35,0.,1.));
      float lum=dot(base,vec3(.33)),green=clamp((base.g-base.r)*9.+.25,0.,1.),lat=abs(${NORTH}.-p.y);
      float steep=1.-N.y,ice=smoothstep(.62,.86,r.r+(lat-34.)*.011+(n1.b-.5)*.16)*smoothstep(.10,.3,r.r)+smoothstep(62.,71.,lat+(n1.b-.5)*9.);
      vec3 fine=mix(grainOf(uEarth,p*.62),mix(grainOf(uGrass,p*.7),grainOf(uLeaf,p*.55),smoothstep(.35,.8,green+(n1.b-.5)*.5)),smoothstep(.1,.45,green));
      fine=mix(fine,grainOf(uRock,p*.5),smoothstep(.10,.3,steep+r.r*.12));
      vec3 ground=base*mix(vec3(1.),fine,.72*uNear);
      ground=mix(ground,vec3(.36,.33,.29)*mix(vec3(1.),fine,uNear),smoothstep(.16,.42,steep)*.55);
      ground=mix(ground,vec3(.86,.91,.97),clamp(ice,0.,1.)*.9);
      ground=mix(vec3(.62,.50,.30)*(.8+.4*n2.b),ground,smoothstep(.0,.06,s)*.94+.06);
      // Mountains block the low sun for the valleys behind them.
      float mine=rise(r,1.),block=0.;vec2 to=uSun.xz/uSun.y;
      for(int i=1;i<5;i++){float d=float(i)*.2;block=max(block,(rise(land(p+to*d),1.)-mine-d*.92)*2.4);}
      float lit=max(dot(N,uSun),0.)*(1.-.62*clamp(block,0.,1.))*shade;
      vec3 landColor=ground*(uSunColor*lit*.92+uSky*(.18+.16*N.y));
      // Water
      float deep=r.g*r.g,off=max(-s,0.);
      vec2 a=texture2D(uNoise,p*.33+uTime*vec2(.011,.007)).rg+texture2D(uNoise,p*.71-uTime*vec2(.013,-.009)).rg+texture2D(uNoise,p*1.7+uTime*vec2(-.02,.017)).rg*.8-1.4;
      vec2 swell=texture2D(uNoise,p*.06+uTime*vec2(.003,.002)).rg-.5;
      vec3 M=normalize(vec3(-(a.x*(.5+.7*uStorm)*(.35+.65*uNear)+swell.x*.5),1.,-(a.y*(.5+.7*uStorm)*(.35+.65*uNear)+swell.y*.5)));
      float shallow=exp(-off*2.6)*.85+.25*exp(-deep*26.);
      vec3 water=mix(vec3(.006,.052,.13),vec3(.012,.135,.225),clamp(1.-deep*1.6+swell.x*.5,0.,1.));
      water=mix(water,vec3(.05,.46,.46),clamp(shallow,0.,1.)*.86);
      water=mix(water,vec3(.55,.60,.42),smoothstep(.10,.0,off)*.35);
      water=mix(water,vec3(.035,.075,.09),uStorm*.7);
      float fres=.03+.75*pow(1.-max(dot(M,eye),0.),5.);
      vec3 half_=normalize(uSun+eye);float gl=pow(max(dot(M,half_),0.),mix(60.,190.,uNear));
      vec3 sea=water*(uSunColor*(.55+.55*max(dot(M,uSun),0.))*shade+uSky*.55)+uSky*fres*.75+uSunColor*gl*mix(.12,1.1,uNear)*shade*(1.-uStorm);
      float edge=texture2D(uNoise,p*2.6+uTime*.012).b,beat=sin(off*30.-uTime*1.4+n1.b*11.),surf=smoothstep(.24,.03,off)*smoothstep(.55,1.05,beat*.55+edge*.95)*.8+smoothstep(.04,.0,off)*(.45+.6*edge);
      float crest=texture2D(uNoise,p*.47+uTime*vec2(.017,.008)).b*texture2D(uNoise,vec2(p.y,-p.x)*.29-uTime*.006).b*2.1+(texture2D(uNoise,p*3.7).b-.5)*.5;float fleck=texture2D(uNoise,p*vec2(1.9,4.6)+uTime*vec2(.03,.01)).b;float caps=smoothstep(1.17-.42*uStorm,1.62-.45*uStorm,crest)*smoothstep(.56-.12*uStorm,.74-.06*uStorm,fleck)*(.7+.25*uStorm)*uNear;
      sea=mix(sea,vec3(.88,.95,.97)*(uSunColor*.6+uSky*.5),clamp(surf*(.3+.55*uNear)+caps,0.,.92));
      float hull=length((p-uShip)*vec2(1.,1.25));sea*=1.-.4*smoothstep(.75,.15,hull)*uNear;
      vec3 color=mix(sea,landColor,isLand);
      // Unvisited country stays under pale mist, like the blank parts of an old chart.
      float seen=texture2D(uFog,chart(p)).r+(texture2D(uNoise,p*.05+uTime*.0012).b-.5)*.45;
      float veil=1.-smoothstep(.28,.62,seen);
      vec3 mist=mix(vec3(.60,.52,.38),vec3(.74,.70,.60),texture2D(uNoise,p*.028-uTime*.0009).b)*(uSunColor*.38+uSky*.42);
      color=mix(color,mist*(.72+.5*dot(color,vec3(.33))),veil*.93);
      float far=distance(uEye,vW);color=mix(color,uSky*.72,(1.-exp(-far*far*uHaze))*.75);
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  // ---------- Models ----------
  const paint=(geometry,hex,jitter=0)=>{
    const g=geometry.index?geometry.toNonIndexed():geometry,c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3)
    for(let i=0;i<n;i++){const k=1+(hash(Math.floor(i/6),7)-.5)*jitter;a[i*3]=c.r*k;a[i*3+1]=c.g*k;a[i*3+2]=c.b*k}
    g.setAttribute('color',new T.Float32BufferAttribute(a,3))
    for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k)
    return g
  }
  const place=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)))
  const box=(w,h,d,x,y,z,hex,ry=0,j=.12)=>paint(place(new T.BoxGeometry(w,h,d),x,y,z,0,ry),hex,j)
  const rod=(r1,r2,h,x,y,z,hex,n=8,rx=0,rz=0)=>paint(place(new T.CylinderGeometry(r1,r2,h,n),x,y,z,rx,0,rz),hex,.1)
  const cone=(r,h,x,y,z,hex,n=8,ry=0)=>paint(place(new T.ConeGeometry(r,h,n),x,y,z,0,ry),hex,.12)
  // A curved skin over a unit square. Colour may change along it.
  function skin(nu,nv,at,colour){
    const p=[],c=[],ix=[],k=new T.Color()
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...at(i/nu,j/nv));k.set(colour(i/nu,j/nv));c.push(k.r,k.g,k.b)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;ix.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals()
    const flat=g.toNonIndexed();return flat
  }
  const shade=(hex,k)=>'#'+[16,8,0].map(b=>Math.round(clamp((hex>>b&255)*k,0,255)).toString(16).padStart(2,'0')).join('')
  function solid(parts,double){
    const m=new T.Mesh(T.mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:double?T.DoubleSide:T.FrontSide}))
    m.castShadow=m.receiveShadow=true
    return m
  }
  // A tower ship of the southern yards: carvel planks, painted eyes, battened sails.
  function junk(rank=1,lead=false){
    const root=new T.Group(),parts=[],cloth=[]
    const beam=t=>(.265*Math.pow(1-Math.pow(Math.abs(t),t>0?2.5:4.2),.55)+.035)*(t>0?1-.18*t:1),rail=t=>.27+(t<0?.34:.27)*Math.pow(Math.abs(t),2.3),keel=t=>-.13+.3*Math.pow(Math.abs(t),3.4)
    const wood=[0x7a4a26,0x8a5830,0x6d4122,0x91602f]
    for(const s of [-1,1])parts.push(skin(56,11,(u,v)=>{const t=u*2-1,b=beam(t),a=v*Math.PI/2,lap=.007*(1-(v*11%1));return [t*1.02,lerp(keel(t),rail(t),v)+0,s*(b*Math.pow(Math.sin(a),.62)+lap)]},(u,v)=>v>.93?'#a8301c':v>.84?'#e0b45a':v>.76?'#2d4a4a':v<.3?'#3b2a20':shade(wood[Math.floor(v*11)%4],.86+.3*hash(Math.floor(u*17),Math.floor(v*11)))))
    parts.push(skin(48,2,(u,v)=>{const t=u*2-1;return [t*1.0,rail(t)-.075,(v*2-1)*beam(t)*.97]},(u)=>shade(0xb58752,.82+.3*hash(Math.floor(u*48),3))))
    for(let i=0;i<=26;i++){const t=i/13-1;for(const s of [-1,1])parts.push(rod(.007,.008,.085,t*.99,rail(t)+.03,s*beam(t)*.99,0x8c2a18,5))}
    for(const s of [-1,1])parts.push(skin(40,3,(u,v)=>{const t=u*2-1,a=v*Math.PI*2;return [t,rail(t)+.075+.011*Math.sin(a),s*beam(t)*.99+.011*Math.cos(a)]},()=>'#c9922f'))
    // Cabins and the castle at the stern.
    const roof=(x,y,z,w,d,h,hex)=>{parts.push(skin(10,6,(u,v)=>{const a=(u-.5)*w,b=(v-.5)*d,k=Math.max(0,1-Math.abs(v-.5)*2);return [x+a*(1+.05*(1-k)),y+h*Math.pow(k,1.5)+.03*Math.pow(Math.abs(u-.5)*2,4),z+b]},(u,v)=>shade(hex,.75+.4*(Math.floor(u*20)%2))));parts.push(box(w*.98,.025,.03,x,y+h+.008,z,0xd6a13a))}
    parts.push(box(.46,.17,.36,-.66,.42,0,0x9b3b22),box(.48,.02,.4,-.66,.51,0,0xd2a052))
    for(let i=0;i<5;i++)for(const s of [-1,1])parts.push(box(.055,.085,.012,-.83+i*.085,.42,s*.184,0xe7cf94),box(.007,.13,.02,-.785+i*.085,.42,s*.186,0x53210f))
    if(rank>1){parts.push(box(.34,.14,.27,-.68,.59,0,0xb04a2a));for(let i=0;i<4;i++)for(const s of [-1,1])parts.push(box(.05,.07,.012,-.8+i*.08,.59,s*.138,0xf0dca4));roof(-.68,.66,0,.46,.4,.1,0x31545a)}else roof(-.66,.52,0,.56,.5,.12,0x31545a)
    parts.push(box(.24,.1,.24,.16,.30,0,0x7c4d28));roof(.16,.35,0,.3,.32,.07,0x5f4a38)
    for(const [x,z] of [[.4,.09],[.47,-.06],[-.15,.12],[-.2,-.11],[.33,-.12]]){parts.push(box(.075,.065,.075,x,.25,z,0xb98a50,.3));parts.push(rod(.03,.03,.07,x+.09,.25,z+.02,0x7d5630))}
    for(const s of [-1,1])parts.push(paint(place(new T.SphereGeometry(.036,14,10),.83,.33,s*beam(.83)*.93,0,0,0,1,1,.35),0xf7efdc),paint(place(new T.SphereGeometry(.018,10,8),.845,.33,s*beam(.83)*.98,0,0,0,1,1,.4),0x15100d))
    parts.push(rod(.012,.02,.42,1.05,.62,0,0x6a4322,6,0,-.85))
    const sails=[]
    const masts=rank>1?[[.56,1.15,.58,-.02],[.02,1.72,.92,0],[-.52,1.05,.5,.02]]:[[.42,1.12,.58,0],[-.16,1.5,.8,0]]
    for(const [x,h,w,z] of masts){
      parts.push(rod(.014,.03,h+.2,x,h/2+.18,z,0x6b4526,9),paint(place(new T.SphereGeometry(.026,8,6),x,h+.3,z),0xd9a53c))
      const g=new T.Group(),pieces=[],n=8,hem=.42,tall=h-.25,red=lead&&h>1.4
      pieces.push(skin(16,n*4,(u,v)=>{const k=v*n%1,wide=w*(1-.36*Math.pow(v,1.7))*(1+(u>.5?.035*Math.sin(k*Math.PI)*(u-.5)*2:0)),a=(u-.3)*wide;return [a,hem+v*tall+.10*v*(u-.3),.13*Math.sin(u*Math.PI)*(1-.35*v)+.018*Math.sin(k*Math.PI)]},(u,v)=>{const k=v*n%1,seam=k<.08||k>.92||u<.02||u>.98,base=red?0xb43a26:0xe9d9b2;return shade(seam?red?0x7c2114:0xb99c68:base,.88+.2*hash(Math.floor(u*7),Math.floor(v*n))-.1*u)}))
      for(let i=0;i<=n;i++){const v=i/n,wide=w*(1-.36*Math.pow(v,1.7));for(let q=0;q<5;q++){const u=(q+.5)/5;pieces.push(paint(place(new T.CylinderGeometry(.0065,.0065,wide/5+.004,5),(u-.3)*wide,hem+v*tall+.10*v*(u-.3),.13*Math.sin(u*Math.PI)*(1-.35*v)+.012,0,0,Math.PI/2),0x7a5226))}}
      if(red){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');q.font='900 100px serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='#ffe9b0';q.fillText('漢',64,70);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(.42,.42),new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide}));m.position.set(.15,hem+tall*.55,.165);g.add(m)}
      const m=solid(pieces,true);g.add(m);g.position.set(x,0,z);root.add(g);sails.push(g)
      for(const s of [-1,1])for(const e of [-.2,.2]){const dx=e,dy=-(h*.95),dz=s*beam(clamp(x+e,-.95,.95)),l=Math.hypot(dx,dy,dz);const r=paint(new T.CylinderGeometry(.0028,.0028,l,3),0x3a2a1c);r.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x+dx/2,h+.2+dy/2,z+dz/2),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/l,dy/l,dz/l)),new T.Vector3(1,1,1)));parts.push(r)}
    }
    root.add(solid(parts,true))
    const pennants=[]
    for(const [x,h] of masts){const g=skin(12,1,(u,v)=>[-u*.34,(v-.5)*.085*(1-u*.6),0],()=>lead?'#d23a22':'#2f5f8f');const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.7}));m.position.set(x,h+.24,0);m.userData.rest=g.attributes.position.array.slice();root.add(m);pennants.push(m)}
    root.userData={sails,pennants}
    return root
  }
  // Small town models, one silhouette for each part of the world.
  // Hipped roofs with lifted corners.
  const eaves=(x,y,z,w,d,h,hex)=>skin(12,12,(u,v)=>{const a=u*2-1,b=v*2-1,m=Math.max(Math.abs(a),Math.abs(b)),c=Math.pow(Math.abs(a*b),3);return [x+a*w/2*(1+.05*c),y+h*Math.pow(1-m,1.35)+h*.24*c,z+b*d/2*(1+.05*c)]},(u,v)=>shade(hex,.8+.35*(Math.floor((Math.abs(u-.5)>Math.abs(v-.5)?v:u)*18)%2)))
  const gable=(x,y,z,w,d,h,hex)=>skin(10,2,(u,v)=>[x+(u-.5)*w,y+h*(1-Math.abs(v*2-1)),z+(v-.5)*d],u=>shade(hex,.82+.3*(Math.floor(u*20)%2)))
  const hall=(p,x,z,w,d,h,y=.09,wall=0xa8412a,tile=0x35606a)=>{p.push(box(w*1.12,.04,d*1.12,x,y+.02,z,0xcfc4aa),box(w,h,d,x,y+.04+h/2,z,wall));for(let i=0;i<5;i++)p.push(rod(.012,.012,h,x-w/2+i*w/4,y+.04+h/2,z+d/2+.02,0x7a2416,6));p.push(box(w*.22,h*.7,.01,x,y+.04+h*.35,z+d/2+.006,0x3a1c10),eaves(x,y+.03+h,z,w*1.42,d*1.55,h*.72,tile),box(w*.34,.022,.03,x,y+.04+h*1.7,z,0xe0b046))}
  const kits={
    east:p=>{p.push(box(1.5,.09,1.1,0,.045,0,0xb9ad92));for(const s of [-1,1])p.push(box(1.5,.15,.06,0,.12,s*.54,0x9c917a),box(.06,.15,1.1,s*.74,.12,0,0x9c917a));for(const a of [-1,1])for(const b of [-1,1]){p.push(box(.15,.2,.15,a*.7,.16,b*.5,0x9a8f78),eaves(a*.7,.27,b*.5,.26,.26,.11,0x35606a))}
      p.push(box(.24,.2,.16,0,.16,.54,0x8f846e),eaves(0,.27,.54,.44,.28,.13,0x35606a));hall(p,0,-.1,.5,.3,.17);p.push(box(.32,.12,.2,0,.42,-.1,0xb84a2e),eaves(0,.47,-.1,.5,.36,.17,0x35606a));hall(p,-.45,.05,.26,.2,.1);hall(p,.45,.05,.26,.2,.1);hall(p,-.3,-.36,.24,.16,.09);hall(p,.32,-.36,.24,.16,.09);return},
    old:p=>{p.push(box(1.1,.09,.8,0,.045,0,0xb9ad92),box(1.16,.13,.06,0,.09,.42,0x9a8f78));for(const [x,z,w,h] of [[0,-.08,.5,.24],[-.36,.12,.24,.14],[.36,.12,.24,.14]]){p.push(box(w,h,w*.7,x,.09+h/2,z,0xa8412a));p.push(cone(w*.86,h*.62,x,.09+h*1.28,z,0x2f5560,4,Math.PI/4));p.push(box(w*.4,.03,.05,x,.09+h*1.62,z,0xd8a63f))}p.push(box(.3,.16,.22,0,.37,-.08,0xb84a2e),cone(.34,.17,0,.53,-.08,0x2f5560,4,Math.PI/4))},
    steppe:p=>{for(const [x,z,r] of [[0,0,.26],[-.42,.16,.18],[.42,.12,.19],[.1,.38,.15],[-.2,-.32,.16]]){p.push(rod(r,r*1.02,r*.62,x,r*.31,z,0xeee4cf,14),cone(r*1.12,r*.5,x,r*.86,z,0xd6c7a4,14),rod(r*1.03,r*1.03,.03,x,r*.55,z,0xb4452c,14))}p.push(rod(.01,.01,.7,.0,.35,-.5,0x5d3b20,5),box(.2,.12,.01,.1,.62,-.5,0x2f66a0))},
    tibet:p=>{for(let i=0;i<4;i++)p.push(box(.9-i*.2,.2,.62-i*.12,0,.1+i*.2,-i*.04,i===3?0xa02f22:0xf2ebdc));for(let i=0;i<9;i++)p.push(box(.05,.08,.02,-.36+i*.09,.14+(i%3)*.2,.32-(i%3)*.08,0x33251c));p.push(cone(.2,.16,0,.9,-.12,0xd9a93f,4,Math.PI/4))},
    jungle:p=>{for(const [x,z,s] of [[0,0,1],[-.42,.16,.62],[.42,.14,.62]])for(let i=0;i<4;i++)p.push(box((.44-i*.09)*s,.14*s,(.44-i*.09)*s,x,(.07+i*.14)*s,z,i%2?0xa7795a:0xc49a6c));for(const [x,s] of [[0,1],[-.42,.62],[.42,.62]])p.push(cone(.09*s,.32*s,x,.72*s,x?.15:0,0xd8b04c,8))},
    india:p=>{p.push(rod(.42,.46,.1,0,.05,0,0xcdbb95,24),paint(place(new T.SphereGeometry(.34,22,12,0,Math.PI*2,0,Math.PI/2),0,.1,0),0xe8dcc0,.05),box(.14,.09,.14,0,.47,0,0xb99a63),rod(.01,.01,.28,0,.6,0,0x86652f,6));for(let i=0;i<3;i++)p.push(rod(.09-i*.025,.09-i*.025,.015,0,.56+i*.06,0,0xd8a63f,14));for(const a of [0,1,2,3]){const x=Math.cos(a*Math.PI/2)*.58,z=Math.sin(a*Math.PI/2)*.58;p.push(rod(.03,.03,.34,x-.06,.17,z,0xc48e60,8),rod(.03,.03,.34,x+.06,.17,z,0xc48e60,8),box(.24,.04,.05,x,.33,z,0xd2a06c))}},
    persia:p=>{p.push(box(1,.36,.5,0,.18,0,0xd6b37a),box(.42,.58,.4,0,.29,.08,0xe0c28c));p.push(paint(place(new T.CylinderGeometry(.15,.15,.02,20,1,false),0,.36,.29,Math.PI/2),0x2b4e63),box(.3,.34,.02,0,.17,.29,0x2b4e63));for(const x of [-.36,.36])p.push(paint(place(new T.SphereGeometry(.16,18,10,0,Math.PI*2,0,Math.PI/2),x,.36,0),0x2f8f98,.05),rod(.035,.045,.62,x*1.5,.31,.2,0xe6d3a4,10),cone(.05,.1,x*1.5,.67,.2,0x2f8f98,10))},
    rome:p=>{for(let i=0;i<3;i++)p.push(box(1-i*.06,.04,.7-i*.06,0,.02+i*.04,0,0xe5dfd1));for(let i=0;i<6;i++)for(const z of [-.24,.24])p.push(rod(.03,.036,.36,-.38+i*.152,.3,z,0xf6f2e8,10));p.push(box(.72,.34,.3,0,.29,0,0xd9cfba),box(.92,.05,.62,0,.5,0,0xf1ebdc));p.push(gable(0,.525,0,1.0,.72,.17,0xb35236),box(.03,.12,.5,-.44,.56,0,0xf1ebdc),box(.03,.12,.5,.44,.56,0,0xf1ebdc));for(const [x,z] of [[-.72,.3],[.74,-.2],[.7,.32]]){p.push(box(.26,.16,.22,x,.08,z,0xe8d9bb),gable(x,.16,z,.32,.3,.09,0xb85a3a))}p.push(rod(.03,.035,.42,.42,.21,.46,0xf2ecdf,10),box(.07,.09,.05,.42,.46,.46,0xd2a63c))},
    egypt:p=>{for(const [x,z,s] of [[0,-.05,.62],[.5,.2,.38],[-.46,.24,.28]])p.push(cone(s,s*.95,x,s*.475,z,0xdcbb78,4,Math.PI/4),cone(s*.2,s*.19,x,s*.86,z,0xf4dd9f,4,Math.PI/4));p.push(rod(.02,.035,.5,-.16,.25,.5,0xc9a26a,4),cone(.03,.06,-.16,.53,.5,0xf0c654,4))},
    maya:p=>{for(let i=0;i<5;i++)p.push(box(.86-i*.15,.11,.86-i*.15,0,.055+i*.11,0,i%2?0xb9a582:0xd2c09a));p.push(box(.16,.56,.44,0,.25,.24,0xe4d7b4),box(.24,.16,.2,0,.63,0,0xa53c28),box(.28,.05,.24,0,.73,0,0xd9c79f));for(const x of [-.6,.6])p.push(box(.24,.1,.24,x,.05,.2,0xc4b28c),box(.14,.1,.14,x,.15,.2,0xa53c28))},
    hut:p=>{for(const [x,z,s] of [[0,0,1],[-.4,.18,.72],[.4,.14,.75],[.08,.42,.6]])p.push(rod(.17*s,.18*s,.15*s,x,.075*s,z,0xa7825a,12),cone(.27*s,.27*s,x,.28*s,z,0xc7a357,12))},
    tipi:p=>{for(const [x,z,s] of [[0,0,1],[-.4,.2,.75],[.4,.16,.78],[.05,.46,.65]]){p.push(cone(.2*s,.46*s,x,.23*s,z,0xe9d7b0,10),rod(.135*s,.155*s,.05*s,x,.13*s,z,0xa83a24,10));for(let i=0;i<4;i++)p.push(rod(.005,.005,.16*s,x+.02*Math.cos(i*1.6),.5*s,z+.02*Math.sin(i*1.6),0x5a3a20,4,.25*Math.sin(i*1.6),-.25*Math.cos(i*1.6)))}}
  }
  const kitOf={goguryeo:'east',korea:'east',wa:'hut',plain:'east',harbor:'east',palace:'east',steppe:'steppe',tibet:'tibet',jungle:'jungle',india:'india',market:'persia',persia:'persia',desert:'persia',rome:'rome',egypt:'egypt',britain:'hut',forest:'hut',taiga:'tipi',prairie:'tipi',maya:'maya',andes:'maya',outback:'hut',coast:'hut'}
  const kitMesh=new Map()
  function townModel(set){
    const k=kitOf[set]||'east'
    if(!kitMesh.has(k)){const p=[];kits[k](p);kitMesh.set(k,solid(p))}
    const m=kitMesh.get(k).clone();m.scale.setScalar(.62)
    return m
  }
  const sprite=(paintIt,size)=>{const c=document.createElement('canvas');c.width=c.height=64;paintIt(c.getContext('2d'));const t=new T.CanvasTexture(c);return new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))}
  // ---------- Setup ----------
  async function init(){
    const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{antialias:true,alpha:false})
    if(!context)return false
    renderer=new T.WebGLRenderer({canvas,context,antialias:true})
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
    canvas.id='seaView';canvas.setAttribute('aria-label','세계 지도')
    scene=new T.Scene();camera=new T.PerspectiveCamera(36,1,.1,400)
    sun=Workshop.lighting(scene,renderer);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:30});sun.shadow.normalBias=.01
    scene.add(sun.target)
    const file=n=>'assets/'+n+'.webp',load=async(n,kind)=>{const i=new Image();i.src=file(n);await i.decode();return picture(i,kind)}
    const small=pixels(file('worldmap'),1080,372)
    relief=await pixels(file('relief'))
    noise=grain()
    const fog=document.createElement('canvas');fog.width=360;fog.height=124;fogCtx=fog.getContext('2d');fogMap=picture(fog)
    const [land,grass,earth,rock,leaf]=await Promise.all([load('worldmap','map'),load('field-grass','tile'),load('field-earth','tile'),load('field-rock','tile'),load('field-leaf','tile')])
    tint=await small
    const rl=picture(relief.img);rl.minFilter=T.LinearFilter;rl.generateMipmaps=false
    uniforms={uRelief:{value:rl},uNoise:{value:noise},uLand:{value:land},uGrass:{value:grass},uEarth:{value:earth},uRock:{value:rock},uLeaf:{value:leaf},uFog:{value:fogMap},uTime:{value:0},uStorm:{value:0},uNear:{value:1},uLift:{value:1},uCentre:{value:new T.Vector2()},uSize:{value:new T.Vector2()},uSun:{value:new T.Vector3()},uSunColor:{value:new T.Color()},uSky:{value:new T.Color()},uEye:{value:new T.Vector3()},uShip:{value:new T.Vector2()},uHaze:{value:.0002}}
    const g=new T.PlaneGeometry(1,1,phone?340:460,phone?250:320)
    sheet=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}));sheet.frustumCulled=false;scene.add(sheet)
    // Soft cumulus over the chart, thinner around the player.
    clouds=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{...uniforms,uOpen:{value:0}},transparent:true,depthWrite:false,
      vertexShader:'uniform vec2 uCentre,uSize;varying vec2 vP;void main(){vP=uCentre+position.xy*uSize*1.1;gl_Position=projectionMatrix*viewMatrix*vec4(vP.x,2.6,vP.y,1.);}',
      fragmentShader:`precision highp float;varying vec2 vP;uniform sampler2D uNoise;uniform float uTime,uStorm,uOpen;uniform vec3 uSunColor,uSky,uEye;uniform vec2 uShip;
      float d(vec2 p){vec2 w=uTime*vec2(.0016,.0007);return texture2D(uNoise,p*.017+w).b*.62+texture2D(uNoise,p*.06+w*2.4).b*.28+texture2D(uNoise,p*.21-w*2.).b*.16;}
      void main(){float a=d(vP),b=d(vP+vec2(-.5,-.4));float m=smoothstep(.55-.16*uStorm,.76,a);float open=smoothstep(2.5,8.,distance(vP,uShip));
      vec3 c=mix(uSky*.8,uSunColor*.95+uSky*.25,clamp(.55+(a-b)*5.,0.,1.));c=mix(c,vec3(.13,.15,.18),uStorm*.75);
      gl_FragColor=vec4(c,m*(.72*open+.05+.2*uStorm)*uOpen);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`}));clouds.frustumCulled=false;clouds.renderOrder=5;scene.add(clouds)
    // Fleet and caravan
    fleet=new T.Group();fleet.userData.ships=[];scene.add(fleet)
    caravan=new T.Group();scene.add(caravan)
    const flat=[],N=44;for(let i=0;i<N;i++)flat.push(0,0,0,0,0,0)
    const wg=new T.BufferGeometry();wg.setAttribute('position',new T.Float32BufferAttribute(flat,3));wg.setAttribute('age',new T.Float32BufferAttribute(Array.from({length:N*2},(_,i)=>Math.floor(i/2)/(N-1)),1));wg.setAttribute('side',new T.Float32BufferAttribute(Array.from({length:N*2},(_,i)=>i%2*2-1),1))
    const ix=[];for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);wg.setIndex(ix)
    wake=new T.Mesh(wg,new T.ShaderMaterial({uniforms:{uNoise:{value:noise},uTime:uniforms.uTime,uPower:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:'attribute float age,side;varying float vA,vS;varying vec2 vP;void main(){vA=age;vS=side;vP=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:'precision highp float;varying float vA,vS;varying vec2 vP;uniform sampler2D uNoise;uniform float uTime,uPower;void main(){float n=texture2D(uNoise,vP*1.9).b*.6+texture2D(uNoise,vP*4.3).b*.4,e=abs(vS);float v=smoothstep(.62,.93,e)*(1.-smoothstep(.95,1.,e))*1.1+smoothstep(.42,.0,e)*(1.-vA)*.95;gl_FragColor=vec4(.93,.98,1.,v*smoothstep(.22,.72,n+.22*(1.-vA))*pow(1.-vA,1.4)*uPower);}'}))
    wake.frustumCulled=false;wake.renderOrder=1;wake.userData={N,trail:[]};scene.add(wake)
    // Trees around the traveller
    const leafy=(parts)=>{const m=new T.InstancedMesh(T.mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),700);m.count=0;m.castShadow=false;m.frustumCulled=false;scene.add(m);return m}
    const blob=(r,x,y,z,hex)=>paint(place(new T.IcosahedronGeometry(r,1),x,y,z,0,x*9,0,1,.86,1),hex,.4)
    trees=[leafy([rod(.012,.018,.12,0,.06,0,0x5b3d22,5),cone(.085,.16,0,.17,0,0x2f5a35,7),cone(.066,.14,0,.25,0,0x3a6b3c,7),cone(.044,.12,0,.33,0,0x487a44,7)]),
      leafy([rod(.014,.02,.1,0,.05,0,0x5b3d22,5),blob(.075,0,.15,0,0x4c7a2c),blob(.055,.055,.13,.02,0x5b8c34),blob(.05,-.045,.14,-.03,0x3d6826)]),
      leafy([rod(.009,.014,.24,0,.12,0,0x8a6a42,5),...Array.from({length:7},(_,i)=>paint(place(new T.ConeGeometry(.022,.15,3),Math.cos(i*.9)*.06,.235,Math.sin(i*.9)*.06,Math.sin(i*.9)*1.75,0,-Math.cos(i*.9)*1.75,1,1,.4),0x4f8f3a,.3))])]
    gulls=Array.from({length:7},()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18),3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));m.frustumCulled=false;scene.add(m);return m})
    sparkle=sprite(q=>{const g=q.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffe9a8');g.addColorStop(.12,'#ffcf5e88');g.addColorStop(1,'#ffb02000');q.fillStyle=g;q.fillRect(0,0,64,64);q.strokeStyle='#fff0c0b0';q.lineWidth=1.4;q.beginPath();q.moveTo(32,4);q.lineTo(32,60);q.moveTo(4,32);q.lineTo(60,32);q.stroke()},.7)
    bindGestures(canvas)
    return true
  }
  function planTrees(){
    const key=Math.round(view.x/3)+':'+Math.round(view.z/3)+':'+(near()>.35)
    if(key===treeSpot)return
    treeSpot=key
    const n=[0,0,0],m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),cx=Math.round(view.x/3)*3,cz=Math.round(view.z/3)*3
    if(near()>.35)for(let j=-42;j<=34;j++)for(let i=-60;i<=60;i++){
      const gx=Math.round(cx/.3)+i,gz=Math.round(cz/.3)+j,x=(gx+hash(gx,gz)*.9)*.3,z=(gz+hash(gz,gx+5)*.9)*.3
      if(z<4||z>120||coast(x,z)<.1)continue
      const r=read(tint,x,z,0),g=read(tint,x,z,1),b=read(tint,x,z,2),lat=Math.abs(NORTH-z),h=read(relief,x,z,0)/255
      const wood=(g-r)/60+.42-(r+g+b)/900-Math.max(0,h-.55)*2
      if(hash(gx+3,gz+9)>wood*1.35)continue
      const k=lat>46||h>.5?0:lat<23&&hash(gx,gz+2)>.45?2:1
      if(n[k]>=700)continue
      const s=.62+hash(gx+7,gz)*.6;q.setFromAxisAngle(up,hash(gx,gz+1)*6.3)
      m.compose(new T.Vector3(x,height(x,z)-.01,z),q,new T.Vector3(s,s,s));trees[k].setMatrixAt(n[k]++,m)
    }
    trees.forEach((t,k)=>{t.count=n[k];t.instanceMatrix.needsUpdate=true})
  }
  // ---------- Interaction ----------
  let onTap
  function bindGestures(c){
    const touch=new Map();let moved=0,gap=0
    c.style.touchAction='none'
    c.onpointerdown=e=>{try{c.setPointerCapture(e.pointerId)}catch{};if(e.isPrimary)touch.clear();touch.set(e.pointerId,[e.clientX,e.clientY]);moved=touch.size>1?99:0;gap=0}
    c.onpointermove=e=>{
      const p=touch.get(e.pointerId);if(!p)return
      const dx=e.clientX-p[0],dy=e.clientY-p[1];touch.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy)
      if(touch.size===2){const [a,b]=[...touch.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom(view.goal*gap/d);gap=d;return}
      if(moved<9)return
      view.free=true
      const k=2*view.dist*Math.tan(18*DEG)/c.clientHeight;view.x-=dx*k;view.z=clamp(view.z-dy*k*1.35,6,118)
    }
    c.onpointerup=c.onpointercancel=e=>{const tap=touch.size===1&&moved<9&&e.type==='pointerup';touch.delete(e.pointerId);gap=0;if(tap){const p=pick(e.clientX,e.clientY);if(p)onTap?.(p)}}
    c.onwheel=e=>{e.preventDefault();zoom(view.goal*Math.exp(e.deltaY*.0012))}
  }
  const zoom=d=>{view.goal=clamp(d,6.5,96)}
  function pick(cx,cy){
    const b=renderer.domElement.getBoundingClientRect(),v=new T.Vector3((cx-b.left)/b.width*2-1,1-(cy-b.top)/b.height*2,.5).unproject(camera).sub(camera.position)
    if(v.y>=0)return null
    const t=-camera.position.y/v.y,x=camera.position.x+v.x*t,z=camera.position.z+v.z*t
    return z<0||z>124?null:{lat:NORTH-z,lon:(wrap(x)+WEST+540)%360-180}
  }
  // Nearest copy of a longitude to the camera, so the chart has no edge.
  const local=x=>{let d=wrap(x-view.x);if(d>180)d-=360;return view.x+d}
  const probe=new T.Vector3
  function project(lat,lon,up=0){
    const x=local(X(lon)),z=Z(lat);probe.set(x,height(x,z)+up,z).project(camera)
    return {x:(probe.x+1)/2*host.clientWidth,y:(1-probe.y)/2*host.clientHeight,seen:probe.z<1&&Math.abs(probe.x)<1.08&&Math.abs(probe.y)<1.1}
  }
  function reveal(list){
    fogCtx.fillStyle='#000';fogCtx.fillRect(0,0,360,124)
    for(const [i,j] of list)for(const w of [-360,0,360]){const x=i*4+2+w,y=j*4+2,g=fogCtx.createRadialGradient(x,y,0,x,y,8.5);g.addColorStop(0,'#ffff');g.addColorStop(.55,'#fffc');g.addColorStop(1,'#fff0');fogCtx.fillStyle=g;fogCtx.fillRect(x-9,y-9,18,18)}
    fogMap.needsUpdate=true
  }
  // ---------- Frame ----------
  function pennant(m,t){const a=m.geometry.attributes.position,r=m.userData.rest;for(let i=0;i<a.count;i++){const u=-r[i*3];a.array[i*3+2]=Math.sin(u*17-t*7)*.045*u*3}a.needsUpdate=true}
  function draw(ms){
    if(!host)return
    frame=requestAnimationFrame(draw)
    if(ms-last<(phone?26:15)||document.hidden||api.hold?.())return
    const dt=Math.min(.06,(ms-last)/1000);last=ms
    const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return
    const t=still?4:ms/1000
    onTick?.(dt)
    const dpr=Math.min(phone?1.6:1.75,devicePixelRatio||1),c=renderer.domElement
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
    view.dist+=(view.goal-view.dist)*Math.min(1,dt*6)
    if(!view.free){let dx=wrap(mark.x-view.x);if(dx>180)dx-=360;const k=Math.min(1,dt*5);if(Math.abs(dx)>25)view.x+=dx;else view.x+=dx*k;view.z+=(mark.z-view.z)*k}
    const n=near(),wideView=w/h<1?1.28:1,D=view.dist*wideView,pitch=lerp(66,41,Math.pow(clamp((60-view.dist)/52),1.2))*DEG
    view.y+=(height(view.x,view.z)*.6-view.y)*Math.min(1,dt*3)
    camera.position.set(view.x,view.y+Math.sin(pitch)*D,view.z+Math.cos(pitch)*D);camera.lookAt(view.x,view.y,view.z);camera.updateMatrixWorld()
    // Light swings slowly from morning gold through noon to evening.
    storm+=(stormGoal-storm)*Math.min(1,dt*1.4)
    const hour=Math.sin(t*.045),warm=Math.pow(Math.abs(hour),2.2)*.75,elev=lerp(.92,.5,warm)
    const dir=uniforms.uSun.value.set(-.62-.25*hour,elev,-.36+.25*hour).normalize()
    uniforms.uSunColor.value.setRGB(1.22-.75*storm,lerp(1.12,.86,warm)*(1-.55*storm),lerp(.98,.56,warm)*(1-.45*storm)).multiplyScalar(1.5)
    uniforms.uSky.value.setRGB(lerp(.52,.66,warm),lerp(.72,.62,warm),lerp(.98,.78,warm)).multiplyScalar(1-.5*storm)
    uniforms.uTime.value=t;uniforms.uStorm.value=storm;uniforms.uNear.value=n;uniforms.uLift.value=lift();uniforms.uEye.value.copy(camera.position);uniforms.uHaze.value=.16/(D*D*9)
    // Whole-cell snapping keeps the mountains steady while the view moves.
    const step=.11*Math.pow(2,Math.ceil(Math.log2(Math.max(1,D/11*(phone?1.35:1))))),nx=sheet.geometry.parameters.widthSegments,nz=sheet.geometry.parameters.heightSegments
    uniforms.uSize.value.set(step*nx,step*nz);uniforms.uCentre.value.set(Math.round(view.x/step)*step,Math.round((view.z-D*.32)/step)*step)
    const mx=local(mark.x),my=height(mx,mark.z);uniforms.uShip.value.set(mx,mark.z)
    clouds.material.uniforms.uOpen.value=clamp(1.25-Math.abs(view.dist-26)/60)*clamp((view.dist-5)/10)
    // Fleet
    const atSea=mark.mode==='sea',grow=lerp(3.4,1,Math.pow(n,.7))
    fleet.visible=atSea;caravan.visible=!atSea;wake.visible=atSea&&n>.55
    const fx=Math.cos(mark.heading),fz=Math.sin(mark.heading)
    if(atSea)fleet.userData.ships.forEach((s,i)=>{
      const back=[0,.95,1.05][i]*grow,side=[0,.72,-.78][i]*grow,x=mx-fx*back-fz*side,z=mark.z-fz*back+fx*side,q=t*1.5+i*2.1,rough=.35+storm*2.6+(mark.moving?.25:0)
      s.visible=i===0||coast(x,z)<-.12
      s.position.set(x,(.05+.028*rough*Math.sin(q*1.1))*grow*(i?.68:.86),z);s.scale.setScalar(grow*(i?.62:.86))
      s.rotation.set(0,-mark.heading,0);s.rotateZ(.045*rough*Math.sin(q));s.rotateX(.05*rough*Math.sin(q*.83+1)+mark.lean*.16)
      s.userData.sails.forEach((g,k)=>{g.rotation.y=.42+.06*Math.sin(q*.6+k)-mark.lean*.3;g.children[0].scale.z=1+.08*Math.sin(q*1.7+k)});s.userData.pennants.forEach(p=>pennant(p,t+i))
    })
    // Foam behind the flagship
    const u=wake.userData;if(atSea){
      const head=[mx-fx*-.35*grow,mark.z-fz*-.35*grow];if(!u.trail.length||Math.abs(u.trail[0][0]-head[0])>30)u.trail=Array.from({length:u.N},()=>[...head,fx,fz])
      const a=u.trail[1]||head;if(Math.hypot(head[0]-a[0],head[1]-a[1])>.085*grow){u.trail.splice(1,0,[...head,fx,fz]);u.trail.length=Math.min(u.trail.length,u.N)}
      u.trail[0]=[...head,fx,fz];const p=wake.geometry.attributes.position.array
      for(let i=0;i<u.N;i++){const [x,z,dx,dz]=u.trail[Math.min(i,u.trail.length-1)],wide=(.05+.30*Math.pow(i/u.N,.8))*grow;for(let k=0;k<2;k++){const s=k?1:-1,o=(i*2+k)*3;p[o]=x-dz*wide*s;p[o+1]=.03+.04*storm;p[o+2]=z+dx*wide*s}}
      wake.geometry.attributes.position.needsUpdate=true;const pw=wake.material.uniforms.uPower;pw.value+=((mark.moving?.95:.12)-pw.value)*Math.min(1,dt*2)
    }
    // Riders
    if(!atSea)caravan.children.forEach((g,i)=>{const m=g.userData.m,back=[0,.52,.62][i]*grow,side=[0,.3,-.32][i]*grow,x=mx-fx*back-fz*side,z=mark.z-fz*back+fx*side
      g.position.set(x,height(x,z),z);g.scale.setScalar(.27*grow*(i?.88:1));g.rotation.y=Math.atan2(fx,fz);m.go=lerp(m.go||0,mark.moving?1:0,Math.min(1,dt*6));m.v=3.3;m.phase=(m.phase||0)+dt*1.35*m.go;Workshop.pose(m,t+i*3,m.go,0,false,m.phase)})
    for(const o of towns){const x=local(o.x);o.mesh.position.set(x,height(x,o.z)-.01,o.z);o.mesh.scale.setScalar(.62*lerp(3.2,1,Math.pow(n,.8))*(o.big?1.12:.85))}
    if(sparkle.userData.at){const [lat,lon]=sparkle.userData.at,x=local(X(lon)),z=Z(lat);if(!sparkle.parent)scene.add(sparkle);sparkle.position.set(x,height(x,z)+.4*grow,z);sparkle.quaternion.copy(camera.quaternion);sparkle.scale.setScalar(grow*(.62+.14*Math.sin(t*4)));sparkle.rotateZ(t*.4)}else if(sparkle.parent)scene.remove(sparkle)
    gulls.forEach((m,i)=>{const on=atSea&&n>.6&&storm<.5&&coast(mx,mark.z)>-1.35;m.visible=on;if(!on)return;const a=t*(.32+.04*i)+i*1.9,r=.9+.35*i,x=mx+Math.cos(a)*r,z=mark.z+Math.sin(a)*r*.8,y=1.15+.18*Math.sin(t*.7+i),f=Math.sin(t*8+i*2)*.045,dx=-Math.sin(a),dz=Math.cos(a),p=m.geometry.attributes.position
      const put=(k,A,B,C)=>{p.array.set([x+dx*A-dz*B,y+C,z+dz*A+dx*B],k*3)};put(0,.05,0,0);put(1,-.03,0,0);put(2,-.02,.13,f);put(3,.05,0,0);put(4,-.03,0,0);put(5,-.02,-.13,f);p.needsUpdate=true})
    planTrees()
    sun.position.set(mx,my,mark.z).addScaledVector(dir,9);sun.target.position.set(mx,my,mark.z);sun.color.copy(uniforms.uSunColor.value).multiplyScalar(.7);sun.shadow.camera.left=sun.shadow.camera.bottom=-3*grow;sun.shadow.camera.right=sun.shadow.camera.top=3*grow;sun.shadow.camera.updateProjectionMatrix()
    api.grow=grow;api.extra?.(t,dt,n,grow)
    renderer.render(scene,camera)
    api.onDraw?.()
  }
  const api={junk,
    async open(parent,options){
      onTick=options.tick;onTap=options.tap;api.onDraw=options.draw
      ready??=init()
      if(!await ready){ready=null;return false}
      await Workshop.materials().ready
      host=parent;parent.prepend(renderer.domElement);cancelAnimationFrame(frame);last=performance.now()-20
      frame=requestAnimationFrame(draw)
      return true
    },
    close(){host=null;cancelAnimationFrame(frame);renderer?.domElement.remove()},
    // Flagship first, then two escorts.
    fit(rank,riders){
      if(fleet.userData.rank!==rank){for(const s of fleet.userData.ships){fleet.remove(s);s.traverse(o=>o.geometry?.dispose())};fleet.userData.ships=[junk(rank,true),junk(1),...(rank>1?[junk(1)]:[])];fleet.add(...fleet.userData.ships);fleet.userData.rank=rank}
      const key=riders.join();if(caravan.userData.key!==key){for(const g of [...caravan.children]){caravan.remove(g);g.userData.m.root.userData.release()};for(const id of riders){const m=Workshop.model(id,true),g=new T.Group();m.mesh.castShadow=true;g.add(m.root);g.userData.m=m;caravan.add(g)};caravan.userData.key=key}
    },
    towns(list){for(const o of towns)scene.remove(o.mesh);towns=list.map(o=>({x:X(o.lon),z:Z(o.lat),big:o.big,mesh:townModel(o.set)}));for(const o of towns)scene.add(o.mesh)},
    set(lat,lon,heading,mode,moving,lean=0){mark.x=X(lon);mark.z=Z(lat);mark.heading=heading;mark.mode=mode;mark.moving=moving;mark.lean=lean},
    follow(){view.free=false},look(lat,lon){view.free=true;view.x=local(X(lon));view.z=Z(lat)},
    glow(at){sparkle.userData.at=at},storm(v){stormGoal=v},zoom,project,reveal,view,
    get inner(){return {probe:facts,abroad,noise,scene,renderer,camera,local,X,Z,height,view,grow:api.grow||1}},
    get opened(){return !!host}
  }
  return api
})()
