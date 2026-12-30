// Ships built plank by plank and dressed in the scanned timber, tile and lacquer of the open country.
// Twenty-four metres from stem to stern, bow toward +z, deck a metre above the water.
const shipwright=(()=>{
  const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),L=24,beam={junk:3.3,galley:3.3,dhow:3.3,longship:2.5,canoe:1.1},cache=new Map()
  function build(kind,hue,{flagship=false,pirate=false,fine=1,sails}={}){
    const {skin,box,rod,at,shade,paint,roof}=roam.kit,K=roamKit,canoe=kind==='canoe',len=canoe?9:L,B=beam[kind],body=[],aloft=[],soft=[],N=n=>Math.max(3,Math.round(n*fine)),wood=pirate?0x4d3a2c:kind==='galley'?0x9a6a3e:kind==='longship'?0x6d4a2c:0x7d5532,dark=shade(wood,.55),gold=pirate?0x6b5a3a:0xb98a3a
    const wide=v=>B*Math.pow(Math.max(0,1-Math.pow(Math.abs(v*2-1),kind==='junk'&&v<.5?5:2.5)),.62),rise=v=>(canoe?.35:1.5)+Math.pow(Math.abs(v*2-1),3)*(canoe?.7:kind==='longship'?3:kind==='junk'?1.9:1.6),z=v=>(v-.5)*len
    const layer=(g,l)=>{g.userData.layer=l;return K.wear(g)},W=g=>layer(g,K.WOOD+K.TRI),Q=g=>layer(g,K.LACQ+K.TRI),P=g=>layer(g,K.PLAIN)
    const tube=(f,r,hex,n=30,s=6,l=K.WOOD)=>skin(s,N(n),(a,v)=>{const p=f(v),q=f(Math.min(1,v+.01)),o=f(Math.max(0,v-.01));let d=[q[0]-o[0],q[1]-o[1],q[2]-o[2]];const m=Math.hypot(...d)||1;d=d.map(k=>k/m);const e=Math.abs(d[1])>.9?[1,0,0]:[0,1,0];let i=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]];const k=Math.hypot(...i);i=i.map(c=>c/k);const j=[d[1]*i[2]-d[2]*i[1],d[2]*i[0]-d[0]*i[2],d[0]*i[1]-d[1]*i[0]],R=typeof r==='function'?r(v):r,x=Math.cos(a*TAU)*R,y=Math.sin(a*TAU)*R;return [p[0]+i[0]*x+j[0]*y,p[1]+i[1]*x+j[1]*y,p[2]+i[2]*x+j[2]*y]},()=>hex,(a,v)=>[v*8,a*.4,l])
    const rope=(a,b,r=.022,sag=0)=>tube(v=>[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v-sag*4*v*(1-v),a[2]+(b[2]-a[2])*v],r,0x8a7650,sag?8:1,4,K.PLAIN)
    // ---- hull: strakes that lap like shingles, painted bands under the rail
    const M=canoe?4:10,edge=[];for(let i=0;i<M;i++)edge.push([i/M,0],[(i+1)/M-.012,1]);const side=[...edge.map(([k,o])=>[-k,o]).reverse(),...edge],hullAt=(k,o,v)=>{const a=k*Math.PI/2,w=wide(v),x=Math.sin(a)*w,e=Math.cos(a),n=o*.045*(canoe?.4:1);return [x+Math.sign(k||1)*n*Math.abs(Math.sin(a)),rise(v)-e*(rise(v)+(canoe?.3:1.25))*Math.pow(w/B+.02,.4)-n*e,z(v)]}
    body.push(skin(side.length-1,N(48),(u,v)=>{const [k,o]=side[Math.round(u*(side.length-1))];return hullAt(k,o,v)},(u,v)=>{const k=Math.abs(side[Math.round(u*(side.length-1))][0]),s=Math.floor(k*M+.02);return k>.89&&!canoe?hue:k>.79&&!canoe?(kind==='junk'?gold:shade(hue,.45)):k<.42?shade(wood,.42):shade(wood,.82+.32*((s*7+Math.floor(v*9)*3)%5)/5)},(u,v)=>{const k=Math.abs(side[Math.round(u*(side.length-1))][0]);return [v*len/1.9,k*3.4/1.9,k>.79&&!canoe?K.LACQ:K.WOOD]}))
    const deck=canoe?.05:1,inner=v=>Math.max(0,wide(v)-.13)
    for(const s of [-1,1]){body.push(skin(2,N(40),(u,v)=>[s*inner(v)*(1-.05*(1-u)),deck+(rise(v)-deck)*u,z(v)],()=>shade(wood,.8),(u,v)=>[v*len/1.9,u*.4,K.WOOD]));body.push(tube(v=>[s*(wide(v*.984+.008)-.03),rise(v)+.05,z(v)],canoe?.05:.12,shade(wood,.62),44,7))
      if(!canoe)for(const k of [.52,.72])body.push(tube(v=>{const p=hullAt(s*k,1,v*.96+.02);return [p[0]+s*.03,p[1],p[2]]},.075,dark,40,6))
      if(!canoe)for(let i=1;i<18;i++){const v=i/18,h=rise(v)-deck;if(wide(v)>.8)body.push(W(box(.1,h,.14,s*(inner(v)-.04),deck+h/2,z(v),shade(wood,.72))))}}
    // ---- deck: boards with a seam between
    const boards=canoe?4:13;for(let b=0;b<boards;b++){const f0=(b/boards-.5)*2,f1=((b+1)/boards-.5)*2;body.push(skin(1,N(26),(u,v)=>{const w=inner(v),x=(u?f1:f0)*w;return [x+(u?-.02:.02),deck,z(v)*.985]},()=>shade(pirate?0x85694c:0xb08d62,.82+.3*((b*5)%7)/7),(u,v)=>[v*len/2+b*.37,(b+u)*.23,K.WOOD]))}
    body.push(skin(1,N(12),(u,v)=>[(u-.5)*2*inner(v),deck-.03,z(v)*.985],()=>0x120c08))
    const planks=(w,h,d,x,y,z_,hex,ry=0)=>W(box(w,h,d,x,y,z_,hex,ry))
    if(!canoe){
      // Keelson, stem, rudder.
      body.push(tube(v=>{const a=v*1.5;return [0,-1+Math.pow(v,2.2)*(rise(1)+1.45),z(1)-1.35+1.55*Math.sin(a)]},.15,dark,14,7),planks(.16,3.3,1.4,0,.35,z(0)-.35,shade(wood,.7)),W(rod(.09,.09,2.6,0,1.9,z(0)-.12,dark,8)))
      // Hatch with its grating, casks, crates, coils of rope and a water butt.
      const load=kind==='junk'?4.6:3.6;for(const s of [-1,1])body.push(planks(.12,.26,1.9,s*.85,deck+.13,load,shade(wood,.7)),planks(1.8,.26,.12,0,deck+.13,load+s*.95,shade(wood,.7)));for(let i=0;i<6;i++)body.push(planks(1.6,.06,.1,0,deck+.22,load-.75+i*.3,shade(wood,.9)),planks(.1,.05,1.75,-.66+i*.265,deck+.24,load,shade(wood,.95)))
      const cask=(x,z_,s=1)=>{body.push(skin(N(14),6,(u,v)=>{const r=(.25+.075*Math.sin(v*Math.PI))*s,a=u*TAU;return [x+Math.cos(a)*r,deck+v*.78*s,z_+Math.sin(a)*r]},u=>shade(0x8a5f38,Math.floor(u*14)%2?1:.84),(u,v)=>[v*.5,u*1.2,K.WOOD]),W(rod(.24*s,.24*s,.02,x,deck+.76*s,z_,0x7a5430,14)));for(const y of [.14,.62])body.push(P(paint(at(new T.TorusGeometry(.285*s,.018,5,16),x,deck+y*s,z_,Math.PI/2),0x2c2a28)))}
      const w=v=>inner(v)-.42;cask(w(.77),6.4);cask(w(.75)-.05,5.7,.92);cask(-w(.62),2.9);for(const [x,z_,s,r] of [[-w(.74)+.1,5.9,.72,.2],[-w(.72)+.15,5.1,.6,.05],[-w(.74)+.1,5.9,.5,.5]].slice(0,2))body.push(planks(s,s,s,x,deck+s/2,z_,0x9a7448,r),planks(s*1.05,.07,s*.12,x,deck+s*.8,z_,dark,r),planks(s*1.05,.07,s*.12,x,deck+s*.2,z_,dark,r))
      for(const [x,z_] of [[w(.55),1.2],[-w(.8),7.4]])for(let i=0;i<4;i++)body.push(P(paint(at(new T.TorusGeometry(.26-i*.018,.035,5,18),x,deck+.04+i*.062,z_,Math.PI/2),shade(0xa88f5e,1-i*.05))))
      // Anchor at the bow.
      body.push(P(rod(.05,.05,1.5,wide(.93)+.18,1.7,z(.93),0x23211f,8)),P(paint(at(new T.TorusGeometry(.42,.05,6,14,Math.PI),wide(.93)+.18,1.35,z(.93),Math.PI,Math.PI/2),0x23211f)))
    }
    // ---- castles and cabins
    const lamp=(x,y,z_)=>{const g=paint(at(new T.SphereGeometry(.2,12,8),x,y,z_,0,0,0,1,1.2,1),pirate?0x8a5a20:0xd8441e);body.push(layer(g,K.GLOW),P(rod(.13,.13,.05,x,y+.24,z_,gold,10)),P(rod(.13,.13,.05,x,y-.24,z_,gold,10)),P(rod(.012,.012,.3,x,y+.4,z_,0x2a211a,4)))}
    if(kind==='junk'){
      const Z=-8.2,wall=pirate?0x4a3426:0x7c2a1c;body.push(planks(4.9,2,4.8,0,deck+1,Z,wall));for(const s of [-1,1]){for(let i=0;i<5;i++)body.push(Q(box(.18,2.1,.18,s*2.47,deck+1.05,Z-2.35+i*1.175,shade(hue,.75))));for(let i=0;i<4;i++)body.push(skin(1,1,(u,v)=>[s*2.465,deck+.75+v*.95,Z-2.2+i*1.175+u*.98],()=>0xcaa878,(u,v)=>[u*.5,v*.5,K.LATT]))}
      for(const x of [-1.62,1.62])body.push(skin(1,1,(u,v)=>[x+(u-.5)*1.3,deck+.75+v*.95,Z+2.41],()=>0xcaa878,(u,v)=>[u*.6,v*.5,K.LATT]));body.push(skin(1,1,(u,v)=>[(u-.5)*1.3,deck+v*1.75,Z+2.42],()=>0x8a4a2a,(u,v)=>[u,1-v,K.DOOR]));for(const x of [-2.4,-.82,.82,2.4])body.push(Q(box(.18,2.1,.18,x,deck+1.05,Z+2.42,shade(hue,.75))))
      body.push(planks(5.5,.16,5.5,0,3.08,Z,shade(wood,.95)),Q(box(5.56,.1,5.56,0,2.96,Z,gold)))
      // Balustrade and an open pavilion for the steersman.
      const rail=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/.55);for(let i=0;i<=n;i++)body.push(Q(box(i%3?.055:.12,i%3?.62:.9,i%3?.055:.12,x0+(x1-x0)*i/n,3.16+(i%3?.31:.45),z0+(z1-z0)*i/n,i%3?shade(hue,.85):shade(hue,.7))));const l=Math.hypot(x1-x0,z1-z0),a=Math.atan2(x1-x0,z1-z0);for(const y of [.34,.72])body.push(Q(box(.09,.08,l,(x0+x1)/2,3.16+y,(z0+z1)/2,y>.5?shade(hue,.8):gold,a)))};rail(-2.6,-10.8,-2.6,-5.6);rail(2.6,-10.8,2.6,-5.6);rail(-2.6,-10.8,2.6,-10.8);rail(-2.6,-5.6,-.8,-5.6);rail(.8,-5.6,2.6,-5.6)
      for(const x of [-1.75,1.75])for(const q of [-10,-7.3])body.push(Q(rod(.1,.12,2.35,x,4.3,q,shade(hue,.8),10)));body.push(Q(box(3.9,.18,.16,0,5.4,-10,gold)),Q(box(3.9,.18,.16,0,5.4,-7.3,gold)));roof(body,0,5.45,-8.65,5,4.4,1.25,pirate?0x3a3633:0x3d4a4c);lamp(-2.3,5.0,-10.9);lamp(2.3,5.0,-10.9);lamp(0,4.9,-7.2)
      // Great eyes that find the way, and shields along the rail.
      for(const s of [-1,1]){const x=wide(.9)+.10;body.push(P(paint(at(new T.SphereGeometry(.36,18,12),s*x*.99,1.75,z(.9),0,-s*.62,0,.3,1,1),0xe9dfc6)),P(paint(at(new T.SphereGeometry(.19,14,10),s*(x+.075),1.75,z(.9)+.055,0,-s*.62,0,.3,1,1),0x15100c)))}
    }else if(kind==='galley'){
      const Z=-8.6;body.push(planks(3.7,1.7,3.4,0,deck+.85,Z,0xcdb791));for(const s of [-1,1])for(let i=0;i<4;i++)body.push(layer(rod(.13,.15,1.8,s*1.75,deck+.9,Z-1.5+i*1,0xe6dcc6,12),K.PLASTER+K.TRI));roof(body,0,deck+1.75,Z,4.3,4.2,.9,0x9a4a30);for(const s of [-1,1])for(let i=0;i<13;i++){const g=W(at(box(4.6,.075,.09,0,0,0,0xa88455),s*(B+1.55),.32,-6.6+i*1.08,0,s*-.12,-s*.36)),b=W(at(box(1,.05,.3,0,0,0,0xb8946a),s*(B+3.4),-.4,-6.6+i*1.08+.22,0,s*-.12,-s*.36));body.push(g,b)}
      body.push(P(paint(at(new T.ConeGeometry(.42,3,10),0,.05,L/2+.7,Math.PI/2),0xa8792e)));lamp(0,3.7,-10.9)
    }else if(kind==='dhow'){for(const s of [-1,1])for(let i=0;i<4;i++)body.push(W(rod(.06,.06,1.9,s*1.7,deck+.95,-10+i*1.1,dark,7)));body.push(skin(8,6,(u,v)=>[(u-.5)*3.9,deck+1.9+.35*Math.sin(u*Math.PI)-.06*Math.sin(v*TAU*2),-10.2+v*3.7],(u)=>Math.floor(u*8)%2?0xe5d8ba:hue),planks(3.4,.3,.3,0,deck+.15,-6.6,dark));lamp(0,3.3,-10.4)}
    else if(kind==='longship'){for(const s of [-1,1])for(let i=0;i<11;i++){const v=.17+i*.066,x=s*(wide(v)+.13),c=[hue,0xc79a3a,0x2f5a86,0xd9ccb0][i%4];body.push(W(at(rod(.46,.46,.07,0,0,0,c,20),x,rise(v)-.05,z(v),0,0,Math.PI/2)),P(paint(at(new T.SphereGeometry(.13,10,6),x+s*.04,rise(v)-.05,z(v),0,0,0,.6,1,1),0x8f9498)),P(paint(at(new T.TorusGeometry(.46,.03,5,20),x+s*.02,rise(v)-.05,z(v),0,Math.PI/2),0x3a2c1e)));if(i%2)body.push(W(at(box(4.2,.07,.09,0,0,0,0xa88455),s*(B+1.6),.45,z(v)+.3,0,0,-s*.32)))}
      // The beast at the prow.
      body.push(tube(v=>{const a=v*2.6;return [0,3.6+Math.sin(a*.9)*1.7,z(1)-.1+.9*Math.sin(a*1.25)]},v=>.24*(1-.45*v),shade(wood,.8),18,9),W(paint(at(new T.SphereGeometry(.34,14,10),0,4.95,z(1)+.35,0,0,0,.75,.75,1.7),shade(wood,.9))),P(paint(at(new T.SphereGeometry(.07,8,6),.2,5.1,z(1)+.5),gold)),P(paint(at(new T.SphereGeometry(.07,8,6),-.2,5.1,z(1)+.5),gold)))}
    else body.push(planks(1.6,.07,.3,0,.36,-1.8,wood),planks(1.8,.07,.3,0,.36,1.1,wood),W(at(rod(.035,.035,2.8,0,0,0,0xa88455,6),.9,.5,.2,.9,0,.4)))
    // ---- masts, yards, sails and lines
    const cloth=sails??(pirate?0x4e2f26:flagship?0xa3301f:kind==='junk'?0xb98253:0xe2d6b8)
    const mast=(z_,h,r=.22,tilt=0)=>{body.push(W(at(rod(r*.55,r,h+1.2,0,0,0,0x5a3f27,N(14)),0,deck+h/2-.4,z_,tilt)));for(const y of [.12,.3,.55])body.push(P(at(rod(r*1.02,r*1.05,.12,0,0,0,0x2c2a28,N(14)),0,deck+h*y,z_+Math.tan(tilt)*(h*y-h/2),tilt)));aloft.push(P(paint(at(new T.SphereGeometry(.2,10,8),0,deck+h+.35,z_+Math.tan(tilt)*h/2),gold)))}
    const lines=(z_,h)=>{if(canoe||fine<.6)return;for(const s of [-1,1])for(const o of [-1.5,-.7,.7,1.5]){const v=clamp((z_+o)/L+.5,.06,.94);aloft.push(rope([0,deck+h*.93,z_],[s*(wide(v)-.05),rise(v)+.1,z(v)],.024))}for(const s of [-1,1])for(let i=1;i<8;i++){const k=i/9,a=t=>{const v=clamp((z_+t)/L+.5,.06,.94),y0=rise(v),x0=s*(wide(v)-.05);return [x0*(1-k),y0+(deck+h*.93-y0)*k,z(v)*(1-k)+z_*k]};aloft.push(rope(a(.7),a(1.5),.014))}}
    const flag=(y,z_,l=3)=>soft.push(P(skin(14,3,(u,v)=>[u*l*.12+.16*Math.sin(u*7)*u,y+(v-.5)*.75*(1-u*.65)-.25*u,z_-u*l],()=>pirate?0x1a1614:hue)))
    if(kind==='junk')for(const [z_,h,w,s] of [[1.5,13,8.2,.34],[8,9.4,5.8,.34]]){
      mast(z_,h,z_>5?.17:.23);lines(z_,h);const n=9,y0=deck+h*.14,H=h*.8,W0=v=>w*(1-.32*v*v)*(1+.03*Math.sin(v*9)),X=(u,v)=>(u-s)*W0(v),Y=(u,v)=>y0+v*H+.09*H*(u-s)*(.35+v),D=(u,v)=>.38+.95*Math.sin(clamp(u)*Math.PI)*(1-.4*v)+.13*Math.sin((v*n%1)*Math.PI)
      soft.push(P(skin(N(18),N(n*5),(u,v)=>[X(u,v)+(u>.98?-.16*Math.sin((v*n%1)*Math.PI):0),Y(u,v),z_+D(u,v)],(u,v)=>{const q=v*n%1,k=Math.floor(u*6);return shade(cloth,(q<.07||q>.93?.74:1)*(.9+.14*((k*5+Math.floor(v*n)*3)%4)/3)*(pirate&&(k*7+Math.floor(v*n)*5)%11===0?1.55:1))})))
      for(let i=0;i<=n;i++){const v=i/n;aloft.push(tube(u=>[X(u*1.03-.015,v),Y(u,v),z_+D(u,v)+.05],i===0||i===n?.085:.045,i===0||i===n?0x4a321e:0x9a7a48,10,5))}
      for(let i=1;i<n;i++)aloft.push(rope([X(1,i/n),Y(1,i/n),z_+.4],[.6,2.4,z_-3.6],.014,.25));flag(deck+h+.1,z_)
      if(flagship&&z_<5||pirate&&z_<5)soft.sign=[X(.56,.5),Y(.56,.5),z_+D(.56,.5)+.1,pirate?'賊':'漢']
    }
    else if(kind==='galley'||kind==='longship'){const g=kind==='galley',h=g?12:10.5,w=g?9.4:8.2,H=g?6.8:5.8,y0=g?3.9:3.3,z_=g?1:0;mast(z_,h);lines(z_,h);aloft.push(tube(v=>[(v-.5)*(w+.8),y0+H+.15-.25*Math.pow(v*2-1,2),z_+.35],.12,0x5a3f27,10,7));soft.push(P(skin(N(24),N(18),(u,v)=>[(u-.5)*w*(1-.06*Math.sin(v*Math.PI)),y0+v*H+(1-v)*.5*Math.sin(u*Math.PI),z_+.45+1.75*Math.sin(u*Math.PI)*Math.sin(Math.min(1,v*1.05)*Math.PI*.96+.08)],(u,v)=>shade(Math.floor(u*8)%2?cloth:shade(hue,.95),.9+.12*(Math.floor(v*6)%2)))));for(const s of [-1,1])aloft.push(rope([s*w*.5,y0,z_+.5],[s*2.6,1.9,z_-6],.022,.2),rope([s*w*.5,y0+H,z_+.4],[s*2.4,1.9,z_-7],.018,.3));flag(deck+h+.1,z_)}
    else if(kind==='dhow')for(const [z_,h,w] of [[3,12,10.5],[-6,9,7.4]]){mast(z_,h,.2,.1);const X=(u,v)=>(u-.45)*w*(1-v)+v*w*.22,Y=(u,v)=>2.3+v*h*(.5+.46*u)+u*.9,D=(u,v)=>.45+1.5*Math.sin(u*Math.PI)*Math.sin((v*.9+.1)*Math.PI)*.8;soft.push(P(skin(N(20),N(16),(u,v)=>[X(u,v),Y(u,v),z_+D(u,v)],(u,v)=>shade(cloth,.88+.14*(Math.floor(u*7)%2)))));aloft.push(tube(v=>{const a=[X(0,0),Y(0,0),z_+.4],b=[X(1,1)+.3,Y(1,1)+.4,z_+.4];return [a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v+.3*Math.sin(v*Math.PI),a[2]]},v=>.11-.06*Math.abs(v-.4),0x7a5a36,14,6),rope([X(1,0),Y(1,0),z_+.5],[1.8,1.8,z_-5],.022,.2));flag(deck+h,z_,2.2)}
    const merge=l=>T.mergeGeometries(l.map(g=>K.wear(g)));return {hull:merge(body),rig:merge(aloft.length?aloft:[W(rod(.01,.01,.01,0,0,0,wood,4))]),sail:soft.length?merge(soft):null,sign:soft.sign}
  }
  const get=(kind,hue,o={})=>{const key=[kind,hue,o.flagship?1:0,o.pirate?1:0,o.fine||1,o.sails].join();if(!cache.has(key))cache.set(key,build(kind,hue,o));return cache.get(key)}
  const signs=new Map(),sign=(text,dark)=>{if(!signs.has(text)){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.font='900 200px serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle=dark?'#c9bda6':'#ffe2a0';q.fillText(text,128,140);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;signs.set(text,new T.MeshStandardMaterial({map:t,transparent:true,roughness:.9,side:T.DoubleSide,depthWrite:false}))}return signs.get(text)}
  let plain
  // A finished ship. `material` lets a scene give its own; the sails and lines can be struck.
  function ship(kind,hue,o={}){
    plain??=roamKit.dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,envMapIntensity:.6}));const s=get(kind,hue,o),m=o.material||plain,g=new T.Group(),add=(q,p=g)=>{const e=new T.Mesh(q,m);e.castShadow=e.receiveShadow=true;p.add(e);return e},up=new T.Group();add(s.hull);add(s.rig,up);if(s.sail)add(s.sail,up)
    if(s.sign){const [x,y,z,t]=s.sign,e=new T.Mesh(new T.PlaneGeometry(4.2,4.2),sign(t,o.pirate));e.position.set(x,y,z);up.add(e)}g.add(up);g.userData={up,kind};return g
  }
  // Many ships of one build in two draws, sails dyed for their owner; `raw` for a scene that writes its own gamma.
  function squadron(scene,cap,raw){
    const s=get('junk',0x8c2f22,{fine:.35,sails:0xf4efe2}),mat=roamKit.dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,envMapIntensity:.6})),dress=mat.onBeforeCompile;mat.customProgramCacheKey=()=>'squadron'+raw;mat.onBeforeCompile=q=>{dress(q);if(raw)q.fragmentShader=q.fragmentShader.replace(/#include <(colorspace|encodings)_fragment>/,'gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1./2.2));')}
    const parts=[s.hull,s.rig,s.sail].map(g=>{const m=new T.InstancedMesh(g.clone(),mat,cap);m.count=0;m.frustumCulled=false;scene.add(m);return m}),M=new T.Matrix4(),Q=new T.Quaternion(),Y=new T.Vector3(0,1,0),P=new T.Vector3(),S=new T.Vector3(),white=new T.Color(1,1,1);for(const m of parts)m.setColorAt(0,white);let n=0
    return {begin(){n=0},put(x,y,z,yaw,scale,color){if(n>=cap)return;M.compose(P.set(x,y,z),Q.setFromAxisAngle(Y,yaw),S.setScalar(scale));parts.forEach((m,i)=>{m.setMatrixAt(n,M);m.setColorAt(n,i===2&&color?color:white)});n++},end(){for(const m of parts){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}}}
  }
  const ready=()=>{if(!roamKit.uniforms.uGrain.value)roamKit.uniforms.uGrain.value=sea3D.inner.noise||grainy();return roamKit.load()}
  // A small cloud of noise, for when the sea has not been opened yet.
  function grainy(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,128,128);for(let i=0;i<1500;i++){const s=2+Math.random()*14,x=Math.random()*128,y=Math.random()*128,v=()=>Math.random()*255|0;g.fillStyle=`rgba(${v()},${v()},${v()},.12)`;for(const a of [0,-128])for(const b of [0,-128])g.fillRect(x+a,y+b,s,s)}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
  return {ship,squadron,ready,beam,get cache(){return cache}}
})()
