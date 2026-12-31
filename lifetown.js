// Life in the streets of the city picture: people baked in the picture's own perspective (assets/iso-folk.webp),
// walking its lanes, drilling, hoeing, talking. Where someone is depends only on the clock, so nothing need be kept.
const townFolk_=(()=>{
  const CW=92,CH=112,FX=46,FY=98,SIZE=.76,phone=matchMedia('(pointer:coarse)').matches
  // Rows of the sheet: four headings to a suit — toward the lower right, upper right, upper left, lower left.
  const suit={blue:0,green:1,red:2,elder:3,ochre:4,grey:5,white:6,smith:7,plum:8,jade:9,rose:10,sky:11,amber:12,guard:13,soldier:14,shield:15}
  const dirs=[[.579,.4075],[.815,-.29],[-.579,-.4075],[-.815,.29]].map(([x,y])=>{const l=Math.hypot(x,y);return [x/l,y/l]}),heading=(x,y)=>{let b=0,d=-2;dirs.forEach(([a,c],i)=>{const k=(a*x+c*y)/Math.hypot(x,y);if(k>d){d=k;b=i}});return b}
  // Lanes in picture pixels, 1920 by 1152, and how many use them.
  const lanes=[
    [[640,690],[760,634],[860,590],[960,547],[1070,500],[1175,458]],[[1175,458],[1090,452],[1118,392]],[[730,412],[800,455],[872,510],[960,547],[1070,500]],[[960,547],[1035,612]],
    [[1165,345],[1262,268],[1330,318],[1400,284],[1545,318]],[[62,868],[135,905],[182,938]],[[52,950],[92,1012],[196,1062],[120,1118]],[[1512,1016],[1600,1072],[1700,1128]],[[1660,985],[1780,1062],[1880,1040]],[[1780,1062],[1826,1128]],
    [[205,16],[300,58],[402,112]],[[58,78],[122,132],[330,132],[428,156]],[[640,690],[760,634],[860,590]],[[1070,500],[960,547],[860,590]]]
  const crowd=[0,0,0,2,12,4,13,0,2,4,6,7,8,11,10,3,1,5,12,0,13,8,6,2,4,7,11,0,3,10,9,12,1,13,5,0,6,8]
  const plain=['blue','rose','elder','green','sky','ochre','red','plum','grey','jade','white','amber','smith']
  // Those who stay where they are: x, y, heading, suit, how they pass the time.
  const still=[[648,585,2,'soldier','hit'],[708,560,2,'guard','hit'],[764,532,2,'soldier','hit'],[585,612,2,'guard','hit'],[815,522,3,'shield'],[1034,420,0,'guard'],[1142,372,0,'guard'],[1462,300,3,'guard'],[1580,372,3,'guard'],
    [180,238,1,'ochre','hoe'],[262,205,2,'elder','hoe'],[310,290,3,'grey','hoe'],[378,322,1,'ochre','hoe'],[215,300,0,'elder','hoe'],[884,768,1,'rose'],[952,752,2,'elder'],[1222,776,1,'sky'],[1008,596,2,'amber'],[1052,574,3,'green'],[700,672,1,'plum'],[736,660,3,'white'],
    [1232,742,3,'grey'],[1204,756,1,'red'],[1408,792,0,'smith'],[1800,1090,1,'jade'],[1836,1076,3,'blue'],[1008,528,0,'red'],[1040,540,2,'sky'],[120,1060,1,'rose'],[150,1048,3,'elder'],[250,34,0,'grey'],[1560,1052,1,'ochre']]
  const homes=[[806,474,0],[1110,448,3],[912,574,0],[1176,408,3],[700,640,0],[1352,300,3],[1000,500,0]]
  let sheet=null,loading=null
  const load=()=>loading??=new Promise(ok=>{const i=new Image();i.onload=()=>{sheet=i;ok()};i.onerror=()=>{loading=null;ok()};i.src='assets/iso-folk.webp'})
  const rnd=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
  function stamp(g,row,frame,x,y,k,flip){const s=SIZE*k;g.fillStyle='rgba(28,18,8,.30)';g.beginPath();g.ellipse(x+7*k,y+1.500*k,15*k,5*k,.18,0,7);g.fill();g.drawImage(sheet,(row%2*10+frame)*CW,(row>>1)*CH,CW,CH,x-FX*s,y-FY*s,CW*s,CH*s)}
  // There and back along a lane, resting a while at either end.
  const measure=set=>set.map(l=>{const a=[0];for(let i=1;i<l.length;i++)a.push(a[i-1]+Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]));return a})
  function stroll(n,l,a,t,kid){
    const L=a.at(-1),v=(kid?72:34)+rnd(n,3)*12,rest=(kid?.8:2.5)+rnd(n,4)*5,go=L/v,T_=2*(go+rest);let u=(t+rnd(n,5)*T_)%T_,back=false;if(u>go+rest){u-=go+rest;back=true}const move=u<go,d=back?L-Math.min(L,u*v):Math.min(L,u*v);let i=1;while(i<a.length-1&&a[i]<d)i++
    const k=(d-a[i-1])/(a[i]-a[i-1]),[x0,y0]=l[i-1],[x1,y1]=l[i],dx=x1-x0,dy=y1-y0,m=Math.hypot(dx,dy),side=(rnd(n,6)-.5)*9+(back?5:-5),s=back?-1:1;return {x:x0+dx*k-dy/m*side*.7,y:y0+dy*k+Math.abs(dx/m)*side*.7,h:heading(dx*s,dy*s),f:move?Math.floor(d*(kid?.13:.105)+rnd(n,7)*8)%8:8+Math.floor(t*.7+n)%2}}
  const looks=id=>lifeWoman(id)?['rose','sky','jade','plum'][id%4]:heroes[id].role==='책사'?['blue','white','red'][id%3]:heroes[id].role==='방패병'?'shield':['soldier','guard'][id%2]
  // Where officers stand about: open spots along the lanes, clear of one another and of the signboards.
  function corners(pic){
    const signs=Object.values(pic.spots).map(([x,y])=>[x*19.2,y*11.52]),out=[];for(const l of pic.lanes)for(const [x,y] of l){if(x<110||x>1810||y<150||y>1100||x<560&&y<230)continue;if(signs.some(([a,b])=>Math.abs(a-x)<118&&y>b-50&&y<b+140)||out.some(q=>Math.abs(q[0]-x)<118&&Math.abs(q[1]-y)<74))continue;out.push([x,y,out.length%2?3:0])}
    return out.sort((a,b)=>Math.hypot(a[0]-960,(a[1]-600)*1.4)-Math.hypot(b[0]-960,(b[1]-600)*1.4))
  }
  function start(canvas,t,pic,season){
    const ways=pic?pic.lanes:lanes,lens=measure(ways),posts=pic?pic.still:still,nooks=pic?corners(pic):homes,laneOf=i=>pic?Math.floor(Math.pow(rnd(i,t+11),1.5)*ways.length):crowd[i]
    const T=state.life.towns[t],K=phone?.66:1,g=canvas.getContext('2d');canvas.width=1920*K;canvas.height=1152*K
    const n=Math.round((ways.length?clamp((14+lifeTowns[t].size*7)*(.55+T.order/130),12,crowd.length):0)*(phone?.85:1)),men=menIn(t).filter(i=>i!==lead).sort((a,b)=>bondOf(b)-bondOf(a)||a-b).slice(0,Math.min(7,nooks.length)),spots=men.map((id,i)=>({id,x:nooks[i][0],y:nooks[i][1],h:nooks[i][2]}));let last=0
    const tick=now=>{
      if(!canvas.isConnected)return;requestAnimationFrame(tick);if(!sheet||document.hidden||$('#life').hidden||now-last<(phone?55:42)||$('#panel').open&&phone)return;last=now
      const s=now/1000,list=[];for(let i=0;i<n;i++){const kid=i%9===5,q=laneOf(i),p=stroll(i+t*7,ways[q],lens[q],s,kid);list.push([p.y,suit[kid?i%2?'rose':'green':plain[(i*5+t)%plain.length]]*4+p.h,p.f,p.x,p.y,kid?.68:.96+rnd(i,9)*.08])}
      for(const [i,[x,y,h,who,act]] of posts.entries()){if(season==='겨울'&&act==='hoe'&&!southern.has(cityNo(t)))continue;if(!pic&&act!=='hit'&&act!=='hoe'&&i>20&&i%3===t%3)continue;const u=s*.62+rnd(i,2)*9;if(act==='hit'){const base=(who==='guard'?64:68)+h,q=u%2.2;list.push([y,q<1?base:suit[who]*4+h,q<1?Math.floor(q*9.99):8+Math.floor(u)%2,x,y,1])}else if(act==='hoe'){const q=Math.floor(u*2.4)%8;list.push([y,suit[who]*4+h,q<5?q:8,x+Math.sin(u*.22)*16,y+Math.sin(u*.22)*11,.96])}else list.push([y,suit[who]*4+h,8+Math.floor(u)%2,x,y,1])}
      // A watchman on the wall.
      if(!pic){const u=(s/34)%2,k=u<1?u:2-u;list.push([999,suit.guard*4+(u<1?0:2),Math.floor(s*7)%8,1722+k*170,258+k*128,.9])}
      for(const p of spots)list.push([p.y,suit[looks(p.id)]*4+p.h,8+Math.floor(s*.6+p.id)%2,p.x,p.y,1.1])
      g.setTransform(K,0,0,K,0,0);g.clearRect(0,0,1920,1152);list.sort((a,b)=>a[0]-b[0]);for(const [,row,f,x,y,k] of list)stamp(g,row,f,x,y,k)
      if(season){for(const [x,y,s,a] of seasonPictures.drift(season,now,season==='겨울'?phone?70:130:phone?22:38)){if(season==='겨울'){g.fillStyle='rgba(255,255,255,.82)';g.beginPath();g.arc(x,y,2.1*s+.6,0,7);g.fill()}else{g.save();g.translate(x,y);g.rotate(a);g.scale(1,.35+.6*Math.abs(Math.sin(a*1.3)));g.fillStyle=season==='봄'?'rgba(255,205,214,.92)':['rgba(214,120,40,.92)','rgba(226,170,60,.92)','rgba(176,70,36,.92)'][Math.round(s*20)%3];g.beginPath();g.ellipse(0,0,season==='봄'?4.6*s:6*s,season==='봄'?3*s:3.6*s,0,0,7);g.fill();g.restore()}}}
      const F=phone?25:17;g.font=`700 ${F}px "Malgun Gothic",sans-serif`;g.textAlign='center';g.textBaseline='middle';for(const p of spots){const name=heroes[p.id].name,w=g.measureText(name).width+16,y=p.y-92-(F-17)/2;g.fillStyle='#1b1409e0';g.beginPath();g.roundRect(p.x-w/2,y-F*.7,w,F*1.4,5);g.fill();g.fillStyle=forceOf(manOf(p.id)?.f)?.color||'#8b8b85';g.fillRect(p.x-w/2+3,y-8,3,16);g.fillStyle='#ffe9b8';g.fillText(name,p.x+2,y)}
    };load().then(()=>requestAnimationFrame(tick))
    canvas.onclick=e=>{const r=canvas.getBoundingClientRect(),k=Math.max(r.width/1920,r.height/1152),x=(e.clientX-r.left-r.width/2)/k+960,y=(e.clientY-r.top-r.height/2)/k+576,p=spots.filter(q=>Math.abs(q.x-x)<52&&y<q.y+16&&y>q.y-112).sort((a,b)=>b.y-a.y)[0];if(p)lifeVisit(p.id)}
  }
  // Signboards stand by their own doors; on a narrow screen they are nudged in from the edge and apart.
  function signs(box,pic){
    const el=box.querySelectorAll('.lifeSpot'),w=box.clientWidth,h=box.clientHeight;if(!pic||!w)return;const k=Math.max(w/1920,h/1152),plate=box.querySelector('.lifePlate'),P=plate?[plate.offsetLeft+plate.offsetWidth+6,plate.offsetTop+plate.offsetHeight+6]:[0,0],list=[...el].map(b=>{const [x,y]=pic.spots[b.dataset.spot];return {b,x:(x*19.2-960)*k+w/2,y:(y*11.52-576)*k+h/2,a:b.offsetWidth/2+3,c:b.offsetHeight/2+3}}),fit=q=>{q.x=clamp(q.x,q.a,w-q.a);q.y=clamp(q.y,q.c,h-q.c);if(q.x-q.a<P[0]&&q.y-q.c<P[1])q.y=P[1]+q.c}
    for(let n=0;n<60;n++){let moved=false;list.forEach(fit);for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const p=list[i],q=list[j],dx=q.x-p.x,dy=q.y-p.y,ox=p.a+q.a-Math.abs(dx),oy=p.c+q.c-Math.abs(dy);if(ox<=0||oy<=0)continue;moved=true;if(oy<ox){const s=(dy<0?-1:1)*(oy/2+.5);p.y-=s;q.y+=s}else{const s=(dx<0?-1:1)*(ox/2+.5);p.x-=s;q.x+=s}}if(!moved)break}
    for(const q of list){fit(q);q.b.style.left=q.x+'px';q.b.style.top=q.y+'px'}
  }
  return {start,load,signs,get ready(){return !!sheet}}
})()
