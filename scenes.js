// Where a conversation is staged. Scripts name a kind of place; the chapter, the
// season and the road travelled decide which of the built sets stands for it.
const setNames={snow:'눈 덮인 마을',bamboo:'대숲',forest:'깊은 숲',moon:'달밤의 강가',blaze:'불길 속',palace:'궁전',study:'서재',pond:'연못 정원',wall:'성벽 위',tent:'군막',night:'밤의 진영',plain:'들판',
  deck:'배 위',storm:'폭풍의 바다',paddy:'논길',cliff:'벼랑길',market:'저잣거리',hamlet:'마을',harbor:'항구',goguryeo:'산성',korea:'한옥 궁성',steppe:'초원',wa:'바다 건너 섬',jungle:'밀림',tibet:'설산 고원',desert:'사막',
  india:'석탑의 도시',persia:'아치의 궁전',rome:'대리석 광장',egypt:'강가의 신전',britain:'선돌의 언덕',taiga:'얼음 숲',maya:'피라미드 광장',andes:'안데스 고원',prairie:'대평원',outback:'붉은 대륙',coast:'바닷가',ruin:'잊힌 유적'}
// A name on its own is one of the new sets; names with a dash are the older plates.
const usualSets={
  hall:['palace','iso-hall'],court:['iso-hall','study','pond','iso-hall'],inn:['iso-inn'],hut:['iso-hut'],street:['iso-street','market'],gate:['iso-street','market','pond','wall'],
  market:['market'],village:['hamlet','paddy'],town:['iso-town','wall'],keep:['wall','iso-town'],ferry:['harbor','iso-ferry'],war:['deck'],army:['plain','iso-camp','night'],
  camp:['tent','iso-camp','night'],valley:['cliff','forest','iso-pass','moon','bamboo'],training:['plain'],peach:['iso-peach']
}
// Battles and journeys remembered for their weather or their ground.
const famousSets={
  광종:{valley:['plain'],army:['plain']},하내:{valley:['paddy'],army:['plain']},호로관:{valley:['blaze'],army:['iso-camp'],court:['tent']},형양:{valley:['blaze'],court:['tent']},평원:{valley:['paddy'],village:['paddy']},북해:{valley:['coast']},서주:{valley:['harbor'],village:['hamlet']},
  소패:{valley:['night']},하비:{valley:['harbor'],court:['tent'],army:['harbor']},백마:{army:['plain'],valley:['plain']},여남:{valley:['forest']},박망:{valley:['blaze','forest'],hut:['snow'],army:['forest']},
  강하:{hut:['snow'],valley:['snow'],ferry:['harbor']},장판:{valley:['plain'],village:['plain'],army:['plain']},적벽:{war:['deck'],valley:['blaze'],camp:['harbor','night'],ferry:['harbor'],court:['tent']},
  강릉:{valley:['harbor'],court:['tent']},성도:{valley:['cliff'],court:['tent','palace']},강주:{valley:['cliff']},파서:{valley:['cliff']},낙성:{valley:['cliff']},부성:{valley:['cliff']},
  정군산:{valley:['cliff'],army:['cliff']},한수:{valley:['night'],army:['night']},한중:{valley:['cliff'],army:['cliff']},번성:{valley:['harbor'],ferry:['harbor'],army:['harbor']},이릉:{valley:['blaze'],army:['forest'],court:['tent']},
  남중:{valley:['jungle'],army:['jungle'],village:['jungle'],court:['tent']},기산:{valley:['cliff'],court:['tent']},오장원:{valley:['night'],court:['tent'],camp:['tent','night']},기곡:{valley:['snow','cliff'],army:['cliff']},
  계교:{valley:['plain'],army:['plain']},장사:{court:['pond','iso-hall']},평양:{valley:['steppe'],army:['steppe']},동관:{valley:['steppe','night'],army:['steppe'],ferry:['harbor'],court:['tent']},위수:{valley:['steppe'],army:['steppe'],court:['tent']},기성:{valley:['steppe'],town:['wall']},
  횡강:{valley:['harbor'],ferry:['harbor']},곡아:{valley:['moon']},환성:{court:['pond','iso-hall']},유수:{valley:['harbor'],court:['tent']},합비:{valley:['harbor'],army:['plain']},신정:{valley:['forest'],army:['forest']},회계:{valley:['coast'],ferry:['coast']},오군:{village:['market']},
  관도:{valley:['blaze','night'],court:['tent'],camp:['tent']},허창:{court:['palace'],valley:['paddy']},업성:{valley:['harbor'],court:['tent']},양양:{valley:['paddy'],court:['palace']},견성:{town:['wall']},동평:{valley:['paddy']},
  곡산:{valley:['snow'],army:['snow'],court:['tent']},조수:{valley:['harbor'],army:['plain']},단곡:{valley:['cliff'],army:['cliff'],court:['tent']},검각:{valley:['cliff'],army:['cliff'],court:['tent']}
}
const indoorSets=new Set(['iso-hall','iso-inn','iso-hut','palace','study','tent'])
const slantSets=new Set(['iso-town','iso-street'])
// Plates taken from 45 degrees above. The older courtyard plates already look down at a slant of their own.
const tilted=set=>!['iso-town','iso-shut','iso-street','iso-peach','iso-pass','iso-city'].includes(set)
const slantCentre={palace:[53,61],hall:[52,59],tent:[52,61],study:[52,60],inn:[50,55],deck:[52,60],storm:[52,60]}
const winter=()=>state.month<3||state.month===12
// The first line of a run chooses; every later line in that run stays put.
function chooseSet(lines,idx,intro){
  const place=lines[idx][0]
  if(intro)return 'iso-'+place
  if(setNames[place])return place
  let from=idx
  while(from&&lines[from-1][0]===place)from--
  const arc=mode==='history'&&!state.realm&&$('#inside').hidden?currentArc()||storyNow().arcs.at(-1):null
  const run=lines.slice(0,from).filter((l,i)=>i===0||l[0]!==lines[i-1][0]).length
  let pool=arc&&famousSets[arc.place]?.[place]||usualSets[place]||['iso-street']
  if(place==='hut'&&state.month<4)pool=['snow','iso-hut']
  if(winter()&&place==='village')pool=['snow']
  // Horses and marching columns need open ground.
  const seed=arc?state.chapter*5+lead*3+run:dateKey()+run*3+(lines[from][1]??7)
  return pool[Math.abs(seed)%pool.length]
}
const setImage=set=>tilted(set)?`assets/top-${set.replace('iso-','')}.webp`:`assets/${set.startsWith('iso-')?set==='iso-camp'||set==='iso-ferry'?set.slice(4):set:'set-'+set}.webp`

// ---------- Weather in front of the stage ----------
const weather=(()=>{
  const kinds={snow:'snow',taiga:'snow',tibet:'snow',blaze:'ember',storm:'rain',britain:'drizzle',forest:'mote',bamboo:'leaf',jungle:'mote',desert:'dust',egypt:'dust',outback:'dust',ruin:'dust',steppe:'dust',
    moon:'glow',night:'spark',tent:'spark',study:'spark','iso-inn':'spark','iso-camp':'spark',pond:'petal',hamlet:'leaf',plain:'leaf',prairie:'leaf',goguryeo:'leaf',wa:'petal','iso-pass':'leaf'}
  const count={snow:130,ember:90,rain:150,drizzle:70,mote:42,leaf:20,dust:60,glow:26,spark:26,petal:24}
  let canvas,ctx,frame,bits=[],kind,last,flash=0
  const spawn=(any)=>({x:Math.random(),y:any?Math.random():-.05,z:.35+Math.random()*.65,p:Math.random()*9,v:.7+Math.random()*.6})
  function start(set){
    stop()
    kind=kinds[set]
    if(!kind||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    canvas=document.createElement('canvas');canvas.id='weather';ctx=canvas.getContext('2d')
    $('#stage').insertBefore(canvas,$('#stageBar'))
    bits=Array.from({length:Math.round(count[kind]*(innerWidth<700?.6:1))},()=>spawn(true))
    last=performance.now();frame=requestAnimationFrame(draw)
  }
  function stop(){cancelAnimationFrame(frame);canvas?.remove();canvas=null}
  function draw(now){
    if(!canvas)return
    frame=requestAnimationFrame(draw)
    if(now-last<28||document.hidden)return
    const dt=Math.min(.08,(now-last)/1000),t=now/1000,w=canvas.clientWidth,h=canvas.clientHeight;last=now
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.clearRect(0,0,w,h)
    const u=h/700
    if(kind==='rain'){
      if(Math.random()<.006)flash=1
      if(flash>.02){ctx.fillStyle=`rgba(222,234,255,${flash*.55})`;ctx.fillRect(0,0,w,h);flash*=.82}
    }
    for(const b of bits){
      const s=Math.sin(t*1.3+b.p)
      if(kind==='snow'){
        b.y+=dt*.13*b.z*b.v;b.x+=dt*(.035+.02*s)*b.z
        ctx.fillStyle=`rgba(255,255,255,${.45+.5*b.z})`;ctx.beginPath();ctx.arc(b.x*w,b.y*h,(1+2.9*b.z*b.z)*u,0,7);ctx.fill()
      }else if(kind==='rain'||kind==='drizzle'){
        b.y+=dt*(1.5+b.z)*b.v;b.x-=dt*.26
        ctx.strokeStyle=`rgba(205,224,240,${kind==='rain'?.34:.2})`;ctx.lineWidth=(.6+b.z)*u;ctx.beginPath();ctx.moveTo(b.x*w,b.y*h);ctx.lineTo(b.x*w+7*u,b.y*h-34*b.z*u);ctx.stroke()
      }else if(kind==='ember'||kind==='spark'){
        b.y-=dt*(kind==='ember'?.17:.06)*b.v;b.x+=dt*(.035+.045*s)*b.z
        if(b.y<-.03||b.x>1.05){b.y=1.02;b.x=Math.random()}
        const a=(.35+.65*Math.abs(Math.sin(t*5+b.p)))*Math.min(1,b.y*2.4),r=(1+2.2*b.z)*u*(kind==='ember'?1.15:.75)
        ctx.globalCompositeOperation='lighter'
        ctx.fillStyle=`rgba(255,96,16,${a*.28})`;ctx.beginPath();ctx.arc(b.x*w,b.y*h,r*3,0,7);ctx.fill()
        ctx.fillStyle=`rgba(255,205,110,${a})`;ctx.beginPath();ctx.arc(b.x*w,b.y*h,r,0,7);ctx.fill()
        ctx.globalCompositeOperation='source-over';continue
      }else if(kind==='mote'||kind==='glow'){
        b.x+=dt*.012*s;b.y+=dt*.012*Math.cos(t*.7+b.p)
        const a=.25+.6*Math.max(0,Math.sin(t*1.1+b.p*3)),r=(kind==='glow'?2.1:1.4)*u*(b.z+.3)
        ctx.globalCompositeOperation='lighter'
        ctx.fillStyle=kind==='glow'?`rgba(190,255,130,${a*.3})`:`rgba(255,240,170,${a*.2})`;ctx.beginPath();ctx.arc(b.x*w,b.y*h,r*4,0,7);ctx.fill()
        ctx.fillStyle=kind==='glow'?`rgba(235,255,190,${a})`:`rgba(255,250,215,${a*.8})`;ctx.beginPath();ctx.arc(b.x*w,b.y*h,r,0,7);ctx.fill()
        ctx.globalCompositeOperation='source-over';continue
      }else if(kind==='dust'){
        b.x+=dt*(.10+.10*b.z);b.y+=dt*.012*s
        ctx.fillStyle=`rgba(236,206,150,${.10+.14*b.z})`;ctx.beginPath();ctx.ellipse(b.x*w,(.35+b.y*.65)*h,(7+17*b.z)*u,(1.2+1.6*b.z)*u,0,0,7);ctx.fill()
      }else{
        b.y+=dt*.085*b.v;b.x+=dt*(.045+.05*s)
        ctx.save();ctx.translate(b.x*w,b.y*h);ctx.rotate(t*1.4*b.v+b.p);ctx.scale(1,.35+.65*Math.abs(Math.sin(t*2+b.p)))
        ctx.fillStyle=kind==='petal'?['#ffd3e2','#ffb3cd','#fff0f5'][b.p|0&1]||'#ffc4d8':['#c98a2c','#9aa23a','#b4551f'][(b.p|0)%3]
        ctx.beginPath();ctx.ellipse(0,0,5.4*b.z*u+1,2.6*b.z*u+.6,0,0,7);ctx.fill();ctx.restore()
      }
      if(b.y>1.06||b.x>1.08||b.x<-.08)Object.assign(b,spawn(),{x:kind==='dust'?-.07:Math.random(),y:kind==='dust'?Math.random():-.05})
    }
  }
  return {start,stop}
})()
