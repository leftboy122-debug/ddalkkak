// The battlefield in three dimensions: ridged mountains, rivers, walled cities, ranks of little soldiers,
// field works, fire and mist. One stage serves the whole country and the ground before a single city.
// A hexagon is one unit wide. Everything here only shows what W already decided.
const field3D=(()=>{
  const RZ=.8660254,STEP=7,CH=8,SUN=[-.52,.62,-.58]
  const vx=x=>x/HXW,vz=y=>(y-warTop)/HXR*RZ,wx=X=>X*HXW,wy=Z=>Z/RZ*HXR+warTop
  let renderer,scene,camera,canvas,land,stage=null,shelf,broken=false,clock=0
  const lens={x:0,z:0,far:9,tilt:.93}
  const mat4=new T.Matrix4(),quat=new T.Quaternion(),vec=new T.Vector3(),size3=new T.Vector3(),up=new T.Vector3(0,1,0),tone_=new T.Color()
  // ---------- noise ----------
  const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296}
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),p=hash(i,j),q=hash(i+1,j),r=hash(i,j+1),s=hash(i+1,j+1);return p+(q-p)*u+(r-p)*v+(p-q-r+s)*u*v}
  const ridge=(x,y)=>{let s=0,a=.55,w=1;for(let i=0;i<4;i++){let n=1-Math.abs(2*noise(x,y)-1);n*=n*w;w=clamp(n*1.7,0,1);s+=n*a;a*=.5;const t=x*2.03+17.3;y=y*2.03+9.1;x=t}return s}
  const smooth=t=>t*t*(3-2*t),surveys=new Map()
  // ---------- ground ----------
  // Heights and kinds of ground for a map given as text, on a lattice of seven points to the hexagon.
  function survey(text,cols,rows,{rivers=[],roads=[],seed=0,flat=0,pad=0}={}){
    const wide=cols+.5,deep=(rows-1)*RZ+1.2,nx=Math.ceil((wide+1+pad*2)*STEP)+1,nz=Math.ceil((deep+.6+pad*1.6)*STEP)+1,ox=-.5-pad,oz=-.9-pad*1.1
    const H=new Float32Array(nx*nz),S=new Uint8Array(nx*nz*4)
    const at=(x,y)=>x<0||y<0||x>=cols||y>=rows?null:text[y*cols+x]
    const base={m:.62,h:.2,s:-.4,r:-.02,w:.02,c:.03,g:.02,k:.05}
    const bins=(lines,reach)=>{const m=new Map();for(const l of lines)for(let i=1;i<l.length;i++){const [ax,az]=l[i-1],[bx,bz]=l[i],n=Math.ceil(Math.hypot(ax-bx,az-bz)/.5)+1;for(let k=0;k<=n;k++){const cx=Math.floor((ax+(bx-ax)*k/n)/reach),cz=Math.floor((az+(bz-az)*k/n)/reach);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const key=(cx+a)*4096+cz+b;let s=m.get(key);if(!s)m.set(key,s=new Set());s.add(l[i-1].concat(l[i]))}}}return(x,z)=>{const s=m.get(Math.floor(x/reach)*4096+Math.floor(z/reach));let d=9;if(s)for(const [ax,az,bx,bz] of s){const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1),q=Math.hypot(x-ax-dx*t,z-az-dz*t);if(q<d)d=q}return d}}
    const wet=bins(rivers,1),lane=bins(roads,1)
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const X=ox+i/STEP,Z=oz+j/STEP,cy=Math.round(Z/RZ);let sum=0,h=0,mt=0,hl=0,sea=0,fo=0,town=0
      for(let y=cy-2;y<=cy+2;y++){const off=y&1?1:.5,cx=Math.round(X-off);for(let x=cx-2;x<=cx+2;x++){const dx=X-x-off,dz=Z-y*RZ,d2=(dx*dx+dz*dz)/1.96;if(d2>=1)continue;const w=(1-d2)*(1-d2)*(1-d2);let c=at(x,y);c??=at(clamp(x,0,cols-1),clamp(y,0,rows-1));sum+=w;h+=w*(base[c]||0);if(c==='m')mt+=w;else if(c==='h')hl+=w;else if(c==='s')sea+=w;else if(c==='f')fo+=w;else if('cwgk'.includes(c))town+=w}}
      // Beyond the last hexagon the land goes on, rising into hills that close the view.
      if(pad){const out=Math.max(-X-.2,X-wide+.1,Z-deep+.35,(-Z-.6)*.6);if(out>0)mt+=sum*clamp(out*.16,0,.75)*smooth(clamp(noise(X*.35+seed,Z*.35)*2.2-.65,0,1))}
      h/=sum;mt/=sum;hl/=sum;sea/=sum;fo/=sum;town/=sum
      const u=X+seed,bend=noise(u*.7+40,Z*.7)*.9,ru=ridge(u*.46+3+bend*.3,Z*.46+bend*.25),rf=ridge(u*1.35+11,Z*1.35+5),rg=mt+hl>.05?ridge(u*2.9+7,Z*2.9+3):0
      h+=Math.pow(mt,1.35)*(ru*1.95+rf*.95+rg*.34)+hl*(.06+rf*.42+rg*.1)+(1-town)*noise(u*.9,Z*.9)*.07*(1-flat)
      const wd=wet(X,Z),ld=lane(X,Z)
      if(ld<.5){const t=clamp((.5-ld)/.38,0,1);h=h*(1-t*.75)+Math.min(h,.1)*t*.75}
      let bank=0;if(wd<.5&&town<.34){const t=clamp((.48-wd)/.27,0,1),e=t*t*(3-2*t)*(1-clamp(town*3-.05,0,1));h=h*(1-e)-.17*e;bank=clamp((.52-wd)/.16,0,1)*.8}
      if(sea>.35)h=Math.min(h,.05-(sea-.35)*.7)
      const k=j*nx+i;H[k]=h;S[k*4]=255*clamp(mt*1.5+hl*.45+(h>.55?.5:0),0,1);S[k*4+1]=255*clamp(Math.max(ld<.13?.95:ld<.25?(.25-ld)/.126:0,bank*.8*(sea>.3?0:1),clamp(town*2.6-1.1,0,.8)),0,1);S[k*4+2]=255*clamp(fo*1.25,0,1);S[k*4+3]=255*clamp(hl+mt,0,1)
    }
    // Light: slope facing the sun, long shadows thrown by the ridges, and dimness in the hollows.
    const L=new Uint8Array(nx*nz),hAt=(i,j)=>H[clamp(j,0,nz-1)*nx+clamp(i,0,nx-1)]
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){let shade=1;const h0=H[j*nx+i];for(let s=1;s<13;s++){const y=h0+.02+s*.95/STEP*SUN[1]/Math.hypot(SUN[0],SUN[2]),b=hAt(Math.round(i+s*SUN[0]*1.22),Math.round(j+s*SUN[2]*1.22));if(b>y)shade=Math.min(shade,1-clamp((b-y)*4.5,0,.62))}const hollow=(hAt(i+3,j)+hAt(i-3,j)+hAt(i,j+3)+hAt(i,j-3))/4-h0;L[j*nx+i]=255*clamp(shade-clamp(hollow*.7,0,.3),0,1)}
    const height=(X,Z)=>{const a=clamp((X-ox)*STEP,0,nx-1.001),b=clamp((Z-oz)*STEP,0,nz-1.001),i=a|0,j=b|0,u=a-i,v=b-j,k=j*nx+i;return (H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+nx]*(1-u)+H[k+nx+1]*u)*v}
    return {text,cols,rows,wide,deep,nx,nz,ox,oz,H,S,L,height}
  }
  const groundVert=`attribute vec4 kind;attribute float light;varying vec3 vW;varying vec3 vN;varying vec4 vK;varying float vL;varying float vD;
    void main(){vW=position;vN=normal;vK=kind;vL=light;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}`
  const groundFrag=`precision highp float;uniform sampler2D uGrass,uDirt,uRock,uLeaf,uTint,uMark;uniform vec2 uCells;uniform vec3 uSun,uMist;uniform float uLine,uTintOn,uSnow,uAutumn,uFar,uTime;uniform vec4 uTintBox;varying vec3 vW;varying vec3 vN;varying vec4 vK;varying float vL;varying float vD;
    vec4 hex(vec2 p){vec2 s=vec2(1.,1.7320508);vec2 a=mod(p-vec2(.5,0.)+s*.5,s)-s*.5;vec2 b=mod(p-vec2(1.,.8660254)+s*.5,s)-s*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;return vec4(g,p-g);}
    void main(){vec3 n=normalize(vN);float steep=clamp((1.-n.y)*2.6,0.,1.);
      vec3 grass=mix(texture2D(uGrass,vW.xz*.55).rgb,texture2D(uGrass,vW.xz*.17).rgb,.45);
      vec3 dirt=texture2D(uDirt,vW.xz*.6).rgb;dirt=mix(vec3(dot(dirt,vec3(.33))),dirt,.55)*vec3(.98,.93,.84);
      vec2 ru=vW.xz*.5+vec2(vW.y*.35,vW.y*-.3);float r0=dot(texture2D(uRock,ru*1.9).rgb,vec3(.33)),r1=dot(texture2D(uRock,ru*1.9+vec2(.012,0.)).rgb,vec3(.33)),r2=dot(texture2D(uRock,ru*1.9+vec2(0.,.012)).rgb,vec3(.33));n=normalize(n+vec3(r0-r1,0.,r0-r2)*2.6*clamp(vK.r*1.4,0.,1.));
      vec3 rk=mix(texture2D(uRock,ru*.7).rgb,texture2D(uRock,ru.yx*2.3).rgb,.5);
      rk=mix(vec3(dot(rk,vec3(.33))),rk,.55)*mix(vec3(1.02,1.,.95),vec3(.72,.71,.69),steep);
      vec3 leaf=texture2D(uLeaf,vW.xz*.6).rgb;
      vec3 field=mix(grass,grass*vec3(.62,.72,.5)+leaf*.13,vK.b);
      field=mix(field,vec3(dot(field,vec3(.36,.5,.14)))*vec3(1.2,1.02,.68),uAutumn*.5);
      if(uTintOn>.5){vec3 t=texture2D(uTint,(vW.xz-uTintBox.xy)/uTintBox.zw).rgb;field*=mix(vec3(1.),t/vec3(.56,.6,.42),.55);}
      float r=smoothstep(.22,.72,vK.r*.72+steep*.75);
      vec3 mossy=mix(rk,field*.9,clamp((n.y-.72)*2.4,0.,1.)*.55);
      vec3 c=mix(field,mossy,r);c=mix(c,dirt,vK.g*(1.-r*.8));
      if(uSnow>0.){float s=uSnow*clamp(n.y*1.6-.55,0.,1.)*smoothstep(30.,22.,vW.z+3.*vW.y);c=mix(c,vec3(.86,.89,.93),s*.82);}
      float sun=clamp(dot(n,uSun),0.,1.);c*=(.42+.98*sun*vL+.2*vL);
      // A muted, inky grade.
      float g=dot(c,vec3(.3,.56,.14));c=mix(vec3(g),c,.6)*vec3(.97,.94,.89);
      vec4 h=hex(vW.xz);vec2 cell=vec2(floor(h.z-.25),floor(h.w/.8660254+.5));vec2 q=abs(h.xy);float edge=.5-max(q.x,dot(q,vec2(.5,.8660254)));
      float w=max(.012,fwidth(vW.x)*.9),line=1.-smoothstep(w*.5,w*1.6,edge);
      if(cell.x>=0.&&cell.y>=0.&&cell.x<uCells.x&&cell.y<uCells.y){vec4 m=texture2D(uMark,(cell+.5)/uCells);
        c+=vec3(.84,.88,.86)*line*uLine*.85*(1.-r*.75)*step(-.05,vW.y);
        if(m.a>0.){float rim=1.-smoothstep(.02,.1,edge);c=mix(c,m.rgb,m.a*(.42+.42*rim));}}
      if(vW.y<-.02)c*=vec3(.55,.66,.68);
      float f=smoothstep(uFar*1.05,uFar*2.5,vD)*.62;c=mix(c,uMist,f);
      gl_FragColor=vec4(c,1.);}`
  const waterFrag=`precision highp float;uniform sampler2D uWave;uniform float uTime,uFar;uniform vec3 uMist;varying vec3 vW;varying float vD;void main(){vec3 a=texture2D(uWave,vW.xz*.23+vec2(uTime*.011,uTime*.017)).rgb,b=texture2D(uWave,vW.xz*.31-vec2(uTime*.014,uTime*.006)).rgb;vec3 c=(a+b)*.5;c=mix(vec3(dot(c,vec3(.33))),c,.62)*vec3(.62,.72,.74)+smoothstep(.62,.95,a.g*b.g*2.)*.16;float f=smoothstep(uFar*1.05,uFar*2.5,vD)*.62;gl_FragColor=vec4(mix(c,uMist,f),.9);}`
  const plainVert=`varying vec3 vW;varying float vD;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vec4 p=viewMatrix*vec4(vW,1.);vD=-p.z;gl_Position=projectionMatrix*p;}`
  // ---------- small solid things ----------
  function build(){const pos=[],nor=[],col=[],idx=[]
    const quad=(a,b,c,d,rgb,m=0)=>{const i=pos.length/3,u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(k=>k/l);for(const p of [a,b,c,d]){pos.push(...p);nor.push(...n);col.push(...rgb,m)}idx.push(i,i+1,i+2,i,i+2,i+3)}
    const rgb=h=>[(h>>16)/255,(h>>8&255)/255,(h&255)/255]
    const o={quad:(a,b,c,d,h,m)=>quad(a,b,c,d,rgb(h),m),
      box(x,y,z,w,h,d,c,m=0,top=1){const C=rgb(c),a=w/2,b=d/2,s=a*top,t=b*top;const p=[[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],[x-s,y+h,z+t],[x+s,y+h,z+t],[x+s,y+h,z-t],[x-s,y+h,z-t]];quad(p[0],p[1],p[5],p[4],C,m);quad(p[1],p[2],p[6],p[5],C,m);quad(p[2],p[3],p[7],p[6],C,m);quad(p[3],p[0],p[4],p[7],C,m);quad(p[4],p[5],p[6],p[7],C,m);return o},
      roof(x,y,z,w,h,d,c,m=0,k=.35){const C=rgb(c),a=w/2,b=d/2,r=a*k;const A=[x-a,y,z+b],B=[x+a,y,z+b],D=[x+a,y,z-b],E=[x-a,y,z-b],F=[x-r,y+h,z],G=[x+r,y+h,z];quad(A,B,G,F,C,m);quad(D,E,F,G,C,m);quad(B,D,G,G,C,m);quad(E,A,F,F,C,m);quad(E,D,B,A,C,m);return o},
      cone(x,y,z,r,h,c,n=6,m=0,r2=0){const C=rgb(c);for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832;quad([x+Math.cos(b)*r,y,z+Math.sin(b)*r],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(a)*r2,y+h,z+Math.sin(a)*r2],[x+Math.cos(b)*r2,y+h,z+Math.sin(b)*r2],C,m)}return o},
      bar(a,b,t,c,m=0){const C=rgb(c),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d),e=Math.abs(d[1])/l>.9?[1,0,0]:[0,1,0];let u=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],q=Math.hypot(...u);u=u.map(k=>k/q*t);let v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];q=Math.hypot(...v);v=v.map(k=>k/q*t);const P=(o_,i,j)=>[o_[0]+u[0]*i+v[0]*j,o_[1]+u[1]*i+v[1]*j,o_[2]+u[2]*i+v[2]*j],R=[[1,1],[-1,1],[-1,-1],[1,-1]];for(let i=0;i<4;i++){const r=R[i],s=R[(i+1)%4];quad(P(a,...r),P(a,...s),P(b,...s),P(b,...r),C,m)}return o},
      done(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('paint',new T.Float32BufferAttribute(col,4));g.setIndex(idx);return g}}
    return o}
  // Painted vertices; the fourth channel says how much of the colour belongs to the owner.
  const solidVert=`attribute vec4 paint;varying vec3 vC;varying float vD;uniform vec3 uSun;uniform float uTime,uSway;
    #ifdef USE_INSTANCING
    attribute vec4 stir;
    #endif
    void main(){vec3 p=position,n=normal;vec3 own=vec3(.6);float fade=1.;
    #ifdef USE_INSTANCING
      float t=uTime*9.+stir.x*6.2832,go=stir.y;if(uSway>.5&&p.y<.055){p.x+=sin(t)*go*.045*(p.z>0.?1.:-1.)*(1.-p.y/.055);}p.y+=abs(sin(t))*go*.012;p.x+=(p.y*.5)*stir.z*.3;
      vec4 w=instanceMatrix*vec4(p,1.);n=normalize(mat3(instanceMatrix)*n);
      #ifdef USE_INSTANCING_COLOR
      own=instanceColor;
      #endif
    #else
      vec4 w=vec4(p,1.);
    #endif
      w=modelMatrix*w;n=normalize(mat3(modelMatrix)*n);vec3 c=mix(paint.rgb,own,paint.a);float s=clamp(dot(n,uSun),0.,1.);vC=c*(.42+.82*s+.12*clamp(n.y,0.,1.));vec4 q=viewMatrix*w;vD=-q.z;gl_Position=projectionMatrix*q;}`
  const solidFrag=`precision highp float;varying vec3 vC;varying float vD;uniform vec3 uMist;uniform float uFar,uGhost;void main(){if(uGhost>0.&&mod(gl_FragCoord.x+gl_FragCoord.y,2.)<1.)discard;float g=dot(vC,vec3(.3,.56,.14));vec3 c=mix(vec3(g),vC,.88);float f=smoothstep(uFar*1.05,uFar*2.5,vD)*.62;gl_FragColor=vec4(mix(c,uMist,f),1.);}`
  const U={uSun:{value:new T.Vector3(...SUN).normalize()},uTime:{value:0},uFar:{value:9},uMist:{value:new T.Color(.72,.74,.7)}}
  const solid=(sway=0,ghost=0)=>new T.ShaderMaterial({uniforms:{...U,uSway:{value:sway},uGhost:{value:ghost}},vertexShader:solidVert,fragmentShader:solidFrag,side:T.DoubleSide})
  // ---- people. Feet at zero, facing +x, about a seventh of a hexagon tall.
  const man=(b,x=0,z=0,o={})=>{const s=o.s||1,y=o.y||0;if(!o.ride){b.box(x,y,z-.014*s,.018*s,.055*s,.016*s,0x3a2c20).box(x,y,z+.014*s,.018*s,.055*s,.016*s,0x3a2c20)}b.box(x,y+.05*s,z,.042*s,.055*s,.056*s,o.coat??0x6a6a6a,o.own??.85,.8).box(x,y+.045*s,z,.05*s,.026*s,.064*s,0x4a3a28,.35).box(x,y+.104*s,z,.027*s,.028*s,.027*s,0xd9b48c).cone(x,y+.12*s,z,.023*s,.026*s,o.hat??0x4b4a48,5,o.hatOwn??.25,.004*s);return b}
  const makers={
    창(){const b=man(build());return b.bar([.03,.02,.034],[.075,.235,.034],.0035,0x6b4a26).cone(.076,.232,.034,.008,.03,0xd9dde0,4).done()},
    극(){const b=man(build());return b.box(.032,.045,-.012,.012,.06,.052,0x7a2f20,.6).bar([.01,.02,.036],[.03,.2,.036],.0038,0x5b3a1e).box(.04,.175,.036,.04,.028,.006,0xcfd4d8).done()},
    노(){const b=man(build(),0,0,{hat:0x5b4630});return b.bar([.02,.075,0],[.085,.08,0],.005,0x6b4a26).bar([.062,.079,-.045],[.07,.079,.045],.004,0x3b2814).box(-.03,.055,0,.02,.06,.02,0x7a5a34,0,1.2).done()},
    기(){const b=build();b.box(0,.05,0,.125,.048,.046,0x4a3020,0,.92).box(.072,.075,0,.035,.055,.026,0x4a3020).box(.095,.115,0,.05,.024,.022,0x4a3020).box(-.068,.045,0,.014,.05,.014,0x1d130c);for(const x of [-.045,.045])for(const z of [-.015,.015])b.box(x,0,z,.013,.054,.012,0x2f1e13);b.box(0,.09,0,.052,.014,.052,0x8a8a8a,.9);man(b,0,0,{ride:1,y:.05});return b.bar([.0,.085,.034],[.15,.15,.034],.0035,0x6b4a26).cone(.15,.142,.034,.008,.024,0xd9dde0,4).done()},
    병기(){const b=build();b.box(0,.05,0,.44,.045,.2,0x6b4522).roof(0,.17,0,.5,.12,.3,0x7a5a34,.12,.8);for(const x of [-.17,.17])for(const z of [-.115,.115]){b.cone(x,.0,z,.052,.02,0x2d1b0d,8);b.box(x,.0,z,.09,.09,.02,0x3b2512)}for(const x of [-.2,.2])for(const z of [-.09,.09])b.box(x,.08,z,.022,.1,.022,0x4b2f17);b.bar([-.12,.125,0],[.33,.125,0],.022,0x4b2f17).box(.34,.095,0,.05,.06,.06,0x5d6064);return b.done()},
    배(){const b=build();b.box(0,.0,0,.5,.07,.17,0x5b3a1c,0,1.18).box(0,.07,0,.52,.018,.2,0x7a5229).box(-.12,.085,0,.17,.075,.13,0x7a4a26,.2).roof(-.12,.16,0,.21,.05,.17,0x4b3a28).bar([.06,.07,0],[.06,.44,0],.008,0x4b2f17);for(let i=0;i<4;i++)b.quad([.066,.13+i*.07,-.12],[.066,.13+i*.07,.12],[.076,.195+i*.07,.115],[.076,.195+i*.07,-.115],0xcbb78a,.35);for(let i=0;i<4;i++)for(const z of [-.13,.13])b.bar([-.16+i*.1,.05,z],[-.2+i*.1,-.03,z*1.6],.004,0x4b2f17);return b.done()},
    사람(){return man(build(),0,0,{hat:0xc9ab63,hatOwn:0,own:.9}).done()},
    수레(){const b=build();b.box(-.05,.05,0,.17,.03,.09,0x6b4522).cone(-.09,.08,0,.035,.05,0xcdb57c,6).cone(-.03,.08,.015,.034,.05,0xc4aa6c,6).cone(-.06,.115,0,.03,.04,0xd3bd86,6);for(const z of [-.055,.055])b.cone(-.05,.0,z,.04,.012,0x2d1b0d,8).box(-.05,.005,z,.075,.075,.012,0x3b2512);b.box(.1,.04,0,.1,.045,.045,0x7a6248,0,.9).box(.155,.055,0,.035,.035,.03,0x7a6248);for(const x of [.065,.13])for(const z of [-.014,.014])b.box(x,0,z,.012,.045,.012,0x4a3a28);return b.done()},
    깃발(){const b=build();b.bar([0,0,0],[0,.52,0],.008,0x3b2814).cone(0,.52,0,.012,.035,0xd8b14f,5);return b.done()}
  }
  const stone=0x8e8a7f,pale=0xa9a498,tile=0x3d5552,red=0x9a3a26
  function keepOn(b,x,y,z,s,levels){for(let i=0;i<levels;i++){const w=(.34-i*.075)*s,h=.095*s;b.box(x,y,z,w,h,w*.82,red,0,.97).box(x,y+h*.28,z,w*1.012,h*.4,w*.83,0xd9c391,0,.99).roof(x,y+h-.004,z,w*1.42,.062*s,w*1.24,tile,.12,.42);y+=h+.042*s}b.box(x,y+.008,z,.012*s,.045*s,.012*s,0xd8b14f);return b}
  function house(b,x,y,z,w,d,c){return b.box(x,y,z,w,.055,d,0xcbbd9c).roof(x,y+.052,z,w*1.3,.05,d*1.4,c)}
  // A walled city; the greater it is, the more roofs and the taller its keep.
  function cityModel(size){
    const b=build(),R=[0,.36,.45,.55][size],h=[0,.13,.155,.18][size],t=.05;let s=size*97;const r=()=>(s=s*16807%2147483647)/2147483647
    b.box(0,-.12,0,R*2.12,.135,R*2.12,0x9a917d,0,.97).quad([-R,.02,R],[R,.02,R],[R,.02,-R],[-R,.02,-R],0xbfb18c)
    const wall=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/.075),ax=x1!==x0;b.box((x0+x1)/2,0,(z0+z1)/2,ax?Math.abs(x1-x0)+t:t,h,ax?t:Math.abs(z1-z0)+t,stone,0,.97);for(let i=0;i<=n;i+=1)if(i%2===0)b.box(x0+(x1-x0)*i/n,h,z0+(z1-z0)*i/n,ax?.045:t,.026,ax?t:.045,pale)}
    wall(-R,R,R,R);wall(-R,-R,R,-R);wall(-R,-R,-R,R);wall(R,-R,R,R)
    for(const x of [-R,R])for(const z of [-R,R]){b.box(x,0,z,.12,h+.05,.12,pale,0,.92).box(x,h+.05,z,.09,.05,.09,red).roof(x,h+.095,z,.17,.055,.17,tile,.1,.15)}
    for(const [x,z,a] of [[0,R,1],[0,-R,1],[R,0,0],[-R,0,0]]){b.box(x,0,z,a?.17:.085,h+.045,a?.085:.17,pale,0,.96).box(x,.0,z+(a?Math.sign(z)*.045:0),a?.075:.09,h*.72,a?.012:.075,0x2b1a0c).box(x,h+.045,z,a?.15:.075,.055,a?.075:.15,red).roof(x,h+.095,z,a?.23:.14,.06,a?.14:.23,tile,.1,.5)}
    keepOn(b,0,.02,-R*.18,[0,.85,1,1.25][size],size+1)
    const n=[0,7,13,20][size];for(let i=0;i<n;i++){const x=(r()*2-1)*(R-.1),z=(r()*2-1)*(R-.1);if(Math.hypot(x,z+R*.18)<.2*[0,.9,1.05,1.3][size]||Math.abs(x)<.045)continue;house(b,x,.02,z,.085+r()*.04,.065+r()*.03,r()<.7?0x555c5e:0x6a5c49)}
    return b.done()
  }
  const works={
    // 막사: a palisade with tents, thrown up in ten days.
    막사(){const b=build();for(let i=0;i<30;i++){const a=i/30*6.2832;if(Math.abs(a-1.5708)<.26)continue;b.box(Math.cos(a)*.42,0,Math.sin(a)*.4,.03,.12+(i%3)*.012,.03,0x5f4122,0,.5)}for(const [x,z,s] of [[0,-.08,1.25],[-.2,.1,.85],[.2,.1,.85],[-.2,-.2,.7],[.21,-.2,.7]])b.cone(x,0,z,.115*s,.13*s,0xd8caa3,7,s>1?.55:.14,.012);return b.box(-.09,0,.4,.03,.2,.03,0x4b2f17).box(.09,0,.4,.03,.2,.03,0x4b2f17).box(0,.185,.4,.24,.022,.04,0x6b4522).done()},
    // 진: earth bank and stakes.
    진(){const b=build();b.box(0,0,0,.8,.05,.74,0x7d6844,0,.86);for(let i=0;i<22;i++){const x=-.36+i*.0343;for(const z of [-.32,.32])b.bar([x,.03,z],[x+.01,.14,z*1.18],.009,0x5f4122)}for(let i=0;i<18;i++){const z=-.3+i*.0353;for(const x of [-.36,.36])b.bar([x,.03,z],[x*1.16,.14,z],.009,0x5f4122)}for(const [x,z] of [[-.17,.02],[.17,.02]])b.cone(x,.05,z,.12,.15,0xcdbd92,7,.5,.012);return b.done()},
    // 성채: a little fortress of stone, the strongest thing an army can raise.
    성채(){const b=build(),R=.33,h=.2;b.box(0,-.05,0,.84,.09,.84,0x80786a,0,.94);for(const [x,z,w,d] of [[0,R,.7,.07],[0,-R,.7,.07],[R,0,.07,.7],[-R,0,.07,.7]]){b.box(x,.03,z,w,h,d,stone,0,.97);for(let i=0;i<8;i+=2)b.box(x+(w>d?-.3+i*.085:0),h+.03,z+(w>d?0:-.3+i*.085),w>d?.05:d,.035,w>d?d:.05,pale)}for(const x of [-R,R])for(const z of [-R,R])b.box(x,.0,z,.15,h+.13,.15,pale,0,.92).roof(x,h+.13,z,.2,.075,.2,tile,.3,.12);keepOn(b,0,.03,0,.95,2);return b.box(0,.02,R+.04,.1,.13,.02,0x2b1a0c).done()},
    태고대(){const b=build();for(const x of [-.13,.13])for(const z of [-.1,.1])b.bar([x*1.25,0,z*1.25],[x,.26,z],.016,0x5b3a1e);b.box(0,.25,0,.38,.03,.32,0x7a5229).roof(0,.47,0,.4,.08,.34,0x5c3526,.25,.4);for(const x of [-.15,.15])for(const z of [-.12,.12])b.box(x,.28,z,.018,.2,.018,0x5b3a1e);b.box(0,.3,0,.16,.15,.15,0x8d2a1b,.4,.9).box(0,.32,.078,.12,.11,.006,0xe9d8ae);return b.done()},
    궁노대(){const b=build();for(const x of [-.14,.14])for(const z of [-.14,.14])b.bar([x*1.3,0,z*1.3],[x,.36,z],.018,0x5b3a1e);b.bar([-.18,.02,.18],[.14,.34,.14],.01,0x5b3a1e).bar([.18,.02,.18],[-.14,.34,.14],.01,0x5b3a1e).box(0,.35,0,.38,.03,.38,0x7a5229);for(const [x,z,w,d] of [[0,.18,.38,.02],[0,-.18,.38,.02],[.18,0,.02,.38],[-.18,0,.02,.38]])b.box(x,.38,z,w,.07,d,0x6b4522,.25);man(b,-.08,.05,{y:.38});man(b,.08,-.04,{y:.38});return b.box(0,.38,0,.012,.3,.012,0x5b3a1e).done()},
    투석대(){const b=build();b.box(0,0,0,.6,.045,.4,0x7d6844,0,.9);for(const z of [-.12,.12]){b.bar([-.2,.04,z],[0,.3,z],.018,0x5b3a1e).bar([.2,.04,z],[0,.3,z],.018,0x5b3a1e)}b.bar([0,.3,-.15],[0,.3,.15],.018,0x3b2512).bar([-.27,.17,0],[.24,.42,0],.016,0x6b4522).box(-.27,.08,0,.12,.1,.12,0x59564f).cone(.25,.41,0,.045,.05,0x77736a,6,0,.03);return b.cone(.1,.04,.16,.04,.04,0x77736a,6).cone(.18,.04,.14,.036,.04,0x69665e,6).done()},
    토루(){const b=build();b.box(0,-.03,0,.92,.21,.3,0x856b45,0,.62).box(0,.17,0,.6,.03,.15,0x97794f,0,.9);for(let i=0;i<8;i++)b.bar([-.32+i*.09,.12,.06],[-.32+i*.09,.27,.13],.009,0x5f4122);return b.done()},
    화종(){const b=build();for(const [x,z] of [[-.09,.05],[.09,.05],[0,-.09]])b.cone(x,0,z,.075,.15,0x7a2a18,8,0,.06).box(x,.145,z,.05,.012,.05,0xe0a63a);return b.cone(0,.12,0,.05,.07,0xcdb06a,6).done()},
    화구(){const b=build();for(let i=0;i<5;i++){const y=[0,.06,.14,.22,.27],r=[.07,.15,.17,.13,.05];if(i<4)b.cone(0,y[i],0,r[i],y[i+1]-y[i],0xa8854a,9,0,r[i+1])}for(let i=0;i<6;i++){const a=i*1.05;b.bar([Math.cos(a)*.15,.06,Math.sin(a)*.15],[Math.cos(a+.5)*.13,.24,Math.sin(a+.5)*.13],.008,0x4b2f17)}return b.done()},
    함정(){const b=build();b.box(0,-.01,0,.42,.02,.36,0x4b3a22);for(let i=0;i<7;i++)b.bar([-.2+i*.065,.012,-.18],[-.18+i*.065,.014,.18],.007,0x6b5632);return b.done()}
  }
  const wallModel=()=>{const b=build();b.box(0,0,0,1.02,.34,.3,stone,0,.95).box(0,.33,0,1.02,.02,.24,0x6f6b61);for(let i=0;i<6;i++)for(const z of [-.13,.13])b.box(-.43+i*.172,.34,z,.085,.055,.035,pale);for(let i=0;i<3;i++)for(let j=0;j<6;j++)b.box(-.42+j*.17+(i%2)*.06,.06+i*.09,.148-i*.003,.1,.008,.006,0x6f6b61);return b.done()}
  const gateModel=open=>{const b=build();b.box(-.34,0,0,.34,.42,.4,stone,0,.95).box(.34,0,0,.34,.42,.4,stone,0,.95).box(0,.27,0,.4,.15,.36,stone).box(0,.42,0,.96,.03,.4,pale);if(!open)b.box(0,0,.1,.34,.28,.04,0x5a331a).box(0,.06,.123,.34,.012,.006,0xb98d3b).box(0,.18,.123,.34,.012,.006,0xb98d3b);else b.box(-.1,0,.05,.1,.04,.16,0x4b2f17).box(.08,0,-.05,.13,.03,.09,0x3b2512);b.box(0,.45,0,.76,.15,.26,red).box(0,.49,0,.77,.06,.262,0xd9c391);return b.roof(0,.6,0,1.02,.14,.5,tile,.1,.6).done()}
  // ---------- gathering textures ----------
  const picture=async(name,wrap=true)=>{const img=await fieldImage(name),t=new T.CanvasTexture(img);if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.needsUpdate=true;return t}
  const load=()=>shelf??=Promise.all(['ground-day','ground-earth','field-rock','ground-leaf','ground-water','roam-trees','earth'].map((n,i)=>picture(n,i<5))).then(([grass,dirt,rock,leaf,water,trees,tint])=>({grass,dirt,rock,leaf,water,trees,tint})).catch(e=>{shelf=null;throw e})
  function ready(){
    if(renderer)return true;if(broken)return false
    canvas=document.createElement('canvas');canvas.id='field3d'
    try{renderer=new T.WebGLRenderer({canvas,antialias:(devicePixelRatio||1)<2.5,powerPreference:'high-performance'})}catch{broken=true;return false}
    renderer.outputColorSpace='srgb-linear';renderer.setClearColor(0xb8bdb2)
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;if(warUI)warUI.flat=true})
    camera=new T.PerspectiveCamera(33,1,.3,160);return true
  }
  // ---------- setting the stage ----------
  const pools=new Map()
  function pool(key,geometry,cap,material,colored=true){
    const m=new T.InstancedMesh(geometry,material,cap);m.instanceMatrix.setUsage(35048);if(colored){m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3).fill(.6),3);m.instanceColor.setUsage(35048)}
    const stir=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);stir.setUsage(35048);geometry.setAttribute('stir',stir);m.count=0;m.frustumCulled=false;m.stir=stir;scene.add(m);pools.set(key,m);return m
  }
  const put=(key,X,Y,Z,turn,scale,color,phase=0,go=0,lean=0)=>{const m=pools.get(key);if(!m||m.count>=m.instanceMatrix.count)return;const i=m.count++;quat.setFromAxisAngle(up,turn);mat4.compose(vec.set(X,Y,Z),quat,typeof scale==='number'?size3.setScalar(scale):scale);m.setMatrixAt(i,mat4);if(color&&m.instanceColor)m.instanceColor.setXYZ(i,color.r,color.g,color.b);m.stir.setXYZW(i,phase,go,lean,0)}
  const rgbOf=new Map(),paintOf=c=>{let v=rgbOf.get(c);if(!v){v=tone_.clone().setStyle(c,'srgb-linear');rgbOf.set(c,v)}return v}
  async function open(host,plan){
    if(!ready())return false
    const book=await load();if(broken)return false
    if(stage?.key!==plan.key){
      if(scene)scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!o.material.keep)o.material.dispose()})
      scene=new T.Scene();pools.clear();flags.clear();land=surveys.get(plan.key)||survey(plan.text,plan.cols,plan.rows,plan);if(plan.country)surveys.set(plan.key,land);stage={...plan,chunks:[],book};setGround();setProps()
    }
    host.prepend(canvas);return true
  }
  function setGround(){
    const {book}=stage,mark=new T.DataTexture(new Uint8Array(land.cols*land.rows*4),land.cols,land.rows);mark.magFilter=mark.minFilter=T.NearestFilter;stage.mark=mark
    const box=stage.tintBox||[0,0,1,1]
    stage.ground=new T.ShaderMaterial({uniforms:{...U,uGrass:{value:book.grass},uDirt:{value:book.dirt},uRock:{value:book.rock},uLeaf:{value:book.leaf},uTint:{value:book.tint},uMark:{value:mark},uCells:{value:new T.Vector2(land.cols,land.rows)},uLine:{value:.3},uTintOn:{value:stage.tintBox?1:0},uTintBox:{value:box},uSnow:{value:0},uAutumn:{value:0}},vertexShader:groundVert,fragmentShader:groundFrag})
    book.tint.flipY=false;book.tint.needsUpdate=true
    const cells=CH*STEP
    for(let cz=0;cz*cells<land.nz-1;cz++)for(let cx=0;cx*cells<land.nx-1;cx++){
      const i0=cx*cells,j0=cz*cells,w=Math.min(cells,land.nx-1-i0),d=Math.min(cells,land.nz-1-j0),n=(w+1)*(d+1),P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Uint8Array(n*4),L=new Uint8Array(n)
      let q=0,low=9,high=-9
      for(let j=j0;j<=j0+d;j++)for(let i=i0;i<=i0+w;i++,q++){
        const k=j*land.nx+i,h=land.H[k],l=land.H[j*land.nx+Math.max(0,i-1)],r=land.H[j*land.nx+Math.min(land.nx-1,i+1)],u=land.H[Math.max(0,j-1)*land.nx+i],b=land.H[Math.min(land.nz-1,j+1)*land.nx+i]
        P[q*3]=land.ox+i/STEP;P[q*3+1]=h;P[q*3+2]=land.oz+j/STEP;const nx_=(l-r)*STEP/2,nz_=(u-b)*STEP/2,len=Math.hypot(nx_,1,nz_);N[q*3]=nx_/len;N[q*3+1]=1/len;N[q*3+2]=nz_/len
        K.set(land.S.subarray(k*4,k*4+4),q*4);L[q]=land.L[k];if(h<low)low=h;if(h>high)high=h
      }
      const mesh=s=>{const idx=[];for(let j=0;j+s<=d;j+=s)for(let i=0;i+s<=w;i+=s){const a=j*(w+1)+i,b=a+s,c=a+s*(w+1),e=c+s;idx.push(a,c,b,b,c,e)}return idx}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('kind',new T.BufferAttribute(K,4,true));g.setAttribute('light',new T.BufferAttribute(L,1,true));g.setIndex(mesh(1));g.computeBoundingSphere()
      const m=new T.Mesh(g,stage.ground);scene.add(m);stage.chunks.push(m)
    }
    if(/[rs]/.test(land.text)){const sea=new T.Mesh(new T.PlaneGeometry(land.wide+60,land.deep+60).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{...U,uWave:{value:book.water}},vertexShader:plainVert,fragmentShader:waterFrag,transparent:true}));sea.position.set(land.wide/2,-.075,land.deep/2);scene.add(sea)}
    else{const skirt=new T.Mesh(new T.PlaneGeometry(land.wide+60,land.deep+60).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:U,vertexShader:plainVert,fragmentShader:`precision highp float;varying float vD;uniform vec3 uMist;void main(){gl_FragColor=vec4(uMist*.8,1.);}`}));skirt.position.set(land.wide/2,-.3,land.deep/2);scene.add(skirt)}
  }
  // Trees are pairs of crossed pictures; they lean toward the eye so that they never look like paper.
  const spriteVert=`attribute vec4 aBox;attribute vec4 aAt;varying vec2 vUv;varying float vD,vS;uniform float uTime;void main(){vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);vec3 u=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1]*1.6,viewMatrix[2][1]));vec3 p=aAt.xyz+r*position.x*aAt.w+u*(position.y+.5)*aAt.w;p.x+=sin(uTime*1.3+aAt.x*3.)*.01*(position.y+.5);vUv=vec2(aBox.x+uv.x*aBox.y,uv.y);vS=aBox.z*(.62+.5*uv.y);vec4 q=viewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`
  const spriteFrag=`precision highp float;uniform sampler2D uMap;uniform vec3 uMist;uniform float uFar,uSnow,uAutumn;varying vec2 vUv;varying float vD,vS;void main(){vec4 c=texture2D(uMap,vUv);if(c.a<.5)discard;vec3 k=c.rgb;float g=dot(k,vec3(.3,.56,.14));k=mix(vec3(g),k,.7);k=mix(k,vec3(g*1.7,g*1.15,g*.5),uAutumn*.6);k=mix(k,vec3(.85,.88,.92),uSnow*.5*step(.55,vUv.y));k*=vS*1.18;gl_FragColor=vec4(mix(k,uMist,smoothstep(uFar*1.05,uFar*2.5,vD)*.62),1.);}`
  const flameFrag=`precision highp float;varying vec2 vUv;varying float vS;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=vec2(vUv.x*2.-1.,vUv.y);float t=uTime*1.9+vS*17.;float w=n(vec2(p.x*2.6+vS*9.,p.y*2.4-t))*.62+n(vec2(p.x*5.5,p.y*5.-t*1.9))*.38;float body=1.-pow(abs(p.x),1.5)*(1.25+p.y*1.6)-p.y*1.02;float f=body*.95+w*.95-.56;f*=smoothstep(0.,.1,p.y);if(vS<0.){float s=smoothstep(.0,.6,1.-length(vec2(p.x,(p.y-.5)*1.7))*1.15-.35+w*.5);gl_FragColor=vec4(vec3(.17,.15,.14),s*.42*(1.-p.y*.5));return;}
      float a=smoothstep(.04,.6,f);vec3 c=mix(vec3(.72,.12,.03),vec3(1.,.5,.1),smoothstep(.18,.62,f));c=mix(c,vec3(1.,.88,.52),smoothstep(.6,1.05,f));gl_FragColor=vec4(c,a*.94);}`
  const mistFrag=`precision highp float;varying vec2 vUv;varying float vS;uniform float uTime;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vUv*2.-1.;float e=1.-dot(p,p);float k=n(vUv*vec2(3.,4.)+vS*31.+uTime*.03)*.6+n(vUv*8.+vS*13.-uTime*.05)*.4;gl_FragColor=vec4(.83,.85,.82,smoothstep(0.,.75,e)*smoothstep(.22,.85,k)*.5);}`
  function sprites(key,cap,frag,uniforms,blend){const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);const box=new T.InstancedBufferAttribute(new Float32Array(cap*4),4),at=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);box.setUsage(35048);at.setUsage(35048);g.setAttribute('aBox',box);g.setAttribute('aAt',at);g.instanceCount=0
    const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,...uniforms},vertexShader:spriteVert,fragmentShader:frag,side:T.DoubleSide,transparent:!!blend,depthWrite:!blend}));m.frustumCulled=false;m.box=box;m.at=at;m.cap=cap;scene.add(m);stage[key]=m;return m}
  const spot=(m,X,Y,Z,s,a,b,c)=>{const i=m.geometry.instanceCount;if(i>=m.cap)return;m.at.setXYZW(i,X,Y,Z,s);m.box.setXYZW(i,a,b,c,0);m.geometry.instanceCount=i+1}
  function setProps(){
    const {book}=stage,trees=sprites('trees',6200,spriteFrag,{uMap:{value:book.trees},uSnow:stage.ground.uniforms.uSnow,uAutumn:stage.ground.uniforms.uAutumn}),south=stage.country?48:0
    for(let p=0;p<land.text.length;p++){
      const c=land.text[p],x=p%land.cols,y=p/land.cols|0,X=.5+x+(y&1)/2,Z=y*RZ,n=c==='f'?9:c==='h'?2:c==='m'?1:c==='.'?(hash(p,3)<.16?1:0):0
      for(let i=0;i<n;i++){const a=hash(p,i*7+1)*6.283,r=Math.sqrt(hash(p,i*7+2))*.47,tx=X+Math.cos(a)*r,tz=Z+Math.sin(a)*r,h=land.height(tx,tz);if(h<-.02||h>1.15)continue
        const k=hash(p,i*7+4),kind=south&&y>south?(k<.35?0:k<.55?4:k<.75?5:3):stage.country&&y<30?(k<.55?1:k<.85?0:2):k<.42?0:k<.66?1:k<.84?2:k<.95?3:7,s=(.26+hash(p,i*7+5)*.15)*(c==='m'?.72:1);spot(trees,tx,h-.012,tz,s,kind/8+.002,.121,.72+hash(p,i*7+6)*.4)}
    }
    sprites('mist',90,mistFrag,{},true);let n=0;for(let p=5;p<land.text.length&&n<90;p+=stage.country?37:9)if('mh'.includes(land.text[p])){const x=p%land.cols,y=p/land.cols|0;spot(stage.mist,.5+x,.35+hash(p,1)*.5,y*RZ,2.6+hash(p,2)*2.2,0,1,hash(p,3));n++}
    stage.mist.material.depthTest=true;stage.mist.renderOrder=6
    sprites('fire',900,flameFrag,{},true);stage.fire.renderOrder=5
    const walk=solid(1),still=solid(0)
    for(const k of ['창','극','노'])pool(k,makers[k](),1500,walk);pool('기',makers.기(),700,walk);pool('병기',makers.병기(),40,still);pool('배',makers.배(),160,still);pool('사람',makers.사람(),160,walk);pool('수레',makers.수레(),90,still);pool('깃발',makers.깃발(),130,still)
    for(const k of Object.keys(works))pool(k,works[k](),60,still)
    for(let s=1;s<4;s++)pool('성'+s,cityModel(s),30,still)
    if(!stage.country){pool('벽',wallModel(),34,still);pool('문',gateModel(false),4,still);pool('문열림',gateModel(true),4,still);const b=build();keepOn(b,0,.04,0,2.1,3);b.box(0,-.05,0,.95,.1,.85,0x8b8576);pool('본성',b.done(),2,still);pool('집',(()=>{const g=build();house(g,0,0,0,.2,.14,0x555c5e);return g.done()})(),60,still)}
    pool('다리',(()=>{const b=build();b.box(0,-.03,0,.42,.05,1.1,0x7a5229);for(const x of [-.2,.2]){b.box(x,.02,0,.02,.06,1.1,0x5b3a1e);for(let i=0;i<6;i++)b.box(x,-.16,-.45+i*.18,.03,.24,.03,0x4b2f17)}for(let i=0;i<11;i++)b.box(0,.021,-.5+i*.1,.38,.006,.05,0x9a7040);return b.done()})(),12,still)
    pool('밭',(()=>{const b=build();for(let i=0;i<4;i++)for(let j=0;j<3;j++){const c=[0x8c8a3a,0x6f7a34,0xa08c45,0x5f6d31][(i+j*3)%4];b.box(-.27+i*.18,0,-.2+j*.2,.165,.018,.18,c,0,.95);for(let k=0;k<4;k++)b.box(-.33+i*.18+k*.04,.016,-.2+j*.2,.012,.012,.165,0x55521f)}return b.done()})(),80,still)
    pool('마을',(()=>{const b=build();house(b,-.16,0,-.06,.16,.12,0x6a5c49);house(b,.1,0,-.12,.18,.12,0x555c5e);house(b,.02,0,.12,.14,.11,0x7a6a4a);b.box(.24,0,.1,.06,.12,.06,0x7a5229).roof(.24,.12,.1,.1,.05,.1,0x6a5c49);return b.done()})(),50,still)
  }
  // ---------- flags ----------
  const flags=new Map();let sheet,sheetG,sheetTex,flagMesh
  function flagCell(text,color){const key=text+color;let c=flags.get(key);if(c!==undefined)return c;if(!sheet){sheet=document.createElement('canvas');sheet.width=sheet.height=512;sheetG=sheet.getContext('2d');sheetTex=new T.CanvasTexture(sheet)}
    c=flags.size%64;for(const [k,v] of flags)if(v===c&&flags.size>=64){flags.delete(k);break}flags.set(key,c);const x=c%8*64,y=(c>>3)*64,g=sheetG;g.fillStyle=color;g.fillRect(x,y,64,64);g.fillStyle='#0003';g.fillRect(x,y+56,64,8);g.strokeStyle='#ffffffb0';g.lineWidth=4;g.strokeRect(x+4,y+4,56,56);g.fillStyle='#fff';g.font='800 40px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,x+32,y+35);sheetTex.needsUpdate=true;return c}
  function flagsReady(){if(flagMesh&&flagMesh.parent===scene)return;const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1,6,2);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);const at=new T.InstancedBufferAttribute(new Float32Array(130*4),4),cell=new T.InstancedBufferAttribute(new Float32Array(130),1);at.setUsage(35048);cell.setUsage(35048);g.setAttribute('aAt',at);g.setAttribute('aCell',cell);g.instanceCount=0;if(!sheetTex)flagCell('漢','#7c2d1f')
    flagMesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,uMap:{value:sheetTex}},side:T.DoubleSide,vertexShader:`attribute vec4 aAt;attribute float aCell;varying vec2 vUv;varying float vS;varying float vD;uniform float uTime;void main(){float k=position.x+.5,w=sin(uTime*5.-k*5.+aAt.x*4.)*.035*k;vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);vec3 p=aAt.xyz+r*(k*.2*aAt.w)+vec3(0.,(position.y*.17+w)*aAt.w,w*aAt.w);vUv=vec2((mod(aCell,8.)+.03+uv.x*.94)/8.,1.-(floor(aCell/8.)+.03+(1.-uv.y)*.94)/8.);vS=.82+w*6.;vec4 q=viewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}`,fragmentShader:`precision highp float;uniform sampler2D uMap;varying vec2 vUv;varying float vS;varying float vD;void main(){gl_FragColor=vec4(texture2D(uMap,vUv).rgb*vS,1.);}`}));flagMesh.frustumCulled=false;flagMesh.at=at;flagMesh.cell=cell;scene.add(flagMesh)}
  const hoist=(X,Y,Z,s,text,color)=>{put('깃발',X,Y,Z,0,s);const g=flagMesh.geometry,i=g.instanceCount;if(i>=130)return;flagMesh.at.setXYZW(i,X,Y+.43*s,Z,s);flagMesh.cell.setX(i,flagCell(text,color));g.instanceCount=i+1}
  // ---------- ranks ----------
  // Where each soldier stands, x to the front, for every formation.
  const ranks=new Map()
  function ranksOf(form,n,horse){
    const key=form+n+horse;if(ranks.has(key))return ranks.get(key)
    const dx=horse?.125:.082,dz=horse?.088:.072,out=[],grid=(cols,skew=0)=>{for(let i=0;i<n;i++){const r=i/cols|0,left=n-r*cols,w=Math.min(cols,left);out.push([-r*dx,(i%cols-(w-1)/2)*dz+(r%2?skew*dz:0)])}}
    if(form==='장사')grid(horse?3:4);else if(form==='안행')for(let i=0;i<n;i++){const w=horse?6:9,r=i/w|0,c=i%w-(w-1)/2;out.push([-r*dx-c*.035,c*dz*1.08])}
    else if(form==='학익')for(let i=0;i<n;i++){const w=horse?7:10,r=i/w|0,c=i%w-(w-1)/2;out.push([-r*dx+c*c*(horse?.012:.0065),c*dz*1.05])}
    else if(form==='봉시'||form==='추행'){let r=0,i=0;while(i<n){const w=Math.min(form==='봉시'?1+r*2:2+r,horse?6:9);for(let c=0;c<w&&i<n;c++,i++)out.push([-r*dx*.92,(c-(w-1)/2)*dz]);r++}}
    else if(form==='방원'){let ring=0,i=0;while(i<n){const m=ring?ring*7:1;for(let c=0;c<m&&i<n;c++,i++){const a=c/m*6.2832+ring*.3;out.push([Math.cos(a)*ring*dx,Math.sin(a)*ring*dx])}ring++}}
    else grid(horse?6:8,.5)
    let mx=0,mz=0;for(const [a,b] of out){mx+=a;mz+=b}mx/=out.length;mz/=out.length;let reach=0;for(const p of out){p[0]-=mx;p[1]-=mz;reach=Math.max(reach,Math.hypot(p[0],p[1]))}const k=Math.min(1,.43/reach);for(const p of out){p[0]*=k;p[1]*=k}
    ranks.set(key,out);return out
  }
  function regiment(u,v,now){
    const X=vx(v.x),Z=vz(v.y),color=paintOf(sideColor(u.s)),wet=land.text[u.pos]==='r'&&!v.go,horse=u.arm==='기',n=clamp(Math.round(v.men/(horse?120:62)),6,horse?26:48)
    if(v.px!==undefined&&(Math.abs(v.x-v.px)+Math.abs(v.y-v.py)>1))v.turn=Math.atan2(-(vz(v.y)-vz(v.py)),vx(v.x)-vx(v.px))
    v.px=v.x;v.py=v.y;if(v.aim){v.turn=Math.atan2(-(vz(v.aim[1])-Z),vx(v.aim[0])-X);v.aim=null}
    v.turn??=v.face<0?Math.PI:0;v.look??=v.turn;let d=v.turn-v.look;d=Math.atan2(Math.sin(d),Math.cos(d));v.look+=d*.3
    const c=Math.cos(v.look),s=Math.sin(v.look),push=(v.lunge||0)/HXW*1.6,sh=v.shake?Math.sin(now/22)*.03*v.shake:0,bx=X+c*push+sh,bz=Z-s*push,fade=v.fade?clamp(v.fade,.02,1):1,go=v.go?1:v.lunge?.8:u.conf?.35:0
    if(wet){for(const [a,b] of [[.14,.0],[-.2,.24],[-.18,-.24]].slice(0,v.men>2500?3:v.men>1000?2:1))put('배',bx+c*a+s*b,-.07+Math.sin(now/600+a*9)*.012,bz-s*a+c*b,v.look,.82*fade,color)}
    else{
      const type=u.arm==='병기'?'창':u.arm,few=u.arm==='병기'?Math.min(n,16):n,line=ranksOf(u.f,few,horse)
      for(let i=0;i<line.length;i++){const [a,b]=line[i],j=(hash(i,u.max)-.5)*.018,x=bx+c*a+s*b+j,z=bz-s*a+c*b+j;put(type,x,land.height(x,z),z,v.look+(u.conf?Math.sin(now/300+i*2)*1.4:(hash(i,7)-.5)*.16),(1+(hash(i,3)-.5)*.1)*fade,color,hash(i,u.max+1),go,v.lunge?1:0)}
      if(u.arm==='병기')put('병기',bx+c*.1,land.height(bx,bz),bz-s*.1,v.look,.95*fade,color,0,0)
    }
    const h=wet?-.02:land.height(bx,bz);hoist(bx-c*.12,h,bz+s*.12,fade,u.boss&&!W.land?'帥':wReal(u)?u.n[0]:'兵',sideColor(u.s))
  }
  // ---------- a frame ----------
  function lookFrom(){
    // Closer in, the eye drops lower; far out it rises to see the map as a map.
    const t=clamp((lens.far-4)/26,0,1);lens.tilt=.82+t*.42
    const y=Math.sin(lens.tilt)*lens.far,b=Math.cos(lens.tilt)*lens.far,g=clamp(land.height(lens.x,lens.z),0,.5)*.6;camera.position.set(lens.x,y+g,lens.z+b);camera.lookAt(lens.x,g,lens.z);camera.updateMatrixWorld();U.uFar.value=lens.far
  }
  function frame(now,w,h,cities,extra){
    const q=Math.min(devicePixelRatio||1,w<900?2:1.6);if(renderer.getPixelRatio()!==q)renderer.setPixelRatio(q);const s=renderer.getSize(new T.Vector2());if(s.x!==w||s.y!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
    U.uTime.value=now/1000%3600;lookFrom();flagsReady()
    const g=stage.ground.uniforms,m=state.month;g.uSnow.value=m===12||m<3?stage.country?1:stage.north?1:0:0;g.uAutumn.value=m>8&&m<12?1:0;g.uLine.value=clamp(.42-lens.far*.011,.06,.34)
    for(const p of pools.values())p.count=0;flagMesh.geometry.instanceCount=0
    const near=(X,Z,r)=>Math.abs(X-lens.x)<lens.far*camera.aspect*.52+r+1&&Z-lens.z>-lens.far*1.25-r&&Z-lens.z<lens.far*.62+r
    stage.near=near;extra?.(near)
    for(const [key,f] of Object.entries(W.fac)){const [x,y]=hexXY(+key),X=vx(x),Z=vz(y);if(f.k==='함정'&&f.s!==(W.land?myForce():0)||!near(X,Z,1))continue;const grow=f.wait?.62:1,turn=f.k==='화구'||f.k==='토루'&&f.d!==undefined?-[0,60,120,180,240,300][f.d||0]*Math.PI/180+(f.k==='토루'?Math.PI/2:0):0;put(f.k,X,land.height(X,Z)-.01,Z,turn,new T.Vector3(.86,.86*grow,.86),paintOf(sideColor(f.s)));if(['막사','성채','진'].includes(f.k))hoist(X+.24,land.height(X,Z)+.02,Z-.2,.85,W.land?heroes[forceOf(f.s).lord].name[0]:f.s?'敵':'我',sideColor(f.s))}
    if(lens.far<34)for(const [u,v] of warUI.view){if(v.men>0&&near(vx(v.x),vz(v.y),1))regiment(u,v,now)}
    // Fire and its smoke.
    stage.fire.geometry.instanceCount=0;for(const p of Object.keys(W.fires)){const [x,y]=hexXY(+p),X=vx(x),Z=vz(y);if(!near(X,Z,1))continue;for(let i=0;i<13;i++){const a=hash(+p,i)*6.28,r=.05+hash(+p,i+9)*.4,fx=X+Math.cos(a)*r,fz=Z+Math.sin(a)*r;spot(stage.fire,fx,land.height(fx,fz)-.03,fz,.24+hash(+p,i+20)*.26,0,1,.1+hash(+p,i+30))}spot(stage.fire,X,land.height(X,Z)+.25+Math.sin(now/900)*.05,Z,1.25,0,1,-.5-hash(+p,5))}
    for(const p of pools.values()){p.instanceMatrix.needsUpdate=p.count>0;p.stir.needsUpdate=p.count>0;if(p.instanceColor)p.instanceColor.needsUpdate=p.count>0;p.visible=p.count>0}
    flagMesh.at.needsUpdate=flagMesh.cell.needsUpdate=true;stage.fire.at.needsUpdate=stage.fire.box.needsUpdate=true
    renderer.render(scene,camera)
  }
  // Hexagons to colour: a map from position to [r,g,b,a] in bytes.
  function mark(cells){const d=stage.mark.image.data;d.fill(0);for(const [p,c] of cells)d.set(c,p*4);stage.mark.needsUpdate=true}
  // From map pixels to the screen, and back again through the hills.
  function toScreen(x,y,lift=0){const X=vx(x),Z=vz(y);vec.set(X,Math.max(-.05,land.height(X,Z))+lift,Z).project(camera);const s=canvas;return [(vec.x+1)/2*s.clientWidth,(1-vec.y)/2*s.clientHeight,vec.z<1]}
  function fromScreen(sx,sy){
    vec.set(sx/canvas.clientWidth*2-1,1-sy/canvas.clientHeight*2,.5).unproject(camera);const o=camera.position,dx=vec.x-o.x,dy=vec.y-o.y,dz=vec.z-o.z,l=Math.hypot(dx,dy,dz);let t=0,step=.12
    for(let i=0;i<900;i++){t+=step;const X=o.x+dx/l*t,Y=o.y+dy/l*t,Z=o.z+dz/l*t;if(Y<=Math.max(-.07,land.height(X,Z)))return [wx(X),wy(Z)];step=clamp((Y-1.6)*.3,.03,.8)}
    const k=-o.y/dy;return [wx(o.x+dx*k),wy(o.z+dz*k)]
  }
  return {lens,open,frame,mark,toScreen,fromScreen,put,paint:paintOf,hoist,vx,vz,wx,wy,get land(){return land},get broken(){return broken},get canvas(){return canvas},get stage(){return stage},hash,info:()=>renderer.info.render}
})()
