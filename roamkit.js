// Buildings modelled and shaded in Blender, and the scanned or rendered surfaces every built thing in the open country wears.
const roamKit=(()=>{
  const phone=matchMedia('(pointer:coarse)').matches,LAYERS=12,TRI=32
  const PLASTER=0,BRICK=1,PAVE=2,LACQ=3,WOOD=4,TILE=5,THATCH=6,LATT=7,DOOR=8,FRIEZE=9,RUBBLE=10,ADOBE=11,PLAIN=12,GLOW=13
  const uniforms={uSkinC:{value:null},uSkinN:{value:null},uGrain:{value:null},uLamp:{value:0}}
  let geo=null,ready
  async function strip(name,colour){
    const i=new Image();i.src='assets/'+name+'.webp';await i.decode();const n=phone?512:1024,data=new Uint8Array(n*n*4*LAYERS),c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true}),s=i.width
    for(let k=0;k<LAYERS;k++){g.drawImage(i,0,k*s,s,s,0,0,n,n);data.set(g.getImageData(0,0,n,n).data,k*n*n*4);if(k%4===3)await new Promise(r=>setTimeout(r))}
    const t=new T.DataArrayTexture(data,n,n,LAYERS);Object.assign(t,{format:T.RGBAFormat,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:phone?2:8});if(colour)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t
  }
  // Small unpacker for browsers without a built-in one.
  function inflate(b,size){
    const out=new Uint8Array(size);let at=0,bit=0,buf=0,n=0
    const bits=k=>{while(n<k){buf|=b[at++]<<n;n+=8}const v=buf&((1<<k)-1);buf>>>=k;n-=k;return v}
    const tree=l=>{const c=new Uint16Array(16),o=new Uint16Array(16),s=[];for(const x of l)c[x]++;c[0]=0;for(let i=1;i<16;i++)o[i]=o[i-1]+c[i-1];l.forEach((x,i)=>{if(x)s[o[x]++]=i});return {c,s}}
    const read=t=>{let code=0,first=0,index=0;for(let i=1;i<16;i++){code|=bits(1);const c=t.c[i];if(code-c<first)return t.s[index+code-first];index+=c;first=(first+c)<<1;code<<=1}throw Error('unpack')}
    const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]
    for(let last=0;!last;){last=bits(1);const kind=bits(2);if(!kind){buf=n=0;const len=b[at]|b[at+1]<<8;at+=4;out.set(b.subarray(at,at+len),bit);at+=len;bit+=len;continue}
      let L,D;if(kind===1){const l=Array(288).fill(8);l.fill(9,144,256);l.fill(7,256,280);L=tree(l);D=tree(Array(30).fill(5))}
      else{const a=bits(5)+257,d=bits(5)+1,c=bits(4)+4,q=Array(19).fill(0);for(let i=0;i<c;i++)q[[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15][i]]=bits(3);const t=tree(q),l=[];while(l.length<a+d){const s=read(t);if(s<16)l.push(s);else{const v=s===16?l.at(-1):0;for(let k=s===16?3+bits(2):s===17?3+bits(3):11+bits(7);k--;)l.push(v)}}L=tree(l.slice(0,a));D=tree(l.slice(a))}
      for(;;){const s=read(L);if(s<256)out[bit++]=s;else if(s===256)break;else{const len=LB[s-257]+bits(LX[s-257]),d=read(D),x=d<2?0:(d>>1)-1,far=DB[d]+bits(x);for(let i=0;i<len;i++,bit++)out[bit]=out[bit-far]}}}
    return out.buffer
  }
  async function shapes(){
    const [head,body]=(await (await fetch('assets/town-kit.js')).text()).split('\n').map(l=>l.slice(3)),meta=JSON.parse(head),raw=atob(body),pack=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)pack[i]=raw.charCodeAt(i)
    const size=Math.max(...Object.values(meta).map(m=>m[2]+m[3]*m[4]));let bin
    try{bin=await new Response(new Blob([pack]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()}catch{bin=inflate(pack,size+4)}
    const v=new DataView(bin);geo={}
    for(const [name,[at,n,ia,ni,size]] of Object.entries(meta)){
      const P=new Float32Array(n*3),N=new Int8Array(n*4),S=new Float32Array(n*3),C=new Uint8Array(n*4)
      for(let i=0,o=at;i<n;i++,o+=17){
        for(let k=0;k<3;k++){P[i*3+k]=v.getInt16(o+k*2,true)/500;N[i*4+k]=v.getInt8(o+10+k);C[i*4+k]=v.getUint8(o+14+k)}
        S[i*3]=v.getInt16(o+6,true)/512;S[i*3+1]=v.getInt16(o+8,true)/512;S[i*3+2]=v.getUint8(o+13);C[i*4+3]=255}
      const g=new T.BufferGeometry(),A=(a,k)=>{const b=new T.Float32BufferAttribute(0,k);b.array=a;b.count=a.length/k;b.normalized=!(a instanceof Float32Array);return b}
      g.setAttribute('position',A(P,3));g.setAttribute('normal',A(N,4));g.setAttribute('uvl',A(S,3));g.setAttribute('tone',A(C,4))
      g.setIndex(new T.Uint16BufferAttribute(0,1));g.index.array=size===4?new Uint32Array(bin.slice(ia,ia+ni*4)):new Uint16Array(bin.slice(ia,ia+ni*2));g.index.count=ni;g.computeBoundingSphere();geo[name]=g
    }
  }
  const load=()=>ready??=Promise.all([strip('build-colour',true).then(t=>uniforms.uSkinC.value=t),strip('build-normal').then(t=>uniforms.uSkinN.value=t),shapes()])
  // ---------------------------------------------------------------- the shared surface
  function dress(m,kit){
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms)
      s.vertexShader='attribute vec3 uvl;'+(kit?'attribute vec4 tone;varying vec3 vTone;':'')+'varying vec3 vAt,vUp;varying vec3 vUvl;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vUvl=uvl;${kit?'vTone=tone.rgb*tone.rgb;':''}vec4 spot_=vec4(position,1.);vec3 up_=normal;
        #ifdef USE_INSTANCING
        spot_=instanceMatrix*spot_;up_=mat3(instanceMatrix)*up_;
        #endif
        vAt=spot_.xyz;vUp=normalize(up_);`)
      s.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray uSkinC,uSkinN;uniform sampler2D uGrain;uniform float uLamp;varying vec3 vAt,vUp,vUvl;${kit?'varying vec3 vTone;':''}
        float kL,kRough,kGlow;vec2 kUv,kX,kY;bool kTex;
        `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        {${kit?'diffuseColor.rgb*=vTone;':''}
          kL=floor(vUvl.z+.5);bool tri=kL>31.5;if(tri)kL-=32.;kTex=kL<11.5;kGlow=0.;
          vec3 ax=dFdx(vAt),ay=dFdy(vAt),n=abs(vUp);
          float size=kL<.5?3.:kL<1.5?2.4:kL<2.5?3.2:kL<4.5?2.:kL<5.5?1.28:kL<6.5?2.:3.;
          if(tri){if(n.y>n.x&&n.y>n.z){kUv=vAt.xz;kX=ax.xz;kY=ay.xz;}else if(n.x>n.z){kUv=vec2(vAt.z,-vAt.y);kX=vec2(ax.z,-ax.y);kY=vec2(ay.z,-ay.y);}else{kUv=vec2(vAt.x,-vAt.y);kX=vec2(ax.x,-ax.y);kY=vec2(ay.x,-ay.y);}kUv/=size;kX/=size;kY/=size;}
          else{kUv=vUvl.xy;kX=dFdx(vUvl.xy);kY=dFdy(vUvl.xy);}
          vec3 skin_=textureGrad(uSkinC,vec3(kUv,min(kL,11.)),kX,kY).rgb;
          vec3 g=n.y>.7?texture2D(uGrain,vAt.xz*.05).rgb:texture2D(uGrain,vec2(vAt.x+vAt.z,vAt.y)*vec2(.07,.045)).rgb;
          float drip=n.y>.7?.5:texture2D(uGrain,vec2(vAt.x+vAt.z,vAt.y*.05)*.31).b,fine=texture2D(uGrain,(n.y>.7?vAt.xz:vec2(vAt.x+vAt.z,vAt.y))*.9).b;
          float lum=dot(skin_,vec3(.3,.59,.11));
          if(kL>6.5&&kL<9.5){diffuseColor.rgb*=skin_*1.15;if(kL<8.5)kGlow=smoothstep(.22,.45,lum)*uLamp;}
          else if(kTex)diffuseColor.rgb*=mix(vec3(lum),skin_,.55)*4.;
          else diffuseColor.rgb*=.80+.40*fine;
          // Weather: broad patches, rain streaks on walls, damp and dust at the foot.
          if(kL<13.){float w=(kL>2.5&&kL<4.5||kL>6.5&&kL<9.5||kL>11.5)?.45:1.;diffuseColor.rgb*=mix(1.,.70+.60*g.b,w)*mix(1.,.80+.40*drip,w*.8);
            float foot=smoothstep(1.3,.0,vAt.y+(g.b-.5)*1.4)*(n.y>.7?0.:1.)*w;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.62,.50),foot*.75);}
          kRough=kL<.5?.94:kL<1.5?.90:kL<2.5?.78:kL<3.5?.46:kL<4.5?.80:kL<5.5?.58:kL<6.5?.97:kL<9.5?.62:kL<11.5?.92:.74;
          kRough=clamp(kRough+(.35-lum)*.35*float(kTex),.2,1.);
        }`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=kRough;')
        .replace('#include <normal_fragment_maps>',`
          if(kTex){
            vec3 t=textureGrad(uSkinN,vec3(kUv,kL),kX,kY).xyz*2.-1.;t.y=-t.y;t.xy*=${phone?'.8':'1.'};
            vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),N=normal,p1=cross(q1,N),p0=cross(N,q0);
            vec3 U=p1*kX.x+p0*kY.x,V=p1*kX.y+p0*kY.y;float d=max(dot(U,U),dot(V,V)),k=d==0.?0.:inversesqrt(d);
            normal=normalize(U*k*t.x+V*k*t.y+N*max(t.z,.2));
          }`)
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.6,1.05,.55)*kGlow*1.5;if(kL>12.5&&kL<13.5)totalEmissiveRadiance+=diffuseColor.rgb*(.25+2.2*uLamp);`)}
    m.customProgramCacheKey=()=>kit?'townkit':'townskin';return m
  }
  const material=dress(new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide,envMapIntensity:.55}),true)
  // Parts painted by hand get the surface their colour suggests.
  const hsv=(r,g,b)=>{const s=x=>x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055;r=s(r);g=s(g);b=s(b);const M=Math.max(r,g,b),d=M-Math.min(r,g,b);let h=0;if(d)h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return [h*60,M?d/M:0,M]}
  function guess(r,g,b){
    const [h,s,v]=hsv(r,g,b)
    if(v<.10)return PLAIN
    if(s<.24&&v<.80&&v>.28)return BRICK+TRI
    if(h<17&&s>.62&&v>.3&&v<.72)return LACQ+TRI
    if(h>=14&&h<=48){if(v>.66&&s<.52)return PLASTER+TRI;if(v<.63&&s>.3)return WOOD+TRI;if(s<.42)return ADOBE+TRI}
    return PLAIN
  }
  function wear(g,layer){
    if(g.attributes.uvl)return g;g=g.index?g.toNonIndexed():g;const c=g.attributes.color,n=c.count,a=new Float32Array(n*3);layer??=g.userData.layer
    for(let i=0;i<n;i+=3){const l=layer??guess(c.getX(i),c.getY(i),c.getZ(i));for(let k=0;k<3;k++)a[(i+k)*3+2]=l}
    g.setAttribute('uvl',new T.BufferAttribute(a,3));return g
  }
  // ---------------------------------------------------------------- setting buildings down
  // Plain stand-ins for towns on the horizon: a block with a pitched roof, and a stretch of wall.
  let block=null,slab=null
  function stand(roofed){
    const P=[],N=[],U=[],C=[],f=(q,l,c)=>{const [a,b,d]=[q[0],q[1],q[2]].map(p=>new T.Vector3(...p)),n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();for(const k of q.length===4?[0,1,2,0,2,3]:[0,1,2]){P.push(...q[k]);N.push(n.x,n.y,n.z);U.push(0,0,l);C.push(...c)}},w=[.52,.44,.33],h=roofed?.60:1,L=roofed?PLASTER+TRI:BRICK+TRI,g=[.24,.235,.22],k=roofed?w:g
    f([[-.44,-.1,.42],[.44,-.1,.42],[.44,h,.42],[-.44,h,.42]],L,k);f([[.44,-.1,-.42],[-.44,-.1,-.42],[-.44,h,-.42],[.44,h,-.42]],L,k);f([[.44,-.1,.42],[.44,-.1,-.42],[.44,h,-.42],[.44,h,.42]],L,k);f([[-.44,-.1,-.42],[-.44,-.1,.42],[-.44,h,.42],[-.44,h,-.42]],L,k)
    if(roofed){const t=[.10,.13,.15];f([[-.5,.54,.5],[.5,.54,.5],[.44,1,0],[-.44,1,0]],TILE+TRI,t);f([[.5,.54,-.5],[-.5,.54,-.5],[-.44,1,0],[.44,1,0]],TILE+TRI,t);f([[.44,.6,.42],[.44,.6,-.42],[.44,1,0]],L,k);f([[-.44,.6,-.42],[-.44,.6,.42],[-.44,1,0]],L,k)}else f([[-.44,1,.42],[.44,1,.42],[.44,1,-.42],[-.44,1,-.42]],PAVE+TRI,g)
    const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('uvl',new T.Float32BufferAttribute(U,3));o.setAttribute('tone',new T.Float32BufferAttribute(C.map((v,i)=>i%3===2?[Math.sqrt(C[i-2]),Math.sqrt(C[i-1]),Math.sqrt(v),1]:[]).flat(),4));o.computeBoundingSphere();return o
  }
  // Across, high, deep, height of foot; several where one block will not do.
  const FAR={houseA:[[8.6,5.4,7.6,0]],houseB:[[9.2,5.6,7.8,0]],houseC:[[8.2,5.2,7.4,0]],farm:[[8.4,4.8,7.4,0]],booth:[[9.4,5.6,8,0]],boothGrand:[[9.4,5.6,8,0]],loft:[[10.4,5,8,0],[9.4,4.4,6.8,4]],hall:[[16.6,9,12,1],[12,4.4,7,9]],hallGrand:[[19.6,9,13.6,1],[14,4.6,7.5,9]],wing:[[14,6.4,8.4,0]],belfry:[[10,9,10,0],[8.8,4.4,8.8,5.4],[7,5.6,7,9.6]],pagoda:[[9.6,5,9.6,1],[8.6,4.6,8.6,5],[7.6,4.4,7.6,8.6],[6.6,4.2,6.6,12],[5.6,5,5.6,15.2],[1,5,1,19]],palace:[[41,3,25,-.4],[31,10,16,2.7],[23,6,9,11.4]],arch:[[13,3,2.4,5]],kiosk:[[6.6,6,6.6,0]],silo:[[4.6,4.4,4.6,0]],stable:[[11,4.4,6.4,0]],stage:[[11.4,8.6,9,0]],gate:[[9.8,7.5,4.6,0],[9.6,5,5.6,6]],gateGrand:[[9.8,7.5,4.6,0],[9.6,5,5.6,6],[8,5,4.8,10]],tower:[[5.4,7.6,5.4,0],[5.2,5,5.2,6.6]]},SLAB={wall:[3.42,7.2,3.4],redwall:[3.42,3,.6]}
  function lot(){
    const list=[],own={},look=new T.Color,put=(name,x,y,z,ry=0,sx=1,sy=1,sz=1,tint)=>list.push([name,new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(sx,sy,sz)),x,z,tint,[y,ry,sx,sy,sz]])
    // Shapes of this town alone: put them down as often as needed.
    const define=(name,g,far,skin,lo)=>{own[name]={g,far,skin,lo}}
    function raise(group,S=40){
      const kinds={};for(const e of list)(kinds[e[0]]??=[]).push(e)
      const add=(g,n,skin)=>{const m=new T.InstancedMesh(g,skin||material,n);m.castShadow=m.receiveShadow=true;m.count=0;m.visible=false;m.frustumCulled=false;group.add(m);return m},white=[1,1,1]
      const sets=Object.entries(kinds).map(([name,l])=>{const pair=own[name]?[own[name].g,own[name].lo].filter(Boolean).map(g=>add(g,l.length,own[name].skin)):['','_lo'].map(k=>add(geo[name+k],l.length));if(pair[1])pair[1].castShadow=false;const tinted=l.some(e=>e[4]);if(tinted)for(const m of pair)m.setColorAt(0,look.setRGB(1,1,1));return {l,pair,tinted}})
      block??=stand(true);slab??=stand(false);const spec=e=>own[e[0]]?.far?own[e[0]].far:FAR[e[0]],roofs=list.flatMap(e=>(spec(e)||[]).map(f=>[e,f])),walls=list.filter(e=>SLAB[e[0]]),far=[add(block,Math.max(1,roofs.length)),add(slab,Math.max(1,walls.length))],m4=new T.Matrix4,at=new T.Vector3,qn=new T.Quaternion,sc=new T.Vector3,eu=new T.Euler
      const stamp=(m,i,e,w,h,d,y)=>m.setMatrixAt(i,m4.compose(at.set(e[2],e[5][0]+y*e[5][3],e[3]),qn.setFromEuler(eu.set(0,e[5][1],0)),sc.set(w*e[5][2],h*e[5][3],d*e[5][4])));roofs.forEach(([e,f],i)=>{stamp(far[0],i,e,f[0],f[1],f[2],f[3]);if(f[4])far[0].setColorAt(i,look.setRGB(...f[4]));else if(i===0)far[0].setColorAt(0,look.setRGB(1,1,1))});if(far[0].instanceColor){const a=far[0].instanceColor.array;roofs.forEach(([,f],i)=>{if(!f[4])a.fill(1,i*3,i*3+3)})};walls.forEach((e,i)=>stamp(far[1],i,e,...SLAB[e[0]],0));far[0].count=roofs.length;far[1].count=walls.length;for(const m of far)m.castShadow=false
      let spot=null,away=null
      // Full detail near the traveller, light copies beyond, nothing behind the eye, plain blocks when the whole town is distant.
      const near=(x,z,force,yaw)=>{const all=yaw===undefined;yaw??=0;
        const gone=Math.max(Math.abs(x),Math.abs(z))>S+(phone?80:150);if(gone){if(away!==true){away=true;spot=null;for(const {pair} of sets)for(const m of pair)m.visible=false;for(const m of far)m.visible=m.count>0}return true}
        if(away!==false){away=false;for(const m of far)m.visible=false;force=true}
        if(!force&&spot&&Math.hypot(x-spot[0],z-spot[1])<4&&Math.abs(Math.atan2(Math.sin(yaw-spot[2]),Math.cos(yaw-spot[2])))<.16)return false;spot=[x,z,yaw];const R=phone?28:52,fx=Math.sin(yaw),fz=Math.cos(yaw),wide=phone?.30:.18
        for(const {l,pair,tinted} of sets){const n=[0,0];for(const e of l){const dx=e[2]-x,dz=e[3]-z,d=Math.hypot(dx,dz);if(!all&&d>44&&dx*fx+dz*fz<d*wide-16)continue;const k=!pair[1]||d<R+(e[0].startsWith('hall')||e[0].startsWith('gate')||e[0]==='palace'?14:0)?0:1;pair[k].setMatrixAt(n[k],e[1]);if(tinted)pair[k].setColorAt(n[k],look.setRGB(...(e[4]||white)));n[k]++}
          pair.forEach((m,k)=>{m.count=n[k];m.visible=n[k]>0;m.instanceMatrix.needsUpdate=true;if(tinted)m.instanceColor.needsUpdate=true})}
        return false
      }
      return {near,free:()=>{sets.forEach(s=>s.pair.forEach(m=>m.dispose()));far.forEach(m=>m.dispose());for(const o of Object.values(own)){o.g.dispose();o.lo?.dispose()}}}
    }
    return {put,define,raise}
  }
  return {load,inflate,dress,wear,lot,uniforms,TRI,PLASTER,BRICK,PAVE,LACQ,WOOD,TILE,THATCH,PLAIN,GLOW,RUBBLE,ADOBE,phone,get geo(){return geo}}
})()
