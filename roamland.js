// The open country of the Three Kingdoms: one unbroken land made from the campaign map.
// Metres throughout. X runs east, Z runs south, Y is up. Cities stand where atlas.js puts them.
const roamLand=(()=>{
  const U=2.2,SEA=0
  const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
  const hash=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g)
    return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)
  }
  const lonOf=x=>x/U/77+91,latOf=z=>45-z/U/88,xOf=lon=>(lon-91)*77*U,zOf=lat=>(45-lat)*88*U
  let relief
  async function load(){
    if(relief)return
    const img=new Image();img.src='assets/relief.webp';await img.decode()
    // Six samples to the degree, from 25 W round to 25 W again.
    const c=document.createElement('canvas');c.width=2160;c.height=744
    const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,2160,744)
    relief={w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data}
    prepare()
  }
  function chart(x,z,k){
    const w0=relief.w,u=(((lonOf(x)+25)*6-.5)%w0+w0)%w0,v=clamp((76-latOf(z))*6-.5,0,relief.h-1.01),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,d=relief.d,w=relief.w
    const q=(a,b)=>d[((j+b)*w+(i+a)%w)*4+k]
    let r=lerp(lerp(q(0,0),q(1,0),f),lerp(q(0,1),q(1,1),f),g)
    const north=latOf(z);if(north>75.6||north<-47.6)r=polar(x,z,k,r)
    if(k===2&&r<150)for(const e of islets){const a=x-e[0],b=z-e[1];if(a<230&&a>-230&&b<230&&b>-230)r=Math.max(r,Math.min(150,128+(128-Math.hypot(a,b))*.42))}
    return r
  }
  // Narrow seas that the relief map closes: cut open so that ships can pass.
  const straits=[[[24.8,39.4],[25.7,39.9],[26.5,40.35],[27.4,40.7],[28.5,40.8],[29.05,41.05],[29.3,41.7],[31,42.6]],[[33.3,28.6],[34.8,27.2],[36.4,24.6],[38.4,21],[40.4,17.6],[42.2,14.6],[43,13.2],[43.4,12.5],[44.6,12]],[[10.8,58],[11.4,57],[11,56],[10.95,55.3],[11.2,54.6],[12.4,54.5]],[[-7,35.9],[-5.6,35.95],[-4.4,36]],[[55.6,25.9],[56.5,26.5],[57,25.6]],[[34.6,45.1],[36.6,45.2],[37.2,46]]]
  // Islands the relief map is too coarse to hold, each just big enough for its town.
  const islets=[[128,26.5],[293.5,18.2],[126.5,33.4],[18.6,57.4],[123.9,10.4],[28,36.2],[33.6,35.1],[193.5,54]].map(([a,b])=>[xOf(a),zOf(b)])
  for(const [a,b] of [[16,78.3],[55,80.8]])islets.push([xOf(a),zOf(b)])
  // Beyond the relief map: the frozen ocean, the last of the Andes, and the southern continent. k: 0 height, 2 shore.
  const swing=(lon,f,s)=>noise(200+Math.cos(lon/57.3)*f,200+Math.sin(lon/57.3)*f+s)-.5
  function polar(x,z,k,edge){
    const lat=latOf(z),lon=((lonOf(x)+180)%360+360)%360-180,rough=noise(x/420,z/420)*.6+noise(x/150,z/150)*.4
    if(lat>0){
      const ice=lat-(86.1+swing(lon,3,5)*2.2),old=lon>-92&&lon<-18?82.9+swing(lon,5,9)*1.4:lon>95&&lon<112?77.8:75.6,land=old-lat
      if(k===0)return ice>0?18+rough*24:edge*clamp(land/2)+rough*20
      const s=Math.max(ice*26,land*30);return lat<76.6?lerp(edge,128+clamp(s,-60,60),clamp((lat-75.6))):128+clamp(s,-60,60)
    }
    const tip=Math.min(lon+75.4,-65.2-lon,(lat+55.4)*.9),east=(lon+360)%360,gulf=(a,b)=>ease(a,a+9,east)*(1-ease(b-9,b,east)),bay=-67.2-8.4*gulf(300,342)-9.6*gulf(160,212),arm=lon>-76&&lon<-50?-61.6-Math.abs(lon+60)*.95:-99,coast=Math.max(bay+swing(lon,6,3)*2.6,arm),ice=coast-lat
    if(k===0)return ice>0?26+rough*46+ease(.62,.9,noise(x/900+7,z/900))*90:lerp(edge,tip>0?70*rough+30:0,clamp(-48-lat))
    const s=Math.max(tip*34,ice*34);return lerp(edge,128+clamp(s,-60,60),clamp(-47.6-lat))
  }
  // Great rivers, traced loosely from modern courses.
  const rivers=[
    ['황하',15,'100.5/36 102.2/36 103.6/36.2 104.8/37.2 106.2/38.3 107/39.8 108.6/40.7 110.6/40.35 111.2/39.6 110.7/38.2 110.5/36.6 110.35/35.2 110.6/34.72 111.8/34.95 113.2/35.02 114.3/35.0 115.2/35.85 116.2/36.45 117.4/37.05 118.4/37.55 119.4/37.9'],
    ['장강',20,'99.5/27.4 101.6/26.2 103/27.4 104.4/28.75 105.6/29.0 106.7/29.75 108/30.45 109.2/30.92 110.4/31.02 111.5/30.45 112.4/30.12 113.1/29.62 114/30.25 114.75/30.55 115.6/29.95 116.4/29.95 117.3/30.65 118.15/31.25 118.62/31.95 119.5/32.22 120.6/31.95 121.9/31.6'],
    ['회수',9,'113.4/32.45 114.8/32.4 116/32.45 117.1/32.85 118.2/33.1 119.1/33.35 120.4/33.9'],
    ['한수',9,'106.9/32.98 108.4/32.75 109.8/32.75 111.2/32.55 112.25/31.95 112.6/31.1 113.5/30.6 114.2/30.45'],
    ['위수',8,'104.3/34.85 106/34.5 107.5/34.23 109/34.42 110.3/34.68'],
    ['상강',9,'111.4/26.2 112.6/27 112.95/28.3 113.05/29.5'],
    ['민강',7,'103.6/32.4 103.75/31 103.9/29.8 104.5/28.8'],
    ['나일',13,'32.6/16 33.6/18.6 31.2/20.6 32.9/24 32.6/26.2 31/28.4 31.2/30.2 30.6/31.3'],
    ['유프라테스',11,'38.6/38 38.2/36.4 40.4/35 42.6/33.8 44.2/32.2 46.6/30.8 48.2/29.8'],
    ['인더스',12,'73.4/34.6 71.6/32.6 70.6/29.6 68.6/26.8 67.8/24.2'],
    ['갠지스',12,'78.6/29.6 80.6/26.6 83.4/25.6 87/25.2 88.6/23.2 89.6/22'],
    ['메콩',11,'100.6/20.4 102.4/18 104.8/16.4 105.8/13.4 105.6/11.2 106.4/9.8'],
    ['다뉴브',11,'9.6/48.2 13/48.4 17.2/48 19/46.4 20.8/44.8 24.4/43.8 27.8/44.4 29.6/45.2'],
    ['미시시피',13,'266.4/46 268.6/42.4 269.6/38.8 270.6/35 268.8/31.6 270.4/29.2'],
    ['레나',12,'113/60.2 121/60.6 127.4/62.6 126.4/67 126.6/72'],
    ['아마존',15,'287/-4 293/-3.2 300/-2.6 306/-1.8 309.6/-.4']
  ].map(([name,wide,s])=>({name,wide,pts:s.split(' ').map(p=>{const [a,b]=p.split('/');return [xOf(+a),zOf(+b)]})}))
  const cuts=straits.map(l=>({name:'해협',wide:34,strait:true,pts:l.map(([a,b])=>[xOf(a),zOf(b)])}));rivers.push(...cuts)
  const lakes=[['동정호',112.75,29.35,150,95],['파양호',116.35,29.2,90,135],['태호',120.15,31.25,105,85],['소호',117.45,31.55,58,40],['거야택',116.05,35.35,60,46]].map(([name,a,b,w,h])=>({name,x:xOf(a),z:zOf(b),w,h}))
  // ---- things looked up by neighbourhood
  const CELL=128
  const bin=()=>new Map(),put=(m,x,z,r,v)=>{for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++){const k=i*4099+j;let a=m.get(k);if(!a)m.set(k,a=[]);if(!a.includes(v))a.push(v)}}
  const near=(m,x,z)=>m.get(Math.floor(x/CELL)*4099+Math.floor(z/CELL))||[]
  const wet=bin(),lanes=bin(),forts=bin()
  let cities=[],roads=[],harbours=[],sights=[]
  const WIDE=360*77*U,decks=new Map()
  // The silk road, the amber road and a few more.
  const far=2700
  function segment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/l);return [Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t),t]}
  const steepness=(x,z)=>ease(38,150,chart(x,z,0)+(noise(x/260,z/260)-.5)*46)
  // Open country before anyone built on it.
  function wild(x,z){
    const shore=chart(x,z,2)-128,m=steepness(x,z)
    const broad=noise(x/420+3,z/420)*.6+noise(x/170,z/170+8)*.4
    let h=2.4+broad*7+noise(x/46,z/46)*1.7+noise(x/13,z/13)*.35+m*18
    if(m>.02){
      let r=0,a=1,f=1/235,w=1
      for(let o=0;o<5;o++){let n=1-Math.abs(noise(x*f+o*19,z*f-o*7)*2-1);n*=n*w;w=clamp(n*1.7);r+=n*a;a*=.47;f*=2.07}
      h+=m*(r*66-14)
    }
    h=lerp(-7,h,ease(-9,14,shore+(noise(x/60,z/60)-.5)*8))
    // Water finds the low ground.
    let d=1e9,wide=12
    for(const s of near(wet,x,z)){const q=segment(x,z,s.a,s.b)[0]-s.wide;if(q<d){d=q;wide=s.wide}}
    for(const l of lakes){const q=(Math.hypot((x-l.x)/l.w,(z-l.z)/l.h)-1+(noise(x/40,z/40)-.5)*.3)*Math.min(l.w,l.h);if(q<d)d=q}
    if(d<130){d+=(noise(x/22,z/22)-.5)*7;h=lerp(Math.min(h,1.1+Math.max(0,d)*.09),h,ease(8,125,d));h=lerp(-2.6-ease(0,-10,d)*1.6,h,ease(-4,5,d))}
    return h
  }
  // ---- five sizes of town: hamlet-like posts up to the seats of emperors
  const TIERS=[,{name:'소도시',half:34},{name:'중도시',half:46},{name:'대도시',half:60},{name:'특도시',half:74},{name:'수도',half:90}]
  const rank={5:'낙양 장안 업성 성도 건업',4:'허창 양양 계 진양 서주 북해 여남 무위 복양 남해 강릉 수춘 한중 회계',3:'완 평원 남피 한단 하비 광릉 오군 천수 강주 교지 양평 합비 시상 강하 장사 진류 초현 임치 돈황 금성 건녕 평양 예장 하내 번성 영천 패국 운중 남군 낭야',
    1:'계교 역경 호로관 동관 무관 함곡관 관도 오소 백마 연진 기산 가정 오장원 진창 위수 검각 가맹 양평관 정군산 한수 기곡 융중 박망 장판 적벽 유수 횡강 음평 와구 백제성 신정 단곡 조수 곡산 안희 광종 기성 남향 강진 말릉 서현 환성 가녕 하구 월수 영창 공안 제북 북지'},grade=new Map(Object.entries(rank).flatMap(([k,l])=>l.split(' ').map(n=>[n,+k])))
  const great={5:'로마 페르시아 쿠샨 고구려 테오티우아칸 알렉산드리아 악숨 마야 비잔티온',4:'백제 신라 왜 부남 월남 안티오키아 아테네 카르타고 체라 사마르칸트 팔미라 모체 루테티아 브리튼 바리가자 론디니움 실론 자바 가야 부여'},famed=new Map(Object.entries(great).flatMap(([k,l])=>l.split(' ').map(n=>[n,+k])))
  const small=['ice','prairie','outback','taiga','isles'],tierAbroad=(key,t)=>famed.get(key)??(t.lord?small.includes(t.style)?2:t.power>=12?4:3:small.includes(t.style)?1+(hash(key.length*7+key.charCodeAt(0),key.charCodeAt(1)||3)>.6):t.minor?1+Math.floor(hash(key.charCodeAt(0),key.length*13+(key.charCodeAt(1)||5))*2.5):3)
  // Dry ground all the way round the walls.
  const dry_=(x,z,h,lim=.6)=>{for(const r of [h+(lim<-2?2:7),h*.62])for(let k=0;k<8;k++){const e=(k/4-1)*r;for(const [u,v] of [[e,r],[-e,-r],[r,-e],[-r,e]])if(wild(x+u,z+v)<lim)return false}return true}
  const apart=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.z-b.z))
  // Neighbours that almost touch stand on nearly the same level.
  function level(){for(let n=0;n<10;n++)for(let i=0;i<cities.length;i++)for(let j=i+1;j<cities.length;j++){const a=cities[i],b=cities[j],gap=apart(a,b)-a.half-b.half;if(gap>70)continue;const most=Math.max(1,gap*.10),d=a.y-b.y;if(Math.abs(d)>most){const m=(Math.abs(d)-most)/2*Math.sign(d);a.y-=m;b.y+=m}}}
  function prepare(){
    for(const r of rivers){
      if(r.strait){for(let i=0;i<r.pts.length-1;i++){const [a,b]=[r.pts[i],r.pts[i+1]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/60);for(let k=0;k<n;k++){const s={a:[lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)],b:[lerp(a[0],b[0],(k+1)/n),lerp(a[1],b[1],(k+1)/n)],wide:r.wide};put(wet,(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2,CELL+80,s)}}continue}
      // A course that wanders between its surveyed points.
      const out=[];for(let i=0;i<r.pts.length-1;i++){const [a,b]=[r.pts[i],r.pts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(l/45));for(let k=0;k<n;k++){const t=k/n,q=Math.sin(Math.PI*t),o=(noise(a[0]/90+t*l/85,i*7)-.5)*2*Math.min(48,l*.12)*q;out.push([lerp(a[0],b[0],t)-(b[1]-a[1])/l*o,lerp(a[1],b[1],t)+(b[0]-a[0])/l*o])}}
      out.push(r.pts.at(-1));r.pts=out
      for(let i=0;i<out.length-1;i++){const s={a:out[i],b:out[i+1],wide:r.wide*lerp(.65,1.15,i/out.length)};put(wet,(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2,CELL+60,s)}
    }
    cities=places.map((p,i)=>{
      const c={i,name:p.name,province:p.province,x:p.x*U,z:p.y*U,half:30,tier:grade.get(p.name)||2}
      // Pull a town off the water if the map label sits in it.
      for(let k=0;k<40&&(wild(c.x,c.z)<1.6||wild(c.x+34,c.z)<.6||wild(c.x-34,c.z)<.6||wild(c.x,c.z+34)<.6||wild(c.x,c.z-34)<.6);k++){const a=k*2.4,r=14+k*4;const x=p.x*U+Math.cos(a)*r,z=p.y*U+Math.sin(a)*r;c.x=x;c.z=z}
      return c
    })
    // The greatest choose first; the rest take what room is left between them.
    for(const c of [...cities].sort((a,b)=>b.tier-a.tier)){
      const room=(x,z)=>Math.min(...cities.map(o=>o===c?999:Math.max(Math.abs(o.x-x),Math.abs(o.z-z))-o.half-18)),want=TIERS[c.tier].half;let best=null
      for(let k=0;k<(c.tier>4?90:c.tier>2?30:9);k++){const a=k*2.4,r=k*(c.tier>3?1.7:1.9),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;let h=Math.min(want,room(x,z));if(best&&h<=best.h+3)continue;while(h>=30&&!dry_(x,z,h,c.tier>4?-2.2:c.tier>3?-1:.6))h-=c.tier>4?2:4;if(h>=30&&(!best||h>best.h+3))best={x,z,h};if(best&&best.h>want-2)break}
      if(best){c.x=best.x;c.z=best.z;c.half=Math.round(best.h)}
    }
    // What the ground allowed decides what the town may call itself.
    for(const c of cities){while(c.tier>1&&c.half<TIERS[c.tier-1].half+(c.tier===5?-9:3))c.tier--;let s=0;for(let k=0;k<8;k++)s+=wild(c.x+Math.cos(k*.785)*c.half,c.z+Math.sin(k*.785)*c.half);c.y=Math.max(2,s/8)}
    abroad()
    for(const c of cities){let up=0;for(let k=0;k<16;k++)for(const r of [44,64]){const q=(c.half+r)*1.1;up=Math.max(up,Math.abs(wild(c.x+Math.cos(k*.393)*q,c.z+Math.sin(k*.393)*q)-c.y))}c.skirt=clamp(up*2,44,100);put(forts,c.x,c.z,c.half+c.skirt+4,c)}
    for(const y of [...harbours,...sights])put(yards,y.x,y.z,CELL+20,y)
    roads=routes.map(([i,j],n)=>{
      const a=cities[i],b=cities[j],A=mouth(a,b),B=mouth(b,a),l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,k=Math.max(4,Math.round(l/14)),pts=[]
      for(let q=0;q<=k;q++){
        const t=q/k,bend=Math.sin(Math.PI*t),o=(noise(n*13.7,t*l/70)-.5)*2*Math.min(26,l*.1)*Math.min(1,bend*1.6)
        const x=lerp(A[0],B[0],t)-(B[1]-A[1])/l*o,z=lerp(A[1],B[1],t)+(B[0]-A[0])/l*o;pts.push([x,z,wild(x,z)])
      }
      const raw=pts.map(p=>p[2]);for(let q=0;q<=k;q++){let s=0,w=0;for(let e=-5;e<=5;e++){const u=clamp(q+e,0,k),g=1/(1+e*e*.25);s+=raw[u]*g;w+=g}pts[q][2]=Math.max(1.5,s/w);pts[q][3]=raw[q]<.2}
      for(let q=0;q<=k;q++){const e=ease(0,2.6,Math.min(q,k-q)*14/34);pts[q][2]=lerp(q<k/2?a.y:b.y,pts[q][2],e)}
      return {a:i,b:j,pts:[[a.x,a.z,a.y,false],...pts,[b.x,b.z,b.y,false]]}
    })
    trails()
    for(const r of roads)for(let q=0;q<r.pts.length-1;q++){const a=r.pts[q],b=r.pts[q+1];put(lanes,(a[0]+b[0])/2,(a[1]+b[1])/2,CELL*.5+24,{a,b})}
  }
  const yards=bin()
  // Every nation and haven of the world chart, set down where it belongs.
  // Where the road to o leaves c: outside the gate that looks that way.
  function mouth(c,o){const u=o.x-c.x,v=o.z-c.z,r=c.half+13;return Math.abs(u)>Math.abs(v)?[c.x+Math.sign(u)*r,c.z]:[c.x,c.z+(Math.sign(v)||1)*r]}
  function abroad(){
    const have=new Set(cities.map(c=>c.name)),list=typeof towns==='undefined'?{}:towns
    for(const [key,t] of Object.entries(list)){
      if(have.has(key))continue
      const lon=t.lon<-25?t.lon+360:t.lon,x0=xOf(lon),z0=zOf(t.lat),tier=tierAbroad(key,t),least=t.lord?40:32,c={i:cities.length,key,name:t.city,province:t.lord?key:t.now&&t.now!==t.city?`지금의 ${t.now}`:'교역 도시',lord:t.lord||null,power:t.power||0,x:x0,z:z0,half:least,tier}
      const good=(x,z,half)=>{if(cities.some(o=>Math.hypot(o.x-x,o.z-z)<o.half+half+(t.minor?52:64)))return false;for(const [u,v] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]])if(wild(x+u*(half+12),z+v*(half+12))<1)return false;return half<44||dry_(x,z,half)}
      let set=false;const full=TIERS[tier].half;for(const half of [full,full*.8,full*.64,least].map(h=>Math.max(least,Math.round(h)))){for(let k=0;k<(half===least?260:62)&&!set;k++){const a=k*2.4,r=k*1.9,x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if(good(x,z,half)){c.x=x;c.z=z;c.half=half;set=true}}if(set)break}while(c.tier>1&&c.half<TIERS[c.tier-1].half+(c.tier===5?-9:3))c.tier--;const half=c.half
      let s=0;for(let k=0;k<8;k++)s+=wild(c.x+Math.cos(k*.785)*half,c.z+Math.sin(k*.785)*half);c.y=Math.max(2.4,s/8);cities.push(c)
    }
    level()
    for(const w of typeof wonders==='undefined'?[]:wonders){const x0=xOf(w.lon<-25?w.lon+360:w.lon),z0=zOf(w.lat);let x=x0,z=z0;for(let k=0;k<200;k++){const a=k*2.4,r=k*2.2;x=x0+Math.cos(a)*r;z=z0+Math.sin(a)*r;if(wild(x,z)>1.4&&wild(x+18,z)>1&&wild(x-18,z)>1&&wild(x,z+18)>1&&wild(x,z-18)>1&&!cities.some(c=>Math.hypot(c.x-x,c.z-z)<c.half+62))break}sights.push({...w,x,z,y:Math.max(1.6,wild(x,z)),r:/콜로세움|피라미드|만리/.test(w.name)?34:20})}
    const ports=['건업','회계','번우','남해','북해','동래','광릉','교지','합포','요동','양평','낙랑','건안','오군'];for(const c of cities)if(c.key||ports.includes(c.name)){const h=quay(c);if(h)harbours.push(h)}
  }
  // The nearest stretch of open shore, square to the compass so that the quay can be built straight.
  function quay(c){
    let best=null,cost=1e9
    const reach=c.key&&towns[c.key].minor?430:1150;let sea=false;for(let i=0;i<16&&!sea;i++)for(let r=80;r<reach+320&&!sea;r+=60)sea=chart(c.x+Math.cos(i*.393)*r,c.z+Math.sin(i*.393)*r,2)<116;if(!sea)return null
    for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]])for(let s=-420;s<=420;s+=30){
      for(let t=Math.abs(s)<c.half+70?c.half+66:30;t<reach;t+=10){
        if(t+Math.abs(s)*.7>=cost)break
        const p=(e,q)=>[c.x+dx*(t+q)-dz*(s+e),c.z+dz*(t+q)+dx*(s+e)],deep=(e,q)=>wild(...p(e,q))<-1.7
        if(chart(...p(0,30),2)>138)continue
        if(!(deep(0,30)&&deep(0,90)&&deep(-24,30)&&deep(24,30)))continue
        if(![48,70,130,200].every(q=>deep(0,q)&&deep(-24,q)&&deep(24,q)))break
        if(chart(...p(0,260),2)>112||wild(...p(0,-26))<.4||wild(...p(0,-60))<.4)break
        const [x,z]=p(0,0);if(cities.some(o=>Math.max(Math.abs(o.x-x),Math.abs(o.z-z))<o.half+62)||harbours.some(h=>Math.hypot(h.x-x,h.z-z)<150)||sights.some(w=>Math.hypot(w.x-x,w.z-z)<70))break
        cost=t+Math.abs(s)*.7;best={x,z,dx,dz,ry:Math.atan2(dx,dz),y:1.9,city:c,harbour:true};break
      }
    }
    return best
  }
  function trails(){
    const by=k=>cities.find(c=>c.key===k)||cities.find(c=>!c.key&&c.name===k)
    const lay=(A,B,ax,az,ay,bx,bz,bY,n,port)=>{
      const l=Math.hypot(bx-ax,bz-az),k=Math.max(4,Math.round(l/14)),pts=[];for(let q=0;q<=k;q++){const t=q/k,o=(noise(n*13.7,t*l/70)-.5)*2*Math.min(26,l*.1)*Math.min(1,Math.sin(Math.PI*t)*1.6),x=lerp(ax,bx,t)-(bz-az)/l*o,z=lerp(az,bz,t)+(bx-ax)/l*o;pts.push([x,z,wild(x,z)])}
      // No road crosses a strait.
      let run=0;for(const p of pts){run=p[2]<-.4?run+1:0;if(run>4)return}
      const raw=pts.map(p=>p[2]);for(let q=0;q<=k;q++){let s=0,w=0;for(let e=-5;e<=5;e++){const u=clamp(q+e,0,k),g=1/(1+e*e*.25);s+=raw[u]*g;w+=g}const e=ease(0,3.2,Math.min(q,k-q)*14/34);pts[q][2]=lerp(q<k/2?ay:bY,Math.max(1.5,s/w),e);pts[q][3]=raw[q]<.2}
      roads.push({a:A.i,b:B.i,pts:port?pts:[[A.x,A.z,A.y,false],...pts,[B.x,B.z,B.y,false]],port})
    }
    // Neighbours are joined unless a third town lies between them: that leaves no city without a road and no needless one.
    const T=cities.filter(c=>c.key||['양평','낙랑','무위','돈황','교지','합포','건녕','영창','성도','안문','운중','장액','일남','구진'].includes(c.name)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);let n=300
    for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j],d=D(a,b);if(!a.key&&!b.key||d>far*(Math.min(a.z,b.z)>21000?2:a.lord||b.lord?1.6:1)||T.some(c=>c!==a&&c!==b&&Math.max(D(a,c),D(b,c))<d))continue;{const A=mouth(a,b),B=mouth(b,a);lay(a,b,...A,a.y,...B,b.y,n++)}}
    harbours.forEach((h,n)=>{const c=h.city,u=h.x-c.x,v=h.z-c.z,s=Math.abs(u)>Math.abs(v)?[Math.sign(u),0]:v>0?[0,1]:[Math.sign(u)||1,0];lay(c,c,c.x+s[0]*(c.half+4),c.z+s[1]*(c.half+4),c.y,h.x-h.dx*24,h.z-h.dz*24,h.y,400+n,true)})
  }
  // What feet stand on: ground, or whatever has been built above it.
  function setDecks(key,x,z,r,list){list?decks.set(key,{x,z,r,list}):decks.delete(key)}
  function floor(x,z,info){let y=-1e9;for(const g of decks.values()){if(Math.abs(x-g.x)>g.r||Math.abs(z-g.z)>g.r)continue;for(const d of g.list){const a=x-d.x,b=z-d.z;if(d.y>y&&Math.abs(a*d.c-b*d.s)<=d.w/2&&Math.abs(a*d.s+b*d.c)<=d.l/2)y=d.y}}const h=ground(x,z,info);if(y>h){if(info)info.road=0;return y}return h}
  // Final ground with roads and towns pressed into it. info collects what lies here.
  function ground(x,z,info){
    let h=wild(x,z),road=99,town=0
    for(const s of near(lanes,x,z)){const [d,t]=segment(x,z,s.a,s.b);if(d<road){road=d;if(d<22){info&&(info.bridge=s.a[3]||s.b[3])}}}
    if(road<22){
      let sum=0,w=0
      for(const s of near(lanes,x,z)){const [d,t]=segment(x,z,s.a,s.b);if(d<22){const g=1/(.4+d*d*d);sum+=lerp(s.a[2],s.b[2],t)*g;w+=g}}
      h=lerp(sum/w,h,ease(2.6,22,road))
    }
    {let sum=0,w=0,left=1;for(const c of near(forts,x,z)){const d=Math.max(Math.abs(x-c.x),Math.abs(z-c.z));if(d<c.half+c.skirt){const k=ease(c.half+7,c.half+c.skirt,d),g=(1-k)/(k+1e-5);sum+=c.y*g;w+=g;left*=k;town=Math.max(town,1-ease(c.half-1,c.half+9,d))}}if(w)h=lerp(sum/w,h,left)}
    for(const y of near(yards,x,z)){
      if(y.harbour){const a=x-y.x,b=z-y.z,t=a*y.dx+b*y.dz,s=Math.abs(-a*y.dz+b*y.dx),k=Math.max(ease(0,34,s-35),ease(0,30,-t-34),ease(0,9,t-3));if(k<1){h=lerp(y.y-.03,h,k);town=Math.max(town,(1-ease(30,40,s))*(1-ease(26,40,-t))*(t<14?1:0))}}
      else{const d=Math.hypot(x-y.x,z-y.z);if(d<y.r+26){h=lerp(y.y,h,ease(y.r,y.r+26,d));town=Math.max(town,.6*(1-ease(y.r*.8,y.r+4,d)))}}
    }
    if(info){info.road=road;info.town=town}
    return h
  }
  // Climate decides colour, trees and beasts.
  function biome(x,z){
    const lon=lonOf(x),lat=latOf(z),w=(noise(x/300,z/300)-.5)*2.4,W=(noise(x/1500+40,z/1500)-.5)*7+(noise(x/600,z/600+20)-.5)*3
    if(lon<94||lon>124||lat<17||lat>44)return climate(((lon+25)%360+360)%360-25+W,lat+w*.7+W*.55,lon+w+W)
    if(lat>34.6+w*.5&&lon<104.6+w||lat>39.6+w&&lon<109)return 'desert'
    if(lat>40.2+w*.6||lat>38.6+w&&lon<113)return 'steppe'
    if(lat<25.2+w)return 'jungle'
    if(lon<110.2+w&&lat<33.6)return 'shu'
    if(lat<32.8+w*.6)return 'wu'
    return 'wei'
  }
  // Broad belts of the earth, and the dry countries within them.
  const dry=[[-17,58,15,31.5],[34,62,12,35],[52,72,24,41],[72,96,35.5,43],[60,74,24,29.5],[119,144,-31,-18.5],[242,256,25,38],[279,287,-28,-4.5],[13,24,-29,-17]]
  function climate(lon,lat,l){
    const A=Math.abs(lat);if(lat>71.5||lat<-57||lat>62&&lon>303&&lon<342)return 'ice';if(A>57||lat>50.5&&lon>62&&lon<200||lat>52&&lon>190&&lon<300)return 'taiga'
    if(dry.some(([a,b,c,d])=>l>a&&l<b&&lat>c&&lat<d))return 'desert'
    if(lat>42&&lon>38&&lon<122||lat>31&&lat<51&&lon>251&&lon<266||lat>7&&lat<15.5&&lon>-17&&lon<44||lat<4&&lat>-26&&lon>26&&lon<42||lat>-40&&lat<-28&&lon>294&&lon<304)return 'steppe'
    if(A<12.5||A<21&&(lon>68&&lon<125||lon>262&&lon<312))return 'jungle'
    if(lon<40&&lat>43||lon>280&&lat>36||lon>234&&lon<244&&lat>38)return 'shu'
    return lat>30&&lat<44.5&&lon<48?'wei':lon>124&&lon<132?'wei':'wu'
  }
  return {TIERS,tierOf:c=>TIERS[c.tier]?.name||'',U,WIDE,straits,get loaded(){return !!relief},load,floor,setDecks,xOf,zOf,shoreAt:(x,z)=>chart(x,z,2),highAt:(x,z)=>chart(x,z,0),get harbours(){return harbours},get sights(){return sights},ground,wild,biome,noise,hash,lerp,clamp,ease,steepness,lakes,rivers,lonOf,latOf,get cities(){return cities},get roads(){return roads},
    nearCity(x,z,r=400){let best=null,b=r;for(const c of cities){const d=Math.hypot(c.x-x,c.z-z);if(d<b){b=d;best=c}}return best}}
})()
