// The fighting body: whole-figure moves solved from where the hand and the blade should be,
// the light a blade leaves in the air, what a blow does to the ground, and the eye that follows it.
const roamAction=(()=>{
  const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
  const phone=matchMedia('(pointer:coarse)').matches
  // ---------------------------------------------------------------- moves
  // time, hand x y z, blade x y z, twist, lean, side, spin (turns), hop, stance, crouch, flip (turns)
  // Hand and blade are read from the hips: x to the left, y up, z ahead.
  const moves={
    n1:{time:.40,hits:[{t:.44,arc:2.7}],go:[.22,.5,.75],k:[
      [0,-.26,.30,.26,-.3,.8,.5,-.3,0,0,0,0,.12,.03],[.24,-.36,.74,-.04,-.45,.7,-.6,-.95,-.12,.08,0,0,.10,.02],[.42,-.06,.46,.46,-.05,.3,.95,.05,.22,0,0,0,.36,.12],
      [.52,.16,.14,.42,.78,-.35,.5,.75,.34,-.08,0,0,.42,.16],[.68,.24,.10,.24,.86,-.35,-.35,1.05,.28,-.1,0,0,.42,.15],[1,.18,.22,.26,.85,.1,.1,.7,.12,0,0,0,.28,.08]]},
    n2:{time:.38,hits:[{t:.44,arc:2.9}],go:[.22,.5,.6],k:[
      [0,.18,.22,.26,.85,.1,.1,.7,.1,0,0,0,.25,.08],[.24,.26,.30,.14,.88,.12,-.45,1.15,.02,-.06,0,0,.12,.1],[.42,.02,.34,.50,.1,.02,1,.05,.16,0,0,0,-.22,.12],
      [.53,-.36,.32,.34,-.88,.06,.45,-.85,.18,.08,0,0,-.38,.14],[.68,-.46,.30,.06,-.85,.12,-.52,-1.2,.1,.1,0,0,-.38,.14],[1,-.34,.26,.12,-.6,.2,.3,-.8,.04,0,0,0,-.24,.06]]},
    n3:{time:.42,hits:[{t:.42,arc:1.6,reach:.9,mult:1.15,push:1.4}],go:[.24,.46,1.3],k:[
      [0,-.32,.2,.08,-.4,.15,.6,-.8,.04,0,0,0,-.2,.06],[.26,-.34,.12,-.22,-.06,.04,1,-1.15,-.06,0,0,0,-.10,.18],[.42,-.04,.36,.58,.02,0,1,.6,.4,0,0,0,.56,.24],
      [.60,-.04,.36,.58,.02,.02,1,.62,.38,0,0,0,.56,.23],[1,-.24,.24,.26,-.2,.4,.8,-.1,.1,0,0,0,.24,.08]]},
    n4:{time:.52,hits:[{t:.42,arc:TAU,mult:1.3},{t:.66,arc:TAU,mult:.8}],go:[.15,.7,1.1],k:[
      [0,-.26,.24,.26,-.3,.4,.8,-.2,.05,0,0,0,.2,.08],[.20,-.46,.26,.02,-.8,.05,-.5,-1.1,.05,.1,0,0,.12,.2],[.42,-.40,.24,.36,-.72,-.06,.7,-.4,.18,.12,.42,.12,.34,.22],
      [.66,-.34,.26,.42,-.6,.0,.8,.3,.16,.1,1,.1,.34,.18],[.80,-.1,.26,.44,.2,.1,.95,.8,.12,0,1,0,.38,.16],[1,.02,.26,.34,.4,.4,.7,.4,.08,0,1,0,.2,.06]]},
    n5:{time:.54,hits:[{t:.52,arc:2.2,reach:.5,mult:1.7,launch:3.2,slam:1.6}],go:[.2,.5,1.1],k:[
      [0,-.2,.3,.28,-.1,.8,.5,-.1,.05,0,0,0,.15,.12],[.18,-.2,.6,.1,-.1,.95,-.2,-.2,-.05,0,0,.05,.1,.22],[.36,-.08,.92,-.08,0,.35,-.95,-.1,-.34,0,0,.62,.2,.18],[.52,-.02,.22,.52,0,-.32,.95,.05,.62,0,0,0,.5,.34],
      [.72,-.02,.2,.5,0,-.36,.93,.05,.6,0,0,0,.5,.34],[1,-.18,.26,.3,-.1,.5,.8,-.1,.1,0,0,0,.2,.08]]},
    n6:{time:.78,hits:[{t:.34,arc:TAU,mult:1.1},{t:.54,arc:TAU,mult:1.1},{t:.74,arc:TAU,mult:2.1,reach:1,launch:4.6,push:1.7,heavy:true}],go:[.15,.75,2.2],k:[
      [0,-.26,.24,.26,-.3,.4,.8,-.3,.05,0,0,0,.2,.12],[.16,-.46,.2,-.02,-.8,-.1,-.5,-1.15,.1,.1,0,0,.1,.32],[.36,-.42,.3,.34,-.8,.05,.6,-.3,.1,.2,.75,.55,.22,.2],[.56,-.42,.34,.34,-.8,.1,.6,-.3,.1,.2,1.6,.6,.22,.2],
      [.74,-.16,.16,.5,.1,-.15,.98,.5,.4,0,2,0,.52,.34],[.86,.2,.14,.34,.85,-.12,.2,1.05,.34,-.1,2,0,.52,.32],[1,.05,.25,.3,.4,.4,.6,.3,.1,0,2,0,.2,.08]]},
    launch:{time:.56,hits:[{t:.40,arc:3,reach:.7,mult:1.5,launch:8.6,push:.3,charge:true}],go:[.15,.42,1.0],k:[
      [0,-.26,.2,.2,-.3,.4,.6,-.3,.1,0,0,0,.15,.12],[.24,-.34,-.06,-.10,-.35,-.45,-.8,-1.05,.42,.1,0,0,.32,.42],[.38,-.1,.12,.52,0,-.15,1,.1,.22,0,0,.05,.42,.3],[.52,.02,.88,.30,.2,.95,.2,.55,-.3,0,0,.75,.16,.02],
      [.70,.04,.94,.06,.3,.85,-.45,.7,-.32,0,0,.6,.16,.08],[1,-.2,.3,.28,-.1,.8,.5,0,0,0,0,0,.12,.08]]},
    stun:{time:.66,hits:[{t:.36,arc:TAU,mult:.9,reach:1},{t:.62,arc:TAU,mult:1.4,reach:2.2,stun:2.4,push:1.5,charge:true,slam:2.2}],go:[.1,.5,.6],k:[
      [0,-.26,.2,.24,-.3,.3,.8,-.2,.05,0,0,0,.2,.12],[.18,-.48,.06,0,-.85,-.25,-.4,-1.1,.2,.15,0,0,.24,.38],[.40,-.44,.02,.32,-.8,-.32,.55,-.3,.3,.2,.7,0,.42,.44],[.52,-.2,.7,.1,0,.95,.1,0,-.1,0,1,.25,.2,.1],
      [.62,-.12,.16,.4,0,-.96,.25,.05,.35,0,1,0,.3,.42],[.80,-.12,.16,.4,0,-.96,.25,.05,.34,0,1,0,.3,.42],[1,-.24,.28,.28,-.1,.8,.5,-.1,.05,0,1,0,.14,.08]]},
    down:{time:.86,hits:[{t:.62,arc:TAU,reach:3.4,mult:2.2,launch:5.4,push:1.5,down:true,charge:true,slam:3.4,heavy:true}],go:[.12,.6,3.0],k:[
      [0,-.26,.2,.24,-.3,.4,.8,-.1,.1,0,0,0,.2,.2],[.14,-.3,.0,.0,-.2,-.1,-.95,-.4,.4,0,0,0,.2,.46],[.30,-.12,.8,.12,0,.9,.1,0,-.1,0,0,1.25,.05,.34,.12],[.48,-.06,.94,.0,0,.6,-.8,0,-.2,0,0,1.55,.1,.4,.94],[.62,-.02,.16,.52,0,-.45,.9,0,.66,0,0,0,.52,.46,1],
      [.80,-.02,.16,.52,0,-.45,.9,0,.64,0,0,0,.52,.46,1],[1,-.22,.28,.28,-.1,.7,.6,-.1,.08,0,0,0,.16,.08,1]]},
    whirl:{time:1.02,hits:[.18,.34,.50,.66].map(t=>({t,arc:TAU,mult:.75,reach:.7,push:.35,launch:1.5})).concat({t:.84,arc:TAU,mult:1.9,reach:1.4,launch:6,push:1.7,charge:true,heavy:true}),go:[.1,.8,3.4],k:[
      [0,-.26,.24,.24,-.3,.4,.8,-.4,.05,0,0,0,.2,.1],[.10,-.46,.3,.1,-.9,.05,-.3,-1,.05,.1,0,0,.2,.24],[.30,-.46,.36,.28,-.9,.12,.4,-.4,.06,.16,1,.1,.3,.2],[.52,-.46,.36,.28,-.9,.08,.4,-.4,.06,.16,2.2,.14,.3,.2],[.74,-.46,.3,.24,-.9,-.05,.4,-.7,.1,.2,3.3,.1,.3,.3],
      [.84,-.1,.24,.5,.2,-.05,.98,.5,.26,0,4,0,.5,.28],[.92,.22,.22,.3,.9,.05,-.1,1.1,.22,0,4,0,.5,.26],[1,.04,.26,.3,.4,.4,.6,.3,.08,0,4,0,.2,.08]]},
    rush:{time:.60,hits:[.22,.38,.54].map(t=>({t,arc:2.4,mult:.95,reach:1.1,push:1.5,launch:1.8})),go:[.12,.7,6.2],k:[
      [0,-.3,.2,0,-.2,.1,.9,-.8,.1,0,0,0,.2,.2],[.14,-.34,.14,-.2,0,.04,1,-1.1,.2,0,0,0,.1,.3],[.24,-.04,.34,.58,0,0,1,.5,.62,0,0,.05,.55,.3],[.68,-.04,.34,.58,0,0,1,.55,.6,0,0,.05,-.5,.3],[.84,.18,.24,.36,.85,.1,.4,.95,.26,0,0,0,.5,.2],[1,0,.25,.3,.3,.5,.7,.3,.08,0,0,0,.2,.08]]},
    flurry:{time:.74,hits:[.16,.32,.48,.66].map((t,i)=>({t,arc:1.8,reach:1.1,mult:i===3?1.5:.75,push:i===3?1.8:.2,launch:i===3?3:0,keep:true})),go:[.05,.7,1.1],k:[
      [0,-.34,.16,-.12,0,.05,1,-.9,.1,0,0,0,.2,.14],[.16,-.04,.4,.58,.06,.08,1,.4,.3,0,0,0,.45,.18],[.24,-.32,.2,-.08,-.04,.02,1,-.7,.12,0,0,0,.35,.18],[.32,-.06,.28,.58,-.08,-.08,1,.45,.32,0,0,0,.46,.2],[.40,-.32,.2,-.08,.04,.03,1,-.7,.12,0,0,0,.36,.18],
      [.48,-.04,.42,.58,.02,.14,1,.4,.28,0,0,0,.48,.2],[.57,-.36,.12,-.24,0,0,1,-1.1,.04,0,0,0,.2,.26],[.66,-.02,.34,.6,0,0,1,.65,.42,0,0,0,.6,.28],[.80,-.02,.34,.6,0,0,1,.65,.42,0,0,0,.6,.28],[1,-.24,.26,.26,-.1,.6,.7,-.1,.08,0,0,0,.2,.08]]},
    air1:{time:.34,hits:[{t:.44,arc:3.4,reach:1.2,mult:.95,push:.12,launch:4.2}],k:[
      [0,-.2,.3,.3,-.3,.5,.7,-.3,-.05,0,0,0,.18,.22],[.24,-.4,.1,-.05,-.6,-.3,-.7,-1,.1,.15,0,0,.2,.26],[.44,-.05,.4,.5,.1,.15,1,.1,0,0,0,0,.3,.22],[.60,.2,.72,.2,.75,.65,.1,.95,-.2,-.1,0,0,.3,.2],[1,.1,.4,.3,.5,.5,.4,.5,0,0,0,0,.2,.2]]},
    air2:{time:.38,hits:[{t:.48,arc:3.8,reach:1.2,mult:1,push:.12,launch:4.2}],k:[
      [0,.1,.4,.3,.5,.5,.4,.5,0,0,0,0,.2,.2],[.22,.2,.7,.05,.6,.6,-.6,.95,-.15,-.1,0,0,.15,.25],[.48,-.2,.34,.46,-.4,-.05,.9,-.3,.2,.1,-.6,.1,.3,.3],[.66,-.42,.2,.1,-.85,-.3,-.2,-1,.2,.1,-1,0,.3,.26],[1,-.25,.28,.26,-.3,.5,.6,-.3,0,0,-1,0,.18,.2]]},
    hold:{time:1.75,hits:[.06,.24,.42,.60].map((t,i)=>({t,arc:TAU,mult:i===3?1.8:.8,reach:3+i*1.6,push:i===3?2:.5,launch:4+i,heavy:i===3})),k:[
      [0,-.02,.16,.52,0,-.45,.9,0,.64,0,0,0,.52,.46],[.62,-.02,.16,.52,0,-.45,.9,0,.6,0,0,0,.52,.44],[.80,-.34,.5,.2,-.7,.7,.1,-.6,-.1,0,0,0,.34,.14],[1,-.36,.3,.12,-.75,.35,.3,-.6,-.06,0,0,0,.3,.08]]},
    parry:{time:.44,hits:[],k:[[0,-.2,.3,.3,-.3,.6,.6,-.3,0,0,0,0,.2,.1],[.2,-.12,.42,.42,.95,.25,.1,-.4,-.1,0,0,0,-.3,.18],[.45,.2,.6,.3,.7,.6,.4,.6,-.05,0,0,0,.3,.14],[.7,.3,.3,.1,.9,-.1,-.4,1.1,.1,0,0,0,.35,.14],[1,.1,.3,.3,.4,.5,.6,.3,0,0,0,0,.2,.08]]},
    roar:{time:.95,hits:[],k:[[0,-.26,.24,.26,-.3,.4,.8,-.2,.1,0,0,0,.2,.14],[.22,-.42,.02,.05,-.85,-.35,-.2,-.9,.25,.1,0,0,.3,.3],[.5,-.3,.92,.08,-.25,.95,.1,-.15,-.16,0,0,0,.3,.14],[1,-.3,.94,.08,-.22,.96,.1,-.12,-.18,0,0,0,.3,.14]]},
    jump:{time:.92,hits:[],k:[[0,-.26,.2,.2,-.3,.4,.7,-.2,.2,0,0,0,.15,.26],[.15,-.36,.44,.16,-.5,.7,.4,-.1,.0,0,0,0,.05,.04],[.5,-.4,.46,.12,-.6,.6,.3,-.1,.12,0,0,0,.22,.34],[.85,-.36,.36,.2,-.5,.6,.5,-.1,.08,0,0,0,.12,.08],[1,-.26,.24,.26,-.3,.5,.7,-.2,.16,0,0,0,.18,.22]]},
    fly:{time:1,hits:[],free:[.52,.62,-.18],k:[[0,-.5,.7,-.1,-.4,.8,-.3,.1,-.5,0,0,0,.25,.12],[.5,-.55,.45,.2,-.7,.2,.5,-.3,-.62,.2,0,0,-.3,.22],[1,-.5,.72,-.1,-.3,.85,-.3,.25,-.45,-.1,0,0,.2,.1]]}
  }
  const WIDTH=15,zero=Array(WIDTH).fill(0)
  for(const m of Object.values(moves))m.k=m.k.map(r=>zero.map((_,i)=>r[i]??0))
  // Straight through the middle keys, still at the turning points.
  function row(M,k,out){
    const K=M.k,n=K.length-1;let i=0;while(i<n-1&&K[i+1][0]<=k)i++;const a=K[i],b=K[i+1],h=b[0]-a[0],t=clamp((k-a[0])/h),p=K[i-1],q=K[i+2]
    for(let c=1;c<WIDTH;c++){
      const d=(b[c]-a[c])/h,d0=p?(a[c]-p[c])/(a[0]-p[0]):0,d1=q?(q[c]-b[c])/(q[0]-b[0]):0,m0=d0*d>0?2*d0*d/(d0+d):0,m1=d1*d>0?2*d1*d/(d1+d):0,t2=t*t,t3=t2*t
      out[c]=(2*t3-3*t2+1)*a[c]+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*b[c]+(t3-t2)*h*m1
    }
    return out
  }
  // ---------------------------------------------------------------- the body
  const V=()=>new T.Vector3(),v1=V(),v2=V(),v3=V(),v4=V(),v5=V(),ax=V(),ay=V(),az=V(),aim=V(),edge=V(),hand=V(),M4=new T.Matrix4(),A=[...zero],E=[...zero],L=[...zero]
  const isPole=m=>['glaive','serpent','spear','halberd'].includes(m.suit.weapon)
  const basis=(o,x,y,z)=>{M4.makeBasis(x,y,z);o.quaternion.setFromRotationMatrix(M4)}
  // Shoulder, elbow, fist: the elbow hangs down and out, the fist goes where it is told.
  function reachTo(limb,grip,target){
    const {arm,elbow,s}=limb,l1=elbow.position.length(),l2=v5.set(-s*-grip[0],grip[1],grip[2]).length();v4.copy(target)
    // The shoulder goes with the arm: up when it is raised, forward when it reaches.
    const R0=arm.home??=arm.position.clone(),up=clamp((target.y-R0.y+.22)/.62),far=clamp((target.z-.1)/.5),back=clamp((-.05-target.z)/.4);arm.position.set(R0.x-s*(.022*up+.012*far),R0.y+.042*up,R0.z+.036*far-.026*back)
    for(let pass=0;pass<2;pass++){
      v1.subVectors(v4,arm.position);const d=clamp(v1.length(),.16,l1+l2-.004);v1.normalize();v2.set(s*.62,-.72,-.34);v2.addScaledVector(v1,-v2.dot(v1)).normalize()
      const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),e=Math.sqrt(1-c*c);ax.copy(v1).multiplyScalar(c).addScaledVector(v2,e)// upper arm
      v3.copy(v1).multiplyScalar(d).addScaledVector(ax,-l1).normalize()// forearm
      const bend=Math.acos(clamp(ax.dot(v3),-1,1));ay.copy(ax).negate();az.copy(ax);ax.crossVectors(v3,az).normalize();az.crossVectors(ax,ay);basis(arm,ax,ay,az);elbow.rotation.set(-bend,0,0)
      fist(limb,grip,v5);v4.add(v2.subVectors(target,v5))
    }
  }
  function fist({arm,elbow,s},grip,out){elbow.updateMatrix();arm.updateMatrix();return out.set(-s*grip[0],grip[1],grip[2]).applyMatrix4(elbow.matrix).applyMatrix4(arm.matrix)}
  function blade(o,d,e){ay.copy(d).normalize();az.copy(e).addScaledVector(ay,-e.dot(ay));if(az.lengthSq()<1e-6)az.set(0,0,1).addScaledVector(ay,-ay.z);az.normalize();ax.crossVectors(ay,az);basis(o,ax,ay,az)}
  function leg(m,l,z,high,spread){
    const n=m.long||1,L1=.42*n,L2=.4135*n,drop=Math.min(high,.8315*n),d=Math.min(L1+L2-.0015,Math.hypot(z,drop)),a=Math.atan2(z,drop),up=Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),knee=Math.PI-Math.acos(clamp((L1*L1+L2*L2-d*d)/(2*L1*L2),-1,1))
    l.leg.rotation.set(-(a+up-.084),l.s*.22,-l.s*spread);l.shin.rotation.set(-(a+up-knee+.0245)-l.leg.rotation.x,0,0);l.foot.rotation.set(-(l.leg.rotation.x+l.shin.rotation.x)+(z<0?.35*clamp(-z*2):0),0,l.s*spread)
  }
  // A move at a moment. Riders keep their seat: only the upper body follows.
  function act(m,name,k){
    const M=moves[name],pole=isPole(m),a=row(M,k,A),b=row(M,Math.min(1,k+.02),E),ride=!!m.ride
    m.body.rotation.set(a[8]*(ride?.55:1),a[7],a[9]);m.neck.rotation.set(-a[8]*.55,-a[7]*.6,-a[9]*.5);m.cape.rotation.set(.22+.75*Math.sin(clamp(k)*Math.PI),-a[7]*.25,0)
    const right=m.arms.find(q=>q.s===-1),left=m.arms.find(q=>q.s===1);hand.set(a[1],a[2],a[3]);if(ride)hand.y+=.08;reachTo(right,m.grip,hand)
    fist(right,m.grip,m.gear.position);aim.set(a[4],a[5],a[6]);edge.set(b[4]-a[4]+(b[7]-a[7])*a[6]*.8,b[5]-a[5],b[6]-a[6]-(b[7]-a[7])*a[4]*.8);if(edge.lengthSq()<1e-5)edge.copy(m.edge||v1.set(0,-1,.2));(m.edge??=V()).copy(edge);blade(m.gear,aim,edge)
    aim.normalize()
    if(m.second){left.elbow.hold=m.second// A blade in each hand: the left mirrors the right, a beat behind.
      const c=row(M,Math.max(0,k-.10),L);hand.set(-c[1],c[2],c[3]);reachTo(left,m.grip,hand);fist(left,m.grip,m.second.position);v1.set(-c[4],c[5],c[6]);blade(m.second,v1,v2.set(-edge.x,edge.y,edge.z));m.second.scale.setScalar(1)
    }else{
      // Both fists on the shaft while it can be reached; otherwise the free arm balances.
      const free=M.free?v3.set(...M.free).clone():new T.Vector3(.40+.08*a[7],.20+.22*Math.abs(a[7]),.12-.24*a[7]);let w=0
      if(pole&&!ride&&!M.free){hand.copy(m.gear.position).addScaledVector(aim,-.36);const far=hand.distanceTo(left.arm.position)-.58,near=hand.distanceTo(m.gear.position);w=(1-smooth((far-.02)/.14))*(near>.1?1:0);if(hand.z<-.12)w*=1-smooth((-.12-hand.z)/.12)}
      hand.lerp(free,1-w);reachTo(left,m.grip,hand)
    }
    m.gear.scale.setScalar(m.drawn?.001:1.16);if(m.drawn){m.drawn.position.copy(m.gear.position);m.drawn.quaternion.copy(m.gear.quaternion);m.drawn.scale.setScalar(1.18)}
    if(ride)return
    const crouch=a[13],stance=a[12];m.person.position.set(0,m.hip-crouch-.012+a[11],0);m.person.rotation.set(a[14]*TAU,a[10]*TAU,0,'YXZ')
    for(const l of m.legs)leg(m,l,l.s*stance*1.22,m.hip-crouch-.012-.072,.05+.12*Math.min(1,crouch*2))
  }
  const joints=m=>m.joints??=[m.person,m.body,m.neck,m.gear,...m.arms.flatMap(a=>[a.arm,a.elbow]),...m.legs.flatMap(l=>[l.leg,l.shin,l.foot])]
  // Officers and companions still ask for the old strokes by name; they get the new ones.
  const alias={slash:['n1','n2','n5'],thrust:['n3'],sweep:['n4','n2']}
  // Called every frame after the ordinary pose. Any change of move is eased from the last seen body.
  function pose(m,now,dt){
    if(!m.ride)for(const l of m.legs)l.foot.rotation.y=0
    if(!(m.el.act?.move))for(const {arm} of m.arms)if(arm.home)arm.position.copy(arm.home)
    const q=m.el.act;if(q&&!m.ride&&!q.move&&alias[q.kind]){q.move=alias[q.kind][Math.random()*alias[q.kind].length|0];q.kind=undefined;q.at=now-(performance.now()-q.at)/1000;q.time=q.time>=800?1.12:q.time/1000*1.1}const on=q?.move?q:null;if(m.suit.weapon==='swords'&&m.drawn&&!m.second){m.second=m.drawn.clone();m.gear.parent.add(m.second)}
    if(on){const k=on.blow?clamp(on.blow.t/on.blow.time):clamp((now-on.at)/on.time);act(m,on.move,k);if(k>=1&&!on.blow)m.el.act=null}
    else if(m.second){const l=m.arms.find(a=>a.s===1);if(m.drawn.scale.x>.5){l.arm.rotation.set(-.7,0,.26);l.elbow.rotation.set(-1,0,0);fist(l,m.grip,m.second.position);m.second.rotation.set(.6,0,-.3)}m.second.scale.setScalar(m.drawn.scale.x>.5?1:.001)}
    const id=on?on.blow||on:null,J=joints(m),n=m.ride?8:J.length;if(id!==m.moveId){m.moveId=id;m.from=m.last&&m.last.map(q=>q.clone());m.fromY=m.lastY;m.ease=0;m.span=id?.075:.17}
    if(m.from&&m.ease<1){m.ease=Math.min(1,m.ease+(cut&&!m.ride?Math.max(dt,.016):dt)/m.span);const t=1-smooth(m.ease);for(let i=m.ride?1:0;i<n;i++)J[i].quaternion.slerp(m.from[i],t);if(!m.ride)m.person.position.y=lerp(m.person.position.y,m.fromY,t);const r=m.arms.find(a=>a.s===-1);fist(r,m.grip,m.gear.position);if(m.drawn){m.drawn.position.copy(m.gear.position);m.drawn.quaternion.copy(m.gear.quaternion)}if(m.second)fist(m.arms.find(a=>a.s===1),m.grip,m.second.position)}
    m.last??=J.map(o=>o.quaternion.clone());for(let i=0;i<n;i++)m.last[i].copy(J[i].quaternion);m.lastY=m.person.position.y
  }
  // Commanders are drawn a little brighter at the edges; the player is also drawn after nightfall.
  const cloths=[]
  function sheen(m,own){
    const i=own?1:0;if(!cloths[i]){const base=Workshop.materials().material,q=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,envMapIntensity:1.35,transparent:!!own});q.customProgramCacheKey=()=>'hero'+i
      q.onBeforeCompile=s=>{base.onBeforeCompile(s);s.fragmentShader=s.fragmentShader.replace(/#include <(opaque|output)_fragment>/,a=>'{float e=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);float l=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(vec3(l),outgoingLight,1.14)*1.05+e*(flesh>.5?diffuseColor.rgb*.12:diffuseColor.rgb*.9+vec3(.10,.13,.17));}\n'+a)};cloths[i]=q}
    m.mesh.material=cloths[i];if(own)m.mesh.renderOrder=4.5
  }
  // For the crowd's film: a soldier holding one instant of a move.
  function still(m,name,k){m.person.scale.setScalar(1);act(m,name,k);m.gear.scale.setScalar(m.drawn?.001:1);m.drawn?.scale.setScalar(1)}
  function rest(m){if(!m.ride)m.person.rotation.set(0,0,0);if(m.second&&(!m.drawn||m.drawn.scale.x<.5))m.second.scale.setScalar(.001);m.moveId=null;m.last=null;m.from=null}
  // ---------------------------------------------------------------- light, dust, broken ground
  const MAX=phone?360:760;let fx,bits=[],spare=0,scene
  function build(s){
    scene=s;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
    for(const [n,k] of [['a',4],['b',4],['c',4],['d',1]])g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(MAX*k),k).setUsage(35048))
    // Premultiplied: light adds, dust covers, in the same draw.
    fx=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:5,blendSrc:201,blendDst:205,blendEquation:100,
      vertexShader:`attribute vec4 a,b,c;attribute float d;varying vec2 u;varying vec4 k;varying vec2 s;varying float z;
void main(){u=position.xy;k=c;s=vec2(b.w,d);float n=d*6.283,C=cos(n),S=sin(n);vec2 r=vec2(u.x*C-u.y*S,u.x*S+u.y*C);vec4 m;
if(b.w>6.5&&b.w<7.5){vec3 f=normalize(vec3(b.x,.0001,b.z)),q=vec3(f.z,0.,-f.x);m=viewMatrix*vec4(a.xyz+(q*u.x+f*u.y)*a.w+vec3(0.,u.x*(d-.5)*1.5*a.w,0.),1.);}
else if(b.w>9.5)m=viewMatrix*vec4(a.xyz+vec3(0.,(u.y*.5+.5)*a.w*3.2*min(1.,c.w*9.),0.),1.)+vec4(u.x*a.w*.55+(d-.5)*(u.y+1.)*a.w,0.,0.,0.);
else if(b.w>8.5)m=viewMatrix*vec4(a.xyz,1.)+vec4(r*a.w,0.,0.);
else if(b.w>2.5&&b.w<4.5)m=viewMatrix*vec4(a.xyz+vec3(r.x,0.,r.y)*a.w,1.);
else{m=viewMatrix*vec4(a.xyz,1.);
if(b.w<.5){vec2 v=(viewMatrix*vec4(b.xyz,0.)).xy;float l=length(v)+.001;v/=l;m.xy+=v*u.y*clamp(l*.045,.05,.75)+vec2(-v.y,v.x)*u.x*a.w;}
else if(b.w>5.5)m=viewMatrix*vec4(a.xyz+vec3(0.,(u.y*.5+.5)*a.w*6.,0.),1.)+vec4(u.x*a.w,0.,0.,0.);
else if(b.w>4.5)m.xy+=vec2(r.x*.16-0.,0.)*0.+vec2(C,S)*u.y*a.w+vec2(-S,C)*u.x*a.w*.10;
else m.xy+=r*a.w;}
z=smoothstep(1.6,5.2,-m.z);gl_Position=projectionMatrix*m;}`,
      fragmentShader:`varying vec2 u;varying vec4 k;varying vec2 s;varying float z;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(u),f=1.-k.a,o=0.,a=0.;vec3 c=k.rgb;
if(s.x<.5){float w=1.-abs(u.x);a=w*w*(1.-abs(u.y))*f*1.5;c=mix(c,vec3(1.),w*w*w*.7);}
else if(s.x<1.5){float w=max(0.,1.-r);a=(pow(w,3.)*1.3+pow(max(0.,1.-abs(u.x)*18.),2.)*w+pow(max(0.,1.-abs(u.y)*18.),2.)*w)*f*f*1.4;c=mix(c,vec3(1.),w*w);}
else if(s.x<2.5){float w=smoothstep(1.,.15,r+.55*(n(u*2.6+s.y*31.)-.5));a=w*f*.34;c*=.75+.45*n(u*3.+s.y*9.);o=1.;}
else if(s.x<3.5){float w=smoothstep(.62,.95,r)*smoothstep(1.,.95,r);a=(w+.18*smoothstep(1.,0.,abs(r-.7)*4.)*n(u*9.))*f*1.3;c=mix(c,vec3(1.),w*.45);}
else if(s.x<4.5){float g=atan(u.y,u.x),e=n(vec2(g*2.+s.y*20.,r*5.))*1.7+n(u*7.+s.y*8.)*.8,w=abs(sin(g*3.5+e*1.5)),t=.17*(1.-r)*(.6+n(u*11.));float q=smoothstep(t,t*.35,w*r)*smoothstep(1.,.75,r);float glow=q*smoothstep(.35,0.,k.a);a=q*smoothstep(1.,.6,k.a)*.85;o=1.-glow;c=mix(vec3(.05,.035,.025),c*1.6,glow);}
else if(s.x<5.5){float w=max(0.,1.-abs(u.x)/(max(.02,1.-u.y*u.y)));a=w*(1.-u.y*u.y)*f*1.8;c=mix(c,vec3(1.),w*.8);}
else if(s.x>9.5){float y=u.y*.5+.5,e=(1.-y)*.95,x=abs(u.x)/max(.02,e);if(x>1.)discard;a=smoothstep(1.,.75,k.a);o=.9;a*=.86;c=c*(u.x>.30*(1.-y)*(h(vec2(s.y,2.))-.5)?.40:u.x>-.45*(1.-y)?.72:.95)+smoothstep(.7,1.,x)*.35+y*.25;}
else if(s.x>8.5){float w=smoothstep(1.,.1,r+.95*(n(u*2.2+vec2(s.y*40.,-k.a*3.))-.45)+k.a*.55);a=w*1.1*smoothstep(0.,.1,k.a);c=mix(c*vec3(.9,.7,.6),mix(c,vec3(1.,.95,.7),.75),w*w*(1.-k.a));o=.15;}
else if(s.x>7.5){float y=u.y*3.,q=floor(k.a*7.)*7.+s.y*50.,z=(n(vec2(y*1.6,q))-.5)*1.1+(n(vec2(y*6.,q+3.))-.5)*.35,w=abs(u.x-z);a=(smoothstep(.09,.0,w)*1.6+.05/(w+.07)*.55*smoothstep(1.,.5,abs(u.x)))*f*step(.12,fract(k.a*5.+s.y));c=mix(c,vec3(1.),smoothstep(.12,.0,w));}
else if(s.x>6.5){float w=smoothstep(1.,.95,r)*smoothstep(.62,1.,length(u*vec2(.86,1.)+vec2(0.,.36))/1.22)*smoothstep(-.15,.5,u.y+.2);a=w*f*1.9;o=.35;c=mix(c,vec3(1.),smoothstep(.9,.98,r)*.9+.2*n(vec2(u.x*3.,u.y*26.)));}
else{float w=exp(-u.x*u.x*7.);a=w*pow(1.-(u.y*.5+.5),1.4)*f*(.7+.5*n(vec2(u.x*6.,u.y*5.-k.a*9.)));c=mix(c,vec3(1.),w*w*.5);}
if(s.x>1.5)a*=z;if(a<.004)discard;gl_FragColor=vec4(c*a,a*o);}`}));fx.frustumCulled=false;fx.renderOrder=6;scene.add(fx)
    trails=[trail(),trail()];night();beast()
  }
  const put=(kind,x,y,z,size,life,color,o={})=>{if(bits.length>=MAX)bits.splice(0,8);bits.push({kind,x,y,z,size,life,c:color,t:-(o.wait||0),v:o.v||[0,0,0],g:o.g||0,grow:o.grow||0,drag:o.drag||0,s:o.s??Math.random()})}
  let tint=[1,.62,.2]
  // What a hero's anger is made of.
  let nature='fire'
  function ember(x,y,z,s=1){
    if(nature==='fire')put(9,x,y,z,.30*s,.34+Math.random()*.25,[1,.36,.08],{v:[(Math.random()-.5)*1.4,1.6+Math.random()*2,(Math.random()-.5)*1.4],grow:.9,drag:1})
    else if(nature==='dragon')put(9,x,y,z,.27*s,.36,tint,{v:[(Math.random()-.5)*1.4,.8+Math.random(),(Math.random()-.5)*1.4],grow:1.1,drag:1})
    else if(nature==='ice')put(0,x,y,z,.05*s,.5,[.75,.95,1],{v:[(Math.random()-.5)*5,2+Math.random()*3,(Math.random()-.5)*5],g:9})
    else if(nature==='bolt')put(8,x,y-1.2*s,z,.42*s,.16,tint)
    else if(nature==='rock')put(2,x,y,z,.4*s,.5,[.75,.62,.45],{v:[(Math.random()-.5)*3,1.5,(Math.random()-.5)*3],grow:1.2,drag:2})
    else put(0,x,y,z,.045*s,.55,[1,.85,.4],{v:[(Math.random()-.5)*4,1+Math.random()*3,(Math.random()-.5)*4],g:4})
  }
  // A blade of force that leaves the weapon and flies on.
  const crescent=(x,z,face,size,speed=17,h=1.1,slant=.5)=>put(7,x+Math.sin(face)*1.2,floor(x,z)+h,z+Math.cos(face)*1.2,size,.42,tint,{v:[Math.sin(face)*speed,0,Math.cos(face)*speed],s:slant,grow:.35,drag:1.2})
  // The ground answers in kind: fire, ice, lightning, stone or light, in a ring.
  function erupt(x,z,r,n){
    for(let i=0;i<n;i++){const a=i/n*TAU+Math.random()*.4,q=r*(.82+Math.random()*.3),X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,Y=floor(X,Z),wait=Math.random()*.12
      if(nature==='ice')put(10,X,Y-.2,Z,.65+Math.random()*.6,1.0+Math.random()*.3,[.55,.86,1],{wait})
      else if(nature==='rock')put(10,X,Y-.2,Z,.65+Math.random()*.6,1.0+Math.random()*.3,[.66,.52,.38],{wait})
      else if(nature==='bolt'){put(8,X,Y,Z,1.7,.38,tint,{wait});put(1,X,Y+.3,Z,1.3,.2,[.9,.85,1],{wait})}
      else{put(6,X,Y-.1,Z,.7,.6,tint,{wait});for(let k=0;k<(phone?2:4);k++)put(9,X,Y+.3+k*.5,Z,.55,.50+k*.08,nature==='fire'?[1,.34,.07]:tint,{v:[0,4+k*1.6,0],grow:.9,drag:1.6,wait})}
    }
  }
  // Night falls over everything but the light.
  let dark,gloom=0,gloomTo=0
  function night(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));dark=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{a:{value:0},c:{value:new T.Vector3()}},vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform float a;uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c*.10+vec3(.01,.012,.03),a*(.46+.42*smoothstep(.25,1.35,length(u))));}'}));dark.frustumCulled=false;dark.renderOrder=4;dark.visible=false;scene.add(dark)}
  // The spirit that climbs out of the broken ground.
  let drake
  const coil=(q,o)=>{const a=q*TAU*1.9,R=3.5-1.5*q+.35*Math.sin(q*17);return o.set(Math.cos(a)*R,-1.8+q*12.5,Math.sin(a)*R)}
  function beast(){
    const N=phone?90:150,M=10,P=[],U=[],I=[];for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){P.push(0,0,0);U.push(i/N,j/M)}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const k=i*(M+1)+j;I.push(k,k+1,k+M+1,k+1,k+M+2,k+M+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I)
    const uniforms={c:{value:new T.Vector3()},h:{value:0},f:{value:0},t:{value:0}},common={transparent:true,depthWrite:true,side:T.DoubleSide,blending:5,blendSrc:201,blendDst:205,blendEquation:100,uniforms}
    const body=new T.Mesh(g,new T.ShaderMaterial({...common,vertexShader:`uniform float h;varying vec2 u;varying float l;
vec3 coil(float q){float a=q*11.938,R=3.5-1.5*q+.35*sin(q*17.);return vec3(cos(a)*R,-1.8+q*12.5,sin(a)*R);}
void main(){u=uv;float q=h-uv.x*.62;vec3 p=coil(q),d=normalize(coil(q+.004)-p),x=normalize(cross(d,vec3(0.,1.,0.))),y=cross(x,d);float g=uv.y*6.2832,r=.52*pow(1.-uv.x,.55)*(.72+.28*smoothstep(0.,.12,uv.x));
float fin=pow(max(0.,sin(g)),14.)*(.55+.45*abs(sin(uv.x*70.)))*.75*(1.-uv.x);vec3 n=x*cos(g)+y*sin(g);p+=n*(r+fin);vec4 v=modelViewMatrix*vec4(p,1.);l=abs(dot(normalize(normalMatrix*n),normalize(v.xyz)));gl_Position=projectionMatrix*v;}`,
      fragmentShader:`uniform vec3 c;uniform float f,t;varying vec2 u;varying float l;void main(){vec2 s=vec2(u.x*64.,u.y*12.);s.x+=.5*mod(floor(s.y),2.);vec2 e=fract(s)-.5;float k=smoothstep(.62,.30,length(e*vec2(.9,1.1)+vec2(.18,0.)));float rim=pow(1.-l,1.6),b=smoothstep(.5,.95,abs(u.y-.75)<.12?1.:0.);vec3 o=c*(.20+.55*k)+mix(c,vec3(1.),.6)*rim*1.1+vec3(1.,.9,.6)*b*.22+c*.5*smoothstep(.9,1.,sin(u.x*26.-t*16.));gl_FragColor=vec4(o*f,f*.80);}`}))
    const parts=[],add=(geo,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1,k=0)=>{geo=geo.index?geo.toNonIndexed():geo;geo.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));parts.push([geo,k])}
    add(new T.SphereGeometry(.62,16,12),0,.05,0,0,0,0,1,.85,1.15);add(new T.BoxGeometry(.72,.36,1.25,3,2,5),0,.06,.95,.06);add(new T.BoxGeometry(.62,.16,1.15,3,1,5),0,-.36,.82,.34);add(new T.SphereGeometry(.2,10,8),0,.26,1.5,0,0,0,1.5,.8,1)
    for(const s of [-1,1]){add(new T.ConeGeometry(.11,1.5,8),s*.34,.72,-.55,-1.05,0,-s*.25,1,1,1,1);add(new T.ConeGeometry(.07,.6,7),s*.55,.95,-.75,-.4,0,-s*.7,1,1,1,1);add(new T.SphereGeometry(.13,10,8),s*.42,.32,.42,0,0,0,1,1,1,2);for(let i=0;i<4;i++){add(new T.ConeGeometry(.055,.26,6),s*.3,-.14,.72+i*.24,Math.PI,0,0,1,1,1,1);add(new T.ConeGeometry(.24-.03*i,1.0,5),s*(.5+i*.08),.35-i*.26,-.55-i*.1,-1.5,0,-s*.55,1,1,.4,3)}for(let i=0;i<9;i++)add(new T.SphereGeometry(.055-.004*i,6,5),s*(.4+i*.13),.1+Math.sin(i*.7)*.22,1.45-i*.22,0,0,0,1,1,2.6,1)}
    let n=0;for(const [q] of parts)n+=q.attributes.position.count;const hp=new Float32Array(n*3),hn=new Float32Array(n*3),hk=new Float32Array(n);let o=0;for(const [q,k] of parts){hp.set(q.attributes.position.array,o*3);hn.set(q.attributes.normal.array,o*3);hk.fill(k,o,o+q.attributes.position.count);o+=q.attributes.position.count}
    const hg=new T.BufferGeometry();hg.setAttribute('position',new T.BufferAttribute(hp,3));hg.setAttribute('normal',new T.BufferAttribute(hn,3));hg.setAttribute('k',new T.BufferAttribute(hk,1))
    const head=new T.Mesh(hg,new T.ShaderMaterial({...common,vertexShader:'attribute float k;varying float K,l;varying vec3 n;void main(){K=k;n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);l=abs(dot(n,normalize(v.xyz)));gl_Position=projectionMatrix*v;}',fragmentShader:'uniform vec3 c;uniform float f;varying float K,l;varying vec3 n;void main(){vec3 w=vec3(1.),b=K>2.5?mix(c,w,.25)*.7:K>1.5?vec3(1.6,1.3,.6):K>.5?mix(c,w,.72)*.85:c*(.34+.4*max(0.,n.y));gl_FragColor=vec4((b+mix(c,w,.6)*pow(1.-l,1.8)*.9)*f,f*.88);}'}))
    drake={g:new T.Group(),head,uniforms,t:-1};drake.g.add(body,head);body.frustumCulled=head.frustumCulled=false;body.renderOrder=head.renderOrder=5;drake.g.visible=false;scene.add(drake.g)
  }
  function summon(x,z,face){drake.t=0;drake.g.position.set(x,floor(x,z),z);drake.g.rotation.y=face;drake.uniforms.c.value.set(...tint)}
  const h0=new T.Vector3(),h1=new T.Vector3()
  function spirits(dt){
    gloom+=(gloomTo-gloom)*Math.min(1,dt*(gloomTo?9:3.2));dark.visible=gloom>.01;dark.material.uniforms.a.value=gloom;dark.material.uniforms.c.value.set(...tint)
    if(drake.t<0)return;drake.t+=dt;const t=drake.t,u=drake.uniforms,h=t*.78;u.h.value=h;u.t.value=t;u.f.value=smooth(t*6)*(1-smooth((t-1.45)/.5));drake.g.visible=true;coil(h,h0);coil(h+.02,h1);drake.head.position.copy(h0);drake.head.up.set(0,1,0);h1.add(drake.g.position);drake.g.updateMatrixWorld(true);v1.copy(h1).sub(drake.g.position).applyAxisAngle(v2.set(0,1,0),drake.g.rotation.y).add(drake.g.position);drake.head.lookAt(v1);drake.head.scale.setScalar(1.12)
    h0.applyAxisAngle(v2,drake.g.rotation.y).add(drake.g.position);if(h0.y>drake.g.position.y)for(let i=0;i<(phone?1:3);i++)ember(h0.x+(Math.random()-.5)*1.4,h0.y+(Math.random()-.5),h0.z+(Math.random()-.5)*1.4,1.7);if(t>1.95){drake.t=-1;drake.g.visible=false}
  }
  const pale=c=>c.map(x=>Math.min(1,x*.5+.5)),floor=(x,z)=>roamLand.floor(x,z)
  function hit(x,y,z,dx,dz,heavy,few){
    const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;put(1,x,y,z,heavy?1.25:.75,.14,pale(tint));put(5,x,y,z,heavy?2.5:1.5,.16,[1,.93,.75]);if(!few){put(5,x,y,z,heavy?1.9:1.1,.2,tint);if(heavy){put(3,x,y-.9,z,1.9,.25,pale(tint),{grow:2});ember(x,y,z,1.3)}}
    for(let i=0,n=few?3:heavy?12:7;i<n;i++){const v=4+Math.random()*(heavy?11:7);put(0,x,y,z,.028+Math.random()*.02,.18+Math.random()*.22,i%3?[1,.72,.32]:pale(tint),{v:[(dx+(Math.random()-.5)*1.5)*v,(Math.random()*.9-.1)*v,(dz+(Math.random()-.5)*1.5)*v],g:16})}
  }
  function dust(x,z,n,spread=1,size=.7){const y=floor(x,z);for(let i=0;i<n;i++){const a=i/n*TAU+Math.random(),v=spread*(1.5+Math.random()*2.4);put(2,x+Math.cos(a)*spread*.35,y+.25,z+Math.sin(a)*spread*.35,size*(.6+Math.random()*.7),.55+Math.random()*.5,[.88,.79,.63],{v:[Math.cos(a)*v,.5+Math.random()*1.1,Math.sin(a)*v],drag:3.4,grow:1.5})}}
  // The ground gives way: cracks, a ring of light, thrown stones and dust.
  function slam(x,z,r,color=tint){
    const y=floor(x,z);put(4,x,y+.10,z,r*.85,2.4,color);put(3,x,y+.22,z,r*1.35,.42,color,{grow:2.4});put(3,x,y+.30,z,r*.7,.5,[1,.95,.8],{grow:3,wait:.07});put(1,x,y+.7,z,r*.8,.2,pale(color));dust(x,z,phone?8:15,r*.8,1.0)
    for(let i=0;i<(phone?10:22);i++){const a=Math.random()*TAU,v=2+Math.random()*r*1.4;put(0,x+Math.cos(a)*.6,y+.2,z+Math.sin(a)*.6,.05,.5+Math.random()*.4,[.95,.75,.45],{v:[Math.cos(a)*v,5+Math.random()*6,Math.sin(a)*v],g:19})}
    if(r>3)for(let i=0;i<6;i++){const a=i/6*TAU+.4,q=r*.75;put(6,x+Math.cos(a)*q,floor(x+Math.cos(a)*q,z+Math.sin(a)*q)-.1,z+Math.sin(a)*q,.5+r*.05,.55,color,{wait:.05+i*.02})}
  }
  // The sweep of the steel itself, sampled from the weapon in the hand.
  let trails=[]
  function trail(){
    const N=(phone?10:14)*4,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*2*3),3).setUsage(35048));g.setAttribute('w',new T.BufferAttribute(new Float32Array(N*2*3),3).setUsage(35048));const ix=[];for(let i=0;i<N-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix)
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:5,blendSrc:201,blendDst:205,blendEquation:100,uniforms:{c:{value:new T.Vector3(1,.6,.2)},power:{value:1}},vertexShader:'attribute vec3 w;varying vec3 v;void main(){v=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform vec3 c;uniform float power;varying vec3 v;void main(){float e=v.y,q=v.x*v.z,l=.5+.5*sin(e*46.+sin(e*17.)*3.);float edge=smoothstep(.80,.97,e)*smoothstep(1.,.985,e);float body=e*e*(.30+.38*l);float a=clamp((body*1.7+edge*1.5+.12*e)*q*power,0.,1.);gl_FragColor=vec4(mix(c,vec3(1.),clamp(edge*.8+.35*q*l*e*e,0.,1.))*a,a*.62);}'}));m.frustumCulled=false;m.renderOrder=5;scene.add(m);return {m,N,pts:[]}
  }
  const tip=V(),base=V()
  function sample(tr,m,o,dt,power){
    const life=.20,pole=isPole(m);for(const p of tr.pts)p.t+=dt;tr.pts=tr.pts.filter(p=>p.t<life)
    if(o){o.updateWorldMatrix(true,false);tip.set(0,pole?1.62:1.5,0).applyMatrix4(o.matrixWorld);base.set(0,pole?.22:.10,0).applyMatrix4(o.matrixWorld);const p=tr.last,v=p&&dt>1e-4?tip.distanceTo(p)/dt:0;(tr.last??=V()).copy(tip);tr.k=smooth((v-9)/11);tr.pts.unshift({a:base.clone(),b:tip.clone(),t:0,k:tr.k});if(tr.pts.length>tr.N/4)tr.pts.pop()}else tr.last=null
    const P=tr.pts,pos=tr.m.geometry.attributes.position,w=tr.m.geometry.attributes.w;let n=0;const curve=(a,b,c,d,t,o,k)=>{const t2=t*t,t3=t2*t;return .5*(2*b[o][k]+(c[o][k]-a[o][k])*t+(2*a[o][k]-5*b[o][k]+4*c[o][k]-d[o][k])*t2+(3*b[o][k]-a[o][k]-3*c[o][k]+d[o][k])*t3)}
    for(let i=0;i<P.length-1;i++)for(let j=0;j<4&&n<tr.N;j++){const t=j/4,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],f=1-lerp(b.t,c.t,t)/life,k=lerp(b.k,c.k,t);pos.setXYZ(n*2,curve(a,b,c,d,t,'a','x'),curve(a,b,c,d,t,'a','y'),curve(a,b,c,d,t,'a','z'));pos.setXYZ(n*2+1,curve(a,b,c,d,t,'b','x'),curve(a,b,c,d,t,'b','y'),curve(a,b,c,d,t,'b','z'));w.setXYZ(n*2,f,0,k);w.setXYZ(n*2+1,f,1,k);n++}
    tr.m.visible=n>1;tr.m.geometry.setDrawRange(0,Math.max(0,(n-1)*6));pos.needsUpdate=w.needsUpdate=true;tr.m.material.uniforms.c.value.set(...tint);tr.m.material.uniforms.power.value=power
  }
  function step(dt,m,fighting,power=1){
    if(!fx)return
    if(m&&fighting)m.root.updateMatrixWorld(true);sample(trails[0],m||{suit:{}},fighting&&m?(m.drawn||m.gear):null,dt,power);sample(trails[1],m||{suit:{}},fighting&&m?.second?m.second:null,dt,power)
    if(fighting&&trails[0].k>.35&&dt>.002){const p=trails[0].last,v=Math.random();if(p&&v<(phone?.45:.8)){const P=trails[0].pts[0],q=.55+Math.random()*.45;ember(lerp(P.a.x,P.b.x,q),lerp(P.a.y,P.b.y,q),lerp(P.a.z,P.b.z,q),power>1.2?1.35:.85)}}
    spirits(dt)
    const {a,b,c,d}=fx.geometry.attributes;let n=0
    bits=bits.filter(p=>{p.t+=dt;if(p.t<0)return true;if(p.t>=p.life)return false;const q=Math.exp(-p.drag*dt);p.v[0]*=q;p.v[2]*=q;p.v[1]=p.v[1]*q-p.g*dt;p.x+=p.v[0]*dt;p.y+=p.v[1]*dt;p.z+=p.v[2]*dt;const k=p.t/p.life,s=p.grow?p.size*(p.kind===3?.25+.75*Math.sqrt(k):1+p.grow*k):p.size
      a.setXYZW(n,p.x,p.y,p.z,s);b.setXYZW(n,p.v[0],p.v[1],p.v[2],p.kind);c.setXYZW(n,p.c[0],p.c[1],p.c[2],k);d.setX(n,p.s);n++;return true})
    fx.visible=n>0;fx.geometry.instanceCount=n;a.needsUpdate=b.needsUpdate=c.needsUpdate=d.needsUpdate=true
  }
  // ---------------------------------------------------------------- the eye
  let kick=0,roll=0,cut=null,orbit=0
  const punch=(f,r=0)=>{kick=Math.max(kick,f);roll=r||roll}
  // Real time, so that a frozen world still gets its close-up.
  let reelAt=null
  const shots=[[.35,.10,5.4,0],[2.45,.07,4.6,.5],[-1.75,.16,5.2,-.4],[1.25,.42,6.6,.6],[2.9,.02,4.5,-.5],[-2.3,.30,6.2,.8],[.6,.62,8.2,1.0]]
  // One framing for each stroke of the great art; the last ones look up at what has been called.
  function shoot(i,face,kind){reelAt={face,t:0,s:kind==='leap'?[2.55,.05,7.4,.25]:kind==='hold'?[2.75,.10,9.8,.40]:shots[i%shots.length],kind}}
  function view(c,me,face,real,portrait,clear){
    if(reelAt&&!cut){const r=reelAt;r.t+=real;const [o,p,d0,w]=r.s,a=r.face+o+w*r.t,ty=me.y+(me.mounted?1.6:1.15)+(r.kind==='hold'?2.5:r.kind==='leap'?.7:0);let d=(d0-(r.kind==='hold'?0:r.t*.7))*(portrait?1.22:1);while(d>2.4&&!clear(me.x+Math.sin(a)*d*Math.cos(p),me.z+Math.cos(a)*d*Math.cos(p)))d-=.5
      const x=me.x+Math.sin(a)*d*Math.cos(p),z=me.z+Math.cos(a)*d*Math.cos(p),j=kick*.012;c.position.set(x+(Math.random()-.5)*j,Math.max(me.y+.55+Math.sin(p)*d,floor(x,z)+.4)+(Math.random()-.5)*j,z);c.lookAt(me.x,ty,me.z)}
    const wide=portrait?66:55;kick=Math.max(0,kick-real*kick*7-real*.6);roll-=roll*Math.min(1,real*8);let f=wide+kick+(reelAt?reelAt.kind==='hold'?9:4:0)
    if(cut){cut.t+=real;const k=clamp(cut.t/cut.time);if(k>=1){const go=cut.go;cut=null;go?.()}else{const a=face+.62-.5*smooth(k),d=lerp(portrait?3.0:2.7,portrait?2.3:1.85,smooth(k)),y=me.y+(me.mounted?.9:0);c.position.set(me.x+Math.sin(a)*d,Math.max(y+.85+.25*k,floor(me.x+Math.sin(a)*d,me.z+Math.cos(a)*d)+.3),me.z+Math.cos(a)*d);c.lookAt(me.x-Math.sin(face+Math.PI/2)*(portrait?0:.45),y+1.42,me.z-Math.cos(face+Math.PI/2)*(portrait?0:.45));f=46}}
    if(roll&&!cut)c.rotateZ(roll);if(Math.abs(c.fov-f)>.02){c.fov=f;c.updateProjectionMatrix()}c.updateMatrixWorld()
  }
  // ---------------------------------------------------------------- the sound of it
  let noise,lastHit=0
  function play(kind){
    if(typeof sound==='undefined'||!sound||!audio||audio.state!=='running')return;const t=audio.currentTime;if(kind==='hit'){if(t-lastHit<.045)return;lastHit=t}
    if(!noise){noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    const hiss=(type,f0,f1,len,v,q=1)=>{const s=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(audio.destination);s.start(t,Math.random()*.5);s.stop(t+len)}
    const ring=(type,f0,f1,len,v)=>{const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len)}
    if(kind==='swing')hiss('bandpass',420+Math.random()*200,2100,.17,.16,1.4)
    else if(kind==='hit'){hiss('lowpass',3200,500,.10,.30);ring('sine',170+Math.random()*40,48,.13,.34);ring('triangle',2300+Math.random()*900,1900,.09,.035)}
    else if(kind==='heavy'){hiss('lowpass',4200,260,.26,.42);ring('sine',150,34,.32,.55);ring('square',1650,1500,.16,.025)}
    else if(kind==='clang'){for(const f of [2140,3170,4530])ring('triangle',f,f*.985,.45,.06);hiss('highpass',5000,3000,.08,.14)}
    else if(kind==='boom'){ring('sine',96,24,.95,.8);hiss('lowpass',1400,90,.8,.5)}
    else if(kind==='charge'){ring('sawtooth',70,420,.7,.07);hiss('bandpass',300,3600,.7,.16,2)}
  }
  // ---------------------------------------------------------------- chains
  const style=m=>{const w=m.suit.weapon;return w==='spear'?'spear':isPole(m)?'pole':w==='swords'?'dual':'blade'}
  const chain={pole:['n1','n2','n4','n1','n5','n6'],spear:['n3','n2','flurry','n4','n5','n6'],dual:['n1','n2','n3','n4','flurry','n6'],blade:['n1','n2','n3','n1','n4','n6']}
  const charges=['launch','stun','launch','whirl','rush','down']
  const arts={pole:['rush','n4','n1','n2','launch','whirl','down'],spear:['rush','flurry','n4','flurry','launch','whirl','down'],dual:['flurry','n4','rush','n1','n2','whirl','down'],blade:['rush','n1','n2','n4','launch','whirl','down']},mountedArt=['n1','n2','n1','n2','n1','n2','n5']
  // Some heroes are known by their own colour.
  const known={관우:['dragon',[.12,1,.50]],장비:['bolt',[.62,.36,1]],조운:['ice',[.36,.80,1]],유비:['gold',[1,.76,.25]],마초:['ice',[.62,.92,1]],황충:['fire',[1,.50,.12]],여포:['bolt',[1,.16,.34]],제갈량:['bolt',[.45,.75,1]],손책:['fire',[1,.30,.10]],손권:['fire',[1,.55,.14]],주유:['fire',[1,.26,.10]],조조:['bolt',[.55,.38,1]],전위:['rock',[1,.58,.22]],허저:['rock',[1,.66,.26]],하후돈:['fire',[1,.22,.14]]},kindOf={군주:'gold',창병:'ice',기병:'fire',궁병:'fire',방패병:'rock',책사:'bolt'}
  function dress(name,role){[nature,tint]=known[name]||[kindOf[role]||'fire',hue[role]||[1,.62,.2]]}
  const hue={군주:[1,.74,.22],창병:[.25,.85,1],기병:[1,.42,.12],궁병:[1,.28,.16],방패병:[.95,.66,.3],책사:[.66,.42,1]}
  return {moves,sheen,dressRig:m=>sheen(m,true),dress,ember,crescent,erupt,summon,shoot,cutaway(){reelAt=null},shade(v){gloomTo=v},get nature(){return nature},pose,still,rest,build,step,view,play,hit,dust,slam,put,punch,style,chain,charges,arts,mountedArt,hue,phone,
    set tint(c){tint=c},get tint(){return tint},close(time,go){cut={t:0,time,go}},get cut(){return !!cut},
    clear(){bits=[];cut=null;reelAt=null;gloom=gloomTo=0;if(drake){drake.t=-1;drake.g.visible=false;dark.visible=false}kick=roll=0;for(const t of trails){t.pts=[];t.last=null;t.m.visible=false}if(fx)fx.visible=false},get ready(){return !!fx},get count(){return bits.length}}
})()
