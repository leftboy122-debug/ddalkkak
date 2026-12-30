// A city taken on the spot: outposts, the gate, the streets, the lord. One hero among hundreds.
const roamWar=(()=>{
  const {clamp,lerp,hash}=roamLand,TAU=Math.PI*2,phone=roamCrowd.phone,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const SIZE=phone?{foe:84,pool:260,ally:36,help:110}:{foe:240,pool:640,ally:70,help:210}
  let api,w=null
  // ---------------------------------------------------------------- ground
  const sides=[[0,1],[1,0],[-1,0]]
  const place=(c,s,u,v)=>s[0]?[c.x+s[0]*v,c.z-s[0]*u]:[c.x+u,c.z+v]
  // Towns whose walls would stand in the middle of the field on that side.
  const crowding=(c,s)=>{const a=place(c,s,-66,c.half+3),b=place(c,s,66,c.half+140),x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);return roamLand.cities.filter(o=>o!==c&&o.x+o.half+6>x0&&o.x-o.half-6<x1&&o.z+o.half+6>z0&&o.z-o.half-6<z1)}
  function pickSide(c){
    let best=sides[0],score=-1e9;for(const s of sides){let n=(s===sides[0]?.6:0)-crowding(c,s).length*9;for(let v=12;v<=128;v+=14)for(let u=-44;u<=44;u+=22){const [x,z]=place(c,s,u,c.half+v),h=roamLand.ground(x,z),k=roamLand.ground(x+3,z)-h,j=roamLand.ground(x,z+3)-h;if(h<.9)n-=1.2;n-=Math.min(1,Math.hypot(k,j)/4)}if(n>score){score=n;best=s}}return best
  }
  function survey(c,s){
    const P=[place(c,s,-92,c.half-46),place(c,s,92,c.half+168)],x0=Math.min(P[0][0],P[1][0]),z0=Math.min(P[0][1],P[1][1]),nx=Math.ceil(Math.abs(P[0][0]-P[1][0])/2)+2,nz=Math.ceil(Math.abs(P[0][1]-P[1][1])/2)+2,h=new Float32Array(nx*nz)
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)h[j*nx+i]=roamLand.ground(x0+i*2,z0+j*2)
    return (x,z)=>{const u=(x-x0)/2,v=(z-z0)/2;if(u<0||v<0||u>=nx-1||v>=nz-1||Math.max(Math.abs(x-c.x),Math.abs(z-c.z))<c.half)return Math.max(Math.abs(x-c.x),Math.abs(z-c.z))<c.half+5?c.y:roamLand.ground(x,z);const i=u|0,j=v|0,f=u-i,g=v-j;return lerp(lerp(h[j*nx+i],h[j*nx+i+1],f),lerp(h[(j+1)*nx+i],h[(j+1)*nx+i+1],f),g)}
  }
  // ---------------------------------------------------------------- setting out
  const H=i=>heroes[i]||(typeof lateOfficers==='undefined'?null:lateOfficers[i])
  const garrison=c=>{const l=c.key?[]:officerLocations().filter(o=>o.city===c.i&&!o.ours&&o.id!==lead).map(o=>o.id).sort((a,b)=>heroes[b].force-heroes[a].force);const lord=c.key?c.lord:idOf(cityLord(c.i)||'');return {lord:lord>=0&&H(lord)&&!state.allies.includes(lord)&&lord!==lead?lord:null,men:l.filter(i=>i!==lord).slice(0,3)}}
  const level=c=>c.key?Math.min(16,3+(c.power||8)*.7):Math.min(14,state.owned.length*.35+(isCapital(c.i)?3:0))
  async function begin(c){
    if(w)return;const g=api.root(),veil=document.createElement('div');veil.className='warVeil';veil.innerHTML=`<b>${c.name} 공성전</b><span>군사를 모으는 중…</span>`;g.append(veil);api.pause(true);await new Promise(r=>setTimeout(r,60))
    const side=pickSide(c),y=survey(c,side),at=(u,v)=>place(c,side,u,v),men=garrison(c),lv=level(c),S=c.half
    w={gone:new Set(crowding(c,side).map(o=>o.i)),c,side,at,y,lv,men,foes:[],allies:[],pool:SIZE.pool,help:SIZE.help,ko:0,combo:0,comboAt:0,morale:0,t:0,phase:'field',arrows:[],buns:[],gate:{hp:1000+lv*60,most:1000+lv*60},stats:{dealt:0},tokens:0,line:0,shown:0,best:0}
    w.troops={spear:roamCrowd.troop(api.scene,c.key?folkModels[roamAbroad.styleOf(c).guard]||20:20,SIZE.foe+20),shield:roamCrowd.troop(api.scene,16,SIZE.foe>>1),ally:roamCrowd.troop(api.scene,12,SIZE.ally+10),guard:roamCrowd.troop(api.scene,15,SIZE.ally+10)}
    blobs();w.bases=[[0,S+84,'전진 요새'],[-40,S+52,'왼쪽 목책'],[40,S+52,'오른쪽 목책']].map(([u,v,name],i)=>({name,u,v,p:at(u,v),mine:false,i}));w.bases.forEach(tent);doors();ram();store();air()
    const cap=['부장','교위','선봉장'];w.bases.forEach((b,i)=>{const id=men.men[i];b.boss=officer(b.p[0],b.p[1],id,id===undefined?`${c.name} ${cap[i]}`:heroes[id].name,300+lv*36,8+lv*.8);for(let k=0;k<(phone?9:17);k++)add('foe',...ring(b.p,3+k%4*1.7,k),b)})
    for(let k=0;k<(phone?12:30);k++){const p=at((Math.random()-.5)*70,S+64+Math.random()*22);add('foe',p[0],p[1])}
    for(let k=0;k<SIZE.ally*.8;k++){const p=at((k%14-6.5)*2.3,S+119+Math.floor(k/14)*2.4);add('ally',p[0],p[1])}
    const p=at(0,S+113);api.me.mounted=false;api.put(p[0],p[1],Math.atan2(c.x-p[0],c.z-p[1]));api.me.hp=api.me.most;api.eye.dist=7.6;api.eye.pitch=.34
    party();hud();veil.remove();api.pause(false);api.banner(`${c.name} 공성전`,'적진의 거점을 빼앗고 성문을 부숴라!')
    say(lead,`전군, 나를 따르라! ${c.name}의 문을 연다!`)
  }
  const ring=(p,r,k)=>[p[0]+Math.cos(k*2.4)*r,p[1]+Math.sin(k*2.4)*r]
  // Up to four of our officers fight in the line.
  function party(){w.kept=[...(state.roam.with||[])];const ids=[...new Set([...w.kept,...state.deployed])].filter(i=>i!==lead&&state.allies.includes(i)).sort((a,b)=>w.kept.includes(b)-w.kept.includes(a)||heroes[b].force-heroes[a].force).slice(0,phone?2:4);roamFolk.enlist(ids)}
  function officer(x,z,id,name,hp,hit,extra={}){
    const h=id===undefined||id===null?null:H(id),b=api.addBeast('general',x,z,'war');b.kind={...b.kind,name,hp:Math.round(hp*(h?1+h.force/260:1)),hit:Math.round(hit*(h?1+h.force/300:1)),...extra};b.hp=b.kind.hp;b.hero=h?id:null
    api.redress(b,h?castId(id):[18,21,26][w.foes.length%3]);return b
  }
  function add(side,x,z,base){
    const big=Math.random()<.3,s={side,x,z,y:0,up:0,vy:0,px:0,pz:0,v:0,face:Math.random()*TAU,hp:side==='foe'?34+w.lv*3:58,st:'go',t:0,cool:Math.random()*2,suit:side==='foe'?(big?'shield':'spear'):(big?'guard':'ally'),phase:Math.random(),base,off:[(Math.random()-.5)*9,(Math.random()-.5)*9],seed:Math.random()*4|0,flag:Math.random()<.09}
    s.y=w.y(x,z);(side==='foe'?w.foes:w.allies).push(s);return s
  }
  // ---------------------------------------------------------------- things standing on the field
  function tent(b){
    const g=new T.Group(),p=[],{box,rod,skin,shade,solidMesh}=api.kit,y0=w.y(...b.p),h=(u,v)=>w.y(b.p[0]+u,b.p[1]+v)-y0
    for(let i=0;i<14;i++){const a=i/14*TAU;if(i%7===0||i%7===1)continue;const u=Math.cos(a)*9,v=Math.sin(a)*9;for(let k=-1;k<=1;k++){const q=api.kit.at(rod(.10,.14,1.25,0,.45,0,0x5a3a20,6),u-Math.sin(a)*k*1.1,h(u,v),v+Math.cos(a)*k*1.1);p.push(q)}p.push(api.kit.at(box(3.4,.11,.11,0,.72,0,0x4a2c17),u,h(u,v),v,0,Math.PI/2-a))}
    p.push(rod(.09,.12,7.4,0,3.5,0,0x4c2f1a));g.add(solidMesh(p));const flag=new T.Mesh(new T.PlaneGeometry(2.6,1.9,8,1).translate(1.35,0,0),new T.MeshStandardMaterial({color:0xb02418,side:T.DoubleSide,roughness:.8}));flag.position.y=6;g.add(flag);b.flag=flag
    g.position.set(b.p[0],y0,b.p[1]);api.scene.add(g);b.mesh=g
  }
  function doors(){
    const S=w.c.half,{box,solidMesh}=api.kit;w.doors=[]
    for(const s of [[0,1],[0,-1],[1,0],[-1,0]]){const g=new T.Group(),front=s[0]===w.side[0]&&s[1]===w.side[1]
      const leaf=k=>{const q=[box(3.15,4.7,.3,k*1.6,2.35,0,0x5b2c1a)];for(let i=0;i<4;i++)for(let j=0;j<5;j++)q.push(box(.16,.16,.1,k*1.6-1.1+i*.73,.6+j*.88,.2,0xc99b3c));for(const y of [.35,2.35,4.3])q.push(box(3.15,.2,.36,k*1.6,y,0,0x33302c));const m=solidMesh(q),h=new T.Group();m.position.x=-k*3.2;h.position.x=k*3.2;h.add(m);g.add(h);return h}
      g.userData.leaves=[leaf(-1),leaf(1)];g.position.set(w.c.x+s[0]*S,w.c.y,w.c.z+s[1]*S);g.rotation.y=s[0]?s[0]*Math.PI/2:s[1]<0?Math.PI:0;api.scene.add(g)
      const rect=s[0]?[w.c.x+s[0]*S-.7,w.c.z-3.4,w.c.x+s[0]*S+.7,w.c.z+3.4]:[w.c.x-3.4,w.c.z+s[1]*S-.7,w.c.x+3.4,w.c.z+s[1]*S+.7];w.doors.push({g,rect,front})}
    w.blocks=w.doors.map(d=>d.rect);api.gates(w.c,w.blocks);w.gate.mesh=w.doors.find(d=>d.front)
  }
  function ram(){
    const {box,rod,at,solidMesh}=api.kit,p=[box(3,.3,6.4,0,1,0,0x5a3a20),at(box(2.2,.14,6.8,0,0,0,0x7a5a34),-.95,3,0,0,0,.55),at(box(2.2,.14,6.8,0,0,0,0x7a5a34),.95,3,0,0,0,-.55)];for(const a of [-1,1])for(const b of [-1,0,1]){p.push(rod(.09,.09,2,a*1.35,2,b*2.7,0x4c2f1a,6));p.push(at(rod(.62,.62,.24,0,0,0,0x3a2415,14),a*1.7,.62,b*2.2,0,0,Math.PI/2))}
    const g=new T.Group(),log=solidMesh([at(rod(.42,.42,7.4,0,0,0,0x6b4426,12),0,1.75,0,Math.PI/2),at(rod(.5,.5,.7,0,0,0,0x3b3b40,12),0,1.75,3.6,Math.PI/2)]);g.add(solidMesh(p),log);g.visible=false;api.scene.add(g);w.ram={g,log,v:w.c.half+104,t:0}
  }
  function blobs(){
    const n=SIZE.foe+SIZE.ally+30,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5],3));g.setIndex([0,2,1,0,3,2]);g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(n*4),4))
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec4 spot;varying vec2 vU;void main(){vU=position.xz*2.;gl_Position=projectionMatrix*viewMatrix*vec4(position*spot.w+spot.xyz,1.);}',fragmentShader:'varying vec2 vU;void main(){gl_FragColor=vec4(0.02,0.02,0.01,.5*smoothstep(1.,.2,length(vU)));}'});w.blob=new T.Mesh(g,m);w.blob.frustumCulled=false;w.blob.renderOrder=1;api.scene.add(w.blob)
    const a=new T.InstancedBufferGeometry(),b=new T.BoxGeometry(.035,.035,.95);for(const k of ['position'])a.setAttribute(k,b.attributes[k]);a.setIndex(b.index);a.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(70*4),4));a.setAttribute('aim',new T.InstancedBufferAttribute(new Float32Array(70*3),3))
    w.shaft=new T.Mesh(a,new T.ShaderMaterial({vertexShader:'attribute vec4 spot;attribute vec3 aim;void main(){vec3 f=normalize(aim),r=normalize(cross(vec3(0.,1.,.01),f)),u=cross(f,r);gl_Position=projectionMatrix*viewMatrix*vec4(spot.xyz+(r*position.x+u*position.y)*1.6+f*position.z,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.12,.08,.05,1.);}'}));w.shaft.frustumCulled=false;api.scene.add(w.shaft)
  }
  // ---------------------------------------------------------------- the fight
  const CELL=3.2;let grid=new Map()
  const cell=(x,z)=>Math.floor(x/CELL)*73856+Math.floor(z/CELL)
  function chart(){grid.clear();for(const l of [w.foes,w.allies])for(const s of l)if(s.st!=='dead'){const k=cell(s.x,s.z);let a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(s)}}
  function around(x,z,r,f){const i0=Math.floor((x-r)/CELL),i1=Math.floor((x+r)/CELL),j0=Math.floor((z-r)/CELL),j1=Math.floor((z+r)/CELL);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const a=grid.get(i*73856+j);if(a)for(const s of a)f(s)}}
  function seek(x,z,side,r){let best=null,b=r*r;around(x,z,r,s=>{if(s.side!==side||s.st==='dead'||s.up>.4)return;const d=(s.x-x)**2+(s.z-z)**2;if(d<b){b=d;best=s}});return best}
  function strike(s,v,fx,fz,mult=1,launch=0){
    s.hp-=v;const dx=s.x-fx,dz=s.z-fz,l=Math.hypot(dx,dz)||1,k=(s.hp<=0?7:3.6)*mult;s.px=dx/l*k;s.pz=dz/l*k
    if(s.hp<=0){s.st='dead';s.t=0;s.vy=Math.min(10.5,3.4+Math.random()*3+launch*.8);s.turn=(3+Math.random()*7)*(Math.random()<.25?-1:1);s.spin=2.2+Math.random()*2.5;return true}
    s.st='hurt';s.t=0;if(launch&&launch>1){s.vy=launch*(.8+Math.random()*.4);if(s.vy>4.8)s.turn=2.5+Math.random()*5}return false
  }
  function fell(s,mine){
    if(s.side!=='foe')return;w.pool--;if(mine){w.ko++;w.line=1;if([50,100,200,300,500,1000].includes(w.ko)){const n={50:'오십인참',100:'백인참',200:'이백인참',300:'삼백인참',500:'오백인참',1000:'천인참'}[w.ko];api.banner(n+'!','아무도 그대의 앞을 막지 못한다');w.morale=Math.min(100,w.morale+8);api.cheer()}
      if(Math.random()<.028||w.ko%45===0)bun(s.x,s.z)}
  }
  // Called for every swing the hero makes.
  function sweep(blow){
    if(!w)return 0;const me=api.me,R=blow.reach*1.18,mult=blow.mult,p=api.power();let n=0
    around(me.x,me.z,R+.5,s=>{if(s.side!=='foe'||s.st==='dead')return;const dx=s.x-me.x,dz=s.z-me.z,d=Math.hypot(dx,dz);if(d>R+.4||d>1.3&&Math.abs(wrap(Math.atan2(dx,dz)-me.face))>blow.arc/2+.15)return
      n++;const v=p*1.7*mult*(.85+Math.random()*.3)*(s.st==='down'?1.25:1);if(n<=5)api.number({x:s.x,y:s.y,z:s.z,kind:{size:1}},Math.round(v),blow.special||blow.charge);if(n<=(phone?5:9))roamAction.hit(s.x-dx/(d||1)*.3,s.y+s.up+1.15,s.z-dz/(d||1)*.3,dx,dz,n<3&&(blow.heavy||blow.charge),n>2);const held=s.stun>0&&blow.keep?s.stun:0;if(strike(s,v,me.x,me.z,blow.push||1,blow.launch||0))fell(s,true);else if(blow.stun||held){s.stun=blow.stun||held}else if(blow.down){s.st='down';s.t=0}})
    const f=w.depot;if(f.hp>0&&Math.hypot(f.p[0]-me.x,f.p[1]-me.z)<4.6){f.hp-=p*mult;n++;api.burst(f.p[0],w.y(...f.p)+1,f.p[1],14);if(f.hp<=0)burn()}
    if(n){me.rage=Math.min(100,me.rage+(blow.special?0:Math.min(9,1.5+n)));w.combo+=n;w.comboAt=w.t;w.best=Math.max(w.best,w.combo);api.shake(.1+Math.min(.3,n*.02))}
    const g=w.gate;if(w.phase==='gate'){const [x,z]=w.at(0,w.c.half+1.4);if(Math.hypot(x-me.x,z-me.z)<4.6){batter(p*mult*.9);n++}}
    return n
  }
  // The granary: without it the garrison loses heart and half its reserves.
  function burn(){const f=w.depot;f.fire=1;w.pool=Math.round(w.pool*.6);w.morale=Math.min(100,w.morale+30);api.wave(...f.p,9,0xff8a2a);api.shake(.7);api.banner('군량고 소각!','적의 사기가 꺾이고 원군이 줄었다');api.cheer()}
  function store(){const {box,rod,skin,shade,at,paint,solidMesh}=api.kit,p=[];const k=w.side[0]?1:-1,q=w.at(56*k,w.c.half+34),y0=w.y(...q);for(let i=0;i<3;i++)for(let j=0;j<3-i;j++)p.push(at(new T.SphereGeometry(.62,10,8),j*1.25-(2-i)*.62,.42+i*.78,0,0,0,0,1,.75,.85));const sacks=p.map(g=>paint(g,0xb89b62,.12)),post=[];for(const a of [-1,1])for(const b of [-1,1])post.push(rod(.12,.14,3.2,a*2.4,1.6,b*1.9,0x4c2f1a));post.push(skin(10,4,(u,v)=>[(u-.5)*6,3.1+1.1*(1-Math.abs(v*2-1)),(v-.5)*5],(u)=>shade(0xa58a4c,u*20%1<.5?1:.8)),box(5.4,.16,.3,0,.1,0,0x5a3a20))
    const g=new T.Group();g.add(solidMesh([...sacks,...post]));g.position.set(q[0],y0,q[1]);api.scene.add(g);w.depot={p:q,hp:260+w.lv*20,g};for(let i=0;i<(phone?5:9);i++)add('foe',...ring(q,3+i%3,i),{p:q,mine:false,guard:true})}
  // Smoke over the field and standards above the ranks.
  function air(){
    const n=phone?40:90,c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#ffff');r.addColorStop(.5,'#fff6');r.addColorStop(1,'#fff0');q.fillStyle=r;q.fillRect(0,0,64,64)
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));w.smoke=new T.Points(g,new T.PointsMaterial({map:new T.CanvasTexture(c),size:7,color:0x57504a,transparent:true,opacity:.22,depthWrite:false}));w.smoke.frustumCulled=false;api.scene.add(w.smoke);w.puffs=Array.from({length:n},(_,i)=>({k:i%5,t:Math.random()}))
    const pole=new T.InstancedBufferGeometry(),P=[-.025,0,0,.025,0,0,.025,3.3,0,-.025,3.3,0],N=5;for(let i=0;i<=N;i++)P.push(0,3.2,-.05-i/N*.62,0,2.45+.1*i/N,-.05-i/N*.62);const ix=[0,1,2,0,2,3];for(let i=0;i<N;i++){const a=4+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
    const m=phone?14:34;pole.setAttribute('position',new T.Float32BufferAttribute(P,3));pole.setIndex(ix);pole.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(m*4),4));pole.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(m*3),3))
    w.flags=new T.Mesh(pole,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:'attribute vec4 spot;attribute vec3 tint;uniform float t;varying vec3 vC;void main(){vec3 p=position;float k=max(0.,-p.z);p.x+=sin(k*5.-t*7.+spot.x)*.16*k;float c=cos(spot.w),s=sin(spot.w);vC=k>.01?tint*(.75+.35*sin(k*5.-t*7.+spot.x)):vec3(.16,.09,.05);gl_Position=projectionMatrix*viewMatrix*vec4(vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+spot.xyz,1.);}',fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);\n#include <colorspace_fragment>\n}'}));w.flags.frustumCulled=false;api.scene.add(w.flags)
  }
  function drift(dt){const a=w.smoke.geometry.attributes.position,src=[w.depot.fire?w.depot.p:w.bases[0].p,w.bases[1].p,w.bases[2].p,w.phase==='street'||w.phase==='won'?w.at(4,w.c.half):w.bases[0].p,w.depot.fire?w.depot.p:w.at(-30,w.c.half+90)];w.puffs.forEach((p,i)=>{p.t+=dt*.09;if(p.t>1)p.t=0;const s=src[p.k],t=p.t,cx=api.camera();if(Math.hypot(s[0]+t*9-cx.x,s[1]+t*4-cx.z)<17){a.setXYZ(i,0,-999,0);return}a.setXYZ(i,s[0]+Math.sin(i*7)*2+t*9,w.c.y+1+t*17,s[1]+Math.cos(i*5)*2+t*4)});a.needsUpdate=true
    if(w.depot.fire&&Math.random()<dt*14)api.burst(w.depot.p[0]+(Math.random()-.5)*4,w.y(...w.depot.p)+1.5,w.depot.p[1]+(Math.random()-.5)*3,3,true)
    const f=w.flags.geometry.attributes;w.flags.material.uniforms.t.value=w.t;let n=0;for(const l of [w.foes,w.allies])for(const s of l)if(s.flag&&s.st!=='dead'&&n<f.spot.count&&Math.hypot(s.x-api.camera().x,s.z-api.camera().z)>9){f.spot.setXYZW(n,s.x-Math.cos(s.face)*.25,s.y+s.up,s.z+Math.sin(s.face)*.25,s.face);f.tint.setXYZ(n,...(s.side==='foe'?[.42,.03,.02]:[.02,.12,.45]));n++}w.flags.geometry.instanceCount=n;f.spot.needsUpdate=f.tint.needsUpdate=true}
  function batter(v){const g=w.gate;if(g.hp<=0)return;g.hp-=v;const [x,z]=w.at((Math.random()-.5)*4,w.c.half+.8);api.burst(x,w.c.y+2,z,12);g.mesh.g.position.y=w.c.y+(Math.random()-.5)*.08;if(g.hp<=0)breach()}
  function breach(){
    w.phase='street';w.gate.fall=.001;w.blocks=w.doors.filter(d=>!d.front).map(d=>d.rect);api.gates(w.c,w.blocks);w.morale=Math.min(100,w.morale+25);api.shake(.9);const [x,z]=w.at(0,w.c.half);for(let i=0;i<6;i++)api.burst(x+(Math.random()-.5)*5,w.c.y+1+i*.6,z,22)
    const c=w.c,id=w.men.lord,v=-Math.min(11,c.half*.24),name=id===null?`${c.name} 태수`:H(id).name;w.lord=officer(c.x,c.z+v,id,name,760+w.lv*70,13+w.lv,{size:1.12,spell:{n:3,r:2.1,hit:12+w.lv,every:5.5,c:0xff6a2a}})
    for(let k=0;k<(phone?16:40);k++)add('foe',c.x+(Math.random()-.5)*6,c.z+(Math.random()-.5)*16,{p:[c.x,c.z+v*.4],hold:true})
    api.banner('성문 격파!','성안의 적장을 쳐라');say(id===null?207:id,id===null?'성문이 뚫렸다! 관아를 지켜라!':(duelPairs[heroes[lead].name+'|'+name]||[0,'여기까지 온 것은 칭찬하지. 하지만 이 문턱이 그대의 마지막이다!'])[1])
  }
  function slain(b){
    if(!w)return;w.ko++;w.line=1;w.morale=Math.min(100,w.morale+14);say(b.hero??207,b.hero===null?'크윽…… 원통하다!':['분하다…… 오늘은 물러나겠다!','훌륭한 솜씨다. 다음에는 지지 않겠다!'][b.hero%2]);api.toast(`적장 ${b.kind.name}, 물리쳤다!`)
    if(b===w.lord)return win()
    bun(b.x,b.z);bun(b.x+1.2,b.z)
  }
  function capture(b){b.mine=true;b.flag.material.color.set(0x1f5fc0);w.morale=Math.min(100,w.morale+18);api.toast(`${b.name} 점령! 원군이 도착합니다`);api.cheer();for(let k=0;k<(phone?7:14)&&w.help>0;k++){w.help--;add('ally',...ring(b.p,2+k%3*1.5,k))}
    if(w.phase==='field'&&w.bases.filter(b=>b.mine).length>=2){w.phase='gate';w.ram.g.visible=true;api.banner('충차 출격!','충차를 지키며 성문을 부숴라');say(state.deployed.find(i=>i!==lead)??207,'충차를 앞세워라! 화살은 방패로 막는다!')}}
  function bun(x,z){if(w.buns.length>14)return;const g=new T.Group(),m=new T.Mesh(new T.SphereGeometry(.24,14,10),new T.MeshStandardMaterial({color:0xfff4de,roughness:.6,emissive:0x6a5030}));m.scale.y=.75;g.add(m);g.position.set(x,w.y(x,z)+.5,z);api.scene.add(g);w.buns.push({x,z,g,t:0})}
  // ---------------------------------------------------------------- orders
  function goalOf(s){
    const S=w.c.half
    if(s.side==='foe'){if(s.base&&!s.base.mine)return [s.base.p[0]+s.off[0],s.base.p[1]+s.off[1]];const me=api.me;return [me.x+s.off[0],me.z+s.off[1]]}
    if(w.phase==='field'){const b=w.bases.filter(b=>!b.mine),t=b.length?b.reduce((a,q)=>Math.hypot(q.p[0]-s.x,q.p[1]-s.z)+(q.i===0?-50:0)<Math.hypot(a.p[0]-s.x,a.p[1]-s.z)+(a.i===0?-50:0)?q:a):w.bases[0];return [t.p[0]+s.off[0],t.p[1]+s.off[1]]}
    if(w.phase==='gate'){const p=w.at(s.off[0]*1.1,Math.max(S+5,w.ram.v-4+s.off[1]*.8));return p}
    // Through the gate, along the lane, then up the avenue.
    const inside=Math.max(Math.abs(s.x-w.c.x),Math.abs(s.z-w.c.z))<S-1.5;if(!inside){const mouth=w.at(s.off[0]*.22,S+3),lined=Math.hypot(mouth[0]-s.x,mouth[1]-s.z)<5||s.enter;if(lined){s.enter=true;return w.at(s.off[0]*.22,S-5)}return mouth}
    if(w.side[0]&&Math.abs(s.x-w.c.x)>3)return [w.c.x,w.c.z+s.off[1]*.2];return [w.c.x+s.off[0]*.3,w.lord?w.lord.z+3+Math.abs(s.off[1])*.5:w.c.z]
  }
  const settle=(s,dt)=>{const a=s.ang||0,to=-1.5+Math.round((a+1.5)/TAU)*TAU;s.ang=a+(to-a)*Math.min(1,dt*13)}
  function soldier(s,dt,k){
    s.t+=dt;s.cool-=dt
    if(s.st==='dead'||s.st==='hurt'||s.up>0){
      s.up+=s.vy*dt;s.vy-=17*dt;if(s.up<=0){s.up=0;if(s.vy<-7&&!s.hop){s.hop=true;s.vy*=-.3;s.up=.02;if(Math.random()<.6)roamAction.dust(s.x,s.z,2,.5,.6)}else{s.vy=0;s.hop=false}}
      if(s.up>.12&&s.turn)s.ang=(s.ang||0)-s.turn*dt;else if(!s.up&&s.st==='dead')settle(s,dt)
      const drag=Math.exp(-dt*(s.up>0?1.2:6));s.x+=s.px*dt;s.z+=s.pz*dt;s.px*=drag;s.pz*=drag;s.y=w.y(s.x,s.z)
      if(s.up>.7)s.high=true;if(!s.up&&s.high&&s.st!=='dead'){s.high=false;s.st='down';s.t=0}
      if(s.st==='hurt'&&s.t>.34&&!s.up){s.st='go';s.ang=0;s.turn=0}
      return s.st!=='dead'||s.t<2.1
    }
    if(s.stun>0){s.stun-=dt;s.x+=s.px*dt;s.z+=s.pz*dt;s.px*=.9;s.pz*=.9;s.v=0;return true}
    if(s.st==='down'){s.x+=s.px*dt;s.z+=s.pz*dt;s.px*=.88;s.pz*=.88;s.y=w.y(s.x,s.z);s.v=0;settle(s,dt);if(s.t>1.25){s.st='go';s.ang=0;s.turn=0}return true}
    const foeSide=s.side==='foe'?'ally':'foe',me=api.me
    if((k+w.frame)%6===0||!s.goal){
      s.foe=seek(s.x,s.z,foeSide,s.side==='foe'?9:12);s.goal=goalOf(s);s.hero=false
      if(s.side==='foe'){const d=Math.hypot(me.x-s.x,me.z-s.z);if(d<(s.base?.hold?26:15)&&(!s.foe||d<Math.hypot(s.foe.x-s.x,s.foe.z-s.z)+2)){s.hero=true;s.foe=null}}
      else if(!s.foe)for(const b of api.beasts())if(b.lair==='war'&&!b.dead&&Math.hypot(b.x-s.x,b.z-s.z)<9){s.foe=b;break}
    }
    let tx,tz,stop=.5;const t=s.hero?me:s.foe
    if(t&&(t===me||!t.dead&&t.st!=='dead')){tx=t.x;tz=t.z;stop=s.hero?(s.seed<2?1.75:3.1+s.seed*.7):1.6+(t.kind?.5:0)}else{[tx,tz]=s.goal;if(t)s.foe=null}
    const dx=tx-s.x,dz=tz-s.z,l=Math.hypot(dx,dz)||1
    if(s.st==='hit'){if(!s.done&&s.t>.34){s.done=true;if(t&&l<stop+.9){if(s.hero){if(me.roll<=.05)api.hurt(2.6+w.lv*.35)}else if(t.kind){if(!t.dead)api.wound(t,3+Math.random()*4|0,s.x,s.z,true)}else if(strike(t,(s.side==='foe'?11-w.morale*.05:15+w.morale*.07)*(.7+Math.random()*.6),s.x,s.z,.5))fell(t,false)}}if(s.t>.62){s.st='go';s.cool=1.1+Math.random()*(s.hero?2.6:1.3)}s.v=0;s.face+=clamp(wrap(Math.atan2(dx,dz)-s.face),-dt*6,dt*6);return true}
    if(t&&l<stop+.25&&s.cool<0&&(!s.hero||w.tokens<4&&s.seed<3)){if(s.hero)w.tokens++;s.st='hit';s.t=0;s.done=false;return true}
    const want=l>stop?(t?4.3:l>6?4.6:2.6):0;s.v+=(want-s.v)*Math.min(1,dt*6);s.face+=clamp(wrap(Math.atan2(dx,dz)-s.face),-dt*7,dt*7)
    let nx=s.x+Math.sin(s.face)*s.v*dt,nz=s.z+Math.cos(s.face)*s.v*dt
    // Elbow room, and a wide berth round the hero.
    let ax=0,az=0;const own=grid.get(cell(s.x,s.z));if(own)for(let i=0;i<own.length&&i<7;i++){const o=own[i];if(o===s)continue;const ex=nx-o.x,ez=nz-o.z,m=ex*ex+ez*ez;if(m<.8&&m>1e-4){const q=(.9-Math.sqrt(m))/Math.sqrt(m);ax+=ex*q;az+=ez*q}}
    nx+=clamp(ax,-1,1)*dt*4;nz+=clamp(az,-1,1)*dt*4;{const own=s.side==='ally',cam=api.camera(),R=own?3.7:.95;let ex=nx-me.x,ez=nz-me.z,m=Math.hypot(ex,ez);if(m<R&&m>.01){const k=own?Math.min(R,m+dt*5):R;nx=me.x+ex/m*k;nz=me.z+ez/m*k}
      // Our own men keep out from between the eye and the hero.
      if(own){const vx=me.x-cam.x,vz=me.z-cam.z,l2=vx*vx+vz*vz||1,t=((nx-cam.x)*vx+(nz-cam.z)*vz)/l2;if(t>-.15&&t<1){const qx=nx-cam.x-vx*t,qz=nz-cam.z-vz*t,q=Math.hypot(qx,qz)||.01;if(q<2.3){nx+=qx/q*dt*6;nz+=qz/q*dt*6}}}}
    if(Math.max(Math.abs(nx-w.c.x),Math.abs(nz-w.c.z))<w.c.half+4)[nx,nz]=api.wall(nx,nz,.34)
    const y=w.y(nx,nz);if(y>-.4||y>s.y){s.x=nx;s.z=nz;s.y=y}else s.face+=1.2
    s.phase+=s.v*dt/2.7;return true
  }
  function reinforce(){
    const foes=w.foes.filter(s=>s.st!=='dead').length,S=w.c.half
    if(foes<SIZE.foe*.72&&w.pool>foes&&w.phase!=='won')for(let k=0;k<(phone?4:8);k++){
      if(w.phase==='street'){const b=w.side[0]?[w.c.x,w.c.z+(k%2?1:-1)*(S-9)]:[w.c.x+(k%2?1:-1)*(S-7),w.c.z];if(Math.hypot(b[0]-api.me.x,b[1]-api.me.z)>13)add('foe',b[0]+(Math.random()-.5)*3,b[1]+(Math.random()-.5)*3)}
      else{const f=k%2?-1:1,p=w.at(f*(S+8+Math.random()*16),S+6+Math.random()*10);if(Math.hypot(p[0]-api.me.x,p[1]-api.me.z)>18&&w.y(...p)>0)add('foe',...p)}}
    const mine=w.allies.filter(s=>s.st!=='dead').length;if(mine<SIZE.ally*.75&&w.help>0){const held=w.bases.filter(b=>b.mine),from=held.length?held[Math.random()*held.length|0].p:w.at(0,S+124);for(let k=0;k<4;k++){w.help--;add('ally',...ring(from,1+k,k))}}
  }
  function step(dt){
    if(!w)return;w.t+=dt;w.frame=(w.frame||0)+1;chart();const me=api.me,S=w.c.half
    w.tokens=0;for(const s of w.foes)if(s.st==='hit'&&s.hero)w.tokens++
    w.foes=w.foes.filter((s,k)=>soldier(s,dt,k));w.allies=w.allies.filter((s,k)=>soldier(s,dt,k))
    if(w.phase==='won')return draw(dt)
    if((w.more=(w.more||0)+dt)>1.6){w.more=0;reinforce()}
    for(const b of w.bases)if(!b.mine&&b.boss.dead){let n=0;around(...b.p,9,s=>{if(s.side==='foe'&&s.st!=='dead')n++});b.left=n;if(n<=4)capture(b)}
    if(w.combo&&w.t-w.comboAt>2.6)w.combo=0
    // A charging horse goes through a line, not round it.
    if(me.mounted&&me.v>5.5)around(me.x+Math.sin(me.face)*1.3,me.z+Math.cos(me.face)*1.3,1.7,s=>{if(s.side!=='foe'||s.st==='dead'||s.up>.1||s.st==='down')return;if(Math.hypot(s.x-me.x,s.z-me.z)>2.6)return;api.burst(s.x,s.y+1,s.z,5);w.combo++;w.comboAt=w.t;if(strike(s,api.power()*.8,me.x,me.z,1.3,3.4))fell(s,true)})
    if(w.phase==='gate'){
      const r=w.ram,stop=S+5.6;r.v=Math.max(stop,r.v-dt*(r.v>stop?3.1:0));const p=w.at(0,r.v);r.g.position.set(p[0],w.y(...p),p[1]);r.g.rotation.y=Math.atan2(w.c.x-p[0],w.c.z-p[1])
      if(r.v<=stop){r.t+=dt;const k=r.t%2.1;r.log.position.z=k<1.7?-1.5*k/1.7:-1.5+2.6*(k-1.7)/.4;if(k<(r.k||0)){batter(95);api.shake(.3)}r.k=k}
    }
    if(w.phase==='gate'||w.phase==='field'&&Math.hypot(me.x-w.c.x,me.z-w.c.z)<S+44){
      w.volley=(w.volley||2.5)-dt;if(w.volley<0){w.volley=phone?4.6:3.7;for(let i=0;i<2;i++)api.mark(me.x+(i?(Math.random()-.5)*8:Math.sin(me.face)*me.v*.6),me.z+(i?(Math.random()-.5)*8:Math.cos(me.face)*me.v*.6),{r:2,hit:6+w.lv*.5,c:0xff4a2a},i*.25)
        for(let i=0;i<(phone?14:30);i++){const a=w.at((Math.random()-.5)*S*1.5,S),to=[me.x+(Math.random()-.5)*11,me.z+(Math.random()-.5)*11];w.arrows.push({a:[a[0],w.c.y+7.4,a[1]],b:[to[0],w.y(...to),to[1]],t:-Math.random()*.3,life:1.15})}}
    }
    if(w.gate.fall&&w.gate.fall<1){w.gate.fall=Math.min(1,w.gate.fall+dt*1.7);const k=w.gate.fall**2,[a,b]=w.gate.mesh.g.userData.leaves;a.rotation.y=k*1.75;b.rotation.y=-k*1.75}
    w.buns=w.buns.filter(b=>{b.t+=dt;b.g.position.y=w.y(b.x,b.z)+.5+Math.sin(b.t*3)*.08;b.g.rotation.y+=dt*2;if(Math.hypot(b.x-me.x,b.z-me.z)<1.5&&me.hp<me.most){api.heal(26);api.tone(740)}else if(b.t<40)return true;api.scene.remove(b.g);return false})
    w.bases.forEach(b=>{b.mesh.visible=!(roam.art&&Math.hypot(b.p[0]-me.x,b.p[1]-me.z)<22);b.flag.rotation.y=.4*Math.sin(w.t*1.6+b.i)});w.morale+=(-w.morale)*dt*.006;drift(dt)
    draw(dt);panel(dt)
  }
  function draw(){
    const cam=api.camera(),q=w.blob.geometry.attributes.spot;let n=0;for(const t of Object.values(w.troops))t.begin()
    for(const l of [w.foes,w.allies])for(const s of l){
      const d=Math.hypot(s.x-cam.x,s.z-cam.z);if(api.behind(s.x,s.z,2)||d>190||d<(roamAction.cut?2.9:s.up>.3?3.6:1.1))continue
      let clip='idle',t=w.t*.45+s.phase,tilt=0,up=s.up
      if(s.st==='dead'){tilt=s.ang||0;clip='fly';t=s.up>.1?s.t*1.7+s.phase:s.phase;up+=.12;if(s.t>1.5)up-=(s.t-1.5)*.6}
      else if(s.st==='down'){clip=s.t<1.02?'fly':'idle';t=s.phase;tilt=wrap(s.ang||-1.5)*Math.min(1,Math.max(0,(1.25-s.t)*5));up+=.1*Math.min(1,(1.25-s.t)*5)}
      else if(s.up>.2&&s.turn){clip='fly';t=s.t*1.7+s.phase;tilt=s.ang||0}
      else if(s.stun>0){tilt=-.16+.1*Math.sin(w.t*7+s.phase*9)}
      else if(s.st==='hurt'||s.up>.2){clip='reel';t=s.t/.36;tilt=-.22*Math.sin(Math.min(1,s.t/.34)*Math.PI)-(s.up>.2?.4:0)}
      else if(s.st==='hit'){clip=s.seed%2?'slash':'thrust';t=s.t/.62}
      else if(w.phase==='won'&&s.side==='ally'){clip='cheer';t=.5+.5*Math.sin(w.t*3+s.phase*6)}
      else if(s.v>.4){clip='run';t=s.phase}
      let px=s.x,py=s.y+up,pz=s.z;if(s.up>.05&&tilt){const p=.95*Math.min(1,s.up*1.4),l=-p*Math.sin(tilt);py+=p*(1-Math.cos(tilt));px+=Math.sin(s.face)*l;pz+=Math.cos(s.face)*l}
      w.troops[s.suit].add(px,py,pz,s.face,tilt,clip,t,d<(phone?9:13)?1:d>(phone?26:38)?2:0);if(n<q.count&&d<70){q.setXYZW(n,s.x,s.y+.05,s.z,1.25/(1+up*.4));n++}
    }
    for(const t of Object.values(w.troops))t.end();w.blob.geometry.instanceCount=n;q.needsUpdate=true
    const A=w.shaft.geometry.attributes;let k=0;w.arrows=w.arrows.filter(a=>{a.t+=.016;if(a.t<0)return true;const t=a.t/a.life;if(t>1.6)return false;const u=Math.min(1,t),h=9;if(k<70){A.spot.setXYZW(k,lerp(a.a[0],a.b[0],u),lerp(a.a[1],a.b[1],u)+4*h*u*(1-u),lerp(a.a[2],a.b[2],u),1);A.aim.setXYZ(k,a.b[0]-a.a[0],a.b[1]-a.a[1]+4*h*(1-2*u),a.b[2]-a.a[2]);k++}return true});w.shaft.geometry.instanceCount=k;A.spot.needsUpdate=A.aim.needsUpdate=true
  }
  // ---------------------------------------------------------------- what the player reads
  function hud(){const e=document.createElement('div');e.className='warHud';e.innerHTML='<div class="spirit"><b>아군</b><span><i></i></span><b>적군</b></div><p></p><div class="count"><b>0</b> 격파</div><div class="chain" hidden><b></b> 연속</div><div class="gateBar" hidden>성문 <span><i></i></span></div>';api.root().append(e);api.root().classList.add('atWar');w.hud=e}
  function objective(){
    const me=api.me;if(w.phase==='field'){const b=w.bases.filter(b=>!b.mine),t=b.reduce((a,q)=>Math.hypot(q.p[0]-me.x,q.p[1]-me.z)<Math.hypot(a.p[0]-me.x,a.p[1]-me.z)?q:a);return {p:t.boss.dead?t.p:[t.boss.x,t.boss.z],text:t.boss.dead?`${t.name}의 남은 적을 몰아내라 (${t.left||0})`:`거점을 점령하라 ${w.bases.filter(b=>b.mine).length}/2 · ${w.depot.hp>0&&w.t>25&&w.t<40?'지도의 노란 점은 적 군량고 · ':''} ${t.name}의 ${t.boss.kind.name}`}}
    if(w.phase==='gate')return {p:w.at(0,w.c.half+1),text:'성문을 부숴라! 직접 쳐도 됩니다'}
    return w.lord&&{p:[w.lord.x,w.lord.z],text:`적장 ${w.lord.kind.name}${josa(w.lord.kind.name,'을','를')} 쳐라`}
  }
  function panel(dt){
    const e=w.hud,o=objective();e.querySelector('.spirit i').style.width=50+w.morale/2+'%';{const n=e.querySelector('.count b');if(+n.textContent!==w.ko){n.textContent=w.ko;if(w.t-(w.popAt||0)>.12){w.popAt=w.t;n.animate([{transform:'scale(1.45)',color:'#fff'},{transform:'none'}],220)}}}const c=e.querySelector('.chain');c.hidden=w.combo<8;{const n=c.querySelector('b');if(+n.textContent!==w.combo){n.textContent=w.combo;if(w.t-(w.popBy||0)>.12){w.popBy=w.t;n.animate([{transform:'scale(1.5)'},{transform:'none'}],200)}}}
    const g=e.querySelector('.gateBar');g.hidden=w.phase!=='gate';g.querySelector('i').style.width=Math.max(0,w.gate.hp/w.gate.most*100)+'%';w.aim=o;const me=api.me,turn=o?wrap(api.eye.yaw-Math.atan2(o.p[0]-me.x,o.p[1]-me.z)):0
    e.querySelector('p').innerHTML=o?`<i style="transform:rotate(${turn}rad)">▲</i> ${o.text} <small>${Math.round(Math.hypot(o.p[0]-me.x,o.p[1]-me.z))}m</small>`:''
  }
  let talkAt=0
  function say(id,text){const r=api.root();r.querySelector('.warSay')?.remove();const e=document.createElement('div');e.className='warSay';e.innerHTML=`<img src="${face(id)}" alt=""><p><b>${castName(id)}</b><span></span></p>`;e.querySelector('span').textContent=text;r.append(e);clearTimeout(talkAt);talkAt=setTimeout(()=>e.remove(),4600)}
  // ---------------------------------------------------------------- how it ends
  function close(){
    if(!w)return;for(const t of Object.values(w.troops))t.close();for(const m of [w.smoke,w.flags,w.depot.g,w.blob,w.shaft,w.ram.g,...w.bases.map(b=>b.mesh),...w.doors.map(d=>d.g),...w.buns.map(b=>b.g)])api.scene.remove(m)
    api.gates(w.c,null);w.hud?.remove();api.root()?.classList.remove('atWar');api.root()?.querySelector('.warSay')?.remove();for(const b of api.beasts())if(b.lair==='war')b.gone=true;const kept=w.kept;w=null;api.towns();roamFolk.enlist(null);state.roam.with=kept
  }
  async function win(){
    w.phase='won';const {c,ko,t,best,men}=w;api.me.rage=100;for(const s of w.foes)if(s.st!=='dead'){s.st='dead';s.t=.6+Math.random()*.4;s.spin=1}
    api.banner('승리!',`${c.name} 함락`);api.cheer();say(lead,'이겼다! 백성의 집에는 손대지 마라. 성문을 활짝 열어라!');await new Promise(r=>setTimeout(r,5200));if(!w)return
    const gold=400+Math.round(w.lv*40)+ko;state.gold+=gold;state.fame+=3;let extra='';if(!c.key){const before=unified();extra=takeLand(c.i);state.seat=c.i;selected=c.i;if(!before&&unified())state.ending='unity'}
    for(const i of new Set([lead,...state.deployed])){heroes[i].level=Math.min(99,heroes[i].level+1);if(i!==lead)befriend(i,3)}
    const missing=Object.keys(relics).map(Number).filter(i=>i>0&&i<commonRelics&&!state.treasures.includes(i)),prize=missing.length?missing[Math.random()*missing.length|0]:null;if(prize!==null)state.treasures.push(prize)
    state.records.push({title:`${c.name} 공성전`,note:`${heroes[lead].name} ${ko}명 격파 · 금 +${gold}`,win:true});close();api.rebuild(c);api.save()
    if(c.key){worldFoe=keeperOf(c.key);return conquer(c.key,`${ko}명 격파 · 최대 연속 ${best} · 금 +${gold}`)}
    const kind=ko>=300?'천하무쌍':ko>=180?'일기당천':ko>=90?'용맹무쌍':'승전'
    notice(`${c.name} 함락`,`<p class="warRank">${kind}</p><p>격파 <b>${ko}</b> · 최대 연속 <b>${best}</b> · ${Math.floor(t/60)}분 ${Math.round(t%60)}초</p><p>금 +${gold} · 명성 +3 · 출진 장수 레벨 +1${prize!==null?'<br>보물 '+relics[prize]:''}${extra?'<br>'+extra:''}</p>${men.lord!==null?`<p>${H(men.lord).name}${josa(H(men.lord).name,'은','는')} 물러났습니다. 다시 만나면 뜻을 물어보세요.</p>`:''}`,'성으로 들어간다',()=>{if(state.ending){roam.close();finale(state.ending)}})
  }
  function lose(quit){if(!w)return;const c=w.c,ko=w.ko,p=w.at(0,c.half+118);close();api.me.hp=Math.round(api.me.most*.6);api.put(p[0],p[1],0);api.banner('퇴각',`${ko}명을 물리쳤다. 다시 군사를 모으자`);api.save()}
  function offer(f,c){
    const can=!c.key&&state.realm&&truce(district[c.i]),rice=state.rice>=60,g=garrison(c),who=g.lord??207
    const list=[];if(!can&&rice)list.push(['직접 싸운다 · 무쌍 공성전',()=>{roamFolk.hush();state.rice-=60;begin(c)}]);if(c.key)list.push(['군대를 지휘한다 · 턴제 전투',()=>{roamFolk.hush();warTable(c.key)}]);else if(canInvade(c.i))list.push(['군대를 지휘한다 · 턴제 전투',()=>{roamFolk.hush();api.save();roam.close();showMap(c.i)}]);list.push(['물러난다',()=>roamFolk.hush()])
    roamFolk.speak({who,hero:g.lord!==null,x:api.me.x,z:api.me.z},can?`${c.name}${josa(c.name,'은','는')} 휴전 중입니다. 약속한 달이 지나야 칠 수 있습니다.`:!rice?'군량 60이 필요합니다. 성에서 군량을 마련하십시오.':`${c.name}의 문 앞이다. ${cityLordName(c)}의 군사 ${SIZE.pool}명이 지키고 있다. (군량 60)`,list)
  }
  const cityLordName=c=>c.key?castName(c.lord):cityLord(c.i)||'수비대'
  return {bind(a){api=a},begin,offer,step,sweep,slain,close,lose,pull(x,z,r){if(w)around(x,z,r,s=>{if(s.side!=='foe'||s.st==='dead')return;const dx=x-s.x,dz=z-s.z,l=Math.hypot(dx,dz)||1;if(l>r||l<2.2)return;const k=(l-1.6)*2.3;s.px=dx/l*k;s.pz=dz/l*k;s.vy=3+Math.random()*1.6;s.up=Math.max(s.up,.05);s.st='hurt';s.t=0;s.stun=0})},strikeNear(x,z,r,v){if(!w)return 0;let n=0;around(x,z,r,s=>{if(s.side==='foe'&&s.st!=='dead'&&Math.hypot(s.x-x,s.z-z)<r){n++;if(strike(s,v,x,z,1.1,1))fell(s,false)}});return n},
    state(x,z,r){if(!w)return null;let a=0,d=0,s=0,n=0;around(x,z,r,q=>{if(q.side!=='foe'||q.st==='dead'||Math.hypot(q.x-x,q.z-z)>r)return;n++;if(q.up>.35)a++;else if(q.st==='down')d++;else if(q.stun>0)s++});const k=Math.max(1,n*.34);return a>=k?'air':s>=k?'stun':d>=k?'down':null},seek:(x,z,r)=>w?seek(x,z,'foe',r):null,get guard(){return w?.phase==='won'},gone:i=>!!w&&w.gone.has(i),get on(){return !!w},get data(){return w},breach:()=>breach(),
    dots(dot){if(!w)return;for(const s of w.foes)if(s.st!=='dead')dot(s.x,s.z,'#d0301c',1.7);for(const s of w.allies)if(s.st!=='dead')dot(s.x,s.z,'#2a6fd6',1.7);if(w.depot.hp>0)dot(...w.depot.p,'#c98a1a',4);for(const b of w.bases)dot(...b.p,b.mine?'#1f5fc0':'#8c1408',5);if(w.aim)dot(...w.aim.p,'#ffc21a',4)}}
})()
