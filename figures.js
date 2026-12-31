const folkModels={200:11,201:24,202:8,203:25,204:19,205:6,206:19,207:20,208:22,209:19}
// An officer of the player's own making wears someone else's armour.
// Heroes of the player's own making borrow a body; the people of far countries (900 and up) have bodies of their own.
const bodyOf=id=>id>=300&&(id<900||state?.life?.extra?.[id])?(id===300?state?.life?.me.look:state?.life?.extra?.[id]?.look)??0:id
function modelId(id){
  id=bodyOf(id)
  return reinforcements[id-firstNewOfficer]?.[5]??folkModels[id]??id
}
// The body an officer wears in three dimensions: everyone past the first eighteen has a suit of their own.
const castId=(id,b=bodyOf(id))=>b!==id?castId(b):reinforcements[id-firstNewOfficer]?1000+id:modelId(id)
function figureId(u){
  if(u.id>=300)u={...u,id:bodyOf(u.id)}
  return u.enemy&&(!u.boss||u.regional)?({궁병:17,창병:20,기병:15,방패병:16,책사:14})[u.role]??18:reinforcements[u.id-firstNewOfficer]&&(u.role==='기병')===(reinforcements[u.id-firstNewOfficer][1]==='기병')?1000+u.id:modelId(u.id)
}
const unitArt=u=>`assets/unit-${u.role==='기병'?'h':''}${figureId(u)}.webp`
const unitPortrait=u=>u.enemy&&!u.boss?unitArt(u):face(u.id)
function soldier(u){
  return `<img class="mini${(u.left??u.enemy)?' left':''}" src="${unitArt(u)}" alt="">`
}

// Ten strides baked from the same 3D model as the standing figure. The browser
// scrolls the strip on the same timeline as the path.
const gaitStrips=new Map(),gaitFrames=10
function gaitStrip(u){
  const key=(u.role==='기병'?'h':'')+figureId(u)
  let strip=gaitStrips.get(key)
  if(!strip){
    strip=new Image()
    strip.src='assets/walk-'+key+'.webp'
    strip.alt=''
    gaitStrips.set(key,strip)
  }
  return strip
}

// Path-traced pieces stand on scanned ground. Each climate has its own sheet.
const fieldFiles=new Map()
function fieldImage(name){
  if(!fieldFiles.has(name))fieldFiles.set(name,(async()=>{
    const img=new Image()
    img.src=`assets/${name}.webp`
    await img.decode()
    return img
  })().catch(e=>{fieldFiles.delete(name);throw e}))
  return fieldFiles.get(name)
}
// Northern winters are white, autumn turns the woods, and the far west is sand.
function fieldClimate(){
  if(sortie==='world')return worldClimate()
  const region=district[selected]?.name||''
  if(region==='양주(涼)')return 'desert'
  if([12,1,2].includes(state.month)&&/유주|기주|병주|청주|연주|서주|사례/.test(region))return 'snow'
  if(region==='교주')return 'green'
  return state.month>8&&state.month<12?'dusk':'day'
}
let fieldPaint=0
async function paintField(keep){
  const canvas=$('#battleMap canvas'),s=cols===64?innerWidth>=1000&&devicePixelRatio<2?76:64:88,serial=++fieldPaint
  $('#field').replaceChildren()
  const w=cols*s,h=rows*s
  if(!keep){canvas.width=w;canvas.height=h}
  resizeField()
  const climate=fieldClimate(),land=climate==='dusk'?'autumn':climate==='green'?'day':climate
  const [turf,earth,leaf,water,nature,works]=await Promise.all([`ground-${land}`,land==='snow'||land==='desert'?`ground-${land}2`:'ground-earth','ground-leaf','ground-water',`bf-${land}`,'bf-camp'].map(fieldImage))
  if(serial!==fieldPaint)return
  const page=canvas.getContext('2d',{alpha:false})
  let seed=selected*37+28
  const r=()=>(seed=seed*16807%2147483647)/2147483647
  const pick=a=>a[Math.floor(r()*a.length)]
  const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t
  const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  // Coverage of every kind of ground, sampled more finely than the grid.
  const M=cols===64?16:22,W=cols*M,H=rows*M
  const lattice=Float32Array.from({length:4096},r)
  const noise=(x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=ease(0,1,x-i),v=ease(0,1,y-j),q=(a,b)=>lattice[(j+b&63)*64+(i+a&63)]
    return mix(mix(q(0,0),q(1,0),u),mix(q(0,1),q(1,1),u),v)
  }
  const flag=list=>{const a=new Uint8Array(rows*cols);for(const p of list)a[p]=1;return a}
  const kinds={wood:flag(woods),rock:flag(rocks),hill:flag(terrain.hills),wet:flag([...river,...bridges])}
  function coverage(list,x,y){
    const u=x-.5,v=y-.5,i=Math.floor(u),j=Math.floor(v),f=u-i,k=v-j
    const q=(a,b)=>list[Math.min(rows-1,Math.max(0,j+b))*cols+Math.min(cols-1,Math.max(0,i+a))]
    return mix(mix(q(0,0),q(1,0),f),mix(q(0,1),q(1,1),f),k)
  }
  const small=(paint,read)=>{
    const c=document.createElement('canvas')
    c.width=W;c.height=H
    const q=c.getContext('2d',{willReadFrequently:!!read})
    paint(q)
    return c
  }
  // Worn cart roads as a soft mask of their own.
  const lanes=small(q=>{
    q.scale(M,M)
    q.lineJoin=q.lineCap='round'
    q.strokeStyle='#fff'
    const road=(points,width)=>{for(let i=0;i<6;i++){q.globalAlpha=.34;q.lineWidth=width*(1-i*.11);q.beginPath();for(const [x,y] of points)q.lineTo(x+.5,y+.5);q.stroke()}}
    if(cols===64){
      road([[32,-1],[32,7],[31,15],[31.5,23],[31.5,29],[31,38],[32,43],[32,51]],1.95)
      for(const p of terrain.depots){
        const x=p%cols,k=x<32?22:41
        road([[32,6],[k,10],[x,18],[x,31],[k,36],[32,43]],1.2)
        road([[k,10],[k,35]],.9)
      }
    }else if(cols>12){
      road([[14,-1],[14,3],[13,7],[13.5,10],[13.5,12],[13,15],[14,19],[14,23]],1.3)
      for(const p of terrain.depots){
        const x=p%cols
        road([[14,3],[x<14?11:16,4],[x,6],[x,13],[x<14?9:18,16],[14,19]],.8)
      }
    }
  },true).getContext('2d').getImageData(0,0,W,H).data
  const layers=Object.fromEntries(['earth','rut','wood','wet','shoal','bank','rim','light'].map(k=>[k,new ImageData(W,H)]))
  const height=new Float32Array(W*H),wetAt=new Float32Array(W*H)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=j*W+i,x=(i+.5)/M,y=(j+.5)/M
    const a=noise(x*1.1+7,y*1.1),b=noise(x*2.7,y*2.7+9),c=noise(x*6.1+3,y*6.1),wide=noise(x*.19,y*.19+4)*.62+noise(x*.47+5,y*.47)*.38
    const u=x+(a-.5)*.62+(b-.5)*.3,v=y+(b-.5)*.52+(a-.5)*.34,rough=(c-.5)*.3
    const wood=coverage(kinds.wood,u,v)+rough,stone=coverage(kinds.rock,u,v)+rough,hill=coverage(kinds.hill,u,v)+rough,wet=coverage(kinds.wet,x+(a-.5)*.3,y+(b-.5)*.36)+rough*.25
    const alpha=(name,q)=>layers[name].data[k*4+3]=255*clamp(q)
    const lane=lanes[k*4+3]/255
    alpha('earth',Math.max(ease(.56,.72,wide+(b-.5)*.26+(c-.5)*.18)*.8,lane*(.7+.6*c),ease(.02,.3,wet)*.9,ease(.05,.55,stone)*.75,ease(.1,.6,hill)*.35))
    // Two wheel ruts run down the middle of every road.
    alpha('rut',ease(.8,1,lane)*(b-.35)*.3)
    alpha('wood',ease(.2,.75,wood)*.9)
    alpha('wet',ease(.40,.47,wet))
    alpha('shoal',(1-ease(.47,.74,wet))*ease(.40,.47,wet)*.75)
    wetAt[k]=wet
    height[k]=a*.16+b*.09+wide*.9-ease(.1,.5,wet)*.2+ease(.1,1,hill)*.25+ease(.1,1,stone)*.3+c*.03
  }
  // The river lies below the meadow: its far bank shows a face and throws a shade on the water.
  const drop=Math.round(M*.32),shore=v=>ease(.40,.47,v),up=(k,j,n)=>j-n>=0?shore(wetAt[k-n*W]):1
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const k=j*W+i,on=shore(wetAt[k]),here=on>.5
    if(on>.02){
      layers.bank.data[k*4+3]=255*on*(1-up(k,j,drop))
      let shade=0
      for(let n=1;n<=4;n++)shade+=1-up(k,j,drop+n*2)
      layers.rim.data[k*4+3]=on*shade*42
    }
    const q=(a,b)=>height[Math.min(H-1,Math.max(0,j+b))*W+Math.min(W-1,Math.max(0,i+a))]
    // The sun stands in the west, as it does over every standing piece.
    const lit=Math.max(-1,Math.min(1,((q(1,0)-q(-1,0))*.95-(q(0,1)-q(0,-1))*.3)*M/12*3.2)),d=layers.light.data
    d[k*4]=lit>0?255:22;d[k*4+1]=lit>0?236:20;d[k*4+2]=lit>0?186:26
    d[k*4+3]=here?0:Math.abs(lit)*(lit>0?80:120)
  }
  // Narrow bands keep a phone from holding two boards in memory.
  const band=400,sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=band
  const brush=sheet.getContext('2d')
  const tiled=(img,scale)=>{const p=page.createPattern(img,'repeat');p.setTransform(new DOMMatrix().scale(scale,scale*.8));return p}
  function lay(name,fill){
    // Only the bands that hold something are painted; the river's four layers cross few of them.
    const d=layers[name].data,used=new Set
    for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(d[(j*W+i)*4+3]>2){for(const e of [j-1,j+2])used.add(Math.floor(Math.min(h-1,Math.max(0,e*h/H))/band));break}
    const mask=small(q=>q.putImageData(layers[name],0,0))
    for(let y=0;y<h;y+=band){
      if(!used.has(y/band))continue
      brush.setTransform(1,0,0,1,0,-y)
      brush.globalCompositeOperation='copy'
      brush.imageSmoothingQuality='medium'
      const top=Math.max(0,Math.floor(y*H/h)-2),end=Math.min(H,Math.ceil((y+band)*H/h)+2)
      brush.drawImage(mask,0,top,W,end-top,0,top*h/H,w,(end-top)*h/H)
      if(fill){
        brush.globalCompositeOperation='source-in'
        for(const f of [].concat(fill)){brush.fillStyle=f;brush.fillRect(0,y,w,band);brush.globalCompositeOperation='source-atop'}
      }
      page.drawImage(sheet,0,y)
    }
  }
  const k=s/64
  page.fillStyle=tiled(turf,.5*k)
  page.fillRect(0,0,w,h)
  // A second, wider print of the same ground hides the repeat.
  page.globalAlpha=.42
  page.fillStyle=tiled(turf,1.37*k)
  page.fillRect(0,0,w,h)
  page.globalAlpha=1
  if(climate==='green'){page.fillStyle='#2f7d2426';page.fillRect(0,0,w,h)}
  lay('earth',tiled(earth,.55*k))
  lay('rut','#2c1c0c')
  lay('wood',land==='snow'||land==='desert'?tiled(earth,.45*k):[tiled(leaf,.4*k),land==='autumn'?'#a8551c2e':'#1e2c0a4d'])
  lay('light')
  lay('wet',[tiled(water,.5*k),land==='snow'?'#8fb4c840':land==='desert'?'#3f8a7a30':'#0000'])
  lay('shoal',land==='desert'?'#8fb39a70':'#86a8986b')
  lay('rim','#061420')
  lay('bank',[tiled(earth,.4*k),'#1a100899'])
  sheet.width=sheet.height=0
  // ---------------------------------------------------------------- standing pieces
  const {px,sheets}=fieldAtlas,things=[]
  const put=(img,item,x,y,scale=1,wide=1,deep=1,fit)=>{
    const [sx,sy,sw,sh,ax,ay]=item,q=s/px*scale
    if(fit){
      const u=s/px*fit[0]/wide,v=s/px*fit[1]/deep
      return page.drawImage(img,sx,sy,sw,sh,x*s-ax*u,y*s-ay*v,sw*u,sh*v)
    }
    // Scaled about the middle of the footprint's front edge, where the piece meets the ground.
    page.drawImage(img,sx,sy,sw,sh,(x+wide/2)*s-(ax+wide*px/2)*q,(y+deep)*s-(ay+deep*px)*q,sw*q,sh*q)
  }
  const nat=(name,x,y,o={})=>things.push({img:nature,item:sheets[land][name],x,y,base:y+(o.deep||1),low:o.low,...o})
  const work=(name,p,o={})=>things.push({img:works,item:sheets.camp[name],x:p%cols+(o.dx||0),y:Math.floor(p/cols),base:Math.floor(p/cols)+1,...o})
  function massif(list,shapes){
    const free=new Set(list),near=(p,a,b)=>{for(let v=0;v<b;v++)for(let u=0;u<a;u++)if(!free.has(p+v*cols+u)||p%cols+u>=cols)return false;return true}
    const cells=[...free].sort((a,b)=>r()-.5)
    for(const [name,count,a,b] of shapes)for(const p of a*b>1?cells:[...free]){
      if(!free.has(p)||!near(p,a,b))continue
      for(let v=0;v<b;v++)for(let u=0;u<a;u++)free.delete(p+v*cols+u)
      nat(name+Math.floor(r()*count),p%cols,Math.floor(p/cols),{wide:a,deep:b,scale:.96+r()*.14})
    }
  }
  // Every rise is one body of land, however many squares it covers.
  const slopes=new Set(terrain.hills)
  for(const first of terrain.hills){
    if(!slopes.has(first))continue
    const group=[first]
    slopes.delete(first)
    for(const p of group)for(const n of [p-1,p+1,p-cols,p+cols])if(slopes.has(n)&&distance(p,n)===1){slopes.delete(n);group.push(n)}
    const xs=group.map(p=>p%cols),ys=group.map(p=>Math.floor(p/cols)),x0=Math.min(...xs),y0=Math.min(...ys),a=Math.max(...xs)-x0+1,b=Math.max(...ys)-y0+1
    if(group.length<4){for(const p of group)nat('hill11',p%cols,Math.floor(p/cols),{low:true});continue}
    const size=[[7,7],[7,5],[5,5],[5,3],[3,5],[3,3]].sort((p,q)=>Math.abs(Math.log(p[0]/a))+Math.abs(Math.log(p[1]/b))-Math.abs(Math.log(q[0]/a))-Math.abs(Math.log(q[1]/b)))[0]
    nat('hill'+size.join(''),x0,y0,{wide:size[0],deep:size[1],low:true,fit:[a,b],base:y0+b})
  }
  massif(rocks,[['peakL',2,4,3],['peakM',3,3,2],['peakS',3,2,2],['peakV',2,1,3],['peakW',2,1,2],['peakT',4,1,1]])
  // Trees thin out in front of anything the player must be able to read.
  const marks=flag([...terrain.forts,...terrain.depots,...bridges,...[terrain.camp,terrain.hq,aidCell,exitCell].filter(p=>p>=0)])
  for(const p of woods){
    const x=p%cols,y=Math.floor(p/cols),shy=p>=cols&&marks[p-cols]?.6:1
    nat('tree'+Math.floor(r()*9),x+(r()-.5)*.34,y-r()*.26,{scale:(.84+r()*.3)*shy})
    if(shy===1&&r()<.45)nat('tree'+Math.floor(r()*9),x+(r()<.5?-.36:.36),y+.02+r()*.1,{scale:.5+r()*.2})
  }
  const plain=p=>!blocked.has(p)&&!kinds.wet[p]&&!kinds.wood[p]&&!marks[p]
  for(let n=0;n<cols*rows*.3;n++){
    const p=Math.floor(r()*cols*rows)
    if(plain(p))nat('bit'+Math.floor(r()*6),p%cols+(r()-.5)*.7,Math.floor(p/cols)+(r()-.5)*.6,{low:true,scale:.6+r()*.5})
  }
  const ramparts=flag(walls)
  for(const p of walls){
    const x=p%cols,at=(dx,dy)=>x+dx>=0&&x+dx<cols&&ramparts[p+dy*cols+dx]===1
    work('wall'+(at(0,-1)*1+at(0,1)*2+at(1,0)*4+at(-1,0)*8),p)
  }
  const deck=flag(bridges)
  for(const p of bridges)work('span'+((p%cols>0&&deck[p-1])*1+(p%cols<cols-1&&deck[p+1])*2),p,{low:true})
  for(const p of terrain.forts)work('fort',p)
  for(const p of terrain.depots)work(terrain.taken.includes(p)?'depot1':'depot0',p,{scale:1.12})
  if(terrain.camp>=0){work('camp',terrain.camp,{scale:1.15});work('hq',terrain.hq,{scale:1.15})}
  if(escapeGoal())for(const dx of [-.45,.45])work('flag',exitCell,{dx})
  things.sort((a,b)=>!!b.low-!!a.low||a.base-b.base||a.x-b.x)
  page.imageSmoothingQuality='high'
  for(const t of things)put(t.img,t.item,t.x,t.y,t.scale,t.wide,t.deep,t.fit)
  if(isStory()&&!aid){
    const x=(aidCell%cols+.5)*s,y=(Math.floor(aidCell/cols)+.5)*s,q=s/100
    const dot=(dy,a,b,c)=>{page.fillStyle=c;page.beginPath();page.ellipse(x,y+dy*q,a*q,b*q,0,0,Math.PI*2);page.fill()}
    dot(24,26,9,'#1c150660');dot(-8,25,25,'#fff');dot(-8,22,22,'#c4281a')
    page.fillStyle='#fff';page.fillRect(x-4*q,y-25*q,8*q,21*q);dot(4,4.4,4.4,'#fff')
  }
  miniature()
}
