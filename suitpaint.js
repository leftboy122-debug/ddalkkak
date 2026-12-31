// Painted costumes. Every suit was photographed from the front and from behind in its resting pose, repainted by hand,
// and is laid back over the figure here. Flanks and folds the painter could not see keep the woven cloth beneath.
const suitPaint=(()=>{
  const WIDE=1.1,TALL=2.15,LIFT=.03,phone=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches
  const N=phone?512:896,DEEP=phone?20:28
  const slots=[],worn=new Map();let map=null,clock=0
  // One shared stack of pages; a page is given to a suit when it is first worn, and taken back from the one unseen longest.
  function pages(){
    if(map)return map
    map=new T.DataArrayTexture(new Uint8Array(N*N*4*DEEP),N,N,DEEP)
    Object.assign(map,{format:T.RGBAFormat,colorSpace:T.SRGBColorSpace,magFilter:T.LinearFilter,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true,anisotropy:4,needsUpdate:true})
    return map
  }
  const painted=id=>Number.isInteger(id)&&(id>=0&&id<56||id>1020&&id<1155)
  function forget(slot){
    for(const r of slot.geos){const g=r.deref();if(!g||g.userData.page!==slot)continue
      const a=g.attributes.wrap;for(let i=0;i<a.count;i++){a.setZ(i,0);a.setW(i,0)}a.needsUpdate=true;g.userData.page=null}
    worn.delete(slot.id);slot.geos=[]
  }
  function page(id){
    let s=worn.get(id);if(s){s.used=++clock;return s}
    pages()
    if(slots.length<DEEP){s={n:slots.length,geos:[]};slots.push(s)}else{s=slots.reduce((a,b)=>b.used<a.used?b:a);forget(s)}
    s.id=id;s.used=++clock;worn.set(id,s)
    const data=map.image.data,size=N*N*4,at=s.n*size;data.fill(0,at,at+size);map.addLayerUpdate(s.n);map.needsUpdate=true
    const img=new Image();img.src=`./assets/suit/${id}.webp`
    s.ready=img.decode().then(()=>{
      if(s.id!==id)return
      const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high'
      g.drawImage(img,0,0,N,N);data.set(g.getImageData(0,0,N,N).data,at);map.addLayerUpdate(s.n);map.needsUpdate=true
    }).catch(()=>{})
    return s
  }
  // Which points the painter could see: a coarse depth picture from the front and one from behind.
  function sight(X,Y,Z,index,skip){
    const W=110,H=215,front=new Float32Array(W*H).fill(-9),back=new Float32Array(W*H).fill(-9)
    for(let k=0;k<index.count;k+=3){
      const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2);if(skip[a]===1||skip[b]===1||skip[c]===1)continue
      const ax=(X[a]/WIDE+.5)*W,ay=(Y[a]+LIFT)/TALL*H,bx=(X[b]/WIDE+.5)*W,by=(Y[b]+LIFT)/TALL*H,cx=(X[c]/WIDE+.5)*W,cy=(Y[c]+LIFT)/TALL*H
      const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay),x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)))
      const mark=(x,y,z)=>{if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x;if(z>front[i])front[i]=z;if(-z>back[i])back[i]=-z}
      mark(Math.floor(ax),Math.floor(ay),Z[a]);if(Math.abs(area)<1e-6)continue
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,u=((bx-px)*(cy-py)-(cx-px)*(by-py))/area,v=((cx-px)*(ay-py)-(ax-px)*(cy-py))/area,w=1-u-v;if(u>=0&&v>=0&&w>=0)mark(x,y,u*Z[a]+v*Z[b]+w*Z[c])}
    }
    return i=>{const x=Math.floor((X[i]/WIDE+.5)*W),y=Math.floor((Y[i]+LIFT)/TALL*H);if(x<0||y<0||x>=W||y>=H)return [0,0];const k=y*W+x
      return [Math.min(1,Math.max(0,1-(front[k]-Z[i]-.055)/.05)),Math.min(1,Math.max(0,1-(back[k]+Z[i]-.055)/.05))]}
  }
  const ease=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
  // `flat` undoes the longer leg of a rider; `beast` lists bones that are not the man's own body.
  // `gown`: the bones a lady's skirt hangs from; round the hip the painter saw the lining, so the silk itself is shown.
  function wear(g,id,flat,beast,gown){
    if(!painted(id)){g.setAttribute('wrap',new T.BufferAttribute(new Float32Array(g.attributes.position.count*4),4));return g}
    const u=g.userData;if(u.page&&u.page.id===id){u.page.used=++clock;return g}
    const s=page(id);u.page=s;s.geos.push(new WeakRef(g))
    if(!u.seen){
      const P=g.attributes.position,Q=g.attributes.normal,b=g.attributes.skinIndex,w=g.attributes.skinWeight,V=P.count,X=new Float32Array(V),Y=new Float32Array(V),Z=new Float32Array(V),skip=new Uint8Array(V)
      for(let i=0;i<V;i++){X[i]=P.getX(i);Y[i]=flat(P.getY(i));Z[i]=P.getZ(i);let m=0;for(let e=1;e<4;e++)if(w.getComponent(i,e)>w.getComponent(i,m))m=e;m=b.getComponent(i,m);skip[i]=beast.has(m)?1:gown?.has(m)?2:0}
      const look=sight(X,Y,Z,g.index,skip),a=new Float32Array(V*4)
      for(let i=0;i<V;i++){a[i*4]=X[i];a[i*4+1]=Y[i];if(skip[i]===1)continue;let [f,k]=look(i);const n=Q.getZ(i);if(skip[i]===2&&Y[i]>.66&&Y[i]<1.0){const y=ease(.68,.74,Y[i])*ease(.98,.93,Y[i]);k*=1-y;f*=1-y*ease(.10,.15,Math.abs(X[i]))}a[i*4+2]=f*ease(-.05,.36,n);a[i*4+3]=k*ease(-.05,.36,-n)}
      u.seen=a
    }
    const a=u.seen.slice();for(let i=0;i<a.length;i+=4)a[i]+=(s.n+1)*10
    if(g.attributes.wrap){g.attributes.wrap.array.set(a);g.attributes.wrap.needsUpdate=true}else g.setAttribute('wrap',new T.BufferAttribute(a,4))
    return g
  }
  // Recorded crowds keep a thinned copy of their own: `pick` takes the points they kept, `hang` puts the paint on.
  function pick(g,keep){const a=g.userData.seen;if(!a)return null;const o=new Float32Array(keep.length*4);keep.forEach((i,k)=>{for(let e=0;e<4;e++)o[k*4+e]=a[i*4+e]});return o}
  function hang(g,base,id){
    if(!base){if(!g.attributes.wrap)g.setAttribute('wrap',new T.BufferAttribute(new Float32Array(g.attributes.position.count*4),4));return}
    const u=g.userData;if(u.page&&u.page.id===id){u.page.used=++clock;return}
    const s=page(id),a=base.slice();for(let i=0;i<a.length;i+=4)a[i]+=(s.n+1)*10
    u.page=s;s.geos.push(new WeakRef(g));if(g.attributes.wrap){g.attributes.wrap.array.set(a);g.attributes.wrap.needsUpdate=true}else g.setAttribute('wrap',new T.BufferAttribute(a,4))
  }
  const vertex='attribute vec4 wrap;varying vec4 vWrap;\n'
  const fragment='uniform highp sampler2DArray suitPages;varying vec4 vWrap;\n'
  const colour=`
    {float page=floor((vWrap.x+5.)/10.)-1.,sx=(vWrap.x-page*10.-10.)/${WIDE.toFixed(2)},seen=max(vWrap.z,vWrap.w);
    vec2 A=vec2((sx+.5)*.5,1.-(vWrap.y+${LIFT.toFixed(2)})/${TALL.toFixed(2)}),B=vec2(.5+(.5-sx)*.5,A.y);
    vec4 F=texture(suitPages,vec3(A,page)),K=texture(suitPages,vec3(B,page));
    if(page>-.5&&seen>.004){vec4 P=(F*vWrap.z+K*vWrap.w)/(vWrap.z+vWrap.w);float over=smoothstep(.0,.55,seen)*P.a;diffuseColor.rgb=mix(diffuseColor.rgb,P.rgb*(.96-.20*smoothstep(.35,.85,dot(P.rgb,vec3(.3,.59,.11)))),over);}}`
  const album=()=>[...Array(56).keys(),...Array.from({length:134},(_,k)=>1021+k)].map(i=>`./assets/suit/${i}.webp`)
  return {album,pages,wear,pick,hang,page,painted,vertex,fragment,colour,ready:()=>Promise.all(slots.map(s=>s.ready))}
})()
