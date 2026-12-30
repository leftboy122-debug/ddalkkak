// Cities of five ranks: streets, wards and what stands in them. Metres from the middle of town, south is +z.
const roamTown=(()=>{
  const {hash,lerp,clamp}=roamLand,Q=Math.PI/2,phone=matchMedia('(pointer:coarse)').matches
  // Ground each thing covers, eaves left out: across, deep.
  const SIZE={houseA:[7.9,6.2],houseB:[8.5,6.4],houseC:[7.5,6],farm:[7.8,6.4],loft:[9.9,7.6],wing:[13.2,7.6],belfry:[9.9,9.9],pagoda:[10.8,11.6],kiosk:[5.3,5.6],silo:[4.1,4.3],stable:[10.6,5.2],stage:[10,8],standA:[4.1,2.5],standB:[4.1,2.5],standC:[4.1,2.5],censer:[1.7,1.3],lion:[1.3,1.8],target:[1.4,.8],dummy:[1,1],rack:[2.7,.9],washing:[3.2,.5],hay:[2.4,2.4],crops:[5.8,4.4],planter:[1.4,1.4],table:[1.5,2.1],rockery:[2.7,2.3],well:[2.4,2.4],cart:[2.6,3.4],barrels:[1.8,1.6],lantern:[.8,.8]}
  const SHOPS=['찻집','비단전','의원','책방','쌀집','객잔','전당포','국숫집','주루','약방','옹기점','향전','먹과 붓','신발전','반찬전','포목점','과자점','등롱집']
  const WIDE=[,3.6,3.8,4.6,5.4,6.5],LANE=[,3.3,3.5,4.2,4.8,5.5]
  // Where streets and wards fall for a town of this size.
  function plan(c){
    const t=c.tier,S=c.half,A=WIDE[t],B=LANE[t],I=S-6.6,sh=t>3?2.5:2.3,n=S<42?1:S<65?2:3
    const cut=a=>{const w=(I-a-1-(n-1)*2*sh)/n;return Array.from({length:n},(_,i)=>{const s=a+1+i*(w+2*sh);return [s,s+w]})},X=cut(A),Z=cut(B)
    return {t,S,A,B,I,sh,n,X,Z,bw:X[0][1]-X[0][0],bh:Z[0][1]-Z[0][0],vs:X.slice(1).map(q=>q[0]-sh),hs:Z.slice(1).map(q=>q[0]-sh)}
  }
  function build(c,tools){
    const {K,p,blocks,board,yd,st,paint,box,rod,at}=tools,P=plan(c),{t,S,A,B,I,sh,n,X,Z}=P,r=k=>hash(c.i*31+k,k*7),taken=[],cast=[],trees=[],pools=[],posts={},civic=[],fires=[]
    let seed=100;const rnd=()=>r(seed++),pick=l=>l[Math.floor(rnd()*l.length)]
    const solid=(x,z,w,d)=>blocks.push([x-w/2,z-d/2,x+w/2,z+d/2]),take=(x0,z0,x1,z1)=>taken.push([x0,z0,x1,z1])
    const free=(x0,z0,x1,z1)=>!taken.some(q=>x0<q[2]&&x1>q[0]&&z0<q[3]&&z1>q[1])
    const place=(kind,x,z,ry=0,o={})=>{const s=o.s||1,q=SIZE[kind],turn=Math.abs(Math.sin(ry))>.5,w=(turn?q[1]:q[0])*s,d=(turn?q[0]:q[1])*s,g=o.gap??.25
      if(!o.force&&(!free(x-w/2-g,z-d/2-g,x+w/2+g,z+d/2+g)||Math.abs(x)+w/2>S-2.6||Math.abs(z)+d/2>S-2.6))return false
      K.put(kind,x,o.y||0,z,ry,s,s*(o.tall||1),s,o.tint);if(!o.soft)solid(x,z,w-.1,d-.1);take(x-w/2,z-d/2,x+w/2,z+d/2);return true}
    const tree=(x,z,kind,s=.8,round=.35)=>{trees.push([x,-.08,z,kind,s,rnd()>.5?1:-1]);solid(x,z,round*2,round*2);take(x-.5,z-.5,x+.5,z+.5)}
    const say=(x,z,o)=>cast.push({spot:[x,z],...o})
    const flat=(x0,z0,x1,z1,y=.045,hex=0xa39c8c,layer=roamKit.PAVE)=>{const g=new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-Q);g.translate((x0+x1)/2,y,(z0+z1)/2);p.push(roamKit.wear(paint(g,hex),layer+roamKit.TRI))}
    const house=()=>({kind:t===1?(rnd()<.62?'farm':pick(['houseA','houseC'])):t===2&&rnd()<.25?'farm':pick(['houseA','houseB','houseC']),tint:pick([[1,1,1],[.92,.90,.86],[1.05,1.0,.93],[.86,.90,.95],[1.02,.95,.88]]),s:.96+rnd()*.06})
    // ---- the magistracy, or the palace, closes the avenue to the north
    const crown=t===5&&n===3,big=t>2,hw=big?16:13,hd=big?9.5:8,last=Z.at(-1),hz=n===1?-S*.55:crown?-(Z[1][0]+10.6):-(last[0]+(n===2?5.4:7.4)+hd/2),hl=roamAbroad.hall(yd,0,hz,0,st,hw,hd,true);K.put(big?'hallGrand':'hall',0,0,hz);fires.push(...hl.fires)
    const top=hz+hd/2+2.2,zone=crown?[-X[0][1],-I,X[0][1],-Z[1][0]]:[-hw/2-(t>2?11:3.4),hz-hd/2-1.8,hw/2+(t>2?11:3.4),hz+hd/2+(n===1?6:7)];take(...zone)
    board.push({text:c.key?(c.lord?c.key+' 궁궐':c.name+' 회관'):crown?'태극전':t>3?c.name+' 주부':c.name+' 관아',x:0,y:6.12,z:hz+hd/2+.62,w:3.4})
    // ---- streets are kept clear
    take(-A-.7,-S,A+.7,S);take(-S,-B-.7,S,B+.7);for(const s of [-1,1]){for(const v of P.vs)take(s*v-sh,-S,s*v+sh,S);for(const h of P.hs)take(-S,s*h-sh,S,s*h+sh);take(s*(I+S)/2-(S-I)/2,-S,s*(I+S)/2+(S-I)/2,S);take(-S,s*(I+S)/2-(S-I)/2,S,s*(I+S)/2+(S-I)/2)}
    {const pale=t===1?0x7d7058:0x8a8374;flat(-A,top,A,S+5,.045,pale);flat(-A,-S-7,A,crown?-I:Math.min(hz-hd/2-1.8,-S+1),.045,pale)
      for(const s of [-1,1]){flat(Math.min(s*A,s*(S+8)),-B+.1,Math.max(s*A,s*(S+8)),B-.1,.05,pale)
        if(t>1){for(const v of P.vs)flat(s*v-sh+.2,-I-1,s*v+sh-.2,I+1,.036,0x787060);for(const h of P.hs)flat(-I-1,s*h-sh+.2,I+1,s*h+sh-.2,.040,0x787060)}
        if(t>2){const e=I+1.9;flat(s*e-1.9,-e,s*e+1.9,e,.030,0x716959);flat(-e,s*e-1.9,e,s*e+1.9,.032,0x716959)}}
      flat(-hw/2-4.5,hz+hd/2+1.4,hw/2+4.5,crown?-Z[1][0]:hz+hd/2+6.8,.055,0x918a7a);if(t>2)flat(-A-3,-B-3,A+3,B+3,.056,0x958e7e)
      for(const s of [-1,1])for(const [a,b] of [[Math.max(top,crown?-Z[1][0]:-99),-B-.1],[B+.1,S-2.6]]){const m=Math.max(1,Math.round((b-a)/2.4));for(let i=0;i<m;i++)p.push(box(.24,.20,(b-a)/m-.04,s*(A+.1),.03,a+(i+.5)*(b-a)/m,0x9c978a))}}
    // ---- four trades every town has, on the corners of the crossing
    for(const [kind,sx,sz,text] of [['inn',-1,1,'주막'],['smith',1,1,'대장간'],['shop',-1,-1,'상점'],c.key?['trade',1,-1,'교역소']:['camp',1,-1,'병영']]){const x=sx*(A+8),z=sz*(B+5.6),ry=sz>0?Math.PI:0;posts[kind]=roamAbroad.booth(yd,x,z,ry,st,kind,true);K.put(big?'boothGrand':'booth',x,0,z,ry);board.push({text,x,y:3.42,z:z+(ry?-1:1)*4.35,ry});take(x-4.9,z-4,x+4.9,z+4)}
    // ---- wards
    const cells=[],clips=[];for(const sx of [-1,1])for(const sz of [1,-1])for(let i=0;i<n;i++)for(let j=0;j<n;j++){const [a,b]=X[i],[e,f]=Z[j],x0=sx>0?a:-b,x1=sx>0?b:-a,z0=sz>0?e:-f,z1=sz>0?f:-e;const hit=x0<zone[2]&&x1>zone[0]&&z0<zone[3]&&z1>zone[1]&&(crown||j===n-1&&n>1);if(hit){const a=sx>0?zone[2]+.4:x0,b=sx>0?x1:zone[0]-.4;if(b-a>7)clips.push({x0:a,x1:b,z0,z1,sx,sz,i:9,j:9,w:b-a,d:z1-z0,x:(a+b)/2,z:(z0+z1)/2});continue}cells.push({x0,x1,z0,z1,sx,sz,i,j,w:x1-x0,d:z1-z0,x:(x0+x1)/2,z:(z0+z1)/2})}
    // A ward seen from its street: u across, v towards the street.
    const face=q=>{const ry=q.i===0&&q.j>0?(q.sx>0?-Q:Q):q.sz>0?Math.PI:0,turn=Math.abs(Math.sin(ry))>.5,c_=Math.round(Math.cos(ry)),s_=Math.round(Math.sin(ry));return {ry,W:turn?q.d:q.w,D:turn?q.w:q.d,to:(u,v)=>[q.x+u*c_+v*s_,q.z-u*s_+v*c_]}}
    const fenced=(f,kind='fence',inset=.3,mouth=3)=>{const w=f.W/2-inset,d=f.D/2-inset,run=(u0,v0,u1,v1,turn)=>{const L=Math.hypot(u1-u0,v1-v0);if(L<.6)return;const m=Math.max(1,Math.round(L/3));for(let i=0;i<m;i++){const [x,z]=f.to(lerp(u0,u1,(i+.5)/m),lerp(v0,v1,(i+.5)/m));K.put(kind,x,0,z,f.ry+turn,L/m/3,1,1)}const [x,z]=f.to((u0+u1)/2,(v0+v1)/2),q=Math.abs(Math.sin(f.ry+turn))>.5;solid(x,z,q?.4:L,q?L:.4)}
      run(-w,-d,w,-d,Math.PI);run(-w,-d,-w,d,-Q);run(w,-d,w,d,Q);run(-w,d,-mouth/2,d,0);run(mouth/2,d,w,d,0)
      if(mouth===3){const [x,z]=f.to(0,d);K.put('door',x,0,z,f.ry);for(const s of [-1,1]){const [a,b]=f.to(s*1.29,d);solid(a,b,.6,.6)}}return d}
    const put=(f,kind,u,v,turn=0,o)=>{const [x,z]=f.to(u,v);return place(kind,x,z,f.ry+turn,{force:true,...o})},sign=(f,text,u,v,y=2.95,w=2.2,turn=0)=>{const [x,z]=f.to(u,v);board.push({text,x,y,z,ry:f.ry+turn,w})},man=(f,u,v,turn,o)=>{const [x,z]=f.to(u,v);say(x,z,{look:f.ry+turn,...o})},grow=(f,u,v,k,s)=>{const [x,z]=f.to(u,v);tree(x,z,k,s)},ground=(f,hex,layer)=>{const [a,b]=f.to(-f.W/2+.2,-f.D/2+.2),[e,g]=f.to(f.W/2-.2,f.D/2-.2);flat(Math.min(a,e),Math.min(b,g),Math.max(a,e),Math.max(b,g),.028,hex,layer)}
    const serve=(f,kind,label,who,u,v,turn=0)=>{const [x,z]=f.to(u,v);civic.push({kind,label,who,spot:[x,z],look:f.ry+turn})}
    const WORK={
      market(q,f){ground(f,0x8c8472);const rows=Math.max(2,Math.floor(f.D/7.2)),cols=Math.max(2,Math.floor((f.W-1)/4.6));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i-(cols-1)/2)*4.6,v=(j-(rows-1)/2)*(f.D/rows),k=['standA','standB','standC'][(i+j*2+c.i)%3],back=j%2?Math.PI:0;if(rnd()<.06)continue;put(f,k,u,v,back);man(f,u,v+(back?1.5:-1.5),back,{who:pick([200,208,209,202]),talk:rnd()<.5});if(rnd()<.55)man(f,u+rnd()-.5,v+(back?-2.1:2.1),back+Math.PI,{who:pick([203,204,205,206]),talk:rnd()<.5,prop:rnd()<.4?'basket':0})}sign(f,'저잣거리',0,f.D/2-.2,4.2,3.2);for(const s of [-1,1]){const [x,z]=f.to(s*1.8,f.D/2-.2);p.push(rod(.10,.13,5,x,2.4,z,0x5a2a1c,8));solid(x,z,.4,.4)}},
      shrine(q,f){const d=fenced(f);ground(f,0x807a69);put(f,'wing',0,-d+4.6,0,{s:Math.min(1,(f.W-2)/13.6),tint:[.9,1,.95]});put(f,'censer',0,1.4);for(const s of [-1,1]){put(f,'lion',s*2.6,d-2);grow(f,s*(f.W/2-2.6),d-3.2,s>0?2:0,.85);put(f,'lantern',s*2.4,-d+10.2)}man(f,-.9,3,Math.PI,{who:203,bow:1});man(f,.9,3.1,Math.PI,{who:206,bow:1});serve(f,'temple','사당지기',19,2.2,1.4);sign(f,'사당',0,-d+8.05,3.7,2)},
      temple(q,f){const d=fenced(f);ground(f,0x87806e);put(f,'pagoda',0,-d+6.6);put(f,'censer',0,d-4);for(const s of [-1,1]){grow(f,s*(f.W/2-1.8),d-2.6,2,1);grow(f,s*(f.W/2-1.7),-d+2,2,1.15);put(f,'lantern',s*2.6,d-2.4);man(f,s*1.1,d-2.6,Math.PI,{who:s>0?205:203,bow:1})}serve(f,'temple','주지 스님',19,2.1,d-4.6);sign(f,'사찰',0,d+.24,2.12,1.15)},
      garden(q,f){const w=f.W/2-1.6,d=f.D/2-1.4,len=Math.min(8,f.D-9.4),kz=-d+4.6,b0=kz+3,b1=b0+len;ground(f,0x4d5732,roamKit.ADOBE);const pd=[-d+.8,b1-.4],[wx,wz]=f.to(0,(pd[0]+pd[1])/2),pw=w*2-1.6,turn=Math.abs(Math.sin(f.ry))>.5,L=pd[1]-pd[0];pools.push([wx,wz,turn?L:pw,turn?pw:L])
        for(const [u,v,a,b] of [[0,pd[0],pw+.9,.5],[-pw/2,(pd[0]+pd[1])/2,.5,L],[pw/2,(pd[0]+pd[1])/2,.5,L],[-(pw/4+.75),pd[1],pw/2-1.5,.5],[pw/4+.75,pd[1],pw/2-1.5,.5]]){const [x,z]=f.to(u,v);p.push(roamKit.wear(box(turn?b:a,.62,turn?a:b,x,.12,z,0xa8a294),roamKit.RUBBLE+roamKit.TRI))}
        const isle=(u,v,a,b,y)=>{const [x,z]=f.to(u,v);yd.decks.push({x,z,c:1,s:0,w:turn?b:a,l:turn?a:b,y})},wet=(u0,v0,u1,v1)=>{const [a,b]=f.to(u0,v0),[e,g]=f.to(u1,v1);blocks.push([Math.min(a,e),Math.min(b,g),Math.max(a,e),Math.max(b,g)])}
        {const [x,z]=f.to(0,kz);p.push(roamKit.wear(box(6.6,.7,6.6,x,.05,z,0xa39c8c),roamKit.PAVE+roamKit.TRI));K.put('kiosk',x,.38,z,f.ry);isle(0,kz,6.6,6.6,.4);isle(0,kz,5.3,5.3,.88)}
        {const [x,z]=f.to(0,(b0+b1)/2);K.put('bridge',x,.05,z,f.ry,1,1,len/8);for(let i=0;i<8;i++){const k=(i+.5)/8;isle(0,lerp(b0,b1,k),2.5,len/8+.02,1.15*Math.sin(Math.PI*k)**.9+.1)}}
        const h=pw/2+.2;wet(-h,pd[0]-.2,-3.3,b0+.2);wet(3.3,pd[0]-.2,h,b0+.2);wet(-3.3,pd[0]-.2,3.3,kz-3.3);wet(-h,b0+.2,-1.22,pd[1]+.2);wet(1.22,b0+.2,h,pd[1]+.2)
        for(const s of [-1,1]){grow(f,s*(f.W/2-.7),-d*.55,3,.95);grow(f,s*(f.W/2-.7),d*.35,7,.8);put(f,'planter',s*3.4,f.D/2-1.1);man(f,s*2.1,b1+.8,Math.PI+s*.3,{who:s>0?203:205,talk:s>0})}man(f,.9,kz+.9,-Q,{who:19,talk:1,y:1});man(f,-1.1,kz+.7,Q,{who:206,y:1});sign(f,'연못 정원',f.W/2-2.6,f.D/2-.4,2.2,2);const [x,z]=f.to(f.W/2-2.6,f.D/2-.44);p.push(rod(.08,.1,2.6,x,1.2,z,0x5a2a1c,7))},
      school(q,f){const d=fenced(f);ground(f,0x807a69);put(f,'wing',0,-d+4.6,0,{s:Math.min(1,(f.W-2)/13.6)});if(f.W>20)for(const s of [-1,1])put(f,'houseC',s*(f.W/2-3.9),1.6,-s*Q,{s:.92});for(let i=0;i<6;i++){const u=(i%3-1)*1.7,v=i>2?4:2.4;man(f,u,v-.4,Math.PI,{who:205,small:i%2?.74:.8,talk:i===4});put(f,'table',u,v-1.1,0,{s:.55,gap:0})}man(f,0,-d+9.6,0,{who:19,talk:1});serve(f,'school','훈장',206,2.6,-d+9.4);grow(f,-f.W/2+2,d-2,7,.8);grow(f,f.W/2-2,d-2,3,.8);sign(f,t>4?'태학':'학당',0,d+.24,2.12,1.15)},
      drill(q,f){const d=fenced(f,'fence',.3,5);ground(f,0xb89a68,roamKit.ADOBE);const m=Math.floor((f.W-3)/2.6);for(let i=0;i<m;i++)put(f,'target',(i-(m-1)/2)*2.6,-d+1.4);for(const s of [-1,1]){put(f,'rack',s*(f.W/2-2.6),d-1.6);put(f,'dummy',s*(f.W/2-2.2),0);put(f,'dummy',s*(f.W/2-2.2),3)}const rows=phone?2:3,cols=phone?3:4;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)man(f,(i-(cols-1)/2)*1.9,-1.6+j*2.1,Math.PI,{who:207,drill:i*.0+j*.16});serve(f,'drill','교관',207,0,-4.4);sign(f,'연무장',0,d+.1,4,2.8);for(const s of [-1,1]){const [x,z]=f.to(s*2.6,d);p.push(rod(.12,.15,4.8,x,2.3,z,0x5a2a1c,8));solid(x,z,.4,.4)}},
      granary(q,f){fenced(f,'fence',.3,4.4);ground(f,0xa08c68,roamKit.ADOBE);const cols=Math.max(2,Math.floor((f.W-2)/5.2)),rows=f.D>19?3:2;for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)put(f,'silo',(i-(cols-1)/2)*5.2,-f.D/2+3.4+j*5.2);put(f,'cart',f.W/2-2.6,f.D/2-3,.4);put(f,'barrels',-f.W/2+2.4,f.D/2-2.2);man(f,1.2,f.D/2-3,Q,{who:204,prop:'sack'});man(f,-1.6,f.D/2-3.4,0,{who:200,talk:1});sign(f,'곡창',0,f.D/2-.2,2.9,2)},
      stable(q,f){ground(f,0xa08a62,roamKit.ADOBE);const d=f.D/2-.5;{const v=-d+3,turn=0;for(const u of f.W>22?[-5.6,5.6]:[0]){put(f,'stable',u,v,turn);for(const s of [-1,1])man(f,u+s*3.7,v+(turn?-.2:.2),turn+.1*s,{who:208,horse:1})}}put(f,'hay',f.W/2-2,1.6);put(f,'hay',f.W/2-4.2,2.6,0,{s:.7});if(f.D>16)for(const u of [-1,1]){const [x,z]=f.to(u*(f.W/2-1.5),d-1.5);place('planter',x,z,0,{force:true});grow(f,u*(f.W/2-1.2),2+u,0,.8)};put(f,'cart',-f.W/2+2.4,1,.3);man(f,1,1.5,2,{who:209,prop:'sack'});serve(f,'stable','마구간지기',204,-1,1.6);sign(f,'마구간',0,-d+5.5,3,2)},
      theatre(q,f){ground(f,0x867e6b);const d=f.D/2-.4;put(f,'stage',0,-d+4.6);{const [x,z]=f.to(0,-d+4.6),k=Math.abs(Math.sin(f.ry))>.5;blocks.pop();blocks.push([x-(k?3.6:4.9),z-(k?4.9:3.6),x+(k?3.6:4.9),z+(k?4.9:3.6)])}man(f,-1,-d+5.6,.2,{who:208,talk:1,up:1.33,sway:1});man(f,1.2,-d+5.2,-.2,{who:201,talk:1,up:1.33,sway:1});for(let i=0;i<(phone?5:9);i++){const row=Math.floor(i/3);man(f,(i%3-1)*2.2+(row%2)*.7,-d+10.2+row*1.6,Math.PI+(rnd()-.5)*.3,{who:pick([200,203,204,205,206,208,209]),talk:rnd()<.2,small:rnd()<.25?.68:0})}serve(f,'theatre','광대 우두머리',209,5.2,-d+9.2);for(const s of [-1,1])put(f,'lantern',s*5.4,-d+9.6);sign(f,'희대',0,-d+8.25,4.95,2.2)},
      belfry(q,f){ground(f,0x8a8372);put(f,'belfry',0,-.6);for(const s of [-1,1]){put(f,'lantern',s*3.4,f.D/2-1.6);put(f,'planter',s*(f.W/2-1.4),f.D/2-1.4);grow(f,s*(f.W/2-1.3),-f.D/2+1.5,0,.8)}man(f,1.6,f.D/2-2.4,.3,{who:207});sign(f,q.drum?'고루':'종루',0,4.5,3.95,2.3)},
      mansion(q,f){const d=fenced(f);ground(f,0x7e7766);put(f,'wing',0,-d+4.4,0,{s:Math.min(1,(f.W-2)/13.6),tint:pick([[1,.94,.86],[.9,.95,1],[1,1,1]])});for(const s of [-1,1])f.W>19?put(f,'houseC',s*(f.W/2-3.8),1.7,-s*Q,{s:.9}):put(f,'planter',s*(f.W/2-2),0);put(f,'rockery',-2.6,d-4.6);put(f,'table',2.2,2.2);grow(f,3.2,d-3,7,.85);man(f,1.2,2.2,Q,{who:203,talk:1});man(f,3.3,2.3,-Q,{who:206});man(f,-2,d-1.6,0,{who:208,prop:'broom'});sign(f,pick(['왕씨 저택','장씨 저택','이씨 저택','조씨 저택','유씨 저택','진씨 저택','사마씨 저택']),0,d+.24,2.12,1.15)},
      barracks(q,f){const d=fenced(f,'fence',.3,5);ground(f,0xa8946c,roamKit.ADOBE);put(f,'wing',0,-d+4.4,0,{s:Math.min(1,(f.W-2)/13.6),tint:[.95,.86,.8]});for(const s of [-1,1]){put(f,'rack',s*(f.W/2-3),d-2);put(f,'dummy',s*3.4,2);man(f,s*1.6,d-1.2,0,{who:207})}for(let i=0;i<4;i++)man(f,(i-1.5)*1.7,.4,0,{who:207});sign(f,'금군영',0,-d+8.05,3.7,2.2)},
      farm(q,f){const d=f.D/2;put(f,'farm',-f.W/2+4.6,-d+4,0);for(const [u,v] of [[f.W/2-3.4,-d+3],[f.W/2-3.4,-d+8.2],[-f.W/2+4,-d+10.8]])put(f,'crops',u,v,0,{soft:1});put(f,'hay',0,-d+4);put(f,'silo',-.6,-d+9.6);man(f,f.W/2-3.4,-d+5.7,Math.PI,{who:204,prop:'hoe',work:1});man(f,-f.W/2+4,-d+13.4,Math.PI,{who:208,prop:'hoe',work:1});grow(f,f.W/2-1,d-1.4,7,.8)}
    }
    // Houses shoulder to shoulder along a side of the ward, doors to the street.
    function row(q,side,shop){
      const [ax,az]=side,L=ax?q.d:q.w,ry=ax?ax*Q:az>0?0:Math.PI;let list=[],w=0;while(true){const h=shop?{kind:'loft',s:.94,tint:pick([[1,1,1],[1.04,.96,.86],[.9,.94,1],[.96,.9,.84]])}:house();if(!shop){const each=L/Math.max(1,Math.floor((L+.6)/7.5))-.5;if(h.kind==='houseB'&&each<7.4)h.kind='houseA';h.s=Math.min(h.s,Math.max(.86,each/SIZE[h.kind][0]))}const k=SIZE[h.kind][0]*h.s+.45;if(w+k>L+.5)break;list.push([h,w+k/2,k]);w+=k}
      const slack=(L-w)/Math.max(1,list.length);list.forEach(([h,m],i)=>{const e=m+slack*(i+.5)-L/2,back=SIZE[h.kind][1]*h.s/2+.30,x=ax?(ax>0?q.x1-back:q.x0+back):q.x+e,z=az?(az>0?q.z1-back:q.z0+back):q.z+e;if(!place(h.kind,x,z,ry,{s:h.s,tint:h.tint}))return
        if(shop){const f=SIZE.loft[1]*h.s/2+1.02,text=SHOPS[(c.i*5+seed)%SHOPS.length];seed++;const X_=x+ax*f,Z_=z+az*f;board.push({text,x:X_,y:2.98*h.s,z:Z_,ry,w:2.1});if(rnd()<.7)say(x+ax*(f+1.1)+(ax?0:(rnd()-.5)*4),z+az*(f+1.1)+(ax?(rnd()-.5)*4:0),{who:pick([200,201,203,205,206,209,19]),look:rnd()<.6?ry+Math.PI:ry,talk:rnd()<.6});if(text==='의원'&&!civic.some(e=>e.kind==='healer'))civic.push({kind:'healer',label:'의원',who:206,spot:[x+ax*(f+.9),z+az*(f+.9)],look:ry})}
        else if(rnd()<.32){const u=(rnd()<.5?1:-1)*2.9;say(x+(ax?ax*4.1:u),z+(az?az*4.1:u),{who:pick([203,204,205,208,208]),look:ry+(rnd()-.5),prop:pick(['broom',0,'basket',0]),talk:rnd()<.3,small:rnd()<.22?.66:0})}})
    }
    function homes(q){
      const inX=[-q.sx,0],inZ=[0,-q.sz],outX=[q.sx,0],outZ=[0,q.sz],busy=t>2;if(q.i===0)row(q,inX,busy);if(q.j===0)row(q,inZ,busy&&(q.i>0||n===1));row(q,outZ);row(q,inZ);row(q,outX);row(q,inX)
      for(const e of [-1,1]){const h=house();place(h.kind,e>0?q.x1-3.5:q.x0+3.5,q.z,e*Q,{s:.9,tint:h.tint})}
      // The yard behind the houses.
      for(const kind of ['well','washing','planter','barrels','table','washing','hay','cart']){if(kind==='well'&&rnd()<.5||kind==='hay'&&t>2)continue;for(let k=0;k<5;k++){const x=q.x+(rnd()-.5)*(q.w-5),z=q.z+(rnd()-.5)*(q.d-5);if(place(kind,x,z,pick([0,Q,.3,-.4]),{gap:.7})){if(kind==='washing')say(x+.4,z+1,{who:208,look:Math.PI,prop:'basket'});break}}}
      for(let k=0;k<7;k++){const x=q.x+(rnd()-.5)*(q.w-3),z=q.z+(rnd()-.5)*(q.d-3);if(free(x-1.2,z-1.2,x+1.2,z+1.2))tree(x,z,pick([0,7,3,4]),.62+rnd()*.25)}
    }
    // ---- which ward becomes what
    const order={1:['farm','farm'],2:['market','granary','stable','shrine'],3:['market','shrine','drill','belfry',r(5)<.5?'school':'stable','garden','granary'],4:['market','temple','drill','belfry','garden','theatre','school','stable','granary','mansion','drum','mansion','market','mansion'],5:['market','temple','garden','belfry','drill','theatre','school','barracks','drum','stable','market','granary','mansion','mansion','garden','mansion','shrine','mansion']}[t]
    const want={market:[1,1,1,0],temple:[-1,1,1,1],garden:[1,1,1,1],belfry:[-1,1,0,1],drum:[1,1,0,1],theatre:[-1,1,1,0],drill:[1,-1,1,0],barracks:[1,-1,1,1],school:[-1,-1,1,0],stable:[1,1,2,2],granary:[-1,1,2,2],shrine:[-1,1,1,1],mansion:[-1,-1,2,1],farm:[1,1,0,0]},used=new Map(),rest=n===1?cells.filter(q=>q.sz>0):cells.filter(q=>q.i||q.j),keep=t>2?Math.ceil(cells.length*.3):t===2?6:0
    for(const w of order){if(rest.length<=(n===1?0:Math.max(0,keep-(cells.length-cells.filter(q=>q.i||q.j).length))))break;const e=want[w],q=rest.reduce((a,b)=>{const s=k=>(k.sx!==e[0])*2+(k.sz!==e[1])*1.5+Math.abs(k.i-Math.min(n-1,e[2]))*1.6+Math.abs(k.j-Math.min(n-1,e[3]))*1.6;return s(b)<s(a)?b:a});rest.splice(rest.indexOf(q),1);used.set(q,w)}
    for(const q of cells){const w=used.get(q);if(!w){homes(q);continue}if(w==='farm'){const z=q.z0+(q.sz>0?8.4:0),f=face({...q,z0:z,d:q.z1-z,z:(z+q.z1)/2});WORK.farm(q,f);take(q.x0,z,q.x1,q.z1);continue}const f=face(q);q.drum=w==='drum';WORK[w==='drum'?'belfry':w](q,f);take(q.x0,q.z0,q.x1,q.z1)}
    for(const q of clips)homes(q)
    // ---- the palace precinct
    if(crown){const w=X[0][1],z0=-Z[1][0],z1=-I,wall=(x0,z,x1,e)=>{const L=Math.hypot(x1-x0,e-z),m=Math.round(L/3),ry=x0===x1?Q:0;for(let i=0;i<m;i++)K.put('redwall',lerp(x0,x1,(i+.5)/m),0,lerp(z,e,(i+.5)/m),ry,L/m/3,1.12,1);solid((x0+x1)/2,(z+e)/2,ry?.6:L,ry?L:.6)}
      wall(-w,z0,-6.4,z0);wall(6.4,z0,w,z0);wall(-w,z1,w,z1);wall(-w,z1,-w,z0);wall(w,z1,w,z0);K.put('arch',0,0,z0,0);for(const s of [-1,1]){solid(s*2.9,z0,.9,1.4);solid(s*6.3,z0,.9,1.4)}board.push({text:c.key?'왕성':'황성',x:0,y:5.5,z:z0+.36,w:1.6})
      flat(-w+.4,z1+.4,w-.4,z0-.2,.030,0xb0a997);const pz=hz-hd/2-19.6;K.put('palace',0,0,pz);solid(0,pz-1,25.4,9)
      const ext=[[41,25],[35.6,20],[30.4,15.2]];ext.forEach(([a,b],i)=>yd.decks.push({x:0,z:pz,c:1,s:0,w:a,l:b,y:.9*(i+1)}));{const zf=pz+12.5,run=4.9+1.2;for(let i=0;i<16;i++){const k=(i+1)/16;yd.decks.push({x:0,z:zf+1.2-(i+.5)*run/16,c:1,s:0,w:7.2,l:run/16+.02,y:2.7*k})}}
      ext.forEach(([a,b],i)=>{const f=pz+b/2-.12;for(const s of [-1,1]){solid(s*(3.8+(a/2-3.8)/2),f,a/2-3.8,.3);solid(s*(a/2-.12),pz,.3,b)}solid(0,pz-b/2+.12,a,.3)})
      board.push({text:c.key?'왕궁':'황궁',x:0,y:8.36,z:pz+5.5+.58,w:2.6});for(const s of [-1,1]){place('wing',s*(w-5),hz-1,-s*Q,{force:true,tint:[1,.9,.78]});for(const v of [z0-3,hz-hd/2-3.4]){K.put('lion',s*5.4,0,v);solid(s*5.4,v,1.3,1.8)}for(const v of [z0-6,-I+4,-I+22]){K.put('lantern',s*(w-3),0,v);solid(s*(w-3),v,.8,.8)}for(let k=0;k<3;k++)say(s*3.9,z0-1.6-k*3.2,{who:207,look:-s*Q});say(s*5.3,z0+1.6,{who:207,look:0});tree(s*(w-3),z0-3.4,2,1);tree(s*(w-3),-I+12,2,1.1)}}
    else if(t>2)for(const s of [-1,1]){const x=s*(hw/2+6.6);K.put('wing',x,0,hz+1.4,-s*Q,.86,.9,.86,[1,.93,.85]);solid(x,hz+1.4,6.4,11.4);K.put('lion',s*4.4,0,top+3);solid(s*4.4,top+3,1.3,1.8);say(s*3.4,top+2.4,{who:207,look:0})}
    // ---- along the avenue
    const clear=(x,z,e=.6)=>!P.hs.some(h=>Math.abs(Math.abs(z)-h)<sh+e)&&Math.abs(z)>B+1.2&&z>top+3&&z<S-4.5&&!(crown&&z<-Z[1][0]+2.5)
    for(let z=-S;z<S;z+=1){const k=((z%13)+13)%13,m=Math.floor(z/13);for(const s of [-1,1]){if(k===0&&clear(0,z)){K.put('lantern',s*(A-.35),0,z);solid(s*(A-.35),z,.8,.8)}if(k===6&&t>3&&clear(0,z))tree(s*(A-.7),z,[7,3,0][(m+c.i)%3===0?0:t===5?0:1],.62)
        if(k===9&&t<3&&clear(0,z)&&rnd()<.7)place(pick(['barrels','cart','barrels']),s*(A+1.6),z,s*.4,{gap:.1})}}
    if(t>2){const s=(A+.25)/6.3,zs=[(X[0][0]+0,n===3?Z[1][1]+1:Z[1][0]+4)];for(const z of zs){K.put('arch',0,0,z,0,s,1,1);for(const q of [-6.3,-2.9,2.9,6.3])solid(q*s,z,.8,1.4);board.push({text:t===5?'제도':c.name,x:0,y:5.5,z:z+.36,w:1.5})}if(t>3)for(const e of [-1,1]){const x=e*(X[1][0]+3),k=(B+.2)/6.3;K.put('arch',x,0,0,Q,k,.95,1);for(const q of [-6.3,-2.9,2.9,6.3])solid(x,q*k,1.4,.8)}}
    K.put('well',-A-2.6,0,-B-10.6,.3);if(free(-A-3.9,-B-12,-A-1.3,-B-9.4))solid(-A-2.6,-B-10.6,2.4,2.4)
    if(t<3)for(let i=0;i<4;i++){const s=i%2?1:-1,z=B+5+(i>>1)*6.5,x=s*(A+.2);if(z>S-7)continue;K.put(['standA','standB','standC'][i%3],x,0,z,-s*Q,.8,.9,.8);solid(x,z,1.4,2.6);say(x+s*1.4,z,{who:[200,208,209,202][i],look:-s*Q,talk:i%2})}
    // Knots of neighbours talking in the street.
    for(let k=0;k<[0,2,4,6,9,12][t];k++){const s=rnd()<.5?1:-1,vert=rnd()<.5,x=vert?s*(A-1.7):s*lerp(A+3,I,rnd()),z=vert?lerp(top+5,S-6,rnd()):(rnd()<.5?1:-1)*(B-1.4);if(vert&&!clear(x,z)||Math.abs(z)<1&&vert)continue;const a=rnd()*6.28,m=rnd()<.4?3:2;for(let i=0;i<m;i++){const e=a+i*6.283/m;say(x+Math.sin(e)*.62,z+Math.cos(e)*.62,{who:pick([200,203,204,205,206,208,209,19]),look:e+Math.PI,talk:i===0||rnd()<.4,small:i===2?.66:0})}}
    return {posts:{...posts,king:[0,hz+hl.king[1]],hall:[hz,hd]},cast,civic,trees,pools,fires,plan:P,facilities:[...used.values()]}
  }
  // ---------------------------------------------------------------- finding the way through the streets
  const maps=new WeakMap(),STEP=1.5
  function chart(c){
    const blocks=c.solids;if(!blocks)return null;let m=maps.get(blocks);if(m)return m
    const R=c.half+12,N=Math.ceil(R*2/STEP),cost=new Uint8Array(N*N).fill(1),mark=(g,v)=>{for(const [a,b,d,e] of blocks){const i0=Math.max(0,Math.ceil((a-g+R)/STEP-.5)),i1=Math.min(N-1,Math.floor((d+g+R)/STEP-.5)),j0=Math.max(0,Math.ceil((b-g+R)/STEP-.5)),j1=Math.min(N-1,Math.floor((e+g+R)/STEP-.5));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)cost[j*N+i]=v}}
    mark(1.3,3);mark(.55,0);m={R,N,cost};maps.set(blocks,m);return m
  }
  function route(c,from,to){
    const m=chart(c);if(!m)return null;const {R,N,cost}=m,cell=([x,z])=>{let i=clamp(Math.floor((x+R)/STEP),0,N-1),j=clamp(Math.floor((z+R)/STEP),0,N-1);if(cost[j*N+i])return j*N+i;for(let r=1;r<6;r++){let b=-1,l=1e9;for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){const a=i+u,e=j+v;if(a<0||e<0||a>=N||e>=N||!cost[e*N+a])continue;const d=u*u+v*v;if(d<l){l=d;b=e*N+a}}if(b>=0)return b}return -1}
    const A=cell(from),Z=cell(to);if(A<0||Z<0)return null;const g=new Float32Array(N*N).fill(1e9),via=new Int32Array(N*N).fill(-1),heap=[[0,A]],zi=Z%N,zj=Math.floor(Z/N);g[A]=0
    const push=e=>{let k=heap.push(e)-1;while(k){const q=(k-1)>>1;if(heap[q][0]<=e[0])break;heap[k]=heap[q];k=q}heap[k]=e},pop=()=>{const o=heap[0],e=heap.pop();if(heap.length){let k=0;while(true){let a=k*2+1;if(a>=heap.length)break;if(a+1<heap.length&&heap[a+1][0]<heap[a][0])a++;if(heap[a][0]>=e[0])break;heap[k]=heap[a];k=a}heap[k]=e}return o}
    while(heap.length){const [f,q]=pop();if(q===Z)break;const i=q%N,j=Math.floor(q/N);if(f>g[q]+Math.hypot(i-zi,j-zj)+1e-3)continue;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){if(!u&&!v)continue;const a=i+u,b=j+v;if(a<0||b<0||a>=N||b>=N)continue;const k=b*N+a,w=cost[k];if(!w||u&&v&&(!cost[j*N+a]||!cost[b*N+i]))continue;const d=g[q]+w*(u&&v?1.414:1);if(d<g[k]-1e-4){g[k]=d;via[k]=q;push([d+Math.hypot(a-zi,b-zj),k])}}}
    if(via[Z]<0&&A!==Z)return null;const out=[];for(let q=Z;q>=0;q=via[q])out.push([(q%N+.5)*STEP-R,(Math.floor(q/N)+.5)*STEP-R]);out.reverse()
    // Pull the line straight wherever nothing stands in between.
    const open=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.ceil(l/.6);for(let i=0;i<=k;i++){const x=lerp(a[0],b[0],i/k),z=lerp(a[1],b[1],i/k);if(cost[Math.floor((z+R)/STEP)*N+Math.floor((x+R)/STEP)]!==1)return false}return true},line=[out[0]];for(let i=0;i<out.length-1;){let j=Math.min(out.length-1,i+40);while(j>i+1&&!open(out[i],out[j]))j--;line.push(out[j]);i=j}
    return line
  }
  // Somewhere a passer-by might be going.
  function stroll(c,q=Math.random){const P=c.street??=plan(c),s=()=>q()<.5?1:-1,k=q();if(k<.42)return [(q()-.5)*(P.A*2-2.4),lerp(-P.Z[0][1],P.S+9,q())];if(k<.70)return [lerp(-P.S-7,P.S+7,q()),(q()-.5)*(P.B*2-2.4)];if(P.n===1||k>.93){const e=P.I+2.4;return q()<.5?[s()*e,lerp(-e,e,q())]:[lerp(-e,e,q()),s()*e]}return k<.82?[s()*P.vs[q()*P.vs.length|0]+q()-.5,lerp(-P.I,P.I,q())]:[lerp(-P.I,P.I,q()),s()*P.hs[q()*P.hs.length|0]+q()-.5]}
  return {build,plan,SHOPS,route,stroll,chart,SIZE}
})()
