// Battle effects share one canvas laid over the visible field. Everything is anchored to
// tiles and re-projected every frame, so blows stay on their target while the map scrolls.
const marched=new WeakMap()
const battleEffects=(()=>{
  const normal={군주:'쌍검',창병:'찌르기',궁병:'화살',기병:'기마참',책사:'기탄',방패병:'방패격'}
  const palette={
    쌍검:'#78dfff',찌르기:'#ffe18c',화살:'#ffedb1',기마참:'#88f9dd',기탄:'#d883ff',방패격:'#ffae57',반격:'#ff8457',
    고무:'#60ffaf',철벽:'#79dfff',횡소:'#ffad48',돌격:'#65f5f4',화전:'#ff621c',낙뢰:'#98bdff',
    인덕:'#ffe28a',청룡참:'#21ffba','장판의 포효':'#ff7247',단기구주:'#cef8ff',백발백중:'#ffe16a',
    서량철기:'#ffb955',팔진도:'#a38bff',적벽화공:'#ff4813',강동결속:'#50e1ff',소패왕:'#ff824e',
    위무지략:'#d982ff',왕좌지재:'#f4d284',북벌:'#67edff',보충:'#81e899',협공:'#ffd84a',인연:'#ff9fb6'
  }
  const skills=new Set(['고무','철벽','횡소','돌격','화전','낙뢰'])
  const arts=new Set(['인덕','청룡참','장판의 포효','단기구주','백발백중','서량철기','팔진도','적벽화공','강동결속','소패왕','위무지략','왕좌지재','북벌'])
  const healing=new Set(['인덕','고무','보충','왕좌지재','인연'])
  const tau=Math.PI*2,still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
  const ease=t=>1-(1-t)**3,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rand=(a,b)=>a+Math.random()*(b-a)
  let canvas,ctx,frame,until=0,plays=[],bits=[],cast={at:-1e4},view={},last=0
  // Soft light sprites are painted once per colour.
  const lights=new Map(),embers=new Set(['#ffd24a','#ff7a14','#d62a08','#ff3a06','#ffab21','#b81c04','#5b4c3c','#3b2b22','#8a6a3e'])
  function light(color){
    let c=lights.get(color)
    if(!c){
      c=document.createElement('canvas');c.width=c.height=64
      const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32)
      r.addColorStop(0,embers.has(color)?color:'#fff');r.addColorStop(.22,color);r.addColorStop(.5,color+'66');r.addColorStop(1,color+'00')
      g.fillStyle=r;g.fillRect(0,0,64,64);lights.set(color,c)
    }
    return c
  }
  const glow=(x,y,r,color,a=1)=>{if(r<=0||a<=0)return;ctx.globalAlpha=clamp(a);ctx.drawImage(light(color),x-r,y-r,r*2,r*2);ctx.globalAlpha=1}
  const pictures=new Map()
  function picture(src){let i=pictures.get(src);if(!i){i=new Image();i.src=src;pictures.set(src,i)}return i}
  function line(points,width,color,a=1){
    ctx.globalAlpha=clamp(a);ctx.beginPath()
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin=ctx.lineCap='round';ctx.stroke();ctx.globalAlpha=1
  }
  function ring(x,y,r,squash,width,color,a=1,from=0,to=tau){
    if(r<=0)return
    ctx.globalAlpha=clamp(a);ctx.beginPath();ctx.ellipse(x,y,r,r*squash,0,from,to);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();ctx.globalAlpha=1
  }
  // A brush-shaped blade of light, sweeping open and thinning away.
  function crescent(x,y,a,r,t,color,wide=1){
    const open=ease(clamp(t*2.6)),fade=clamp((1-t)*1.9),span=2.7*open,thick=r*.42*wide*(1-t*.55)
    ctx.save();ctx.translate(x,y);ctx.rotate(a-1.35);ctx.globalAlpha=fade
    for(const [k,c] of [[1,color],[.62,'#ffffff']]){
      ctx.beginPath();ctx.arc(0,0,r,0,span);ctx.ellipse(0,0,r-thick*k*.25,Math.max(1,r-thick*k),0,span,0,true);ctx.closePath()
      ctx.fillStyle=c;ctx.globalAlpha=fade*(k===1?.9:.95);ctx.fill()
    }
    glow(Math.cos(span)*r,Math.sin(span)*r,r*.42,color,fade)
    ctx.restore()
  }
  function spark(x,y,o={}){bits.push({x,y,vx:0,vy:0,g:0,life:.6,age:0,size:3,color:'#ffe9a0',drag:1.6,kind:'spark',...o})}
  function burst(x,y,n,color,speed,o={}){
    n=Math.round(n*(innerWidth<700?.65:1))
    for(let i=0;i<n;i++){const a=rand(0,tau),v=speed*rand(.25,1);spark(x,y,{vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8,color:i%3?color:'#fff6cf',life:rand(.3,.75),size:rand(1.4,3.4),...o})}
  }
  function flames(x,y,n,s,o={}){
    for(let i=0;i<n;i++)spark(x+rand(-.34,.34)*s,y+rand(-.12,.12)*s,{kind:'fire',vx:rand(-.25,.25)*s,vy:-rand(.6,1.9)*s,life:rand(.4,.95),size:rand(.16,.34)*s,drag:.7,...o})
  }
  const smoke=(x,y,n,s,color='#5b4c3c')=>{for(let i=0;i<n;i++)spark(x+rand(-.3,.3)*s,y+rand(-.1,.1)*s,{kind:'smoke',vx:rand(-.8,.8)*s,vy:-rand(.1,.7)*s,life:rand(.5,1.1),size:rand(.16,.36)*s,color,drag:2.2})}
  function shake(power){
    if(still())return
    const k=power,f=[[0,0],[-k,k*.6],[k*.9,-k*.5],[-k*.6,-k*.6],[k*.4,k*.4],[0,0]]
    $('#board').animate(f.map(([x,y])=>({transform:`translate(${x}px,${y}px)`})),{duration:delegated?140:300})
  }
  function flash(color='#fff',a=.6){view.flash={color,a}}
  function bolt(x,y,top,s,color){
    const go=(x0,y0,x1,y1,w,depth)=>{
      const n=9,p=[x0,y0]
      for(let i=1;i<n;i++)p.push(x0+(x1-x0)*i/n+rand(-.20,.20)*s,y0+(y1-y0)*i/n+rand(-.05,.05)*s)
      p.push(x1,y1);line(p,w*3.2,color,.35);line(p,w,'#f4fbff')
      if(depth)for(const i of [3,5,6])go(p[i*2],p[i*2+1],p[i*2]+rand(-1.1,1.1)*s,p[i*2+1]+rand(.4,1.1)*s,w*.4,0)
    }
    go(x+rand(-.5,.5)*s,top,x,y,s*.055,1)
  }
  // Rider silhouettes made of the unit's own picture, charging in a column of light.
  function phantom(unit,x,y,s,left,a){
    const img=picture(unitArt(unit));if(!img.complete||!img.naturalWidth)return
    ctx.save();ctx.globalAlpha=clamp(a);ctx.translate(x,y);if(left)ctx.scale(-1,1);ctx.drawImage(img,-s*.8,-s*1.05,s*1.6,s*1.6);ctx.restore()
  }
  function trigrams(x,y,r,turn,color,a){
    ctx.save();ctx.translate(x,y);ctx.scale(1,.52);ctx.rotate(turn);ctx.globalAlpha=clamp(a);ctx.strokeStyle=color;ctx.lineWidth=r*.035
    for(const q of [1,.93,.52]){ctx.beginPath();ctx.arc(0,0,r*q,0,tau);ctx.stroke()}
    for(let i=0;i<8;i++){ctx.rotate(tau/8);for(let k=0;k<3;k++){const v=r*(.62+k*.1),l=r*.17;ctx.lineWidth=r*.05;ctx.beginPath();if(i>>k&1){ctx.moveTo(-l,v);ctx.lineTo(-l*.2,v);ctx.moveTo(l*.2,v);ctx.lineTo(l,v)}else{ctx.moveTo(-l,v);ctx.lineTo(l,v)}ctx.stroke()}}
    ctx.beginPath();ctx.arc(0,0,r*.36,0,Math.PI);ctx.arc(-r*.18,0,r*.18,Math.PI,0);ctx.arc(r*.18,0,r*.18,Math.PI,0,true);ctx.fillStyle=color;ctx.fill();ctx.restore()
  }
  function dragon(from,to,t,s,color){
    const n=44,dx=to.x-from.x,dy=to.y-from.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l
    const at=q=>{const f=clamp(q,-.4,1.5),wave=Math.sin(f*9-t*5)*s*.55*(1-.2*f);return [from.x+dx*f-uy*wave,from.y+dy*f+ux*wave-Math.sin(clamp(f)*Math.PI)*s*.9]}
    const head=t*1.75-.1,a=clamp((1-t)*3)
    for(let i=n;i>=0;i--){const [x,y]=at(head-i*.019),r=s*.34*(1-i/n*.86);glow(x,y,r*1.5,i%2?color:'#0fae8a',a*.75);if(i%3===0)glow(x,y-r*.5,r*.5,'#eafff4',a*.8)}
    const [x,y]=at(head),[bx,by]=at(head-.03),k=Math.atan2(y-by,x-bx)
    ctx.save();ctx.translate(x,y);ctx.rotate(k);ctx.globalAlpha=a;ctx.fillStyle='#d8fff0';ctx.beginPath();ctx.moveTo(s*.55,0);ctx.quadraticCurveTo(s*.1,-s*.34,-s*.3,-s*.2);ctx.lineTo(-s*.62,-s*.46);ctx.lineTo(-s*.32,0);ctx.lineTo(-s*.62,s*.46);ctx.lineTo(-s*.3,s*.2);ctx.quadraticCurveTo(s*.1,s*.34,s*.55,0);ctx.fill()
    ctx.fillStyle='#ff3b2c';ctx.beginPath();ctx.arc(s*.08,-s*.11,s*.045,0,tau);ctx.arc(s*.08,s*.11,s*.045,0,tau);ctx.fill();ctx.restore()
    glow(x,y,s*.9,color,a*.7)
  }
  function shield(x,y,r,color,a,t){
    ctx.save();ctx.translate(x,y);ctx.globalAlpha=clamp(a)
    const g=ctx.createLinearGradient(0,-r,0,r);g.addColorStop(0,'#ffffffcc');g.addColorStop(.4,color+'99');g.addColorStop(1,color+'22')
    ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.82,-r*.66);ctx.quadraticCurveTo(r*.86,r*.42,0,r);ctx.quadraticCurveTo(-r*.86,r*.42,-r*.82,-r*.66);ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.lineWidth=r*.07;ctx.strokeStyle='#fff8dc';ctx.stroke()
    ctx.clip();ctx.fillStyle='#ffffffa0';ctx.rotate(.5);ctx.fillRect(-r*2,-r*2+t*r*4.4,r*4,r*.36);ctx.restore()
  }
  // Drawings that cover the field once per art, whatever the number of targets.
  const spectacle={
    낙뢰(t,s,w,h){ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(12,14,40,${.5*Math.sin(Math.PI*t)})`;ctx.fillRect(0,0,w,h)},
    화전(t,s,w,h){ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(40,10,0,${.3*Math.sin(Math.PI*t)})`;ctx.fillRect(0,0,w,h)},
    적벽화공(t,s,w,h){
      ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(50,6,0,${.55*Math.sin(Math.PI*t)})`;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter'
      const y=h*(1.15-1.3*ease(t));for(let i=0;i<26;i++){const x=(i+.5)*w/26,k=y+Math.sin(i*1.7+t*13)*s*.8;glow(x,k,s*1.9,'#b81c04',(1-t)*1.2);glow(x+s*.3,k+s*.7,s*1.2,'#ff7a14',(1-t)*.7)}
      for(let i=0;i<5;i++)flames(rand(0,w),y+s*.4,4,s*1.25)
    },
    서량철기(t,s,w,h,p){for(let i=0;i<13;i++){const lane=(i*.618)%1,x=(t*1.75-.35-(i%4)*.13)*w,y=h*(.1+.85*lane);phantom({role:'기병',id:p.source.id},x,y,s*1.15,false,.85*Math.sin(Math.PI*clamp(t*1.05)));line([x-s*3,y,x-s*.6,y],s*.08,p.color,.5);if(Math.random()<.3)smoke(x-s*.4,y+s*.35,1,s,'#8a6a3e')}},
    팔진도(t,s,w,h,p){ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(18,8,48,${.5*Math.sin(Math.PI*t)})`;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';trigrams(w/2,h*.52,Math.min(w*.47,h*.8)*ease(clamp(t*2)),t*1.5,p.color,.34*clamp((1-t)*3))},
    위무지략(t,s,w,h,p){ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(26,4,40,${.45*Math.sin(Math.PI*t)})`;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';const a=clamp((1-t)*2.6)*.5;for(let i=1;i<9;i++){const k=ease(clamp(t*2.5-i*.08));line([w*i/9,0,w*i/9,h*k],s*.03,p.color,a);line([0,h*i/9,w*k,h*i/9],s*.03,p.color,a)}},
    북벌(t,s,w,h,p){for(let i=0;i<16;i++){const x=(i*.618%1)*w,y=h*(1.1-((t*1.7+i*.13)%1.3));line([x,y,x,y+s*1.8],s*.06,p.color,.55*Math.sin(Math.PI*t));glow(x,y,s*.4,p.color,Math.sin(Math.PI*t))}},
    강동결속(t,s,w,h,p){for(let i=0;i<4;i++){const k=(t*1.3+i*.25)%1,y=h*(1-k);const pts=[];for(let x=0;x<=20;x++)pts.push(w*x/20,y+Math.sin(x*.9+t*8+i)*s*.24);line(pts,s*.16*(1-k),p.color,.5*Math.sin(Math.PI*t));line(pts,s*.04,'#fff',.55*Math.sin(Math.PI*t))}},
    인덕(t,s,w,h){ctx.globalCompositeOperation='source-over';ctx.fillStyle=`rgba(255,236,170,${.22*Math.sin(Math.PI*t)})`;ctx.fillRect(0,0,w,h);if(Math.random()<.7)spark(rand(0,w),-5,{kind:'petal',vx:rand(-30,30),vy:rand(90,190),life:1.6,size:rand(3,6),color:'#ffd6e6',drag:.1})},
    '장판의 포효'(t,s,w,h,p){const c=p.home;for(let i=0;i<5;i++){const k=(t*1.5+i*.16)%1;ring(c.x,c.y,k*s*6.5,.6,s*.17*(1-k),i%2?'#ffd9a0':p.color,(1-k)*1.2)}},
    소패왕(t,s,w,h,p){const c=p.home;glow(c.x,c.y,s*2.4*Math.sin(Math.PI*t),p.color,.8);if(Math.random()<.8)flames(c.x,c.y+s*.3,2,s*1.2)}
  }
  function blow(p,t,s){
    const {name,color,from,to}=p,{x,y}=to,a=Math.atan2(to.y-from.y,to.x-from.x),fade=clamp((1-t)*3),out=ease(t),near=Math.hypot(to.x-from.x,to.y-from.y)<s*1.6
    const first=k=>!p[k]&&(p[k]=true)
    // Moment of contact for each kind of blow
    const lands=({화살:.38,백발백중:.42,화전:.36,기탄:.4,돌격:.42,서량철기:.4,청룡참:.45,낙뢰:.12,소패왕:.2,단기구주:.25,찌르기:.16})[name]??.1
    if(name==='쌍검'){crescent(x,y,a,s*.86,t,color);if(t>.12)crescent(x,y,-a+2.2,s*.8,clamp((t-.12)/.88),'#b9efff',.8)}
    else if(name==='찌르기'){const k=Math.sin(clamp(t*1.8)*Math.PI/2),q=s*(1.7*k-.9);ctx.save();ctx.translate(x,y);ctx.rotate(a);const g=ctx.createLinearGradient(-s*2.4,0,q,0);g.addColorStop(0,color+'00');g.addColorStop(1,'#fffbe0');ctx.globalAlpha=fade;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-s*2.4,0);ctx.lineTo(q-s*.35,-s*.14);ctx.lineTo(q+s*.3,0);ctx.lineTo(q-s*.35,s*.14);ctx.fill();for(let i=-3;i<=3;i++)line([-s*1.3,i*s*.13,q-s*.6,i*s*.05],s*.022,color,fade);ctx.restore()}
    else if(['화살','화전','백발백중'].includes(name)){
      const n=name==='화살'?5:name==='화전'?11:1,fire=name==='화전',big=name==='백발백중'
      for(let i=0;i<n;i++){
        const q=clamp((t-i*.018)/(lands-.02)),ox=(i-(n-1)/2)*s*.17,oy=Math.sin(i*7)*s*.2,sx=fire?x+ox*2.6-s*2.4:from.x,sy=fire?y-s*5.4:from.y-s*.2
        const pos=k=>[sx+(x+ox-sx)*k,sy+(y+oy-sy)*k-(fire?0:Math.sin(k*Math.PI)*s*(near?.25:.95))]
        if(q>=1){if(!big)line([x+ox,y+oy,x+ox-s*.16,y+oy-s*.4],s*.03,'#7a4a20',fade*.9);continue}
        const [hx,hy]=pos(q),[tx,ty]=pos(clamp(q-.13)),[mx,my]=pos(clamp(q-.05)),w=big?.13:.045
        line([tx,ty,hx,hy],s*w*2.4,color,.4);line([mx,my,hx,hy],s*w,'#fffbe6');glow(hx,hy,s*(big?.7:fire?.42:.2),color)
      }
      if(big&&t<lands){const k=t/lands;ring(x,y,s*(1.9-1.3*k),1,s*.05,color,k);ring(x,y,s*(1.3-.9*k),1,s*.03,'#fff',k);for(let i=0;i<4;i++){const b=i*tau/4+k*2;line([x+Math.cos(b)*s*(1.9-k),y+Math.sin(b)*s*(1.9-k),x+Math.cos(b)*s*(1.3-k),y+Math.sin(b)*s*(1.3-k)],s*.05,'#ffef9a',k)}}
    }else if(name==='기마참'){for(let i=0;i<7;i++){const k=(i-3)*s*.12,q=clamp(t*2.2)*2.8-1.6;line([x+Math.cos(a)*s*(q-1.5)-Math.sin(a)*k,y+Math.sin(a)*s*(q-1.5)+Math.cos(a)*k,x+Math.cos(a)*s*q-Math.sin(a)*k,y+Math.sin(a)*s*q+Math.cos(a)*k],s*.035,color,fade*.8)}crescent(x,y,a+.3,s*1.02,t,color,1.15);if(first('dust'))smoke(from.x,from.y+s*.35,6,s,'#8a6a3e')}
    else if(name==='기탄'){const q=clamp(t/lands);if(q<1){const hx=from.x+(x-from.x)*q,hy=from.y+(y-from.y)*q;for(let i=0;i<3;i++){const b=t*26+i*tau/3;glow(hx+Math.cos(b)*s*.3,hy+Math.sin(b)*s*.3,s*.24,'#7c4dff')}glow(hx,hy,s*.62,color);if(Math.random()<.7)spark(hx,hy,{color,vx:rand(-60,60),vy:rand(-60,60),life:.4})}}
    else if(name==='방패격')shield(x-Math.cos(a)*s*.35*(1-out),y-Math.sin(a)*s*.35*(1-out),s*(.42+.2*Math.sin(Math.PI*t)),color,fade,t)
    else if(name==='반격')crescent(x,y,a+.5,s*.8,t,color,1.1)
    else if(name==='협공'){crescent(x,y,a,s*.95,t,color);crescent(x,y,a+Math.PI*.6,s*.85,clamp(t*1.15),'#fff0a0',.8)}
    else if(name==='횡소'){if(p.lead){const c=p.home;for(let i=0;i<3;i++)crescent(c.x,c.y,t*8+i*tau/3,s*(1.2+out*1.1),t,color,.8);ring(c.x,c.y,s*2.4*out,.62,s*.1*(1-t),color,fade)}crescent(x,y,a+1,s*.7,t,'#ffd68a')}
    else if(name==='돌격'){const q=clamp(t/lands);for(let i=0;i<4;i++){const k=clamp(q-i*.10);if(q<1||i)phantom(p.source,from.x+(x-from.x)*k*1.08,from.y+(y-from.y)*k*1.08,s*1.25,x<from.x,(1-i*.22)*fade*(q<1?1:1-t))}line([from.x,from.y,from.x+(x-from.x)*q,from.y+(y-from.y)*q],s*.34*(1-t),color,.6);if(q<1&&Math.random()<.8)smoke(from.x+(x-from.x)*q,from.y+(y-from.y)*q+s*.35,1,s,'#8a6a3e');if(q>=1)crescent(x,y,a,s*1.15,(t-lands)/(1-lands),color,1.2)}
    else if(name==='낙뢰'){if(t<.62&&(p.zap??-1)!==Math.floor(t*22)){p.zap=Math.floor(t*22);p.fork=p.zap%3!==2}if(t<.62&&p.fork)bolt(x,y+s*.2,-s,s,color);glow(x,y,s*1.3*(1-t),color,fade)}
    else if(name==='청룡참'){dragon(p.home,to,t,s,color);if(t>lands)crescent(x,y,a,s*1.5,(t-lands)/(1-lands),color,1.3)}
    else if(name==='단기구주'&&p.target.enemy){for(let i=0;i<7;i++){const q=clamp(t*3-i*.25);if(q<=0)continue;const b=i*2.4,r=s*2.1;line([x-Math.cos(b)*r,y-Math.sin(b)*r*.7,x+Math.cos(b)*r*(2*q-1),y+Math.sin(b)*r*.7*(2*q-1)],s*.075*(1-t),i%2?color:'#fff',fade)}}
    else if(name==='소패왕'&&p.target.enemy){for(let i=-1;i<=1;i++){const k=clamp(t*3.4-.1*(i+1)),o=i*s*.32;ctx.save();ctx.translate(x,y);ctx.rotate(-.9);ctx.globalAlpha=fade;ctx.fillStyle=i?color:'#fff3d0';ctx.beginPath();ctx.moveTo(-s*1.2,o);ctx.quadraticCurveTo(0,o-s*.17,-s*1.2+s*2.4*k,o);ctx.quadraticCurveTo(0,o+s*.10,-s*1.2,o);ctx.fill();ctx.restore()}}
    else if(name==='팔진도')trigrams(x,y+s*.3,s*.95*ease(clamp(t*2.4)),t*3,color,fade)
    else if(['철벽','강동결속'].includes(name)){shield(x,y,s*(.5+.12*Math.sin(Math.PI*t)),color,Math.sin(Math.PI*clamp(t*1.02)),t);ring(x,y+s*.34,s*.75*out,.4,s*.05,'#fff',fade)}
    if(healing.has(name)||name==='단기구주'&&!p.target.enemy||['북벌','위무지략'].includes(name)&&!p.target.enemy){
      const w=s*.42*Math.sin(Math.PI*t),g=ctx.createLinearGradient(0,y-s*1.9,0,y+s*.4);g.addColorStop(0,color+'00');g.addColorStop(1,color+'aa');ctx.fillStyle=g;ctx.fillRect(x-w,y-s*1.9,w*2,s*2.25)
      ring(x,y+s*.34,s*.72*out,.42,s*.06,'#fffbe0',fade);ring(x,y+s*.34,s*.5*out,.42,s*.03,color,fade)
      if(Math.random()<.65)spark(x+rand(-.45,.45)*s,y+s*.35,{kind:name==='인연'?'heart':'plus',vy:-rand(.7,1.5)*s,life:rand(.5,.9),size:rand(.07,.13)*s,color,drag:.2})
    }
    if(t>=lands&&p.hurt&&first('landed'))impact(p,s)
  }
  function impact(p,s){
    const {x,y}=p.to,big=p.fell||-p.amount>=70||arts.has(p.name)
    burst(x,y,big?34:17,p.color,s*(big?6.5:4.4))
    for(let i=0;i<(big?3:1);i++)p.rings=[...(p.rings||[]),i*.07]
    p.hitAt=performance.now()
    if(['화전','적벽화공'].includes(p.name)){flames(x,y+s*.2,22,s*1.15);smoke(x,y,7,s,'#3b2b22')}
    if(p.name==='낙뢰')flash('#dfe8ff',.75)
    else if(big)flash(p.fell?'#fff3d6':p.color,p.fell?.26:.13)
    if(big||skills.has(p.name))shake(p.fell||arts.has(p.name)?s*.17:s*.1)
    else if(!delegated)shake(s*.045)
    recoil(p)
  }
  const pieceOf=u=>{const m=marched.get(u);return m?.isConnected?m:cellAt(u.pos)?.querySelector('.piece')}
  function recoil(p){
    const el=pieceOf(p.target);if(!el||still())return
    const dx=p.to.x-p.from.x,dy=p.to.y-p.from.y,l=Math.hypot(dx,dy)||1,k=(p.fell?13:7)
    const move=(x,y)=>`translate(${x*dx/l}px,${y*dy/l}px)`
    el.animate([{filter:'brightness(4) saturate(.2)'},{filter:'brightness(1)'}],{duration:delegated?110:230})
    if(p.fell)el.animate([{opacity:1,transform:'translate(0,0) rotate(0)'},{opacity:1,transform:move(k,k)+' rotate(9deg)',offset:.35},{opacity:0,transform:move(k*1.6,k*1.6)+' rotate(24deg)'}],{duration:delegated?150:520,fill:'forwards',easing:'ease-out',composite:'add'})
    else el.animate([{transform:'translate(0,0)'},{transform:move(k,k),offset:.25},{transform:move(-2,-2),offset:.6},{transform:'translate(0,0)'}],{duration:delegated?120:300,composite:'add'})
  }
  function lunge(p,wait){
    const el=pieceOf(p.source);if(!el||still()||p.source===p.target)return
    const dx=p.target.pos%cols-p.source.pos%cols,dy=Math.floor(p.target.pos/cols)-Math.floor(p.source.pos/cols),l=Math.hypot(dx,dy)||1
    const shot=['화살','화전','기탄','낙뢰','백발백중'].includes(p.name),k=shot?-.12:l<1.5?.46:.3,s=view.size||70
    const far=`translate(${dx/l*k*s}px,${dy/l*k*s}px)`
    el.animate([{transform:'translate(0,0)'},{transform:`translate(${-dx/l*.12*s}px,${-dy/l*.12*s}px)`,offset:.22},{transform:far,offset:.45},{transform:far,offset:.6},{transform:'translate(0,0)'}],{duration:delegated?170:430,delay:wait,easing:'ease-out',composite:'add'})
    if(el.parentElement)el.parentElement.style.zIndex=9
  }
  function project(){
    const map=$('#battleMap'),m=map.getBoundingClientRect(),b=canvas.getBoundingClientRect()
    view.size=m.width/cols;view.x=m.left-b.left;view.y=m.top-b.top
  }
  const spot=pos=>({x:view.x+(pos%cols+.5)*view.size,y:view.y+(Math.floor(pos/cols)+.45)*view.size})
  function open(){
    const board=$('#board'),host=$('#battle')
    if(!canvas){canvas=document.createElement('canvas');canvas.id='fx';canvas.setAttribute('aria-hidden','true');ctx=canvas.getContext('2d')}
    if(!canvas.isConnected)host.append(canvas)
    canvas.style.cssText=`left:${board.offsetLeft}px;top:${board.offsetTop}px;width:${board.clientWidth}px;height:${board.clientHeight}px`
    const d=Math.min(1.5,devicePixelRatio||1),w=Math.round(board.clientWidth*d),h=Math.round(board.clientHeight*d)
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    view.scale=d;project()
    if(!frame){last=performance.now();frame=requestAnimationFrame(draw)}
  }
  // The name of a skill crosses the field with its commander's portrait.
  function cutin(u,name,big){
    document.querySelector('.cutin')?.remove()
    const el=document.createElement('div')
    el.className='cutin'+(big?' big':'');el.style.setProperty('--tint',palette[name]);el.style.setProperty('--time',(big?1250:760)+'ms')
    el.innerHTML=`<i></i><img src="${face(u.id)}" alt=""><div><small>${u.name}</small><b>${[...name].map((c,i)=>`<span style="--i:${i}">${c===' '?'&nbsp;':c}</span>`).join('')}</b></div>`
    $('#battle').append(el);setTimeout(()=>el.remove(),big?1250:760)
    tone(big?196:262);setTimeout(()=>tone(big?392:523),big?360:180)
    return big?1050:560
  }
  function show(source,target,name,amount=0,delay=0){
    if(overview&&source!==target&&!target.enemy&&target!==active)return
    if($('#battle').hidden)return
    const now=performance.now(),calm=still(),art=arts.has(name),skill=skills.has(name),quick=delegated||calm
    const same=now-cast.at<60&&cast.name===name&&cast.source===source
    if(!same){cast={at:now,name,source,wait:0};if((art||skill)&&!source.enemy&&!quick)cast.wait=cutin(source,name,art)}
    open()
    const p={source,target,name,color:palette[name]||'#ffca63',amount,hurt:amount<0,fell:amount<0&&target.hp<=0,lead:!same,label:!Object.values(normal).includes(name)&&!(art||skill)}
    const start=now+cast.wait+(quick?0:delay)
    p.start=start;p.time=calm?220:delegated?290:art?1350:skill?1000:620
    const s=view.size,at=spot(target.pos)
    const off=at.x<-s*2||at.y<-s*2||at.x>canvas.clientWidth+s*2||at.y>canvas.clientHeight+s*2
    if(off&&same)return
    plays.push(p)
    if(!quick)until=Math.max(until,start+p.time*.86)
    if(source!==target&&p.hurt&&(p.lead||name==='협공'))lunge(p,quick?0:Math.max(0,start-now))
  }
  function draw(now){
    frame=requestAnimationFrame(draw)
    const dt=Math.min(.05,(now-last)/1000);last=now
    const w=canvas.clientWidth,h=canvas.clientHeight
    ctx.setTransform(view.scale,0,0,view.scale,0,0);ctx.clearRect(0,0,w,h)
    if(!plays.length&&!bits.length&&!view.flash||$('#battle').hidden){plays=[];bits=[];view.flash=null;cancelAnimationFrame(frame);frame=0;canvas.remove();return}
    project()
    const s=view.size
    ctx.globalCompositeOperation='lighter'
    for(const p of plays){
      const t=(now-p.start)/p.time;if(t<0||t>=1)continue
      p.from=spot(p.source.pos);p.to=spot(p.target.pos);p.home=p.from
      ctx.save()
      if(p.lead&&!delegated&&!still())spectacle[p.name]?.(t,s,w,h,p)
      ctx.globalCompositeOperation='lighter'
      blow(p,t,s)
      if(p.hitAt)for(const wait of p.rings){const k=clamp((now-p.hitAt)/380-wait*3);if(k>0&&k<1){ring(p.to.x,p.to.y,s*(.25+1.25*ease(k)),.72,s*.13*(1-k),p.color,1-k);if(k<.3)glow(p.to.x,p.to.y,s*(1.25-k),p.color,.8-k*2.7)}}
      ctx.restore()
    }
    bits=bits.filter(b=>{
      b.age+=dt;if(b.age>=b.life)return false
      const k=1-b.age/b.life,d=Math.exp(-b.drag*dt);b.vx*=d;b.vy=b.vy*d+b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt
      if(b.kind==='fire'){glow(b.x,b.y,b.size*(1.5-.6*k),k>.72?'#ffd24a':k>.4?'#ff7a14':'#d62a08',k*.62)}
      else if(b.kind==='smoke'){ctx.globalCompositeOperation='source-over';glow(b.x,b.y,b.size*(2.2-k),b.color,k*.34);ctx.globalCompositeOperation='lighter'}
      else if(b.kind==='plus'){line([b.x-b.size,b.y,b.x+b.size,b.y],b.size*.5,'#fffbe0',k);line([b.x,b.y-b.size,b.x,b.y+b.size],b.size*.5,b.color,k)}
      else if(b.kind==='heart'){glow(b.x,b.y,b.size*1.8,b.color,k*.7);ctx.globalAlpha=k;ctx.fillStyle='#ffc1d2';ctx.font=`${b.size*3}px serif`;ctx.fillText('♥',b.x-b.size,b.y+b.size);ctx.globalAlpha=1}
      else if(b.kind==='petal'){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=k;ctx.fillStyle=b.color;ctx.beginPath();ctx.ellipse(b.x,b.y,b.size,b.size*.5,b.age*4,0,tau);ctx.fill();ctx.globalAlpha=1;ctx.globalCompositeOperation='lighter'}
      else{line([b.x-b.vx*.035,b.y-b.vy*.035,b.x,b.y],b.size*k,b.color,k);if(b.size>2.4)glow(b.x,b.y,b.size*2.4*k,b.color,k)}
      return true
    })
    if(view.flash){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=view.flash.a;ctx.fillStyle=view.flash.color;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;view.flash.a-=dt*3.4;if(view.flash.a<=.02)view.flash=null}
    // Numbers and names stay on top of the light.
    ctx.globalCompositeOperation='source-over';ctx.textAlign='center';ctx.lineJoin='round'
    for(const p of plays){
      const t=(now-p.start)/p.time;if(t<.08||t>=1||!p.to)continue
      const pop=t<.28?1.65-.65*ease(clamp((t-.08)/.2)):1,a=clamp((1-t)*4),{x,y}=p.to
      ctx.globalAlpha=a
      if(p.label){ctx.font=`900 ${Math.round(s*.27)}px serif`;ctx.lineWidth=s*.07;ctx.strokeStyle='#23140f';ctx.fillStyle=p.color;ctx.strokeText(p.name,x,y-s*.78);ctx.fillText(p.name,x,y-s*.78)}
      if(p.amount&&(p.hitAt||p.amount>0)){
        const t=p.hitAt?clamp(.08+(now-p.hitAt)/p.time):(now-p.start)/p.time,pop=t<.28?1.65-.65*ease(clamp((t-.08)/.2)):1
        const heavy=p.fell||-p.amount>=70,z=s*(heavy?.6:.44)*pop,ty=y-s*(.12+.5*ease(t))
        ctx.font=`italic 900 ${z}px Georgia,serif`;ctx.lineWidth=z*.2;ctx.strokeStyle=p.amount>0?'#07351a':'#3a0903'
        const text=(p.amount>0?'+':'')+Math.abs(p.amount),g=ctx.createLinearGradient(0,ty-z*.7,0,ty);g.addColorStop(0,'#fff');g.addColorStop(1,p.amount>0?'#5df08a':heavy?'#ff9a1f':'#ffe07a')
        ctx.strokeText(text,x,ty);ctx.fillStyle=g;ctx.fillText(text,x,ty)
        if(p.fell){ctx.font=`900 ${s*.36}px serif`;ctx.lineWidth=s*.09;ctx.strokeStyle='#5c0d03';ctx.fillStyle='#fff0b8';ctx.strokeText('격파',x,y+s*.62);ctx.fillText('격파',x,y+s*.62)}
      }
      ctx.globalAlpha=1
    }
    plays=plays.filter(p=>now-p.start<p.time)
  }
  return {show,normal,remaining:()=>Math.max(0,until-performance.now())}
})()
