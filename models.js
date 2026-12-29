// Officers cut from one human body: skinned cloth, laced armour and hair over scanned materials.
// Metres, Y up, +Z facing forward. A whole rider and horse is a single draw.
const Workshop=(()=>{
  const {sin,cos,PI,min,max,abs,hypot,atan2,acos,floor,sqrt}=Math
  const TAU=PI*2,clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t
  const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  const raw=Uint8Array.from(atob(formBytes),c=>c.charCodeAt(0)).buffer
  const read=(ref,Type)=>new Type(raw,ref[0],ref[1])
  const {parts,joints,profile,relief,eye}=formData
  const FACE={man:0,woman:1,old:2},HAND=3,LAMELLAR=4,SCALE=5,WOOL=6,SILK=7,TRIM=8,LEATHER=9,IRON=10,CAST=11,STRAND=12,HAIR=13,DRAPE=14,COAT=15
  const gold=0xb98a42,bronze=0x7d5a33,steel=0xaab2b8,iron=0x5a5e63,black=0x201c1b,hide=0x4a3122,ink=0x17120f
  const boneNames=['person','body','neck','armL','elbowL','armR','elbowR','legL','shinL','footL','legR','shinR','footR','cape','gear',
    'horse','mane','tail','thFL','knFL','thFR','knFR','thBL','knBL','thBR','knBR']
  const B=Object.fromEntries(boneNames.map((n,i)=>[n,i]))

  function points(name,body){
    const p=read(parts[name].pos[body],Int16Array),out=new Float32Array(p.length)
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
    function scan(name,body,look,bind,{swell,relax=0,mirror=false,uv,shade,keep,move}={}){
      const part=parts[name],p=points(name,body),idx=read(part.index,Uint16Array)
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
      const t=part.uv&&read(part.uv,Uint16Array),j=part.joint&&read(part.joint,Uint8Array),w=part.weight&&read(part.weight,Uint8Array)
      const map=new Int32Array(part.n).fill(-1),side=mirror?-1:1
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
    }
    function finish(){
      const g=new T.BufferGeometry()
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
    function ball(c,r,look,bind,{cols=12,rows=8,tile=[2,1],shade}={}){
      const [a,b,d]=Array.isArray(r)?r:[r,r,r]
      surface(cols,rows,(u,v)=>[c[0]+a*sin(v*PI)*sin(u*TAU),c[1]+b*cos(v*PI),c[2]+d*sin(v*PI)*cos(u*TAU)],look,bind,{closed:true,tile,shade})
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
  const suits=[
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
    {hat:'turban',beard:'full',grey:1,face:'old',robe:1,dye:0x2f4f74,under:0xe6dcc6,coat:0x5d7286,weapon:'sword',cape:0,skin:[.88,.72,.6]}
  ]
  const legBone=s=>s>0?[B.legL,B.shinL,B.footL]:[B.legR,B.shinR,B.footR]
  const armBone=s=>s>0?[B.armL,B.elbowL]:[B.armR,B.elbowR]

  function dress(id,mounted){
    const o=suits[id],w=wardrobe(),{surface,scan,tube,ball,lathe}=w
    const body=o.woman?'woman':o.body||'man',kind=o.woman?'woman':o.face||'man',frame=o.woman?'woman':'man'
    const J=joints[body],skin={layer:FACE[kind],tone:(o.skin||[.96,.93,.9]).map(x=>x*.93),rough:.6}
    const trimmed=o.metal||gold
    const on=(a,y,off=0)=>{const r=girth(body,a,y)+off;return [r*sin(a),y,r*cos(a)]}
    const cloth=(dye,layer=WOOL,rough=.86)=>({layer,dye,rough}),plate=(dye,layer,rough=.42,metal=.72)=>({layer,dye,rough,metal})
    const silk=cloth(o.dye,SILK,.62),wool=cloth(o.dye),under=cloth(o.under),leather={layer:LEATHER,dye:hide,rough:.6}
    const armour=plate(o.plate,o.armour||LAMELLAR,.46,.55),metal=plate(trimmed,IRON,.34,.9),cast=plate(trimmed,CAST,.36,.85),braid={layer:TRIM,dye:o.under,rough:.6}
    const hairDye=o.grey?0xa39a8c:0x1d1715,hair={layer:HAIR,dye:hairDye,rough:.46},strands={layer:STRAND,dye:hairDye,rough:.5}
    // Cloth below the belt is carried by both thighs, then the shins.
    const swing=mounted?.93:.66
    const fall=q=>{
      const t=ease(.93,.62,q[1])*swing,s=ease(-.11,.11,q[0]),k=ease(.55,.2,q[1])*.3
      return [[B.person,1-t],[B.legL,t*s*(1-k)],[B.legR,t*(1-s)*(1-k)],[s>.5?B.shinL:B.shinR,t*k]]
    }
    const sleeve=(s,elbowY)=>q=>{const [a,e]=armBone(s),t=ease(elbowY+.06,elbowY-.06,q[1]),c=ease(1.33,1.42,q[1])*.45;return [[a,(1-t)*(1-c)],[e,t],[B.body,(1-t)*c]]}

    // Tunic and trousers. The arms wrap a seam on the inside of each limb.
    const limb=q=>{
      const s=q[0]>0?1:-1
      if(q[1]<.9)return [atan2(s*(q[0]-s*.155),q[2]-.005)*.19+.5,-q[1]/.42]
      if(abs(q[0])>.148&&q[1]<1.37)return [atan2(s*(q[0]-s*J['lowerarm01.L'][0]),q[2])*.15+.3,-q[1]/.42]
      return [atan2(q[0],q[2])*.36,-q[1]/.42]
    }
    const outer=o.robe?(o.coat?cloth(o.coat,SILK,.66):silk):wool,boot={layer:LEATHER,dye:o.robe?0x2a211c:0x3b2a20,rough:.55}
    const bootTop=o.robe?.12:.36
    scan('tunic',body,q=>q[1]<bootTop?boot:q[1]<.93?under:outer,null,{relax:o.woman?4:7,uv:limb,swell:(q)=>{
      const arm=abs(q[0])>.15&&q[1]<1.33&&q[1]>.8
      if(q[1]<.09)return .004
      if(q[1]<bootTop)return .012
      if(q[1]<.9)return .024+.007*noise(q[1]*38,q[0]*14,q[2]*17)+.018*ease(.3,.44,q[1])*ease(.62,.46,q[1])
      if(arm)return .006+.007*ease(.86,.93,q[1])+.009*noise(q[1]*44+q[2]*16,q[2]*20)*ease(.86,.98,q[1])+.01*ease(1.02,1.1,q[1])*ease(1.2,1.12,q[1])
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
    const headMove=q=>[q[0]*facelift,1.5+(q[1]-1.5)*facelift,q[2]]
    scan('head',kind,skin,B.neck,{move:headMove,shade:q=>1-.4*ease(1.5,1.44,q[1])})
    surface(28,8,(u,v)=>{
      const a=u*TAU,y=mix(1.55,1.425,v),q=on(a,min(1.485,y),-.004),k=y>1.485?1-(y-1.485)*1.6:1
      return [q[0]*k,y,q[2]*k+(y>1.485?(y-1.485)*.12:0)]
    },skin,q=>{const t=ease(1.45,1.53,q[1]);return [[B.neck,t],[B.body,1-t]]},{closed:true,uv:(u,v)=>[.85+.04*v,.47+.06*abs(u-.5)],shade:(u,v)=>.62+.25*ease(.1,.7,v)})
    const hands={layer:HAND,tone:o.skin?o.skin.map(x=>x*.96):o.woman?[1.05,1.03,1.02]:[.95,.9,.86],rough:.6}
    for(const s of [1,-1])scan('hand',frame,hands,armBone(s)[1],{mirror:s<0,move:q=>[q[0]+s*(J['wrist.L'][0]-joints[frame]['wrist.L'][0]),q[1]+J['wrist.L'][1]-joints[frame]['wrist.L'][1],q[2]]})
    const E=eye[kind],white={layer:LEATHER,dye:0xd9d2c6,rough:.2}
    for(const s of [1,-1]){
      ball([s*E[0],E[1],E[2]-.0135],.0133,white,B.neck,{cols:24,rows:16,shade:(u,v)=>{const f=sin(v*PI)*cos(u*TAU);return f>.965?.01:f>.86?.055:.62}})
      // Lash line along the upper lid.
      surface(8,1,(u,v)=>{const x=s*mix(.0155,.0475,u),y=E[1]+.0035+.0052*sin(.35+u*2.35)+(v-.5)*-.0032;return [x,y,faceZ(kind,x,y)+.0012]},{layer:LEATHER,dye:0x120c0a,rough:.7},B.neck,{flip:s<0})
      // Brow hairs follow the bone from the bridge to the temple.
      const heavy=(o.brow||1)*(o.woman?.62:1),n=9
      surface(n,2,(u,v)=>{
        const x=s*mix(.011,.054,u),y=E[1]+(o.woman?.0235:.0215)+.0065*sin(u*2.3)-(o.brow?.006*(1-u):0)+.0085*heavy*(.5-v)*sin(.35+u*2.6)
        return [x,y,faceZ(kind,x,y)+.0018+.0022*heavy]
      },{...hair,dye:o.grey?0x8d867b:0x120d0b,rough:.7},B.neck,{tile:[.6,.05],flip:s>0})
    }

    // Beard: overlapping sheets of strands rooted along the jaw.
    const mouth=E[1]-.0665
    function tress(root,mid,tip,width,layerDye=strands,steps=7,lean=0){
      const a=new T.Vector3(...root),b=new T.Vector3(...mid),c=new T.Vector3(...tip),u0=noise(root[0]*90,tip[1]*50)*.5+.5
      const across=new T.Vector3(1,0,0).applyAxisAngle(new T.Vector3(0,1,0),lean)
      surface(2,steps,(u,v)=>{
        const p=a.clone().multiplyScalar((1-v)**2).addScaledVector(b,2*v*(1-v)).addScaledVector(c,v*v),q=(u-.5)*width*(1-.45*v*v)
        return [p.x+across.x*q,p.y,p.z+across.z*q-abs(u-.5)*width*.35]
      },layerDye,B.neck,{uv:(u,v)=>[u0+u*width*6,v*.985],shade:(u,v)=>.72+.5*v})
    }
    if(o.beard){
      const long={slim:.085,short:.055,full:.17,wild:.12,long:.33}[o.beard],wide=['full','wild','long'].includes(o.beard)
      for(const s of [-1,1])for(let k=0;k<(wide?4:3);k++){
        const x=s*(.004+k*.007),y=mouth+.0155-k*.0015,drop=o.beard==='wild'?.012:o.beard==='slim'?.03:.034
        tress([x,y,faceZ(kind,x,y)+.003],[x+s*.02,y-.004,faceZ(kind,x+s*.018,y-.006)+.007],[s*(.036+k*.004+(o.beard==='wild'?.02:0)),mouth-drop-k*.004,faceZ(kind,s*.034,mouth-.02)+.008],.013,strands,6,s*.5)
      }
      const rows=wide?4:2,across=wide?11:5
      for(let j=0;j<rows;j++)for(let i=0;i<across;i++){
        const f=(i/(across-1)-.5)*2+(j%2)*.12,span=wide?.066:.017
        const x=f*span*(1-j*.05),y=mouth-.026-(1-f*f)*.006*(wide?1:.4)-j*.005+(wide?abs(f)**2.2*.055:0)
        const z=faceZ(kind,clamp(x,-.066,.066),max(1.47,y)),l=long*(1-(wide?.42*f*f:.2*f*f))*(1-.13*j)*(1+.1*noise(i*3,j*5))
        const spread=o.beard==='wild'?1.55:o.beard==='long'?.5:.72
        tress([x,y,z+.002-j*.004],[x*1.12,y-l*.35,z+.026-j*.005-abs(f)*.012],[x*spread+.006*noise(i,j),y-l,z+(o.beard==='wild'?.034:.012)+.012*noise(j,i)],wide?.034:.018,strands,8,f*.8)
      }
    }

    const size=facelift,ring=(a,y,off)=>{const y0=1.5+(y-1.5)/size,r=skull(kind,a,y0)*size+off;return [r*sin(a),y,.031*size+r*cos(a)]}
    const headband=(look,y0,y1,off,tile=[6,1],dip=.02,thick=.003)=>surface(44,3,(u,v)=>{const a=u*TAU,y=mix(y1,y0,v)-dip*(1-cos(a))*.5;return ring(a,y,off+thick*sin(v*PI))},look,B.neck,{closed:true,tile})
    // Hair is combed towards the knot over the scalp itself.
    const crownAt=[0,1.727,.004],pole=new T.Vector3(0,.95,-.31).normalize(),middle=new T.Vector3(0,1.625,.035)
    const combed=q=>{const d=new T.Vector3(...q).sub(middle).normalize(),a=acos(clamp(d.dot(pole),-1,1));return [atan2(d.x,d.z+pole.z*-.3)*1.3+4,a*.8]}
    const bald=['helm','cone','lion','pheasant'].includes(o.hat)
    const cap=(look,size,extra={})=>scan('scalp',frame,look,B.neck,{relax:3,uv:combed,move:headMove,swell:q=>size+.004*ease(1.62,1.7,q[1])+(extra.lift?extra.lift(q):0),shade:q=>.8+.2*ease(1.52,1.66,q[1])})
    cap(hair,bald?.005:.0095)
    if(!bald)surface(52,7,(u,v)=>{
      // Combed-back hairline: high at the brow, down past the temples to the nape.
      const a=u*TAU,c=cos(a),low=c>0?mix(1.622,1.6885,ease(.12,.8,c)):mix(1.622,1.535,ease(0,.8,-c)),y=mix(1.699,low,v)
      return ring(a,y,.0118-.009*v**2.5+.0012*sin(a*31))
    },hair,B.neck,{closed:true,tile:[5,.3]})
    const wrap=look=>surface(44,3,(u,v)=>ring(u*TAU,mix(1.702,1.672,v)-.028*(1-cos(u*TAU))*.5,.0165-.005*(1-v)),look,B.neck,{closed:true,tile:[3,.2]})
    function bun(at,r,h=1){
      ball(at,[r,r*h,r],hair,B.neck,{cols:12,rows:8,tile:[3,1]})
      lathe([at[0],at[1]-r*h*.75,at[2]],[[.012,r*.55,r*.55],[0,r*.66,r*.66],[-.012,r*.6,r*.6]],{...cloth(o.dye,SILK,.5)},B.neck,{cols:12,tile:[2,.2]})
    }
    const flow=(from,to,width,look,bind,{steps=9,bow=.02,twist=0}={})=>surface(3,steps,(u,v)=>{
      const q=(u-.5)*width,b=sin(v*PI)*bow+.006*sin(v*9+from[0]*30)
      return [mix(from[0],to[0],v)+q*cos(twist*v),mix(from[1],to[1],v),mix(from[2],to[2],v)-b+q*sin(twist*v)+.3*abs(u-.5)*width*.4]
    },look,bind,{tile:[1,1]})
    if(o.hat==='crown'||o.hat==='king'){
      bun([0,1.752,-.008],.029,1.05)
      const top=o.hat==='king'?.072:.05
      lathe([0,1.735,-.008],[[0,.033,.033],[.012,.036,.036],[.03,.034,.032],[top,.03,.02,-.004]],cast,B.neck,{cols:18,tile:[2,.5]})
      if(o.hat==='king')for(let k=-2;k<=2;k++)tube([[k*.012,1.775,.018],[k*.016,1.8-abs(k)*.006,.014],[k*.017,1.822-abs(k)*.009,.004]],v=>.004*(1-v*.7),metal,B.neck)
      tube([[-.066,1.757,-.008],[0,1.757,-.008],[.066,1.757,-.008]],.0034,metal,B.neck)
      for(const s of [-1,1])ball([s*.067,1.757,-.008],.0062,{layer:IRON,dye:0x4d8a72,rough:.2},B.neck,{cols:8,rows:6})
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
      const hat=cloth(id===6?0x262a33:o.coat||0x272b36,SILK,.5)
      cap(hat,.0125)
      wrap(hat)
      headband({layer:TRIM,dye:0x1f2430,rough:.55},1.661,1.692,.0165,[7,1],.03)
      surface(20,8,(u,v)=>{const a=(u-.5)*TAU,k=ease(0,1,v);return [mix(.079,.055,k)*sin(a)*(1+.08*cos(6*a)*v),1.672+.088*v+.018*v*max(0,-cos(a)),mix(.028,-.022,k)+mix(.094,.045,k)*cos(a)]},hat,B.neck,{closed:true,tile:[2,1]})
      surface(10,4,(u,v)=>{const a=u*TAU,r=mix(.055,.004,v);return [r*sin(a),1.76+.018*max(0,-cos(a))*(1-v)+.006*v,-.022+r*.82*cos(a)]},hat,B.neck,{closed:true})
      ball(ring(0,1.677,.021),[.0095,.012,.005],{layer:IRON,dye:0x6fae92,rough:.15},B.neck,{cols:8,rows:6})
      for(const s of [-1,1])flow([s*.03,1.68,-.066],[s*.05,1.38,-.13],.032,hat,B.neck,{bow:.02,twist:s*.4})
    }else if(o.hat==='elder'){
      bun([0,1.747,-.01],.03,1.1)
      tube([[-.07,1.75,-.01],[0,1.752,-.01],[.07,1.75,-.01]],.0036,{layer:LEATHER,dye:0x6b4a2a,rough:.6},B.neck)
      for(let k=-3;k<=3;k++)tress([k*.02,1.62,-.052],[k*.024,1.53,-.085],[k*.026,1.4,-.082],.034)
    }else if(o.hat==='tail'){
      headband(cast,1.663,1.681,.0125,[7,.35],.01)
      ball(ring(0,1.675,.016),[.012,.016,.006],{layer:IRON,dye:0xa8252a,rough:.15,metal:.2},B.neck,{cols:8,rows:6})
      bun([0,1.735,-.045],.032)
      for(let k=0;k<11;k++){const a=k*2.4,x=.014*sin(a);tress([x,1.75,-.062+.01*cos(a)],[x*2.6,1.73,-.16+.02*cos(a)],[x*4.5,1.33+.05*sin(k*3),-.165+.03*cos(a)],.042,strands,11)}
      for(const s of [-1,1])tress([s*.066,1.66,.098],[s*.083,1.6,.1],[s*.077,1.5,.085],.012)
    }else if(o.hat==='cloud'){
      // Looped chignon, pins with beads, and hair to the waist.
      bun([0,1.757,-.02],.04,.9)
      for(const s of [-1,1])tube([[s*.012,1.765,-.02],[s*.05,1.818,-.018],[s*.074,1.79,-.02],[s*.05,1.745,-.022],[s*.02,1.75,-.02]],v=>.0135-.004*abs(v-.5),hair,B.neck,{sides:9,steps:18,tile:[1,3]})
      for(let k=-5;k<=5;k++)tress([k*.0135,1.62-.004*abs(k),-.052+.003*k*k*.4],[k*.017,1.5,-.092],[k*.0155,1.09+.03*cos(k*2),-.125],.036,strands,13)
      for(const s of [-1,1]){
        tress([s*.06,1.672,.1],[s*.085,1.6,.098],[s*.078,1.47,.075],.013)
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
        const key=[[s*3.1,1.492],[s*1.7,1.487],[s*.85,1.455],[s*.42,1.4],[s*.05,1.32],[-s*.42,1.22],[-s*.75,1.12],[-s*.95,1.04]].slice(0,depth<1?6:8)
        const curve=new T.CatmullRomCurve3(key.map(([a,y])=>new T.Vector3(a,y,0)))
        surface(2,22,(u,v)=>{
          const c=curve.getPoint(v),d=curve.getTangent(v),k=(u-.5)*width,r=max(.06,girth(body,c.x,c.y)),l=hypot(d.x*r,d.y)||1
          const a=c.x-d.y/l*k/r*-1,y=c.y-d.x*r/l*k*-1
          return on(a,min(1.5,y),off+(s>0?.004:0)+.004*(1-abs(u-.5)*2))
        },look,B.body,{uv:(u,v)=>[v*5,u*.98]})
      }
    }
    function drape({top,hem,off,flare,look,folds=9,amp=.02,from=0,to=TAU,cols=44,rows=12,tile,shade,z=0,bind=fall}){
      const whole=to-from>TAU-.01
      surface(cols,rows,(u,v)=>{
        const a=from+u*(to-from),y=mix(top,hem,v),t=ease(0,1,v*.9+.1*v*v)
        const waist=girth(body,a,top)+off,hip=girth(body,a,max(.8,y))+off
        const open=hypot(flare[0]*sin(a),flare[1]*cos(a)),r=max(y>.82?hip:0,mix(waist,open,t))
        const pleat=amp*(.25+.75*t)*v*(cos(a*folds+.6*sin(a*3))+.45*cos(a*folds*1.7+1.3+v))
        return [(r+pleat)*sin(a),y+.008*v*cos(a*3),(r+pleat)*cos(a)+z*v]
      },look,bind,{closed:whole,tile:tile||[4,1.6],shade:shade||((u,v)=>.78+.24*v)})
    }
    const hemY=mounted?(o.robe?.5:max(.56,o.hem+.1)):o.robe?.045:o.hem
    if(o.robe){
      const coat=o.coat?cloth(o.coat,SILK,.66):silk,wide=mounted?[.36,.34]:o.woman?[.35,.33]:[.33,.29]
      drape({top:1.03,hem:hemY,off:.018,flare:[wide[0]-.03,wide[1]-.03],look:cloth(o.under,DRAPE,.8),folds:8,amp:.012,tile:[3,1]})
      drape({top:1.06,hem:hemY+(o.woman?.02:.09),off:.026,flare:wide,look:o.woman?{...silk}:coat,folds:o.woman?13:9,amp:o.woman?.022:.017,from:o.woman?0:.22,to:o.woman?TAU:TAU-.22})
      if(!o.woman)for(const s of [-1,1])drape({top:1.06,hem:hemY+.088,off:.0285,flare:[wide[0]+.003,wide[1]+.003],look:braid,folds:9,amp:.017,from:s>0?.2:TAU-.31,to:s>0?.31:TAU-.2,cols:2,uv:1,tile:[1,8]})
      drape({top:hemY+.13,hem:hemY+(o.woman?.018:.088),off:.02,flare:[wide[0]+.002,wide[1]+.002],look:{...braid,layer:TRIM},folds:0,amp:0,cols:2,from:9,to:9})
      // Outer coat over the chest.
      surface(44,12,(u,v)=>{const y=mix(1.445,1.02,v);return on(u*TAU,y,.021+.006*noise(u*22,y*20)*v)},coat,B.body,{closed:true,tile:[2.5,1.2],shade:(u,v)=>1-.2*ease(.7,1,v)})
      collar(cloth(o.under,WOOL),.05,.0245)
      collar(braid,.042,.031)
      for(const s of [-1,1]){
        const S=J['upperarm01.L'],L=J['lowerarm01.L'],W=J['wrist.L'],big=o.woman?.2:.235
        const tubeAt=(u,v,grow=0)=>{
          const y=mix(S[1]-.03,W[1]+.012,v)
          const cx=y>L[1]?mix(S[0],L[0],(S[1]-y)/(S[1]-L[1])):mix(L[0],W[0],(L[1]-y)/(L[1]-W[1])),a=u*TAU,back=max(0,-cos(a))
          const r=.047+.016*ease(0,.25,v)+.014*ease(.35,1,v)+.0045*noise(y*34,a*1.4)*(1-v*.5)+grow
          const hang=big*ease(.3,1,v)*back**1.4
          return [s*(cx+(r*(1-.25*back*v)+.004)*sin(a)),y-.035*back*ease(.6,1,v),r*cos(a)*1.02-hang]
        }
        surface(20,18,(u,v)=>tubeAt(u,v),coat,sleeve(s,L[1]),{closed:true,tile:[2,2],flip:s<0,shade:(u,v)=>.86+.16*v})
        surface(20,2,(u,v)=>tubeAt(u,.93+v*.072,.0035),braid,sleeve(s,L[1]),{closed:true,flip:s<0,uv:(u,v)=>[u*7,v]})
      }
      // Tied sash with a jade pendant.
      const sash=o.vest||o.woman?cloth(o.woman?o.shawl:o.vest,SILK,.55):cloth(0x3a3038,SILK,.55),tall=o.woman?.085:.05
      surface(40,3,(u,v)=>on(u*TAU,1.05+tall*(.5-v)*1,.036+.005*sin(v*PI)),sash,B.body,{closed:true,tile:[4,.4]})
      flow(on(.1,1.03,.045),[.045,.62,girth(body,.1,.9)+.09],.034,sash,fall,{bow:-.012})
      flow(on(-.06,1.03,.045),[-.025,.7,girth(body,.1,.9)+.082],.03,sash,fall,{bow:-.012})
      const jade={layer:IRON,dye:0x5d9c80,rough:.18}
      tube([on(.55,1.03,.05),[.12,.94,girth(body,.55,.9)+.0],[.125,.9,.135]],.0028,{layer:LEATHER,dye:0x8c2a24,rough:.8},fall)
      surface(12,4,(u,v)=>{const a=u*TAU,b=v*TAU;return [.125+(.0165+.0055*cos(b))*sin(a),.885+(.0165+.0055*cos(b))*cos(a),.14+.0045*sin(b)]},jade,fall,{closed:true})
    }else{
      // Belted coat skirts under two pairs of laced thigh guards.
      drape({top:1.02,hem:hemY,off:.022,flare:mounted?[.33,.3]:[.285,.245],look:cloth(o.dye,DRAPE),tile:[4,.9],folds:10,amp:.015,from:mounted?.5:.1,to:TAU-(mounted?.5:.1)})
      if(!mounted)drape({top:1.02,hem:hemY+.012,off:.0235,flare:[.288,.248],look:cloth(o.dye,DRAPE),tile:[.2,.9],folds:10,amp:.013,from:-.14,to:.16,cols:4})
      for(const [a,b,hem] of [[.16,1.28,.6],[1.36,2.5,.645],[-1.28,-.16,.6],[-2.5,-1.36,.645]]){
        const h=hem+(mounted?.02:0),flare=mounted?[.36,.34]:[.262,.224]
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
        surface(16,20,(u,v)=>guard(u,v),armour,held,{tile:[1.15,.82],flip:s>0,shade:(u,v)=>.8+.24*v})
        surface(16,2,(u,v)=>guard(u,.95+v*.062,.005),braid,held,{tile:[5,1],flip:s>0})
        for(const e of [0,1])surface(1,14,(u,v)=>guard(e?1-u*.03:u*.03,v,.006),{...leather,dye:0x3a2219},held,{tile:[.1,2],flip:s>0})
        if(o.metal===gold||[1,2,5,10].includes(id))ball([s*(S[0]+.066*wide),S[1]+.035,S[2]+.012],[.023,.026,.027],cast,arm,{cols:12,rows:8,tile:[1,.5]})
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
        const a=(u-.5)*2,th=PI+a*1.5,top=on(th,1.432-.012*abs(a),o.fur?.075:.05),t=ease(0,1,v**.75)
        const spread=mounted?.4:.36,fold=cos(a*PI*3.6+.5*sin(v*3))+.4*cos(a*PI*7.3+1)
        const x=mix(top[0],a*spread,t),z=mix(top[2],-.2-.09*v+.05*a*a-(mounted?.22*v:0),t)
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
      flat([[.7,.02,-.02],[.77,.05,-.03],[.84,.085,-.012],[.95,.112,.002],[1.06,.112,.024],[1.14,.078,.044],[1.2,.03,.028]],blade,.0075)
      flat([[.83,-.004,-.03],[.86,-.012,-.062],[.89,-.012,-.03]],blade,.005)
      ball(grip(0,.725,0),[.022,.03,.036],cast,G)
      tassel(.7,0xa92d22)
    }else if(o.weapon==='serpent'){
      haft(-.86,.84)
      const wave=y=>.026*sin((y-.84)*22)
      flat([.84,.89,.94,.99,1.04,1.09,1.14,1.2,1.26].map((y,i)=>[y,wave(y)+.026*(1-i/9),wave(y)-.026*(1-i/9)]),blade,.007)
      ball(grip(0,.83,0),[.02,.028,.024],cast,G)
      tassel(.81,0x9c2a20)
    }else if(o.weapon==='spear'||o.weapon==='halberd'){
      haft(-.86,.84)
      flat([[.83,.012,-.012],[.88,.03,-.03],[.94,.03,-.03],[1.02,.018,-.018],[1.1,.002,-.002]],blade,.009)
      if(o.weapon==='halberd'){
        flat([[.8,.13,.1],[.86,.15,.105],[.93,.155,.112],[1.0,.14,.12],[1.05,.12,.118]],blade,.006)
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
      for(let k=-5;k<=5;k++){const a=k*.19,l=.25-.006*k*k*.6;surface(3,9,(u,v)=>{const t=v,wd=.034*sin(min(1,t*1.25+.12)*PI*.86)*(u-.5)*2;return grip(.012*(k%2)+.006*abs(u-.5),.055+t*l*cos(a)-wd*sin(a),t*l*sin(a)+wd*cos(a))},{layer:COAT,dye:0xe8e2d2,rough:.8},G,{tile:[.3,.8],shade:(u,v)=>abs(u-.5)<.2?.82:1.06-.35*ease(.85,1,v)})}
      tube([grip(0,-.09,0),grip(0,.03,0),grip(0,.09,0)],.0088,{layer:LEATHER,dye:0x4b1f16,rough:.3},G,{sides:8})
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
    const N=512,data=new Uint8Array(N*N*4*16)
    for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=150;data[i+3]=255}
    const map=new T.DataArrayTexture(data,N,N,16)
    map.format=T.RGBAFormat
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.needsUpdate=true
    const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:1})
    material.onBeforeCompile=shader=>{
      shader.uniforms.scans={value:map}
      shader.vertexShader='attribute vec3 uvl;attribute vec2 finish;varying vec3 vUvl;varying vec2 vFinish;\n'+
        shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUvl=uvl;vFinish=finish;')
      shader.fragmentShader='uniform highp sampler2DArray scans;varying vec3 vUvl;varying vec2 vFinish;\nfloat grain;float gilt;\n'+
        'float level(vec4 c){return sqrt(dot(c.rgb,vec3(.3,.59,.11)));}\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`
          float layer=floor(vUvl.z+.5);
          vec4 scan=texture(scans,vec3(vUvl.xy,layer));
          gilt=0.;
          if(layer==12.){if(scan.a<.36)discard;scan.rgb/=max(.5,scan.a);}
          grain=level(scan);
          if(layer<4.)diffuseColor.rgb*=scan.rgb*vColor;
          else{
            diffuseColor.rgb*=vColor*clamp(scan.rgb*2.75,0.,2.4);
            if(layer==7.||layer==8.){gilt=clamp((1.-scan.a)*1.7,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.29,.085)*(.45+grain),gilt*.85);}
          }`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(vFinish.x+(.55-grain)*.35*step(.3,vFinish.y),.42,gilt),.05,1.);')
        .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(vFinish.y,.75,gilt);')
        .replace('#include <normal_fragment_maps>',`
          vec2 du=dFdx(vUvl.xy),dv=dFdy(vUvl.xy);
          float deep=layer<4.?.0025:layer==10.?.0045:layer==4.||layer==5.||layer==11.?.012:layer>11.?.008:.009;
          float hx=level(texture(scans,vec3(vUvl.xy+du,layer)))-grain,hy=level(texture(scans,vec3(vUvl.xy+dv,layer)))-grain;
          vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
          vec3 r1=cross(py,normal),r2=cross(normal,px);
          float det=dot(px,r1)*faceDirection;
          normal=normalize(abs(det)*normal-sign(det)*deep*relief*(hx*r1+hy*r2));`)
      // Figures are drawn at many sizes; keep the relief proportional to them.
      shader.fragmentShader=shader.fragmentShader.replace('float grain;','uniform float relief;float grain;')
      shader.uniforms.relief=reliefScale
    }
    const ready=Promise.all(formLayers.map(async(src,i)=>{
      const img=new Image()
      img.src=src
      await img.decode()
      const c=document.createElement('canvas')
      c.width=c.height=N
      const g=c.getContext('2d',{willReadFrequently:true})
      g.drawImage(img,0,0,N,N)
      data.set(g.getImageData(0,0,N,N).data,i*N*N*4)
    })).then(()=>{map.needsUpdate=true})
    return atlas={material,ready,map}
  }
  const reliefScale={value:1}

  function skeleton(id,mounted){
    const o=suits[id],J=joints[o.woman?'woman':o.body||'man'],root=new T.Group(),at={}
    // Groups stand at the joints of the standing pose, so rest rotations are zero.
    const bone=(name,parent,p)=>{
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
    bone('gear','body',[0,1.1,.3])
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
    const mesh=new T.SkinnedMesh(geometry||dress(id,mounted),materials().material)
    mesh.frustumCulled=false
    root.add(mesh)
    mesh.bind(new T.Skeleton(boneNames.map(n=>nodes[n])),new T.Matrix4())
    const o=suits[id],stature=o.tall||1
    const n=nodes,W=joint['wrist.L']
    const m={root,mesh,id,nodes:n,person:n.person,body:n.body,neck:n.neck,gear:n.gear,cape:n.cape,rest,stature,
      legs:[-1,1].map(s=>({s,leg:n[s>0?'legL':'legR'],shin:n[s>0?'shinL':'shinR'],foot:n[s>0?'footL':'footR']})),
      arms:[-1,1].map(s=>({s,arm:n[s>0?'armL':'armR'],elbow:n[s>0?'elbowL':'elbowR']})),
      // Middle of the closed fist, relative to the elbow.
      grip:[.022,W[1]-rest.elbowL[1]-.088,.022],hip:rest.legL[1],suit:o,armed:!o.robe,scholar:!!o.robe,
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
    cape.rotation.y=.035*sin(t*1.4)+.06*swingArm
    for(const {leg,shin,foot,s} of legs){
      if(ride){
        leg.rotation.set(-1.03+.02*swingArm+.09*post,s*.18,s*.42)
        shin.rotation.set(1.13+.03*swingArm-.12*post,0,-s*.24)
        foot.rotation.set(-.16,0,-s*.12)
        continue
      }
      const own=stride(phase+(s<0?.5:0),step.duty,max(.06,.5*step.duty*step.length-.09)*ground,.085+.15*run),relaxed=s*(m.armed?-.05:.018)+(m.armed?.02:0)
      const z=mix(relaxed,own.z,walk),up=own.up*walk,drop=person.position.y-.072-up
      const [thigh,calf]=reach(.42,.4135,z,min(drop,.8315),1)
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
    const sun=new T.DirectionalLight(0xffe7c4,3.3)
    sun.position.set(-4,7,3)
    const rim=new T.DirectionalLight(0xc4dbff,1.2)
    rim.position.set(3,4,-5)
    scene.add(sun,rim)
    return sun
  }
  return {model,pose,gait,lighting,materials,relief:reliefScale,dress}
})()

