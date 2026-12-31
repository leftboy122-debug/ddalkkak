// Officers cut from one human body: skinned cloth, laced armour and hair over scanned materials.
// Metres, Y up, +Z facing forward. A whole rider and horse is a single draw.
const Workshop=(()=>{
  const {sin,cos,PI,min,max,abs,hypot,atan2,acos,floor,sqrt}=Math
  const TAU=PI*2,clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t
  const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  const raw=Uint8Array.from(atob(formBytes),c=>c.charCodeAt(0)).buffer
  const read=(ref,Type)=>new Type(raw,ref[0],ref[1])
  const {parts,joints,profile,relief,eye}=formData
  // Portraits: twenty-one skulls sharing one face-first layout.
  const faceRaw=Uint8Array.from(atob(faceBytes),c=>c.charCodeAt(0)).buffer,seen=(ref,Type)=>new Type(faceRaw,ref[0],ref[1])
  const LOOKS=['liubei','guanyu','zhangfei','zhaoyun','old','machao','kongming','zhouyu','sunquan','youth','caocao','lean','youth','lubu','zhouyu','stern','broad','xiahou','zhangfei','sage','lean'],MEN=['stern','youth','lean','broad','liubei','xiahou','sunquan']
  const LADIES=['lady','amazon','grace','vixen'],FAR=id=>id>=27
  function looks(id,o){
    const dark=o.skin?o.skin[0]:1
    const shape=o.woman?(o.look?o.look:dark<.5?'isle':FAR(id)&&id<1000?'dame':LADIES[id%4]):o.look?o.look:o.face==='old'?(id%2?'sage':'old'):LOOKS[id]||(dark<.5?'africa':dark<.8?'south':FAR(id)?'west':MEN[id%7])
    const skin=o.woman?21:o.age?23:['old','sage'].includes(shape)?22:o.beard&&o.beard!=='short'||['broad','stern'].includes(shape)?23:20
    return {shape,skin,brow:o.woman?2:(o.brow||0)>1||['lubu','broad','stern','caocao'].includes(shape)?1:0}
  }
  const FACE={man:0,woman:1,old:2},HAND=3,LAMELLAR=4,SCALE=5,WOOL=6,SILK=7,TRIM=8,LEATHER=9,IRON=10,CAST=11,STRAND=12,HAIR=13,DRAPE=14,COAT=15,RELIEF=16,DRAGON=17,VINE=18,LINEN=19
  const gold=0xb98a42,bronze=0x7d5a33,steel=0xaab2b8,iron=0x5a5e63,black=0x201c1b,hide=0x4a3122,ink=0x17120f
  const boneNames=['person','body','neck','armL','elbowL','armR','elbowR','legL','shinL','footL','legR','shinR','footR','cape','gear',
    'horse','mane','tail','thFL','knFL','thFR','knFR','thBL','knBL','thBR','knBR','capeB','capeC','spine','foreL','foreR','handL','handR']
  const B=Object.fromEntries(boneNames.map((n,i)=>[n,i]))

  function points(name,body){
    const own=faceData.parts[name]?.[body],p=own?seen(own,Int16Array):read(parts[name].pos[body],Int16Array),out=new Float32Array(p.length)
    for(let i=0;i<p.length;i++)out[i]=p[i]/20000+(i%3===1?.86:0)
    return out
  }
  // Trunk radius around the spine, measured on the body. Angle 0 is the breastbone.
  const trunk=Object.fromEntries(Object.entries(profile.data).map(([k,r])=>[k,read(r,Uint8Array)]))
  function girth(body,a,y){
    const {NA,NY,Y0,DY}=profile,t=trunk[body]
    const u=((a/TAU)%1+1)%1*NA,v=clamp((y-Y0)/DY,0,NY-1.001),i=floor(u),j=floor(v),f=u-i,g=v-j
    const q=(m,n)=>t[n*NA+m%NA]/1000
    return mix(mix(q(i,j),q(i+1,j),f),mix(q(i,j+1),q(i+1,j+1),f),g)
  }
  const faceMaps=Object.fromEntries(Object.entries(relief.data).map(([k,r])=>[k,read(r,Int16Array)]))
  for(const [k,r] of Object.entries(faceData.relief))faceMaps[k]=seen(r,Int16Array)
  function faceZ(kind,x,y){
    const {X,Y,S,NX,NY}=relief,m=faceMaps[kind]
    const u=clamp((x-X)/S,0,NX-1.001),v=clamp((y-Y)/S,0,NY-1.001),i=floor(u),j=floor(v)
    let sum=0,weight=0
    for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
      const z=m[(j+b)*NX+i+a]
      if(z<-30000)continue
      const w=(a?u-i:1-u+i)*(b?v-j:1-v+j)+1e-4
      sum+=z/20000*w
      weight+=w
    }
    return weight?sum/weight:.03
  }
  const skulls={}
  function skull(kind,a,y){
    // Outline of the head around its own axis, 10 degrees by 6 mm.
    let m=skulls[kind]
    if(!m){
      m=skulls[kind]=new Float32Array(36*30)
      const p=points('head',kind)
      for(let i=0;i<p.length;i+=3){
        const x=p[i],z=p[i+2]-.031,j=Math.round((p[i+1]-1.56)/.006),k=(Math.round(atan2(x,z)/TAU*36)+36)%36,r=hypot(x,z)
        if(abs(x)>.0795&&p[i+1]<1.65)continue
        for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)if(j+b>=0&&j+b<30){const q=(j+b)*36+(k+c+36)%36;m[q]=max(m[q],r-(b?.002:0)-(c?.001:0))}
      }
    }
    const u=((a/TAU)%1+1)%1*36,v=clamp((y-1.56)/.006,0,28.99),i=floor(u),j=floor(v),q=(b,c)=>m[c*36+b%36]||.09
    return mix(mix(q(i,j),q(i+1,j),u-i),mix(q(i,j+1),q(i+1,j+1),u-i),v-j)
  }
  // Coat of the horse around its trunk, and its crest and cheeks.
  let steed
  function flank(a,z){
    if(!steed){
      steed=new Float32Array(33*48)
      const p=points('horse','man')
      for(let i=0;i<p.length;i+=3){
        const x=p[i],y=p[i+1]-1.1,z0=p[i+2]
        if(p[i+1]<.72||z0>.5&&p[i+1]>1.42)continue
        const r=hypot(x,y),k=Math.round(atan2(x,y)/PI*32),j=Math.round((z0+.92)/.04)
        for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)if(k+b>=0&&k+b<33&&j+c>=0&&j+c<48)steed[(j+c)*33+k+b]=max(steed[(j+c)*33+k+b],r)
      }
    }
    const u=clamp(abs(a)/PI*32,0,31.99),v=clamp((z+.92)/.04,0,46.99),i=floor(u),j=floor(v),q=(b,c)=>steed[c*33+b]||.24
    return mix(mix(q(i,j),q(i+1,j),u-i),mix(q(i,j+1),q(i+1,j+1),u-i),v-j)
  }
  let cheeks
  function near(y,z,crest){
    const p=cheeks??=points('horse','man')
    let best=0
    for(let i=0;i<p.length;i+=3){
      if(abs(p[i+2]-z)>.02)continue
      if(crest){if(p[i]<.03&&p[i+1]>1.25)best=max(best,p[i+1])}
      else if(abs(p[i+1]-y)<.022)best=max(best,p[i])
    }
    return best
  }
  function noise(x,y=0,z=0){return sin(x*1.7+sin(y*2.3+z)*1.3)*.5+sin(y*1.9+sin(z*1.7+x*.7)*1.7)*.3+sin(z*2.9+x*2.1+y)*.2}

  // Collects every garment into one set of vertex arrays.
  function wardrobe(){
    const pos=[],nor=[],uvl=[],col=[],fin=[],si=[],sw=[],index=[]
    const color=new T.Color()
    function push(p,n,u,v,look,shade,bind){
      pos.push(p[0],p[1],p[2])
      nor.push(n[0],n[1],n[2])
      uvl.push(u,v,look.layer)
      let c=look.tone
      if(!c){
        // Vegetable dyes: greyer and deeper than their swatches.
        color.set(look.dye??0xffffff)
        const g=color.r*.3+color.g*.59+color.b*.11,k=look.metal?.12:.27,d=look.metal?.95:.8
        c=look.tone=[color.r,color.g,color.b].map(x=>mix(x,g,k)*d)
      }
      col.push(c[0]*shade,c[1]*shade,c[2]*shade)
      fin.push(look.rough??.8,look.metal??0)
      const b=typeof bind==='number'?[[bind,1]]:bind
      let total=0
      for(let k=0;k<4;k++)total+=b[k]?.[1]||0
      for(let k=0;k<4;k++){
        si.push(b[k]?.[0]||0)
        sw.push((b[k]?.[1]||0)/total)
      }
    }
    function normals(p,idx,same){
      const n=new Float32Array(p.length)
      for(let i=0;i<idx.length;i+=3){
        const [a,b,c]=[idx[i]*3,idx[i+1]*3,idx[i+2]*3]
        const x1=p[b]-p[a],y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],x2=p[c]-p[a],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2]
        const x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2
        for(const k of [a,b,c]){n[k]+=x;n[k+1]+=y;n[k+2]+=z}
      }
      if(same)for(const group of same){
        for(let k=0;k<3;k++){
          let s=0
          for(const i of group)s+=n[i*3+k]
          for(const i of group)n[i*3+k]=s
        }
      }
      for(let i=0;i<n.length;i+=3){
        const l=hypot(n[i],n[i+1],n[i+2])||1
        n[i]/=l;n[i+1]/=l;n[i+2]/=l
      }
      return n
    }
    // A parametric cloth or plate. f(u,v) gives a point; bind is a bone or a weight function.
    function surface(cols,rows,f,look,bind,{closed=false,tile=[1,1],shade,flip=false,uv}={}){
      const p=[],idx=[],w=cols+1
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)p.push(...f(closed&&i===cols?0:i/cols,j/rows))
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const a=j*w+i,b=a+1,c=a+w,d=c+1
        flip?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d)
      }
      const same=closed?Array.from({length:rows+1},(_,j)=>[j*w,j*w+cols]):null
      const n=normals(p,idx,same),base=pos.length/3
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const k=(j*w+i)*3,q=[p[k],p[k+1],p[k+2]],u=i/cols,v=j/rows
        const t=uv?uv(u,v,q):[u*tile[0],v*tile[1]]
        push(q,[n[k],n[k+1],n[k+2]],t[0],t[1],look,shade?shade(u,v,q):1,typeof bind==='function'?bind(q,u,v):bind)
      }
      for(const i of idx)index.push(base+i)
    }
    // A scanned part, optionally relaxed, inflated along its normals and mirrored.
    function scan(name,body,look,bind,{swell,relax=0,mirror=false,uv,shade,keep,move,fine}={}){
      const mine=name==='lash'||name.startsWith('brow'),expert=name==='head'&&faceData.heads[faceData.on[body]],part=expert||(mine?faceData[name]:parts[name])
      let p=points(name,body),idx=(mine||expert?seen:read)(part.index,Uint16Array)
      const seams=new Map()
      for(let i=0;i<part.n;i++){
        const k=(p[i*3]*2e4|0)+','+(p[i*3+1]*2e4|0)+','+(p[i*3+2]*2e4|0)
        seams.has(k)?seams.get(k).push(i):seams.set(k,[i])
      }
      const same=[...seams.values()].filter(l=>l.length>1)
      if(relax){
        const near=Array.from({length:part.n},()=>new Set())
        for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){near[idx[i+k]].add(idx[i+(k+1)%3]);near[idx[i+k]].add(idx[i+(k+2)%3])}
        for(let r=0;r<relax;r++){
          const q=p.slice()
          near.forEach((l,i)=>{if(l.size>4)for(let k=0;k<3;k++){let s=0;for(const j of l)s+=q[j*3+k];p[i*3+k]=mix(q[i*3+k],s/l.size,.6)}})
        }
      }
      let n=normals(p,idx,same)
      if(swell){
        for(let i=0;i<part.n;i++){
          const q=[p[i*3],p[i*3+1],p[i*3+2]],s=swell(q,i,[n[i*3],n[i*3+1],n[i*3+2]])
          for(let k=0;k<3;k++)p[i*3+k]+=n[i*3+k]*s
        }
        n=normals(p,idx,same)
      }
      let t=mine?seen(part.uv,Uint16Array):name==='head'?seen((expert||faceData).uv,Uint16Array):part.uv&&read(part.uv,Uint16Array),j=part.joint&&read(part.joint,Uint8Array),w=part.weight&&read(part.weight,Uint8Array)
      if(fine){
        // Split every facet in four and lift the new points onto the curve their normals describe.
        const P=[...p],Q=[...n],U=[...t],I=[],seen=new Map()
        const mid=(a,b)=>{
          const key=a<b?a*65536+b:b*65536+a;let m=seen.get(key);if(m!==undefined)return m
          m=P.length/3;seen.set(key,m)
          const d=[0,1,2].map(k=>P[b*3+k]-P[a*3+k]),da=d[0]*Q[a*3]+d[1]*Q[a*3+1]+d[2]*Q[a*3+2],db=d[0]*Q[b*3]+d[1]*Q[b*3+1]+d[2]*Q[b*3+2],s=[0,1,2].map(k=>Q[a*3+k]+Q[b*3+k]),l=hypot(...s)||1
          for(let k=0;k<3;k++){P.push((P[a*3+k]+P[b*3+k])/2+(Q[a*3+k]*da-Q[b*3+k]*db)/8);Q.push(s[k]/l)}
          for(let k=0;k<2;k++)U.push((U[a*2+k]+U[b*2+k])/2)
          return m
        }
        for(let i=0;i<idx.length;i+=3){const [a,b,c]=[idx[i],idx[i+1],idx[i+2]],x=mid(a,b),y=mid(b,c),z=mid(c,a);I.push(a,x,z,x,b,y,z,y,c,x,y,z)}
        p=P;n=Q;t=U;idx=I
      }
      const map=new Int32Array(p.length/3).fill(-1),side=mirror?-1:1,first=pos.length/3
      const at=i=>{
        if(map[i]>=0)return map[i]
        map[i]=pos.length/3
        let q=[p[i*3]*side,p[i*3+1],p[i*3+2]]
        if(move)q=move(q)
        const b=bind??[0,1,2].map(k=>[j[i*3+k],w[i*3+k]])
        const c=uv?uv(q,i):t?[t[i*2]/65535,1-t[i*2+1]/65535]:[0,0]
        push(q,[n[i*3]*side,n[i*3+1],n[i*3+2]],c[0],c[1],typeof look==='function'?look(q):look,shade?shade(q):1,typeof b==='function'?b(q,i):b)
        return map[i]
      }
      for(let i=0;i<idx.length;i+=3){
        const tri=[idx[i],idx[i+1],idx[i+2]]
        if(keep&&!tri.every(k=>keep([p[k*3]*side,p[k*3+1],p[k*3+2]])))continue
        const [a,b,c]=tri.map(at)
        mirror?index.push(a,c,b):index.push(a,b,c)
      }
      if(expert)headTie={kind:faceData.on[body],at:map.slice(0,part.n),first,last:pos.length/3}
    }
    let headTie=null
    function finish(){
      const g=new T.BufferGeometry()
      g.userData.head=headTie
      for(const [k,a,s] of [['position',pos,3],['normal',nor,3],['uvl',uvl,3],['color',col,3],['finish',fin,2],['skinWeight',sw,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,s))
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
      g.setIndex(index)
      return g
    }
    // Cords, shafts and rims.
    function tube(path,r,look,bind,{sides=6,steps,tile=[1,4]}={}){
      const curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a))),n=steps||path.length*4
      const frames=curve.computeFrenetFrames(n,false)
      surface(sides,n,(u,v)=>{
        const c=curve.getPointAt(v),i=min(n,Math.round(v*n)),a=u*TAU,q=typeof r==='function'?r(v):r
        const N=frames.normals[i],K=frames.binormals[i]
        return [c.x+q*(cos(a)*N.x+sin(a)*K.x),c.y+q*(cos(a)*N.y+sin(a)*K.y),c.z+q*(cos(a)*N.z+sin(a)*K.z)]
      },look,bind,{closed:true,tile,flip:true})
    }
    function ball(c,r,look,bind,{cols=12,rows=8,tile=[2,1],shade,uv}={}){
      const [a,b,d]=Array.isArray(r)?r:[r,r,r]
      surface(cols,rows,(u,v)=>[c[0]+a*sin(v*PI)*sin(u*TAU),c[1]+b*cos(v*PI),c[2]+d*sin(v*PI)*cos(u*TAU)],look,bind,{closed:true,tile,shade,uv})
    }
    // Lathe around a vertical axis: rings are [y, x-radius, z-radius, z-offset].
    function lathe(c,rings,look,bind,{cols=24,from=0,to=TAU,tile=[4,2],ripple,shade}={}){
      const whole=to-from>TAU-.01,n=rings.length-1
      surface(cols,n*2,(u,v)=>{
        const f=v*n,i=min(n-1,floor(f)),t=f-i,a=from+u*(to-from)
        const [y,rx,rz,z=0]=rings[i].map((x,k)=>mix(x,rings[i+1][k]??0,t)),k=1+(ripple?ripple(a,v):0)
        return [c[0]+rx*k*sin(a),c[1]+y,c[2]+z+rz*k*cos(a)]
      },look,bind,{closed:whole,tile,shade})
    }
    return {surface,scan,tube,ball,lathe,finish}
  }

  // One entry per silhouette. Dyes are vegetable colours, dulled by use.
  // Officers beyond the first are cut to measure the first time they are seen: key 1000 + officer id.
  const suits=new Proxy([
    {hat:'crown',beard:'short',armour:LAMELLAR,plate:0x4c5a6b,dye:0x2f5a86,under:0x1e3350,weapon:'swords',cape:1,hem:.4},
    {hat:'cloth',beard:'long',armour:LAMELLAR,plate:0x2f5a45,dye:0x1f6a47,under:0x173f2f,weapon:'glaive',cape:1,hem:.34,skin:[.93,.6,.49],body:'heavy',brow:1.3,tall:1.045},
    {hat:'band',beard:'wild',armour:SCALE,plate:0x4a4543,dye:0x8c2a20,under:0x3a2320,weapon:'serpent',cape:.8,hem:.55,skin:[.84,.66,.55],body:'heavy',fur:0x3b302a,brow:1.6,tall:1.02},
    {hat:'helm',beard:'',armour:LAMELLAR,plate:0xb9c0c6,dye:0x7f9fbe,under:0x3e5875,weapon:'spear',cape:1,hem:.42,metal:steel,plume:0xe6e1d6},
    {hat:'helm',beard:'full',grey:1,face:'old',armour:LAMELLAR,plate:0x9a7a45,dye:0xa3631f,under:0x5a3a1c,weapon:'bow',cape:.9,hem:.44,metal:0x9c8048,plume:0xa8322a},
    {hat:'lion',beard:'',armour:SCALE,plate:0xc3c8cb,dye:0x8d5a7a,under:0x584057,weapon:'spear',cape:1,hem:.42,metal:steel,plume:0xefe6d2,fur:0xcfc6b8},
    {hat:'guan',beard:'slim',robe:1,dye:0x8fb0bd,under:0xe2ddcf,coat:0xbdb9a9,weapon:'fan',tall:1.03},
    {hat:'crown',beard:'',robe:1,dye:0x9c2430,under:0xe5d9c8,vest:0x5c1a20,weapon:'sword',cape:.9},
    {hat:'crown',beard:'short',armour:LAMELLAR,plate:0x6d3027,dye:0xa02f3a,under:0x4d1c22,weapon:'swords',cape:1,hem:.36,skin:[.98,.88,.8]},
    {hat:'helm',beard:'',armour:LAMELLAR,plate:0x9b3a2b,dye:0xb13b26,under:0x5b221b,weapon:'spear',cape:1,hem:.46,metal:0xa98445,plume:0xc23a28},
    {hat:'king',beard:'short',armour:SCALE,plate:0x4b3a5c,dye:0x57408a,under:0x2a2140,weapon:'swords',cape:1.05,hem:.34},
    {hat:'guan',beard:'slim',robe:1,dye:0x5d7490,under:0xe0d9c9,coat:0x3e4f66,weapon:'scroll'},
    {hat:'helm',beard:'',armour:LAMELLAR,plate:0x4d7466,dye:0x3a8168,under:0x204a3e,weapon:'spear',cape:.9,hem:.46,metal:0x8f9a94,plume:0x3f8f70},
    {hat:'pheasant',beard:'',armour:SCALE,plate:0x9a7638,dye:0xa3252d,under:0x31201f,weapon:'halberd',cape:1.1,hem:.42,metal:gold,plume:0xb8242a,fur:0x5d3a27,tall:1.05},
    {hat:'guan',beard:'',robe:1,dye:0xa9633a,under:0xe6dbc6,coat:0x7c4126,weapon:'scroll'},
    {hat:'helm',beard:'full',armour:SCALE,plate:0x4d5f80,dye:0x35558c,under:0x22304c,weapon:'shield',cape:.85,hem:.44,metal:0x7d8794,plume:0x3e63a4},
    {hat:'helm',beard:'wild',armour:LAMELLAR,plate:0x6e4a36,dye:0x8a4326,under:0x3c2a20,weapon:'shield',cape:0,hem:.5,body:'heavy',metal:0x6b6257,fur:0x4c3a2c,plume:0x8b3b22},
    {hat:'helm',beard:'',armour:LAMELLAR,plate:0x7c3b2c,dye:0x9d4a30,under:0x4d2820,weapon:'bow',cape:.8,hem:.48,metal:0x83705a,plume:0xc4562e},
    {hat:'band',beard:'wild',armour:SCALE,plate:0x7e6428,dye:0xc08a26,under:0x4d3518,weapon:'glaive',cape:.8,hem:.5,skin:[.88,.7,.58],fur:0x6a4a2c},
    {hat:'elder',beard:'full',grey:1,face:'old',robe:1,dye:0x8a7358,under:0xcfc3ab,coat:0x6e5b46,weapon:'staff',tall:.95},
    {hat:'cone',beard:'slim',armour:LAMELLAR,plate:0x6a4f42,dye:0x8c2f27,under:0x4a2c26,weapon:'spear',cape:0,hem:.52,metal:0x6e6a64,plume:0x9a2f24},
    {woman:1,hat:'tail',armour:LAMELLAR,plate:0x8b2f33,dye:0xb3303a,under:0x4b1d25,weapon:'bow',cape:.85,hem:.42},
    {woman:1,hat:'cloud',robe:1,dye:0xa58bc4,under:0xf0e4e8,coat:0xcdb7da,weapon:'fan2',shawl:0xe9c7d2},
    {woman:1,hat:'cloud',robe:1,dye:0x4f8060,under:0xe9e4d2,coat:0x9fb58f,weapon:'fan2',shawl:0xd8d9b8},
    {woman:1,hat:'cloud',robe:1,dye:0xd58f8c,under:0xf4e8df,coat:0xe9c0b4,weapon:'fan2',shawl:0xf0dcc8},
    {woman:1,hat:'cloud',robe:1,dye:0x34619c,under:0xe6e6ea,coat:0x9db8d4,weapon:'fan2',shawl:0xc9d8e6},
    {woman:1,hat:'tail',armour:SCALE,plate:0x7a4a2c,dye:0x6a2431,under:0x33191d,weapon:'spear',cape:.8,hem:.55,fur:0x7a5638,skin:[.92,.8,.72]},
    // Peoples beyond the passes and the sea.
    {hat:'feather',beard:'short',armour:LAMELLAR,plate:0x3b3a40,dye:0x7a2226,under:0x2c1c1c,weapon:'spear',cape:.9,hem:.46,metal:gold},
    {hat:'gold',beard:'short',robe:1,dye:0x3f7a55,under:0xe9e0cc,coat:0x5b3a78,weapon:'sword',cape:.8,metal:gold},
    {hat:'fur',beard:'wild',armour:SCALE,plate:0x6d5030,dye:0x5e4226,under:0x33261a,weapon:'bow',cape:.8,hem:.52,skin:[.88,.72,.6],fur:0x8a6a46},
    {hat:'turban',beard:'full',robe:1,dye:0xd08a2c,under:0xf0e6d0,coat:0xb8502c,weapon:'sword',cape:.7,skin:[.64,.47,.37],plume:0xe8e0c8},
    {hat:'gold',beard:'full',armour:SCALE,plate:0x9c7a34,dye:0x8a1f33,under:0x3a1420,weapon:'sword',cape:1.05,hem:.38,metal:gold,skin:[.86,.7,.58]},
    {hat:'laurel',beard:'',armour:SCALE,plate:0xb08a3c,dye:0x6a2a7a,under:0xe9e2d4,weapon:'sword',cape:1.1,hem:.6,metal:gold,skin:[.95,.82,.72]},
    {hat:'plumes',beard:'',robe:1,dye:0xb84a24,under:0xeadfc4,coat:0x2f7a5a,weapon:'spear',cape:.9,metal:gold,skin:[.76,.55,.42]},
    {woman:1,hat:'diadem',robe:1,dye:0x7f8fb8,under:0xf4f0e6,coat:0xe9e2cf,weapon:'fan2',shawl:0xb8d0c0,metal:gold},
    {woman:1,hat:'diadem',armour:SCALE,plate:0xa8843a,dye:0x2f6a55,under:0x24332c,weapon:'spear',cape:1,hem:.48,metal:gold,skin:[.96,.84,.74]},
    {hat:'fur',beard:'full',grey:1,face:'old',robe:1,dye:0x8f8674,under:0x5a4a38,coat:0x6f6a62,weapon:'staff',cape:.8,fur:0xb8b0a4,skin:[.84,.68,.58]},
    {hat:'turban',beard:'full',grey:1,face:'old',robe:1,dye:0x2f4f74,under:0xe6dcc6,coat:0x5d7286,weapon:'sword',cape:0,skin:[.88,.72,.6]},
    // Townsfolk and soldiers of the wider world.
    {hat:'laurel',beard:'',robe:1,dye:0xe6dcc6,under:0xf4efe2,coat:0xa8382c,weapon:'scroll',cape:0,skin:[.95,.8,.69],metal:0x7a8a4a},
    {woman:1,hat:'diadem',robe:1,dye:0xb5573c,under:0xf2e8d6,coat:0xe4d2b0,weapon:'fan2',shawl:0xd9a35a,metal:0xb98a3c,skin:[.98,.84,.74]},
    {hat:'turban',beard:'full',robe:1,dye:0xe8dcc0,under:0xf4eee0,coat:0x2f5a7a,weapon:'scroll',cape:0,skin:[.68,.5,.39],plume:0xc8862c},
    {woman:1,hat:'diadem',robe:1,dye:0x2f7f8a,under:0xf0e4cc,coat:0xc8862c,weapon:'fan2',shawl:0xe0c690,metal:gold,skin:[.76,.57,.45]},
    {hat:'fur',beard:'short',robe:1,dye:0x7a5230,under:0xd8c9a8,coat:0x5a4a3a,weapon:'staff',cape:0,fur:0xb09a78,skin:[.86,.68,.56]},
    {woman:1,hat:'cloud',robe:1,dye:0x9a3a34,under:0xeadfc8,coat:0x5f6f58,weapon:'fan2',shawl:0xe4dcc8,skin:[.93,.76,.66]},
    {hat:'turban',beard:'slim',robe:1,dye:0xd8792c,under:0xf2e6cc,coat:0x3f7a5a,weapon:'scroll',cape:0,skin:[.55,.39,.3],plume:0xf0d080},
    {woman:1,hat:'cloud',robe:1,dye:0xc23a62,under:0xf4dfb4,coat:0xe8b23e,weapon:'fan2',shawl:0x2f8a6a,skin:[.62,.45,.35]},
    {hat:'plumes',beard:'',robe:1,dye:0xeadfc4,under:0xf2e8d2,coat:0xc05a2c,weapon:'staff',cape:0,metal:0x3f8a6a,skin:[.72,.51,.39]},
    {woman:1,hat:'diadem',robe:1,dye:0xc8402a,under:0xf2e8d2,coat:0x2f7f7a,weapon:'fan2',shawl:0xe8c23e,metal:0x3f8a6a,skin:[.76,.55,.43]},
    {hat:'turban',beard:'short',robe:1,dye:0xf0e8d6,under:0xfaf4e6,coat:0x9a4a2c,weapon:'staff',cape:0,skin:[.36,.25,.2],plume:0xd8a83e},
    {woman:1,hat:'diadem',robe:1,dye:0xe0a02c,under:0xf4e8cc,coat:0x3f6a4a,weapon:'fan2',shawl:0xc84a2a,metal:gold,skin:[.4,.28,.22]},
    {hat:'band',beard:'wild',robe:1,dye:0x4f6a44,under:0xd8cdb0,coat:0x6a4a30,weapon:'staff',cape:0,fur:0x7a6248,skin:[1,.87,.79]},
    {woman:1,hat:'tail',robe:1,dye:0x4a6a86,under:0xeadfc8,coat:0x8a5a3c,weapon:'fan2',shawl:0xc9b68a,skin:[1,.89,.82]},
    {hat:'helm',beard:'',armour:SCALE,plate:0x9aa0a6,dye:0xa8241c,under:0x7a1a16,weapon:'shield',cape:.8,hem:.62,metal:0xc09a4c,plume:0xc22a1e,skin:[.95,.8,.69]},
    {hat:'turban',beard:'full',armour:SCALE,plate:0xa8843a,dye:0x2f5a7a,under:0x33261c,weapon:'spear',cape:.7,hem:.5,metal:gold,plume:0xe8dcc0,skin:[.66,.48,.37]},
    {hat:'feather',beard:'',armour:LAMELLAR,plate:0x8a5a34,dye:0xb05a2c,under:0x4a2c1c,weapon:'spear',cape:0,hem:.6,metal:0xb98a3c,skin:[.7,.5,.39]},
    {hat:'helm',beard:'wild',armour:SCALE,plate:0x6a6e70,dye:0x3f5a44,under:0x2c2a20,weapon:'shield',cape:.8,hem:.52,metal:0x8a8f92,plume:0x5a4a34,fur:0x6a5238,skin:[1,.86,.78]}
  ],{get(t,k){if(t[k]!==undefined||typeof k!=='string'||!(+k>=1000))return t[k];return cast(+k,reinforcements[k-1000-firstNewOfficer])}})
  const heroes_={0:{gem:0x2f9f74,cord:0xd8b04a,panel:0x24603f},1:{cord:0xb3231c,panel:0x7c1f1a,mask:.058,gem:0x35b57f},2:{gilt:0xb98a4a,dark:0x1f1c1f,cord:0x6d2a86,panel:0x2c1f2e,gem:0xc8302a,mask:.060},3:{gilt:0xe0c98a,dark:0x5d7ea8,cord:0x2f62b0,panel:0xe8eef4,gem:0x3f8fd8,horns:1},4:{cord:0xa3281e,panel:0x6a2b18,gem:0xd89a2a},5:{gilt:0xe3cf97,dark:0x8a94a0,cord:0x3f7ac0,panel:0xdfe6ee,gem:0x4aa8e0,mask:.060},6:{cord:0x3f6f86,panel:0x2f5568,gem:0x4fc0a0},7:{cord:0xd8b04a,panel:0x7a1820,gem:0xe8b23a},8:{cord:0xd8a83e,panel:0x7a1c22,gem:0xe03a2a,mask:.056},9:{cord:0xd8b04a,panel:0x7c1f18,gem:0xe8a030},10:{gilt:0xd6a645,dark:0x241c33,cord:0x8a2f3a,panel:0x2c2046,gem:0xb04ae0,mask:.058},11:{cord:0x3a5f94,panel:0x27405f,gem:0x5aa0e0},12:{gilt:0xd2c08a,dark:0x23473d,cord:0x2f8a68,panel:0x1f5a46,gem:0x4fd0a0},13:{gilt:0xe0ad3e,dark:0x1d1418,cord:0x8f1420,panel:0x4a0f1c,gem:0xe0202a,mask:.064},14:{cord:0xc07a3a,panel:0x6a3018,gem:0xe09a3a},15:{gilt:0xbfae86,dark:0x26324a,cord:0x2f58a0,panel:0x22386a,gem:0x4a90e0},18:{gilt:0xc89a3a,dark:0x3a2a16,cord:0x9a3a1a,panel:0x7a4a12,gem:0xd84a2a},21:{gilt:0xe2b355,dark:0x4a1a22,cord:0xe0b04a,panel:0x8a1f2c,gem:0xf0c040,mask:.040,horns:1},26:{gilt:0xcfa04a,dark:0x2f1a1c,cord:0x7a2a34,panel:0x4a1a24,gem:0xd8402a,mask:.042,horns:1}}
  for(const [i,h] of Object.entries(heroes_)){suits[i].hero=h;suits[i].brow??=1.12}
  for(let i=0;i<suits.length;i++){const q=suits[i];if(q&&!q.hero&&!q.robe&&q.armour&&!q.woman){q.hero={gilt:0xc9a458,cord:0xb3231c,panel:new T.Color(q.dye).multiplyScalar(.45).getHex(),gem:0x35b57f,mask:.052,horns:1};q.brow??=1.12}}
  // Lord Guan: crimson face, gilt scales, and the green war-robe over one shoulder.
  Object.assign(suits[1],{armour:SCALE,plate:0x6a4c30,dye:0x18523a,under:0x23231f,halfrobe:1,skin:[.90,.60,.49],tall:1.07})
  // The first officers, set apart from one another.
  Object.assign(suits[0],{kit:0,halfrobe:1,robeDye:0x2f6b4a,weave:DRAGON,boss:1})
  Object.assign(suits[2],{kit:2,scarf:0x7a2a22});Object.assign(suits[3],{kit:1,scarf:0x9fb6cc,helm:1});Object.assign(suits[4],{kit:2,helm:0,boss:1});Object.assign(suits[5],{kit:0,helm:2})
  Object.assign(suits[7],{weave:DRAGON,coat:0x8e1f2b});Object.assign(suits[8],{kit:1,boss:1,scarf:0x8a2430});Object.assign(suits[9],{kit:2,helm:1});Object.assign(suits[10],{halfrobe:1,robeDye:0x34275c,weave:DRAGON,boss:1})
  Object.assign(suits[12],{kit:1,helm:3,boss:1,scarf:0x2f6a55});Object.assign(suits[13],{kit:2});Object.assign(suits[15],{kit:2,helm:3,boss:1});Object.assign(suits[18],{kit:1,scarf:0xc89a2e,boss:1})
  Object.assign(suits[6],{open:1,mantle:1,coat:0xc9c5b8,sashDye:0x35275c});Object.assign(heroes_[6],{panel:0x35603a,gem:0x3f9f6a});Object.assign(suits[11],{open:1,mantle:1,sashDye:0x2a2f4a});Object.assign(suits[14],{open:1,mantle:1,sashDye:0x5a1a20});
  heroes_[16]={gilt:0xb89a5a,dark:0x2c2620,cord:0x8a3a1e,panel:0x4a2a1a,gem:0xd8742a};heroes_[17]={gilt:0xc9a860,dark:0x3a1c18,cord:0xc0502a,panel:0x7a2a1a,gem:0xe8902a};for(const i of [16,17]){suits[i].brow??=1.12}
  Object.assign(suits[16],{kit:2,helm:2});Object.assign(suits[17],{kit:1,helm:3,boss:1})
  const own=(i,q)=>Object.assign(suits[i],q)
  own(0,{beard:'',hair:'wisp',sleek:1,vol:.013,skin:[1.0,.88,.80]});own(1,{skin:[.93,.55,.43]});own(2,{hat:'wild',hair:'spikes',vol:.018,skin:[.80,.60,.49]});own(3,{hat:'gem',hair:'curtain nape',vol:.004,skin:[1.03,.92,.85]});own(4,{skin:[.86,.70,.60]});own(5,{hat:'brow',hair:'fringe side long',part:-.3,skin:[1.05,.95,.88]})
  own(6,{hat:'crown',hair:'side nape',vol:.022,beard:'van',skin:[1.0,.91,.83]});own(7,{hair:'fringe long side',vol:.018,part:.45,skin:[1.06,.95,.88]});own(8,{beard:'stub',hair:'side',vol:.022,skin:[.95,.78,.67]});own(9,{hat:'brow',hair:'fringe tail',part:-.2,skin:[.90,.71,.59]});own(10,{beard:'van',hair:'side',vol:.026,skin:[.93,.81,.71]})
  own(12,{hat:'brow',hair:'fringe side',part:.1,skin:[.99,.86,.77]});own(13,{hat:'brow',quills:1,hair:'mane side',skin:[.88,.68,.56]});own(14,{hair:'fringe side',part:-.4,skin:[1.05,.94,.87]});own(15,{beard:'van',skin:[.86,.68,.57]});own(17,{beard:'stub',skin:[.84,.63,.51]})
  own(6,{hair:'wisp nape',sleek:1,vol:.013});own(8,{hair:'wisp',sleek:1,vol:.012});own(10,{hair:'wisp',sleek:1,vol:.015});own(7,{sleek:1,vol:.012});own(2,{brow:2})
  const HOUSE={위:[0x2f3f6e,0x3b2f63,0x1f4a6a,0x4a4f66,0x243a58],촉:[0x2a6b45,0x3f7a52,0x1f5a4c,0x5f7a3a,0x2f6a5f],오:[0x9c2a26,0xb0432a,0x7e1f2c,0xa85a2a,0x8a2f3a],원소:[0xa8842f,0x8f7a3a,0xb09a52],원술:[0x9a6a24,0xa8842f],동탁:[0x3a1a1c,0x4a1f16,0x2a2024],황건:[0xc08a26,0xb47a1e],공손찬:[0xb8bfc4,0x8fa0ae],서량:[0x8a6a3e,0x6a7a84,0xa08a5a],여포:[0x5a1420,0x3a2024],남만:[0x7a4a1e,0x8a3a1a],한:[0x6a2a4a,0x7a2430,0x54406a],유표:[0x4a6a6a,0x5a6a4a],유장:[0x7a6a3a,0x5a6a5a],한중:[0x5a4a7a],장수:[0x6a5a3a],재야:[0x6a6a5a,0x7a6a52]}
  const PERSON={
    사마의:{robe:1,hat:'guan',coat:0x2c2540,dye:0x4a3a6a,beard:'full',look:'lean',weave:DRAGON,panel:0x3a1f4a,gem:0xa05ad8,warp:{jaw:-.7,long:1,nose:.9,brow:.8,chin:.8,cheek:-.6}},
    곽가:{hair:'fringe side long',part:.2,skin:[1.06,.96,.90],robe:1,hat:'crown',coat:0x5f7fa6,dye:0x2f4a78,beard:'',look:'youth',mantle:0,panel:0x24406a,gem:0x6ab0f0},
    하후돈:{patch:1,hat:'crown',beard:'stub',hair:'spikes',vol:.024,skin:[.92,.74,.63],kit:2,dye:0x26375f,plate:0x2f3a52,look:'xiahou',scarf:0x5a1a20},하후연:{hat:'helm',helm:3,beard:'wild',kit:1,dye:0x3a5a86,look:'broad'},
    전위:{hat:'band',beard:'wild',body:'heavy',kit:1,dye:0x3a2a24,plate:0x3b3634,fur:0x3a2c22,look:'zhangfei',hair:'mane',skin:[.74,.54,.43],weapon:'halberd'},조인:{hat:'helm',helm:1,kit:2,beard:'full',plate:0x5a6472,dye:0x2a4a7a},
    서황:{hat:'helm',helm:2,kit:1,beard:'tash',look:'stern',dye:0x5a5f6a,plate:0x7a7f86},장합:{hat:'brow',hair:'long side',beard:'',skin:[1.04,.95,.90],kit:0,dye:0x4a2f6a,plate:0x6a5a80,look:'lean'},조비:{halfrobe:1,robeDye:0x2a2a5a,hat:'king',beard:'',hair:'side long',look:'zhouyu',skin:[1.05,.95,.90]},
    등애:{hat:'helm',helm:3,kit:2,beard:'full',dye:0x4a5a3a,plate:0x5a5a4a},방덕:{hat:'helm',helm:2,kit:2,beard:'full',plate:0x9aa0a4,dye:0x6a4a2a},문앙:{hat:'brow',hair:'fringe tail',look:'youth',kit:1,beard:'',plate:0xaab4bc,dye:0x8f2430},
    방통:{robe:1,hat:'guan',coat:0x5a4a2e,dye:0x6a5a3a,beard:'wild',look:'broad',skin:[.80,.62,.51],panel:0x3a2f1c,warp:{jaw:.9,long:-.8,nose:1,brow:1,chin:-.5,cheek:.9}},위연:{hat:'helm',helm:2,kit:2,beard:'full',dye:0x7a2a20,plate:0x4a2a24,skin:[.86,.60,.50],look:'stern'},
    관평:{hat:'cloth',kit:1,beard:'',halfrobe:1,dye:0x2f7a4f,look:'zhaoyun',skin:[.95,.80,.70]},관흥:{hat:'cloth',kit:2,beard:'',dye:0x1f6a47,look:'zhaoyun'},관색:{hat:'brow',hair:'fringe side long',part:-.3,beard:'',kit:1,dye:0x3f8a5a,scarf:0xd8c89a,look:'youth'},장포:{hat:'band',beard:'stub',hair:'mane',kit:2,dye:0x5a1f2a,look:'zhangfei'},
    주창:{hat:'band',beard:'wild',body:'heavy',kit:1,dye:0x4a4a2a,skin:[.70,.52,.43],weapon:'glaive',look:'broad'},서서:{robe:1,hat:'crown',beard:'tash',hair:'fringe side',coat:0x4f6a5a,dye:0x3a4a44,mantle:0,weapon:'sword',look:'liubei'},유선:{robe:1,hat:'king',beard:'',coat:0xb08a34,dye:0x8a5a24,weave:DRAGON,mantle:0,look:'dongzhuo',body:'heavy',warp:{jaw:1,long:-.6,nose:-.5,brow:-.8,chin:-.6,cheek:1}},
    엄안:{hat:'helm',helm:0,grey:1,face:'old',beard:'full',kit:2,dye:0x6a4a24},손견:{hat:'helm',helm:1,kit:2,beard:'stub',dye:0xa8241c,plate:0x9a4a2a,look:'sunquan',scarf:0x8a1a1a},감녕:{hat:'feather',beard:'',kit:1,dye:0xb05a22,plate:0x3a4a54,look:'xiahou',hair:'mane',skin:[.78,.57,.45],scarf:0xc8742a},
    여몽:{hat:'helm',helm:3,kit:2,beard:'tash',look:'stern',dye:0x3a6a7a,plate:0x4a5a5f},노숙:{robe:1,hat:'guan',beard:'full',coat:0x5a3a2a,dye:0x7a4a34,look:'broad',panel:0x6a1f1f},주태:{hat:'band',beard:'short',kit:2,dye:0x4a2a2a,body:'heavy',look:'stern'},황개:{hat:'helm',helm:0,grey:1,face:'old',beard:'full',kit:1,dye:0x8a3a1e},
    육항:{robe:1,hat:'crown',beard:'',coat:0xa04a34,dye:0x6a2a24,mantle:0,weapon:'sword',look:'zhouyu',hair:'fringe side'},장소:{robe:1,hat:'elder',grey:1,face:'old',beard:'full',coat:0x5a4a3a,dye:0x7a3a2a},원소:{halfrobe:1,robeDye:0xa8842f,hat:'king',beard:'van',hair:'slick',high:1,plate:0xb08a3a,look:'machao',boss:0},
    동탁:{hat:'king',beard:'wild',body:'heavy',fur:0x2f2420,kit:2,dye:0x3a1418,plate:0x2a2426,look:'dongzhuo',hair:'nape',sleek:1,vol:.010,high:1,skin:[.90,.70,.58],tall:1.05},공손찬:{hat:'helm',helm:1,kit:1,plate:0xc8ced2,dye:0xc4ccd2,beard:'tash',look:'machao',plume:0xf0f0ea},장각:{robe:1,hat:'band',beard:'full',coat:0xb8862a,dye:0x8a6420,weapon:'staff',mantle:1,panel:0x7a4a14,look:'lean'},장보:{robe:1,hat:'band',beard:'wild',coat:0x9a7a2a,dye:0x6a4a1a,weapon:'staff',mantle:0},장량:{hat:'band',beard:'wild',kit:1,dye:0xb8862a},
    마등:{hat:'lion',helm:2,kit:2,beard:'full',fur:0xb8a68a,plate:0xa8a8a0,dye:0x7a5a34},고순:{hat:'helm',helm:3,kit:2,beard:'stub',look:'xiahou',dye:0x3a1a20,plate:0x3f3a40},안량:{hat:'helm',helm:2,kit:2,beard:'full',dye:0x8a5a1a,plate:0x9a7a34,look:'stern'},문추:{hat:'helm',helm:2,kit:1,beard:'wild',dye:0x5a4a2a,plate:0x5a5a5a,look:'broad'},
    진궁:{robe:1,hat:'guan',beard:'slim',coat:0x3a3a40,dye:0x5a2a2a,panel:0x4a1a20,look:'lean'},맹획:{hat:'plumes',beard:'full',body:'heavy',kit:1,dye:0x8a4a1a,plate:0x6a4a2a,fur:0xa8742e,skin:[.70,.52,.42],look:'broad',tall:1.05,metal:gold},올돌골:{hat:'plumes',beard:'wild',body:'heavy',kit:2,dye:0x4a5a2a,plate:0x7a5a2a,fur:0x6a4a24,skin:[.62,.46,.37],look:'zhangfei',tall:1.12,metal:gold},
    화웅:{hat:'helm',helm:2,kit:2,body:'heavy',beard:'full',dye:0x3a1a16,plate:0x4a2a24,look:'stern'},화타:{robe:1,hat:'elder',grey:1,face:'old',beard:'full',coat:0x9a9684,dye:0x5a6a52,mantle:0},사마휘:{robe:1,hat:'elder',grey:1,face:'old',beard:'full',coat:0xb4b0a0,dye:0x6a7a7a,mantle:0},
    장소_:{},제갈근:{robe:1,hat:'guan',beard:'full',coat:0x6a7a6a,dye:0x8a3a2a,warp:{jaw:-.4,long:1.5,nose:.5,brow:0,chin:.8,cheek:-.6}},마량:{robe:1,hat:'crown',beard:'slim',coat:0xa8b0a0,dye:0x4a7a5a,mantle:0,panel:0x2f5a3a,whiteBrow:1},손상향:{dye:0xc0303a,plate:0xa0353a,kit:1,boss:1,scarf:0xe0b04a},여령기:{hat:'pheasant',dye:0x6a1a2a,plate:0x3a2a34,kit:1,boss:1,plume:0xb8242a},축융부인:{dye:0xb84a1e,plate:0x8a5a24,kit:1,boss:1},왕이:{dye:0x3a4a7a,plate:0x5a6a86,kit:2,boss:1},관은병:{dye:0x2f7a4f,plate:0x5a8a6a,kit:1,boss:1,fur:0}
  }
  const cast=(key,row)=>{
    const [name,role,side,force,,base]=row,b=suits[base],given=PERSON[name]||{},pal=HOUSE[side]||HOUSE.한;let n=17;for(const c of name+side)n=(n*37+c.charCodeAt(0))%99991;const r=()=>(n=(n*4817+1237)%99991)/99991,pick=a=>a[floor(r()*a.length)],swing=()=>r()*2-1;r();r()
    const dye=new T.Color(pick(pal)).offsetHSL(swing()*.015,swing()*.06,swing()*.035).getHex(),deep=new T.Color(dye).multiplyScalar(.42).getHex(),scholar=role==='책사',lordly=role==='군주',o={...b,halfrobe:0,weave:0,robeDye:0,patch:0,scarf:0,hero:null}
    o.warp={jaw:swing(),long:swing(),nose:swing(),brow:swing(),chin:swing(),cheek:swing()}
    if(!b.woman){
      const robe=given.robe??(scholar||lordly&&r()<.4)
      if(robe){Object.assign(o,{robe:1,armour:0,fur:0,hat:pick(scholar?['guan','guan','crown','elder']:['king','crown']),coat:dye,dye:new T.Color(dye).offsetHSL(.04,0,-.05).getHex(),under:pick([0xe6e0d0,0xd8d2c2,0xe9dfca]),weapon:b.robe?b.weapon:'scroll',cape:lordly?.9:0,mantle:r()<.45?1:0,weave:pick([0,0,DRAGON,SILK]),body:0,vest:0})}
      else Object.assign(o,{robe:0,coat:0,armour:pick([LAMELLAR,SCALE]),plate:new T.Color(dye).lerp(new T.Color(pick([0x8a8f94,0x7a5a34,0x4a4644,0xa08040])),.55).getHex(),dye,under:deep,hat:lordly?pick(['king','crown']):pick(['helm','helm','helm','lion','band','crown','brow','brow']),helm:floor(r()*4),kit:floor(r()*3),boss:r()<.55?1:0,scarf:r()<.45?new T.Color(dye).offsetHSL(.04,.05,.10).getHex():0,metal:pick([steel,0x8f9a94,0xa98445,0x7d8794,0x9c8048]),plume:pick([0xa8322a,0xe6e1d6,0x3f5a8a,0x2a2422,dye]),hem:.42,cape:pick([.8,1,1]),fur:r()<.14?pick([0x5a4632,0x8a7a64,0x3a302a]):0,halfrobe:r()<.18?1:0,robeDye:dye,weave:pick([DRAGON,SILK]),weapon:b.robe?'spear':b.weapon,body:r()<.18?'heavy':0})
      o.beard=pick(['short','tash','slim','full','full','wild','','','van','stub','stub']);o.hair=o.robe?pick(['side','side','fringe side','slick','']):pick(['slick','fringe side','mane','fringe tail','slick']);o.part=swing()*.5;o.grey=0;o.face=0;if(o.hat==='crown'){o.sleek=1;o.vol=.013;if(o.hair==='side')o.hair='wisp'}o.look=pick(['liubei','zhaoyun','machao','youth','broad','caocao','lean','stern','xiahou','sunquan','zhouyu','dongzhuo','lean','stern']);const t=.90+.12*r();o.skin=[t,t*(.86+.10*r()),t*(.78+.12*r())];o.tall=.97+.07*r()
      if(scholar&&['wild','stub'].includes(o.beard))o.beard='slim'
    }else{o.dye=dye;if(b.robe){const h=new T.Color(dye);const L={h:0,s:0,l:0};h.getHSL(L);const tint=(dh,s_,l_)=>new T.Color().setHSL((L.h+dh+1)%1,s_,l_).getHex();o.coat=pick([()=>tint(.02,.46,.33),()=>tint(-.03,.42,.28),()=>tint(.05,.36,.42),()=>new T.Color(dye).getHex()])();o.dye=tint(pick([.08,-.09,.45,.02]),.40,.24);o.shawl=tint(pick([.1,.5,-.1]),.46,.20);o.hat=pick(['cloud','cloud','tail','diadem']);o.metal=gold;o.trim=tint(0,.45,.17);o.weave=pick([SILK,SILK,DRAGON,LINEN]);o.warp.jaw*=.6}else{o.under=deep;o.fur=0}o.look=pick(LADIES);o.warp.jaw*=.4;o.warp.nose*=.4;o.warp.brow=0;o.warp.chin*=.4}
    Object.assign(o,given);if(given.warp)o.warp=given.warp;if(o.robe)o.halfrobe=0;if(b.woman&&o.kit===1)o.kit=2
    const main=o.robe?o.coat:o.dye;o.hero={gilt:pick([0xd9a441,0xc89a4a,0xe0c98a,0xb98a4a]),dark:new T.Color(o.plate||deep).multiplyScalar(.55).getHex(),cord:pick([0xb3231c,0xd8b04a,0x3f7ac0,0x7a2a34,0xd8c9a0]),panel:given.panel||new T.Color(main).multiplyScalar(o.woman?.7:.45).getHex(),gem:given.gem||pick([0x35b57f,0xe03a2a,0x3f8fd8,0xe8a030,0xb04ae0]),mask:o.woman?.040:pick([.050,.056,.060]),horns:pick([1,2,2]),sash:deep}
    if(b.woman&&b.robe)o.hero=null
    else if(o.robe&&scholar&&!o.vest&&(o.hat==='guan'||r()<.35)){o.open=1;if(given.mantle===undefined)o.mantle=1;o.sashDye=pick([0x35275c,0x4a1a22,0x1f3a4a,0x3a3a24]);o.innerDye=pick([0x24232b,0x2b2420,0x1f2a2a])}
    return suits[key]=o
  }
  const legBone=s=>s>0?[B.legL,B.shinL,B.footL]:[B.legR,B.shinR,B.footR]
  const armBone=s=>s>0?[B.armL,B.elbowL]:[B.armR,B.elbowR]

  // Everything between ankle and hip is stretched; all above rides up with it.
  const LONG=mounted=>mounted?1.05:1.135,ANKLE=.072,HEAD=.885
  const hipOf=id=>joints[suits[id].woman?'woman':suits[id].body||'man']['upperleg01.L'][1]
  const taller=(y,hip,k)=>y<ANKLE?y:y<hip?ANKLE+(y-ANKLE)*k:y+(hip-ANKLE)*(k-1)
  function dress(id,mounted,plain){
    const g=tailor(id,mounted,plain),A=g.attributes,p=A.position,b=A.skinIndex,w=A.skinWeight,hip=hipOf(id),k=LONG(mounted),up=(hip-ANKLE)*(k-1),horse=new Set(['horse','mane','tail','thFL','knFL','thFR','knFR','thBL','knBL','thBR','knBR'].map(n=>B[n])),arms=new Set([B.armL,B.armR,B.elbowL,B.elbowR])
    const slim=suits[id].woman?.03:suits[id].body==='heavy'?.105:.085
    const J=joints[suits[id].woman?'woman':suits[id].body||'man'],N=A.normal,fist=[J['lowerarm01.L'][0]-.022,J['wrist.L'][1]-.088,J['lowerarm01.L'][2]+.022]
    // Trousers stay well inside a lady's gown.
    if(suits[id].woman&&suits[id].robe)for(let i=0;i<p.count;i++){const b0=b.getX(i);if(A.uvl.getZ(i)===6&&[B.legL,B.legR,B.shinL,B.shinR].includes(b0)&&p.getY(i)>.35){const c=(b0===B.legL||b0===B.shinL?1:-1)*.085;p.setX(i,c+(p.getX(i)-c)*.72);p.setZ(i,p.getZ(i)*.72)}}
    // The thumb closes over the shaft instead of pointing past it.
    for(let i=0;i<p.count;i++){
      if(A.uvl.getZ(i)!==HAND)continue
      const s=p.getX(i)>0?1:-1,x=s*p.getX(i)-fist[0],y=p.getY(i)-fist[1],z=p.getZ(i)-fist[2];if(x>-.011||y<.008||z<.008)continue
      const R=.032,d=-.011-x,turn=d/R,h=atan2(.030,-.011)+turn,q=R+y-.030,nx=s*N.getX(i),ny=N.getY(i),c=cos(turn),k=sin(turn)
      p.setX(i,s*(fist[0]+q*cos(h)));p.setY(i,fist[1]+q*sin(h));N.setX(i,s*(nx*c-ny*k));N.setY(i,nx*k+ny*c)
    }
    for(let i=0;i<p.count;i++){
      let beast=0,gear=0,arm=0,cape=0;for(let e=0;e<4;e++){const q=b.getComponent(i,e),v=w.getComponent(i,e);if(horse.has(q))beast+=v;else if(q===B.gear)gear+=v;else if(arms.has(q))arm+=v;else if(q===B.cape)cape+=v}
      if(beast>.5)continue
      const y=p.getY(i);if(gear>.5){p.setY(i,y+up);continue}
      if(cape<.5){const t=1-slim*(1-min(1,arm*1.6))*ease(.25,.62,y)*(1-ease(1.08,1.30,y));p.setX(i,p.getX(i)*t);p.setZ(i,p.getZ(i)*t)}
      else for(let e=0;e<4;e++)if(b.getComponent(i,e)===B.cape){
        // Hand the hanging cloth on from one length to the next.
        const v=w.getComponent(i,e),low=ease(1.10,.86,y),end=ease(.72,.48,y),part=low<1?[[B.cape,1-low],[B.capeB,low]]:[[B.capeB,1-end],[B.capeC,end]];let free=-1;for(let q=0;q<4;q++)if(q!==e&&w.getComponent(i,q)<=0)free=q
        if(free<0){const o=part[0][1]>.5?part[0]:part[1];b.setComponent(i,e,o[0])}else{b.setComponent(i,e,part[0][0]);w.setComponent(i,e,v*part[0][1]);b.setComponent(i,free,part[1][0]);w.setComponent(i,free,v*part[1][1])}
        break
      }
      if(y<.13&&!mounted){const z=p.getZ(i),x=p.getX(i),c=x>0?.115:-.115;p.setZ(i,z>.02?.02+(z-.02)*.84:z);p.setX(i,c+(x-c)*.9)}
      p.setY(i,taller(y,hip,k))
    }
    // Split the one-piece trunk and forearms over the new joints.
    const Ey=J['lowerarm01.L'][1],Wy=J['wrist.L'][1],robe=!!suits[id].robe
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)-up,m={};let had=0
      for(let e=0;e<4;e++){const q=b.getComponent(i,e),v=w.getComponent(i,e);if(v>0)m[q]=(m[q]||0)+v}
      if(m[B.body]){const t=ease(1.30,1.01,y);if(t>0){const v=m[B.body];m[B.spine]=v*t;m[B.body]=v*(1-t);had=1}}
      for(const [E,F,H] of [[B.elbowL,B.foreL,B.handL],[B.elbowR,B.foreR,B.handR]])if(m[E]){
        const h=A.uvl.getZ(i)===HAND?ease(Wy+.03,Wy-.012,y):robe?0:ease(Wy+.004,Wy-.03,y),f=robe&&A.uvl.getZ(i)!==HAND?0:ease(Ey-.03,Ey-.15,y)*(1-h),v=m[E];m[E]=v*(1-h-f);m[F]=v*f;m[H]=v*h;had=1}
      if(!had)continue
      const l=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=l.reduce((a,q)=>a+q[1],0)
      for(let e=0;e<4;e++){b.setComponent(i,e,l[e]?+l[e][0]:0);w.setComponent(i,e,l[e]?l[e][1]/sum:0)}
    }
    return g
  }
  function tailor(id,mounted,plain){
    const o=plain?{...suits[id],hero:null,halfrobe:0,scarf:0,cape:0,under:0xbdb4a2}:suits[id],w=wardrobe(),{surface,scan,tube,ball,lathe}=w
    const body=o.woman?'woman':o.body||'man',face=looks(id,o),kind=face.shape,frame=o.woman?'woman':'man'
    const J=joints[body],skin={layer:face.skin,tone:(o.skin||[.98,.96,.94]).map(x=>x*.95),rough:.54,metal:face.brow+4*(!o.beard?0:['full','wild','long','stub'].includes(o.beard)?2:1)+16*(o.grey?1:0)}
    const trimmed=o.metal||gold
    if(o.hero&&!o.vivid){const v=h=>{const c=new T.Color(h),q={};c.getHSL(q);if(q.h>.018&&q.h<.108&&q.s>.18&&q.s<.75&&q.l<.45)q.h=.004;return c.setHSL(q.h,min(1,q.s*1.22),min(.62,q.l*1.06)).getHex()};o.dye=v(o.dye);if(o.plate!==undefined)o.plate=v(o.plate);if(o.coat!==undefined){const c=new T.Color(o.coat),q={};c.getHSL(q);o.coat=c.setHSL(q.h,min(1,q.s*1.7+.06),min(.5,q.l*1.05)).getHex()}o.vivid=1}
    const smooth_=(a,y)=>{let t=0;for(let k=-3;k<=3;k++)t+=girth(body,a+k*.05,y+k*.022)+girth(body,a-k*.05,y+k*.022);const r=max(t/14,girth(body,a,y)-.012)+.007,k=ease(1.24,1.36,y);return mix(r,min(r,.172/max(.35,abs(sin(a)))),k)},on=(a,y,off=0)=>{const r=(o.robe&&!o.woman?smooth_(a,y):girth(body,a,y))+off;return [r*sin(a),y,r*cos(a)]}
    const cloth=(dye,layer=WOOL,rough=.86)=>({layer,dye,rough}),plate=(dye,layer,rough=.42,metal=.72)=>({layer,dye,rough,metal})
    const rich=(h,k=1)=>{const c=new T.Color(h),q={};c.getHSL(q);return c.setHSL(q.h,min(1,q.s*1.30+.05*(q.s>.08)),q.l*k).getHex()},WAR=!!o.hero&&!o.robe
    const silk=cloth(o.dye,SILK,.62),wool=cloth(o.dye),under=cloth(o.under),leather={layer:LEATHER,dye:hide,rough:.6}
    const armour=plate(o.plate,o.armour||LAMELLAR,.46,.55),metal=plate(trimmed,IRON,.34,.9),cast=plate(trimmed,CAST,.36,.85),braid={layer:TRIM,dye:o.hero?0xd2a552:o.under,rough:.5}
    const hairDye=o.grey?0xa39a8c:0x1d1715,hair={layer:HAIR,dye:hairDye,rough:.46},strands={layer:STRAND,dye:hairDye,rough:.5}
    // Cloth below the belt is carried by both thighs, then the shins.
    const swing=mounted?.93:o.hero&&!o.robe?.86:.66
    const fall=q=>{
      const t=ease(.93,.62,q[1])*swing,s=ease(-.11,.11,q[0]),k=ease(.55,.2,q[1])*.3
      return [[B.person,1-t],[B.legL,t*s*(1-k)],[B.legR,t*(1-s)*(1-k)],[s>.5?B.shinL:B.shinR,t*k]]
    }
    const hung=q=>{if(mounted)return fall(q);const t=ease(.95,.60,q[1])*.62,s=.5+clamp(q[0]*1.1,-.12,.12);return [[B.person,1-t],[B.legL,t*s],[B.legR,t*(1-s)]]}
    const sleeve=(s,elbowY)=>q=>{const [a,e]=armBone(s),t=ease(elbowY+.06,elbowY-.06,q[1]),c=ease(1.33,1.42,q[1])*.45;return [[a,(1-t)*(1-c)],[e,t],[B.body,(1-t)*c]]}

    // Tunic and trousers. The arms wrap a seam on the inside of each limb.
    const limb=q=>{
      const s=q[0]>0?1:-1
      if(q[1]<.9)return [atan2(s*(q[0]-s*.155),q[2]-.005)*.19+.5,-q[1]/.42]
      if(abs(q[0])>.148&&q[1]<1.37)return [atan2(s*(q[0]-s*J['lowerarm01.L'][0]),q[2])*.15+.3,-q[1]/.42]
      return [atan2(q[0],q[2])*.36,-q[1]/.42]
    }
    const outer=o.robe?(o.coat?cloth(o.coat,o.woman?SILK:LINEN,.72):silk):plain?under:wool,boot={layer:LEATHER,dye:o.robe?0x2a211c:plain?0x7d6a50:0x3b2a20,rough:.55}
    const bootTop=o.robe?.12:.36
    scan('tunic',body,q=>q[1]<bootTop?boot:q[1]<.93?under:outer,null,{relax:o.woman?4:7,uv:limb,swell:(q)=>{
      const arm=abs(q[0])>.15&&q[1]<1.33&&q[1]>.8
      if(q[1]<.09)return .004
      if(q[1]<bootTop)return .012
      if(q[1]<.9)return .024+.007*noise(q[1]*38,q[0]*14,q[2]*17)+(WAR&&!mounted?.030:.018)*ease(.33,.44,q[1])*ease(.64,.47,q[1])
      if(arm&&o.robe)return .001;if(arm&&WAR&&q[1]<1.0)return -.002;if(arm)return .006+.007*ease(.86,.93,q[1])+.009*noise(q[1]*44+q[2]*16,q[2]*20)*ease(.86,.98,q[1])+.01*ease(1.02,1.1,q[1])*ease(1.2,1.12,q[1])
      return .012
    },keep:q=>q[1]<1.468&&q[1]>.085,shade:q=>q[1]<.9?.72+.28*ease(.88,.5,q[1]):1-.35*ease(.17,.12,abs(q[0]))*ease(1.36,1.28,q[1])*ease(.9,1,q[1])})
    // Soles, turned-over boot tops and their straps.
    for(const s of [-1,1]){
      const [,shin,foot]=legBone(s),fx=J['foot.L'][0]*s
      if(!o.robe){
        lathe([s*.168,0,-.012],[[.385,.071,.073],[.37,.079,.081],[.335,.076,.079],[.325,.068,.071]],{...boot,dye:0x57402d},shin,{cols:16,tile:[3,.3]})
        for(const y of [.12,.215])lathe([s*(.183-(y-.12)*.05),0,-.012],[[y+.012,.05+(y-.12)*.13,.056+(y-.12)*.13],[y-.012,.05+(y-.12)*.13,.056+(y-.12)*.13]],{layer:LEATHER,dye:0x211812,rough:.5},shin,{cols:14,tile:[3,.2]})
      }
      // Lasted boots with an upturned toe over a stitched sole.
      const last=(u,v,sole)=>{
        const t=v,z=mix(-.075,.2,t),half=.0405+.012*sin(clamp((t-.2)/.8)*PI)-.03*ease(.82,1,t)-.022*ease(.12,0,t),high=mix(.12,.05,ease(.18,.62,t))-.02*ease(.7,1,t),a=u*TAU
        const base=.016*ease(.78,1,t)
        if(sole)return [fx+s*.03*t+half*1.13*sin(a),base+max(-.001,.0125*cos(a)+.006),z*1.03]
        return [fx+s*.03*t+half*sin(a)*(cos(a)>0?1-.32*cos(a)*ease(.6,.1,t):1),base+.008+max(0,high*(cos(a)*.5+.5)**.8),z]
      }
      surface(16,14,(u,v)=>last(u,v),boot,foot,{closed:true,tile:[1,1],flip:true})
      surface(12,12,(u,v)=>last(u,v,true),{layer:LEATHER,dye:0x15100d,rough:.75},foot,{closed:true,flip:true})
    }

    // Bare head and hands with the scanned skin.
    const facelift=o.body==='heavy'?1.035:1
    const Wp=o.warp,bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2)),headMove=q=>{let [x,y,z]=q;if(Wp){
      const lo=ease(1.600,1.545,y)*ease(1.455,1.505,y),mid=bell(x,0,.014)
      z+=Wp.nose*.0075*mid*bell(y,1.574,.016)+Wp.brow*.0032*bell(x,0,.040)*bell(y,1.632,.012)+Wp.chin*.006*bell(x,0,.024)*bell(y,1.506,.014)
      x*=1+Wp.jaw*.115*lo+Wp.cheek*.045*bell(y,1.572,.020);y-=Wp.long*.0085*ease(1.600,1.540,y)*ease(1.445,1.500,y)}
      return [x*facelift,1.5+(y-1.5)*facelift,z]}
    const covered=['helm','cone','lion','pheasant'].includes(o.hat)
    scan('head',kind,skin,B.neck,{move:headMove,fine:!plain,keep:covered?q=>q[1]<1.652:null,shade:q=>1-.10*ease(1.515,1.485,q[1])-.3*ease(1.49,1.44,q[1])})
    surface(28,8,(u,v)=>{
      const a=u*TAU,y=mix(1.55,1.425,v),q=on(a,min(1.485,y),-.004),k=(y>1.485?1-(y-1.485)*(o.body==='heavy'?6.5:5.5):1)*(faceData.on[kind]?mix(.80,1,ease(1.475,1.44,y)):1)
      return [q[0]*k,y,q[2]*k+(y>1.485?(y-1.485)*.12:0)]
    },{...skin,metal:face.brow},q=>{const t=ease(1.45,1.53,q[1]);return [[B.neck,t],[B.body,1-t]]},{closed:true,uv:(u,v)=>[.5+.14*sin(u*TAU),.765+.02*v],shade:(u,v)=>.97-.09*ease(.45,1,v)})
    const hands={layer:HAND,tone:WAR&&id%3!==1?[.20,.125,.085]:o.skin?o.skin.map(x=>x*.96):o.woman?[1.05,1.03,1.02]:[.95,.9,.86],rough:.6}
    for(const s of [1,-1])scan('hand',frame,hands,armBone(s)[1],{mirror:s<0,move:q=>[q[0]+s*(J['wrist.L'][0]-joints[frame]['wrist.L'][0]),q[1]+J['wrist.L'][1]-joints[frame]['wrist.L'][1],q[2]]})
    const E=faceData.eye[kind],R=E[3],white={layer:26,tone:o.woman?[.80,.76,.73]:[.60,.55,.51],rough:.12}
    scan('lash',kind,{layer:27,tone:[.03,.02,.018],rough:.8},B.neck,{move:headMove});scan('lash',kind,{layer:27,tone:[.03,.02,.018],rough:.8},B.neck,{move:headMove,mirror:true})
    let browMid=0;{const p=points('brow0',kind);for(let i=1;i<p.length;i+=3)browMid+=p[i];browMid/=p.length/3}
    if(o.woman&&!faceData.on[kind]&&(!plain||o.hero))scan('brow0',kind,{layer:27,tone:o.grey?[.42,.39,.35]:o.woman?[.055,.036,.028]:[.030,.022,.018],rough:.85},B.neck,{move:o.woman?q=>headMove([q[0]*.985,E[1]+.0205+(q[1]-E[1]-.0185)*.72,q[2]+.0004]):q=>{const x=q[0]>0?q[0]:-q[0],dy=(q[1]-browMid)*.80-.0026*ease(.036,.012,x)+.0012*ease(.030,.050,x);return headMove([q[0]*1.02,q[1]+dy,q[2]+.0011+.0010*ease(.05,.02,x)+max(0,dy)*.35])},swell:()=>.0011})
    for(const s of [1,-1]){
      const eyeAt=headMove([s*E[0],E[1],E[2]-.0004])
      ball(eyeAt,R*.985,white,B.neck,{cols:28,rows:20,shade:(u,v)=>1-.72*ease(.02,.55,cos(v*PI)),uv:(u,v,q)=>[.2525+(q[0]-eyeAt[0])/R*.235,.2525-(q[1]-eyeAt[1])/R*.235]})
    }

    // Beard: rendered locks, strand by strand, rooted along the jaw.
    const grown=o.grey?[.36,.335,.30]:o.beard==='long'?[.0080,.0074,.0074]:[.0125,.0098,.0084],locks={layer:28,tone:grown,rough:.86}
    const lock=(root,mid,tip,width,first,many,seed,lean=0,steps=8,taper=.25)=>{
      const a=new T.Vector3(...root),b=new T.Vector3(...mid),c=new T.Vector3(...tip),n=first+floor(abs(noise(seed*3.1,seed*1.7))*97)%many,across=new T.Vector3(1,0,0).applyAxisAngle(new T.Vector3(0,1,0),lean),turn=noise(seed,4)>0?1:-1
      surface(2,steps,(u,v)=>{const p=a.clone().multiplyScalar((1-v)**2).addScaledVector(b,2*v*(1-v)).addScaledVector(c,v*v),q=(u-.5)*width*(1-taper*v);return [p.x+across.x*q,p.y,p.z+across.z*q-abs(u-.5)*width*.30]},locks,B.neck,{uv:(u,v)=>[(n+.5+(u-.5)*.94*turn)/8,.006+v*.985],shade:(u,v)=>(.45+.72*v)*(.62+.75*abs(noise(seed*2.3,7)))})
    }
    const mouth=E[4]
    function tress(root,mid,tip,width,layerDye=strands,steps=7,lean=0){
      if(layerDye===strands)return lock(root,mid,tip,width<.012?.0155:width*1.35,0,4,root[0]*173+tip[0]*61+tip[1]*37,lean,steps,.2)
      const a=new T.Vector3(...root),b=new T.Vector3(...mid),c=new T.Vector3(...tip),u0=noise(root[0]*90,tip[1]*50)*.5+.5
      const across=new T.Vector3(1,0,0).applyAxisAngle(new T.Vector3(0,1,0),lean)
      surface(2,steps,(u,v)=>{
        const p=a.clone().multiplyScalar((1-v)**2).addScaledVector(b,2*v*(1-v)).addScaledVector(c,v*v),q=(u-.5)*width*(1-.72*v*v)*min(1,.12+v*4.5)
        return [p.x+across.x*q,p.y,p.z+across.z*q-abs(u-.5)*width*.35]
      },layerDye,B.neck,{uv:(u,v)=>[u0+u*width*6,v*.985],shade:(u,v)=>.72+.5*v})
    }
    // Skin of the jaw at an angle around the head.
    const faceP=o.beard?points('head',kind):null,jaw=(a,y)=>{let s=0,w=0;for(let i=0;i<faceP.length;i+=3){const dy=faceP[i+1]-y;if(abs(dy)>.012)continue;const x=faceP[i],z=faceP[i+2]-.031,da=atan2(x,z)-a;if(abs(da)>.2)continue;const r=hypot(x,z);if(r<.045)continue;const g=1/(dy*dy*4e4+da*da*160+.05)**2;s+=g*r;w+=g}const r=w?s/w:.08;return [r*sin(a),y,.031+r*cos(a)]}
    if(o.beard){
      const long={slim:.095,short:.05,full:.17,wild:.12,long:.33,tash:0,van:.072,stub:.026}[o.beard],wide=['full','wild','long','stub'].includes(o.beard),wild=o.beard==='wild',curl=o.beard==='van'||o.curl
      const put=headMove,fz=(x,y)=>faceZ(kind,clamp(x,-.07,.07),max(1.47,y))
      for(const s of [-1,1])for(let k=0;k<(wide?13:10);k++){
        // Each lock leaves the lip and falls past the corner of the mouth.
        const t=k/(wide?12:9),x=s*(.0015+t*.021),y=mouth+(o.beard==='van'?.0045:.0062)-t*.0025-10*x*x*.6+(k%3)*.0011,drop=o.beard==='long'?.020+.075*t:wild?.006:o.beard==='slim'?.017:o.beard==='short'?.010:.024,end=.033+t*(o.beard==='long'?.016:.007)+(wild?.016:0)+.002*noise(k,s)
        lock(put([x,y,fz(x,y)+.0006]),put([mix(x,s*end,.55),y-.001+(wild?.004:0),fz(mix(x,s*end,.55),y)+.0062]),put([s*end,mouth-(curl?-.012*t:o.beard==='tash'?.004:o.beard==='stub'?.009:drop)*(.55+.45*t)-.003*noise(s*3,k),fz(s*end,mouth-.015)+.0058]),wide?.0078:.0040,4,2,k*3.7+s*11,s*.6,7,.35)
      }
      if(!(o.beard==='long'&&o.hero)&&o.beard!=='tash'){
        const rows=wide?5:4,across=wide?23:9
        for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
          const f=(i/(across-1)-.5)*2+(j%2)*.04+.03*noise(i,j*7),a=abs(f),y0=mouth-(wide?.0215:.0190)-(1-f*f)*.004-j*.0042+(wide?a**1.7*(.056+j*.002):0),q=wide?jaw(f*1.38,y0):[f*.0125*(1-j*.03),y0,0],x=q[0],y=y0
          const z=wide?q[2]:fz(x,y),l=long*(1-(wide?.80*ease(.30,.95,a):.35*f*f))*(1-.09*j)*(1+.13*noise(i*3,j*5)),pull=mix(wild?1.32:o.beard==='stub'?1.0:o.beard==='van'?.12:wide?.62:.45,wild?1.12:.96,ease(.5,.95,a))
          lock(put([x,y,z+.0008]),put([x*(wild?1.2:1.06),y-l*.38,z+(wild?.026:.018)*(1-.5*a)-j*.003]),put([x*pull+.004*noise(i,j),y-l,z+(wild?.026:.006)-j*.004+.008*noise(j,i)]),wide?.027:.0125,0,4,i*1.3+j*7.1,f*.9)
        }
      }
    }

    const size=facelift,ring=(a,y,off)=>{const y0=1.5+(y-1.5)/size,r=skull(kind,a,y0)*size+off;return [r*sin(a),y,.031*size+r*cos(a)]}
    if(o.patch){const e=headMove([E[0],E[1],0]),hide_={layer:LEATHER,dye:0x1c1512,rough:.45};surface(12,8,(u,v)=>{const a=u*TAU,r=1-v,x=e[0]+.0215*r*sin(a),y=e[1]+.0005+.0165*r*cos(a);return [x,y,max(faceZ(kind,x,y),E[2]+R*.80)+.0035+.0035*sqrt(1-r*r)]},hide_,B.neck,{closed:true,tile:[.5,.5],flip:true});tube(Array.from({length:41},(_,i)=>{const a=i/40*TAU;let d=a-.42;if(d>PI)d-=TAU;const y=d<0?mix(mix(1.613,1.668,ease(0,.95,-d)),1.600,ease(1.5,3.0,-d)):mix(1.613,1.600,ease(0,1.5,d));return ring(a,y,.0022+.0085*ease(1.0,1.5,abs(d)))}),.0034,hide_,B.neck,{sides:5,steps:70})}
    const headband=(look,y0,y1,off,tile=[6,1],dip=.02,thick=.003)=>surface(44,3,(u,v)=>{const a=u*TAU,y=mix(y1,y0,v)-dip*(1-cos(a))*.5;return ring(a,y,off+thick*sin(v*PI))},look,B.neck,{closed:true,tile})
    // Hair is combed towards the knot over the scalp itself.
    const crownAt=[0,1.727,.004],pole=new T.Vector3(0,.95,-.31).normalize(),middle=new T.Vector3(0,1.625,.035)
    const combed=q=>{const d=new T.Vector3(...q).sub(middle).normalize(),a=acos(clamp(d.dot(pole),-1,1));return [atan2(d.x,d.z+pole.z*-.3)*1.3+4,a*.8]}
    const bald=['helm','cone','lion','pheasant'].includes(o.hat)
    const hairline=a=>{const c=cos(a);return c>0?mix(1.606,1.682,ease(-.02,.74,c))+(o.grey||o.high?.004:0)+.0125*Math.exp(-(((abs(a)-.60)/.26)**2))-.0165*Math.exp(-((abs(a)/.27)**1.5)):mix(1.622,1.535,ease(0,.8,-c))}
    const vol=o.vol??(bald||plain||o.hat==='guan'||o.hat==='cloth'?0:o.woman?.014:o.hat==='brow'?.006:.018),puff=a=>vol*(o.sleek?.42+.58*max(0,cos(a))-.42*max(0,-cos(a)):.60+.40*max(0,cos(a)))
    const cap=(look,size,extra={})=>scan('scalp',kind,look,B.neck,{relax:3,uv:combed,move:headMove,swell:q=>{const a=atan2(q[0],q[2]-.031);return mix(faceData.on[kind]?-.0055:-.0025,size+.72*puff(a)*(1-.5*ease(1.70,1.72,q[1]))+.004*ease(1.62,1.7,q[1])+(extra.lift?extra.lift(q):0),ease(.007,.034,q[1]-hairline(a)))},shade:q=>.8+.2*ease(1.52,1.66,q[1])})
    cap(hair,bald?.005:.0095)
    if(!bald){
      // Locks combed from the hairline to the knot, laid over the scalp in three passes.
      const c0=[0,1.625,.020],P=points('scalp',kind),D=[]
      for(let i=0;i<P.length;i+=3){const q=headMove([P[i],P[i+1],P[i+2]]),d=[q[0]-c0[0],q[1]-c0[1],q[2]-c0[2]],r=hypot(...d);D.push([d[0]/r,d[1]/r,d[2]/r,r])}
      const dome=(x,y,z)=>{let s=0,w=0;for(const d of D){const k=d[0]*x+d[1]*y+d[2]*z;if(k<.93)continue;const g=1/(1.0004-k)**2;s+=g*d[3];w+=g}return w?s/w:.1}
      const knot=new T.Vector3(0,.93,-.37).normalize(),fineN=faceData.on[kind]?96:0,snug=['crown','tail','cloud','band','diadem','laurel','gold','feather','king','brow'].includes(o.hat)?1:.32,n=fineN||(o.woman?66:60)
      for(let j=0;j<(vol>.01?4:3);j++)for(let i=0;i<n;i++){
        const a=((i+j*.37)/n)*TAU,y0=hairline(a)-.0035+j*.012+(faceData.on[kind]?.0055:.0085)*noise(i*2.3,j),q=ring(a,y0,0),d0=new T.Vector3(q[0]-c0[0],q[1]-c0[1],q[2]-c0[2]),r0=d0.length();d0.normalize()
        const path=v=>{const d=d0.clone().lerp(knot,min(.985,v)).normalize(),r=mix(r0,dome(d.x,d.y,d.z),ease(0,.12,v))+puff(a)*ease(0,.20,v)*(1-.5*ease(.6,1,v))+mix(.0010,(.0108+.0012*noise(i*1.7,j*3))*snug,ease(0,.30,v))+(o.sleek?.0062+.003*noise(i*.9,j):o.hair&&o.hat!=='brow'?.0165+.006*noise(i*.9,j):.0050)*snug*sin(min(1,v*1.6)*PI)*max(0,cos(a))-j*.0012*snug;return [c0[0]+d.x*r,c0[1]+d.y*r,c0[2]+d.z*r,d]}
        const side=new T.Vector3().crossVectors(d0,knot).normalize(),w=.0265+vol*.35,u0=noise(i*5.1,j*9)*.5+.5
        surface(2,8,(u,v)=>{const p=path(v),k=(u-.5)*w*(1-.72*v)*min(1,(faceData.on[kind]?.95:.22)+v*7)*(faceData.on[kind]?.78:1);return [p[0]+side.x*k,p[1]+side.y*k,p[2]+side.z*k-0*abs(u-.5)]},{...locks},B.neck,{uv:(u,v)=>[(6+(i*7+j*3)%2+.5+(u-.5)*.94*(i%3?1:-1))/8,mix(.004,.80,min(1,v*1.3))],shade:(u,v)=>.75+.4*ease(0,.4,v)})
      }
    }
    const wrap=look=>surface(44,3,(u,v)=>ring(u*TAU,mix(1.702,1.672,v)-.028*(1-cos(u*TAU))*.5,.0165-.005*(1-v)),look,B.neck,{closed:true,tile:[3,.2]})
    function bun(at,r,h=1){
      ball(at,[r,r*h,r],hair,B.neck,{cols:12,rows:8,tile:[3,1]})
      lathe([at[0],at[1]-r*h*.75,at[2]],[[.012,r*.55,r*.55],[0,r*.66,r*.66],[-.012,r*.6,r*.6]],{...cloth(o.dye,SILK,.5)},B.neck,{cols:12,tile:[2,.2]})
    }
    const flow=(from,to,width,look,bind,{steps=9,bow=.02,twist=0}={})=>surface(3,steps,(u,v)=>{
      const q=(u-.5)*width,b=sin(v*PI)*bow+.006*sin(v*9+from[0]*30)
      return [mix(from[0],to[0],v)+q*cos(twist*v),mix(from[1],to[1],v),mix(from[2],to[2],v)-b+q*sin(twist*v)+.3*abs(u-.5)*width*.4]
    },look,bind,{tile:[1,1]})
    if(o.hair&&!bald&&!plain){
      const H=o.hair,has=k=>H.split(' ').includes(k),m0=e=>e<0?-1:1,lay=(p,q,r,w,n=8,l=0)=>tress(p,q,r,w,strands,n,l),part=o.part??.30,G=o.hat==='guan'?-.018:0
      // Fringe: falls from a parting, long at the temples, broken up over the brow.
      if(has('fringe')){
        for(const m of [-1,1])for(let j=0;j<2;j++)for(let k=0;k<12;k++){const e=k/11,r=noise(k*3.1+m,j*7+m),a1=part+m*(.62+.62*e+.10*j)+.05*r;lay(ring(part+m*(.02+.30*e),1.713+G-.004*j,.006),ring(part+m*(.34+.52*e),1.706+G-.012*e,.040-.007*j-.010*e),ring(a1,1.628-.062*e-.020*abs(r)-(j?.014:0),.0125+.005*abs(r)),.0150,10,a1)}
        for(let k=0;k<15;k++){const e=k/14-.5,r=noise(k*4.7,3),r2=noise(k*2.9,8),b=part+m0(e)*.16+e*.9;lock(ring(part+e*.34,1.713+G,.007),ring(part+e*.85,1.702+G+.004*r2,.038+.004*r),ring(b+.12*r,1.640-.020*abs(r2)-.012*(k%3?0:1)-.014*abs(e),.0095+.003*abs(r)),k%3?.0165:.0110,0,4,k*5.3,part+e,10,.55)}}
      // Locks before the ears.
      if(has('side'))for(const m of [-1,1])for(let k=0;k<9;k++){const e=k/8,r=noise(k*5,m*3),a=m*(.90+.44*e);lay(ring(a,hairline(a)+.030,.006+vol*.5),[m*(.093+.007*e),1.600,.084-.034*e],[m*(.080+.014*e+.005*r),(has('long')?1.40:1.515)+.026*r-.02*e,.076-.034*e],.0145,12,m*1.1)}
      if(has('wisp'))for(const m of [-1,1])for(let k=0;k<4;k++){const e=k/3,r=noise(k*5,m*3),a=m*(1.02+.20*e);lay(ring(a,hairline(a)+.020,.004),[m*(.0875+.003*e),1.598,.066-.014*e],[m*(.079+.006*e+.004*r),1.490+.030*r-.014*e,.066-.018*e],.0085,12,m*1.1)}
      // Loose down the back and over the shoulders.
      if(has('long')){for(let j=0;j<2;j++)for(let k=-8;k<=8;k++){const r=noise(k*3+j,5);lay([k*.0088,1.650-.0010*k*k*.35,-.050+.0010*k*k-j*.008],[k*.0135,1.50,-.092+.0008*k*k-j*.010],[k*.0180+.010*r,1.270+.060*r,-.132+.0009*k*k-j*.012],.028,12)}
        for(const m of [-1,1])for(let k=0;k<7;k++){const e=k/6,r=noise(k*7,m*5);lock([m*(.080+.006*e),1.650-.008*e,.040-.030*e],[m*(.108+.014*e+.004*r),1.52,.045-.045*e],[m*(.122+.040*e+.010*r),1.34+.05*r,.060-.090*e],.0185,0,4,k*3.1+m*5,m*1.2,12,.35)}}
      // A tail bound high, thrown out behind.
      if(has('tail')){ball([0,1.728,-.058],[.022,.020,.022],cloth(o.dye,SILK,.5),B.neck,{cols:12,rows:8});for(let k=0;k<16;k++){const a=k*2.4,x=.012*sin(a),r=noise(k,3);lay([x,1.735,-.064+.010*cos(a)],[x*2.8,1.735+.016*r,-.178+.018*cos(a)],[x*5+.02*r,1.330+.085*r,-.185+.034*cos(a)],.036,12)}}
      // A lion's mane: rough, standing off the skull, swept back.
      if(has('mane'))for(let j=0;j<4;j++)for(let k=0;k<19;k++){const a=(k/18-.5)*5.0+.09*j,r=noise(k*3.7,j*5),c=cos(a*.5),q=ring(a,1.694-.026*j*ease(.7,1.5,abs(a)),.004),up=.034*c*(1-.22*j)+.016*r;lay(q,[q[0]*1.22,q[1]+up,q[2]-.022-.014*j],[q[0]*(1.42+.16*r),q[1]+up*.55-.070-.045*(1-c)-.012*j,q[2]-.095-.035*r],.024,8)}
      // Combed back hard, with short ends breaking loose at the crown and nape.
      if(has('slick')&&!o.high)for(const [k,p,l,w] of [[0,.34,.62,.0075],[1,.40,.80,.0105],[2,.30,.44,.0045],[3,-.22,-.62,.0060]])lock(ring(p*.7,1.704,.010),ring(p*1.15,1.712,.036),ring(l,1.626+.012*k*(k<3),.0085),w,0,4,k*7.7+id,p,11,.55)
      if(has('slick'))for(let k=0;k<24;k++){const a=(k/23-.5)*5.4,r=noise(k*5.3,2),q=ring(a,hairline(a)+.022,.007),b=abs(a)>1.5;lay(q,[q[0]*1.08,q[1]+(b?-.006:.026),q[2]-.030],[q[0]*(1.13+.06*r),q[1]+(b?-.040:.010)+.010*r,q[2]-(b?.020:.082)],.022,6)}
    }
    if(!bald&&!plain&&o.hair){
      const has=k=>o.hair.split(' ').includes(k),C0=[0,1.625,.020],PS=[];{const P=points('scalp',kind);for(let i=0;i<P.length;i+=3){const q=headMove([P[i],P[i+1],P[i+2]]),d=[q[0]-C0[0],q[1]-C0[1],q[2]-C0[2]],r=hypot(...d);PS.push([d[0]/r,d[1]/r,d[2]/r,r])}}
      const rad=d=>{let s=0,w=0;for(const e of PS){const k=d.x*e[0]+d.y*e[1]+d.z*e[2];if(k<.86)continue;const g=1/(1.0006-k)**2;s+=g*e[3];w+=g}return w?s/w:.098}
      // One long lock laid over the skull from a root direction to a leaving direction, then hanging free.
      const over=(d0,d1,off,fall,w,seed,{out=0,back=0,sway=0}={})=>{const a=new T.Vector3(...d0).normalize(),b=new T.Vector3(...d1).normalize(),L=(t)=>{const s=min(1,t/.55),d=a.clone().lerp(b,s).normalize(),r=rad(d)+off*ease(0,.22,s),p=[C0[0]+d.x*r,C0[1]+d.y*r,C0[2]+d.z*r];if(t>.55){const h=(t-.55)/.45;p[0]+=Math.sign(b.x||1)*(out*h-.010*h*h)+sway*sin(h*PI);p[1]-=fall*h;p[2]+=back*h}return p},turn=noise(seed,4)>0?1:-1,n=floor(abs(noise(seed*3.1,seed*1.7))*97)%4
        surface(2,16,(u,v)=>{const p=L(v),q=L(min(1,v+.03)),z=L(max(0,v-.03)),t=new T.Vector3(q[0]-z[0],q[1]-z[1],q[2]-z[2]).normalize(),o_=new T.Vector3(p[0],0,p[2]-.02).normalize(),s=new T.Vector3().crossVectors(t,o_).normalize(),k=(u-.5)*w*min(1,.35+v*5)*(1-.45*v*v);return [p[0]+s.x*k,p[1]+s.y*k,p[2]+s.z*k]},locks,B.neck,{uv:(u,v)=>[(n+.5+(u-.5)*.94*turn)/8,.006+v*.985],shade:(u,v)=>.78+.35*v})}
      // Parted in the middle and falling round the face like a bell.
      if(has('curtain'))for(const m of [-1,1])for(let j=0;j<3;j++)for(let k=0;k<30;k++){const e=k/29,r=noise(k*3.3+m,j*9),r2=noise(k*1.9,j*5+m),A=mix(.62,3.05,e**.92)+.05*r,front=1-ease(.0,.30,e)
        over([m*(.02+.012*j),1,mix(.62,-.62,e)+.05*r2],[m*sin(A),mix(.10,-.12,ease(0,.5,e))+.05*r,cos(A)*1.05+.05],.030-.007*j+.004*r2,mix(.075,.150,ease(0,.35,e))+.022*r2+front*.020*(j-1),.021,k*5.1+j*17+m*3,{out:.006+.006*r,back:-.012-.02*e,sway:.004*r2})}
      if(has('curtain'))for(const m of [-1,1])for(let k=0;k<5;k++){const r=noise(k*7,m*3);over([m*.03,1,.70],[m*(.30+.11*k),.42-.06*k,1],.026-.002*k,.030+.018*k+.010*r,.0095,k*9.7+m,{out:.012+.004*k,back:-.004})}
      // Loose behind, past the collar.
      if(has('nape'))for(let j=0;j<2;j++)for(let k=-9;k<=9;k++){const r=noise(k*3+j,5);over([k*.03,.9,-.7],[k*.105,.02,-1],.014+.004*j,.23+.05*r,.030,k*3.7+j*11,{out:.02*abs(k)/9,back:-.040})}
      // Hair that will not lie down: spikes thrown out from the temples and behind the ears.
      if(has('spikes'))for(const m of [-1,1])for(let j=0;j<4;j++)for(let k=0;k<9;k++){const e=k/8,r=noise(k*5.1+j,m*7),r2=noise(k*2.3,j*3+m),a=m*(1.02+.95*e),y=1.668-.030*j-.010*e+.006*r,q=ring(a,y,.004),l=.040+.016*r+.010*(2-j);lock(q,[q[0]*1.24,y+.016+.006*r2,q[2]-.012-.012*e],[q[0]+m*l*(.95-.2*e),y+(j<2?.022:-.004)+.018*r2,q[2]-.030-.030*e],.0165,0,4,k*3.9+j*13+m,a,9,.7)}
    }
    if(o.hat==='wild'){
      const y=1.735+vol*.5;ball([0,y+.012,-.018],[.030,.026,.030],hair,B.neck,{cols:12,rows:8});lathe([0,y-.006,-.018],[[.010,.022,.022],[0,.026,.026],[-.010,.024,.024]],cloth(0x3c5a34,WOOL,.7),B.neck,{cols:14,tile:[2,.2]})
      for(let j=0;j<2;j++)for(let k=0;k<22;k++){const a=k*2.399+j,r=noise(k*3,j*5),c=cos(a),s=sin(a);lock([.010*s,y+.026,-.018+.010*c],[.052*s,y+.052-.012*j+.010*r,-.022+.050*c],[(.100+.018*r)*s,y+.040-.034*j+.022*r,-.030+.090*c],.020,0,4,k*7.1+j,a,9,.7)}
    }
    if(o.hat==='gem'){
      const at=(a,y,k=0)=>ring(a,y,.0052+k),half=.20,low=a=>1.636+.020*min(1,abs(a)/half),top_=a=>1.668-.006*ease(.6,1,abs(a)/half)
      surface(16,8,(u,v)=>{const a=(u-.5)*2*half;return at(a,mix(top_(a),low(a),v),.0022*sin(u*PI)*sin(v*PI))},{...cast,layer:RELIEF},B.neck,{uv:(u,v)=>[u,v]})
      const rim=Array.from({length:49},(_,i)=>{const t=i/48*4,k=floor(t)%4,f=t-floor(t),a=k===0?mix(-half,half,f):k===1?half:k===2?mix(half,-half,f):-half,y=k===0?top_(a):k===1?mix(top_(half),low(half),f):k===2?low(a):mix(low(half),top_(half),f);return at(a,y,.0012)});tube(rim,.0017,metal,B.neck,{sides:5,steps:90})
      ball(at(0,1.653,.0035),[.0085,.0100,.0045],{layer:IRON,dye:o.hero?.gem||0x3f8fd8,rough:.08,metal:.1},B.neck,{cols:12,rows:9});for(const m of [-1,1])tube(Array.from({length:14},(_,i)=>{const e=i/13;return at(m*mix(half,1.25,e),1.657+.012*e,.002)}),.0022,metal,B.neck,{sides:5,steps:24})
    }
    if(o.hat==='brow'){
      // A worked plate across the brow; the hair above it goes free.
      const bandAt=(a,v,k=0)=>ring(a,mix(1.686,1.672-.012*max(0,cos(a))**14,v)-.026*(1-cos(a))*.5,.0150+.002*sin(v*PI)+k)
      surface(60,4,(u,v)=>bandAt(u*TAU,v),{...cast,layer:RELIEF},B.neck,{closed:true,uv:(u,v)=>[u*6,v*.5]});for(const e of [0,1])tube(Array.from({length:49},(_,i)=>bandAt(i/48*TAU,e,.001)),.0026,metal,B.neck,{sides:5,steps:70})
      ball(bandAt(0,.5,.005),[.012,.014,.006],{layer:IRON,dye:o.hero?.gem||0x3f8fd8,rough:.08,metal:.1},B.neck,{cols:12,rows:9})
      if(o.quills)for(const m of [-1,1]){const path=t=>[m*(.034+.27*t+.10*t*t),1.715+.46*sin(t*2.35)-.10*t,.052-.74*t*t]
        surface(4,30,(u,v)=>{const p=path(v),w=.040*(1-v*.62)*min(1,.25+v*5);return [p[0]+(u-.5)*w,p[1]+abs(u-.5)*w*.5,p[2]]},{layer:STRAND,dye:o.plume,rough:.6},B.neck,{uv:(u,v)=>[u*.4,v*5],shade:(u,v)=>floor(v*26)%2?.55:1.2});ball([m*.034,1.712,.060],.013,metal,B.neck,{cols:9,rows:7})}
    }
    if(o.hat==='crown'||o.hat==='king'){
      const up=vol*.42;bun([0,1.752+up,-.008],.029,1.05)
      const top=o.hat==='king'?.072:.05
      lathe([0,1.735+up,-.008],[[0,.033,.033],[.012,.036,.036],[.03,.034,.032],[top,.03,.02,-.004]],cast,B.neck,{cols:18,tile:[2,.5]})
      if(o.hat==='king')for(let k=-2;k<=2;k++)tube([[k*.012,1.775+up,.018],[k*.016,1.8+up-abs(k)*.006,.014],[k*.017,1.822+up-abs(k)*.009,.004]],v=>.004*(1-v*.7),metal,B.neck)
      tube([[-.066,1.757+up,-.008],[0,1.757+up,-.008],[.066,1.757+up,-.008]],.0034,metal,B.neck)
      for(const s of [-1,1])ball([s*.067,1.757+up,-.008],.0062,{layer:IRON,dye:0x4d8a72,rough:.2},B.neck,{cols:8,rows:6})
    }else if(o.hat==='cloth'){
      cap(cloth(o.dye,WOOL),.0165,{lift:q=>.006*noise(q[0]*60,q[1]*50,q[2]*40)})
      wrap(cloth(o.dye,WOOL))
      ball([0,1.742,-.012],[.036,.031,.036],cloth(o.dye,WOOL),B.neck)
      headband({layer:TRIM,dye:o.under,rough:.6},1.664,1.697,.019,[7,1],.03)
      for(const s of [-1,1])flow([s*.012,1.655,-.075],[s*.06,1.33,-.2],.04,cloth(o.dye,SILK),B.neck,{bow:.03,twist:s*.6})
    }else if(o.hat==='band'){
      headband(cloth(o.dye,WOOL),1.655,1.692,.0135,[4,.3],.02,.004)
      for(const s of [-1,1])flow([s*.012,1.66,-.077],[s*.075,1.4,-.17],.036,cloth(o.dye,WOOL),B.neck,{bow:.03,twist:s})
      bun([0,1.735,-.03],.036)
      // Untamed hair stands away from the band.
      for(let k=0;k<26;k++){
        const a=k*2.399,r=.045+.035*((k*7)%5)/5,x=r*sin(a),z=.03+r*cos(a)*1.15
        tress([x*.9,1.69+.02*cos(k),z],[x*1.35,1.735+.012*sin(k*3),z*1.25-.01],[x*1.75,1.715+.03*sin(k*5),z*1.55-.045],.03)
      }
      for(let k=-4;k<=4;k++)tress([k*.016,1.64,-.05],[k*.021,1.55,-.085],[k*.024,1.43+.02*cos(k*3),-.075],.034)
    }else if(o.hat==='guan'){
      // Strategist's silk cap: a folded crown with lappets.
      const pale=id===6||o.pale,hat=cloth(pale?0xd9d6cb:o.coat||0x272b36,LINEN,.7),band=o.hero?{layer:VINE,dye:pale?0x3c6a3c:o.hero.panel||0x1f2430,rough:.5}:{layer:TRIM,dye:0x1f2430,rough:.55},gold_=plate(0xa98a4c,IRON,.34,.92)
      cap(cloth(0x191a20,LINEN,.8),.0125)
      // A tall ribbed cap that widens upward, gathered under a brocade band.
      const cup=(a,v,k=0)=>{const y=1.668+v*(o.open?.150:.112)+.012*v*cos(a)*-1,q=ring(a,1.676,.0175+k),g=1+(o.open?.33:.20)*ease(0,1,v)-(o.open?.06:.05)*v*v,rib=(o.open?.0085:.0035)*sqrt(abs(sin(a*7)))*v;return [q[0]*g+rib*sin(a),y-.024*(1-cos(a))*.5*(1-v),(q[2]-.020)*g+.020-.030*v+rib*cos(a)]}
      surface(84,12,(u,v)=>cup(u*TAU,v),hat,B.neck,{closed:true,tile:[2.4,.5],shade:(u,v)=>.74+.30*abs(sin(u*TAU*7))*(.4+.6*v)+.1*v})
      surface(42,5,(u,v)=>{const a=u*TAU,p=cup(a,1),t=1-v;return [p[0]*t,p[1]+.016*sin((1-t)*PI*.5),-.012+(p[2]+.012)*t]},hat,B.neck,{closed:true,tile:[2,.5],shade:(u,v)=>.8+.2*abs(sin(u*TAU*7))*(1-v)})
      for(let k=0;k<14;k++){const a=k/14*TAU;tube(Array.from({length:7},(_,i)=>cup(a,.16+i/6*.84,.0015)),.0019,gold_,B.neck,{sides:5,steps:8})}
      tube(Array.from({length:41},(_,i)=>cup(i/40*TAU,1,.001)),.0028,gold_,B.neck,{sides:5,steps:60})
      const strip=(a,v,k=0)=>ring(a,mix(1.694,1.654,v)-.026*(1-cos(a))*.5,.0205+.003*sin(v*PI)+k)
      surface(56,4,(u,v)=>strip(u*TAU,v),band,B.neck,{closed:true,uv:(u,v)=>[u*5,v]});for(const e of [0,1])tube(Array.from({length:41},(_,i)=>strip(i/40*TAU,e,.001)),.0026,gold_,B.neck,{sides:5,steps:60})
      {const p=strip(0,.42,.004);if(o.hero)for(let k=0;k<8;k++){const a=k/8*TAU,q=[p[0]+.021*sin(a),p[1]+.021*cos(a),p[2]-.002];ball(q,[.0085,.0085,.0055],gold_,B.neck,{cols:8,rows:6})}ball(p,[.013,.015,.006],{layer:IRON,dye:o.hero?.gem||0x6fae92,rough:.08,metal:.1},B.neck,{cols:14,rows:10});tube(Array.from({length:17},(_,i)=>[p[0]+.0165*sin(i/16*TAU),p[1]+.0185*cos(i/16*TAU),p[2]]),.0036,gold_,B.neck,{sides:6,steps:26});for(const m of [-1,1])for(let k=0;k<3;k++)tube([strip(m*.17,.5,.004),strip(m*(.28+k*.05),.5-.42*(k-1),.007),strip(m*(.40+k*.03),.5-.75*(k-1),.004)],v=>.0036*(1-v*.8),gold_,B.neck,{sides:5,steps:8})}
      // Hair worn loose to the shoulder blades.
      for(let k=-9;k<=9;k++){const r=noise(k*3,5);tress([k*.0082,1.640-.0012*k*k*.35,-.046+.0009*k*k],[k*.0125,1.50,-.088+.0007*k*k],[k*.0165+.008*r,1.255+.045*r,-.128+.0009*k*k],.030,strands,13)}
      for(const m of [-1,1])for(let k=0;k<10;k++){const e=k/9,r=noise(k*7,m*5);lock([m*(.072+.009*e),1.660-.006*e,.082-.050*e],[m*(.098+.016*e+.004*r),1.52,.070-.062*e],[m*(.104+.052*e+.010*r),1.33+.05*r,.085-.110*e],.0185,0,4,k*3.1+m*5,m*1.2,12,.35)}
    }else if(o.hat==='elder'){
      bun([0,1.747,-.01],.03,1.1)
      tube([[-.07,1.75,-.01],[0,1.752,-.01],[.07,1.75,-.01]],.0036,{layer:LEATHER,dye:0x6b4a2a,rough:.6},B.neck)
      for(let k=-3;k<=3;k++)tress([k*.02,1.62,-.052],[k*.024,1.53,-.085],[k*.026,1.4,-.082],.034)
    }else if(o.hat==='tail'){
      headband(cast,1.663,1.681,.0125,[7,.35],.01)
      ball(ring(0,1.675,.016),[.012,.016,.006],{layer:IRON,dye:0xa8252a,rough:.15,metal:.2},B.neck,{cols:8,rows:6})
      bun([0,1.735,-.045],.032)
      for(let k=0;k<11;k++){const a=k*2.4,x=.014*sin(a);tress([x,1.75,-.062+.01*cos(a)],[x*2.6,1.73,-.16+.02*cos(a)],[x*4.5,1.33+.05*sin(k*3),-.165+.03*cos(a)],.042,strands,11)}
      for(const s of [-1,1])for(let k=0;k<6;k++){const a=s*(.92+.055*k);tress(ring(a,hairline(a)+.016-.003*k,.005),[s*(.083+.0012*k),1.59,.088-.006*k],[s*(.076+.002*k),1.49+.014*noise(k,s),.078-.005*k],.0085,strands,9,s*1.1)}
    }else if(o.hat==='cloud'){
      // Looped chignon, pins with beads, and hair to the waist.
      bun([0,1.757,-.02],.04,.9)
      for(const s of [-1,1])tube([[s*.012,1.765,-.02],[s*.05,1.818,-.018],[s*.074,1.79,-.02],[s*.05,1.745,-.022],[s*.02,1.75,-.02]],v=>.0135-.004*abs(v-.5),hair,B.neck,{sides:9,steps:18,tile:[1,3]})
      for(let k=-5;k<=5;k++)tress([k*.0135,1.62-.004*abs(k),-.052+.003*k*k*.4],[k*.017,1.5,-.092],[k*.0155,1.09+.03*cos(k*2),-.125],.036,strands,13)
      for(const s of [-1,1]){
        for(let k=0;k<6;k++){const a=s*(.92+.055*k);tress(ring(a,hairline(a)+.016-.003*k,.005),[s*(.083+.0012*k),1.59,.088-.006*k],[s*(.076+.002*k),1.46+.014*noise(k,s),.078-.005*k],.0085,strands,9,s*1.1)}
        tube([[s*.02,1.775,.012],[s*.06,1.785,.012],[s*.098,1.797,.004]],.0021,metal,B.neck)
        for(let k=0;k<4;k++)ball([s*.095,1.788-k*.0115,.005],.0034,{layer:IRON,dye:k%2?0xd8c9b0:0xb8414a,rough:.2},B.neck,{cols:6,rows:5})
      }
      for(let k=0;k<6;k++){const a=k/6*TAU;ball([.036+.011*cos(a),1.763+.011*sin(a),.029],[.0085,.0085,.004],{layer:SILK,dye:o.shawl,rough:.6},B.neck,{cols:7,rows:5})}
      ball([.036,1.763,.033],.0048,metal,B.neck,{cols:7,rows:5})
    }
    const quill=(from,to,width,dye)=>{
      const dx=to[0]-from[0],dy=to[1]-from[1],l=hypot(dx,dy)||1
      surface(3,9,(u,v)=>{const q=(u-.5)*width*(.35+.9*sin(PI*min(.96,.1+v*.82)));return [mix(from[0],to[0],v)+q*dy/l,mix(from[1],to[1],v)-q*dx/l,mix(from[2],to[2],v)-.05*v*v+.12*abs(u-.5)*width]},{layer:STRAND,dye,rough:.72},B.neck,{uv:(u,v)=>[u*.4,v*.9],shade:(u,v)=>1.15-.35*abs(u-.5)})
    }
    if(o.hat==='feather'){
      const black=cloth(0x2a2024,SILK,.5)
      cap(black,.0155);wrap(black)
      headband(cast,1.664,1.692,.019,[7,.6],.03)
      ball(ring(0,1.682,.025),[.012,.016,.006],{layer:IRON,dye:0xa8252a,rough:.15},B.neck,{cols:8,rows:6})
      for(const s of [-1,1]){quill([s*.05,1.7,.02],[s*.13,1.965,-.03],.05,0xe9e2d0);quill([s*.045,1.7,.03],[s*.09,1.9,0],.034,0x4a3226)}
    }else if(o.hat==='gold'){
      headband(cast,1.655,1.7,.016,[8,.8],.012,.005)
      for(let k=0;k<11;k++){
        const a=k/11*TAU,p=ring(a,1.695,.017),h=.062+.045*max(0,cos(a))
        tube([p,[p[0]*1.06,p[1]+h*.6,p[2]*1.03],[p[0]*1.03,p[1]+h,p[2]]],v=>.0062*(1-v*.55),metal,B.neck)
        ball([p[0]*1.03,p[1]+h+.004,p[2]],.0085,{layer:IRON,dye:k%2?0x3f9a72:0xb8302c,rough:.18},B.neck,{cols:8,rows:6})
      }
      bun([0,1.74,-.02],.03)
      for(let k=-3;k<=3;k++)tress([k*.02,1.62,-.052],[k*.025,1.52,-.088],[k*.027,1.39,-.085],.036)
    }else if(o.hat==='turban'){
      const linen=cloth(o.robe&&o.plume?0xe4c178:0x35557c,WOOL)
      cap(linen,.016)
      for(let j=0;j<5;j++)tube(Array.from({length:17},(_,i)=>{const a=i/16*TAU+j*1.3;const p=ring(a,1.665+j*.02+.012*sin(a*2+j),.014-.0085*j);return p}),v=>.0165-.001*j,linen,B.neck,{sides:8,steps:34,tile:[1,8]})
      ball([0,1.755,.012],[.05,.022,.055],linen,B.neck)
      ball(ring(0,1.692,.034),[.011,.015,.006],{layer:IRON,dye:0xa8252a,rough:.15},B.neck,{cols:8,rows:6})
      if(o.plume)quill([0,1.7,.15],[.01,1.87,.1],.034,o.plume)
    }else if(o.hat==='laurel'){
      for(let k=-9;k<=9;k++){const a=k*.3;if(abs(k)<1)continue;for(const j of [0,1])ball(ring(a,1.666+j*.013-.006*cos(a),.012+j*.003),[.0105,.0075,.0045],metal,B.neck,{cols:8,rows:5})}
      for(let k=0;k<22;k++){const a=k*2.4,r=ring(a,1.7,.004);tress([r[0]*.9,1.706,r[2]*.94],[r[0]*1.06,1.69,r[2]*1.03],[r[0]*1.05,1.655,r[2]*1.04],.026,strands,4)}
    }else if(o.hat==='fur'){
      const pelt={layer:STRAND,dye:o.fur,rough:.9},felt=cloth(o.dye,WOOL)
      cap(felt,.017);ball([0,1.735,.015],[.066,.05,.07],felt,B.neck)
      for(let j=0;j<3;j++)for(let k=0;k<26;k++){const a=k/26*TAU+j*.1,p=ring(a,1.7-j*.014,.012),q=ring(a+.12,1.665-j*.012,.036-.004*j);tress(p,[(p[0]+q[0])*.54,(p[1]+q[1])/2+.012,(p[2]+q[2])*.52],q,.036,pelt,4)}
      for(const s of [-1,1])tress([s*.07,1.64,.07],[s*.1,1.54,.075],[s*.095,1.42,.06],.026)
    }else if(o.hat==='plumes'){
      headband({layer:TRIM,dye:o.dye,rough:.6},1.655,1.695,.0145,[7,1],.012)
      for(let k=-6;k<=6;k++){const a=k*.21,c=[0x2f8a5c,0xc23a26,0xe9dfc6][abs(k)%3];quill([sin(a)*.085,1.69,.02],[sin(a)*.4,1.69+cos(a)*.27,-.05],.072,c)}
      for(let k=-6;k<=6;k++){const a=k*.2;ball(ring(a,1.698,.02),[.0075,.0095,.005],metal,B.neck,{cols:7,rows:5})}
      for(let k=-5;k<=5;k++)tress([k*.014,1.63,-.052],[k*.018,1.5,-.092],[k*.018,1.24+.02*cos(k*2),-.11],.036,strands,10)
    }else if(o.hat==='diadem'){
      headband(cast,1.662,1.684,.0135,[7,.4],.008)
      for(let k=-3;k<=3;k++){const p=ring(k*.24,1.682,.015),h=.055-.011*abs(k);tube([p,[p[0]*1.02,p[1]+h*.6,p[2]+.002],[p[0],p[1]+h,p[2]-.004]],v=>.0048*(1-v*.7),metal,B.neck);ball([p[0],p[1]+h,p[2]-.004],.0055,{layer:IRON,dye:k%2?0xe8e2d4:0x3f9a72,rough:.15},B.neck,{cols:7,rows:5})}
      for(let k=-6;k<=6;k++)tress([k*.0125,1.64,-.05+.0012*k*k],[k*.018,1.48,-.094],[k*.0165,1.06+.03*cos(k*2),-.125],.038,strands,13)
      for(const s of [-1,1])for(const z of [.09,.06])tress([s*.066,1.66,z],[s*.092,1.56,z],[s*.09,1.33,z*.7],.022,strands,8)
    }
    if(bald){
      const shell=plate(o.metal||iron,IRON,.33,.9)
      lathe([0,1.6,.031],[[.053,.0945,.113],[.075,.0935,.112],[.1,.087,.104],[.125,.07,.085],[.143,.045,.056],[.153,.019,.024],[.157,.006,.008]],shell,B.neck,{cols:32,tile:[4,1.6],ripple:(a,v)=>.012*Math.pow(abs(cos(a*4)),14)*(1-v)})
      lathe([0,1.6,.031],[[.066,.0955,.114],[.062,.1,.119],[.046,.1005,.12],[.041,.095,.114]],cast,B.neck,{cols:32,tile:[8,.45]})
      // A brow guard and laced neck curtain leave the face open.
      surface(10,3,(u,v)=>{const a=(u-.5)*1.5;return [(.1+.012*v)*sin(a),1.647-.004*v-.005*cos(a*2)*v,.031+(.12+.017*v)*cos(a)]},shell,B.neck,{tile:[1,.2]})
      lathe([0,1.6,.031],[[.044,.094,.112],[0,.097,.112,-.004],[-.05,.109,.119,-.012],[-.1,.13,.133,-.02]],{...armour,dye:o.plate},B.neck,{cols:26,from:1.02,to:TAU-1.02,tile:[2.6,.62]})
      lathe([0,1.6,.031],[[-.096,.131,.134,-.02],[-.106,.134,.137,-.021]],braid,B.neck,{cols:26,from:1.0,to:TAU-1.0,tile:[7,1]})
      tube([[0,1.754,.031],[0,1.775,.031],[0,1.792,.03]],v=>.0075-.004*v,metal,B.neck)
      const plume={layer:STRAND,dye:o.plume,rough:.75}
      if(o.hat==='pheasant'){
        // Two pheasant tails sweep back from a gilt diadem.
        for(const s of [-1,1]){
          const path=t=>[s*(.035+.2*t),1.72+.42*sin(t*2.15)-.06*t,.06-.62*t*t]
          surface(2,22,(u,v)=>{const p=path(v);return [p[0]+(u-.5)*.03*(1-v*.75),p[1]+abs(u-.5)*.006,p[2]]},{layer:SILK,dye:0x8c5a2c,rough:.7},B.neck,{tile:[.2,5],shade:(u,v)=>floor(v*17)%2?.35:1.25})
          ball([s*.035,1.715,.075],.012,metal,B.neck,{cols:8,rows:6})
        }
        for(let k=-3;k<=3;k++)tube([[k*.018,1.662,.142-abs(k)*.007],[k*.02,1.7-abs(k)*.006,.146-abs(k)*.008],[k*.022,1.73-abs(k)*.011,.135-abs(k)*.008]],v=>.005*(1-v*.8),metal,B.neck)
        for(let k=0;k<9;k++){const a=k*2.4;tress([.004*sin(a),1.79,.03],[.02*sin(a),1.83,-.03],[.035*sin(a),1.68+.03*cos(k),-.13],.03,plume,9)}
      }else{
        const lion=o.hat==='lion'
        for(let k=0;k<(lion?15:10);k++){const a=k*2.4;tress([.005*sin(a),1.787,.03+.005*cos(a)],[.022*sin(a),lion?1.86:1.835,-.02+.012*cos(a)],[.04*sin(a),(lion?1.6:1.69)+.03*cos(k*3),-.12-.02*sin(k)],.032,plume,9)}
        if(lion)for(const s of [-1,1])tube([[s*.03,1.668,.142],[s*.062,1.7,.13],[s*.098,1.735,.085],[s*.108,1.775,.03]],v=>.0065*(1-v*.8),metal,B.neck)
      }
    }

    // Robes: fitted body, crossed collar, flared skirt and hanging sleeves.
    function collar(look,width,off,depth=1){
      for(const s of [-1,1]){
        const key=[[s*3.1,1.492],[s*1.7,1.487],[s*.85,1.455],[s*.42,1.4],[s*.05,1.32],[-s*.42,1.22],[-s*.75,1.12],[-s*.95,1.04]].slice(0,depth<1?6:s<0&&o.robe?5:8)
        const curve=new T.CatmullRomCurve3(key.map(([a,y])=>new T.Vector3(a,y,0)))
        surface(2,22,(u,v)=>{
          const c=curve.getPoint(v),d=curve.getTangent(v),k=(u-.5)*width,r=max(.06,girth(body,c.x,c.y)),l=hypot(d.x*r,d.y)||1
          const a=c.x-d.y/l*k/r*-1,y=c.y-d.x*r/l*k*-1
          return on(a,min(1.5,y),off+(s>0?.004:0)+.004*(1-abs(u-.5)*2))
        },look,B.body,{uv:(u,v)=>[v*(o.robe&&!o.woman&&s<0?2.6:5)*(o.hero||o.trim?.62:1),u*.98]})
      }
    }
    function drape({top,hem,off,flare,look,folds=9,amp=.02,from=0,to=TAU,cols=44,rows=12,tile,shade,z=0,bind=fall,low=.82}){
      const whole=to-from>TAU-.01
      surface(cols,rows,(u,v)=>{
        const a=from+u*(to-from),y=mix(top,hem,v),t=ease(0,1,v*.9+.1*v*v)
        const waist=girth(body,a,top)+off,hip=girth(body,a,max(.8,y))+off
        const open=hypot(flare[0]*sin(a),flare[1]*cos(a)),r=max(y>low?hip:0,mix(waist,open,t))
        const pleat=amp*(.25+.75*t)*v*(cos(a*folds+.6*sin(a*3))+.45*cos(a*folds*1.7+1.3+v))
        return [(r+pleat)*sin(a),y+.008*v*cos(a*3),(r+pleat)*cos(a)+z*v]
      },look,bind,{closed:whole,tile:tile||[4,1.6],shade:shade||((u,v)=>.78+.24*v)})
    }
    const hemY=mounted?(o.robe?.5:max(.56,o.hem+.1)):o.robe?.045:o.hem
    if(o.robe){
      const coat=o.coat?cloth(o.coat,o.weave||(o.woman?SILK:LINEN),.72):silk,wide=mounted?[.36,.34]:o.woman?[.35,.33]:[.33,.29]
      drape({top:1.03,hem:hemY,off:.018,flare:[wide[0]-.03,wide[1]-.03],look:cloth(o.under,DRAPE,.8),folds:8,amp:.012,tile:[3,1],low:o.woman?.96:.82})
      drape({top:1.06,hem:hemY+(o.woman?.02:.09),off:.026,flare:wide,look:o.woman?{...silk}:coat,folds:o.woman?13:9,amp:o.woman?.022:.017,from:o.woman?0:.22,to:o.woman?TAU:TAU-.22})
      if(!o.woman)for(const s of [-1,1])drape({top:1.06,hem:hemY+.088,off:.0285,flare:[wide[0]+.003,wide[1]+.003],look:o.open?{layer:VINE,dye:o.hero.panel,rough:.55}:braid,folds:9,amp:.017,from:s>0?.2:TAU-.31,to:s>0?.31:TAU-.2,cols:2,uv:1,tile:[1,8]})
      drape({top:hemY+.13,hem:hemY+(o.woman?.018:.088),off:.02,flare:[wide[0]+.002,wide[1]+.002],look:{...braid,layer:TRIM},folds:0,amp:0,cols:2,from:9,to:9})
      // Outer coat over the chest.
      const crease=(u,v)=>{const a=(u<.5?u:u-1)*TAU,f=abs(a);return .5+.5*sin(f*7+v*(9-3*f)+1.4*sin(v*3+a))},gather=(u,v)=>.35+.65*ease(.25,1,v)
      surface(96,22,(u,v)=>{const y=mix(1.445,1.02,v);return on(u*TAU,y,.022+(o.woman?.004:.011)*crease(u,v)*gather(u,v))},coat,B.body,{closed:true,tile:[3,1.2],shade:(u,v)=>(.74+.30*mix(1,crease(u,v),gather(u,v)*.9))*(1-.2*ease(.7,1,v))})
      if(!o.woman){
        // The white under-robe shows in the opening of the collar.
        const inner=cloth(o.under,LINEN,.8);surface(12,8,(u,v)=>{const w=mix(1.25,.06,ease(0,1,v)**.8);return on((u-.5)*2*w,mix(1.475,1.345,v),.0285)},inner,B.body,{tile:[1,.6],shade:(u,v)=>.86+.12*abs(sin(u*9))})}
      if(o.open){
        const edge=v=>mix(.62,.40,ease(0,.5,v))+.06*v,Y=v=>mix(1.478,1.02,v),trim_={layer:VINE,dye:o.hero.panel,rough:.55},rim_=plate(0x9c8456,IRON,.4,.9),inn=cloth(o.innerDye||0x24232b,LINEN,.7)
        surface(26,18,(u,v)=>on((u-.5)*2*(edge(v)+.05),mix(1.470,1.02,v),.032+.002*sin(v*26+abs(u-.5)*9)),inn,B.body,{tile:[1.4,1.6],shade:(u,v)=>.70+.32*abs(sin(v*13+abs(u-.5)*7))})
        for(const m of [-1,1]){surface(5,24,(u,v)=>on(m*(edge(v)+(u-.5)*.20),Y(v),.044+.004*sin(u*PI)),trim_,B.body,{uv:(u,v)=>[v*1.9,u]});for(const e of [-.105,.105])tube(Array.from({length:19},(_,i)=>on(m*(edge(i/18)+e),Y(i/18),.047)),.0030,rim_,B.body,{sides:5,steps:36})
          // crossed throat: two narrow pale folds and a clasp
          surface(4,12,(u,v)=>{const a=m*mix(.95,-.10,v);return on(a+(u-.5)*.05*m,mix(1.482,1.372,v)-(u-.5)*.030,.037+(m>0?.004:0))},cloth(o.under,LINEN,.75),B.body,{tile:[.3,1]})
          surface(3,12,(u,v)=>{const a=m*mix(.90,-.10,v);return on(a,mix(1.468,1.352,v)-(u-.5)*.012,.040+(m>0?.004:0))},trim_,B.body,{uv:(u,v)=>[v,u]})
          tube([on(m*.34,1.405,.050),on(m*.16,1.392,.054),on(0,1.386,.056)],.0040,rim_,B.body,{sides:6,steps:10})}
        ball(on(0,1.386,.058),[.020,.014,.008],{...rim_,layer:RELIEF},B.body,{cols:14,rows:9,tile:[.4,.3]});ball(on(0,1.386,.066),[.0065,.0065,.0045],{layer:IRON,dye:o.hero.gem||0x3f9f7a,rough:.08},B.body,{cols:9,rows:6})
      }else{
      collar(cloth(o.under,WOOL),o.woman?.05:.084,o.woman?.0245:.034)
      collar(o.hero||o.trim?{layer:VINE,dye:o.trim||o.hero.panel||o.dye,rough:.6}:braid,o.hero?.062:o.trim?.054:.042,o.woman?.031:.041)}
      for(const s of [-1,1]){
        const S=J['upperarm01.L'],L=J['lowerarm01.L'],W=J['wrist.L'],big=o.woman?.2:.235
        const tubeAt=(u,v,grow=0)=>{
          const y=mix(S[1]+(o.woman?.030:.052),W[1]+.012,v)
          const cx=y>L[1]?mix(S[0],L[0],(S[1]-y)/(S[1]-L[1])):mix(L[0],W[0],(L[1]-y)/(L[1]-W[1])),a=u*TAU,back=max(0,-cos(a))
          const r=((o.woman?.063:.079)+(o.woman?.010:.002)*ease(.1,.4,v))*(o.woman?ease(-.16,.13,v):sqrt(max(0,1-(1-min(1,v/.13))**2)))*(1+.62*ease(.62,.05,v)*max(0,-sin(a)))+.014*ease(.35,1,v)+(o.woman?0:.0038*sin(y*39+a*2+2*sin(a)+3*sin(y*11))*ease(0,.3,v))+.0045*noise(y*34,a*1.4)*(1-v*.5)+grow
          const hang=big*ease(.3,1,v)*back**1.4
          return [s*(cx+(r*(1-.25*back*v)+.004)*sin(a)),y-.035*back*ease(.6,1,v),r*cos(a)*1.02-hang]
        }
        surface(28,30,(u,v)=>tubeAt(u,v),coat,sleeve(s,L[1]),{closed:true,tile:[1.2,1.3],flip:s<0,shade:(u,v)=>.80+.10*v+.17*sin(mix(S[1]+.030,W[1]+.012,v)*39+u*TAU*2+2*sin(u*TAU)+3*sin(mix(S[1]+.030,W[1]+.012,v)*11))})
        surface(28,3,(u,v)=>tubeAt(u,(o.hero?.89:.93)+v*(o.hero?.112:.072),.0035),o.hero||o.trim?{layer:VINE,dye:o.trim||o.hero.panel||o.dye,rough:.6}:braid,sleeve(s,L[1]),{closed:true,flip:s<0,uv:(u,v)=>[u*(o.hero||o.trim?4:7),v]})
      }
      if(o.hero&&!o.vest&&o.mantle!==0&&!o.woman){
        // A stiff mantle over the shoulders: green silk, gilt hem, points past the arms.
        const cape_={layer:VINE,dye:o.hero.panel||o.dye,rough:.6},rim_=plate(0xa98a4c,IRON,.34,.92),yoke=(u,v,k=0)=>{const a=(o.open?.86:.42)+u*(TAU-(o.open?1.72:.84)),side=abs(sin(a))**(o.open?2:3),b=on(a,mix(1.462,1.405,v),.034+k),g=1+v*(o.open?.78:.44)*side;return [b[0]*g,mix(1.470,1.392,v)+side*(.034-.004*v)-.004,b[2]*(1+.12*v)]},hold_=(q,u,v)=>[[B.body,1]]
        surface(60,6,(u,v)=>yoke(u,v),cape_,hold_,{uv:(u,v)=>[u*6,v]});surface(60,3,(u,v)=>yoke(u,v,-.005),cloth(o.under,LINEN),hold_,{tile:[4,.4],flip:true})
        for(const e of [0,1])tube(Array.from({length:49},(_,i)=>yoke(i/48,e,.002)),e?.0052:.0036,rim_,hold_,{sides:6,steps:90});for(const e of [0,1])tube([yoke(e,0,.002),yoke(e,.5,.002),yoke(e,1,.002)],.0042,rim_,hold_,{sides:6,steps:6})
      }
      // Tied sash with a jade pendant.
      const sash=o.vest||o.woman?cloth(o.woman?o.shawl:o.vest,SILK,.55):cloth(o.open?o.sashDye||0x35275c:o.hero?.sash??0x3a3038,LINEN,.5),tall=o.woman?.085:o.open?.105:.072
      surface(60,o.open?14:3,(u,v)=>on(u*TAU,(o.open?1.032:1.05)+tall*(.5-v)*1+(o.open?.006*sin(u*TAU*2+1):0),(o.open?.050:.036)+.005*sin(v*PI)+(o.open?.0035*sin(v*19+2*sin(u*TAU*2)):0)),sash,B.body,{closed:true,tile:[4,.4],shade:(u,v)=>o.open?.78+.30*(.5+.5*sin(v*19+2*sin(u*TAU*2))):1});if(o.open){ball(on(.62,1.03,.066),[.030,.026,.020],sash,B.body);for(const [q,l] of [[.56,.52],[.70,.40]])flow(on(q,1.02,.066),[girth(body,.6,.9)*.9+q*.03,1.02-l,girth(body,.6,.9)*.8+.10],.060,sash,fall,{bow:-.02,twist:.5})}
      flow(on(.1,1.03,.045),[.045,.62,girth(body,.1,.9)+.09],.034,sash,fall,{bow:-.012})
      flow(on(-.06,1.03,.045),[-.025,.7,girth(body,.1,.9)+.082],.03,sash,fall,{bow:-.012})
      const jade={layer:IRON,dye:0x5d9c80,rough:.18}
      tube([on(.55,1.03,.05),[.12,.94,girth(body,.55,.9)+.0],[.125,.9,.135]],.0028,{layer:LEATHER,dye:0x8c2a24,rough:.8},fall)
      surface(12,4,(u,v)=>{const a=u*TAU,b=v*TAU;return [.125+(.0165+.0055*cos(b))*sin(a),.885+(.0165+.0055*cos(b))*cos(a),.14+.0045*sin(b)]},jade,fall,{closed:true})
    }else{
      // Belted coat skirts under two pairs of laced thigh guards.
      drape({top:1.02,hem:WAR&&!mounted?max(hemY,.50):hemY,off:.022,flare:mounted?[.33,.3]:[.285,.245],look:cloth(o.dye,DRAPE),tile:[4,.9],folds:10,amp:.015,from:mounted?.5:.1,to:TAU-(mounted?.5:.1)})
      if(!mounted)drape({top:1.02,hem:(WAR&&!mounted?max(hemY,.50):hemY)+.012,off:.0235,flare:[.288,.248],look:cloth(o.dye,DRAPE),tile:[.2,.9],folds:10,amp:.013,from:-.14,to:.16,cols:4})
      for(const [a,b,hem] of (WAR&&!mounted?[[.23,1.22,.655],[1.36,2.46,.70],[-1.22,-.23,.655],[-2.46,-1.36,.70]]:[[.16,1.28,.6],[1.36,2.5,.645],[-1.28,-.16,.6],[-2.5,-1.36,.645]])){
        const h=hem+(mounted?.02:0),flare=mounted?[.38,.36]:WAR?[.350,.305]:[.275,.240]
        const at=(u,v,grow)=>{const k=a+u*(b-a),y=mix(1.03,h,v),t=v,r=max(girth(body,k,max(.8,y))+.036,mix(girth(body,k,1.03)+.032,hypot(flare[0]*sin(k),flare[1]*cos(k)),t))+grow+.007*(v*6%1);return [r*sin(k),y,r*cos(k)]}
        surface(12,18,(u,v)=>at(u,v,0),armour,fall,{tile:[(b-a)*.78,(1.03-h)/.27],shade:(u,v)=>.86+.18*v})
        surface(12,2,(u,v)=>at(u,.955+v*.055,.006),braid,fall,{tile:[(b-a)*4,1]})
        for(const e of [0,1])surface(1,14,(u,v)=>at(e?1-u*.035:u*.035,v,.006),{...leather,dye:0x3a2219},fall,{tile:[.1,2]})
      }
      // Cuirass, lapped a row at a time.
      surface(48,22,(u,v)=>{
        const y=mix(1.425,1.0,v),off=mix(.018,.036,ease(0,.18,v))+.0055*(v*7%1)
        return on(u*TAU,y,off)
      },armour,B.body,{closed:true,tile:[4,1.62],shade:(u,v)=>{const a=abs(sin(u*TAU));return 1-.42*Math.pow(a,5)*ease(1,.45,v)}})
      surface(40,3,(u,v)=>on(u*TAU,mix(1.452,1.412,v),.022+.007*sin(v*PI)),braid,B.body,{closed:true,uv:(u,v)=>[u*9,v]})
      collar(cloth(o.under,WOOL),.034,.006,.5)
      const girdle={layer:LEATHER,dye:0x2c1c15,rough:.5}
      surface(44,4,(u,v)=>on(u*TAU,1.045-.055*v,.048+.006*sin(v*PI)),girdle,B.body,{closed:true,tile:[5,.4]})
      for(let k=-4;k<=4;k++)if(k){const q=on(k*.27,1.018,.056);ball(q,[.0105,.0125,.006],cast,B.body,{cols:8,rows:5})}
      surface(18,5,(u,v)=>{const a=u*TAU,r=1-v;return [.036*r*sin(a),1.018+.031*r*cos(a),girth(body,0,1.02)+.056+.015*sqrt(1-r*r)]},cast,B.body,{closed:true,tile:[1,.5],flip:true})
      const sash=cloth(o.dye,SILK,.6)
      surface(40,3,(u,v)=>on(u*TAU,1.082-.034*v,.045+.006*sin(v*PI)+.003*noise(u*30,v*4)),sash,B.body,{closed:true,tile:[4,.3]})
      flow(on(-.32,1.05,.052),[-.115,.66,girth(body,.3,.9)+.075],.036,sash,fall,{bow:-.02})
      flow(on(-.42,1.05,.05),[-.15,.74,girth(body,.4,.9)+.06],.03,sash,fall,{bow:-.02})
      for(const s of [-1,1]){
        // Shoulder guards ride on the upper arm, in stepped lames.
        const S=J['upperarm01.L'],[arm,elbow]=armBone(s),wide=body==='heavy'?1.12:o.woman?.84:1
        const guard=(u,v,grow=0)=>{
          const a=(u-.5)*3.7,t=v*1.62,over=max(0,t-1),k=min(1,t),dome=k*PI*.5,step=.007*(v*5%1)
          const r=(.083*wide+step+grow)*sin(dome)+over*.03
          return [s*(S[0]-.012+r*cos(a)*1.02+.0),S[1]+.012+(.062*wide+grow)*cos(dome)-over*.155,S[2]+r*1.12*sin(a)]
        }
        const held=(q,u,v)=>[[arm,mix(.45,.85,v)],[B.body,mix(.55,.15,v)]]
        if(!(o.halfrobe&&s>0)){surface(16,20,(u,v)=>guard(u,v),armour,held,{tile:[1.15,.82],flip:s>0,shade:(u,v)=>.8+.24*v})
        surface(16,2,(u,v)=>guard(u,.95+v*.062,.005),braid,held,{tile:[5,1],flip:s>0})
        for(const e of [0,1])surface(1,14,(u,v)=>guard(e?1-u*.03:u*.03,v,.006),{...leather,dye:0x3a2219},held,{tile:[.1,2],flip:s>0})}
        if(!(o.halfrobe&&s>0)&&(o.metal===gold||[2,5].includes(id)))ball([s*(S[0]+.066*wide),S[1]+.035,S[2]+.012],[.023,.026,.027],cast,arm,{cols:12,rows:8,tile:[1,.5]})
        // Laced vambraces and greaves.
        const L=J['lowerarm01.L'],W=J['wrist.L'],K=J['lowerleg01.L'],F=J['foot.L']
        const cuff=(u,v,r0,r1,grow=0)=>{const y=mix(L[1]-.045,W[1]+.018,v),a=u*TAU,r=mix(r0,r1,v)+grow;return [s*mix(L[0],W[0],mix(.17,.95,v))+r*sin(a)*.96,y,mix(L[2],W[2],v)+r*cos(a)]}
        surface(16,8,(u,v)=>cuff(u,v,.052*wide,.0375,.002*(v*5%1)),id%3===1||o.armour===SCALE?armour:{...leather,dye:0x55382a},elbow,{closed:true,tile:[1.2,.75]})
        for(const e of [.02,.93])surface(16,1,(u,v)=>cuff(u,e+v*.055,.052*wide,.0375,.005),metal,elbow,{closed:true,tile:[2,.1]})
        surface(12,10,(u,v)=>{
          const a=(u-.5)*3.5,y=mix(K[1]+.035,F[1]+.06,v),t=(K[1]-y)/(K[1]-F[1]),r=mix(.078,.053,ease(0,1,v))+.01*sin(min(1,v*1.6)*PI)
          return [s*mix(K[0],F[0],t)+r*sin(a),y,mix(K[2],F[2],t)-.006+r*cos(a)*1.06+.012*(1-v)]
        },id%2?plate(o.metal||iron,IRON,.4,.85):armour,legBone(s)[1],{tile:[.8,1.05]})
      }
    }
    if(o.fur){
      // Fur mantle: a thick roll with loose hairs.
      const pelt={layer:COAT,dye:o.fur,rough:.9}
      surface(40,8,(u,v)=>{const a=u*TAU,b=v*PI*1.25-.25,front=max(0,cos(a)),y=1.447-front*.045,r=girth(body,a,min(1.44,y))*.86+.03,k=.034*(1+.12*noise(a*9,v*7));return [(r+k*sin(b)*1.3)*sin(a)*1.1,y+k*cos(b)*.95,(r+k*sin(b)*1.2)*cos(a)]},pelt,B.body,{closed:true,tile:[4,.7]})
      for(let k=0;k<44;k++){
        const a=k/44*TAU,r=girth(body,a,1.4)*.9+.055,p=[r*sin(a)*1.1,1.45-max(0,cos(a))*.045,r*cos(a)]
        surface(1,3,(u,v)=>[p[0]*(1+.2*v)+(u-.5)*.034*cos(a),p[1]-.012-.055*v*v+.012*v,p[2]*(1+.2*v)-(u-.5)*.034*sin(a)],{layer:STRAND,dye:o.fur,rough:.9},B.body,{uv:(u,v)=>[k*.13+u*.18,.4+v*.58]})
      }
    }
    if(o.cape){
      const long=mounted?.82:1.17*o.cape
      const sheet=(u,v)=>{
        const a=(u-.5)*2,th=PI-a*1.55,top=on(th,1.432-.012*abs(a),o.fur?.075:.05),t=ease(0,1,v**.75)
        const spread=mounted?.46:.53,fold=cos(a*PI*3.6+.5*sin(v*3))+.4*cos(a*PI*7.3+1)
        const x=mix(top[0],a*spread,t),z=mix(top[2],(WAR?-.27:-.2)-.11*v+.07*a*a-(mounted?.22*v:0),t)
        return [x+.012*v*sin(a*9),mix(top[1],1.43-long,v**1.04)+.03*v*a*a+.01*v*fold,z-.024*(.2+v)*fold*(v>.02?1:0)]
      }
      const hang=q=>{const t=ease(1.42,1.22,q[1]);return [[B.body,1-t],[B.cape,t]]}
      surface(40,18,sheet,cloth(o.dye,DRAPE,.8),hang,{tile:[2,1],flip:true,shade:(u,v)=>.82+.2*v})
      surface(40,2,(u,v)=>{const p=sheet(u,.955+v*.048);return [p[0],p[1],p[2]-.003]},braid,hang,{uv:(u,v)=>[u*9,v],flip:true})
      for(const s of [-1,1])ball(on(s*1.02,1.418,o.fur?.085:.062),[.017,.017,.012],cast,B.body,{cols:10,rows:6})
    }

    // Arms and tools, modelled around the grip.
    const g=[0,1.1,.3],G=B.gear,grip=(...p)=>[g[0]+p[0],g[1]+p[1],g[2]+p[2]]
    const shaft={layer:LEATHER,dye:0x5a3220,rough:.5},blade=plate(0xc3ccd2,IRON,.2,.95)
    const flat=(outline,look,bulge=.007)=>{
      // Blade between two edges: [height, front, back].
      const n=outline.length-1
      surface(6,n*3,(u,v)=>{const f=v*n,i=min(n-1,floor(f)),t=f-i,[y,a,b]=outline[i].map((x,k)=>mix(x,outline[i+1][k],t)),k=u*TAU,m=(a+b)/2,h=(a-b)/2;return grip(bulge*sin(k)*min(1,abs(h)*30),y,m+h*cos(k))},look,G,{closed:true,tile:[1,2]})
    }
    const tassel=(y,dye,n=9)=>{for(let k=0;k<n;k++){const a=k/n*TAU;surface(1,4,(u,v)=>grip((.013+.03*sin(v*2.2))*sin(a+(u-.5)*.9),y-.13*v,(.013+.03*sin(v*2.2))*cos(a+(u-.5)*.9)),{layer:STRAND,dye,rough:.85},G,{uv:(u,v)=>[k*.17+u*.12,.2+v*.75]})}}
    function haft(lo,hi,r=.0125){
      tube([grip(0,lo,0),grip(0,(lo+hi)/2,0),grip(0,hi,0)],r,shaft,G,{sides:8,steps:3,tile:[1,5]})
      for(const y of [lo,lo+.05,-.16,.14,hi-.07,hi-.02])lathe(grip(0,y,0),[[.012,r+.001,r+.001],[.006,r+.0045,r+.0045],[-.006,r+.0045,r+.0045],[-.012,r+.001,r+.001]],metal,G,{cols:8,tile:[1,.1]})
    }
    function scabbard(s,tilt=0){
      const at=(x,y,z)=>[s*(.205+tilt*.03)+x,1.0+y*.93-z*.32,-.03+y*-.34+z*.93-tilt*.05]
      const line=t=>at(0,mix(.2,-.66,t),mix(.16,-.38,t))
      surface(8,8,(u,v)=>{const p=line(.17+v*.83),a=u*TAU;return [p[0]+.0115*sin(a),p[1],p[2]+.024*cos(a)]},{layer:LEATHER,dye:0x34201a,rough:.4},fall,{closed:true,tile:[.4,3]})
      for(const t of [.2,.42,.95]){const p=line(t),q=line(t+.04);tube([p,q],.02,metal,fall,{sides:8,steps:2})}
      const a=line(0),b=line(.17);tube([a,b],.0135,{layer:LEATHER,dye:0x6d1f1c,rough:.6},fall,{sides:8,steps:3,tile:[1,2]})
      ball(a,.02,cast,fall,{cols:8,rows:6})
      const c=line(.18);surface(8,3,(u,v)=>{const k=u*TAU;return [c[0]+.02*sin(k),c[1]+(v-.5)*.02,c[2]+.052*cos(k)]},cast,fall,{closed:true})
    }
    if(o.weapon==='glaive'){
      haft(-.86,.72)
      flat(o.hero?[[.72,.030,-.035],[.80,.080,-.046],[.90,.132,-.032],[1.02,.168,-.006],[1.14,.168,.022],[1.25,.126,.048],[1.34,.060,.044],[1.39,.032,.030]]:[[.7,.02,-.02],[.77,.05,-.03],[.84,.085,-.012],[.95,.112,.002],[1.06,.112,.024],[1.14,.078,.044],[1.2,.03,.028]],blade,.0085)
      flat([[.83,-.004,-.03],[.86,-.012,-.062],[.89,-.012,-.03]],blade,.005)
      ball(grip(0,.725,0),[.022,.03,.036],cast,G)
      tassel(.7,0xa92d22)
    }else if(o.weapon==='serpent'){
      haft(-.86,.84)
      const big=o.hero?1.45:1,wave=y=>.026*big*sin((y-.84)*22/big)
      flat([.84,.89,.94,.99,1.04,1.09,1.14,1.2,1.26].map((y,i)=>{y=.84+(y-.84)*big;return [y,wave(y)+.028*big*(1-i/9),wave(y)-.028*big*(1-i/9)]}),blade,.008)
      ball(grip(0,.83,0),[.02,.028,.024],cast,G)
      tassel(.81,0x9c2a20)
    }else if(o.weapon==='spear'||o.weapon==='halberd'){
      haft(-.86,.84)
      flat(o.hero?[[.83,.014,-.014],[.90,.046,-.046],[.98,.042,-.042],[1.12,.026,-.026],[1.26,.002,-.002]]:[[.83,.012,-.012],[.88,.03,-.03],[.94,.03,-.03],[1.02,.018,-.018],[1.1,.002,-.002]],blade,.010)
      if(o.weapon==='halberd'){
        for(const m of o.hero?[1,-1]:[1])flat((o.hero?[[.70,.15,.13],[.77,.20,.14],[.86,.235,.148],[.96,.235,.158],[1.05,.20,.168],[1.12,.16,.158]]:[[.8,.13,.1],[.86,.15,.105],[.93,.155,.112],[1.0,.14,.12],[1.05,.12,.118]]).map(([y,a,b])=>m>0?[y,a,b]:[y,-b,-a]),blade,.006);if(o.hero)for(const m of [-1,1])for(const y of [.86,.95])tube([grip(0,y,m*.01),grip(0,y,m*.08),grip(0,y,m*.16)],.0075,metal,G)
        for(const y of [.86,.95])tube([grip(0,y,.01),grip(0,y,.06),grip(0,y,.11)],.0065,metal,G)
      }
      ball(grip(0,.825,0),[.017,.024,.017],cast,G)
      tassel(.8,o.woman?0xd4c7a8:0xb03426)
    }else if(o.weapon==='bow'){
      const bend=t=>.13*cos(t*1.75)-.05+(abs(t)>.8?(abs(t)-.8)*.55:0)
      tube(Array.from({length:13},(_,i)=>{const t=i/6-1;return grip(0,t*.6,bend(t)-.08)}),v=>.0125-.007*abs(v-.5)*1.6,{layer:LEATHER,dye:0x6d3a1e,rough:.4},G,{sides:8,steps:26,tile:[1,6]})
      lathe(grip(0,0,0),[[.05,.015,.015],[.045,.0175,.0175],[-.045,.0175,.0175],[-.05,.015,.015]],{layer:LEATHER,dye:0x8d2c22,rough:.7},G,{cols:8})
      tube([grip(0,-.6,bend(-1)-.08),grip(0,0,-.13),grip(0,.6,bend(1)-.08)],.0017,{layer:LEATHER,dye:0xd8c9a4,rough:.8},G,{sides:4,steps:4})
      // Quiver across the back.
      const q0=[-.02,1.12,-.17],q1=[.16,1.47,-.2]
      tube([q0,q1],v=>.045+.008*v,{layer:LEATHER,dye:0x4c2f1f,rough:.55},B.body,{sides:12,steps:5,tile:[2,2]})
      for(const t of [.05,.5,.97]){const p=[mix(q0[0],q1[0],t),mix(q0[1],q1[1],t),mix(q0[2],q1[2],t)],r=[p[0]+.009,p[1]+.018,p[2]-.0015];tube([p,r],.056,metal,B.body,{sides:12,steps:2})}
      for(let k=0;k<8;k++){const a=k*2.4,r=.028*sqrt((k+.5)/8),x=q1[0]+r*cos(a),z=q1[2]+r*sin(a);tube([[x,q1[1]-.03,z],[x+.05,q1[1]+.1+.01*cos(k*3),z-.01]],.0026,{layer:LEATHER,dye:0xb99b68,rough:.7},B.body,{sides:4,steps:2});for(const e of [0,1.57])surface(1,2,(u,v)=>[x+.03+.02*v+(u-.5)*.018*cos(e),q1[1]+.06+.04*v,z-.007+(u-.5)*.018*sin(e)],{layer:COAT,dye:k%2?0xe6e0d2:0x9b3a2c,rough:.9},B.body)}
    }else if(o.weapon==='shield'){
      // Tall lacquered shield with an iron rim and boss, held at the forearm.
      const sx=[-.02,.02,.115],high=.4,broad=.25
      const pane=(u,v,k=0)=>{const a=(u-.5)*2,b=(v-.5)*2,r=1-.16*b*b*b*b*(b<0?1.6:1);return grip(sx[0]+a*broad*r,sx[1]-b*high,sx[2]+.055*(1-a*a)-.012*b*b+k)}
      surface(14,18,(u,v)=>pane(u,v),{layer:LEATHER,dye:id===16?0x5c2a1c:0x2f4468,rough:.45},G,{tile:[2,3]})
      surface(14,18,(u,v)=>pane(u,v,-.014),{layer:LEATHER,dye:0x4c3424,rough:.7},G,{tile:[2,3],flip:true})
      for(const [n,f] of [[14,t=>pane(t,0)],[14,t=>pane(t,1)],[18,t=>pane(0,t)],[18,t=>pane(1,t)]])tube(Array.from({length:n+1},(_,i)=>f(i/n)),.0095,metal,G,{sides:6,steps:n*2,tile:[1,8]})
      surface(24,6,(u,v)=>{const a=u*TAU,r=(1-v)*.105,p=pane(.5+r*sin(a)/(2*broad),.5-r*cos(a)/(2*high),.006+.036*sqrt(max(0,1-(1-v)**2)));return p},cast,G,{closed:true,tile:[4,1],flip:true})
      for(const [x,y] of [[.2,.14],[.8,.14],[.2,.86],[.8,.86],[.14,.5],[.86,.5]])ball(pane(x,y,.004),[.014,.014,.009],metal,G,{cols:8,rows:5})
      scabbard(1)
    }else if(o.weapon==='fan'){
      // White crane feathers bound to a lacquer handle.
      const plume=(a,l,w,x,dye)=>{surface(4,12,(u,v)=>{const q=(u-.5)*2,wd=w*(.35+.65*ease(0,.35,v))*sqrt(max(0,1-max(0,(v-.70)/.30)**2.4))*q;return grip(x+.007*(1-abs(q))-.010*v*v,.050+v*l*cos(a)-wd*sin(a),v*l*sin(a)+wd*cos(a))},{layer:COAT,dye,rough:.82},G,{uv:(u,v)=>[.1+u*.22+a,v*.5],shade:(u,v)=>(abs(u-.5)<.10?.62:1.04-.22*abs(u-.5))*(1-.35*ease(.90,1,v))});tube([grip(x+.008,.05,0),grip(x+.007,.05+.5*l*cos(a),.5*l*sin(a)),grip(x-.002,.05+.94*l*cos(a),.94*l*sin(a))],v=>.0017*(1-v*.7),{layer:LEATHER,dye:0xcfc6ae,rough:.6},G,{sides:4,steps:5})}
      for(let k=-6;k<=6;k++)plume(k*.165,.425-.0030*k*k,.036,-.004+.003*(k%2),0xe4dfd2)
      for(let k=-5;k<=5;k++)plume(k*.19,.262-.0020*k*k,.031,.009+.003*(k%2),0x2f6a55)
      surface(20,8,(u,v)=>{const a=(u-.5)*2.3,r=mix(.028,.088,v)*(1+.06*cos(a*9)*v);return grip(.018+.010*sin(v*PI),.040+r*cos(a),r*sin(a))},plate(0x9c8148,RELIEF,.38,.92),G,{tile:[.8,.35]});ball(grip(.030,.092,0),[.006,.014,.014],{layer:IRON,dye:0x3f9f7a,rough:.1},G,{cols:12,rows:8})
      tube([grip(0,-.12,0),grip(0,.0,0),grip(0,.07,0)],v=>.0095+.004*v,{layer:LEATHER,dye:0x3b1a13,rough:.3},G,{sides:9});for(const y of [-.115,-.06,.02])lathe(grip(0,y,0),[[.006,.011,.011],[0,.0145,.0145],[-.006,.011,.011]],plate(0x9c8148,IRON,.36,.92),G,{cols:10,tile:[1,.1]})
      tassel(-.08,0x9b2a24,5)
    }else if(o.weapon==='fan2'){
      surface(22,4,(u,v)=>{const a=u*TAU,r=.105*(1-v);return grip(.0015,.165+r*cos(a)*1.05,r*sin(a))},{layer:SILK,dye:0xefe4d2,rough:.6},G,{closed:true,uv:(u,v)=>[.25+.24*(1-v)*sin(u*TAU),.25+.24*(1-v)*cos(u*TAU)]})
      tube(Array.from({length:17},(_,i)=>{const a=i/16*TAU;return grip(0,.165+.111*cos(a),.106*sin(a))}),.004,{layer:LEATHER,dye:0x5b2b1e,rough:.35},G,{sides:5,steps:32})
      tube([grip(0,-.1,0),grip(0,0,0),grip(0,.06,0)],.0065,{layer:LEATHER,dye:0x5b2b1e,rough:.35},G)
      tassel(-.09,o.dye,5)
    }else if(o.weapon==='scroll'){
      tube([grip(0,-.15,0),grip(0,0,0),grip(0,.15,0)],.021,{layer:WOOL,dye:0xcdb98c,rough:.8},G,{sides:10,tile:[1,2]})
      for(const y of [-.158,.158])tube([grip(0,y-.012,0),grip(0,y+.012,0)],.0135,{layer:LEATHER,dye:0x4b1f16,rough:.35},G,{sides:8,steps:2})
      lathe(grip(0,0,0),[[.013,.0225,.0225],[-.013,.0225,.0225]],{layer:SILK,dye:0x96302a,rough:.6},G,{cols:10})
    }else if(o.weapon==='staff'){
      tube([grip(.004,-.93,0),grip(-.006,-.3,.008),grip(.005,.3,-.006),grip(0,.62,.01),grip(.02,.72,.05),grip(.01,.68,.1)],v=>.014-.003*v,{layer:LEATHER,dye:0x6a4a2c,rough:.75},G,{sides:8,steps:24,tile:[1,8]})
      ball(grip(.01,.6,.05),[.028,.034,.028],{layer:LEATHER,dye:0xa8752e,rough:.5},G)
    }

    // Officers' regalia: beast-faced shoulders, gilt rims, mirrors, scrollwork, a brocade apron.
    // Common soldiers go without; it is how a commander is known across a field.
    if(o.hero){
      const aged=h=>new T.Color(h).lerp(new T.Color(0x8a6a38),.14).getHex(),G=o.hero,gilt=plate(aged(G.gilt||0xd9a441),RELIEF,.38,.92),fine=plate(aged(G.gilt||0xe2b355),IRON,.34,.92),dark=plate(o.robe?new T.Color(G.dark||0x3a3a42).lerp(new T.Color(0x8a8f9a),.30).getHex():rich(o.dye,.62),IRON,.24,.42),gem={layer:IRON,dye:G.gem||0x2f9f74,rough:.08,metal:.15},ivory={layer:LEATHER,dye:0xe8dcc0,rough:.35},cord=cloth(G.cord||0xb02a22,SILK,.5),brocade=cloth(G.panel||o.dye,SILK,.5),silver=plate(0xd5dde2,IRON,.16,.98)
      const line=(path,r,look,bind,steps)=>tube(path,r,look,bind,{sides:6,steps:steps||path.length*3,tile:[1,5]})
      const rimOf=(f,r,look,bind,n=14)=>line(Array.from({length:n+1},(_,i)=>f(i/n)),r,look,bind,n*2)
      // A lion's face raised from one sheet of metal: brow, muzzle, fangs and a curled mane.
      function mask(c,yaw,s,bind,horns=1){
        const cy=cos(yaw),sy=sin(yaw),P_=(x,y,z)=>[c[0]+s*(x*cy+z*sy),c[1]+s*y,c[2]+s*(z*cy-x*sy)],g=(x,y,a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2))
        const H=(x,y)=>{const X=abs(x),r=hypot(x,y*.92),th=atan2(X,y),mane=ease(.74,.95,r);let h=.62*sqrt(max(0,1-min(1,r*r*.62)))+.50*g(X,y,.13,-.30,.30,.24)+.34*g(X,y,0,-.10,.13,.17)+.20*g(X,y,0,.18,.11,.30)+.30*g(X,y-.16*X,.34,.34,.26,.085)+.24*g(X,y,.62,-.10,.17,.24)-.30*g(X,y,.33,.14,.14,.10)+.17*g(X,y,.33,.13,.075,.065)-.36*g(X,y+.25*X,0,-.62,.32,.075)+.16*g(X,y,0,-.80,.20,.10)+.20*g(X,y,.21,-.60,.045,.13);return h+mane*(.10+.13*cos(th*9+r*7)-.42*ease(1.0,1.30,r))}
        surface(30,26,(u,v)=>{const a=(u-.5)*2,b=1-v*2,k=1.28,q=sqrt(max(0,1-.5*b*b)),w=sqrt(max(0,1-.5*a*a)),x=a*q*k,y=b*w*k;return P_(x,y,H(x,y)*.86)},{...gilt,layer:IRON,rough:.36},bind,{tile:[.5,.5],flip:false,shade:(u,v)=>{const a=(u-.5)*2,b=1-v*2,x=a*sqrt(1-.5*b*b)*1.28,y=b*sqrt(1-.5*a*a)*1.28,e=.07,d=(H(x+e,y)+H(x-e,y)+H(x,y+e)+H(x,y-e))/4-H(x,y);return clamp(1-d*7,.28,1.35)}})
        for(const e of [-1,1]){surface(8,6,(u,v)=>{const f=u*TAU,q=v*PI;return P_(e*.33+.072*sin(q)*sin(f),.13+.052*cos(q),H(.33,.13)*.86+.035*sin(q)*cos(f))},gem,bind,{closed:true})
          if(horns)line([P_(e*.42,.62,.42),P_(e*.74,1.00,.30),P_(e*.92,1.38,.02),P_(e*.80,1.70,-.18)],v=>s*.13*(1-v*.82),horns>1?ivory:fine,bind,10)}
      }
      // Scrollwork laid on the breast, in angle and height.
      const scroll=(a0,y0,r0,m,off,turns=1.6,look=fine,bind=B.body,r=.0036)=>o.robe||o.halfrobe?0:line(Array.from({length:20},(_,i)=>{const t=i/19,q=r0*(1-t*.86),g=t*TAU*turns;return on(a0+m*q*cos(g)/.135,y0+q*sin(g),off)}),v=>r*(1.15-v*.4),look,bind,38)
      const armoured=!o.robe,bust=armoured?.047:.036
      if(armoured){
        // Polished mirrors either side of the breastbone, a third on the back.
        const kit=o.kit||0;for(const [a,y,r] of (kit===1?[[.43,1.335,.046],[-.43,1.335,.046],[PI,1.29,.082]]:kit===2?[[PI,1.29,.082]]:[[0,1.315,.060],[PI,1.29,.082]]).filter(q=>!(o.cape&&q[0]===PI))){
          const at=(u,v,h=0)=>{const g=u*TAU,q=on(a+r*v*sin(g)/(girth(body,a,y)+.045),y+r*v*cos(g),bust+(kit===1&&a!==PI?.004:-.004));const n=[sin(a),0,cos(a)];return [q[0]+n[0]*h,q[1],q[2]+n[2]*h]}
          surface(24,5,(u,v)=>at(u,1-v,.007*sqrt(max(0,1-(1-v)**2))+.006),kit===1&&a!==PI?{...dark,layer:RELIEF,rough:.36,metal:.8}:silver,B.body,{closed:true,tile:[1,.4],flip:true})
          rimOf(t=>at(t,1.04,.004),.0062,gilt,B.body,20);rimOf(t=>at(t,.74,.010),.0024,fine,B.body,16)
        }
        for(const m of [-1,1]){scroll(m*.24,1.165,.040,m,bust+.003);scroll(m*.62,1.150,.036,-m,bust+.003);scroll(m*1.05,1.22,.034,m,bust+.003,1.4)
          rimOf(t=>on(m*(.10+1.25*t),1.395-.12*sin(t*PI*.5)+.10*t*t,bust-.012),.0046,fine,B.body,12)}
        // Knotted cords cross from shoulder to girdle.
        if(!o.halfrobe&&!kit)for(const m of [-1,1])rimOf(t=>on(m*(.80-.78*t),1.40-.17*t,bust+.006),.0075,cord,B.body,9)
        if(!o.halfrobe&&!kit)for(const m of [-1,1])rimOf(t=>on(m*(.02+.95*t),1.23-.16*t,bust+.004+.012*sin(t*PI)),.0065,cord,B.body,9)
        if(kit===2){
          // One great embossed plate over the breast, coming to a point above the girdle.
          const edge=a=>1.150+.085*min(1,abs(a)/.95)**1.4,plateB=(u,v,k=0)=>{const a=(u-.5)*2*.98,y=mix(1.405-.030*(1-min(1,abs(a)/.45))**2*0,edge(a),v);return on(a,y,bust+.006+.010*sin(v*PI)*cos(a*1.3)+k)}
          surface(36,16,(u,v)=>plateB(u,v),{...dark,layer:RELIEF,rough:.40},B.body,{uv:(u,v)=>[(u-.5)*1.5+.5,v*.9],flip:false});for(const v of [0,1])rimOf(t=>plateB(t,v,.003),.0062,gilt,B.body,30);for(const e of [0,1])rimOf(t=>plateB(e,t,.003),.0062,gilt,B.body,14);rimOf(t=>plateB(t,.90,.003),.0026,fine,B.body,30)
          rimOf(t=>plateB(.5,t,.004),v=>.0050,fine,B.body,14)
        }
        if(kit===1){const strap={layer:LEATHER,dye:0x3a231a,rough:.5};for(const m of [-1,1])surface(3,12,(u,v)=>on(m*(.60+.10*v)+(u-.5)*.17,mix(1.425,1.10,v),bust-.006),strap,B.body,{tile:[.3,2]});surface(40,3,(u,v)=>on(u*TAU,1.225-.030*v,bust+.002+.004*sin(v*PI)),strap,B.body,{closed:true,tile:[5,.3]});for(const v of [0,1])rimOf(t=>on(t*TAU,1.225-.030*v,bust+.004),.0032,fine,B.body,36)}
        if(kit!==1)ball(on(0,1.315,bust+(kit===2?.024:.012)),[.013,.013,.007],gem,B.body,{cols:12,rows:8});ball(on(0,1.232,bust+.016),[.019,.019,.014],gilt,B.body,{cols:12,rows:8});ball(on(0,1.232,bust+.030),[.0095,.0095,.007],gem,B.body,{cols:9,rows:6})
        if(!kit)for(let k=0;k<5;k++)flow(on(-.03+k*.015,1.215,bust+.014),on(-.05+k*.026,1.115,bust+.018),.010,{layer:STRAND,dye:G.cord||0xb02a22,rough:.8},B.body,{steps:5,bow:0})
      }else for(const m of [-1,1]){scroll(m*.55,1.33,.040,m,bust);scroll(m*.95,1.22,.036,-m,bust)}
      // Standing collar, open at the throat.
      const stand=(u,v,k=0)=>{const a=.80+u*(TAU-1.60),b=on(a,1.458,.008),lift=.030+.022*max(0,-cos(a));return [b[0]*(1+.03*v)+k*sin(a),1.450+lift*v,b[2]*(1+.06*v)-.010*v+k*cos(a)]}
      surface(34,4,(u,v)=>stand(u,v),armoured?dark:brocade,B.body,{tile:[4,.4]});surface(34,4,(u,v)=>stand(u,v,-.006),brocade,B.body,{tile:[4,.4],flip:true});rimOf(t=>stand(t,1),.0058,gilt,B.body,26);rimOf(t=>stand(t,.12,.003),.0036,fine,B.body,26)
      if(o.scarf){const sc=cloth(o.scarf,LINEN,.8),ringS=(a,b,k=0)=>{const dip=.034*max(0,cos(a))**2,r=girth(body,a,1.44)*.80+.030,w=.022*(1+.16*sin(a*6+b*2));return [(r+w*sin(b)*1.25)*sin(a)*1.02,1.462-dip+w*cos(b)*1.15,(r+w*sin(b)*1.25+.006)*cos(a)]}
        surface(56,10,(u,v)=>ringS(u*TAU,v*TAU),sc,B.body,{closed:true,tile:[4,.6],shade:(u,v)=>.80+.24*sin(u*TAU*6+v*TAU*2)});ball(on(0,1.418,bust+.030),[.026,.022,.018],sc,B.body);for(const [m,l] of [[-1,.17],[1,.12]])flow(on(m*.04,1.410,bust+.026),on(m*.22,1.410-l,bust+.020),.046,sc,B.body,{bow:-.012,twist:m*.3})}
      // Girdle clasp and the apron below it.
      const waist=girth(body,0,1.02)
      if(!o.open){const lift=o.halfrobe?.076:armoured?.060:.044,strap={layer:LEATHER,dye:0x3a231a,rough:.5},yb=1.018,hb=o.woman?.030:.036
        surface(56,5,(u,v)=>on(u*TAU,yb+hb*(1-2*v),lift+.007*sin(v*PI)),strap,B.body,{closed:true,tile:[6,.5]})
        for(const e of [-1,1])line(Array.from({length:37},(_,i)=>on(i/36*TAU,yb+e*hb,lift+.003)),.0042,fine,B.body,60)
        for(let k=0;k<(o.woman?14:16);k++){const n=o.woman?14:16,a=(k+.5)/n*TAU,w=TAU/n*.40;surface(6,6,(u,v)=>{const x=(u-.5)*2,y=(.5-v)*2,q=max(abs(x),abs(y));return on(a+w*x,yb+hb*.74*y,lift+.008+.006*ease(1,.80,q))},{layer:LEATHER,dye:0x55423a,rough:.46,metal:.12},B.body,{tile:[.5,.5],flip:true,shade:(u,v)=>max(abs(u-.5),abs(v-.5))>.36?.62:1.05});ball(on(a,yb,lift+.016),[.0088,.0088,.0062],fine,B.body,{cols:9,rows:6});for(const q of [-1,1])ball(on(a+q*w*.78,yb,lift+.015),[.0028,.0028,.0022],fine,B.body,{cols:6,rows:4})}}
      if(!o.open)mask([0,1.022,waist+(o.halfrobe?.080:armoured?.064:.048)],0,o.woman?.036:.046,B.body,0)
      const apron=(u,v,k=0)=>{const w=WAR?mix(.072,.112,v):mix(.066,.088,v),x=(u-.5)*2*w,y=mix(.985,o.robe?.40:mounted?.70:.36,v)-.028*v*(1-abs(u-.5)*2),z=mix(waist+.052,(mounted?.32:WAR?.318:.262)+.02,ease(0,1,v))-.35*x*x*6+.006*sin(u*9+v*5)*v+k;return [x,y,z]}
      surface(10,16,(u,v)=>apron(u,v),WAR?cloth(G.panel||rich(o.dye,.8),VINE,.5):brocade,hung,{tile:[1.6,2.6],flip:true,shade:(u,v)=>.86+.16*v});surface(10,16,(u,v)=>apron(u,v,-.004),cloth(o.under,SILK,.6),hung,{tile:[1,3]})
      for(const e of [0,1])rimOf(t=>apron(e,t,.002),WAR?.0085:.0052,WAR?gilt:fine,hung,14);rimOf(t=>apron(t,1,.002),WAR?.0095:.0060,gilt,hung,10);if(WAR)for(const e of [.13,.87])rimOf(t=>apron(e,.03+t*.92,.003),.0032,fine,hung,14)
      for(const [v0,r] of [[.30,.034],[.62,.040]])for(const m of [-1,1])line(Array.from({length:18},(_,i)=>{const t=i/17,q=r*(1-t*.8),g=t*TAU*1.45,p=apron(.5+m*(.02+q*sin(g)*.0+(r-q*cos(g))*.0)/.16+m*q*sin(g+.6)/.17,v0+q*cos(g+.6)/.56,.005);return p}),v=>.0030,fine,hung,34)
      for(let k=0;k<9;k++){const u=(k+.5)/9,p=apron(u,1,.001);flow(p,[p[0]*1.04,p[1]-.055,p[2]+.004],.018,{layer:STRAND,dye:G.cord||0xb02a22,rough:.8},hung,{steps:4,bow:0})}
      // Jade and tassels swing at the hips.
      for(const m of [-1,1]){const p=on(m*.72,1.0,.062);line([p,[p[0]*1.06,.90,p[2]+.030],[p[0]*1.10,.83,p[2]+.046]],.0030,cord,fall,8);const c=[p[0]*1.11,.805,p[2]+.052];surface(12,5,(u,v)=>{const a=u*TAU,b=v*TAU;return [c[0]+(.019+.0065*cos(b))*sin(a),c[1]+(.019+.0065*cos(b))*cos(a),c[2]+.006*sin(b)]},gem,fall,{closed:true});for(let k=0;k<6;k++)flow([c[0]+(k-2.5)*.0036,c[1]-.024,c[2]],[c[0]+(k-2.5)*.0075,c[1]-.125,c[2]+.008],.010,{layer:STRAND,dye:G.cord||0xb02a22,rough:.8},fall,{steps:5,bow:0})}
      if(armoured){
        // Gilt edges on the thigh guards, and long coat-tails behind.
        for(const [a,b,hem] of (WAR&&!mounted?[[.23,1.22,.655],[1.36,2.46,.70],[-1.22,-.23,.655],[-2.46,-1.36,.70]]:[[.16,1.28,.6],[1.36,2.5,.645],[-1.28,-.16,.6],[-2.5,-1.36,.645]])){const h=hem+(mounted?.02:0),flare=mounted?[.38,.36]:WAR?[.350,.305]:[.275,.240],at=(u,v)=>{const k=a+u*(b-a),y=mix(1.03,h,v),r=max(girth(body,k,max(.8,y))+.036,mix(girth(body,k,1.03)+.032,hypot(flare[0]*sin(k),flare[1]*cos(k)),v))+.017;return [r*sin(k),y,r*cos(k)]};rimOf(t=>at(t,1.0),.0105,gilt,fall,14);rimOf(t=>at(t,.86),.0040,fine,fall,14);for(let k=0;k<38;k++){const q=at((k+.5)/38,1);flow(q,[q[0]*1.035,q[1]-.050-.008*(k%2),q[2]*1.035],.0125,{layer:STRAND,dye:G.gilt||0xd9b458,rough:.62},fall,{steps:3,bow:0})}for(const c0 of [.24,.76]){const m=c0<.5?1:-1;line(Array.from({length:16},(_,i)=>{const t=i/15,r=.105*(1-t*.8),g=t*TAU*1.35;return at(c0+m*r*sin(g)*1.15,.60+r*cos(g)*1.3)}),v=>.0044*(1.1-v*.5),fine,fall,30)};for(const e of [0,1])rimOf(t=>at(e,t),.0078,gilt,fall,12);if(!mounted){const c=at(.5,.90);ball(c,[.017,.017,.010],gilt,fall,{cols:10,rows:6})}}
        const W=J['wrist.L'],L=J['lowerarm01.L'],K=J['lowerleg01.L'],F=J['foot.L']
        for(const s of [-1,1]){
          const S=J['upperarm01.L'],[arm,elbow]=armBone(s),wide=body==='heavy'?1.12:o.woman?.84:1,held=(q,u,v)=>[[arm,mix(.5,.9,v??.5)],[B.body,mix(.5,.1,v??.5)]],bare=o.halfrobe&&s>0
          if(!bare){
            // Three great plates, each flaring past the last.
            for(let j=0;j<3;j++){const lame=(u,v,k=0)=>{const a=(u-.5)*(2.7-j*.12),r=(.106+j*.018)*wide+.036*v+k,drop=.040-j*.052-.062*v+.020*cos(a*1.6)*v;return [s*(S[0]-.014+r*cos(a)*(1.02+.10*v)),S[1]+drop+(1-v)*.012,S[2]+r*1.14*sin(a)]}
              surface(18,5,(u,v)=>lame(u,v),j%2?dark:armour,held,{tile:[1.1,.25],flip:s>0,shade:(u,v)=>.82+.22*v});surface(18,3,(u,v)=>lame(u,v,-.006),dark,held,{flip:s<0});rimOf(t=>lame(t,1,.001),.0088,gilt,held,16);for(const e of [0,1])rimOf(t=>lame(e,t,.001),.0060,gilt,held,6)}
            if(o.boss){const c=[s*(S[0]+.052*wide),S[1]+.060,S[2]+.012];ball(c,[.040*wide,.034*wide,.046*wide],{...gilt},held,{cols:16,rows:10,tile:[.7,.4]});ball([c[0]+s*.030,c[1]+.012,c[2]+.012],[.013,.013,.013],gem,held,{cols:9,rows:6})}
            else mask([s*(S[0]+.074*wide),S[1]+.052,S[2]+.012],s*1.15,(G.mask||.052)*wide,held,G.horns??2)
          }
          // Winged vambraces.
          const cuff=(u,v,grow=0)=>{const y=mix(L[1]-.035,W[1]+.010,v),a=u*TAU,r=mix(.062*wide,.041,v)+grow;return [s*mix(L[0],W[0],mix(.13,.97,v))+r*sin(a)*.96,y,mix(L[2],W[2],v)+r*cos(a)]}
          surface(18,8,(u,v)=>cuff(u,v,.002*(v*4%1)),dark,elbow,{closed:true,tile:[1.2,.75]});for(const v of [0,.5,1])rimOf(t=>cuff(t,v,.003),v===.5?.0032:.0056,gilt,elbow,14)
          for(let k=-1;k<=1;k++)line([cuff(.25*s+.5-.25*s*0+k*.09+(s>0?-.25:.25)*0,.10,.004),cuff(.5+k*.05,.02,.030),cuff(.5+k*.07,-.22,.030)],v=>.0085*(1-v*.8),fine,elbow,7)
          // Knee masks, greave ridge and gilt toes.
          const [,shin,foot]=legBone(s);if(!mounted||1){mask([s*K[0],K[1]+.012,K[2]+.074],s*.12,.031,shin,1)
            const g=(u,v,k=0)=>{const a=(u-.5)*3.0,y=mix(K[1]-.03,F[1]+.055,v),t=(K[1]-y)/(K[1]-F[1]),r=mix(WAR?.098:.082,WAR?.066:.060,v)+.012*sin(min(1,v*1.6)*PI)+.014*max(0,cos(a*2))**6+k;return [s*mix(K[0],F[0],t)+r*sin(a),y,mix(K[2],F[2],t)-.004+r*cos(a)*1.08+.012*(1-v)]}
            surface(16,10,(u,v)=>g(u,v),dark,shin,{tile:[.8,1.05]});for(const v of [0,1])rimOf(t=>g(t,v,.002),WAR?.0088:.0052,gilt,shin,12);for(const e of [0,1])rimOf(t=>g(e,t,.002),WAR?.0066:.0040,gilt,shin,8);if(WAR){for(const v of [.30,.52,.74])rimOf(t=>g(.18+.64*t,v+.13*(1-abs(t-.5)*2),.003),.0050,fine,shin,10);for(const y of [.05,.62,.93])surface(18,2,(u,v)=>{const q=g(.5,y+v*.05,0),a=u*TAU,yy=q[1],t=(K[1]-yy)/(K[1]-F[1]),r=mix(.088,.060,y);return [s*mix(K[0],F[0],t)+r*sin(a),yy,mix(K[2],F[2],t)-.004+r*cos(a)]},{layer:LEATHER,dye:0x2a1712,rough:.45},shin,{closed:true,tile:[4,.2]});for(let j=0;j<4;j++){const z0=mix(.005,.112,j/3),h=mix(.128,.070,(j/3)**.7),w=mix(.050,.047,j/3),lam=(u,v,k=0)=>{const a=(u-.5)*PI,z=z0+v*.046;return [s*F[0]+s*.03*(z+.075)/.275+(w+.004*v+k)*sin(a),.022+(h-.030*v+k-.022)*cos(a)**.8,z+.006*cos(a)]};surface(14,3,(u,v)=>lam(u,v),dark,foot,{tile:[.7,.2],flip:true});rimOf(t=>lam(t,1,.001),.0042,gilt,foot,12)}}rimOf(t=>g(.5,t,.004),.0036,fine,shin,8)}
          line([[s*F[0]-.034,.030,.120],[s*F[0]-.024,.048,.172],[s*F[0]+s*.004,.054,.192],[s*F[0]+.032,.048,.172],[s*F[0]+.042,.030,.120]],WAR?.0085:.0050,gilt,foot,14)
        }
      }
      if(o.cape){
        // The cape carries a gilt border and a coiled crest.
        const long=mounted?.82:1.17*o.cape,sheet=(u,v,k=.006)=>{const a=(u-.5)*2,th=PI-a*1.55,top=on(th,1.432-.012*abs(a),o.fur?.075:.05),t=ease(0,1,v**.75),spread=mounted?.46:.53,fold=cos(a*PI*3.6+.5*sin(v*3))+.4*cos(a*PI*7.3+1),x=mix(top[0],a*spread,t),z=mix(top[2],(WAR?-.27:-.2)-.11*v+.07*a*a-(mounted?.22*v:0),t);return [x+.012*v*sin(a*9),mix(top[1],1.43-long,v**1.04)+.03*v*a*a+.01*v*fold,z-.024*(.2+v)*fold*(v>.02?1:0)-k]},hang=q=>{const t=ease(1.42,1.22,q[1]);return [[B.body,1-t],[B.cape,t]]}
        rimOf(t=>sheet(t,.945),.0075,gilt,hang,40);for(const e of [.012,.988])rimOf(t=>sheet(e,.03+t*.96,.002),.0052,fine,hang,20)
        for(const m of [-1,1]){line(Array.from({length:26},(_,i)=>{const t=i/25,q=.27*(1-t*.86),g=t*TAU*1.7+(m<0?PI:0);return sheet(.5+q*sin(g)*.62,.50+q*cos(g)*.62,.010)}),v=>.0085*(1.1-v*.6),fine,hang,60);for(let k=0;k<5;k++){const t=k/5,q=.27*(1-t*.86),g=t*TAU*1.7+(m<0?PI:0),A=.5+q*sin(g)*.62,C=.5+q*cos(g)*.62;line([sheet(A,C,.012),sheet(A+.05*sin(g+.7),C+.04*cos(g+.7),.013),sheet(A+.07*sin(g+1.5),C+.055*cos(g+1.5),.012)],v=>.0060*(1-v*.8),fine,hang,8)}}
        for(const s of [-1,1])mask(on(s*.98,1.422,o.fur?.088:.066),s*.8,.024,B.body,0)
      }
      if(o.halfrobe){
        // A war-robe over one shoulder: the left side in silk, the sword arm in bare armour.
        const robe=cloth(o.robeDye||o.dye,o.weave||DRAGON,.58),lapel={layer:VINE,dye:o.hero.panel===0x7c1f1a?0x6b2a22:o.hero.panel||0x6b2a22,rough:.6},cut=y=>-.62+1.05*ease(1.0,1.45,y),coat=(u,v,k=0)=>{const y=mix(1.468,1.0,v),a=mix(cut(y),PI+.35,u);return on(a,min(1.46,y),.062+.010*noise(u*14,y*16)*v+k)}
        surface(34,14,(u,v)=>coat(u,v),robe,B.body,{uv:(u,v)=>[.10+u*1.9,.02+v*.92],shade:(u,v)=>.86+.18*sin(u*22+v*4)});surface(4,22,(u,v)=>coat(.004+u*.115,v,.0055+.002*sin(u*PI)),lapel,B.body,{uv:(u,v)=>[v*2.6,u]});rimOf(t=>coat(.119,t,.008),.0040,fine,B.body,18);rimOf(t=>coat(0,t,.003),.0085,gilt,B.body,18);0
        const S=J['upperarm01.L'],L=J['lowerarm01.L'],W=J['wrist.L']
        const slv=(u,v,k=0)=>{const y=mix(S[1]+.045,W[1]+.035,v),c=y>L[1]?mix(S[0],L[0],clamp((S[1]-y)/(S[1]-L[1]))):mix(L[0],W[0],(L[1]-y)/(L[1]-W[1])),a=u*TAU,back=max(0,-cos(a)),r=(.074+.030*sin(clamp(v*2.2)*PI*.5)+.020*v+.006*noise(y*30,a*1.4))*ease(-.10,.10,v)+k;return [c-.010+r*sin(a),y-.05*back*ease(.5,1,v),r*cos(a)*1.05-.21*ease(.25,1,v)*back**1.4]}
        surface(26,20,(u,v)=>slv(u,v),robe,sleeve(1,L[1]),{closed:true,tile:[1.3,1.15],shade:(u,v)=>.84+.2*sin(u*17+v*6)**2});surface(26,2,(u,v)=>slv(u,.90+v*.10,.004),lapel,sleeve(1,L[1]),{closed:true,uv:(u,v)=>[u*3,v]});rimOf(t=>slv(t,1,.004),.0058,gilt,sleeve(1,L[1]),24)
        for(const [y0,r0] of [[1.33,.050],[1.16,.044]])scroll(.95,y0,r0,1,.072,1.8);scroll(.42,1.10,.034,-1,.070)
        for(const [a,b] of [[.42,1.5],[1.6,2.9]])drape({top:1.03,hem:mounted?.60:.34,off:.050,flare:mounted?[.38,.36]:[.325,.285],look:robe,folds:7,amp:.016,from:a,to:b,cols:14,tile:[1.2,1.1]})
        for(const e of [.42,1.5])rimOf(t=>{const y=mix(1.03,mounted?.60:.34,t),r=mix(girth(body,e,1.03)+.052,hypot((mounted?.38:.325)*sin(e),(mounted?.36:.285)*cos(e))+.012,ease(0,1,t));return [r*sin(e),y,r*cos(e)]},.0052,fine,fall,14)
      }
      if(o.hat==='cloth'){
        // The war-hood: an embossed crown over green silk, falling to the shoulders behind a brocade hem.
        const hood=cloth(o.dye,DRAGON,.6),lining=cloth(0x4a1d1a,SILK,.7),hem={layer:VINE,dye:id===1?0x6b2a22:o.hero.panel||0x6b2a22,rough:.55},crown={...gilt,dye:0xd8c69a,layer:RELIEF,rough:.44,metal:.70},held=q=>{const t=ease(1.42,1.54,q[1]);return [[B.neck,t],[B.body,1-t]]}
        const brow=a=>1.652+.020*max(0,cos(a*1.0))**2-.018*Math.exp(-((a/.16)**2)),dome=(a,v,k=0)=>{const y0=brow(a),t=v*PI*.5,q=ring(a,y0,.022+k),c0=[0,.022];return [mix(c0[0],q[0],cos(t)**.82),y0+(1.792+k-y0)*sin(t),mix(c0[1],q[2],cos(t)**.82)]}
        surface(60,14,(u,v)=>dome((u-.5)*TAU,v),hood,B.neck,{closed:true,tile:[1.4,.5]})
        // Front plate with a peak, its edge rolled over.
        const edge=v=>1.42*(1-v)**.55,plateAt=(u,v,k=0)=>dome((u-.5)*2*edge(v),v*.93,.006+.004*Math.exp(-(((u-.5)*9)**2))+k)
        surface(40,18,(u,v)=>plateAt(u,v),crown,B.neck,{uv:(u,v)=>[(u-.5)*1.0*edge(v)/1.42+.5,v*.62],flip:false})
        for(const e of [0,1])rimOf(t=>plateAt(e,t*.97,.002),.0050,fine,B.neck,18);rimOf(t=>plateAt(t,0,.003),.0066,gilt,B.neck,30);rimOf(t=>plateAt(t,.13,.002),.0024,fine,B.neck,30)
        rimOf(t=>plateAt(.5,t,.004),v=>.0058*(1-.4*v),fine,B.neck,16)
        // Phoenix wings either side of the jewel.
        for(const m of [-1,1])for(let k=0;k<5;k++)line(Array.from({length:7},(_,i)=>{const t=i/6;return dome(m*(.10+t*(.62-.05*k)),.17+.055*k+t*(.05+.085*k)-.05*t*t,.016-.006*t)}),v=>.0068*(1-v*.8),fine,B.neck,12)
        ball(dome(0,.20,.018),[.0135,.0175,.008],gem,B.neck,{cols:14,rows:10});rimOf(t=>{const p=dome(0,.20,.019);return [p[0]+.0165*sin(t*TAU),p[1]+.0205*cos(t*TAU),p[2]]},.0032,fine,B.neck,18)
        surface(16,10,(u,v)=>{const a=u*TAU,r=(.030-.006*v)*(1+.12*cos(a*5));return [r*sin(a),1.785+.040*sin(v*PI*.5),-.004-.030*v+r*cos(a)*(1-v*.5)]},hood,B.neck,{closed:true,tile:[1,.3]});lathe([0,1.786,-.004],[[.007,.031,.031],[0,.035,.035],[-.007,.032,.032]],gilt,B.neck,{cols:18,tile:[2,.1]})
        const fallAt=(u,v,k=0)=>{const a=1.12+u*(TAU-2.24),b=max(0,-cos(a)),y0=1.668,y=mix(y0,1.418-.050*b,v**.92),q=ring(a,1.655,.020+k),t=ease(.05,1,v),wide=.176+.018*cos(a*7+1)*v+.006*cos(a*13),x=mix(q[0],wide*sin(a)*1.06,t),z=mix(q[2],.012+wide*cos(a)*.92,t);return [x+k*sin(a),y,z+k*cos(a)]}
        surface(52,14,(u,v)=>fallAt(u,v),hood,held,{tile:[2.2,.9],shade:(u,v)=>.80+.22*cos((1.12+u*(TAU-2.24))*7+1)*v});surface(52,14,(u,v)=>fallAt(u,v,-.004),lining,held,{tile:[3,1],flip:true,shade:()=>.7})
        for(const e of [0,1]){surface(2,16,(u,v)=>fallAt(e?1-u*.045:u*.045,v,.003),hem,held,{uv:(u,v)=>[v*2.0,u]});rimOf(t=>fallAt(e,t,.003),.0036,fine,held,16)}
        surface(52,2,(u,v)=>fallAt(u,.90+v*.10,.003),hem,held,{uv:(u,v)=>[u*6,v]});rimOf(t=>fallAt(t,1,.003),.0036,fine,held,44)
      }
      if(o.beard==='long'){
        // The beard of beards: to the breastbone and past it.
        for(let j=0;j<8;j++)for(let i=0;i<27;i++){
          const f=(i/26-.5)*2+(j%2)*.04,a=abs(f),r1=noise(i*3,j*5),r2=noise(i*7+j,j*3),y=mouth-.0215-(1-f*f)*.004-j*.0036+a**1.7*.058,q=jaw(f*1.38,y),x=q[0],z=q[2],l=mix(.50-.12*f*f,.10,ease(.50,.92,a))*(1-.045*j)*(1+.16*r1),out=girth(body,x*1.6,1.30)+.074+.040*(1-f*f)*(1-j*.12),t=ease(.10,.30,l)
          tress([x,y,z+.001],[x*1.52+.012*r2,y-l*.38,mix(z+.014,max(z+.034,out),t)-j*.006],[x*mix(.98,1.12,t)+.034*r2,y-l,mix(z+.004,out-.012,t)-j*.007+.012*r1],1*(.0150+.007*abs(r2)),strands,12,f*.8)}
        // Loose hair from the temples, over the shoulders and down the breast.
        for(const m of [-1,1])for(let k=0;k<11;k++){const e=k/10,r=noise(k*5,m*3),y1=1.20+.20*e*e+.05*r,x1=m*(.105+.055*e+.018*r),z1=girth(body,x1*2.6,1.32)+.085-.030*e;lock([m*(.070+.008*e),1.655-.012*e,.088-.030*e],[m*(.128+.030*e+.012*r),1.48,.110-.020*e],[x1,y1,min(.24,z1)],.019,0,4,k*2.3+m*7,m*.9,14,.35)}
      }
      if(bald){for(const s of [-1,1])for(let k=0;k<7;k++){const e=k/6,z=.088-.034*e;tress([s*(.070+.004*e),1.668-.006*e,z],[s*(.081+.006*e+.002*noise(k,s)),1.575,z+.006],[s*(.073+.010*e+.004*noise(k*3,s)),1.475-.035*e+.012*noise(k*2,1),z-.004],.0085,strands,8,s*1.1)}
        // A gilt brow crest with wings, over the plain helmet.
        const hs=o.helm||0;if(hs===1){const dm=(a,v,k=0)=>{const t=v*PI*.5,q=ring(a,1.664,.026+k);return [q[0]*cos(t)**.8,1.664+(.106+k)*sin(t),.031+(q[2]-.031)*cos(t)**.8]},edge=v=>1.15*(1-v)**.6,pl=(u,v,k=0)=>dm((u-.5)*2*edge(v),v*.95,.004+k);surface(32,14,(u,v)=>pl(u,v),{...gilt,dye:new T.Color(o.metal||0xb0a080).lerp(new T.Color(0xd8c8a0),.45).getHex(),rough:.44,metal:.72},B.neck,{uv:(u,v)=>[(u-.5)*edge(v)+.5,v*.6]});for(const e of [0,1])rimOf(t=>pl(e,t*.97,.002),.0048,fine,B.neck,16);rimOf(t=>pl(t,0,.003),.0060,gilt,B.neck,26);for(const m of [-1,1])for(let k=0;k<4;k++)line(Array.from({length:6},(_,i)=>{const t=i/5;return dm(m*(.12+t*(.62-.06*k)),.16+.06*k+t*(.05+.09*k),.016-.005*t)}),v=>.0066*(1-v*.8),fine,B.neck,10)}
        if(hs===2)for(const m of [-1,1]){line([ring(m*.62,1.700,.012),ring(m*.80,1.745,.050),ring(m*.70,1.815,.072),ring(m*.42,1.872,.050)],v=>.0150*(1-v*.88),ivory,B.neck,14);ball(ring(m*.62,1.700,.014),[.020,.020,.020],gilt,B.neck,{cols:10,rows:7})}
        if(hs===2)mask(ring(0,1.700,.026),0,.030,B.neck,0)
        if(hs===3){line([[0,1.785,.031],[0,1.84,.031],[0,1.90,.030]],v=>.0085*(1-v*.8),fine,B.neck,9);const tuft={layer:STRAND,dye:o.plume,rough:.8};for(let k=0;k<16;k++){const a=k*2.4;tress([.004*sin(a),1.835,.03+.004*cos(a)],[.045*sin(a),1.845,.03+.045*cos(a)],[.062*sin(a),1.735+.02*cos(k*3),.03+.066*cos(a)],.030,tuft,7)}}
        if(!hs||o.hat==='pheasant')for(const m of [-1,1])for(let k=0;k<(o.hat==="pheasant"?2:4);k++)line([ring(m*(.18+k*.10),1.668+k*.004,.030),ring(m*(.42+k*.20),1.712+k*.030,.046),ring(m*(.72+k*.24),1.775+k*.030,.050-.004*k)],v=>.0082*(1-v*.85),fine,B.neck,9)
        if(hs!==2){ball(ring(0,1.682,.036),[.017,.021,.010],gilt,B.neck,{cols:12,rows:8});ball(ring(0,1.682,.045),[.0085,.011,.006],gem,B.neck,{cols:9,rows:6})}for(const y of [1.650,1.735])line(Array.from({length:21},(_,i)=>ring((i/20-.5)*TAU,y,y>1.7?.012:.020)),.0030,fine,B.neck,40)
      }
      if(o.hat==='band'||o.hat==='tail'||o.hat==='brow'&&o.quills){for(const m of [-1,1])for(let k=0;k<2;k++)line([ring(m*.10,1.672,.020),ring(m*(.34+k*.1),1.700+k*.024,.026),ring(m*(.62+k*.18),1.712+k*.045,.022)],v=>.0062*(1-v*.8),fine,B.neck,8);ball(ring(0,1.676,.024),[.0125,.016,.007],gem,B.neck,{cols:10,rows:7})}
      // Weapons fit for their bearers.
      const beastAt=(y,s)=>{const c=grip(0,y,0);mask(c,0,s,G_,2)},G_=B.gear
      if(o.weapon==='glaive'){flat([[.78,-.030,-.075],[.84,-.030,-.120],[.90,-.022,-.075]],blade,.006);beastAt(.735,.034);line([[.80,.01],[.92,.045],[1.05,.075],[1.18,.080],[1.27,.060]].map(([y,z])=>[g[0]+.0085,g[1]+y,g[2]+z]),.0030,fine,G_,14);line([[.80,.01],[.92,.045],[1.05,.075],[1.18,.080],[1.27,.060]].map(([y,z])=>[g[0]-.0085,g[1]+y,g[2]+z]),.0030,fine,G_,14)}
      else if(['serpent','spear','halberd'].includes(o.weapon)){beastAt(.835,.026);for(const m of [-1,1])line([grip(0,.86,m*.02),grip(0,.90,m*.07),grip(0,.985,m*.085)],v=>.0090*(1-v*.85),fine,G_,9)}
      if(['glaive','serpent','spear','halberd'].includes(o.weapon)){for(const y of [-.62,-.40,-.05,.25,.52])lathe(grip(0,y,0),[[.016,.0135,.0135],[.008,.0195,.0195],[-.008,.0195,.0195],[-.016,.0135,.0135]],gilt,G_,{cols:10,tile:[1,.1]});line([grip(0,-.84,0),grip(0,-.93,0),grip(0,-1.0,0)],v=>.020*(1-v*.85),gilt,G_,6);tassel(.68,G.cord||0xb02a22,13)}
    }
    if(o.weapon==='swords'){scabbard(1);scabbard(1,1)}
    if(['sword','spear'].includes(o.weapon)&&!mounted)scabbard(1)

    if(mounted)saddle(w,id,o,metal,cast,braid,armour)
    return w.finish()
  }

  function saddle(w,id,o,metal,cast,braid,armour){
    const {surface,scan,tube,ball,lathe}=w
    const coats=[0xd8d0c2,0x7c2f1d,0x2b2422,0xe2ddd3,0x6d4a2f,0xe2ddd3,0x6b4b35,0x8a5a38,0x5a3a28,0x7a4a2d,0x2c2624,0x86613f,0xb9a78e,0x8d2f1c]
    const fur=coats[id]??[0x6d4a2f,0x4d3324,0x86613f,0x3a2a22][id%4],pale=[0,3,5,12].includes(id)
    const mane={layer:STRAND,dye:pale?0xa79e90:0x1b1512,rough:.6},hoof={layer:LEATHER,dye:0x2a2420,rough:.45}
    const J=parts.horse,joint=read(J.joint,Uint8Array),weight=read(J.weight,Uint8Array)
    const names={0:'horse',1:'mane'}
    const color=new T.Color(fur),dark=new T.Color(pale?0x8d857a:0x1c1512),eyeAt=[.062,1.728,1.045]
    for(const s of [1,-1]){
      const bones=[B.horse,B.mane,...(s>0?[B.thFL,B.knFL,B.thBL,B.knBL]:[B.thFR,B.knFR,B.thBR,B.knBR])]
      const tones=new Map()
      const look=q=>{
        if(q[1]<.052)return hoof
        // Points: darker cannons, muzzle and eye sockets.
        const t=clamp(max(ease(.62,.3,q[1])*.85,ease(1.17,1.24,q[2])*.7,ease(.045,.01,hypot(abs(q[0])-.07,q[1]-1.712,q[2]-1.052))*.6)),k=Math.round(t*12)
        if(!tones.has(k))tones.set(k,{layer:COAT,rough:.5,tone:[mix(color.r,dark.r,k/12),mix(color.g,dark.g,k/12),mix(color.b,dark.b,k/12)]})
        return tones.get(k)
      }
      scan('horse','man',look,(q,i)=>[0,1,2].map(k=>[bones[joint[i*3+k]],weight[i*3+k]]),{mirror:s<0,uv:q=>[q[2]*1.9+q[0]*.7,-q[1]*1.9+q[0]*.9],shade:q=>.62+.4*ease(.75,1.15,q[1])+(q[1]<.75?.3*ease(.75,.5,q[1]):0)})
      ball([s*(near(eyeAt[1],eyeAt[2])-.006),eyeAt[1],eyeAt[2]],[.013,.0165,.021],{layer:LEATHER,dye:0x120c09,rough:.06},B.mane,{cols:9,rows:6})
      surface(6,6,(u,v)=>{const a=(u-.5)*3.4,r=.027*(1-v)**.7*(.4+.6*sin(min(1,v*2+.3)*PI*.5));return [s*(.045+.022*v)+r*1.15*sin(a)*.8,1.83+.145*v,.905+.02*v+r*1.15*cos(a)*.6]},{layer:COAT,tone:[color.r*.8,color.g*.8,color.b*.8],rough:.7},B.mane)
      const strap={layer:LEATHER,dye:0x351d16,rough:.45}
      const on=(y,z,k=.004)=>[s*(near(y,z)+k),y,z],face=[on(1.79,.94),on(1.7,1.0),on(1.6,1.09),on(1.52,1.17)]
      tube(face,.0068,strap,B.mane,{steps:14})
      tube([on(1.52,1.17),on(1.55,1.2),[0,near(0,1.215,true)+.004,1.215]],.0068,strap,B.mane,{steps:8})
      tube([on(1.52,1.17),on(1.47,1.15),[0,1.435,1.13]],.0065,strap,B.mane,{steps:8})
      tube([on(1.79,.94),on(1.79,1.0),[0,near(0,1.02,true)+.004,1.02]],.0068,strap,B.mane,{steps:8})
      for(const p of [face[1],face[3]])ball([p[0]+s*.004,p[1],p[2]],[.009,.014,.014],metal,B.mane,{cols:8,rows:6})
      // Reins run to the pommel.
      tube([on(1.5,1.16),on(1.44,.86,.02),on(1.47,.6,.02),[s*.05,1.6,.27]],.0055,strap,q=>{const t=ease(.4,.8,q[2]);return [[B.horse,1-t],[B.mane,t]]},{steps:20})
      // Breast and crupper straps with tassels.
      const side=(y,z)=>[s*(near(y,z)+.008),y,z],chest=[[0,1.06,.715],side(1.07,.66),side(1.1,.55),side(1.17,.38),side(1.24,.16)],rump=[[0,1.27,-.825],side(1.25,-.76),side(1.24,-.6),side(1.25,-.4),side(1.27,-.22)]
      for(const path of [chest,rump])tube(path,.0125,{...strap,dye:0x6b2219},B.horse,{steps:20,tile:[1,6]})
      for(const [i,p] of [...chest.slice(0,4),...rump.slice(1)].entries()){
        if(p[0])ball([p[0]*1.03,p[1],p[2]+(p[2]>.6?.012:0)],[.017,.017,.013],cast,B.horse,{cols:8,rows:6})
        if(p[0])surface(3,4,(u,v)=>[p[0]*1.06+(p[2]>.6?(u-.5)*.045:s*.006),p[1]-.014-.115*v,p[2]+(p[2]>.6?.02:(u-.5)*.045)],{layer:STRAND,dye:0xa42d22,rough:.85},B.horse,{uv:(u,v)=>[i*.21+u*.2,.15+v*.8]})
      }
      // Stirrup leathers hang below the saddle flap.
      tube([side(1.27,.12),[s*.36,1.05,.24],[s*.375,.86,.29]],.0078,strap,B.horse,{steps:10})
      tube(Array.from({length:9},(_,i)=>{const a=i/8*TAU;return [s*(.378+.045*sin(a)),.815+.055*cos(a),.3]}),.0065,metal,B.horse,{steps:16,sides:5})
    }
    const over=(a,z,off)=>{const r=flank(a,z)+off;return [r*sin(a),1.1+r*cos(a),z]}
    const blanket=(u,v,k=0)=>{const a=(u-.5)*4.1,e=abs(u-.5)*2;return over(a,mix(-.4,.3,v)*(1-.06*e*e)-.03,.02+k+.004*cos(v*9+a*3))}
    surface(28,14,(u,v)=>blanket(u,v),{layer:SILK,dye:o.dye,rough:.7},B.horse,{tile:[2.4,1.6]})
    for(const e of [0,1])surface(28,1,(u,v)=>blanket(u,e?.945+v*.06:-.005+v*.06,.004),braid,B.horse,{uv:(u,v)=>[u*13,v]})
    for(const e of [0,1])surface(1,14,(u,v)=>blanket(e?.965+u*.038:-.003+u*.038,v,.004),braid,B.horse,{uv:(u,v)=>[v*7,u]})
    const seat={layer:LEATHER,dye:0x5a3421,rough:.42}
    surface(20,14,(u,v)=>{const a=(u-.5)*2.5,z=mix(-.245,.225,v),q=over(a,z,.036),lift=.075*Math.pow(abs(v-.46)*2,3)*ease(1.1,.2,abs(a));return [q[0],q[1]+lift,q[2]]},seat,B.horse,{tile:[1.4,1]})
    for(const e of [0,1])tube(Array.from({length:9},(_,i)=>{const a=(i/8-.5)*2,z=e?.222:-.243,q=over(a,z,.043);return [q[0],q[1]+.075*ease(1.1,.2,abs(a))*Math.pow(e?1.08:.92,3),q[2]]}),.0105,metal,B.horse,{steps:20,sides:7})
    // Mane falls to the near side; forelock and tail share the same strands.
    for(let k=0;k<30;k++){
      const t=k/29,z=mix(.36,.9,t),y=near(0,z,true)-.004,s=k%5===4?-1:1,l=.19+.05*noise(k*3)
      surface(2,5,(u,v)=>[s*(.004+(near(max(1.3,y-l*v*v-.03*v),z)+.014)*sin(min(1,v*2.2)*PI*.5)),y+.03*sin(min(1,v*2.4)*PI)*(1-v)-l*v*v-.03*v,z-.02*v+(u-.5)*.06],mane,q=>{const w=ease(.35,.62,q[2]);return [[B.horse,1-w],[B.mane,w]]},{uv:(u,v)=>[k*.137+u*.16,v*.97],shade:(u,v)=>.7+.5*v})
    }
    for(let k=-2;k<=2;k++)surface(2,4,(u,v)=>[k*.012+(u-.5)*.028+.01*k*v,near(0,.93+.13*v,true)+.014,.93+.13*v],mane,B.mane,{uv:(u,v)=>[k*.3+u*.14,v*.97]})
    for(let k=0;k<17;k++){
      const a=k*2.4,r=.032*sqrt((k+.5)/17),x=r*cos(a),d=r*sin(a),l=.82+.07*noise(k*5)
      surface(2,9,(u,v)=>[x*(1+1.6*v)+(u-.5)*.07*cos(a),1.3+.035*sin(v*3.2)-l*v**1.25,-.76-.2*sin(min(1,v*1.7)*PI*.5)+d*(1+1.3*v)+(u-.5)*.07*sin(a)],mane,B.tail,{uv:(u,v)=>[k*.19+u*.2,v*.97],shade:(u,v)=>.7+.45*v})
    }
    // Laced barding for the heaviest cavalry.
    if([5,13,15].includes(id))for(const s of [-1,1]){
      const at=(u,v,k=0)=>{const z=mix(.33,.72,u),a=mix(.55,1.95,v),r=mix(.3,.235,u*u)+.035+k+.006*(v*6%1);return [s*r*sin(a)*(1-.38*u*u),1.13+r*1.02*cos(a),z+.05*sin(v*PI)*u]}
      surface(10,16,(u,v)=>at(u,v),armour,B.horse,{tile:[1.5,1.5],flip:s<0})
      surface(10,1,(u,v)=>at(u,.95+v*.07,.006),braid,B.horse,{tile:[5,1],flip:s<0})
    }
  }

  // One physically based material reads all sixteen scans.
  let atlas
  function materials(){
    if(atlas)return atlas
    const N=512,data=new Uint8Array(N*N*4*20)
    for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=150;data[i+3]=255}
    const map=new T.DataArrayTexture(data,N,N,20)
    map.format=T.RGBAFormat
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.needsUpdate=true
    const material=new T.MeshStandardMaterial({alphaToCoverage:true,blending:5,blendEquation:100,blendSrc:201,blendDst:200,blendSrcAlpha:201,blendDstAlpha:201,vertexColors:true,side:T.DoubleSide,envMapIntensity:1})
    material.onBeforeCompile=shader=>{
      shader.uniforms.scans={value:map};shader.uniforms.suitPages={value:suitPaint.pages()};shader.uniforms.faces={value:faceMap}
      shader.vertexShader=suitPaint.vertex+'attribute vec3 uvl;attribute vec2 finish;varying vec3 vUvl;varying vec2 vFinish;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUvl=uvl;vFinish=finish;vWrap=wrap;')
      shader.fragmentShader=suitPaint.fragment+'uniform highp sampler2DArray scans;uniform highp sampler2DArray faces;varying vec3 vUvl;varying vec2 vFinish;\nfloat grain;float gilt;float flesh;vec3 pores;float age;\n'+
        'float level(vec4 c){return sqrt(dot(c.rgb,vec3(.3,.59,.11)));}\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`
          float layer=floor(vUvl.z+.5);
          vec2 gx=dFdx(vUvl.xy),gy=dFdy(vUvl.xy);
          gilt=0.;flesh=layer<3.5||layer>19.5&&layer<24.?1.:0.;
          vec4 scan;
          if(layer>19.5){
            scan=textureGrad(faces,vec3(vUvl.xy,layer>27.5?7.:layer>25.?6.:layer-20.),gx,gy);
            if(layer>26.5){
              // Hair: coverage fades over one pixel, and thin strands stay visible from afar.
              float lod=max(0.,log2(max(length(gx),length(gy))*1024.)),a=scan.r*(1.+.30*lod);a=layer<27.5&&vUvl.y<.5?clamp(a*1.15-.08,0.,.92):clamp((a-(layer<27.5?.42:.32))/max(fwidth(a),.06)+.5,0.,1.);if(a<.08)discard;diffuseColor.a=a;
              scan.rgb=layer>27.5?vec3(.20+1.55*scan.g):vec3(1.);}
            else if(layer<24.){
              // Brow, beard root and hairline grow out of the skin.
              float code=floor(vFinish.y+.5),grey=step(15.5,code);code-=grey*16.;float beard=floor(code/4.+.01),brow=code-beard*4.;
              vec3 hairs=textureGrad(faces,vec3(vUvl.xy,4.),gx,gy).rgb,roots=textureGrad(faces,vec3(vUvl.xy,5.),gx,gy).rgb;
              float b=brow<.5?hairs.r:brow<1.5?hairs.g:hairs.b;
              float k=max(min(1.,b*(brow<1.5?1.55:.95)),max(roots.g*.9,beard<.5?0.:max(roots.b*.8,beard>1.5?roots.r*.78:0.)));
              scan.rgb=mix(scan.rgb,mix(vec3(.018,.013,.011),vec3(.34,.31,.27),grey)/max(vColor,vec3(.2)),k);
            }
          }else scan=texture(scans,vec3(vUvl.xy,layer));
          if(layer==12.){if(scan.a<.36)discard;scan.rgb/=max(.5,scan.a);}
          pores=vec3(.6,1.,1.);age=0.;if(layer>19.5&&layer<23.5){pores=textureGrad(faces,vec3(vUvl.xy,8.),gx,gy).rgb;age=layer<20.5?.03:layer<21.5?.0:layer<22.5?.75:.13;}
          grain=level(scan);
          if(layer<4.||layer>19.5){diffuseColor.rgb*=scan.rgb*vColor;
            if(layer>19.5&&layer<23.5){
              // Living skin: less orange, shade gathered in the folds, blood under nose, cheeks and lids.
              float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.86-.22*smoothstep(.70,.82,vUvl.y));if(layer<20.5||layer>21.5)diffuseColor.rgb*=vec3(.93,.835,.745);
              float shut=1.-pores.b,line=(1.-pores.g)*age;diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.42,.36),clamp(shut*1.15,0.,1.));diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.52,.46),clamp(line*.75,0.,1.));
              if(layer>20.5&&layer<21.5){
                // A lady's colour: rouge on the lips, a breath of it on the cheeks.
                vec2 q=(vUvl.xy-vec2(.5,.668))/vec2(.125,.060),w=(vec2(abs(vUvl.x-.5),vUvl.y)-vec2(.225,.565))/vec2(.13,.085);float lip=smoothstep(1.15,.75,length(q))*smoothstep(.055,.13,(scan.r-scan.g)/max(scan.r,.05)-.27);diffuseColor.rgb*=mix(vec3(1.),vec3(.96,.50,.52),lip)*mix(vec3(1.),vec3(1.,.86,.86),exp(-dot(w,w)*1.6))*vec3(.985,.945,.90);}
              float nape=max(smoothstep(.80,.87,vUvl.y),smoothstep(.60,.70,vUvl.y)*smoothstep(.26,.33,abs(vUvl.x-.5)));diffuseColor.rgb=mix(diffuseColor.rgb,vColor*(layer>20.5&&layer<21.5?vec3(.60,.40,.31):vec3(.45,.29,.21)),nape*.8*(1.-shut));
              diffuseColor.rgb*=.93+.12*pores.r;}
          }
          else{
            diffuseColor.rgb*=vColor*clamp(scan.rgb*2.75,0.,2.4);
            if(layer==16.)diffuseColor.rgb*=mix(vec3(.60,.54,.50),vec3(1.10),smoothstep(.52,.80,grain));
            if(layer==7.||layer==8.||layer==17.||layer==18.){gilt=clamp((1.-scan.a)*1.7,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.30,.115)*(.40+grain),gilt*.88);}
          }${suitPaint.colour}`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(vFinish.x+(.55-grain)*.35*step(.3,vFinish.y)*step(vUvl.z,19.5),.42,gilt)+(layer>19.5&&layer<23.5?(.60-pores.r)*.30+(1.-pores.b)*.25:0.),.05,1.);')
        .replace('#include <metalnessmap_fragment>','float metalnessFactor=vUvl.z>19.5?0.:mix(vFinish.y,.75,gilt);')
        .replace('#include <normal_fragment_maps>',`
          vec2 du=dFdx(vUvl.xy),dv=dFdy(vUvl.xy);
          float deep=layer<4.?.0025:layer==10.?.0045:layer==4.||layer==5.||layer==11.?.012:layer==12.?.0028:layer==16.?.013:layer==17.||layer==18.?.0050:layer==19.?.0065:layer==14.?.005:layer>11.?.005:layer==9.?.007:.0034;
          float hx=0.,hy=0.;
          if(layer>19.5){if(layer<24.){deep=.0016;float g0=level(textureGrad(faces,vec3(vUvl.xy,layer-20.),du,dv));hx=level(textureGrad(faces,vec3(vUvl.xy+du,layer-20.),du,dv))-g0;hy=level(textureGrad(faces,vec3(vUvl.xy+dv,layer-20.),du,dv))-g0;
            // Pores and creases carved from the rendered head, in metres.
            vec3 e1=textureGrad(faces,vec3(vUvl.xy+du,8.),du,dv).rgb-pores,e2=textureGrad(faces,vec3(vUvl.xy+dv,8.),du,dv).rgb-pores;hx+=(e1.r*.00034+e1.g*.00115*age)/deep;hy+=(e2.r*.00034+e2.g*.00115*age)/deep;}}
          else{hx=level(texture(scans,vec3(vUvl.xy+du,layer)))-grain;hy=level(texture(scans,vec3(vUvl.xy+dv,layer)))-grain;}
          vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
          vec3 r1=cross(py,normal),r2=cross(normal,px);
          float det=dot(px,r1)*faceDirection;
          normal=normalize(abs(det)*normal-sign(det)*deep*relief*(hx*r1+hy*r2));`)
        // Light travels a little way through skin: a warm, soft edge to every shadow.
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          if(layer>27.5||layer==12.||layer==13.){
            reflectedLight.indirectSpecular*=.12;reflectedLight.directSpecular*=.25;
            // Hair shines along the strand, in two bands: one pale and tight, one warm and broad.
            vec3 V=normalize(vViewPosition),pX=dFdx(-vViewPosition),pY=dFdy(-vViewPosition);float D=gx.x*gy.y-gy.x*gx.y;vec3 along=(pY*gx.x-pX*gy.x)*sign(D);along/=max(length(along),1e-6);float tone=layer>27.5?clamp((scan.r-.20)/1.55,0.,1.):grain;vec3 T1=normalize(along+normal*(tone-.62)*.42),T2=normalize(along+normal*(tone-.35)*.5);
            for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 L=directionalLights[i].direction,H=normalize(L+V);float a=dot(T1,H),b=dot(T2,H),lit=clamp(dot(normal,L)*.6+.42,0.,1.);reflectedLight.directSpecular+=directionalLights[i].color*lit*(.013*tone*tone*pow(max(0.,1.-a*a),110.)+(diffuseColor.rgb*.55+.0004)*pow(max(0.,1.-b*b),14.));}}
          if(flesh>.5){float wrap=dot(normal,directionalLights[0].direction),soft=smoothstep(-.45,.02,wrap)*(1.-smoothstep(.02,.5,wrap));reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.085,.032,.020)*soft;reflectedLight.indirectDiffuse*=vec3(.90,.82,.80);}else{reflectedLight.indirectDiffuse*=.76;reflectedLight.indirectSpecular*=.86;}
          {float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5)*smoothstep(-.35,.6,normal.y);reflectedLight.directSpecular+=directionalLights[0].color*vec3(.80,.94,1.12)*edge*(flesh>.5?.030:layer>27.5?.005:.048);}
          #endif`)
      // Figures are drawn at many sizes; keep the relief proportional to them.
      shader.fragmentShader=shader.fragmentShader.replace('float grain;','uniform float relief;float grain;')
      shader.uniforms.relief=reliefScale
    }
    const M=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches?512:1024,skins=new Uint8Array(M*M*4*9).fill(170),faceMap=new T.DataArrayTexture(skins,M,M,9)
    Object.assign(faceMap,{format:T.RGBAFormat,colorSpace:T.SRGBColorSpace,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:4,needsUpdate:true})
    const paint=(list,N,data,map)=>Promise.all(list.map(async(src,i)=>{
      const img=new Image()
      img.src=src
      await img.decode()
      const c=document.createElement('canvas')
      c.width=c.height=N
      const g=c.getContext('2d',{willReadFrequently:true})
      g.drawImage(img,0,0,N,N)
      data.set(g.getImageData(0,0,N,N).data,i*N*N*4)
    })).then(()=>{map.needsUpdate=true})
    const ready=Promise.all([paint(formLayers,N,data,map),paint(faceLayers,M,skins,faceMap)])
    return atlas={material,ready,map}
  }
  const reliefScale={value:1}

  function skeleton(id,mounted){
    const o=suits[id],J=joints[o.woman?'woman':o.body||'man'],root=new T.Group(),at={}
    // Groups stand at the joints of the standing pose, so rest rotations are zero.
    const long=LONG(mounted),hipY=hipOf(id),bone=(name,parent,p)=>{
      if(!/^(horse|mane|tail|th[FB]|kn[FB])/.test(name))p=[p[0],taller(p[1],hipY,long),p[2]]
      const g=new T.Group(),q=at[parent]||[0,0,0]
      g.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2])
      at[name]=p
      ;(parent?nodes[parent]:root).add(g)
      return nodes[name]=g
    }
    const nodes={},hip=J['upperleg01.L'],flipX=p=>[-p[0],p[1],p[2]]
    bone('person','',[0,hip[1],0])
    bone('body','person',[0,.96,-.01])
    bone('neck','body',J.neck01)
    for(const [s,m] of [['L',p=>p],['R',flipX]]){
      bone('arm'+s,'body',m(J['upperarm01.L']))
      bone('elbow'+s,'arm'+s,m(J['lowerarm01.L']))
      bone('leg'+s,'person',m(hip))
      bone('shin'+s,'leg'+s,m(J['lowerleg01.L']))
      bone('foot'+s,'shin'+s,m(J['foot.L']))
    }
    bone('cape','body',[0,1.42,-.1])
    bone('capeB','cape',[0,.98,-.13]);bone('capeC','capeB',[0,.60,-.14])
    bone('gear','body',[0,1.1,.3])
    nodes.neck.scale.setScalar(HEAD)
    // The first length lifts least; the lower ones billow, and the hem falls back towards the ground.
    const lift=nodes.cape.updateMatrixWorld;nodes.cape.updateMatrixWorld=function(force){const x=this.rotation.x,q=.05+min(1.3,max(0,x)),f=this.flow||0;this.rotation.x=x*.40;nodes.capeB.rotation.set(x*.52+.16*q*sin(f*2),.10*q*sin(f+1),.08*q*sin(f*2+.6));nodes.capeC.rotation.set(-x*.34+.30*q*sin(f*2-1.5),.16*q*sin(f-.4),.14*q*sin(f*2-.8));lift.call(this,force);this.rotation.x=x}
    bone('spine','person',[0,.96,-.01])
    const Wj=J['wrist.L'],Ej=J['lowerarm01.L'],gy=Wj[1]-.088
    for(const [s,k] of [['L',1],['R',-1]]){
      bone('fore'+s,'elbow'+s,[k*Ej[0],Ej[1],Ej[2]]);bone('hand'+s,'elbow'+s,[k*(Ej[0]-.011),mix(Wj[1],gy,.62),Ej[2]+.011])
      const E=nodes['elbow'+s],A=nodes['arm'+s],F=nodes['fore'+s],H=nodes['hand'+s],turn=new T.Quaternion(),inv=new T.Quaternion(),d=new T.Vector3(),g=new T.Vector3(),base=E.updateMatrixWorld
      H.rotation.order='YXZ';const G=[-k*.022,gy-Ej[1],.022]
      // The fist's own axis runs fore and aft: turn the forearm, then cock the wrist, until it lies along the shaft.
      E.updateMatrixWorld=function(force){
        const o=this.hold||nodes.gear;turn.copy(A.quaternion).multiply(this.quaternion);inv.copy(turn).invert()
        g.set(...G).applyQuaternion(this.quaternion).add(this.position).applyQuaternion(A.quaternion).add(A.position).sub(o.position)
        d.set(0,1,0).applyQuaternion(o.quaternion);g.addScaledVector(d,-g.dot(d));const near=1-ease(.05,.13,g.length())
        d.applyQuaternion(inv);if(d.z<0)d.negate()
        const flat=min(1,hypot(d.x,d.z)*2.2),t=clamp(atan2(d.x,d.z),-1.45,1.45)*near*flat,c=clamp(Math.asin(clamp(d.y,-1,1)),-.98,.98)*near
        F.rotation.y=t*.5;H.rotation.set(-c,t,0);base.call(this,force)
      }
    }
    {const S=nodes.spine,P=nodes.body,base=P.updateMatrixWorld,none=new T.Quaternion();P.updateMatrixWorld=function(force){S.quaternion.copy(none).slerp(this.quaternion,.30);S.position.copy(this.position);S.updateMatrixWorld(true);base.call(this,force)}}
    bone('horse','',[0,1.1,0])
    bone('mane','horse',[0,1.24,.5])
    bone('tail','horse',[0,1.3,-.76])
    for(const [s,x] of [['L',1],['R',-1]]){
      bone('thF'+s,'horse',[.15*x,1.0,.45])
      bone('knF'+s,'thF'+s,[.145*x,.5,.468])
      bone('thB'+s,'horse',[.15*x,1.0,-.51])
      bone('knB'+s,'thB'+s,[.145*x,.575,-.68])
    }
    return {root,nodes,rest:at,joint:J}
  }
  function model(id,mounted=false,geometry){
    const {root,nodes,rest,joint}=skeleton(id,mounted)
    root.updateMatrixWorld(true)
    const cloth=geometry||dress(id,mounted);{const hip=hipOf(id),k=LONG(mounted),top=ANKLE+(hip-ANKLE)*k,flat=y=>y<ANKLE?y:y<top?ANKLE+(y-ANKLE)*LONG(false)/k:y+(hip-ANKLE)*(LONG(false)-k)
      suitPaint.wear(cloth,id,flat,new Set(['gear','horse','mane','tail','thFL','knFL','thFR','knFR','thBL','knBL','thBR','knBR'].map(n=>B[n])),suits[id].woman&&suits[id].robe?new Set(['person','body','legL','legR','shinL','shinR'].map(n=>B[n])):null)}
    const mesh=new T.SkinnedMesh(cloth,materials().material)
    mesh.frustumCulled=false
    root.add(mesh)
    mesh.bind(new T.Skeleton(boneNames.map(n=>nodes[n])),new T.Matrix4())
    const o=suits[id],stature=o.tall||1
    const n=nodes,W=joint['wrist.L']
    const m={root,mesh,id,nodes:n,person:n.person,body:n.body,neck:n.neck,gear:n.gear,cape:n.cape,rest,stature,
      legs:[-1,1].map(s=>({s,leg:n[s>0?'legL':'legR'],shin:n[s>0?'shinL':'shinR'],foot:n[s>0?'footL':'footR']})),
      arms:[-1,1].map(s=>({s,arm:n[s>0?'armL':'armR'],elbow:n[s>0?'elbowL':'elbowR']})),
      // Middle of the closed fist, relative to the elbow.
      grip:[.022,W[1]-joint['lowerarm01.L'][1]-.088,.022],hip:rest.legL[1],long:LONG(mounted),suit:o,armed:!o.robe,scholar:!!o.robe,
      ride:mounted?{body:n.horse,neck:n.mane,tail:n.tail,legs:['FL','FR','BL','BR'].map(k=>({thigh:n['th'+k],knee:n['kn'+k],front:k[0]==='F',s:k[1]==='L'?1:-1}))}:null}
    root.userData.release=()=>mesh.skeleton.dispose()
    return m
  }

  // Two-link reach. Angles are measured forward from straight down.
  function reach(l1,l2,z,drop,bend){
    const d=min(l1+l2-.0015,hypot(z,drop)),a=atan2(z,drop)
    const upper=acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),knee=PI-acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1))
    return [a+upper*bend,a+upper*bend-knee*bend]
  }
  // Ground covered by one full cycle, and how long each foot stays down, at v metres a second.
  function gait(ride,v){
    if(!ride)return {length:v<2?.8+.45*v:1.7+.42*(v-2),duty:mix(.6,.4,ease(2,3.1,v)),run:ease(2,3.1,v)}
    const canter=ease(4.3,5.3,v),trot=ease(1.9,2.7,v)*(1-canter)
    return {length:v<1.8?1+.45*v:1.81+.42*(v-1.8),duty:mix(mix(.62,.44,ease(1.9,2.7,v)),.34,canter),trot,canter,amble:1-trot-canter}
  }
  // Weight travels back under the hip, the heel peels off, and the foot swings through.
  function stride(phase,stance,span,lift){
    const f=phase-floor(phase)
    if(f<stance){
      const t=f/stance
      return {z:span*(1-2*t),up:.052*ease(.62,1,t),pitch:mix(-.24,0,ease(0,.16,t))+.62*ease(.62,1,t)}
    }
    const t=(f-stance)/(1-stance)
    return {z:-span*cos(PI*t),up:.052*(1-ease(0,.3,t))+lift*sin(PI*t)**1.5,pitch:mix(.62,-.24,ease(0,.85,t))}
  }
  function pose(m,t,walk,bow,speak,phase=0){
    const {body,person,legs,arms,gear,neck,ride,cape,stature,suit}=m
    const pace=m.v??(ride?1.5:1.35),step=gait(!!ride,pace),ground=min(1,pace/.7+.35)
    const run=ride?0:step.run*walk,beat=c=>cos(TAU*(phase-c))
    // The horse rises and dips: twice a cycle at the trot, once at the canter.
    const drop=ride?walk*(step.amble*.012*cos(2*TAU*(phase-.3))+step.trot*.034*cos(2*TAU*(phase-.47))+step.canter*.06*beat(.45)-.028):0
    const pitch=ride?walk*(step.amble*.01*cos(2*TAU*(phase-.1))+step.canter*.075*beat(.12)):0
    const post=ride?walk*step.trot*(.5+.5*beat(.3)):0
    const a=phase*TAU,sway=sin(t*(1.55+.03*m.id)+m.id),breath=sin(t*1.9+m.id*2),swingArm=cos(a)*walk
    const gesture=speak?.55+.3*sin(3.1*t)+.15*sin(5.3*t):0
    const held=!['swords','sword'].includes(suit.weapon)
    const bob=ride?drop+.05*post+.012*step.canter*walk:-walk*(.034+.017*cos(a*2+.35))-run*(.03+.03*cos(2*TAU*(phase-.2)))
    person.position.y=(ride?1.497:m.hip)+bob
    person.position.x=(ride?.012:.017)*walk*sin(a)+.004*sway*(1-walk)
    person.position.z=ride?-.02:0
    person.scale.setScalar(1)
    if(!ride)m.mesh.parent.children[0].scale.setScalar(1)
    body.rotation.x=bow*.5+(ride?.03+.07*post+walk*step.canter*(.17-.05*beat(.12)):.012+.13*run)+.055*walk+.006*breath
    body.rotation.y=.1*swingArm+.02*sin(t*.5)*(1-walk)
    body.rotation.z=.022*walk*sin(a)+.008*sway
    neck.rotation.x=.16*bow-.02-.03*walk-(ride?.05*post+.13*walk*step.canter:.09*run)+.012*breath+(speak?.045*sin(5.2*t)*gesture:0)
    neck.rotation.y=.07*sin(t*.63+m.id)*(1-walk*.6)-body.rotation.y*.7
    neck.rotation.z=.02*sin(t*.9)+(speak?.018*sin(2.2*t):0)
    cape.rotation.x=(ride?.1:.03)+walk*(ride?.1+.075*min(pace,6.5):.17+.16*run)+.022*sway+walk*(.03+.012*pace)*sin(a*2)
    cape.rotation.y=.035*sin(t*1.4)+.06*swingArm;cape.flow=mix(t*1.15+m.id,a,walk>.5?1:0)
    for(const {leg,shin,foot,s} of legs){
      if(ride){
        leg.rotation.set(-1.03+.02*swingArm+.09*post,s*.18,s*.42)
        shin.rotation.set(1.13+.03*swingArm-.12*post,0,-s*.24)
        foot.rotation.set(-.16,0,-s*.12)
        continue
      }
      const own=stride(phase+(s<0?.5:0),step.duty,max(.06,.5*step.duty*step.length-.09)*ground,.085+.15*run),relaxed=s*(m.armed?-.05:.018)+(m.armed?.02:0)
      const z=mix(relaxed,own.z,walk),up=own.up*walk,drop=person.position.y-.072-up
      const [thigh,calf]=reach(.42*m.long,.4135*m.long,z,min(drop,.8315*m.long),1)
      leg.rotation.x=-(thigh-.084)
      shin.rotation.x=-(calf+.0245)-leg.rotation.x
      foot.rotation.x=-(leg.rotation.x+shin.rotation.x)+own.pitch*walk
      leg.rotation.z=-s*mix(m.armed?.035:.06,.095,walk)
      foot.rotation.z=s*mix(m.armed?.035:.06,.095,walk)
      leg.rotation.y=s*.1*(1-walk)
    }
    for(const {arm,elbow,s} of arms){
      const main=held&&s===-1,reins=ride&&!main,hilt=!held&&s===1&&!ride
      const long=['glaive','serpent','spear','halberd','staff'].includes(suit.weapon),bowman=suit.weapon==='bow',shield=suit.weapon==='shield'
      if(main){
        arm.rotation.set((long?-.32:bowman?-.12:-.2)-.1*swingArm-.12*gesture*(m.scholar?1:.3)-bow*.3,0,s*(shield?.2:.16))
        elbow.rotation.set((long?-1.17:bowman?-.95:shield?-1.25:-1.42)-.05*breath-.16*gesture*(m.scholar?1:.2)-bow*.4,-s*(m.scholar?.35:.12),0)
      }else if(reins){
        arm.rotation.set(-.42-.03*swingArm,0,s*.09)
        elbow.rotation.set(-1.12-.04*swingArm,-s*.5,0)
      }else if(hilt){
        arm.rotation.set(.3-.14*walk*cos(a)-.3*gesture-bow*.7,0,s*.17)
        elbow.rotation.set(-.98-.35*gesture-bow*.5,-s*.32,0)
      }else{
        // The free arm swings with the opposite leg and opens the palm when speaking.
        arm.rotation.set(.06+(.4+.3*run)*s*swingArm-.42*gesture-bow*.75,0,s*(.075+.05*gesture))
        elbow.rotation.set(-.26-1.05*run-.16*walk*(1+s*cos(a))-.85*gesture-bow*1.05,-s*(.25*gesture+bow*.6),0)
      }
      if(main){
        elbow.updateMatrix()
        arm.updateMatrix()
        gear.position.set(s*m.grip[0]*-1,m.grip[1],m.grip[2]).applyMatrix4(elbow.matrix).applyMatrix4(arm.matrix)
      }
    }
    const long=['glaive','serpent','spear','halberd'].includes(suit.weapon)
    gear.rotation.x=(long?(ride?-.2:-.05):suit.weapon==='bow'?.28:suit.weapon==='fan'?-.3:suit.weapon==='scroll'?-1.0:0)+.012*sway-bow*.35-.05*walk-body.rotation.x
    gear.rotation.y=suit.weapon==='shield'?-.25:suit.weapon==='fan'||suit.weapon==='fan2'?-.95:suit.weapon==='bow'?.1:0
    gear.rotation.z=long?(ride?.3:.1):suit.weapon==='staff'?.04:suit.weapon==='bow'?.18:.1
    if(ride){
      ride.body.position.y=1.1+drop
      ride.body.rotation.x=pitch
      ride.body.rotation.z=.014*swingArm
      const span=max(.1,.5*step.duty*step.length-.06)*ground,lift=.12*step.amble+.17*step.trot+.21*step.canter
      for(const l of ride.legs){
        const {thigh,knee,front,s}=l
        // Walk: hind, fore on the same side, then the other pair. Trot: diagonal pairs.
        // Canter: one hind, a diagonal pair, then the leading foreleg, and a moment in the air.
        const beatAt=front?(s>0?.75-.25*step.trot-.8*step.canter:.25-.25*step.trot-.05*step.canter):(s>0?.2*step.canter:.5)
        const own=stride(phase+beatAt+2,step.duty,span,lift)
        const home=l.home??=thigh.position.z,z0=own.z*walk+(1-walk)*(front?.02*s:.04*s)
        // The shoulder and haunch swing with the leg, so the hoof keeps to the ground.
        thigh.position.z=home+.26*z0
        const l1=front?.5:.457,l2=front?.5:.576,z=z0*.74+(front?0:-.075),height=1.0+drop-home*pitch-own.up*walk
        const [up,low]=reach(l1,l2,z,min(height,l1+l2-.004),front?1:-1)
        const r1=front?.036:-.381,r2=front?.115:.166
        thigh.rotation.x=-(up-r1)-pitch
        knee.rotation.x=-(low-r2)-thigh.rotation.x-pitch
      }
      ride.neck.rotation.x=walk*(step.amble*.07*cos(2*TAU*(phase-.1))+step.trot*(.02*cos(2*TAU*(phase-.2))-.04)+step.canter*(.12-.1*beat(.12)))+.03*sway+.05+.16*max(0,sin(t*.47+m.id))**8*(1-walk)
      ride.neck.rotation.y=.05*sin(t*.7)
      ride.tail.rotation.z=sin(t*1.2)*.1+max(0,sin(t*1.7))**8*.3
      ride.tail.rotation.x=.04+walk*(.12+.16*step.trot+.55*step.canter+.05*sin(a*2))
    }
    m.nodes.person.scale.setScalar(stature)
  }

  // Low sun over a loess courtyard; the same sky lights iron and skin.
  function lighting(scene,renderer){
    if(renderer){
      renderer.toneMapping=T.ACESFilmicToneMapping
      renderer.toneMappingExposure=1.16
      const room=new T.Scene()
      const panel=(color,power,geometry,x,y,z)=>{
        const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide}))
        m.position.set(x,y,z)
        m.lookAt(0,0,0)
        room.add(m)
      }
      room.background=new T.Color(0x97a1ab)
      panel(0xffe6bd,6.5,new T.PlaneGeometry(5,5),-7,8,5)
      panel(0xcfe0f7,2.1,new T.PlaneGeometry(14,9),7,6,-7)
      panel(0x705a40,.7,new T.PlaneGeometry(40,40),0,-6,0)
      panel(0xfff3df,1.5,new T.PlaneGeometry(9,4),6,3,8)
      const studio=new T.PMREMGenerator(renderer)
      scene.environment=studio.fromScene(room,.035).texture
      studio.dispose()
    }
    scene.add(new T.HemisphereLight(0xfff4e2,0x8a7052,.62))
    const sun=new T.DirectionalLight(0xffe7c4,3.8)
    sun.position.set(-4,7,3)
    const rim=new T.DirectionalLight(0xc4dbff,1.2)
    rim.position.set(3,4,-5)
    scene.add(sun,rim)
    return sun
  }
  return {model,pose,gait,lighting,materials,relief:reliefScale,dress}
})()

