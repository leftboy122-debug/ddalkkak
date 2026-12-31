// The wide world on foot: foreign cities with markets, palaces and harbours, ships, and the people who live there.
const roamAbroad=(()=>{
  const {clamp,lerp,hash,ease}=roamLand,TAU=Math.PI*2,phone=matchMedia('(pointer:coarse)').matches
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  let api,K
  // ---------------------------------------------------------------- how each people builds
  const styles={
    han:{home:'tile',roof:'tile',wall:0xd9c8a2,post:0x7c2417,tile:0x3f5560,stone:0x8c887e,fort:'stone',folk:null,guard:207,ship:'junk',cloth:[0xb8412c,0x2f6a86,0x3f7a4a,0xc58a2c]},
    korea:{home:'tile',roof:'tile',wall:0xe6dcc4,post:0x7a3a22,tile:0x454a4e,stone:0x99958a,fort:'stone',folk:null,guard:207,ship:'junk',cloth:[0xc9d8dc,0x7f9f6a,0xc4683a,0xe0d6b8]},
    wa:{home:'stilt',roof:'thatch',wall:0xb98f5a,post:0x5e3d22,tile:0xa98f55,stone:0x8f7a55,fort:'wood',folk:null,guard:207,ship:'junk',cloth:[0xf0ead8,0xb03a2a,0x4a6a8a,0xe0d6b8]},
    rome:{home:'gable',roof:'pediment',wall:0xeadfc6,post:0xefe8d8,tile:0xb9573a,stone:0xcfc3a8,fort:'stone',folk:[900,901,900,901,902],guard:910,ship:'galley',cloth:[0xa62a24,0xf0e6d0,0x5a2a6a,0xd8a83e]},
    egypt:{home:'flat',roof:'lotus',wall:0xdcc391,post:0xd9b97a,tile:0x3a8a8a,stone:0xd2b680,fort:'stone',folk:[902,903,901,900,912],guard:911,ship:'galley',cloth:[0x2f7f8a,0xf0e6d0,0xc8862c,0xa03a24]},
    persia:{home:'flat',roof:'arch',wall:0xcfa873,post:0xb98a4c,tile:0x2f7fa0,stone:0xc09a66,fort:'stone',folk:[902,903,902,903],guard:911,ship:'dhow',cloth:[0x8a1f33,0x2f5f8f,0xd8a83e,0x3f7a55]},
    desert:{home:'flat',roof:'dome',wall:0xd8b582,post:0xb98a54,tile:0x4a93a8,stone:0xc9a36e,fort:'stone',folk:[902,903,902,903,912],guard:911,ship:'dhow',cloth:[0xc8862c,0x9a2a34,0x2f7f8a,0xe8dcc0]},
    axum:{home:'flat',roof:'lotus',wall:0xb98f66,post:0x8a6040,tile:0x9a4a2c,stone:0xa58460,fort:'stone',folk:[912,913,912,913,903],guard:911,ship:'dhow',cloth:[0xd8a83e,0x3f7a4a,0xa62a24,0xf0e6d0]},
    india:{home:'flat',roof:'stupa',wall:0xd99f6c,post:0xa85a32,tile:0xe8dcc0,stone:0xb9764c,fort:'stone',folk:[906,907,906,907],guard:911,ship:'dhow',cloth:[0xe07a1c,0xc22a5a,0x2f8a6a,0xe8c23e]},
    jungle:{home:'stilt',roof:'thatch',wall:0xb08a52,post:0x5a3a20,tile:0x8f7a44,stone:0x7a6a48,fort:'wood',folk:[906,907,907,906],guard:916,ship:'junk',cloth:[0x2f8a6a,0xe07a1c,0xe8dcc0,0x8a2a4a]},
    steppe:{home:'yurt',roof:'tent',wall:0xe8e0cc,post:0x8a4a2a,tile:0xd8cdb0,stone:0x8a7a58,fort:'wood',folk:[904,905,904,205],guard:916,ship:'junk',cloth:[0x2f5a86,0xb8412c,0xe8dcc0,0xc58a2c]},
    tibet:{home:'tower',roof:'flat',wall:0xeee8dc,post:0x7a2a20,tile:0x8a2a20,stone:0xb0a898,fort:'stone',folk:[904,905,904,905],guard:916,ship:'junk',cloth:[0x2f5fb0,0xf0f0ea,0xc22a24,0xe8c23e]},
    maya:{home:'hut',roof:'step',wall:0xeee2c8,post:0xa8432a,tile:0xa8905a,stone:0xc2b494,fort:'stone',folk:[908,909,908,909],guard:916,ship:'canoe',cloth:[0x2f8a5a,0xc8402a,0xe8c23e,0x2f7f9a]},
    andes:{home:'flat',roof:'step',wall:0xc98f56,post:0xa8502c,tile:0xe0b45a,stone:0xb98250,fort:'stone',folk:[908,909,908,909],guard:916,ship:'canoe',cloth:[0xc8402a,0xe8c23e,0xf0e6d0,0x6a2a2a]},
    britain:{home:'round',roof:'thatch',wall:0xc2ae88,post:0x5a3f28,tile:0xb29a5c,stone:0x7a6a4c,fort:'wood',folk:[914,915,914,915],guard:917,ship:'longship',cloth:[0x2f5a86,0x3f6a3a,0x8a5a2c,0xd8cdb0]},
    forest:{home:'long',roof:'thatch',wall:0x8a6640,post:0x4a3018,tile:0x8f7a48,stone:0x6a5236,fort:'wood',folk:[914,915,914,915],guard:917,ship:'longship',cloth:[0x8a2a20,0x3f6a3a,0xd8cdb0,0x5a4a38]},
    taiga:{home:'tipi',roof:'tent',wall:0x9a7a58,post:0x5a3a20,tile:0xa88a64,stone:0x7a6248,fort:'wood',folk:[904,905,904,905],guard:916,ship:'canoe',cloth:[0x9a7a58,0xd8cdb0,0x8a2a20,0x4a6a7a]},
    prairie:{home:'tipi',roof:'tent',wall:0xe0cfa8,post:0x6a4426,tile:0xd8c090,stone:0x8a6f48,fort:'wood',folk:[908,909,908,909],guard:916,ship:'canoe',cloth:[0xc8402a,0x2f7f9a,0xe8c23e,0xf0e6d0]},
    norse:{home:'long',roof:'thatch',wall:0x9a4030,post:0x4a2c1a,tile:0x7d7a50,stone:0x77746a,fort:'wood',folk:[914,915,914,915],guard:917,ship:'longship',cloth:[0xb02a22,0xe8dcc0,0x2f5a86,0xd8a83e]},
    greek:{home:'gable',roof:'pediment',wall:0xf6f2ea,post:0xf2ede2,tile:0xb8623e,stone:0xd8d2c4,fort:'stone',folk:[900,901,901,900,902],guard:910,ship:'galley',cloth:[0x2a62a8,0xf4f0e6,0xc8862c,0x3f7a6a]},
    africa:{home:'round',roof:'thatch',wall:0xb5713f,post:0x5f3a22,tile:0xb99a58,stone:0x9a6a42,fort:'wood',folk:[912,913,912,913],guard:916,ship:'canoe',cloth:[0xe0a02c,0x2f7f4a,0xc23a24,0x2a4a8a]},
    isles:{home:'stilt',roof:'thatch',wall:0xc09a5e,post:0x6a4426,tile:0xa8894a,stone:0x9a8a68,fort:'wood',folk:[906,907,908,907],guard:916,ship:'canoe',cloth:[0x2f8aa0,0xe8703a,0xf0e6d0,0xe8c23e]},
    ice:{home:'igloo',roof:'tent',wall:0xe9f0f6,post:0x6a5038,tile:0xd9d2bf,stone:0xdfe9f1,fort:'stone',folk:[904,905,904,905],guard:916,ship:'canoe',cloth:[0xc8402a,0xf0ece0,0x2f5a86,0xd8a83e]},
    outback:{home:'bark',roof:'thatch',wall:0x9a6a42,post:0x5a3a24,tile:0x8a6a40,stone:0x9a5a34,fort:'wood',folk:[912,913,912,913],guard:916,ship:'canoe',cloth:[0xc05a2a,0xe8dcc0,0x3a2a20,0xd8a83e]}
  }
  const styleKey={고구려:'korea',부여:'korea',백제:'korea',신라:'korea',가야:'korea',탐라:'korea',왜:'wa',흉노:'steppe',상웅:'tibet',월남:'jungle',부남:'jungle',이주:'jungle',실론:'jungle',자바:'jungle',쿠샨:'india',체라:'india',바리가자:'india',페르시아:'persia',로마:'rome',안티오키아:'rome',비잔티온:'rome',아테네:'rome',카르타고:'rome',가데스:'rome',알렉산드리아:'egypt',팔미라:'desert',아덴:'desert',사마르칸트:'desert',악숨:'axum',브리튼:'britain',고트:'forest',시베리아:'taiga',캄차카:'taiga',알류트:'taiga',테오티우아칸:'maya',마야:'maya',모체:'andes',대평원:'prairie',추마시:'prairie','꿈의 대륙':'outback'}
  const key_=c=>styleKey[c?.key]||towns[c?.key]?.style||'han',styleOf=c=>styles[key_(c)]
  const HELLO={rome:'살웨!',egypt:'카이레!',persia:'드루드!',desert:'슐람!',axum:'살람!',india:'나마스테!',jungle:'어서 오세요!',steppe:'먼 길 오셨소!',tibet:'타시델레!',maya:'(두 손을 가슴에 모은다.)',andes:'(조개 나팔을 분다.)',britain:'헤일로!',forest:'하일스!',taiga:'도로보!',ice:'(코끝을 맞대어 인사한다.)',prairie:'(한 손을 들어 인사한다.)',outback:'(노래 한 소절로 인사한다.)',norse:'헤일 사이!',greek:'카이레!',africa:'(북을 두 번 두드려 반긴다.)',isles:'마부하이!',korea:'어서 오십시오!',wa:'(깊이 허리를 숙인다.)',han:'어서 오십시오!'}
  // ---------------------------------------------------------------- a builder's yard: parts, solid walls, floors
  function yard(){
    K??=roam.kit
    const p=[],blocks=[],decks=[]
    const lay=(x,z,ry,parts)=>{for(const g of parts)p.push(K.at(g,x,0,z,0,ry))}
    const spot=(x,z,ry,u,v)=>[x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)]
    const solid=(x,z,ry,u,v,w,d)=>{const [X,Z]=spot(x,z,ry,u,v),t=Math.abs(Math.sin(ry))>.5;blocks.push([X-(t?d:w)/2,Z-(t?w:d)/2,X+(t?d:w)/2,Z+(t?w:d)/2])}
    const floor=(x,z,ry,u,v,w,l,y)=>{const [X,Z]=spot(x,z,ry,u,v);decks.push({x:X,z:Z,c:Math.cos(ry),s:Math.sin(ry),w,l,y})}
    return {p,blocks,decks,lay,solid,floor,spot}
  }
  const flip=(g,n=1)=>g
  // Straight pitched roof with its ridge along x. Tiles have ribs, thatch has a ragged fringe.
  function pitch(w,d,rise,y,hex,thatch){
    const {skin,shade,box,paint}=K,row=Math.max(6,Math.round(w/(thatch?.5:.36))),q=[]
    for(const s of [-1,1]){q.push(skin(row*2,thatch?6:4,(u,v)=>[(u-.5)*w,y+rise*(1-v)-(thatch&&v===1?.12*hash(u*row*2|0,s+7):0),s*v*d/2],(u,v)=>shade(hex,thatch?.86+.24*hash(u*row*2|0,v*6|0):1),(u,v)=>{const k=thatch?2:1.28;return [(u-.5)*w/k,-v*Math.hypot(d/2,rise)/k,thatch?roamKit.THATCH:roamKit.TILE]}))
      if(thatch)q.push(skin(row,1,(u,v)=>[(u-.5)*w,y-.02-.24*v,s*(d/2-.02*v)],()=>shade(hex,.62)))
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([s*w*.44,y-.05,-d*.42,s*w*.44,y-.05,d*.42,s*w*.44,y+rise*.93,0],3));g.computeVertexNormals();q.push(paint(g,thatch?shade(hex,.8):0xe0d4b8))}
    q.push(box(w+.1,.2,.34,0,y+rise+.04,0,shade(hex,.7)));return q
  }
  const cone=(r,h,y,hex,n=22,rag=.8)=>K.skin(n,6,(u,v)=>{const a=u*TAU,q=r*(1-v*.985);return [Math.cos(a)*q*(1+(v<.05?.03*hash(u*n|0,3):0)),y+h*v-(v<.05?.1*hash(u*n|0,5):0),Math.sin(a)*q]},(u,v)=>K.shade(hex,rag+.4*hash(u*n|0,v*6|0)),(u,v)=>[u*Math.round(r*3),v*Math.hypot(r,h)/2,roamKit.THATCH])
  const dome=(r,h,y,hex,n=26)=>K.skin(n,9,(u,v)=>{const a=u*TAU,b=v*Math.PI/2;return [Math.cos(a)*r*Math.cos(b),y+h*Math.sin(b),Math.sin(a)*r*Math.cos(b)]},(u,v)=>K.shade(hex,.92+.14*hash(u*n|0,v*9|0)))
  const drum=(r0,r1,h,y,hex,n=22)=>K.skin(n,3,(u,v)=>{const a=u*TAU,q=lerp(r0,r1,v);return [Math.cos(a)*q,y+h*v,Math.sin(a)*q]},(u,v)=>K.shade(hex,.88+.18*hash(u*n|0,v*3|0)))
  // One dwelling; front faces +z. Returns [parts, width, depth].
  function dwelling(st,n){
    const {box,rod,at,shade}=K,q=[],r=k=>hash(n*7+k,k*13+3),wall=shade(st.wall,.9+.16*r(1)),door=0x4a2c18
    const opening=(x,y,z,w,h,hex=door)=>{q.push(box(w+.24,h+.14,.08,x,y+.05,z,shade(st.post,.9)),box(w,h,.1,x,y,z+.02,hex))}
    const w=6+r(2)*1.8,d=5+r(3)*1.2
    if(st.home==='tile'){K.house(q,0,0,w,d,2.6+r(4)*.4,{wall:st.wall,post:st.post,tile:shade(st.tile,.9+.3*r(5))});return [q,w,d]}
    if(st.home==='gable'){
      const h=r(4)<.45?5.2:3.1;q.push(box(w,h+.4,d,0,h/2-.2,0,wall,0,.03),box(w+.06,1,d+.06,0,.5,0,r(6)<.5?0xa8402c:0xc9a05a,0,.03),box(w+.2,.16,d+.2,0,h,0,0xe8dfcc));opening(0,1.1,d/2,1.1,2.2)
      for(const x of [-w*.32,w*.32]){for(let y=1.9;y<h;y+=2.3){opening(x,y,d/2,.7,.9,0x2c241c);for(const s of [-1,1])q.push(box(.34,.92,.06,x+s*.56,y,d/2+.08,0x4f7a70))}}
      q.push(...pitch(w+.9,d+1,1.25,h,shade(st.tile,.9+.25*r(5))));return [q,w,d]
    }
    if(st.home==='flat'||st.home==='tower'){
      const tall=st.home==='tower',h=tall?4.4+r(4)*1.6:3+r(4)*.7,t=tall?.9:1
      q.push(K.skin(4,1,(u,v)=>{const k=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]][Math.round(u*4)],e=lerp(1,t,v);return [k[0]*w/2*e,-.6+(h+.6)*v,k[1]*d/2*e]},()=>wall))
      q.push(box(w*t,.12,d*t,0,h-.02,0,shade(wall,.86)));for(const s of [-1,1]){q.push(box(w*t+.1,.5,.24,0,h+.2,s*(d*t/2-.06),shade(tall?st.post:wall,tall?1:1.05)),box(.24,.5,d*t+.1,s*(w*t/2-.06),h+.2,0,shade(tall?st.post:wall,tall?1:1.05)))}
      if(!tall)for(let i=0;i<5;i++)q.push(at(rod(.07,.07,.5,0,0,0,0x5a3a20,6),-w*.4+i*w*.2,h-.35,d/2+.2,Math.PI/2));opening(0,1.05,d/2,1,2.1,r(7)<.5?0x2f6a7a:door);for(const s of [-1,1])for(let y=1.9;y<h-.6;y+=1.8)opening(s*w*.3,y,d/2*(tall?1-.1*y/h:1),.6,.8,0x2c241c)
      if(!tall&&r(8)<.45){const e=st.cloth[r(9)*4|0];for(let i=0;i<6;i++)q.push(at(box(w*.12,.04,1.7,0,0,0,i%2?0xf0e6d0:e),-w*.3+i*w*.12,2.5,d/2+.8,.3))}
      if(!tall&&r(10)<.3)q.push(at(dome(w*.3,w*.27,h,shade(st.tile,1)),0,0,-d*.05));else if(!tall&&r(10)<.6)q.push(box(w*.45,1.9,d*.5,-w*.22,h+.9,-d*.2,shade(wall,1.04)),box(.7,1.3,.08,-w*.22,h+.7,d*.06,door))
      for(let i=0;i<2;i++)q.push(at(drum(.2,.13,.5,0,0xa8562c,10),w*.42+i*.4-.3,0,d/2+.6));return [q,w,d]
    }
    if(st.home==='round'){const R=3.1+r(4)*.6;q.push(drum(R,R*.97,1.7,-.3,wall),cone(R+.9,3.7,1.35,st.tile));opening(0,.8,R-.02,1,1.6);return [q,R*2,R*2]}
    if(st.home==='igloo'){const R=2.9+r(4)*.6;q.push(K.skin(28,9,(u,v)=>{const a=u*TAU,b=v*Math.PI/2;return [Math.cos(a)*R*Math.cos(b),R*.82*Math.sin(b)-.15,Math.sin(a)*R*Math.cos(b)]},(u,v)=>shade(st.wall,(v*9%1<.12||(u*14+(v*9|0)*.5)%1<.06?.8:.96)+.06*hash(u*14+(v*9|0)*.5|0,v*9|0))),K.skin(12,3,(u,v)=>{const a=u*Math.PI;return [Math.cos(a)*1.05,Math.sin(a)*1.35-.1,R-.5+v*1.5]},(u,v)=>shade(st.wall,.86+.1*hash(u*12|0,v*3|0))));opening(0,.5,R+.62,.95,1.15,0x1d2a36);return [q,R*2,R*2+1.6]}
    if(st.home==='yurt'){const R=2.9+r(4)*.5;q.push(drum(R,R*.98,1.8,-.2,st.wall),cone(R+.1,1.35,1.58,st.tile,24,.95),drum(.5,.5,.18,2.85,st.post,12));for(const y of [.5,1.35])q.push(drum(R+.04,R+.04,.12,y,st.cloth[r(5)*4|0]));opening(0,.8,R,1,1.6,0xa8402c);return [q,R*2,R*2]}
    if(st.home==='tipi'){const R=2.5+r(4)*.4;q.push(cone(R,4.6,-.1,st.wall,18,.86));for(let i=0;i<7;i++){const a=i/7*TAU;q.push(at(rod(.045,.05,5.7,0,0,0,st.post,5),Math.cos(a)*.95,2.75,Math.sin(a)*.95,-Math.sin(a)*.38,0,Math.cos(a)*.38))}q.push(drum(R*.88,R*.8,.34,.55,st.cloth[r(5)*4|0],18),at(box(.9,1.5,.06,0,0,0,0x3a2417),0,.72,R*.83,-.48));return [q,R*2,R*2]}
    if(st.home==='bark'){const R=2.2;q.push(K.skin(16,8,(u,v)=>{const a=u*Math.PI,b=(v-.5)*3.6;return [Math.cos(a)*R,Math.sin(a)*2.1-.1,b]},(u,v)=>shade(st.wall,.7+.5*hash(u*16|0,v*8|0))));q.push(K.skin(8,1,(u,v)=>{const a=u*Math.PI;return [Math.cos(a)*R*v,Math.sin(a)*2.1*v-.1,-1.8]},()=>shade(st.wall,.6)));return [q,R*2,3.6]}
    if(st.home==='stilt'){
      const b=1.25,h=2.1;for(const x of [-1,0,1])for(const z of [-1,1])q.push(rod(.13,.15,b+h+.6,x*w*.45,(b+h)/2-.3,z*d*.44,st.post,7));q.push(box(w+.7,.16,d+1.1,0,b,.2,shade(st.post,1.25)),box(w*.94,h,d*.8,0,b+h/2+.08,-.2,wall,0,.05))
      for(let i=0;i<9;i++)q.push(box(.05,h,.05,-w*.45+i*w*.9/8,b+h/2+.08,d*.4-.17,shade(st.post,1.1)));opening(0,b+.95,d*.4-.17,1,1.75,0x2c1c12);for(let i=0;i<5;i++)q.push(box(1,.07,.24,0,.2+i*.24,d/2+1.35-i*.24,0x7a5630))
      q.push(...pitch(w+1.8,d+2.2,2.9,b+h+.05,shade(st.tile,.9+.2*r(5)),true));return [q,w,d]
    }
    if(st.home==='hut'){q.push(box(w+.9,.7,d+.9,0,.1,0,st.stone),box(w,2.1,d*.8,0,1.5,0,wall,0,.03),box(w+.03,.3,d*.8+.03,0,.65,0,st.post));opening(0,1.35,d*.4,1.1,1.8,0x2c1c12);q.push(...pitch(w+1.2,d*.8+1.6,2.6,2.55,st.tile,true),box(1.6,.35,.5,0,.15,d/2+.6,st.stone));return [q,w,d]}
    // Timber longhouse
    const L=w+2.4;q.push(box(L,1.7,d*.86,0,.7,0,wall,0,.05));for(let i=0;i<=7;i++)for(const s of [-1,1])q.push(rod(.13,.15,2,-L/2+i*L/7,.8,s*d*.44,st.post,7));q.push(...pitch(L+1,d+1.8,3.6,1.45,st.tile,true));opening(0,.95,d*.43,1.1,1.9);for(const s of [-1,1])for(const e of [-1,1])q.push(at(box(.14,2.6,.16,0,0,0,st.post),s*(L/2+.4),4.4,e*.55,e*-.62));return [q,L,d]
  }
  // ---------------------------------------------------------------- the great hall: you walk up the steps and in
  function hall(y,x,z,ry,st,w=17,d=11,bare){
    const {box,rod,at,shade,skin}=K,q=[],b=1.05,h=st.roof==='tent'?4.6:5.4,L=st.stone,gold=0xd2a23c,red=0x9a2a20
    for(let i=0;i<3;i++){const e=i*.62,t=b*(1-i/3);q.push(box(w+1.4+e*2,t+.8,d+1+e*2,0,t/2-.4,0,shade(L,1.06-i*.05),0,.03));y.floor(x,z,ry,0,0,w+1.4+e*2,d+1+e*2,t)}
    const own=!bare&&Object.keys(styles).find(k=>styles[k]===st);if(own&&worldPalaces.has(own)){
      for(const s of [-1,1])for(const e of [-1,1])y.solid(x,z,ry,s*(w/2+1.3),0,.4,d*.8);q.push(...worldPalaces.hall(own,w,d,(u,v,a,c)=>y.solid(x,z,ry,u,v,a,c)));y.floor(x,z,ry,0,-d/2+1.9,4.4,2.6,b+.34);y.lay(x,z,ry,q);return {king:[0,-d/2+2.5,b+.34],fires:[[-2.9,-d/2+3.4,b+1.1],[2.9,-d/2+3.4,b+1.1]].map(([u,v,e])=>[...y.spot(x,z,ry,u,v),e])}}
    // Sides and back stand solid; the front is open between the columns.
    q.push(box(w,h,.4,0,b+h/2,-d/2+.2,st.wall,0,.02));y.solid(x,z,ry,0,-d/2+.2,w,.5)
    for(const s of [-1,1]){q.push(box(.4,h,d*.62,s*(w/2-.2),b+h/2,-d*.19,st.wall,0,.02));y.solid(x,z,ry,s*(w/2-.2),-d*.19,.5,d*.62)
      for(const e of [-1,1])y.solid(x,z,ry,s*(w/2+1.3),0,.4,d*.8)}
    const n=st.roof==='tent'?4:6,cols=st.roof==='lotus'?.46:st.roof==='pediment'?.38:.27
    for(const [row,zz] of [[0,d/2-.5],[1,d*.08]])for(let i=0;i<n;i++){
      const u=-w/2+.9+i*(w-1.8)/(n-1);if(row&&i>0&&i<n-1&&(i===n/2||i===n/2-1))continue;if(row&&(i===0||i===n-1))continue
      if(st.roof==='pediment'){q.push(skin(20,1,(a,v)=>{const g=a*TAU,R=cols*(1-.14*v)*(1-.09*(Math.round(a*20)%2));return [u+Math.cos(g)*R,b+.2+(h-.5)*v,zz+Math.sin(g)*R]},()=>0xf2ecdf),box(1.05,.22,1.05,u,b+.1,zz,0xe6ddca),box(1.08,.2,1.08,u,b+h-.12,zz,0xe6ddca),rod(.52,.4,.24,u,b+h-.34,zz,0xefe7d6,16))}
      else if(st.roof==='lotus'){q.push(rod(cols,cols*1.05,h-.8,u,b+(h-.8)/2,zz,st.post,16),rod(cols*1.75,cols*.9,.8,u,b+h-.42,zz,st.tile,16));for(let k=0;k<4;k++)q.push(rod(cols*1.04,cols*1.04,.12,u,b+.7+k*1.05,zz,[0xa03a24,st.tile,gold,0xf0e6d0][k],16))}
      else if(['tile','thatch','tent'].includes(st.roof))q.push(rod(cols,cols*1.08,h,u,b+h/2,zz,st.roof==='tile'?red:st.post,14),rod(cols*1.5,cols*1.7,.26,u,b+.13,zz,shade(L,.9),14))
      else q.push(rod(cols*1.15,cols*1.3,h,u,b+h/2,zz,st.post,8),box(1,.3,1,u,b+h-.15,zz,shade(st.wall,1.06)),box(.95,.26,.95,u,b+.13,zz,shade(L,.9)))
      y.solid(x,z,ry,u,zz,.7,.7)
    }
    const top=b+h
    if(st.roof==='tile'){const g=[];K.roof(g,0,top+.3,0,w+3,d+3.4,3,st.tile);q.push(...g,box(w+.4,.5,.3,0,top+.05,d/2-.5,0x2f6a5a),box(w+.4,.5,.3,0,top+.05,-d/2+.3,0x2f6a5a),box(w+2,.1,d+2,0,top+.32,0,0x5a2a1c))}
    else if(st.roof==='pediment'){q.push(box(w+1,.95,d+.8,0,top+.45,0,0xeae1cf),box(w+1.5,.24,d+1.3,0,top+1,0,0xf4eee0),...pitch(w+1.6,d+1.2,.01,top+1.1,st.tile))
      // Ridge runs front to back so that the pediment looks down the steps.
      for(const s of [-1,1])q.push(skin(22,3,(u,v)=>[s*v*(w+1.6)/2,top+1.12+3*(1-v)+(u*22%1<.5?.05:0),(u-.5)*(d+1.5)],(u)=>shade(st.tile,u*22%1<.5?1.1:.78)))
      for(const e of [-1,1]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-w/2-.6,top+1.1,e*(d/2+.5),w/2+.6,top+1.1,e*(d/2+.5),0,top+3.95,e*(d/2+.5)],3));g.computeVertexNormals();q.push(K.paint(g,0xe9dcc0))}q.push(at(rod(1,1,.16,0,0,0,gold,24),0,top+2.1,d/2+.6,Math.PI/2))}
    else if(st.roof==='thatch')q.push(...pitch(w+3,d+3.6,5,top,st.tile,true),box(w,.3,.3,0,top,d/2-.5,st.post))
    else if(st.roof==='tent'){q.push(skin(28,8,(u,v)=>{const a=u*TAU,R=1-v,k=Math.pow(R,1.25),sx=(w/2+1.6)*(Math.abs(Math.cos(a))**.6)*Math.sign(Math.cos(a)),sz=(d/2+1.8)*(Math.abs(Math.sin(a))**.6)*Math.sign(Math.sin(a));return [sx*R,top+3.4*(1-k)-(v===0?.35+.25*(Math.round(u*28)%2):0),sz*R]},(u,v)=>(Math.floor(u*14)%2?st.tile:shade(st.cloth[0],v<.2?1:.9))),rod(.1,.1,1.6,0,top+3.9,0,st.post,6))}
    else{
      q.push(box(w+1,.8,d+1,0,top+.35,0,shade(st.wall,1.04)));for(let i=0;i<13;i++)q.push(box(.7,.5,.3,-w/2+i*w/12,top+1,d/2+.35,shade(st.wall,1.08)))
      for(let i=0;i<16;i++)q.push(box(w/16*.7,.4,.06,-w/2+(i+.5)*w/16,top+.35,d/2+.54,[st.tile,gold,shade(st.post,1)][i%3]))
      if(st.roof==='dome'){q.push(drum(3.5,3.4,1.2,top+.7,st.wall),dome(3.6,3.9,top+1.8,st.tile),rod(.06,.1,1.4,0,top+6.2,0,gold,8));for(const s of [-1,1])q.push(drum(.9,.75,7.6,b,shade(st.wall,1.05),14),at(dome(1,1.2,top+2.1,st.tile,16),s*(w/2+.2),0,d/2-.2))}
      if(st.roof==='stupa')q.push(drum(5,4.8,.9,top+.7,st.tile),dome(4.4,3.6,top+1.6,0xf0e8d6),box(1.4,.9,1.4,0,top+5.4,0,0xe8dcc0),rod(.08,.1,2,0,top+6.6,0,gold,8),rod(.85,.85,.1,0,top+6.4,0,gold,16),rod(.55,.55,.1,0,top+6.9,0,gold,16))
      if(st.roof==='arch'){// One vast vault rises behind the façade.
        const R=5,H=6.6,Y=top+.7;for(const s of [-1,1])q.push(box(w/2-R+.8,H+1.4,1,s*(w/2+R-.2)/2,Y+(H+1.4)/2,d/2-.2,st.wall,0,.03));q.push(box(w+.8,1.2,1,0,Y+H+1.6,d/2-.2,shade(st.wall,1.05)),skin(24,6,(u,v)=>{const a=u*Math.PI;return [Math.cos(a)*R,Y+Math.sin(a)**.8*H,d/2-.2-v*(d-.8)]},(u,v)=>shade(st.wall,.72+.2*hash(u*24|0,v*6|0))),skin(24,1,(u,v)=>{const a=u*Math.PI,k=lerp(1,1.24,v);return [Math.cos(a)*R*k,Y+Math.min(H+1.5,Math.sin(a)**.8*H*k),d/2+.32]},(u)=>u*24%2<1?st.tile:shade(st.wall,1.1)))
        for(let i=0;i<8;i++)for(const e of [0,1])if(Math.abs(i-3.5)>2)q.push(box(.8,1.9,.1,-w/2+(i+.5)*w/8,Y+1.7+e*3,d/2+.34,shade(st.wall,.62)))}
      if(st.roof==='step'){for(let i=0;i<6;i++){const e=1-i*.145;q.push(box((w+9)*e,1.9,(d+9)*e,0,i*1.9-.2,-d/2-(d+9)/2-.2,shade(L,1.03-i*.02),0,.03),box((w+9)*e+.2,.22,(d+9)*e+.2,0,i*1.9+.72,-d/2-(d+9)/2-.2,st.post))}
        const Z=-d/2-(d+9)/2;q.push(box(6,3,4.6,0,12.6,Z,st.wall),box(6.8,.7,5.4,0,14.3,Z,st.post),box(5,2.2,.8,0,15.6,Z,shade(st.wall,1.1)),box(1.5,2.2,.1,0,12.2,Z+2.32,0x2c1c12));y.solid(x,z,ry,0,Z,w+9,d+9)}
    }
    // Throne, carpet, fire bowls.
    q.push(box(4.4,.34,2.6,0,b+.17,-d/2+1.9,shade(L,1.1)),box(1.5,.5,1,0,b+.6,-d/2+1.5,gold),box(1.7,2.2,.22,0,b+1.3,-d/2+1,st.roof==='pediment'?0xf2ecdf:red),box(1.1,.12,.8,0,b+.88,-d/2+1.55,0xa62a34));for(const s of [-1,1])q.push(box(.2,.8,1,s*.8,b+.95,-d/2+1.5,gold),rod(.2,.2,.2,s*.8,b+2.5,-d/2+1,gold,10))
    y.solid(x,z,ry,0,-d/2+1.3,1.9,1);y.floor(x,z,ry,0,-d/2+1.9,4.4,2.6,b+.34)
    q.push(box(2.3,.03,d-3+4,0,b+.02,.8,0x9a1f2a,0,.02),box(2.6,.02,d-3+4.1,0,b+.012,.8,gold));for(const s of [-1,1]){q.push(rod(.42,.2,.3,s*2.9,b+1,-d/2+3.4,0x3a3430,14),rod(.05,.05,.9,s*2.9,b+.45,-d/2+3.4,0x3a3430,6));for(const v of [0,1])q.push(box(.05,2.8,1,s*(w/2-.45),b+3,-d*.32+v*3,st.cloth[(v+(s>0))%4]))}
    if(!bare)y.lay(x,z,ry,q);return {king:[0,-d/2+2.5,b+.34],fires:[[-2.9,-d/2+3.4,b+1.1],[2.9,-d/2+3.4,b+1.1]].map(([u,v,e])=>[...y.spot(x,z,ry,u,v),e])}
  }
  // ---------------------------------------------------------------- open-fronted shops with a signboard
  function booth(y,x,z,ry,st,kind,bare){
    const {box,rod,at,shade,paint}=K,q=[],w=8,d=5.8,h=3.1,wood=0x6d4526,col=st.cloth
    q.push(box(w+.5,.5,d+.5,0,-.1,0,shade(st.stone,.95)),box(w,h,.22,0,.15+h/2,-d/2+.1,st.wall,0,.04));y.floor(x,z,ry,0,0,w+.5,d+.5,.15);y.solid(x,z,ry,0,-d/2+.1,w,.3)
    for(const s of [-1,1]){q.push(box(.22,h,d*.7,s*(w/2-.1),.15+h/2,-d*.15,st.wall,0,.04),rod(.14,.16,h,s*(w/2-.15),.15+h/2,d/2-.2,st.post,10));y.solid(x,z,ry,s*(w/2-.1),-d*.15,.3,d*.7);y.solid(x,z,ry,s*(w/2-.15),d/2-.2,.4,.4)}
    q.push(box(w+.2,.24,.24,0,h+.1,d/2-.2,st.post))
    if(['tile'].includes(st.home)){const g=[];K.roof(g,0,h+.2,0,w+1.5,d+2,1.9,st.tile);q.push(...g)}else if(['flat','tower','gable'].includes(st.home)&&st.home!=='gable')q.push(box(w+.3,.3,d+.4,0,h+.3,0,shade(st.wall,.94)),box(w+.4,.5,.2,0,h+.6,d/2+.15,shade(st.wall,1.06)));else if(st.home==='gable')q.push(...pitch(w+1,d+1.4,1.5,h+.2,st.tile));else q.push(...pitch(w+1.4,d+2,2.6,h+.15,st.tile,true))
    if(bare)q.length=0
    for(let i=0;i<8;i++)q.push(at(box(w/8,.04,1.5,0,0,0,i%2?0xf0e6d0:col[kind.length%4]),-w/2+(i+.5)*w/8,h-.35,d/2+.7,.35))
    const jar=(u,v,e,c,s=1)=>q.push(at(paint(new T.SphereGeometry(.22*s,12,9),c,.05),u,e+.2*s,v,0,0,0,1,1.15,1),rod(.09*s,.12*s,.12*s,u,e+.44*s,v,shade(c,.8),9))
    const counter=(u,v,l)=>{q.push(box(l,.9,.7,u,.6,v,wood),box(l+.16,.08,.86,u,1.08,v,shade(wood,1.35)));y.solid(x,z,ry,u,v,l,.8)}
    const table=(u,v)=>{q.push(box(1.3,.07,.9,u,.88,v,shade(wood,1.3)),rod(.08,.14,.72,u,.5,v,wood,8));for(const s of [-1,1])q.push(rod(.2,.22,.42,u+s*.95,.36,v,shade(wood,.9),10));jar(u+.2,v,.9,0x6a4a34,.6);q.push(rod(.06,.05,.08,u-.25,.95,v+.15,0xe8dcc0,8),rod(.06,.05,.08,u-.1,.95,v-.2,0xe8dcc0,8));y.solid(x,z,ry,u,v,1,.7)}
    if(kind==='inn'){counter(-2.2,-.9,2.6);table(1.9,-1.1);table(1.9,1.2);for(let i=0;i<5;i++)jar(-3.2+i*.55,-2.4,.15,[0x5a3a2a,0x7a4a2a][i%2],1.5);for(let i=0;i<4;i++)jar(-3.2+i*.5,-.9,1.1,0x8a5a34,.7);for(const s of [-1,1])q.push(at(paint(new T.SphereGeometry(.24,12,10),0xd8402a),s*2.6,h-.75,d/2+.3,0,0,0,1,1.25,1))}
    if(kind==='smith'){q.push(box(1.7,1,1.4,-2.4,.6,-1.7,0x5a524a),box(1.1,.1,.8,-2.4,1.12,-1.7,0xff7a2a),box(.9,1.9,.8,-2.4,2.2,-2.1,0x5a524a),rod(.24,.3,.6,-.5,.45,-.8,0x4a3018,10),box(.9,.2,.28,-.5,.86,-.8,0x4a4e54),box(.3,.14,.2,0,.9,-.8,0x4a4e54));y.solid(x,z,ry,-2.4,-1.7,1.7,1.4);y.solid(x,z,ry,-.4,-.8,.9,.5);counter(2.3,-.6,2);rack(1,3.4,-2.45)}
    if(kind==='shop'||kind==='trade'){counter(-1.9,.3,3);for(const e of [.9,1.7,2.5]){q.push(box(3.3,.07,.55,1.9,e,-2.45,wood));for(let i=0;i<7;i++)i%3===2?q.push(box(.34,.3,.4,.5+i*.46,e+.19,-2.45,col[(i+e*3|0)%4])):jar(.5+i*.46,-2.45,e+.03,[0x9a5a34,0x4a7a7a,0xd8b27a][(i+e*2|0)%3],.62)}
      for(let i=0;i<6;i++)q.push(at(rod(.13,.13,.8,0,0,0,col[i%4],10),-3+i*.42,1.24,.3,Math.PI/2,0,0));for(let i=0;i<3;i++)q.push(box(.9,.75,.9,3-i*.05,.5+i*.76,.6+i*.05,[0x8a6236,0x7a5630][i%2]),box(.94,.08,.94,3-i*.05,.5+i*.76,.6+i*.05,0x4a3018));y.solid(x,z,ry,3,.6,1,1)
      if(kind==='trade'){q.push(rod(.03,.03,.7,-1.9,1.45,.3,0xc9962c,6),box(.8,.03,.03,-1.9,1.8,.3,0xc9962c));for(const s of [-1,1])q.push(rod(.16,.1,.05,-1.9+s*.38,1.5,.3,0xc9962c,12))}}
    if(kind==='camp'){rack(3,-1.9,-2.4);for(const s of [0,1]){q.push(at(rod(.62,.62,.7,0,0,0,0xa8321f,20),1.6+s*1.5,1.1,-1.9,Math.PI/2),at(rod(.55,.55,.74,0,0,0,0xe8d8b0,20),1.6+s*1.5,1.1,-1.9,Math.PI/2),box(1,.5,.5,1.6+s*1.5,.35,-1.9,wood))}y.solid(x,z,ry,2.3,-1.9,2.8,.8);counter(-1.6,.2,2.2)}
    function rack(n,u,v){q.push(box(2.2,.09,.12,u-1,1.5,v,wood),box(2.2,.09,.12,u-1,.55,v,wood));for(let i=0;i<5;i++)q.push(at(rod(.03,.03,2.3,0,0,0,0x6a4426,6),u-1.9+i*.45,1.25,v+.12,.08),at(K.at(new T.ConeGeometry(.07,.36,4),0,0,0)&&paint(new T.ConeGeometry(.07,.36,4),0xb8bec4),u-1.9+i*.45,2.55,v+.23,.08))}
    y.lay(x,z,ry,q);return y.spot(x,z,ry,{inn:-2.2,smith:2.3,shop:-1.9,trade:-1.9,camp:-1.6}[kind],{inn:-1.8,smith:-1.5,shop:-.7,trade:-.7,camp:-.8}[kind])
  }
  // Painted boards with the trade written on them.
  function signs(group,list){
    const text=[...new Set(list.map(s=>s.text))],cols=Math.ceil(text.length/20),rows=Math.ceil(text.length/cols),cv=document.createElement('canvas');cv.width=256*cols;cv.height=96*rows;const g=cv.getContext('2d')
    text.forEach((s,i)=>{const x=Math.floor(i/rows)*256,y=i%rows*96;g.fillStyle='#3a1f10';g.fillRect(x,y,256,96);g.strokeStyle='#e3bd68';g.lineWidth=6;g.strokeRect(x+6,y+6,244,84);g.fillStyle='#ffe9b0';g.font='900 50px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,x+128,y+50,226)})
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshStandardMaterial({map:tex,roughness:.7}),all=[]
    for(const s of list){const i=text.indexOf(s.text),w=s.w||2.5;for(const back of [0,Math.PI]){const p=new T.PlaneGeometry(w,w*.375),u=p.attributes.uv,ry=(s.ry||0)+back,o=back?.03:0;for(let k=0;k<4;k++)u.setXY(k,(Math.floor(i/rows)+u.getX(k))/cols,1-(i%rows+1-u.getY(k))/rows);p.rotateY(ry).translate(s.x-Math.sin(s.ry||0)*o,s.y,s.z-Math.cos(s.ry||0)*o);all.push(p)}}
    group.add(new T.Mesh(T.mergeGeometries(all),mat));return ()=>{tex.dispose();mat.dispose()}
  }
  function stall(y,x,z,ry,st,k){
    const {box,rod,at,shade,paint}=K,q=[box(2.7,.85,1.2,0,.42,0,0x6d4526),box(2.8,.07,1.3,0,.87,0,0x8a6236)],c=st.cloth[k%4]
    for(const u of [-1,1])for(const v of [-1,1])q.push(rod(.05,.05,v>0?2.2:2.6,u*1.3,v>0?1.1:1.3,v*.9,0x4c2f1a,6));for(let i=0;i<7;i++)q.push(at(box(.42,.04,2.3,0,0,0,i%2?0xf0e6d0:c),-1.26+i*.42,2.42,0,.18))
    const goods=k%5
    for(let i=0;i<(goods===2?6:14);i++){const u=-1.1+i%7*.37,v=-.3+(i/7|0)*.5
      if(goods===0)q.push(paint(at(new T.IcosahedronGeometry(.15,1),u,1.02,v),[0xc84a2a,0xd8a13a,0x7f9a3a][i%3],.1))
      else if(goods===1)q.push(at(drum(.13,.09,.38,.9,[0xa8562c,0x7a3f24,0xd0a070][i%3],10),u,0,v))
      else if(goods===2)q.push(at(rod(.12,.12,1,0,0,0,st.cloth[i%4],10),-.95+i*.38,1.02,0,Math.PI/2))
      else if(goods===3)q.push(paint(at(new T.ConeGeometry(.17,.26,10),u,1.03,v),[0xd8902c,0xa8321f,0x6a4a2a,0xe8c23e][i%4],.08))
      else q.push(at(paint(new T.SphereGeometry(.13,9,6),[0xb0bcc4,0x8aa0ac][i%2]),u,.97,v,0,.5,0,1.7,.45,.7))}
    y.lay(x,z,ry,q);y.solid(x,z,ry,0,0,2.9,1.5)
  }
  // ---------------------------------------------------------------- what stands in the greater towns abroad
  const plants={wei:0,shu:0,wu:0,jungle:5,steppe:0,desert:5,taiga:1}
  // A landmark in the manner of the country.
  function monument(st,n=0){
    const {box,rod,at,paint,shade,skin}=K,gold=0xd2a23c,L=st.stone,base=[box(5.2,.35,5.2,0,.1,0,shade(L,.95)),box(4,.35,4,0,.42,0,shade(L,1.05))]
    const taper=(w,t,h,y,hex)=>skin(4,1,(u,v)=>{const k=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]][Math.round(u*4)],e=lerp(w,t,v);return [k[0]*e,y+h*v,k[1]*e]},()=>hex)
    if(st.roof==='pediment')return [...base,box(1.7,1.6,1.7,0,1.4,0,0xe8dfcc),rod(.62,.74,8.4,0,6.4,0,0xefe7d6,20),box(1.7,.4,1.7,0,10.7,0,0xe8dfcc),...[0,1,2,3,4,5].map(i=>rod(.80,.80,.10,0,2.8+i*1.35,0,shade(0xe0d4ba,.9),20)),rod(.26,.40,1.5,0,11.6,0,gold,10),paint(new T.SphereGeometry(.24,12,9).translate(0,12.6,0),gold),at(rod(.05,.05,2.2,0,0,0,gold,6),.45,11.9,0)]
    if(st.roof==='lotus')return [...base,box(2.2,.8,2.2,0,1,0,shade(L,1.1)),taper(.80,.46,9.6,1.4,shade(L,1.15)),at(paint(new T.ConeGeometry(.66,1.1,4),gold),0,11.5,0,0,Math.PI/4)]
    if(st.roof==='step')return [0,1,2,3,4].map(i=>box(6.4-i*1.15,1.15,6.4-i*1.15,0,.55+i*1.12,0,shade(L,1.04-i*.03),0,.03)).concat([box(1.5,6,3.6,0,2.6,2.0,shade(L,1.12)),box(1.7,1.6,1.7,0,6.6,0,st.wall),box(2.1,.35,2.1,0,7.5,0,st.post)])
    if(st.roof==='stupa')return [...base,drum(2.1,2,.9,.6,st.tile),dome(1.95,2,1.5,0xf0e8d6),box(.8,.6,.8,0,3.7,0,0xe8dcc0),...[0,1,2,3].map(i=>rod(.52-.1*i,.52-.1*i,.12,0,4.3+i*.34,0,gold,14)),rod(.04,.07,2.2,0,5,0,gold,8)]
    if(st.roof==='dome'||st.roof==='arch')return [...base,drum(1.25,.86,8.6,.6,shade(st.wall,1.06),18),drum(1.35,1.35,.35,7.6,st.tile,18),drum(1.0,1.0,1.2,9.1,shade(st.wall,1.1),18),dome(1.15,1.5,10.3,st.tile,18),rod(.04,.07,1.2,0,12.3,0,gold,8)]
    if(st.home==='yurt'||st.home==='tibet')return [...base,...Array.from({length:22},(_,i)=>paint(at(new T.IcosahedronGeometry(.62-.012*i,1),Math.cos(i*2.4)*(1.7-.07*i),.75+i*.11,Math.sin(i*2.4)*(1.7-.07*i)),shade(L,.85+.3*hash(i,3)),.1)),rod(.07,.09,6,0,4,0,st.post,7),...[0,1,2,3,4,5,6,7].map(i=>at(box(.5,.34,.02,0,0,0,st.cloth[i%4]),Math.cos(i*.785)*.9,4.4-.2*(i%3),Math.sin(i*.785)*.9,0,-i*.785))]
    if(['tipi','bark'].includes(st.home))return [...base,...[0,1,2,3,4].map(i=>rod(.52,.55,1.15,0,1.2+i*1.15,0,[0x8a4a2a,0x2f6a6a,0xb8862f,0x7a2f24,0x3f5a34][i],14)),...[0,1,2,3,4].flatMap(i=>[-1,1].map(e=>box(.2,.2,.12,e*.22,1.35+i*1.15,.5,0xf0e6d0))),box(3.2,.5,.2,0,6.4,0,0x2f6a6a),at(paint(new T.ConeGeometry(.35,.9,8),0xb8862f),0,7.3,0)]
    if(st.home==='igloo')return [...base,...[0,1,2,3,4,5].map(i=>box(1.4-.13*i,.7,1.1-.1*i,(i%2)*.12,.9+i*.68,0,shade(L,.92+.05*(i%2)),i*.2,.06)),box(2.6,.5,.7,0,5.0,0,shade(L,.9),0,.06)]
    return [box(6.6,.2,6.6,0,.05,0,shade(L,.9)),...Array.from({length:9},(_,i)=>{const a=i/9*TAU;return at(box(.95,2.6+.7*hash(i,n),.55,0,1.3,0,shade(L,.85+.2*hash(i,5)),0,.08),Math.cos(a)*2.9,0,Math.sin(a)*2.9,0,Math.PI/2-a)}),box(1.1,4.2,.8,0,2,0,L,0,.08)]
  }
  function fountain(st,s=1){const L=st.stone,{rod,shade}=K;return [K.at(drum(2.7,2.6,.75,0,shade(L,1.05),24),0,0,0),drum(2.35,2.35,.02,.60,0x2f6a78,22),rod(.32,.42,1.7,0,.85,0,shade(L,1.1),14),drum(.25,1.15,.35,1.55,shade(L,1.1),18),drum(1.05,1.05,.02,1.86,0x3a7a88,18),rod(.14,.2,.8,0,2.2,0,shade(L,1.1),10),K.paint(new T.SphereGeometry(.24,12,9).translate(0,2.72,0),0xd2a23c)]}
  // Rows of stone seats bent round a stage; a full ring makes an arena.
  function seats(st,R,rows,sweep){const {box,at,shade}=K,q=[],n=Math.round(R*sweep*1.1);for(let k=0;k<rows;k++)for(let i=0;i<n;i++){const a=-sweep/2+(i+.5)*sweep/n,r=R+k*.95;if(sweep>6&&(Math.abs(Math.sin(a))<.16&&Math.cos(a)>0))continue;q.push(at(box(2*r*Math.sin(sweep/n/2)+.05,.45*(k+1),1,0,.225*(k+1),0,shade(st.stone,.96+.12*((i+k)%2))),Math.sin(a)*r,0,Math.cos(a)*r,0,a))}return q}
  // ---------------------------------------------------------------- a city beyond the borders
  function town(c){
    K??=roam.kit;const st=styleOf(c),y=yard(),S=c.half,{box,rod,shade,at}=K,g=new T.Group(),r=k=>hash(c.i*29+k,k*11),taken=[],board=[],fires=[]
    const free=(x,z,w,d)=>!taken.some(t=>Math.abs(t[0]-x)<(t[2]+w)/2&&Math.abs(t[1]-z)<(t[3]+d)/2),take=(x,z,w,d)=>taken.push([x,z,w,d]),t=c.tier,P_=roamTown.plan(c),{A,B,I,sh,n,X,Z}=P_,lot=roamKit.lot(),trees=[],cast=[],civic=[],pools=[],style=key_(c),fresh=worldStreets.has(style),rnd=()=>r(500+seed++),pick=l=>l[Math.floor(rnd()*l.length)],Q=Math.PI/2;let seed=0
    // Walls with four gates; timber where stone is not the custom.
    const wood=st.fort==='wood',H=wood?4.2:6,gap=3.6,snow=st.home==='igloo',cut=g=>snow?g:roamKit.wear(g,roamKit.PAVE+roamKit.TRI)
    for(const [ax,az] of [[0,1],[0,-1],[1,0],[-1,0]]){const ry=ax?ax*Math.PI/2:az<0?Math.PI:0,X=c=>ax*S,q=[],len=S-gap
      for(const s of [-1,1]){const m=s*(gap+len/2)
        if(wood){const n=Math.floor(len/.62);for(let i=0;i<n;i++){const u=s*(gap+(i+.5)*len/n),h=H+.5*hash(i,s+ax*3+az);q.push(rod(.25,.29,h+1,u,h/2-.5,0,shade(st.post,1+.35*hash(i,7)),7),at(K.paint(new T.ConeGeometry(.27,.6,7),shade(st.post,1.4)),u,h+.28,0))}q.push(box(len,.2,.24,m,1.4,-.35,shade(st.post,.8)),box(len,.2,.24,m,H-.8,-.35,shade(st.post,.8)),box(len,.14,1.3,m,H-1.6,-.95,0x7a5630))}
        else{q.push(cut(box(len,H+2,2.3,m,H/2-1,0,st.stone,0,.03)),cut(box(len,1.5,2.75,m,-.2,0,shade(st.stone,.9))),cut(box(len,.28,2.7,m,H-.25,0,shade(st.stone,1.08))));for(let k=0;k<Math.floor(len/4);k++)q.push(box(.16,.95,.06,s*(gap+5+k*4),H*.56,1.16,0x1c1712));const n=Math.floor(len/1.5);for(let i=0;i<n;i++)q.push(cut(box(.85,.8,.4,s*(gap+(i+.5)*len/n),H+.4,.95,shade(st.stone,1.06))),cut(box(.95,.09,.5,s*(gap+(i+.5)*len/n),H+.84,.95,shade(st.stone,1.16))))}
        y.solid(ax*S,az*S,ry,m,0,len,wood?1:2.4)
        // Gate towers
        const R=wood?1.5:2;{const tw=box(R*2,H+2.4,R*2+.6,s*(gap+R),(H+2.4)/2-.5,0,wood?shade(st.post,1.2):shade(st.stone,1.03),0,.04);q.push(wood?tw:cut(tw));if(!wood)q.push(cut(box(R*2+.35,.3,R*2+.95,s*(gap+R),H+1.75,0,shade(st.stone,1.12))),cut(box(R*2+.3,.7,R*2+.9,s*(gap+R),.2,0,shade(st.stone,.88))),box(.5,1.1,.08,s*(gap+R),H*.72,R+.32,0x1c1712),box(.7,.12,.14,s*(gap+R),H*.72-.6,R+.34,shade(st.stone,1.1)))}if(st.home==='tile'){const e=[];K.roof(e,s*(gap+R),H+2,0,R*2+1.8,R*2+2.2,1.5,st.tile);q.push(...e)}else if(wood)q.push(...pitch(R*2+1.2,R*2+1.6,1.7,H+1.9,st.tile,true).map(e=>at(e,s*(gap+R))));else for(const u of [-1,0,1])q.push(box(.8,.8,.4,s*(gap+R)+u*1.3,H+2.3,R+.1,shade(st.stone,1.1)))
      }
      {const top=box(gap*2,1,wood?.6:2.6,0,5.4,0,wood?shade(st.post,1.1):st.stone);q.push(wood?top:cut(top))}
      // A rounded arch under the lintel, with a raised ring of stones.
      if(!wood){const Y=u=>2.75+2.2*Math.sin(u*Math.PI)**.86,X=u=>-gap*Math.cos(u*Math.PI);for(const s of [-1,1])q.push(cut(K.skin(18,1,(u,v)=>[X(u),lerp(Y(u),5,v),s*1.28],()=>st.stone)),cut(K.skin(18,1,(u,v)=>[X(u)*lerp(1,.9,v),lerp(Y(u)+.02,2.75+(Y(u)-2.75)*.86,v),s*1.42],(u)=>shade(st.stone,Math.round(u*18)%2?1.16:.98))));q.push(cut(K.skin(18,1,(u,v)=>[X(u),Y(u),lerp(-1.42,1.42,v)],()=>shade(st.stone,.8))))}
      if(!wood)q.push(box(gap*2+.3,.3,2.8,0,5.95,0,shade(st.stone,1.1)))
      y.lay(ax*S,az*S,ry,q)
    }
    if(!wood)for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]]){y.lay(a*S,b*S,0,[cut(drum(2.7,2.5,H+3.6,-1,shade(st.stone,1.02),18)),cut(drum(2.9,2.9,.6,H+2.4,shade(st.stone,1.1),18)),cut(drum(2.95,2.85,.9,-.3,shade(st.stone,.88),18)),...[0,1,2,3,4,5,6,7].map(i=>cut(box(.9,.8,.4,Math.sin(i*TAU/8)*2.68,H+3.35,Math.cos(i*TAU/8)*2.68,shade(st.stone,1.08),i*TAU/8)))]);y.solid(a*S,b*S,0,0,0,5,5)}
    else for(const [a,b] of [[1,1],[-1,1]]){const q=[];for(const u of [-1,1])for(const v of [-1,1])q.push(rod(.16,.2,8,u*1.2,3.8,v*1.2,st.post,7));q.push(box(3.2,.2,3.2,0,6.2,0,0x7a5630),box(3.2,.8,.1,0,6.8,1.5,0x7a5630),box(3.2,.8,.1,0,6.8,-1.5,0x7a5630),...pitch(4,4.4,1.7,8,st.tile,true));y.lay(a*(S-3),b*(S-3),0,q);y.solid(a*(S-3),b*(S-3),0,0,0,3,3);take(a*(S-3),b*(S-3),4,4)}
    // Longer walls carry towers along the way.
    if(S>56)for(const k of S>80?[.36,.68]:[.52])for(const s of [-1,1])for(const [ax,az] of [[0,1],[0,-1],[1,0],[-1,0]]){const u=ax?ax*S:s*S*k,v=ax?s*S*k:az*S;y.lay(u,v,0,wood?[...[-1,1].flatMap(a=>[-1,1].map(b=>rod(.16,.2,7.4,a*1.3,3.5,b*1.3,st.post,7))),box(3.4,.2,3.4,0,5.6,0,0x7a5630),...pitch(4.2,4.6,1.7,7.2,st.tile,true)]:[cut(box(4.6,H+4,4.6,0,H/2,0,shade(st.stone,1.03),0,.03)),cut(box(5,.32,5,0,H+1.6,0,shade(st.stone,1.12))),...[-1,0,1].flatMap(e=>[[e*1.7,2.1],[e*1.7,-2.1],[2.1,e*1.7],[-2.1,e*1.7]]).map(([a,b])=>cut(box(.8,.8,.8,a,H+2.3,b,shade(st.stone,1.1))))]);y.solid(u,v,0,0,0,wood?3:4.7,wood?3:4.7)}
    // ---- streets are kept clear
    const rect=(x0,z0,x1,z1)=>take((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0),stone=!wood&&!snow,rough=['tipi','bark','yurt','igloo','hut','round'].includes(st.home)
    rect(-A-.7,-S,A+.7,S);rect(-S,-B-.7,S,B+.7);for(const s of [-1,1]){for(const v of P_.vs)rect(s*v-sh,-S,s*v+sh,S);for(const h of P_.hs)rect(-S,s*h-sh,S,s*h+sh);const e=s*(I+S)/2,w=(S-I)/2;rect(e-w,-S,e+w,S);rect(-S,e-w,S,e+w)}
    // ---- the palace closes the avenue to the north
    const big=!!c.lord||t>2,W=t>4?24:t>3?20:big?17.5:13,D=t>4?14:t>3?12:big?10.5:8.5,last=Z.at(-1),step_=st.roof==='step',pz=step_?Math.min(-B-12-D/2,-S+4+D*1.5+9):n===1?-S*.60:-(last[0]+(n===2?4.6:7.6)+D/2),P=hall(y,0,pz,0,st,W,D),front=pz+D/2;fires.push(...P.fires);take(0,(pz-D/2-1.6+front+7.5)/2,W+7,D+9);if(step_)take(0,pz-D/2-(D+9)/2,W+12,D+11)
    board.push({text:c.lord?c.key+' 궁궐':c.name+' 회관',x:0,y:worldPalaces.porch(style)?5.2:6,z:front+(worldPalaces.porch(style)?3.05:.75+(style==='steppe'?3.1:0)),w:4.6})
    for(const s of [-1,1]){const q=st.roof==='lotus'||st.roof==='arch'?[box(1.3,.8,1.3,0,.3,0,st.stone),K.skin(4,1,(u,v)=>{const k=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]][Math.round(u*4)],e=lerp(.5,.3,v);return [k[0]*e,.7+7*v,k[1]*e]},()=>shade(st.stone,1.05)),at(K.paint(new T.ConeGeometry(.42,.8,4),0xd2a23c),0,8.1,0,0,Math.PI/4)]:[box(1.5,1,1.5,0,.4,0,st.stone),at(rod(.5,.62,1.3,0,0,0,st.home==='gable'?0xefe8d8:0x9a8a70,12),0,1.5,0),at(K.paint(new T.SphereGeometry(.36,14,10),st.home==='gable'?0xefe8d8:0x9a8a70),0,2.5,0)];for(let k=0;k<(t>3?3:1);k++){const x=s*(A+1.8+k*3.2);if(Math.abs(x)>W/2+4)break;y.lay(x,front+5.2,0,q);y.solid(x,front+5.2,0,0,0,1.6,1.6)}}
    // ---- shops on the crossing
    let shell=null;const posts={};for(const [kind,sx,sz,text] of [['inn',-1,1,'주막'],['shop',-1,-1,'잡화점'],['trade',1,-1,'교역소'],['smith',1,1,'대장간']]){const x=sx*(A+8),z=sz*(B+5.8),ry=sz>0?Math.PI:0;posts[kind]=booth(y,x,z,ry,st,kind);if(fresh){shell??=worldStreets.shop(style,st);y.lay(x,z,ry,[shell.clone()])}take(x,z,9.6,8);board.push({text,x,y:3.42,z:z+(ry?-1:1)*4.35,ry})}
    const paved=[16,8,0].reduce((o,k)=>o|Math.round(lerp(st.stone>>k&255,0x9c917e>>k&255,.5))<<k,0)
    {const m=K.solidMesh(rough?[rod(.07,.10,2.3,0,1.1,0,st.post,7),rod(.30,.16,.35,0,2.35,0,0x3a332c,9),rod(.22,.22,.06,0,2.53,0,0xff9a3c,9)]:[box(.6,.3,.6,0,.1,0,st.stone),rod(.09,.13,2.5,0,1.4,0,shade(st.stone,.9),9),rod(.36,.14,.34,0,2.8,0,0x6a4a2a,12),rod(.28,.28,.06,0,2.98,0,0xffa64a,12)]);lot.define('lamp',m.geometry,null,m.material)}
    const flat=(x0,z0,x1,z1,e=.045,k=.74,layer=roamKit.PAVE)=>{const g=K.paint(new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-Q).translate((x0+x1)/2,e,(z0+z1)/2),typeof k==='number'?shade(paved,k):k);y.p.push(roamKit.wear(g,layer+roamKit.TRI))}
    if(stone){flat(-A,front+1.4,A,S+4);flat(-A,-S-5,A,Math.min(pz-D/2-(step_?D+12:2),-S+1));for(const s of [-1,1]){flat(Math.min(s*A,s*(S+7)),-B+.1,Math.max(s*A,s*(S+7)),B-.1,.05);if(t>1){for(const v of P_.vs)flat(s*v-sh+.2,-I-1,s*v+sh-.2,I+1,.036,.62);for(const h of P_.hs)flat(-I-1,s*h-sh+.2,I+1,s*h+sh-.2,.040,.62)}
      for(const [a,b] of [[front+1.4,-B-.1],[B+.1,S-2.4]]){const m=Math.max(1,Math.round((b-a)/2.4));for(let i=0;i<m;i++)y.p.push(cut(box(.24,.18,(b-a)/m-.05,s*(A+.1),.04,a+(i+.5)*(b-a)/m,shade(st.stone,.9))))}}if(t>2)flat(-A-3,-B-3,A+3,B+3,.056,.8)}
    // The whole of a stone-built city is paved or trodden hard from wall to wall.
    if(fresh&&worldStreets.urban(style)){const slab=['rome','greek','maya','tibet'].includes(style);flat(-S+.6,-S+.6,S-.6,S-.6,.018,slab?.68:.8,slab?roamKit.PAVE:roamKit.ADOBE)}
    // ---- a stock of homes in the local manner, set down again and again
    const lin=h=>[16,8,0].map(k=>((h>>k&255)/255)**2.2),roofs=lin(st.tile).map((v,i)=>clamp(v/[.10,.13,.15][i],.5,5)),homes_=[];for(let k=0;k<(phone?6:t>3?10:t>1?8:5);k++){const [q,w,d,tall]=fresh?(([g,...e])=>[[g],...e])(worldStreets.house(style,st,c.i*7+k)):dwelling(st,c.i*50+k),m=K.solidMesh(q),lo=fresh?K.solidMesh([worldStreets.house(style,st,c.i*7+k,true)[0]]).geometry:null;lot.define('d'+k,m.geometry,[[w+1,tall||(st.home==='gable'||st.home==='tower'?6.2:4.6),d+1,0,roofs]],m.material,lo);homes_.push(['d'+k,w,d])}
    const goods_=fresh?worldStreets.wares(style).map((g,k)=>{const m=K.solidMesh([g]);lot.define('w'+k,m.geometry,null,m.material);return 'w'+k}):[];if(fresh){const m=K.solidMesh([worldStreets.banner(A*2+.6,[...st.cloth])]);lot.define('banner',m.geometry,null,m.material)}
    const home=(x,z,ry,o={})=>{const [k,w,d]=o.kind||pick(homes_),turn=Math.abs(Math.sin(ry))>.5,a=turn?d:w,b=turn?w:d,s=o.s||1;if(!o.force&&(!free(x,z,a*s+(rough?1.8:.7),b*s+(rough?1.6:.7))||Math.abs(x)+a/2>I+.4||Math.abs(z)+b/2>I+.4))return false;lot.put(k,x,0,z,ry,s,s,s,fresh?undefined:pick([[1,1,1],[1.05,1,.95],[.93,.95,1],[.95,.9,.86]]));y.solid(x,z,0,0,0,a*s+.3,b*s+.3);take(x,z,a*s,b*s);if(goods_.length&&rnd()<.7){const u=(rnd()<.5?-1:1)*w*.34*s,v=d/2*s+1.1,X=x+u*Math.cos(ry)+v*Math.sin(ry),Z=z-u*Math.sin(ry)+v*Math.cos(ry);if(free(X,Z,1.6,1.2)){let k=pick(goods_);if(k==='w3'&&worldStreets.cypress(style))k='w0';lot.put(k,X,0,Z,ry+(rnd()-.5)*.4);take(X,Z,1.6,1.2)}}return true}
    const SIZE=roamTown.SIZE,kit_=(kind,x,z,ry=0,s=1)=>{const q=SIZE[kind],turn=Math.abs(Math.sin(ry))>.5;lot.put(kind,x,0,z,ry,s,s,s);if(kind!=='crops')y.solid(x,z,0,0,0,(turn?q[1]:q[0])*s,(turn?q[0]:q[1])*s);take(x,z,(turn?q[1]:q[0])*s,(turn?q[0]:q[1])*s)}
    const pool=st.folk||[200,205,208,203,206,208],kind0=worldStreets.tree(style),kind_=kind0==='as before'?plants[roamLand.biome(c.x,c.z)]:kind0??undefined,tree=(x,z,s=.8)=>{if(fresh&&worldStreets.cypress(style)){lot.put('w3',x,0,z,rnd()*6,s,s*(.85+rnd()*.4),s);y.solid(x,z,0,0,0,.7,.7);take(x,z,1,1);return}if(kind_===undefined||snow)return;trees.push([x+c.x,c.y-.08,z+c.z,rnd()<.2&&kind_===0&&!fresh?3:kind_,s,rnd()>.5?1:-1]);y.solid(x,z,0,0,0,.7,.7);take(x,z,1,1)},say=(x,z,o)=>cast.push({spot:[x,z],who:pick(pool),...o})
    // ---- wards
    const zone=[-W/2-3.5,pz-D/2-(step_?D+11:1.6),W/2+3.5,front+7.5],cells=[];for(const sx of [-1,1])for(const sz of [1,-1])for(let i=0;i<n;i++)for(let j=0;j<n;j++){const [a,b]=X[i],[e,f]=Z[j],x0=sx>0?a:-b,x1=sx>0?b:-a,z0=sz>0?e:-f,z1=sz>0?f:-e,o={x0,x1,z0,z1,sx,sz,i,j,w:x1-x0,d:z1-z0,x:(x0+x1)/2,z:(z0+z1)/2};o.hit=x0<zone[2]&&x1>zone[0]&&z0<zone[3]&&z1>zone[1];cells.push(o)}
    const face=q=>{const ry=q.i===0&&q.j>0?(q.sx>0?-Q:Q):q.sz>0?Math.PI:0,turn=Math.abs(Math.sin(ry))>.5,c_=Math.round(Math.cos(ry)),s_=Math.round(Math.sin(ry));return {ry,W:turn?q.d:q.w,D:turn?q.w:q.d,to:(u,v)=>[q.x+u*c_+v*s_,q.z-u*s_+v*c_]}},stalls=[],sale=[]
    const put=(f,k,u,v,turn=0,s=1)=>kit_(k,...f.to(u,v),f.ry+turn,s),man=(f,u,v,turn,o)=>say(...f.to(u,v),{look:f.ry+turn,...o}),sign=(f,text,u,v,e=3,w=2.4)=>{const [x,z]=f.to(u,v);board.push({text,x,y:e,z,ry:f.ry,w})},serve=(f,kind,label,u,v)=>civic.push({kind,label,who:pick(pool),spot:f.to(u,v),look:f.ry}),posted=(f,text,w=2.8)=>{sign(f,text,0,f.D/2-.3,4.1,w);for(const s of [-1,1]){const [x,z]=f.to(s*(w/2+.2),f.D/2-.3);y.p.push(rod(.10,.13,4.9,x,2.3,z,st.post,8));y.solid(x,z,0,0,0,.4,.4)}},yard_=(f,k=.7,layer)=>{const [a,b]=f.to(-f.W/2+.2,-f.D/2+.2),[e,g]=f.to(f.W/2-.2,f.D/2-.2);if(stone||layer)flat(Math.min(a,e),Math.min(b,g),Math.max(a,e),Math.max(b,g),.028,k,layer)}
    const low=(f,mouth=3.2)=>{const w=f.W/2-.3,d=f.D/2-.3,run=(u0,v0,u1,v1)=>{const [a,b]=f.to(u0,v0),[e,g]=f.to(u1,v1),L=Math.abs(e-a)+Math.abs(g-b),along=Math.abs(e-a)>Math.abs(g-b);y.p.push(wood||rough?box(along?L:.16,.12,along?.16:L,(a+e)/2,.95,(b+g)/2,st.post):cut(box(along?L+.4:.42,1.5,along?.42:L+.4,(a+e)/2,.6,(b+g)/2,shade(st.wall,.95))));if(wood||rough)for(let i=0;i<=L/1.6;i++)y.p.push(rod(.08,.1,1.5,lerp(a,e,i*1.6/L),.6,lerp(b,g,i*1.6/L),st.post,6));y.solid((a+e)/2,(b+g)/2,0,0,0,along?L:.4,along?.4:L)};run(-w,-d,w,-d);run(-w,-d,-w,d);run(w,-d,w,d);run(-w,d,-mouth/2,d);run(mouth/2,d,w,d);return d}
    const WORK={
      market(q,f){yard_(f,.72);const rows=Math.max(2,Math.floor(f.D/7.2)),cols=Math.max(2,Math.floor((f.W-1)/4.6));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i-(cols-1)/2)*4.6,v=(j-(rows-1)/2)*(f.D/rows),back=j%2?Math.PI:0,[x,z]=f.to(u,v);if((i+j)%2){stall(y,x,z,f.ry+back,st,i+j*3+c.i);take(x,z,3,3)}else put(f,['standA','standB','standC'][(i+j+c.i)%3],u,v,back);const p=f.to(u,v+(back?1.6:-1.6));if(stalls.length<8){stalls.push(p);sale.push(f.ry+back)}else say(...p,{look:f.ry+back,talk:1});if(rnd()<.6)man(f,u+rnd()-.5,v+(back?-2.2:2.2),back+Math.PI,{talk:rnd()<.5,prop:rnd()<.3?'basket':0})}posted(f,'시장',3)},
      temple(q,f){yard_(f,.8);const w=Math.min(14,f.W-5),d=Math.min(8.6,f.D*.42),[x,z]=f.to(0,-f.D/2+d/2+2.6);hall(y,x,z,f.ry,st,w,d);put(f,'censer',0,f.D/2-5.4);for(const s of [-1,1]){tree(...f.to(s*(f.W/2-1.3),f.D/2-2),.9);man(f,s*1.2,f.D/2-4,Math.PI,{bow:1})}serve(f,'temple','사제',2.4,f.D/2-5);sign(f,'신전',0,-f.D/2+d+3.6+(st.roof==='tent'?1.4:0),6,2.6)},
      monument(q,f){yard_(f,.8);const [x,z]=f.to(0,-1);y.lay(x,z,f.ry,(g=>g?[g]:monument(st,c.i))(fresh&&worldStreets.monument(style)));y.solid(x,z,0,0,0,5.2,5.2);for(const a of [-1,1])for(const b of [-1,1]){tree(...f.to(a*(f.W/2-1.5),b*(f.D/2-1.6)),.8);put(f,snow?'barrels':'planter',a*(f.W/2-3.6),b*(f.D/2-1.6))}man(f,1.4,3.4,Math.PI,{talk:1});man(f,2.3,3.9,Math.PI-.8,{});man(f,-3.4,2,2,{small:.68})},
      pool(q,f){if(snow)return WORK.pens(q,f);if(stone){yard_(f,.76);const [x,z]=f.to(0,0);y.lay(x,z,0,fountain(st));y.solid(x,z,0,0,0,5.3,5.3)}else{const [x,z]=f.to(0,0);pools.push([x,z,7,6]);for(const [a,b,w,d] of [[0,3.1,7.6,.5],[0,-3.1,7.6,.5],[3.6,0,.5,6.4],[-3.6,0,.5,6.4]])y.p.push(cut(box(w,.6,d,x+a,.12,z+b,shade(st.stone,.95))));y.solid(x,z,0,0,0,7.8,6.8)}for(let i=0;i<8;i++){const a=i/8*TAU+.39,[x,z]=f.to(Math.sin(a)*(f.W/2-1.6),Math.cos(a)*(f.D/2-1.6));tree(x,z,.7+rnd()*.35)}for(const s of [-1,1]){put(f,'table',s*5.4,f.D/2-3,Q);man(f,s*3.9,3.6,Math.PI,{talk:s>0,prop:s<0?'basket':0})}},
      drill(q,f){const d=low(f,5);yard_(f,.9,roamKit.ADOBE);const m=Math.floor((f.W-3)/2.6);for(let i=0;i<m;i++)put(f,'target',(i-(m-1)/2)*2.6,-d+1.4);for(const s of [-1,1]){put(f,'rack',s*(f.W/2-2.6),d-1.6);put(f,'dummy',s*(f.W/2-2.2),1)}for(let j=0;j<(phone?2:3);j++)for(let i=0;i<(phone?3:4);i++)man(f,(i-(phone?1:1.5))*1.9,-1.2+j*2.1,Math.PI,{who:st.guard,drill:j*.16});civic.push({kind:'drill',label:'교관',who:st.guard,spot:f.to(0,-4.2),look:f.ry});posted(f,'훈련장',3)},
      pens(q,f){yard_(f,.86,roamKit.ADOBE);const d=f.D/2-.5;for(const u of f.W>22?[-5.6,5.6]:[0]){put(f,'stable',u,-d+3);for(const s of [-1,1])man(f,u+s*3.7,-d+3.2,.1*s,{who:208,horse:1})}put(f,'hay',f.W/2-2,1.6);put(f,'cart',-f.W/2+2.4,1.4,.3);serve(f,'stable','마구간지기',-1,1.8);sign(f,'마구간',0,-d+5.5,3,2)},
      store(q,f){low(f,4.4);yard_(f,.8,roamKit.ADOBE);const cols=Math.max(2,Math.floor((f.W-2)/5.2));for(let j=0;j<2;j++)for(let i=0;i<cols;i++)put(f,'silo',(i-(cols-1)/2)*5.2,-f.D/2+3.6+j*5.2);put(f,'cart',f.W/2-2.6,f.D/2-3,.4);put(f,'barrels',-f.W/2+2.4,f.D/2-2.4);man(f,1.2,f.D/2-3,Q,{prop:'sack'});sign(f,'곡물 창고',0,f.D/2-.3,2.9,2.4)},
      theatre(q,f){yard_(f,.82);const R=Math.min(f.W,f.D)/2-5.4,[x,z]=f.to(0,0);if(t>4){y.lay(x,z,f.ry,seats(st,R+1.4,4,6.2832));for(let i=0;i<14;i++){const a=(i+.5)/14*TAU;if(Math.abs(Math.sin(a))<.5&&Math.cos(a)>0)continue;y.solid(...f.to(Math.sin(a)*(R+3),Math.cos(a)*(R+3)),0,0,0,3.4,3.4)}posted(f,'원형 경기장',3.6);for(const s of [-1,1])man(f,s*1.1,-.5,-s*Q,{who:st.guard,drill:s>0?0:.5})}else{y.lay(...f.to(0,f.D/2-6.6),f.ry+Math.PI,seats(st,4.6,4,2.9));y.lay(...f.to(0,-f.D/2+3.4),f.ry,[box(9,.9,4,0,.4,0,st.stone),box(9,4,.5,0,2.6,-1.8,st.wall),...[-1,0,1].map(e=>box(1.6,2.6,.1,e*2.8,2.2,-1.5,st.cloth[e+1]))]);y.solid(...f.to(0,-f.D/2+3.4),f.ry,0,0,9,4);man(f,-1,-f.D/2+3.8,0,{talk:1,up:.88,sway:1});man(f,1.2,-f.D/2+3.4,0,{talk:1,up:.88,sway:1});for(let i=0;i<6;i++){const a=(i-2.5)*.42;man(f,Math.sin(a)*3.4,f.D/2-6.6-Math.cos(a)*-1.2,Math.PI+a,{talk:rnd()<.2,small:i===2?.68:0})}sign(f,'극장',0,-f.D/2+1.95,5.1,2.4)}serve(f,'theatre','광대 우두머리',f.W/2-2.4,f.D/2-1.6)},
      villa(q,f){const d=low(f);yard_(f,.74);const [x,z]=f.to(0,-d+4.4);home(x,z,f.ry,{force:true,s:1.18});for(const s of [-1,1])home(...f.to(s*(f.W/2-3.6),1.4),f.ry-s*Q,{force:true,s:.86});if(stone){const [a,b]=f.to(0,2.4);pools.push([a,b,3,2.4]);for(const [u,v,w,h] of [[0,1.35,3.5,.35],[0,-1.35,3.5,.35],[1.6,0,.35,2.4],[-1.6,0,.35,2.4]])y.p.push(cut(box(w,.55,h,a+u,.12,b+v,shade(st.stone,1.05))));y.solid(a,b,0,0,0,3.5,3)}tree(...f.to(f.W/2-1.6,d-1.6),.75);tree(...f.to(-f.W/2+1.6,d-1.6),.75);man(f,2.4,d-2,0,{talk:1});man(f,1.6,d-2.8,2.4,{small:.68})},
      field(q,f){for(const [u,v] of [[-f.W/4,-f.D/2+3],[f.W/4,-f.D/2+3],[-f.W/4,-f.D/2+8]])put(f,'crops',u,v);put(f,'silo',f.W/4,-f.D/2+8.6);put(f,'hay',f.W/4-3.6,-f.D/2+9);man(f,-f.W/4,-f.D/2+5.6,Math.PI,{work:1,prop:'hoe'});man(f,f.W/4+1,-f.D/2+5.8,Math.PI,{work:1,prop:'hoe'})}
    }
    const order={1:snow?['pens']:['field','pens'],2:['market','store','pens','monument'],3:['market','temple','drill','pool','monument','pens','villa'],4:['market','temple','monument','pool','drill','theatre','villa','pens','store','villa','market','pool'],5:['market','temple','monument','pool','drill','theatre','villa','villa','pens','store','market','temple','pool','villa','monument','villa']}[t],want={market:[1,1,1,0],temple:[-1,1,1,1],monument:[1,1,0,1],pool:[-1,1,0,1],drill:[1,-1,1,0],theatre:[-1,1,1,0],villa:[-1,-1,2,1],pens:[1,1,2,2],store:[-1,1,2,2],field:[1,1,0,0]}
    const rest=cells.filter(q=>!q.hit&&(n===1?q.sz>0:q.i||q.j)),used=new Map();for(const w of order){if(!rest.length)break;const e=want[w],q=rest.reduce((a,b)=>{const s=k=>(k.sx!==e[0])*2+(k.sz!==e[1])*1.5+Math.abs(k.i-Math.min(n-1,e[2]))*1.6+Math.abs(k.j-Math.min(n-1,e[3]))*1.6;return s(b)<s(a)?b:a});rest.splice(rest.indexOf(q),1);used.set(q,w)}
    for(const [q,w] of used){let f=face(q);if(n===1){const z0=q.z0+8.6;f=face({...q,z0,d:q.z1-z0,z:(z0+q.z1)/2})}WORK[w](q,f);n===1?rect(q.x0,q.z0+8.6,q.x1,q.z1):rect(q.x0,q.z0,q.x1,q.z1)}
    // Homes along every street of the wards that are left.
    for(const q of cells){if(used.has(q)&&n>1)continue;const sides=[[-q.sx,0],[0,-q.sz],[0,q.sz],[q.sx,0]];for(const [ax,az] of sides){const L=ax?q.d:q.w;let at_=0;for(let k=0;k<6;k++){const h=pick(homes_),w=h[1]+(rough?2.2:.8);if(at_+w>L+.5)break;const e=at_+w/2-L/2,back=h[2]/2+.5;home(ax?(ax>0?q.x1-back:q.x0+back):q.x+e,az?(az>0?q.z1-back:q.z0+back):q.z+e,ax?ax*Q:az>0?0:Math.PI,{kind:h});at_+=w+(rough?rnd()*1.5:0)}}
      home(q.x,q.z,pick([0,Q,Math.PI]));if(rough)for(let k=0;k<16;k++)home(q.x+(rnd()-.5)*(q.w-5),q.z+(rnd()-.5)*(q.d-5),pick([0,Q,Math.PI,-Q]));for(const kind of ['washing','barrels','table',snow?'barrels':'planter','hay'])for(let k=0;k<5;k++){const x=q.x+(rnd()-.5)*(q.w-3),z=q.z+(rnd()-.5)*(q.d-3),e=SIZE[kind];if(free(x,z,e[0]+1,e[1]+1)){kit_(kind,x,z,0);if(kind!=='hay'&&rnd()<.6&&free(x,z+1.6,.8,.6))say(x,z+1.5,{look:Math.PI,talk:rnd()<.4,prop:kind==='washing'?'basket':0});break}}
      for(let k=0;k<6;k++){const x=q.x+(rnd()-.5)*(q.w-2),z=q.z+(rnd()-.5)*(q.d-2);if(free(x,z,2.6,2.6))tree(x,z,.65+rnd()*.3)}}
    // The avenue: lamps, trees, neighbours talking.
    for(let z=-S+8;z<S-6;z+=11){if(z<front+8||Math.abs(z)<B+2||P_.hs.some(h=>Math.abs(Math.abs(z)-h)<sh+1.4))continue;for(const s of [-1,1]){if(t>1){lot.put('lamp',s*(A-.35),0,z,0);y.solid(s*(A-.35),z,0,0,0,.8,.8)}if(t>3&&kind_!==1)tree(s*(A-.7),z+4,.62)}}
    if(fresh&&t>2)for(let z=B+16;z<S-9;z+=t>4?21:26)if(!P_.hs.some(h=>Math.abs(z-h)<sh+1.4))lot.put('banner',0,0,z,0);
    if(fresh)for(let z=-S+11;z<S-9;z+=6.5){if(z<front+8||Math.abs(z)<B+3||P_.hs.some(h=>Math.abs(Math.abs(z)-h)<sh+1.6))continue;for(const s of [-1,1])if(rnd()<.5){let k=pick(goods_);if(k==='w3'&&worldStreets.cypress(style))k='w1';lot.put(k,s*(A-.95),0,z+rnd()*2,-s*Q);y.solid(s*(A-.95),z+1,0,0,0,1,1.4)}}
    for(let k=0;k<[0,2,4,6,9,12][t];k++){const vert=rnd()<.5,s=rnd()<.5?1:-1,x=vert?s*(A-1.6):s*lerp(A+3,I,rnd()),z=vert?lerp(front+8,S-6,rnd()):(rnd()<.5?1:-1)*(B-1.4),a=rnd()*6.28,m=rnd()<.4?3:2;for(let i=0;i<m;i++){const e=a+i*TAU/m;say(x+Math.sin(e)*.62,z+Math.cos(e)*.62,{look:e+Math.PI,talk:i===0||rnd()<.4,small:i===2?.68:0})}}
    if(!stalls.length)for(const s of [-1,1])for(let i=0;i<2;i++){const x=s*(A+.4),z=B+4.6+i*5;stall(y,x,z,-s*Q,st,i*2+(s>0)+c.i);stalls.push([x+s*1.6,z]);sale.push(-s*Q)}
    // A well in the square.
    {const x=-A-2.8,z=-B-11.4;if(free(x,z,2,2)){y.lay(x,z,0,[drum(1,.95,.9,-.1,st.stone,16),drum(.75,.75,.02,.7,0x2f5a6a,14),rod(.07,.07,2.6,-1,1.2,0,st.post,6),rod(.07,.07,2.6,1,1.2,0,st.post,6),box(2.4,.1,.1,0,2.5,0,st.post)]);y.solid(x,z,0,0,0,2,2)}}
    // Everything that is one of a kind is joined by quarter, so that what lies behind the eye costs nothing.
    const fine=new T.Group();g.add(fine);{const cell=new Map(),v=new T.Vector3;for(const q of y.p){q.computeBoundingBox();q.boundingBox.getCenter(v);const k=Math.floor((v.x+S)/46)+','+Math.floor((v.z+S)/46);(cell.get(k)||cell.set(k,[]).get(k)).push(q)}for(const l of cell.values())g.add(K.solidMesh(l))}
    for(const [x,z,w,d] of pools){const m=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Q),roam.pond);m.position.set(x,.30,z);fine.add(m)}
    const free_=signs(fine,board);g.userData.flags=banners(g,c,[[6.8,S+2.4],[-6.8,S+2.4],[5,front+4],[-5,front+4]]);const lit=lights(fine,fires),raised=lot.raise(g,S);g.userData.near=(x,z,f,yaw)=>{fine.visible=!raised.near(x-c.x,z-c.z,f,yaw)}
    roam3D.garden('t'+c.i,trees);g.position.set(c.x,c.y,c.z);c.solids=y.blocks;g.userData.reach=S;g.userData.blocks=y.blocks.map(([a,b,d,e])=>[a+c.x,b+c.z,d+c.x,e+c.z]);roamLand.setDecks('t'+c.i,c.x,c.z,S+30,y.decks.map(d=>({...d,x:d.x+c.x,z:d.z+c.z,y:d.y+c.y})))
    Object.assign(c,{posts:{...posts,stalls,sale,king:[P.king[0],pz+P.king[1]],hall:[pz,D]},cast,civic,street:P_,facilities:[...used.values()]})
    g.userData.release=()=>{roamLand.setDecks('t'+c.i);roam3D.garden('t'+c.i);raised.free();free_();lit();g.traverse(o=>{if(!o.isInstancedMesh)o.geometry?.dispose()});g.userData.cloth?.()};return g
  }
  const kin=c=>c.key&&styleOf(c)===styles.korea?(['고구려','백제','신라'].includes(c.key)?c.key:'백제'):null
  const tiled=c=>!!c.key&&styleOf(c).home==='tile'
  const flagOf={}
  function banners(g,c,spots){
    const mine=friendly(c),st=styleOf(c),cv=document.createElement('canvas');cv.width=64;cv.height=112;const q=cv.getContext('2d'),hex='#'+st.cloth[0].toString(16).padStart(6,'0');q.fillStyle=mine?'#2258a8':hex;q.fillRect(0,0,64,112);q.fillStyle='#fff3d0';q.fillRect(0,84,64,8);q.strokeStyle='#e9c76a';q.lineWidth=5;q.strokeRect(3,3,58,106);q.font='900 34px serif';q.textAlign='center';q.fillText((c.key||c.name)[0],32,58)
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.8}),out=[]
    for(const [x,z] of spots){const pole=K.solidMesh([K.rod(.06,.08,7,0,3.5,0,0x5b351c,7),K.paint(K.at(new T.ConeGeometry(.13,.4,8),0,7.2,0),0xd6a43c)]);pole.position.set(x,0,z);const f=new T.Mesh(new T.PlaneGeometry(1.5,2.7,6,1).translate(.8,0,0),mat);f.position.set(x,5.4,z);f.castShadow=true;g.add(pole,f);out.push(f)}
    g.userData.cloth=()=>{tex.dispose();mat.dispose()};return out
  }
  const flames=[];let fireTex
  // Tongues of flame, painted once and shared by every brazier.
  function fireMap(){
    if(fireTex)return fireTex;const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d');g.globalCompositeOperation='lighter'
    for(let i=0;i<46;i++){const u=i/46,a=(roamLand.hash(i,3)-.5)*2,h=(1-Math.abs(a)*.75)*(60+roamLand.hash(i,9)*74),w=6+roamLand.hash(i,5)*13,x=64+a*30,b=(roamLand.hash(i,7)-.5)*26,q=g.createLinearGradient(0,154,0,154-h);q.addColorStop(0,'rgba(255,150,40,.05)');q.addColorStop(.25,'rgba(255,170,60,.20)');q.addColorStop(.6,'rgba(255,90,18,.13)');q.addColorStop(1,'rgba(160,20,0,0)');g.fillStyle=q;g.beginPath();g.moveTo(x-w*.5,152);g.bezierCurveTo(x-w*1.3,152-h*.4,x+b,152-h*.6,x*.7+19+b*.6,154-h);g.bezierCurveTo(x+w+b,152-h*.5,x+w*1.3,152-h*.3,x+w*.5,152);g.fill()}
    fireTex=new T.CanvasTexture(c);fireTex.colorSpace=T.SRGBColorSpace;return fireTex
  }
  function lights(g,spots){const m=new T.MeshBasicMaterial({map:fireMap(),color:0xffffff,transparent:true,blending:2,side:T.DoubleSide,depthWrite:false,fog:false}),list=spots.map(([x,z,y])=>{const f=new T.Mesh(T.mergeGeometries([0,1,2].map(i=>new T.PlaneGeometry(.95,1.25).translate(0,.12,0).rotateY(i*Math.PI/3))),m);f.position.set(x,y+.4,z);g.add(f);flames.push(f);return f});return ()=>{m.dispose();for(const f of list)flames.splice(flames.indexOf(f),1)}}
  // ---------------------------------------------------------------- ships
  function ship(kind,hue=0xb8412c){
    K??=roam.kit;const {skin,box,rod,at,shade}=K,q=[],canoe=kind==='canoe',L=canoe?9:24,B=canoe?1.1:kind==='longship'?2.5:3.3,wood=kind==='galley'?0x8a5a34:0x74492a,g=new T.Group()
    const wide=v=>B*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),kind==='junk'&&v<.5?5:2.5)),.62),rise=v=>(canoe?.35:1.5)+Math.pow(Math.abs(v*2-1),3)*(canoe?.7:kind==='longship'?3:kind==='junk'?1.9:1.6)
    q.push(skin(18,30,(u,v)=>{const a=(u-.5)*Math.PI,x=Math.sin(a)*wide(v),e=Math.cos(a);return [x,rise(v)-e*(rise(v)+(canoe?.3:1.25))*Math.pow(wide(v)/B+.02,.4),(v-.5)*L]},(u,v)=>{const k=Math.abs(u-.5)*2;return k>.9?shade(hue,.9):shade(wood,(Math.floor(k*9)%2?1.08:.86))}))
    const dy=canoe?.05:1;q.push(skin(1,24,(u,v)=>[(u-.5)*2*wide(v)*.93,dy,(v-.5)*L*.97],(u,v)=>shade(0xb08a58,Math.floor(v*24)%2?1:.88)))
    for(const s of [-1,1])q.push(skin(30,3,(u,v)=>{const a=v*TAU;return [s*(wide(u)+.05*Math.cos(a)),rise(u)+.08*Math.sin(a),(u-.5)*L]},()=>shade(wood,.65)))
    const sail=(w,h,x,y,z,fn,col,bulge=1.2)=>skin(12,10,(u,v)=>{const [a,b]=fn(u,v);return [x+a*w,y+b*h,z+Math.sin(u*Math.PI)*Math.sin(v*Math.PI)*bulge]},col)
    if(kind==='junk'){q.push(box(5,2.1,5,0,2,-8.2,shade(wood,1.15)),box(5.4,.16,5.6,0,3.1,-8.2,0xb08a58));for(const s of [-1,1]){q.push(box(.1,.7,5.4,s*2.6,3.6,-8.2,hue));for(let i=0;i<4;i++)q.push(box(.06,.9,.9,s*2.53,2.1,-10+i*1.25,0xe9d9ae))}q.push(box(5.2,.7,.1,0,3.6,-10.9,hue))
      for(const [z,h,w] of [[1.5,13,7.6],[8,9.6,5.4]]){q.push(rod(.13,.22,h+1,0,h/2+.6,z,0x5a3a20,10),sail(w,h*.78,0,h*.2,z+.35,(u,v)=>[(u-.38)*(1-.28*v*v),v+.07*(1-u)*v],(u,v)=>shade(0xc9824a,Math.floor(v*8)%2?1.05:.9),.9));for(let i=0;i<8;i++)q.push(at(rod(.05,.05,w*(1-.28*(i/8)**2),0,0,0,0x5a3a20,6),w*.12*(1-.28*(i/8)**2),h*.2+h*.78*i/8,z+.5,0,0,Math.PI/2))}}
    else if(kind==='galley'){q.push(rod(.14,.22,12,0,6.5,1,0x5a3a20,10),at(rod(.09,.09,9.4,0,0,0,0x5a3a20,8),0,11,1.2,0,0,Math.PI/2),sail(8.8,7.2,0,3.7,1.3,(u,v)=>[u-.5,v],(u)=>Math.floor(u*8)%2?0xf2ead8:shade(hue,1),1.7),box(3.6,1.7,3.6,0,1.8,-8.6,0xe8dcc0),...pitch(4,4,.9,2.7,0xb9573a).map(e=>at(e,0,0,-8.6)));for(const s of [-1,1])for(let i=0;i<11;i++)q.push(at(box(4.2,.07,.16,0,0,0,0xb08a58),s*(B+1.5),.3,-6.4+i*1.25,0,0,-s*.36));q.push(at(K.paint(new T.ConeGeometry(.35,2.6,8),0xc9962c),0,.1,L/2+.4,Math.PI/2))}
    else if(kind==='dhow')for(const [z,h,w] of [[3,12,9],[-6,9,6.4]])q.push(at(rod(.13,.2,h,0,h/2,0,0x5a3a20,10),0,.6,z,.12),sail(1,h*.95,0,1.8,z+.5,(u,v)=>[(u-.5)*w*(1-v)+v*w*.25,v*(.55+.45*u)+.05],(u,v)=>shade(0xf0e6d0,.94+.1*hash(u*12|0,v*10|0)),1.3))
    else if(kind==='longship'){q.push(rod(.12,.18,10,0,5.4,0,0x5a3a20,10),at(rod(.08,.08,8,0,0,0,0x5a3a20,8),0,9,.2,0,0,Math.PI/2),sail(7.6,6,0,3,.3,(u,v)=>[u-.5,v],(u)=>Math.floor(u*8)%2?0xf0e6d0:shade(hue,1),1.4));for(const s of [-1,1])for(let i=0;i<9;i++)q.push(at(rod(.42,.42,.08,0,0,0,[hue,0xd8a83e,0x2f5a86][i%3],16),s*(wide(.2+i*.075)+.12),1.5,(.2+i*.075-.5)*L,0,0,Math.PI/2))}
    else q.push(box(1.6,.07,.3,0,.42,-1.6,wood),box(1.8,.07,.3,0,.42,1.2,wood),at(rod(.04,.04,3,0,0,0,0xb08a58,6),.8,.6,0,.9,0,.4))
    const m=K.solidMesh(q);g.add(m);g.userData={deck:kind==='junk'?3.18:canoe?.1:1,stern:kind==='junk'?-8.2:canoe?-2.6:kind==='galley'?-5:-8,L};return g
  }
  // ---------------------------------------------------------------- harbours, a road away from the town they serve
  function harbour(h){
    K??=roam.kit;const c=h.city,st=styleOf(c),y=yard(),{box,rod,at,shade,paint}=K,g=new T.Group(),Y=0,board=[]
    // Local frame: x along the shore, z out to sea.
    const q=[box(66,7,28.4,0,-3.55,-2,shade(st.stone,.96),0,.03)];for(let i=0;i<33;i++)q.push(box(1.94,.34,1,-32+i*2,.02,11.7,shade(st.stone,1+.14*(i%2))));for(let k=1;k<4;k++)q.push(box(66.06,.06,28.46,0,-k*.8,-2,shade(st.stone,.7)))
    for(const s of [-1,1]){for(let i=0;i<21;i++)q.push(box(5,.14,1.86,s*16,-.1,12.9+i*1.95,shade(0x9a7446,.88+.24*hash(i,s+4))));for(let i=0;i<8;i++)for(const e of [-1,1]){q.push(rod(.2,.22,7.4,s*16+e*2.45,-2.7,14+i*5.4,0x5a3f28,8));if(i%2)q.push(box(.1,.1,5.4,s*16+e*2.45,.95,14+i*5.4-2.7,0x7a5630))}}
    // Bollards, bales, a crane, a drying net.
    for(let i=0;i<9;i++)q.push(rod(.2,.26,.8,-28+i*7,.4,10.6,0x4a4038,10))
    const heap=(x,z,n)=>{for(let i=0;i<n;i++){const e=i%3,l=i/3|0;q.push(i%2?box(1,.9,1,x+e*1.1-1.1,.45+l*.92,z+(l?.1:0),[0x8a6236,0x7a5630][e%2],.1*e):rod(.42,.42,.95,x+e*1.1-1.1,.48+l*.92,z,0x6a4426,12))}y.solid(0,0,0,x,z,3.4,1.2)}
    heap(-6,6.5,6);heap(5,-3,5);heap(27,3,7);heap(-27,-4,4)
    q.push(rod(.22,.3,6,8,3,8,0x5a3f28,9),at(rod(.14,.18,7,0,0,0,0x5a3f28,8),8,5.9,10.4,1.05),box(.05,3.4,.05,8,5.9,13.2,0x3a2c20),box(1,.9,1,8,3.9,13.2,0x8a6236),box(1.8,.4,1.8,8,.2,8,0x4a3420));y.solid(0,0,0,8,8,1.6,1.6)
    y.floor(0,0,0,0,-2,66,28.4,0);for(const s of [-1,1])y.floor(0,0,0,s*16,32,5.2,41.4,-.02)
    // Warehouses behind the quay.
    for(const [x,k] of [[-24,1],[24,2]]){const [e,w,d]=dwelling({...st,home:['yurt','tipi','bark','round','igloo'].includes(st.home)?'long':st.home},c.i*9+k);y.lay(x,-20,0,e.map(p=>at(p,0,0,0,0,0,0,1.25,1.2,1.25)));y.solid(x,-20,0,0,0,w*1.25+.3,d*1.25+.3)}
    const posts={supply:booth(y,-11.5,-12,Math.PI/2,st,'shop'),trade:booth(y,11.5,-12,-Math.PI/2,st,'trade')};board.push({text:'보급 · 조선',x:-7.1,y:3.42,z:-12,ry:Math.PI/2,w:2.9},{text:'교역소',x:7.1,y:3.42,z:-12,ry:-Math.PI/2})
    const stalls=[];for(let i=0;i<2;i++){const x=[-20,20][i];stall(y,x,-6.4,0,st,4+i*5);stalls.push([x,-7.8])}
    // The gate of the port, with its name.
    for(const s of [-1,1])q.push(rod(.22,.26,6,s*4.2,2.9,-17.4,st.post,10));q.push(box(10.4,.3,.4,0,5.9,-17.4,st.post),box(9.4,.22,.3,0,4.3,-17.4,st.post));if(st.home==='tile'){const e=[];K.roof(e,0,6,-17.4,11.4,2.8,1.1,st.tile);q.push(...e)}board.push({text:c.name+' 항구',x:0,y:5.1,z:-17.15,w:3.9},{text:c.name+' 항구',x:0,y:5.1,z:-17.65,w:3.9,ry:Math.PI});for(const s of [-1,1])y.solid(0,0,0,s*4.2,-17.4,.6,.6)
    // A light for ships.
    const tall=st===styles.egypt?2:st.fort==='stone'?1.15:.8,lx=-29.5,lz=7.6;if(st.fort==='stone'){q.push(box(5,6*tall,5,lx,3*tall,lz,st.wall,0,.03),box(5.5,.4,5.5,lx,6*tall,lz,shade(st.stone,1.1)));q.push(at(drum(1.9,1.5,5*tall,6*tall,shade(st.wall,1.04),8),lx,0,lz),at(drum(1.1,1,1.6*tall,11*tall,st.wall,12),lx,0,lz),at(cone(1.5,1.4,12.9*tall,st.tile,12),lx,0,lz))}else{for(const u of [-1,1])for(const v of [-1,1])q.push(at(rod(.16,.2,9,0,0,0,st.post,7),lx+u*1.2,4.4,lz+v*1.2,-v*.07,0,u*.07));q.push(box(2.6,.2,2.6,lx,8.6,lz,0x7a5630))}y.solid(0,0,0,lx,lz,5,5)
    const top=st.fort==='stone'?12.2*tall:9.1,m=new T.Group();m.add(K.solidMesh([...y.p,...q]))
    const free_=signs(m,board),lit=lights(m,[[lx,lz,top]]);flames.at(-1).scale.setScalar(2.4);g.add(m)
    // Ships that belong here: one tied up, one coming and going.
    const other=ship(st.ship,st.cloth[0]);other.position.set(24.5,-1.55,34);g.add(other);const boat=ship('canoe',st.cloth[1]);boat.position.set(-25,-1.55,20);boat.rotation.y=.5;g.add(boat);const far=ship(st.ship,st.cloth[1]);g.add(far)
    g.userData.tick=t=>{const a=t*.045+c.i;far.position.set(Math.cos(a)*95,-1.55+Math.sin(t*.8)*.12,150+Math.sin(a)*46);far.rotation.set(Math.sin(t*.7)*.02,Math.atan2(-Math.sin(a)*95,Math.cos(a)*46),Math.sin(t*.9)*.03);other.position.y=-1.55+Math.sin(t*.9)*.1;other.rotation.z=Math.sin(t*.7)*.02;boat.position.y=-1.55+Math.sin(t*1.3)*.08;boat.rotation.z=Math.sin(t*1.1)*.05}
    g.position.set(h.x,h.y,h.z);g.rotation.y=h.ry
    const cs=Math.cos(h.ry),sn=Math.sin(h.ry),to=(u,v)=>[h.x+u*cs+v*sn,h.z-u*sn+v*cs],flat=Math.abs(sn)>.5
    g.userData.blocks=y.blocks.map(([a,b,d,e])=>{const [p,r]=[to(a,b),to(d,e)];return [Math.min(p[0],r[0]),Math.min(p[1],r[1]),Math.max(p[0],r[0]),Math.max(p[1],r[1])]})
    roamLand.setDecks('h'+c.i,h.x,h.z,90,y.decks.map(d=>{const [x,z]=to(d.x,d.z);return {x,z,c:cs,s:sn,w:d.w,l:d.l,y:h.y+d.y}}))
    h.posts=Object.fromEntries(Object.entries(posts).map(([k,p])=>[k,to(...p)]));h.stalls=stalls.map(p=>to(...p));h.to=to;h.built=true
    g.userData.release=()=>{roamLand.setDecks('h'+c.i);free_();lit();g.traverse(o=>o.geometry?.dispose())};return g
  }
  // ---------------------------------------------------------------- the wonders themselves
  function wonder(w){
    K??=roam.kit;const {box,rod,at,shade,skin}=K,y=yard(),q=[],n=w.name,sand=0xd8bd86,lime=0xeadfc8
    const pyramid=(x,z,s,h,steps,hex)=>{for(let i=0;i<steps;i++){const e=1-i/steps;q.push(box(s*e,h/steps*1.02,s*e,x,h*(i+.5)/steps-.4,z,shade(hex,.94+.12*hash(i,3)),0,.05))}y.solid(0,0,0,x,z,s,s)}
    if(/대피라미드/.test(n)){pyramid(0,0,38,25,26,sand);pyramid(-34,24,26,17,20,sand);pyramid(30,30,16,10,14,sand)}
    else if(/태양의 피라미드|치첸|티칼/.test(n)){pyramid(0,0,34,17,6,0xb9a47c);for(let i=0;i<34;i++)q.push(box(6,.5,1,0,.25+i*.5,20-i*.52,0xcbb994));q.push(box(7,4,6,0,18.5,0,lime),box(7.6,.8,6.6,0,20.8,0,0xa8432a))}
    else if(/콜로세움/.test(n)){for(let f=0;f<3;f++)for(let i=0;i<40;i++){const a=i/40*TAU,R=21;q.push(at(box(1.1,5,2.4,0,0,0,lime),Math.cos(a)*R,2.5+f*5.3,Math.sin(a)*R*.84,0,-a+Math.PI/2));q.push(at(box(3.5,1,2.6,0,0,0,shade(lime,.95)),Math.cos(a+TAU/80)*R,4.7+f*5.3,Math.sin(a+TAU/80)*R*.84,0,-a-TAU/80+Math.PI/2))}for(let t=0;t<6;t++)q.push(skin(48,1,(u,v)=>{const a=u*TAU,R=19-t*1.5-v*1.5;return [Math.cos(a)*R,9-t*1.5,Math.sin(a)*R*.84]},()=>shade(lime,.86)),skin(48,1,(u,v)=>{const a=u*TAU,R=19-t*1.5;return [Math.cos(a)*R,9-t*1.5+v*1.5,Math.sin(a)*R*.84]},()=>shade(lime,.74)));for(let i=0;i<40;i++)if(i%10){const a=i/40*TAU;y.solid(0,0,0,Math.cos(a)*21,Math.sin(a)*17.6,2.6,2.6)}}
    else if(/등대/.test(n)){q.push(box(12,18,12,0,8.6,0,lime,0,.03),box(13,.8,13,0,18,0,0xd8c8a4),at(drum(4.4,3.6,11,18.4,lime,8),0,0,0),at(drum(2.4,2.2,5,29.4,lime,14),0,0,0),at(cone(2.9,2.4,35.4,0xc9962c,14),0,0,0));y.solid(0,0,0,0,0,12,12)}
    else if(/파르테논|제우스|신전/.test(n)){hall(y,0,0,0,{...styles.rome},24,15)}
    else if(/스톤헨지/.test(n)){for(let i=0;i<20;i++){const a=i/20*TAU;q.push(at(box(1.5,4.4,.9,0,0,0,0x8a8a82),Math.cos(a)*11,2,Math.sin(a)*11,0,-a+Math.PI/2));y.solid(0,0,0,Math.cos(a)*11,Math.sin(a)*11,1.4,1.4);if(i%5!==4)q.push(at(box(3.3,.7,1,0,0,0,0x96968c),Math.cos(a+TAU/40)*11,4.5,Math.sin(a+TAU/40)*11,0,-a-TAU/40+Math.PI/2))}for(let i=0;i<4;i++){const a=i*1.2+.5;for(const s of [-.16,.16]){q.push(at(box(1.4,6,1.1,0,0,0,0x8a8a82),Math.cos(a+s)*6,2.8,Math.sin(a+s)*6,0,-a+Math.PI/2));y.solid(0,0,0,Math.cos(a+s)*6,Math.sin(a+s)*6,1.4,1.4)}q.push(at(box(3.6,.8,1.2,0,0,0,0x96968c),Math.cos(a)*6,6.1,Math.sin(a)*6,0,-a+Math.PI/2))}}
    else if(/산치|탑|대불/.test(n)&&!/돌탑/.test(n)){q.push(at(drum(9,9,2.4,-.3,0xc9a67a,30),0,0,0),at(dome(8,7,2,0xd8b88c,30),0,0,0),box(2.4,1.4,2.4,0,9.5,0,0xc9a67a),rod(.1,.12,3,0,11.4,0,0xc9962c,8));for(let i=0;i<3;i++)q.push(rod(1.3-i*.3,1.3-i*.3,.14,0,11+i*.7,0,0xc9962c,18));y.solid(0,0,0,0,0,16,16);for(const s of [-1,1])q.push(rod(.4,.45,7,s*2.2,3.4,12,0xb98a5a,10));for(let i=0;i<3;i++)q.push(box(8,.5,.6,0,5+i*1.1,12,0xb98a5a))}
    else if(/돌탑/.test(n))for(const [x,h] of [[0,17],[-9,11],[8,8]]){q.push(skin(4,8,(u,v)=>{const k=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]][Math.round(u*4)],e=lerp(1.4,.9,v);return [x+k[0]*e,h*v-.4,k[1]*e*.7]},(u,v)=>shade(0x9a8a78,Math.floor(v*8)%2?1:.88)));for(let i=1;i<h/1.6;i++)q.push(box(1.1,.6,.1,x,i*1.5,.98-i*.02,0x5a4c40));y.solid(0,0,0,x,0,2.8,2)}
    else if(/^(북|남)극점/.test(n)){ // Striped pole, mirrored globe, ring of flags, a snow house.
      for(let i=0;i<10;i++)q.push(rod(.17,.17,.36,0,.18+i*.36,0,i%2?0xf4f2ec:0xc8202a,16));q.push(K.paint(at(new T.SphereGeometry(.42,22,16),0,3.95,0),0xdfe8f0,.02),K.skin(30,1,(u,v)=>[Math.cos(u*TAU)*1.5*v,.05,Math.sin(u*TAU)*1.5*v],()=>0xb8ccd8));y.solid(0,0,0,0,0,.6,.6)
      for(let i=0;i<12;i++){const a=i/12*TAU,x=Math.sin(a)*8,z=Math.cos(a)*8;q.push(rod(.05,.06,3.6,x,1.7,z,0x8a5a34,7),box(1.3,.8,.04,x+.68,3.05,z,[0xc8202a,0x2f5fa8,0xf0c040,0x2f8a5a,0xf4f2ec,0x7a3a8a][i%6]),box(1.3,.16,.05,x+.68,3.05,z,[0xf4f2ec,0xf0c040,0xc8202a][i%3]))}
      const [e]=dwelling(styles.ice,7);y.lay(-13,-8,.6,e);y.solid(0,0,0,-13,-8,6,6)}
    else if(/매머드/.test(n))for(let i=0;i<9;i++){const a=i*2.4,R=3.2*Math.sqrt(i),x=Math.cos(a)*R*1.5,z=Math.sin(a)*R*1.5;for(const s of [-1,1])q.push(at(skin(9,14,(u,v)=>{const g=u*TAU,r=.2*(1-v*.86),t=v*2.5;return [s*(.5+Math.sin(t)*1.5)+Math.cos(g)*r,2.7*(1-Math.cos(t))*.85-.3+Math.sin(g)*r*.4,Math.sin(g)*r+v*.9]},(u,v)=>shade(0xe8dcc0,.82+.2*v)),x,0,z,0,a));q.push(at(K.paint(new T.IcosahedronGeometry(.9,2),0xcfc2a4,.12),x,.3,z,0,a,0,1,.8,1.3));y.solid(0,0,0,x,z,2.4,2)}
    else if(/얼음산|후지|크라카타우|불의 섬|베수비오산/.test(n)){q.push(skin(40,14,(u,v)=>{const a=u*TAU,R=(1-Math.pow(v,.62)*.86)*19*(1+.12*(roamLand.noise(Math.cos(a)*3+9,Math.sin(a)*3+v*4)-.5)*3);return [Math.cos(a)*R,v*17-1,Math.sin(a)*R]},(u,v)=>v>.9?0x7a2a1a:v>.42+.2*hash(u*40|0,3)?shade(0xeaf1f6,.9+.12*hash(u*40|0,v*14|0)):shade(0x4a4644,.8+.4*hash(u*40|0,v*14|0))),at(cone(2.6,1.2,15.4,0xff6a22,18),0,0,0));for(let i=0;i<6;i++)q.push(K.paint(at(new T.IcosahedronGeometry(1.1+i*.42,2),Math.sin(i)*.8+i*.5,17.5+i*2.1,i*.4),0x8f8c8a,.1));y.solid(0,0,0,0,0,30,30)}
    else if(/폭포|천둥 치는/.test(n)){for(let i=-6;i<=6;i++){const h=11+2.5*hash(i,4);q.push(at(K.paint(new T.IcosahedronGeometry(3.4,1),0x6f675c,.2),i*3.2,h*.3,-5+Math.abs(i)*.5,0,i,0,1,h/5,1));y.solid(0,0,0,i*3.2,-5+Math.abs(i)*.5,4,4)}q.push(skin(48,10,(u,v)=>[(u-.5)*30,12-13*v,-2.6+Math.sqrt(v)*2.4+.2*Math.sin(u*90)],(u,v)=>shade(0xd8eef6,.8+.3*hash(u*48|0,v*3|0))),skin(30,4,(u,v)=>[Math.cos(u*TAU)*15*v,.12,2+Math.sin(u*TAU)*6*v],(u,v)=>shade(0x8fc4d4,.9+.25*hash(u*30|0,v*4|0))));for(let i=0;i<16;i++)q.push(K.paint(at(new T.IcosahedronGeometry(.9+hash(i,2),2),(i-8)*1.8,.5+hash(i,5),1.4),0xf2f8fa,.08))}
    else if(/사하라의 눈/.test(n))for(let k=0;k<5;k++)q.push(skin(60,2,(u,v)=>{const a=u*TAU,R=3+k*3.5+v*1.6;return [Math.cos(a)*R,(v>0&&v<1?.9+k*.25:-.2),Math.sin(a)*R*.86]},(u,v)=>shade([0x5a6a7a,0xb9854e,0x8a5a3c,0xd0a468,0x6a4a38][k],.85+.3*hash(u*60|0,k))))
    else if(/소금 거울|티티카카|바이칼|하늘못/.test(n)){q.push(skin(48,6,(u,v)=>[Math.cos(u*TAU)*17*v,.06,Math.sin(u*TAU)*14*v],(u,v)=>shade(/소금/.test(n)?0xcfe3f2:0x5f9ab8,.92+.12*hash(u*48|0,v*6|0))));for(let i=0;i<14;i++)q.push(K.paint(at(new T.IcosahedronGeometry(.8+hash(i,1),1),Math.cos(i*.449)*18,.3,Math.sin(i*.449)*15,0,i),/소금/.test(n)?0xf4f4f0:0x86827a,.2))}
    else if(/돌기둥의 강|큰 협곡|울루루|봉우리|여신봉|희망의 곶|피오르/.test(n))for(let i=0;i<13;i++){const x=(i-6)*2.9,h=6+11*Math.pow(hash(i,8),.7),z=-3+4*(hash(i,3)-.5),c=/울루루|협곡/.test(n)?0xb0532c:0x8f8676;q.push(skin(9,8,(u,v)=>{const a=u*TAU,R=(1.9+.5*hash(Math.round(u*9)%9,i))*(1-v*.35)*(v===1?.2:1);return [x+Math.cos(a)*R,h*Math.min(1,v*1.1)-.6,z+Math.sin(a)*R]},(u,v)=>shade(c,.72+.24*(Math.floor(v*8)%2)+.18*hash(u*9|0,i))));y.solid(0,0,0,x,z,3,3)}
    else if(/산등성이/.test(n))for(let k=0;k<8;k++){const w=34-k*3.2;q.push(box(w,1.5,4.6,0,k*1.45,6-k*3.9,0x9a968a,0,.04),box(w-.6,.12,3.6,0,k*1.45+.78,6.3-k*3.9,k%2?0x7a9a4a:0x8aa858));y.solid(0,0,0,0,6-k*3.9,w,4.6)}
    else if(/펭귄의 만/.test(n))for(const [x,s] of [[-7,1],[6,.8]]){q.push(at(skin(26,9,(u,v)=>{const a=u*Math.PI,g=v*TAU,r=1.6+.5*hash(u*13|0,v*4|0);return [Math.cos(a)*(6+Math.cos(g)*r),Math.sin(a)*(8+Math.cos(g)*r)-.6,Math.sin(g)*r*1.2]},(u,v)=>shade(0xcfe6f2,.86+.2*hash(u*26|0,v*9|0))),x,0,-4,0,x*.05,0,s,s,s));for(const e of [-6,6])y.solid(0,0,0,x+e*s,-4,3.4,3.4)}
    else if(/스핑크스/.test(n)){q.push(box(7,5,17,0,2.2,-3,sand,0,.05),box(2,2,11,-2.6,.8,9,sand),box(2,2,11,2.6,.8,9,sand),at(K.paint(new T.SphereGeometry(2.4,18,14),0xcfae78),0,7.6,5.2,0,0,0,1,1.15,1),box(6,4.4,1.6,0,7,4,0xc9a46a),box(1.4,2.6,1.2,0,4.6,6.8,0xc9a46a));y.solid(0,0,0,0,2,8,24)}
    else if(/만리장성/.test(n)){for(let i=-4;i<=4;i++){q.push(box(12,6,4,i*11.6,2.4,Math.sin(i*.8)*4,0xc2a272,.12*Math.cos(i),.04));for(let k=0;k<6;k++)q.push(box(1,.9,.5,i*11.6-5+k*2,5.8,Math.sin(i*.8)*4+1.7,0xcaac7c));if(i%3===0)q.push(box(6,10,6,i*11.6,4,Math.sin(i*.8)*4,0xb99864));y.solid(0,0,0,i*11.6,Math.sin(i*.8)*4,12,4.4)}}
    else if(/고인돌/.test(n))for(let i=0;i<7;i++){const x=Math.cos(i*2.4)*3.6*i**.6,z=Math.sin(i*2.4)*3.6*i**.6;q.push(box(.5,1.8,2,x-1,.8,z,0x8c887c),box(.5,1.8,2,x+1,.8,z,0x8c887c),at(K.paint(new T.IcosahedronGeometry(1.9,1),0x96928a,.15),x,2.1,z,0,i,0,1.1,.34,.85));y.solid(0,0,0,x,z,2.8,2.2)}
    else if(!/폐허|도시|신전|페르세|페트라|석굴|금화|묻힌|병사|나스카|샘/.test(n)){// Wild country: weathered boulders round a cairn that some traveller built.
      for(let i=0;i<11;i++){const a=i*2.4,R=5+hash(i,2)*9,e=1+hash(i,6)*1.9,x=Math.cos(a)*R,z=Math.sin(a)*R;q.push(at(K.paint(new T.IcosahedronGeometry(e,1),0x8c877c,.2),x,e*.35,z,0,i,0,1,.8,1.2));y.solid(0,0,0,x,z,e*1.6,e*1.6)}for(let i=0;i<8;i++)q.push(at(K.paint(new T.IcosahedronGeometry(1.25-i*.13,1),i%2?0xa09a8c:0x8a8478,.15),0,.3+i*.5,0,0,i*1.3,0,1,.5,1));y.solid(0,0,0,0,0,2.2,2.2)}
    else{// A lonely place: a carved stone and what is left of a colonnade.
      for(let i=0;i<8;i++){const a=i/8*TAU,h=[4.6,2.2,3.8,1.2,4.6,3,1.6,4.6][i];q.push(rod(.42,.48,h,Math.cos(a)*7,h/2-.2,Math.sin(a)*7,0xcfc3a8,14),box(1.2,.3,1.2,Math.cos(a)*7,0,Math.sin(a)*7,0xbfb294));if(h>4)q.push(box(1.2,.4,1.2,Math.cos(a)*7,h,Math.sin(a)*7,0xd8ccb0));y.solid(0,0,0,Math.cos(a)*7,Math.sin(a)*7,1.1,1.1)}q.push(box(2.2,.7,2.2,0,.1,0,0x9a9080),box(1.5,3.2,.5,0,1.9,0,0x8a8274));y.solid(0,0,0,0,0,2,1.4)}
    const g=new T.Group();g.add(K.solidMesh([...y.p,...q]));g.position.set(w.x,w.y,w.z);g.userData.blocks=y.blocks.map(([a,b,d,e])=>[a+w.x,b+w.z,d+w.x,e+w.z]);roamLand.setDecks('w'+w.key,w.x,w.z,30,y.decks.map(d=>({...d,x:d.x+w.x,z:d.z+w.z,y:d.y+w.y})));g.userData.flags=[];g.userData.release=()=>{roamLand.setDecks('w'+w.key);g.traverse(o=>o.geometry?.dispose())};return g
  }
  // Things that come and go with distance. roam.js walks `sites` just as it does its own towns.
  const sites=()=>[...roamLand.harbours.map(h=>({id:'h'+h.city.i,x:h.x,z:h.z,make:()=>harbour(h)})),...roamLand.sights.map(w=>({id:'w'+w.key,x:w.x,z:w.z,make:()=>wonder(w)}))]
  // ---------------------------------------------------------------- standing with each country
  const ready=()=>{state.voyage??=freshVoyage();return state.voyage}
  const friendly=c=>!!c.key&&!!state.voyage&&voyageDone().has(c.key)
  const portKey=c=>c.key||(typeof towns!=='undefined'&&towns[c.name]?c.name:null)
  const byKey=k=>roamLand.cities.find(c=>c.key===k)||roamLand.cities.find(c=>!c.key&&c.name===k)
  const portOf=c=>roamLand.harbours.find(h=>h.city===c)
  const nearPort=(r=120)=>{let b=null,d=r;for(const h of roamLand.harbours){const l=Math.hypot(h.x-api.me.x,h.z-api.me.z);if(l<d){d=l;b=h}}return b}
  // ---------------------------------------------------------------- the people
  const cast={900:['로마 시민',38],901:['로마 부인',39],902:['사막 상인',40],903:['오아시스 여인',41],904:['초원 목자',42],905:['초원 여인',43],906:['남방 상인',44],907:['남방 여인',45],908:['옥수수 농부',46],909:['베 짜는 여인',47],912:['향료 상인',48],913:['샘터 여인',49],914:['북방 나무꾼',50],915:['북방 여인',51],910:['군단병',52],911:['사막 호위병',53],916:['부족 전사',54],917:['북방 전사',55]}
  const lines={
    rome:['목욕탕에 가 보셨습니까? 나라 일은 거기서 다 정해집니다.','오늘 원형 경기장 표가 동났어요. 빵은 남았지만요.','비단 한 자락이면 우리 집 노새 세 마리 값이랍니다.','포도주에는 물을 타야지요. 그냥 마시면 야만인 소리를 듣습니다.'],
    egypt:['강이 넘치면 우리는 웃습니다. 밭이 새로 태어나거든요.','고양이가 앉은 자리는 비켜 앉는 게 예의입니다.','도서관에서 두루마리를 빌리려면 줄부터 서야 해요.'],
    persia:['융단의 매듭 하나를 일부러 틀리게 짭니다. 완벽한 것은 하늘뿐이라서요.','물길은 땅 밑으로 흐릅니다. 위로 흐르면 해가 다 마셔 버리거든요.'],
    desert:['낙타에게 먼저 인사하세요. 그래야 침을 안 뱉습니다.','별을 보고 걷고, 그늘을 보고 쉽니다. 사막 사람 셈법이지요.','물 한 잔은 공짜입니다. 두 잔째부터 장사고요.'],
    axum:['하늘에 닿는 돌을 깎고 있습니다. 제 손자가 끝낼 겁니다.','커피라고 부르는 열매예요. 염소가 먹고 춤을 췄답니다.'],
    india:['계절풍이 바뀌면 바다가 배로 가득 찹니다.','후추를 금과 같은 무게로 바꿔 가는 사람들도 있어요.','코끼리가 길을 막으면 바나나를 드리세요. 뇌물은 통합니다.'],
    jungle:['집을 높이 짓는 건 강이 가끔 놀러 오기 때문이에요.','비는 매일 같은 시간에 옵니다. 그때 낮잠을 자지요.'],
    steppe:['우리 집은 접어서 말에 싣습니다. 이웃이 싫으면 떠나면 되지요.','아이가 걷기 전에 말부터 탑니다.'],
    tibet:['천천히 걸으세요. 여기서는 숨이 돈보다 귀합니다.','깃발이 바람에 울리면 기도가 한 번 올라간 겁니다.'],
    maya:['옥수수로 사람을 빚었다지요. 그래서 우리는 매일 옥수수를 먹습니다.','카카오 콩 열 알이면 토끼 한 마리입니다.','고무공이 땅에 닿으면 지는 겁니다. 한번 해 보시겠어요?'],
    andes:['산에서 물길을 끌어왔습니다. 사막이 옥수수밭이 됐지요.','항아리에 이웃 얼굴을 빚었더니 화를 내더군요. 너무 닮았다고.'],
    britain:['비가 온다고요? 이건 안개예요. 비는 저녁에 옵니다.','푸른 물감은 풀잎으로 만들어요. 손톱에서 한 달은 안 지워지죠.'],
    forest:['숲이 곧 우리 성벽이오. 길을 잃으면 나무에게 물으시오.','벌꿀 술 한 통이면 원수도 사촌이 되지.'],
    norse:['이 배는 못 하나 없이도 바다를 건넙니다. 아, 못은 사실 천 개쯤 들어갔습니다.','해가 안 지는 여름에는 잠을 저축해 둡니다.','룬 글자를 새겨 드릴까요? 지우개는 없습니다.','청어가 오면 잔치, 안 오면 노래. 어느 쪽이든 술은 마십니다.'],
    greek:['광장에서 한 가지를 물으면 대답이 열 가지 돌아옵니다.','올리브 나무는 할아버지가 심고 손자가 거둡니다.','오늘 연극은 비극이래요. 도시락은 넉넉히 싸 가세요.'],
    africa:['저 북소리는 옆 마을에서 손님이 온다는 말입니다. 바로 그대 이야기요.','큰 나무 그늘이 우리 회의장입니다. 해가 지면 회의도 끝나지요.','금은 무겁고 소금은 귀합니다. 이야기는 공짜고요.'],
    isles:['별 이름만 알면 바다에도 길이 있습니다.','파도가 오늘은 기분이 좋네요. 배를 띄우기 좋은 날입니다.','생선은 아침에, 낮잠은 낮에, 노래는 밤에. 그게 섬의 법입니다.'],
    ice:['집을 짓는 데 한나절이면 됩니다. 재료는 발밑에 얼마든지 있거든요.','춥지 않냐고요? 어제보다는 따뜻합니다. 어제도 그렇게 말했지만요.','얼음이 끙끙 앓는 소리를 내면 비켜서세요. 갈라지기 전에 꼭 말을 해 줍니다.','밤하늘이 초록으로 춤추면 휘파람을 불지 마세요. 내려와서 같이 놀자고 합니다.'],
    taiga:['눈 이름이 서른 가지입니다. 오늘 것은 신발에 안 붙는 눈이에요.','순록이 멈추면 우리도 멈춥니다. 길은 그 녀석들이 정해요.'],
    prairie:['들소 한 마리로 겨울을 납니다. 버리는 건 울음소리뿐이지요.','풀이 눕는 쪽을 보면 내일 바람을 압니다.'],
    outback:['이 바위에는 이야기가 있어요. 사진 대신 노래로 가져가세요.','샘은 땅 밑에 숨어 있어요. 노래를 알면 찾지요.'],
    korea:['어디서 오셨습니까? 국밥 한 그릇 하고 가시지요.','산이 많아 다리가 튼튼합니다. 싸움도 산에서 하지요.','올해 단풍이 곱습니다. 전쟁만 없으면 구경 가기 딱 좋은데요.'],
    wa:['바다 건너 거울이 최고랍니다. 여왕님도 아껴 쓰세요.','이 창고 다리에 붙은 판자요? 쥐가 못 올라오게요.'],
    han:['배가 들어오는 날은 항구가 잔칫날입니다.','남쪽 배는 향 냄새, 북쪽 배는 가죽 냄새가 나지요.']
  }
  function enroll(){for(const [i,[n,m]] of Object.entries(cast)){npcNames[i]=n;folkModels[i]=m;folkLines[i]??=['먼 길 오셨군요.']}}
  function folk(c){
    const st=styleOf(c),S=c.half,out=[],r=k=>hash(c.i*17+k,k*5+3),pool=st.folk||[200,205,208,203,206,208],P=c.posts;if(!P)return null
    const add=(key,o)=>out.push({key:`c${c.i}.${key}`,city:c,abroad:true,say:lines[key_(c)],...o})
    for(const s of [-1,1]){add('g'+s,{who:st.guard,role:'guard',spot:[s*4.6,S+3.2],look:0});add('q'+s,{who:st.guard,role:'guard',spot:[s*3.4,P.hall[0]+P.hall[1]/2-1.6],look:0})}
    if(c.lord)add('king',{who:c.lord,role:'king',label:`${c.key} · ${npcNames[c.lord]}`,spot:P.king,look:0});else add('king',{who:236,role:'mayor',label:'반다크',spot:P.king,look:0})
    add('inn',{who:201,role:'inn',board:true,label:'주막',spot:P.inn,look:Math.PI});add('shop',{who:200,role:'shop',board:true,label:'잡화점',spot:P.shop,look:0});add('trade',{who:pool[0],role:'trade',board:true,label:'교역소',spot:P.trade,look:0});add('smith',{who:202,role:'smith',board:true,label:'대장간',spot:P.smith,look:Math.PI})
    ;(P.stalls||[]).forEach(([x,z],k)=>add('m'+k,{who:pool[(k+1)%pool.length],role:'market',spot:[x,z],look:P.sale[k]}));for(const [i,o] of (c.cast||[]).entries())add('s'+i,{role:'stand',...o});for(const [i,o] of (c.civic||[]).entries())add('u'+i,{who:o.who,role:'post',post:'civic',civic:o.kind,label:o.label,spot:o.spot,look:o.look})
    const n=(phone?[0,6,8,11,14,18]:[0,9,14,24,36,50])[c.tier];for(let i=0;i<n;i++){const k=r(i+500),small=k<.10?.66+k:0;add('w'+i,{who:pool[(i+Math.floor(r(9)*7))%pool.length],role:'walk',small,quick:small?1.5:0,prop:small?0:k>.80?'basket':0})};add('p',{who:st.guard,role:'walk'})
    return out
  }
  function harbourFolk(h){
    if(!h.built)return null;const c=h.city,st=styleOf(c),pool=st.folk||[200,209,208,204],out=[],zone={i:'h'+c.i,x:0,z:0,half:0,y:h.y,name:c.name}
    const add=(key,o)=>out.push({key:`h${c.i}.${key}`,city:zone,port:h,abroad:true,say:lines[key_(c)],...o}),face_=v=>h.ry+v
    add('cap',{who:235,role:'captain',label:'위온 선장',spot:h.to(-12.6,9),look:face_(Math.PI)})
    add('sup',{who:209,role:'supply',board:true,label:'보급·조선',spot:h.posts.supply,look:face_(Math.PI/2)});if(portKey(c))add('trd',{who:pool[0],role:'trade',board:true,label:'교역소',spot:h.posts.trade,look:face_(-Math.PI/2)})
    h.stalls.forEach((p,k)=>add('m'+k,{who:209,role:'market',spot:p,look:face_(0)}));for(const s of [-1,1])add('g'+s,{who:st.guard,role:'guard',spot:h.to(s*5.6,-16.2),look:face_(Math.PI)})
    const tour=[[-14,1],[0,2],[14,1],[16,24],[16,46],[1,-6],[0,9.4],[-16,24],[22,9]].map(p=>h.to(...p));for(let i=0;i<(phone?4:9);i++){const t=i%3?tour.slice(0,3).concat([tour[5],tour[6],tour[8]]):[tour[2],tour[3],tour[4],tour[3]];add('w'+i,{who:i%4===3?209:pool[i%pool.length],role:'walk',tour:t,spot:t[i%t.length]})}
    return out
  }
  // ---------------------------------------------------------------- talk
  function portrait(f){if(!cast[f.who]||art[f.who])return;try{art[f.who]=roam3D.portrait(f.rig.root,f.face)}catch(e){console.error(e)}}
  const go=(f,fn)=>()=>{roamFolk.hush();ready();fn()}
  function talk(f){
    const c=f.port?.city||f.city,k=portKey(c),bye=['작별한다',()=>roamFolk.hush()],say=(t,m)=>roamFolk.speak(f,t,m||menu),menu=[],hello=HELLO[key_(c)];ready();portrait(f)
    const pick=l=>l[Math.random()*l.length|0]
    if(f.role==='king'){
      const n=nations[c.key],done=friendly(c),war=atWar(c.key)
      if(done){menu.push(['벗으로서 이야기를 나눈다',go(f,()=>friendTalk(c.key))]);menu.push(lands()[c.key]?['나라를 다스린다',go(f,()=>govern(c.key))]:['두 나라를 합치자고 청한다',go(f,()=>annex(c.key))])}
      else{if(!war)menu.push(['정식으로 알현한다 · 예물과 동맹',go(f,()=>audience(c.key))]);else menu.push(['전황을 살핀다 · 강화와 항복',go(f,()=>warTable(c.key))]);menu.push([war?'지금 성을 친다 · 무쌍 공성전':'선전포고한다',go(f,()=>war?roamWar.offer(null,c):declareWar(c.key))])}
      menu.push(bye);return say(done?voices[npcNames[c.lord]]?.[0]||n.greet:war?'칼을 뽑은 손으로 예를 갖추다니, 배짱은 인정하지.':n.greet)
    }
    if(f.role==='mayor'){menu.push(['장사를 한다',go(f,()=>trade(k))],['세상 소식을 듣는다',()=>say(news(c))],bye);return say(towns[c.key]?.about||'어서 오십시오. 소그드 사람 반다크입니다.')}
    if(f.role==='captain'){menu.push(['내 배를 직접 몬다',()=>{roamFolk.hush();board(f.port)}],['먼 나라로 데려다 달라',()=>{roamFolk.hush();worldMap()}]);if(unified())menu.push(['해도를 펴고 원정을 떠난다',()=>{roamFolk.hush();toChart(f.port)}]);menu.push(['세상 소식을 듣는다',()=>say(news(c))],bye);return say(`${c.name} 항구입니다. 배는 매어 두었습니다. 어디로 모실까요?`)}
    if(f.role==='supply'){if(k)menu.push(['배를 새로 짓는다',go(f,()=>shipyard(k))],['물과 양식을 싣는다',go(f,()=>resupply(k))]);menu.push(['생선구이를 먹는다 · 금 20',meal],bye);return say('밧줄, 돛, 물통, 다 있습니다. 바다는 준비한 만큼만 봐주지요.')}
    if(f.role==='trade'){menu.push(['물건을 사고판다',go(f,()=>trade(k))],['무엇이 잘 팔리는지 묻는다',()=>say(k&&towns[k]?`이곳 특산은 ${towns[k].goods}입니다. 멀리 가져갈수록 비싸지요. 반대로 먼 나라 물건을 가져오시면 후하게 쳐 드립니다.`:'먼 데서 온 것이면 무엇이든요.')],bye);return say(`${hello} 저울은 정직하고 흥정은 즐겁게, 그게 우리 가게입니다.`)}
    if(f.role==='shop'){menu.push(['물건을 본다',go(f,()=>shop())],bye);return say(`${hello} 떠나는 길에 필요한 건 다 있습니다.`)}
    if(f.role==='smith'){menu.push(['무기를 손질한다',go(f,()=>civic('무기 연마',`금 120으로 ${castName(lead)}의 무력을 1 높입니다.`,120,0,'forged',()=>heroes[lead].force=Math.min(100,heroes[lead].force+1)))],bye);return say('불은 어느 나라 말이든 알아듣지요. 칼을 보여 주시오.')}
    if(f.role==='inn'){menu.push(['따뜻한 밥을 먹는다 · 금 20',meal]);if(k&&towns[k])menu.push(['손님들 이야기를 엿듣는다',go(f,()=>harbourInn(k))]);menu.push(['하룻밤 묵는다',()=>{roamFolk.hush();roam.hour=8;api.heal(999);api.toast('푹 잤습니다. 아침 해가 밝았습니다');api.save()}],bye);return say(`${hello} 말은 안 통해도 배고픈 얼굴은 어디서나 똑같지요.`)}
    if(f.role==='guard'){if(c.lord&&!friendly(c))menu.push(['궁궐이 어디인지 묻는다',()=>say(`큰길을 따라 북쪽 끝까지 가시오. 계단 위에 ${npcNames[c.lord]} 님이 계시오.`)]);menu.push(['시장과 항구를 묻는다',()=>say(`시장은 네거리에서 동쪽이오.${portOf(c)?` 항구는 성 밖 ${way(portOf(c).x-api.me.x,portOf(c).z-api.me.z)}으로 길이 나 있소.`:''}`)],bye);return say(friendly(c)?'벗의 나라에서 오신 분이군요. 편히 다니십시오.':'손님은 환영하오. 다만 칼은 칼집에 두시오.')}
    const gkey=`${dateKey()}:${f.key}`,had=(state.roam.gifts||[]).includes(gkey)
    menu.push(['인사를 나눈다',()=>{if((state.roam.gifts||[]).includes(gkey))return say(pick(f.say));state.roam.gifts=[...(state.roam.gifts||[]).filter(x=>x.startsWith(dateKey()+':')),gkey];state.gold+=30;if(nations[c.key]&&!atWar(c.key)){const v=ready();v.rel[c.key]=Math.min(100,(v.rel[c.key]||0)+1);api.save();return say(`${hello} 먼 데서 온 손님에게는 선물을 드리는 법이지요. (금 +30 · ${c.key} 친교 +1)`)}api.save();say(`${hello} 이건 행운의 동전입니다. (금 +30)`)}],['이 고장 이야기를 듣는다',()=>say(pick(f.say))],['세상 소식을 듣는다',()=>say(news(c))])
    if(f.role==='market')menu.unshift(['맛을 본다 · 금 20',meal]);menu.push(bye);say(`${hello} ${pick(f.say)}`)
    function meal(){if(state.gold<20)return say('금이 모자라시군요. 다음에 꼭 들러 주십시오.');state.gold-=20;api.heal(999);api.save();say('맛있게 드십시오! 이 고장 손맛입니다. (체력 모두 회복)')}
  }
  const way=(x,z)=>['북쪽','북동쪽','동쪽','남동쪽','남쪽','남서쪽','서쪽','북서쪽'][Math.round(((Math.atan2(x,-z)/TAU+1)%1)*8)%8]
  function news(c){
    const v=ready(),me=api.me,w=roamLand.sights.filter(w=>!v.found.includes(w.key)).map(w=>({w,d:Math.hypot(dx(w.x-me.x),w.z-me.z)})).sort((a,b)=>a.d-b.d)[Math.random()*3|0]
    if(w){if(!v.hints.includes(w.w.key))v.hints.push(w.w.key);api.save();return `${w.w.hint}. 여기서 ${way(dx(w.w.x-me.x),w.w.z-me.z)}으로 ${Math.round(w.d/100)/10}km쯤이라오. (세계 지도에 표시했습니다)`}
    return '요즘은 어디를 가나 동쪽에서 온 그대 이야기뿐입니다.'
  }
  // ---------------------------------------------------------------- the sea
  const WIDE=roamLand.WIDE,dx=d=>((d+WIDE/2)%WIDE+WIDE)%WIDE-WIDE/2
  let hull=null,wake=null,path=null,aim=null,sea={v:0,face:0}
  const berth=h=>{const [x,z]=h.to?h.to(-9.4,37):[h.x+Math.cos(h.ry)*-9.4+Math.sin(h.ry)*37,h.z+Math.sin(h.ry)*9.4+Math.cos(h.ry)*37];return {x,z,face:h.ry}}
  function moor(){ // The player's own ship waits wherever it was left, or at the nearest quay.
    if(!hull){const kind=['','junk','junk','junk'][state.voyage?.rank||1]||'junk';hull=ship(kind);api.scene.add(hull);const {skin,shade}=roam.kit;wake=new T.Mesh(skin(8,14,(u,v)=>[(u-.5)*(3+v*9),.02,-10-v*34],(u,v)=>shade(0xffffff,(1-v)*(.25+Math.abs(u-.5)*1.3))),new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));hull.add(wake)}
    const s=state.roam.ship,h=nearPort(260);if(!api.me.ship&&h&&(!s||Math.hypot(s.x-api.me.x,s.z-api.me.z)>300))state.roam.ship=berth(h)
  }
  const afloat=(x,z)=>roamLand.floor(x,z)<-1.05
  function board(h){
    ready();moor();const me=api.me;if(h&&Math.hypot((state.roam.ship?.x??1e9)-me.x,(state.roam.ship?.z??0)-me.z)>90)state.roam.ship=berth(h);const s=state.roam.ship;if(!s)return
    me.ship=true;me.mounted=false;me.x=s.x;me.z=s.z;me.face=s.face;me.v=0;sea.v=0;api.eye.yaw=s.face;api.eye.pitch=.24;api.root().classList.add('sailing');api.banner('돛을 올려라!','지도에서 항구를 고르면 스스로 항해합니다');api.tone(520);api.save()
  }
  function ashore(){
    const me=api.me;let best=null;const h=nearPort(75);if(h&&h.built){const [x,z]=h.to(-15.5,30);best=[x,z,h.ry+Math.PI];state.roam.ship=berth(h)}
    else for(let r=12;r<46&&!best;r+=3)for(let i=0;i<20;i++){const a=me.face+(i%2?1:-1)*i*.16,x=me.x+Math.sin(a)*r,z=me.z+Math.cos(a)*r,g=roamLand.ground(x,z);if(g>.9&&Math.abs(roamLand.ground(x+2,z)-g)<1.6){best=[x,z,a];break}}
    if(!best)return api.toast('뭍이 너무 멉니다. 해안이나 부두에 붙이세요');halt()
    if(!(h&&h.built))state.roam.ship={x:me.x,z:me.z,face:me.face};me.ship=false;me.lift=0;api.root().classList.remove('sailing');api.eye.pitch=.26;api.put(...best);api.save()
  }
  function nearShip(){const s=state.roam.ship,me=api.me;if(me.ship){const h=nearPort(75);if(h)return {text:'부두에 내리기',go:ashore};if(Math.abs(sea.v)<16){for(let i=0;i<12;i++){const a=i/12*TAU;if(roamLand.ground(me.x+Math.sin(a)*32,me.z+Math.cos(a)*32)>.9)return {text:'뭍에 내리기',go:ashore}}}return null}
    return s&&Math.hypot(s.x-me.x,s.z-me.z)<(nearPort(80)?10:46)?{text:'배에 오르기',go:()=>board()}:null}
  function course(h,name){
    const me=api.me,from={lat:roamLand.latOf(me.z),lon:lonIn(roamLand.lonOf(me.x))},b=berth(h),out=[h.x+Math.sin(h.ry)*110,h.z+Math.cos(h.ry)*110],to={lat:roamLand.latOf(out[1]),lon:lonIn(roamLand.lonOf(out[0]))}
    const cap=q=>({lat:clamp(q.lat,-46.8,74.8),lon:q.lon>=-78&&q.lon<=-60&&q.lat<-46?-55:q.lon>=163&&q.lon<=175&&q.lat<-46?158:q.lat>74.8&&(q.lon<-10||q.lon>45)?12:q.lon}),A=cap(from),B=cap(to),open=q=>q.lat>74.8||q.lat<-46.8
    // Past the edge of the chart the ship runs along a parallel, then straight in.
    let p;if(open(from)&&open(to)&&from.lat*to.lat>0)p=[];else p=route.find(A,B,true);if(!p)return false
    const polarWay=(q,edge)=>{if(!open(q))return [];const sea=q.lat>0?76.8:-58.5,out=[{lat:sea,lon:edge}],d=((q.lon-edge+540)%360)-180,n=Math.abs(d)<25?0:Math.ceil(Math.abs(d)/8);for(let i=1;i<=n;i++)out.push({lat:q.lat>0?84.6:-58.5,lon:lonIn(edge+d*i/n)});return out}
    if(open(from)&&open(to)&&from.lat*to.lat>0)p=[...polarWay({...to,lon:to.lon},from.lon),to];else p=[...polarWay(from,A.lon).reverse(),...p,...polarWay(to,B.lon),to]
    path=[...p.slice(0,-1).map(q=>[roamLand.xOf(q.lon),roamLand.zOf(q.lat)]),out];aim={h,name,b};api.toast(`${name} 항구로 자동 항해 · 조작하면 멈춥니다`);return true
  }
  const lonIn=l=>((l+25)%360+360)%360-25
  function halt(){path=null;aim=null}
  function sail(dt,ix,iy,push,fast){
    const me=api.me,s=sea;let want=0,turn=me.face
    if(push>.12){if(path){halt();api.toast('직접 조종합니다')}turn=api.eye.yaw+Math.atan2(-ix,iy);want=iy<-.5&&push>.5?6:fast?40:24*push}
    else if(path){while(path.length>1&&Math.hypot(dx(path[0][0]-me.x),path[0][1]-me.z)<60)path.shift();const q=path[0],l=Math.hypot(dx(q[0]-me.x),q[1]-me.z);turn=Math.atan2(dx(q[0]-me.x),q[1]-me.z);want=40
      if(path.length===1&&l<55){if(aim.h&&!aim.h.built){want=8}else{const h=aim.h;halt();state.roam.ship=berth(h);Object.assign(me,berth(h));s.v=0;api.banner(h.city.name+' 항구',h.city.key&&towns[h.city.key].minor?`지금의 ${towns[h.city.key].now} · 닻을 내렸습니다`:'닻을 내렸습니다');if(h.city.key)arrive(h.city);api.save();return}}}
    // Far from any shore the wind has room to work.
    const off=clamp((128-roamLand.shoreAt(me.x,me.z))/46);if(want>20)want*=1+off*2.1
    // Look ahead and steer round shallows.
    const look=20+s.v*.9,clear=a=>afloat(me.x+Math.sin(a)*14,me.z+Math.cos(a)*14)&&afloat(me.x+Math.sin(a)*look*.6,me.z+Math.cos(a)*look*.6)&&afloat(me.x+Math.sin(a)*look,me.z+Math.cos(a)*look);let bend=0
    if(want&&!clear(turn)){let ok=false;for(let i=1;i<=9&&!ok;i++)for(const e of s.side>0?[1,-1]:[-1,1])if(clear(turn+e*i*.3)){bend=e*i*.3;s.side=e;ok=true;break}want=Math.min(want,ok?16:5)}
    const old=me.face;me.face+=clamp(wrap(turn+bend-me.face),-dt*(1.1-Math.min(.6,s.v/160)),dt*(1.1-Math.min(.6,s.v/160)));s.v+=(want-s.v)*Math.min(1,dt*(want>s.v?.5:.9))
    const nx=me.x+Math.sin(me.face)*s.v*dt,nz=me.z+Math.cos(me.face)*s.v*dt;if(afloat(nx+Math.sin(me.face)*9,nz+Math.cos(me.face)*9)&&afloat(nx,nz)){me.x=nx;me.z=nz}else{s.v*=.2;s.stuck=(s.stuck||0)+dt;if(s.stuck>2.5&&path){s.stuck=0;while(path.length>1&&!afloat(path[0][0],path[0][1]))path.shift();const p=path[0];if(afloat(p[0],p[1])){me.x=p[0];me.z=p[1]}else halt()}}
    const lo=roamLand.xOf(-25);if(me.x<lo||me.x>=lo+WIDE){me.x=lo+((me.x-lo)%WIDE+WIDE)%WIDE;roam3D.settle(me.x,me.z)}
    me.v=s.v;s.lean=lerp(s.lean||0,clamp(wrap(me.face-old)/Math.max(dt,.001)*-.12,-.13,.13),Math.min(1,dt*2));me.y=.35
    state.roam.ship={x:me.x,z:me.z,face:me.face};s.off=off
  }
  function deckAt(){const t=api.clock(),me=api.me,d=hull?.userData;return d?[me.x+Math.sin(me.face)*d.stern,me.y+d.deck+Math.sin(t*.9)*.14,me.z+Math.cos(me.face)*d.stern]:[me.x,me.y+2,me.z]}
  function step(dt){
    const me=api.me,t=api.clock();if(!api)return;moor();const s=state.roam.ship;hull.visible=!!s&&Math.hypot(dx(s.x-me.x),s.z-me.z)<900
    if(s){hull.position.set(s.x,.35+Math.sin(t*.9)*.14,s.z);hull.rotation.set(Math.sin(t*.7)*.018-(me.ship?Math.min(.04,sea.v*.0008):0),s.face,(me.ship?sea.lean||0:0)+Math.sin(t*.8)*.022,'YXZ');wake.material.opacity=me.ship?Math.min(.5,sea.v/60):0}
    for(const [i,f] of flames.entries()){const k=f.userData.k??=f.scale.x;f.scale.set(k,k*(.85+.3*Math.sin(t*9+i*2)),k)}
    for(const g of roam.sites?.values()||[])g.userData.tick?.(t)
    poles(dt,t)
  }
  // ---------------------------------------------------------------- the frozen ends of the earth: floes, penguins, northern lights
  let cold=null
  function polarKit(){
    K??=roam.kit;const {skin,shade,box,rod,at,paint}=K,g=new T.Group(),floes=[],birds=[]
    const berg=(seed,tall)=>K.solidMesh([skin(11,5,(u,v)=>{const a=u*TAU,q=(1-v*(tall?.82:.1))*(1+.5*hash(Math.round(u*11)%11,seed)-.2);return [Math.cos(a)*q*5,-2.4+(tall?9*Math.pow(v,1.4)*(1+.5*hash(Math.round(u*11)%11,seed+3)):3.2*Math.min(1,v*1.6)),Math.sin(a)*q*4]},(u,v)=>shade(0xe4f1f8,v<.3?.72:.94+.12*hash(u*11|0,v*5|0))),...(tall?[]:[at(paint(new T.CylinderGeometry(5.6,5.6,.16,11),0xf4f9fc),0,.78,0,0,0,0,1,1,.8)])])
    for(let i=0;i<(phone?14:26);i++){const m=berg(i,i%3===0);m.visible=false;g.add(m);floes.push(m)}
    const ink=0x1b2028,milk=0xf3f1e8,gold=0xf0b040,egg=(r,x,y,z,sx,sy,sz,c)=>at(paint(new T.SphereGeometry(r,14,11),c,.03),x,y,z,0,0,0,sx,sy,sz)
    for(let i=0;i<(phone?14:26);i++){const b=new T.Group(),body=new T.Group();b.add(body);body.add(K.solidMesh([egg(.27,0,.5,0,1,1.62,.92,ink),egg(.235,0,.47,.075,.92,1.55,.86,milk),egg(.155,0,1,.02,1,1.05,1.05,ink),egg(.05,.13,.95,.07,.7,1.5,.9,gold),egg(.05,-.13,.95,.07,.7,1.5,.9,gold),egg(.018,.075,1.05,.135,1,1,1,0xffffff),egg(.018,-.075,1.05,.135,1,1,1,0xffffff),at(paint(new T.ConeGeometry(.034,.2,8),0x3a2a20),0,.99,.24,1.72)]))
      const wings=[],feet=[];for(const s of [-1,1]){const w=new T.Group();w.add(K.solidMesh([egg(.2,0,-.2,0,.22,1.25,.55,ink)]));w.position.set(s*.27,.75,0);body.add(w);wings.push(w);const f=new T.Group();f.add(K.solidMesh([egg(.08,0,.03,.05,.9,.4,1.4,0x2c2620)]));f.position.set(s*.1,0,0);b.add(f);feet.push(f)}
      const k=i%6===5?.55:.85+hash(i,2)*.3;b.scale.setScalar(k);b.visible=false;g.add(b);birds.push({b,body,wings,feet,k,i,x:0,z:0,face:0,v:0,wait:0})}
    // Curtains of light that hang to the north and sway.
    const cloth=new T.PlaneGeometry(900,190,90,1),mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0},a:{value:0}},vertexShader:'uniform float t;varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=sin(p.x*.012+t*.21)*46.+sin(p.x*.031-t*.33)*16.;p.y+=sin(p.x*.008+t*.12)*22.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'uniform float t,a;varying vec2 u;void main(){float r=.55+.45*sin(u.x*70.+sin(u.x*17.+t*.4)*4.+t*.7);float v=smoothstep(0.,.12,u.y)*pow(1.-u.y,1.7);vec3 c=mix(vec3(.16,.95,.48),vec3(.55,.25,.9),smoothstep(.25,.95,u.y));gl_FragColor=vec4(c*r*v*a*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x),1.);}'}),lightsUp=[]
    for(let i=0;i<3;i++){const m=new T.Mesh(cloth,mat);m.frustumCulled=false;g.add(m);lightsUp.push(m)}
    api.scene.add(g);return {g,floes,birds,mat,lightsUp,cell:'',home:''}
  }
  function poles(dt,t){
    const me=api.me,lat=roamLand.latOf(me.z),icy=lat>66||lat<-56;if(!icy){if(cold)cold.g.visible=false;return}
    cold??=polarKit();cold.g.visible=true;const R=130,ci=Math.round(me.x/R),cj=Math.round(me.z/R),cell=ci+','+cj
    if(cell!==cold.cell){cold.cell=cell;const spots=[];for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const a=ci+i,b=cj+j,x=(a+hash(a,b)*.8)*R,z=(b+hash(b,a+5)*.8)*R;if(hash(a+9,b)<.8&&roamLand.wild(x,z)<-3.5&&!roamLand.harbours.some(h=>Math.hypot(h.x-x,h.z-z)<150))spots.push([Math.hypot(x-me.x,z-me.z),x,z,hash(a,b+3)])}spots.sort((a,b)=>a[0]-b[0]);cold.floes.forEach((m,i)=>{const s=spots[i];m.visible=!!s;if(s){m.position.set(s[1],0,s[2]);m.rotation.y=s[3]*6;m.scale.setScalar(.7+s[3]*1.6)}})}
    cold.floes.forEach((m,i)=>{if(m.visible)m.position.y=Math.sin(t*.6+i)*.12})
    if(lat<0){ // Penguins keep to flocks, waddle about and step aside for the traveller.
      for(const p of cold.birds){const far=Math.hypot(p.x-me.x,p.z-me.z);if(!p.b.visible||far>95){const n=Math.floor(p.i/6),a=me.face+[.5,-.9,2.2,-2.3,3.1][n%5]+hash(n,Math.round(me.x/70))*.5,r=13+n*7+(far<1e8&&far>95?30:0),x=me.x+Math.sin(a)*r+(hash(p.i,1)-.5)*9,z=me.z+Math.cos(a)*r+(hash(p.i,4)-.5)*9,y=roamLand.ground(x,z);if(y<.5||y>60||roamLand.cities.some(c=>Math.abs(c.x-x)<c.half+5&&Math.abs(c.z-z)<c.half+5)){p.b.visible=false;p.x=1e9;continue}Object.assign(p,{x,z,hx:x,hz:z,face:hash(p.i,7)*TAU,wait:hash(p.i,3)*4});p.b.visible=true}
        const near=Math.hypot(p.x-me.x,p.z-me.z);if((p.wait-=dt)<0){p.wait=2+Math.random()*5;p.go=Math.random()<.6;p.turn=Math.hypot(p.x-p.hx,p.z-p.hz)>9?Math.atan2(p.hx-p.x,p.hz-p.z):p.face+(Math.random()-.5)*2.4}
        const shy=near<2.6&&!me.ship;if(shy){p.turn=Math.atan2(p.x-me.x,p.z-me.z);p.go=true}const want=p.go?(shy?1.5:.45):0;p.v+=(want-p.v)*Math.min(1,dt*4);p.face+=wrap((p.turn??p.face)-p.face)*Math.min(1,dt*3)
        const nx=p.x+Math.sin(p.face)*p.v*dt,nz=p.z+Math.cos(p.face)*p.v*dt;if(roamLand.wild(nx,nz)>.5){p.x=nx;p.z=nz}else p.turn=p.face+2
        const w=t*(shy?13:7)+p.i;p.b.position.set(p.x,roamLand.ground(p.x,p.z),p.z);p.b.rotation.y=p.face;const s=Math.min(1,p.v*2.2);p.body.rotation.z=Math.sin(w)*.16*s;p.body.position.y=Math.abs(Math.sin(w))*.03*s;p.feet[0].position.z=Math.sin(w)*.07*s;p.feet[1].position.z=-Math.sin(w)*.07*s;p.wings[0].rotation.z=-.16-(shy?.7:0)-Math.abs(Math.sin(w))*.12;p.wings[1].rotation.z=.16+(shy?.7:0)+Math.abs(Math.sin(w))*.12}
    }else for(const p of cold.birds)p.b.visible=false
    const h=roam.hour,dark=h<5||h>20?1:h<6.2?(6.2-h)/1.2:h>18.8?(h-18.8)/1.2:0;cold.mat.uniforms.t.value=t;cold.mat.uniforms.a.value=dark*.8;cold.lightsUp.forEach((m,i)=>{m.visible=dark>.02;m.position.set(me.x+(i-1)*260,250+i*46,me.z-Math.sign(lat)*(520+i*130));m.rotation.y=(i-1)*.35+(lat<0?Math.PI:0)})
  }
  // ---------------------------------------------------------------- going far in a moment
  async function journey(c,free){
    const me=api.me,far=Math.hypot(dx(c.x-me.x),c.z-me.z),days=Math.max(1,Math.round(far/420)),cost=free?0:Math.min(state.gold,20+Math.round(far/160)),h=portOf(c),v=document.createElement('div');v.className='warVeil';v.innerHTML=`<b>${c.name}</b><span>${days}일의 여정…</span>`;api.root().append(v);api.pause(true);await new Promise(r=>setTimeout(r,500))
    halt();state.gold-=cost;const w=ready();w.days+=days;me.ship=false;api.root().classList.remove('sailing');land(c);await new Promise(r=>setTimeout(r,900));v.remove();api.pause(false);api.banner(h?c.name+' 항구':c.name,c.key?`${townTitle(towns[c.key])} · 특산 ${towns[c.key].goods}`:c.province);if(c.key)arrive(c);api.save()
  }
  // Put the traveller on the quay, or before the gate where there is no sea.
  function land(c){const h=portOf(c);if(h){roam.show('h'+c.i);api.me.mounted=false;api.put(...h.to(-15,24),h.ry+Math.PI);state.roam.ship=berth(h)}else api.put(c.x+2,c.z+c.half+15,Math.PI)}
  function arrive(c){const v=ready();if(Math.abs(towns[c.key].lat-14)>61.5){state.roam.visited=[...new Set([...(state.roam.visited||[]),c.i])];return}if(!v.known.includes(c.key))v.known.push(c.key);v.lat=towns[c.key].lat;v.lon=towns[c.key].lon;state.roam.visited=[...new Set([...(state.roam.visited||[]),c.i])]}
  function toChart(h){const v=ready();v.lat=roamLand.latOf(h.z+Math.cos(h.ry)*70);v.lon=lonIn(roamLand.lonOf(h.x+Math.sin(h.ry)*70));v.mode='sea';api.save();roam.close();openVoyage()}
  // ---------------------------------------------------------------- sights to discover
  function sight(){const me=api.me,v=state.voyage;for(const w of roamLand.sights)if(Math.hypot(w.x-me.x,w.z-me.z)<34&&!me.ship){if(v?.found.includes(w.key))return null;return {text:`${w.name} 살펴보기`,go:()=>{ready();discover(w)}}}return null}
  // ---------------------------------------------------------------- the chart of the world
  let paper=null
  function drawPaper(){
    if(paper)return paper;const W=2160,H=1080,a=document.createElement('canvas');a.width=W/2;a.height=H/2;const g=a.getContext('2d'),d=g.createImageData(a.width,a.height),tone={wei:[190,184,122],shu:[146,166,104],wu:[168,184,112],jungle:[112,152,88],steppe:[202,190,130],desert:[226,196,136],taiga:[196,206,196],ice:[236,241,245]}
    for(let j=0;j<a.height;j++)for(let i=0;i<a.width;i++){const x=roamLand.xOf(i/3-25+1/6),z=roamLand.zOf(90-j/3-1/6),s=roamLand.shoreAt(x,z)-128,m=roamLand.highAt(x,z);let q;if(s<0)q=s>-10?[132,178,192]:[104,152,176];else{const n=roamLand.highAt(x-60,z-60);const mix=[0,0,0];for(let k=0;k<9;k++){const e=tone[roamLand.biome(x+(k%3-1)*210,z+((k/3|0)-1)*210)];for(let o=0;o<3;o++)mix[o]+=e[o]/9}q=mix.map(v=>v*(1-Math.min(.42,m/520))+clamp((m-n)*1.1,-26,26))}d.data.set([...q,255],(j*a.width+i)*4)}
    g.putImageData(d,0,0);const b=document.createElement('canvas');b.width=W;b.height=H;const q=b.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(a,0,0,W,H);q.strokeStyle='#7d5429';q.lineWidth=1.3;q.setLineDash([4,3]);for(const r of roamLand.roads){if(!roamLand.cities[r.a].key&&!roamLand.cities[r.b].key)continue;q.beginPath();r.pts.forEach((p,i)=>i%4===0&&q.lineTo(...at_(p[0],p[1])));q.stroke()}return paper=b
  }
  const at_=(x,z)=>[(lonIn(roamLand.lonOf(x))+25)*6,(90-roamLand.latOf(z))*6]
  function worldMap(){
    const root=api.root();root.querySelector('.roamChart')?.remove();ready();api.pause(true);const src=drawPaper(),e=document.createElement('section'),me=api.me,v=state.voyage;e.className='roamChart worldChart'
    e.innerHTML=`<div class="chartSheet"><canvas></canvas></div><header><b>세계 지도</b><input type="search" placeholder="도시 찾기 · 파리, 비단…" aria-label="도시 찾기">${me.ship?'':'<button class="turn">천하 지도</button>'}<button class="shut">닫기</button><nav></nav><div class="hits" hidden></div></header><div class="zoomers"><button aria-label="확대">＋</button><button aria-label="축소">－</button></div><footer hidden></footer>`;root.append(e)
    const c=e.querySelector('canvas'),g=c.getContext('2d'),foot=e.querySelector('footer'),hits=e.querySelector('.hits'),find=e.querySelector('input'),view={x:0,y:0,s:1},W=src.width,H=src.height;let pick=null,due=0,cw=1,ch=1,dpr=1
    const spots=roamLand.cities.filter(t=>t.key||portOf(t)||['낙양','돈황','성도','장안'].includes(t.name)).map(t=>{const n=t.key?towns[t.key]:towns[t.name],[x,y]=at_(t.x,t.z);return {t,n,x,y,name:n?.minor?n.now:t.lord?t.key:t.name,sub:n?.minor?n.now===t.name?'':t.name:n?.now&&n.now!==t.name?n.now:'',rank:t.lord?0:n&&!n.minor?1:n?2:3}}).sort((a,b)=>a.rank-b.rank)
    const least=()=>Math.max(cw/W,ch/H),soon=()=>{due||=requestAnimationFrame(()=>{due=0;if(e.isConnected)draw()})}
    const hold=()=>{view.s=clamp(view.s,least(),9);view.x=((view.x%W)+W)%W;const h=ch/2/view.s,cap=(e.querySelector('header')?.offsetHeight||0)/view.s;view.y=clamp(view.y,h-cap,H-h+26/view.s)}
    const spotAt=(x,y)=>{let d=x-view.x;if(d>W/2)d-=W;if(d<-W/2)d+=W;return [cw/2+d*view.s,ch/2+(y-view.y)*view.s]}
    const zoom=(k,px=cw/2,py=ch/2)=>{const s=view.s;view.s=clamp(s*k,least(),9);view.x+=(px-cw/2)*(1/s-1/view.s);view.y+=(py-ch/2)*(1/s-1/view.s);hold();soon()}
    const fit=()=>{const r=e.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);cw=e.clientWidth||r.width;ch=e.clientHeight||r.height;c.width=cw*dpr;c.height=ch*dpr;hold();draw()}
    function draw(){
      g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#68989f';g.fillRect(0,0,cw,ch);g.imageSmoothingQuality='high'
      const left=cw/2-view.x*view.s,top=ch/2-view.y*view.s;for(const k of [-1,0,1]){const x=left+k*W*view.s;if(x<cw&&x+W*view.s>0)g.drawImage(src,x,top,W*view.s,H*view.s)}
      g.textAlign='center';const inside=([x,y],m=30)=>x>-m&&x<cw+m&&y>-m&&y<ch+m
      for(const w of roamLand.sights){const ok=v.found.includes(w.key);if(!ok&&!v.hints.includes(w.key))continue;const p=spotAt(...at_(w.x,w.z));if(!inside(p))continue;g.font='900 16px serif';g.lineWidth=3;g.strokeStyle='#fff3d0';g.strokeText(ok?'✦':'?',p[0],p[1]+5);g.fillStyle=ok?'#8a5a10':'#7a2a8a';g.fillText(ok?'✦':'?',p[0],p[1]+5)}
      if(path){g.strokeStyle='#d0301c';g.lineWidth=2.5;g.setLineDash([7,5]);g.beginPath();let last=null;for(const q of [[me.x,me.z],...path]){const [x,y]=spotAt(...at_(...q));if(last!==null&&Math.abs(x-last)>W*view.s/2)g.moveTo(x,y);else g.lineTo(x,y);last=x}g.stroke();g.setLineDash([])}
      const taken=[],seen=[];for(const o of spots){const p=spotAt(o.x,o.y);if(!inside(p))continue;const t=o.t,on=friendly(t)||!t.key&&owned(t.i),war=t.key&&nations[t.key]&&atWar(t.key),R=(o.rank===0?5.5:o.rank===1?4.5:3.4)*(view.s>2.4?1.25:1);g.fillStyle=on?'#1f57b0':war?'#d0301c':o.rank===0?'#8a2a5a':'#6d4a2c';g.beginPath();g.arc(...p,R,0,TAU);g.fill();g.strokeStyle='#fff3d0';g.lineWidth=1.4;g.stroke();if(o===pick){g.strokeStyle='#d0301c';g.lineWidth=3;g.beginPath();g.arc(...p,R+5,0,TAU);g.stroke()}taken.push([p[0],p[1],R+1,R+1]);seen.push([o,p])}
      if(pick)seen.sort((a,b)=>(b[0]===pick)-(a[0]===pick))
      for(const [o,[x,y]] of seen){const size=o.rank===0?14:13,two=view.s>3.2&&o.sub;g.font=`800 ${size}px serif`;const w=g.measureText(o.name).width/2+3,h=two?14:8;for(const [a,b] of [[0,-14-(two?6:0)],[0,16+(two?6:0)],[w+9,0],[-w-9,0]]){const X=x+a,Y=y+b;if(taken.some(q=>Math.abs(q[0]-X)<q[2]+w&&Math.abs(q[1]-Y)<q[3]+h))continue;taken.push([X,Y,w,h]);const put=(s,yy,f)=>{g.font=f;g.lineWidth=3.4;g.strokeStyle='#f6ebc8';g.strokeText(s,X,yy);g.fillStyle='#2b1a0c';g.fillText(s,X,yy)};put(o.name,Y+(two?-1:5),`800 ${size}px serif`);if(two)put(o.sub,Y+12,'600 11.5px serif');break}}
      const p=spotAt(...at_(me.x,me.z));g.fillStyle='#0f63d6';g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(...p,7,0,TAU);g.stroke();g.fill()
    }
    const gaze=(x,y,s)=>{view.x=x;view.y=y;view.s=s;hold();soon()}
    function choose(o){pick=o;soon();if(!o){foot.hidden=true;return}
      const t=o.t,n=o.n,far=Math.hypot(dx(t.x-me.x),t.z-me.z),h=portOf(t),cost=20+Math.round(far/160);foot.hidden=false;foot.innerHTML=`<p><b>${t.lord?t.key+' · ':''}${n?townTitle(n):t.name}</b> ${t.lord?npcNames[t.lord]:''}<small>${(far/1000).toFixed(1)}km · ${n?'특산 '+n.goods+' · ':''}${h?'항구 있음':'육로로 닿는 곳'}</small>${n?.about?`<small class="tale">${n.about}</small>`:''}</p>${me.ship&&h?'<button class="go">자동 항해</button>':''}<button class="jump">먼 길 떠나기 · 금 ${Math.min(state.gold,cost)}</button>`
      foot.querySelector('.jump').onclick=()=>{shut();journey(t)};const a=foot.querySelector('.go');if(a)a.onclick=()=>{shut();if(!course(h,t.name))api.toast('물길이 이어지지 않습니다. 먼 길 떠나기를 이용하세요')}}
    // Drag, pinch, wheel; a press that stays put picks a town.
    const touch=new Map();let gap=0,moved=0
    c.onpointerdown=ev=>{c.setPointerCapture(ev.pointerId);if(ev.isPrimary)touch.clear();touch.set(ev.pointerId,[ev.clientX,ev.clientY]);if(touch.size===1)moved=0;else moved=99;gap=0;find.blur();hits.hidden=true}
    c.onpointermove=ev=>{const p=touch.get(ev.pointerId);if(!p)return;const a=ev.clientX-p[0],b=ev.clientY-p[1];p[0]=ev.clientX;p[1]=ev.clientY;moved+=Math.abs(a)+Math.abs(b);if(touch.size===1){if(moved>7){view.x-=a/view.s;view.y-=b/view.s;hold();soon()}}else if(touch.size===2){const [m,n]=[...touch.values()],l=Math.hypot(m[0]-n[0],m[1]-n[1]),r=c.getBoundingClientRect();view.x-=a/2/view.s;view.y-=b/2/view.s;if(gap)zoom(l/gap,(m[0]+n[0])/2-r.left,(m[1]+n[1])/2-r.top);gap=l}}
    c.onpointercancel=ev=>{touch.delete(ev.pointerId);gap=0}
    c.onpointerup=ev=>{touch.delete(ev.pointerId);gap=0;if(moved>7||touch.size)return;const r=c.getBoundingClientRect(),X=ev.clientX-r.left,Y=ev.clientY-r.top;let best=null,b=30;for(const o of spots){const [x,y]=spotAt(o.x,o.y),d=Math.hypot(x-X,y-Y);if(d<b){b=d;best=o}}choose(best)}
    c.onwheel=ev=>{ev.preventDefault();const r=c.getBoundingClientRect();zoom(Math.exp(-ev.deltaY*.0016),ev.clientX-r.left,ev.clientY-r.top)}
    const [more,less]=e.querySelectorAll('.zoomers button');more.onclick=()=>zoom(1.6);less.onclick=()=>zoom(1/1.6)
    const nav=e.querySelector('nav');for(const [n,x,y,s] of [['지금 여기'],['세계',760,440,0],['유럽',231,254,4],['북유럽',250,179,5],['중앙아시아',560,289,4.2],['시베리아',830,190,2.3],['중동',428,349,4.4],['인도',630,409,4.4],['중국·한국·일본',870,329,3.6],['동남아',800,484,4],['아프리카',250,530,2],['북미',1720,270,2.1],['중남미',1810,590,1.9],['오세아니아',990,704,3],['북극',250,60,2.2],['남극',1100,1000,1.6]]){const b=document.createElement('button');b.textContent=n;b.onclick=()=>x===undefined?gaze(...at_(me.x,me.z),3.4):gaze(x,y,Math.max(s*Math.min(1,Math.max(.62,cw/1000)),0));nav.append(b)}
    find.oninput=()=>{const q=find.value.trim();hits.replaceChildren();hits.hidden=!q;if(!q)return;const l=spots.filter(o=>`${o.name} ${o.sub} ${o.t.name} ${o.n?.goods||''} ${o.t.lord?npcNames[o.t.lord]:''}`.includes(q)).slice(0,8);for(const o of l){const b=document.createElement('button');b.textContent=(o.t.lord?o.t.key+' · ':'')+(o.n?townTitle(o.n):o.t.name)+(o.n?' — '+o.n.goods:'');b.onclick=()=>{hits.hidden=true;find.blur();gaze(o.x,o.y,Math.max(view.s,4));choose(o)};hits.append(b)}if(!l.length)hits.textContent='그런 이름의 도시는 없습니다'}
    find.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter')hits.querySelector('button')?.click()}
    const eyes=new ResizeObserver(fit),shut=()=>{eyes.disconnect();e.remove();api.pause(false)};eyes.observe(e);e.querySelector('.shut').onclick=shut;const turn=e.querySelector('.turn');if(turn)turn.onclick=()=>{shut();roamDeeds.openMap()}
    ;[view.x,view.y]=at_(me.x,me.z);view.s=3;fit()
  }
  // ---------------------------------------------------------------- doors between the old screens and this one
  let fromSea=false
  const leave=()=>{if(fromSea&&state.voyage){fromSea=false;return openVoyage()}showMap()}
  function link(){
    enroll();for(const k of ['fit','towns','reveal','set','follow']){const f=sea3D[k];if(typeof f==='function')try{sea3D[k]=(...a)=>sea3D.opened?f(...a):undefined}catch{}}
    const port=enterPort,open=openVoyage,battle=worldBattle,view=viewScreen,city=enterCity,plan=prepare
    enterPort=function(k){if(roam.open){closePort();return}port(k);const b=document.createElement('button');b.className='sign';b.dataset.sign='walk';b.style.left='19%';b.style.top='41%';b.innerHTML=toolIcon('castle')+'<span>성안 걷기</span>';b.onclick=()=>walkIn(k);$('#port').append(b)}
    // Through the gate on foot, and back to the ship on leaving.
    async function walkIn(k){
      const w=$('#seaWait');w.textContent='성문으로 들어가는 중…';w.hidden=false;try{await roam3D.init()}catch(e){console.error(e)}w.hidden=true;if(portOpen!==k||state.view!=='voyage')return;if(!byKey(k))return toast('이 도시는 거리까지 열려 있지 않습니다.');closePort();closeSea();state.roam??={};fromSea=true;roam.start({land:k})
    }
    openVoyage=function(){return roam.open?Promise.resolve():open()}
    worldBattle=function(...a){if(roam.open)roam.close();return battle(...a)}
    viewScreen=function(id){if(roam.open)return;return view(id)}
    prepare=function(...a){if(roam.open){api.save();roam.close()}return plan(...a)}
    enterCity=function(id){if(roam.open){if(owned(id)){state.seat=id;selected=id;store()}return}return city(id)}
    const lay=layTowns;layTowns=function(){if(sea3D.opened)lay()}
  }
  return {leave,bind(a){api=a;sea.v=0;halt();if(hull){hull=null;wake=null}api.root().classList.toggle('sailing',!!a.me.ship)},end(){cold=null;if(hull){api.scene.remove(hull);hull.traverse(o=>o.geometry?.dispose());hull=null}},
    ship,town,tiled,kin,sites,hall,booth,yard,signs,lights,styles,styleOf,folk,harbourFolk,talk,friendly,portOf,byKey,land,arrive,sail,step,deckAt,nearShip,ashore,board,sight,worldMap,course,halt,link,journey,berth,portKey,get sea(){return sea},get going(){return !!path}}
})()
