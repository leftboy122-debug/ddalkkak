// Single combat: two mounted officers, played out between the armies. The outcome is settled
// by their strength before the first charge; the scene only decides how it looks.
const duelGap=a=>sortie==='life'&&chief()?.force?a.force+a.level*2+(gear(a).duel||0)+(a.id===lead&&hasArt(lead,'일기')?12:0)-chief().force-chief().level*2-(gear(heroes[chief().id]||{}).duel||0):a.force+a.level*2+(gear(a).duel||0)-Math.min(126,80+difficulty()*3)
const duelOdds=a=>{const n=duelGap(a);return n>=25?'압도':n>=8?'우세':n>=0?'호각':n>-15?'열세':'위험'}
const duelPairs={
  '관우|화웅':['술이 식기 전에 돌아가겠다고 약속하고 왔다.','허풍은 저승에서 떨어라. 내 칼에 이미 장수 넷이 누웠다!'],
  '관우|안량':['저 깃발 아래 앉은 자의 목이 비싸 보이는군.','누가 겁도 없이 군영 한가운데로 말을 모느냐!'],
  '관우|문추':['안량의 뒤를 따를 셈인가. 길은 하나 비워 두었다.','형제의 원수! 그 긴 수염부터 잘라 주마!'],
  '관우|방덕':['관을 메고 왔다 들었다. 용기만은 기억해 주지.','오늘 이 관에 누울 자가 둘 중 하나인 건 분명하지!'],
  '관우|황충':['노장이여, 활을 두고 온 것은 나를 가볍게 본 것인가.','늙은 손이 떨리는지 네 눈으로 보아라!'],
  '관우|서황':['옛 벗이라도 전장에서는 칼이 먼저 인사하는군.','사사로운 정으로 나랏일을 그르칠 수는 없소, 운장!'],
  '장비|여포':['성 셋 가진 종놈아! 연인 장비가 여기 있다!','또 그 고리눈이냐. 오늘은 입부터 다물게 해 주마!'],
  '장비|마초':['비단옷 입은 마초야, 밤새워 싸울 횃불은 챙겨 왔느냐!','시골 백정이 서량의 창을 알아보기나 하겠느냐!'],
  '장비|장합':['진흙탕에 빠져도 봐주지 않는다!','산을 등지면 네 고함도 메아리일 뿐이다!'],
  '유비|여포':['봉선, 원문에서 쏜 화살의 은혜는 이 칼로 갚겠소.','귀 큰 놈아! 네놈이 가장 못 믿을 놈이다!'],
  '조운|문추':['상산 조자룡, 이 다리는 내어 줄 수 없소!','젖비린내 나는 녀석이 공손찬을 살리겠다고?'],
  '조운|하후은':['등에 진 그 검, 주인을 잘못 만났군.','이 청강검이 누구 것인지 알고 하는 소리냐!'],
  '손책|태사자':['항우라 불리는 이 몸을 상대할 자가 겨우 하나냐?','하나면 넉넉하지! 태사자가 여기 있다!'],
  '태사자|손책':['그대가 손책이오? 투구 하나쯤은 받아 가겠소.','좋다! 이런 상대를 기다렸다!'],
  '감녕|능통':['방울 소리가 들리면 비키라고 배우지 못했나?','아버지의 원수! 오늘은 술자리가 아니다!'],
  '황충|하후연':['늙은 말은 길을 알고, 늙은 활은 과녁을 알지.','정군산이 네 무덤이 될 것이다, 늙은이!'],
  '허저|마초':['갑옷은 무겁다. 벗고 하자!','호치라더니 정말 정신 나간 호랑이로구나!'],
  '여포|장비':['시끄러운 놈, 방천화극으로 목청을 끊어 주마.','아비를 셋이나 둔 놈이 할 말이냐!'],
  '여포|관우':['적토마가 네 피를 밟고 싶어 하는군.','그 말, 주인을 바꿀 때가 되었다.'],
  '여포|유비':['셋이 함께 덤벼도 좋다!','오늘은 나 혼자로 충분하오.'],
  '하후돈|여포':['한 눈이면 너 하나 보기에 충분하다!','남은 눈마저 받아 가마!'],
  '전위|여포':['주공께 가려면 이 쌍극을 넘어라!','힘만 센 놈이 제일 베기 쉽지!']
}
const duelCalls=[
  ['병사들 뒤에 숨지 말고 앞으로 나와라!','좋다. 내 칼끝을 피할 수 있다면 이 길을 내주마!'],
  ['우리 둘이면 충분하다. 병사들 피는 아끼자!','말은 그럴듯하군. 창도 그만큼 날카로운지 보자!'],
  ['북을 멈춰라! 이 싸움은 내가 맡는다.','제 발로 걸어온 공훈을 마다할 까닭이 없지!'],
  ['네 이름을 내 창끝에 새기러 왔다!','새길 자리가 남아 있을 때 돌아가는 게 좋을 거다!'],
  ['이 진을 연 장수가 그대인가. 한 수 청하겠다.','예를 아는 자로군. 예를 갖춰 베어 주마!']
]
const duelDares=['거기 장수! 뒤에서 깃발만 흔들지 말고 나와 겨뤄 보자!','이 전장에서 나를 상대할 자가 하나는 있겠지. 네가 그 하나냐?','병사를 더 죽일 것 없다. 너와 나, 말 위에서 끝내자!']
const duelTaunts=[['제법이군!','아직 숨도 안 찼다!'],['이 창이 보이느냐!','보이고말고. 느려서 하품이 난다!'],['그 정도로 장수라 할 수 있나!','말보다 말발굽이 빨라야 할 거다!'],['좋다, 이제야 피가 끓는군!','나도 마찬가지다. 다시 오너라!']]
const duelWins=['적장은 들어라! 이것으로 승부는 끝났다. 칼을 버린 자는 쫓지 않겠다!','좋은 싸움이었다. 그대의 이름은 기억해 두지.','적장을 꺾었다! 북을 울려라!']
const duelLosses=['이런, 창대가 부러졌구나! 다음에는 이렇게 물러나지 않는다.','손이 저려 고삐를 놓칠 뻔했군……. 오늘은 네가 이겼다.']
const duelFoeWins=['하하하! 돌아가서 전해라. 이 진은 넘을 수 없다고!','도망치는 등은 베지 않는다. 더 강해져서 오너라.']
const duelFoeLosses=['이럴 수가……. 내가…… 말에서 떨어지다니.','졌다. 그대의 창은…… 진짜로군.']

const duelStage=(()=>{
  // Each key: time, upper arm x, upper arm z, elbow x, weapon x, weapon z, twist, lean
  const ready=[-.72,-.24,-1.02,.5,.24,-.12,.02],level=[-.5,-.2,-1.2,1.3,.02,-.2,.14]
  const moves={
    slash:[[0,...ready],[.34,-2.35,-.35,-.8,-.75,.35,-.55,-.12],[.52,-1.35,-.1,-.22,1.55,.05,.4,.34],[.7,-.75,.1,-.35,2.15,-.2,.6,.3],[1,...ready]],
    thrust:[[0,...level],[.32,.35,-.25,-1.95,1.3,.04,-.6,.02],[.5,-1.42,-.12,-.12,1.5,0,.48,.42],[.68,-1.35,-.12,-.2,1.5,0,.45,.36],[1,...ready]],
    sweep:[[0,...ready],[.36,-1.2,-1.35,-.7,1.1,1.15,-.85,0],[.54,-1.35,.15,-.25,1.45,-.5,.75,.22],[.72,-1.1,.35,-.4,1.4,-1.0,.95,.16],[1,...ready]],
    guard:[[0,...ready],[.3,-1.62,-.1,-1.05,.25,1.3,.15,-.06],[.62,-1.5,-.1,-1.2,.05,1.42,.2,-.16],[1,...ready]],
    hurt:[[0,...ready],[.22,-.5,-.75,-.6,-.3,.7,-.35,-.5],[.6,-.55,-.5,-.8,.1,.5,-.2,-.3],[1,...ready]],
    raise:[[0,...ready],[.4,-2.95,-.18,-.12,-.1,.02,0,-.1],[1,-2.95,-.18,-.12,-.1,.02,0,-.1]],
    fall:[[0,...ready],[.25,-1.9,-.9,-.3,-.6,.9,-.3,-.5],[1,-2.2,-1.1,-.25,.4,1.5,-.2,-.25]],
    charge:[[0,...ready],[.4,...level],[1,...level]]
  }
  const ease=t=>t*t*(3-2*t),clamp=x=>Math.min(1,Math.max(0,x))
  function mount(m){
    // Swordsmen and archers draw a real blade for the occasion.
    if(m.drawn!==undefined)return
    const w=m.suit.weapon
    m.drawn=null
    if(['glaive','serpent','spear','halberd'].includes(w))return
    const steel=new T.MeshStandardMaterial({color:0xd4dde2,metalness:.95,roughness:.22}),gilt=new T.MeshStandardMaterial({color:0xb98a42,metalness:.85,roughness:.35}),wrap=new T.MeshStandardMaterial({color:0x5e1a16,roughness:.7})
    const g=new T.Group(),bit=(geo,mat,y)=>{const q=new T.Mesh(geo,mat);q.position.y=y;q.castShadow=true;g.add(q)}
    bit(new T.CylinderGeometry(.030,.044,.92,4,1).scale(.26,1,1),steel,.56)
    bit(new T.BoxGeometry(.016,.78,.010),gilt,.50)
    bit(new T.ConeGeometry(.030,.15,4).scale(.26,1,1),steel,1.095)
    bit(new T.BoxGeometry(.045,.026,.19),gilt,.09)
    for(const s of [-1,1]){const q=new T.Mesh(new T.ConeGeometry(.018,.085,6),gilt);q.position.set(0,.125,s*.09);q.rotation.x=s*.5;g.add(q)}
    bit(new T.SphereGeometry(.026,10,8),gilt,.095)
    bit(new T.CylinderGeometry(.015,.015,.17,8),wrap,0)
    bit(new T.SphereGeometry(.024,10,8),gilt,-.1)
    m.gear.parent.add(g)
    m.drawn=g
  }
  function pose(el,m,ms){
    mount(m)
    const act=el.act||{kind:'charge',at:ms,time:1,rest:true},keys=act.rest?null:moves[act.kind]
    const k=act.rest?0:clamp((ms-act.at)/act.time)
    let v
    if(!keys)v=el.classList.contains('moving')?level:ready
    else{
      const i=Math.max(0,keys.findLastIndex(q=>q[0]<=k)),a=keys[i],b=keys[Math.min(keys.length-1,i+1)],t=b===a?0:ease((k-a[0])/(b[0]-a[0]))
      v=a.slice(1).map((x,n)=>x+(b[n+1]-x)*t)
      if(k>=1&&!act.hold)el.act=null
    }
    m.held=(m.held||v).map((x,n)=>x+(v[n]-x)*(keys?.8:.16))
    const [ax,az,ex,gx,gz,twist,lean]=m.held,{arm,elbow}=m.arms.find(a=>a.s===-1)
    arm.rotation.set(ax,0,az)
    elbow.rotation.set(ex,.12,0)
    m.body.rotation.y+=twist
    m.body.rotation.x+=lean
    m.neck.rotation.y-=twist*.7
    elbow.updateMatrix()
    arm.updateMatrix()
    m.gear.position.set(m.grip[0],m.grip[1],m.grip[2]).applyMatrix4(elbow.matrix).applyMatrix4(arm.matrix)
    m.gear.rotation.set(gx,0,gz)
    if(m.drawn){
      m.drawn.position.copy(m.gear.position)
      m.drawn.rotation.copy(m.gear.rotation)
      m.gear.scale.setScalar(.001)
    }
    const {person,ride}=m
    person.rotation.set(0,0,0)
    if(!ride)return
    // Rearing turns horse and rider about the hind hooves.
    const up=act.kind==='raise'&&!act.rest?.52*Math.sin(Math.PI*clamp(k*1.15))**.7:0
    if(up){
      const c=Math.cos(up),s=Math.sin(up),y=ride.body.position.y,py=person.position.y
      ride.body.rotation.x-=up
      ride.body.position.set(0,y*c+.6*s,-.6+.6*c-y*s)
      person.rotation.x=-up*.72
      person.position.y=py*c+.58*s
      person.position.z=-.6+.58*c-py*s
      for(const l of ride.legs){l.thigh.rotation.x+=l.front?-.75:up;l.knee.rotation.x+=l.front?1.35:0}
    }else ride.body.position.x=ride.body.position.z=0
    if(act.kind==='fall'&&!act.rest){
      const t=clamp((k-.18)/.6),drop=t*t,side=ease(t),near=el.classList.contains('faceLeft')?1:-1
      // Thrown backwards over the crupper, landing clear of the horse on the near side.
      person.rotation.x=-1.5*side
      person.rotation.z=-.22*side*near
      person.position.x=1.12*side*near
      person.position.z=-.55*side
      person.position.y+=(.17-person.position.y)*drop+.35*Math.sin(Math.PI*t)
      for(const l of m.legs){
        const ease2=(o,x,y,z)=>o.rotation.set(o.rotation.x+(x-o.rotation.x)*side,o.rotation.y+(y-o.rotation.y)*side,o.rotation.z+(z-o.rotation.z)*side)
        ease2(l.leg,l.s>0?-.5:-.12,0,l.s*.16);ease2(l.shin,l.s>0?.9:.25,0,0)
      }
      if(k>.82)for(const g of [m.drawn,m.gear])g?.scale.setScalar(.001)
    }
  }
  // ------------------------------------------------------------ light, dust and steel
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.id='duelFx'
  // Dust is one soft puff, tinted to the ground.
  const puff=document.createElement('canvas')
  puff.width=puff.height=64
  function tint(c){const g=puff.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);g.clearRect(0,0,64,64);r.addColorStop(0,c+'d0');r.addColorStop(.45,c+'66');r.addColorStop(1,c+'00');g.fillStyle=r;g.fillRect(0,0,64,64)}
  let bits=[],arcs=[],white=0,frame=0,last=0,host
  const rand=(a,b)=>a+Math.random()*(b-a)
  function spray(x,y,n,s,kind='spark'){for(let i=0;i<n;i++){const a=rand(0,6.283),v=s*rand(.8,5);bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(kind==='spark'?s:0),age:0,life:rand(.2,.65),kind,size:s*rand(.003,.0075)})}}
  function paint(now){
    frame=requestAnimationFrame(paint)
    const dt=Math.min(.05,(now-last)/1000||0),w=host.clientWidth,h=host.clientHeight,d=Math.min(1.5,devicePixelRatio||1)
    last=now
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
    ctx.setTransform(d,0,0,d,0,0)
    ctx.clearRect(0,0,w,h)
    for(const el of host.querySelectorAll('.moving')){
      const r=el.getBoundingClientRect(),b=host.getBoundingClientRect()
      if(Math.random()<.75)bits.push({x:(r.left+r.right)/2-b.left+rand(-.4,.4)*r.height,y:r.bottom-b.top+rand(-.02,.03)*r.height,vx:rand(-.3,.3)*r.height,vy:-rand(.05,.3)*r.height,age:0,life:rand(.5,1.1),kind:'dust',size:r.height*rand(.05,.12)})
    }
    bits=bits.filter(b=>{
      b.age+=dt
      if(b.age>=b.life)return false
      const k=1-b.age/b.life
      b.x+=b.vx*dt;b.y+=b.vy*dt
      if(b.kind==='dust'){const r=b.size*(3.4-k*1.6);ctx.globalAlpha=k*.42;ctx.drawImage(puff,b.x-r,b.y-r,r*2,r*2)}
      else{b.vy+=900*dt;ctx.globalAlpha=k;ctx.globalCompositeOperation='lighter';ctx.strokeStyle=k>.5?'#fff6c8':'#ff9d2e';ctx.lineWidth=b.size*2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*.03,b.y-b.vy*.03);ctx.stroke();ctx.globalCompositeOperation='source-over'}
      return true
    })
    arcs=arcs.filter(a=>{
      const t=(now-a.at)/a.time
      if(t<0)return true
      if(t>=1)return false
      const o=1-(1-Math.min(1,t*2.4))**3,f=Math.min(1,(1-t)*2),r=a.r,span=2.5*o
      ctx.save();ctx.translate(a.x,a.y);ctx.scale(a.flip?-1:1,1);ctx.rotate(a.turn);ctx.globalCompositeOperation='lighter'
      for(const [c,q,o2] of [[a.color,.34,.55],[a.color,.22,.8],['#fffaf0',.1,1]]){
        // A blade of light, thin at both ends.
        ctx.globalAlpha=f*o2;ctx.fillStyle=c;ctx.beginPath()
        for(let i=0;i<=24;i++){const u=i/24,b=-.6+span*u;ctx.lineTo(r*Math.cos(b),r*Math.sin(b)*.8)}
        for(let i=24;i>=0;i--){const u=i/24,b=-.6+span*u,z=r*(1-q*Math.sin(Math.PI*u**1.5));ctx.lineTo(z*Math.cos(b),z*Math.sin(b)*.8)}
        ctx.fill()
      }
      ctx.restore()
      if(t<.3){const g=ctx.createRadialGradient(a.x,a.y,0,a.x,a.y,r);g.addColorStop(0,'#fff');g.addColorStop(.25,a.color);g.addColorStop(1,'#0000');ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-t*3.3;ctx.fillStyle=g;ctx.fillRect(a.x-r,a.y-r,r*2,r*2);ctx.globalCompositeOperation='source-over'}
      return true
    })
    ctx.globalAlpha=1
    if(white>0){ctx.fillStyle=`rgba(255,250,235,${white})`;ctx.fillRect(0,0,w,h);white-=dt*2.6}
  }
  return {pose,
    open(el){host=el;tint(el.dataset.dust);bits=[];arcs=[];white=0;host.append(canvas);last=performance.now();frame=requestAnimationFrame(paint)},
    close(){cancelAnimationFrame(frame);canvas.remove()},
    clash(x,y,s,o={}){spray(x,y,o.heavy?46:22,s);arcs.push({x,y,r:s*(o.heavy?.82:.5),at:performance.now(),time:o.heavy?520:330,color:o.color||'#ffc04d',turn:rand(-1.2,.4),flip:Math.random()<.5});if(o.heavy)white=.62}}
})()

// play({a,b,win,lines}) runs the whole bout and resolves when the curtain falls.
async function duelScene({a,b,win,lines}){
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,root=document.createElement('section')
  const climate=fieldClimate(),plate={snow:'snow',desert:'desert',dusk:'steppe'}[climate]||'plain'
  let skipped=calm,nudge=null
  const wait=ms=>skipped?Promise.resolve():new Promise(done=>{const t=setTimeout(done,ms);skipWaits.push(()=>{clearTimeout(t);done()})})
  let skipWaits=[]
  root.id='duel'
  root.dataset.dust={snow:'#eef4fa',desert:'#d9b27c'}[climate]||'#b59a70'
  root.setAttribute('aria-label','일기토')
  const side=(u,k)=>`<div class="duelist ${k}"><img src="${face(u.id)}" alt=""><div><b>${u.name}</b><span class="vigour"><i></i></span><small>${u.role}</small></div></div>`
  root.innerHTML=`<div class="duelSky"><img src="assets/set-${plate}.webp" alt=""></div><div class="duelCast"></div>
    <div class="duelTop">${side(a,'west')}<strong>일기토</strong>${side(b,'east')}</div><div class="bout" hidden></div>
    <div class="duelSay" hidden><img alt=""><p><b></b><span></span></p></div><button class="duelSkip">건너뛰기</button>`
  $('#game').append(root)
  const cast=root.querySelector('.duelCast'),bars=root.querySelectorAll('.vigour i'),say=root.querySelector('.duelSay'),label=root.querySelector('.bout')
  const skip=()=>{skipped=true;for(const f of skipWaits.splice(0))f()}
  root.querySelector('.duelSkip').onclick=e=>{e.stopPropagation();skip()}
  root.onclick=()=>nudge?.()
  const lane={east:74,west:81},men=[a,b].map((u,i)=>{
    const el=makeActor(u.id,true)
    el.querySelector('b').textContent=''
    el.dataset.look=i?a.id:b.id
    el.dataset.phase=i*.37
    if(i)el.classList.add('faceLeft')
    el.strike=duelStage.pose
    el.style.left=(i?112:-12)+'%';el.style.top=(i?lane.west:lane.east)+'%'
    cast.append(el)
    return el
  })
  if(a.id===b.id)for(const el of men)delete el.dataset.look
  stage3D.start(root)
  duelStage.open(root)
  const metre=()=>men[0].offsetHeight/2.54/(root.clientWidth||1)*100
  const act=(i,kind,time=620,hold=false)=>men[i].act={kind,at:performance.now(),time,hold}
  const ride=(i,x,y,o={})=>{
    const el=men[i],from=[parseFloat(el.style.left),parseFloat(el.style.top)],bend=o.via?[from,...o.via,[x,y]]:[from,[x,y]]
    if(skipped){el.style.left=x+'%';el.style.top=y+'%';return Promise.resolve()}
    const {frames,duration}=trail(el,bend,{pace:7.2,longest:2.1,...o})
    el.classList.add('moving')
    const run=el.animate(frames,{duration,fill:'forwards'})
    const end=()=>{el.style.left=x+'%';el.style.top=y+'%';run.cancel();el.classList.remove('moving')}
    return Object.assign(Promise.race([run.finished.catch(()=>{}),new Promise(done=>skipWaits.push(done))]).then(end),{duration})
  }
  const spot=()=>{
    const r=root.getBoundingClientRect(),q=men.map(e=>e.getBoundingClientRect()),s=q[0].height
    return [((q[0].left+q[0].right+q[1].left+q[1].right)/4)-r.left,(q[0].bottom+q[1].bottom)/2-r.top-s*.66,s]
  }
  const jolt=n=>!calm&&root.animate([[0,0],[-n,n*.5],[n,-n*.6],[-n*.5,-n*.4],[0,0]].map(([x,y])=>({transform:`translate(${x}px,${y}px)`})),{duration:260})
  const vigour=[100,100]
  const hurt=(i,n)=>{vigour[i]=Math.max(i===(win?1:0)?0:12,vigour[i]-n);bars[i].style.width=vigour[i]+'%'}
  const clash=o=>{if(skipped)return;const [x,y,s]=spot();duelStage.clash(x,y,s,o);jolt(o?.heavy?16:6);tone(o?.heavy?92:rnd()<.5?1180:990);setTimeout(()=>tone(o?.heavy?62:1480),45)}
  let seed=a.id*131+b.id*17+(round||0)*7+(selected||0)+1
  const rnd=()=>(seed=(seed*16807+11)%2147483647)/2147483647,one=l=>l[Math.floor(rnd()*l.length)]
  async function speak(i,text){
    if(skipped)return
    const u=i?b:a
    say.hidden=false
    say.classList.toggle('east',!!i)
    say.querySelector('img').src=face(u.id)
    say.querySelector('b').textContent=u.name
    say.querySelector('span').textContent=text
    men.forEach((el,n)=>el.classList.toggle('speaking',n===i))
    await Promise.race([wait(1500+text.length*62),new Promise(done=>nudge=done)])
    nudge=null
    say.hidden=true
    men[i].classList.remove('speaking')
  }
  async function bout(n){
    label.textContent=`제${n}합`
    label.hidden=false
    label.getAnimations().forEach(x=>x.cancel())
    label.animate([{opacity:0,transform:'translate(-50%,-50%) scale(1.7)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.25},{opacity:1,transform:'translate(-50%,-50%) scale(1)',offset:.75},{opacity:0,transform:'translate(-50%,-50%) scale(.94)'}],{duration:820,fill:'forwards'})
    tone(196)
    await wait(560)
  }
  let facing=1 // the first officer looks east
  const home=()=>[facing>0?24:76,facing>0?76:24]
  function turn(){facing=-facing;men[0].classList.toggle('faceLeft',facing<0);men[1].classList.toggle('faceLeft',facing>0)}
  // Riders always pass weapon side to weapon side: eastward on the far lane.
  async function pass(final){
    const from=home(),far=facing>0?0:1,near=1-far,to=[from[1],from[0]],runs=[]
    for(const i of [far,near]){act(i,'charge',900,true);runs[i]=ride(i,to[i],i===far?lane.east:lane.west,{finish:!final})}
    const meet=(runs[0].duration||900)*.5
    await wait(Math.max(0,meet-300))
    const strong=final?win?0:1:-1,kinds=['slash','thrust','sweep']
    men.forEach((el,i)=>act(i,final?i===strong?'slash':'guard':one(kinds),580))
    await wait(290)
    clash({heavy:!!final,color:final?'#ff6a3c':undefined})
    if(final){
      const weak=1-strong
      // Time stops on the deciding stroke.
      if(!skipped){for(const el of men)for(const x of el.getAnimations()){x.playbackRate=.06}await wait(420);for(const el of men)for(const x of el.getAnimations())x.playbackRate=1}
      act(weak,'hurt',700)
      hurt(weak,100)
    }else{
      const r=rnd(),i=r<.3?(win?1:0):r<.5?(win?0:1):-1
      if(i>=0){act(i,'hurt',560);hurt(i,18+rnd()*10)}else for(const n of [0,1])hurt(n,5+rnd()*5)
    }
    await Promise.all(runs)
    turn()
    await wait(final?250:820)
  }
  async function lock(){
    const gap=Math.min(17,1.32*metre()),far=facing>0?0:1,at=i=>50+(i===0?-1:1)*facing*gap
    await Promise.all([0,1].map(i=>ride(i,at(i),i===far?76.5:79,{pace:4.6})))
    const n=3+Math.floor(rnd()*2)
    for(let k=0;k<n;k++){
      const i=k%2^(rnd()<.25),kind=one(['slash','sweep','thrust'])
      act(i,kind,540);act(1-i,k===n-1&&rnd()<.6?'hurt':'guard',560)
      await wait(280)
      clash()
      hurt(1-i,men[1-i].act?.kind==='hurt'?14:4)
      await wait(250)
    }
    // They ride on past each other and wheel about.
    const back=home()
    await Promise.all([0,1].map(i=>ride(i,back[1-i],i===far?lane.east:lane.west,{pace:5.4})))
    turn()
    await wait(780)
  }
  await wait(60)
  await Promise.all([ride(0,24,lane.east,{pace:4.4,longest:2.4}),ride(1,76,lane.west,{pace:4.4,longest:2.4})])
  const pair=lines||duelPairs[a.name+'|'+b.name]||one(duelCalls)
  await speak(0,pair[0]);await speak(1,pair[1])
  const plan=one([['pass','lock','pass'],['pass','pass','lock'],['lock','pass','pass']])
  for(let i=0;i<plan.length;i++){
    if(skipped)break
    await bout(i+1)
    await(plan[i]==='pass'?pass():lock())
    if(i===1){const t=one(duelTaunts);await speak(0,t[0]);await speak(1,t[1])}
  }
  if(!skipped)await bout(plan.length+1)
  await pass(true)
  const best=win?0:1,worst=1-best
  vigour[worst]=win?0:12;bars[worst].style.width=vigour[worst]+'%'
  if(win)act(1,'fall',900,true)
  else ride(0,facing>0?-22:122,facing>0?lane.west:lane.east,{pace:6})
  tone(win?131:98)
  await wait(win?950:700)
  act(best,'raise',1700)
  await wait(900)
  label.textContent=win?'승리':'패배'
  label.className='bout end'+(win?'':' lost')
  label.getAnimations().forEach(x=>x.cancel())
  if(!skipped)label.animate([{opacity:0,transform:'translate(-50%,-50%) scale(2.4)'},{opacity:1,transform:'translate(-50%,-50%) scale(1)'}],{duration:320,easing:'ease-out'})
  label.hidden=false
  tone(win?523:147);setTimeout(()=>tone(win?784:110),170)
  if(win)await speak(1,one(duelFoeLosses))
  await speak(best,win?one(duelWins):one(duelFoeWins))
  if(!win&&!skipped)await speak(0,one(duelLosses))
  await wait(300)
  stage3D.stop()
  duelStage.close()
  root.remove()
}
async function fightDuel(u,foeUnit,lines){
  duelled=true
  locked=true
  const win=duelGap(u)>=0
  wonDuel=win
  await duelScene({a:u,b:foeUnit,win,lines})
  locked=false
  hit(win?u:foeUnit,win?foeUnit:u,win?foeUnit.hp:Math.min(38,u.hp-1),win?'일기토':undefined)
  return win
}
// A proud commander calls out the officer beside them, once.
async function duelDare(enemy){
  if(!enemy.boss||duelled||enemy.asked||delegated||!enemy.hp)return
  const u=alive(false).filter(a=>distance(a.pos,enemy.pos)===1).sort((x,y)=>duelGap(y)-duelGap(x))[0]
  if(!u)return
  enemy.asked=true
  const pair=duelPairs[u.name+'|'+enemy.name],dare=pair?pair[1]:duelDares[(enemy.id+round)%duelDares.length]
  center(enemy.pos)
  const yes=await new Promise(done=>{
    const el=document.createElement('div')
    el.id='dare'
    el.innerHTML=`<div><img src="${face(enemy.id)}" alt=""><p><b>${enemy.name}의 도전</b><span>“${dare}”</span><small>${u.name} · 승산 ${duelOdds(u)}</small></p><button>받아들인다</button><button class="quiet">물러선다</button></div>`
    $('#battle').append(el)
    el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{el.remove();done(!i)})
  })
  if(yes)await fightDuel(u,enemy,pair||[one2(duelCalls)[0],dare])
  else $('#log').textContent=`${u.name}${josa(u.name,'이','가')} 도전을 물리치고 진형을 지켰다.`
  if(yes)await pause(battleEffects.remaining())
}
const one2=l=>l[(selected+round)%l.length]
