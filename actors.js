// The DOM holds the blocking and dialogue cues. Both renderers use the same marks.
const stage3D=(()=>{
  let renderer,camera,scene,frame,host,last=0,ground
  const rigs=new Map()
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let illustrated=false,slope=.539
  const page=document.createElement('canvas'),paper=page.getContext('2d')
  page.id='models'
  page.setAttribute('aria-hidden','true')
  const sprite=inkCast.surface()
  function init(){
    const canvas=document.createElement('canvas')
    canvas.id='models'
    canvas.setAttribute('aria-hidden','true')
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
    if(!context)return false
    canvas.addEventListener('webglcontextlost',()=>host?.classList.remove('rendering'))
    canvas.addEventListener('webglcontextrestored',()=>host?.classList.add('rendering'))
    renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    scene=new T.Scene()
    ground=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({color:0x291c10,opacity:.30}))
    ground.rotation.x=-Math.PI/2
    ground.receiveShadow=true
    scene.add(ground)
    const sun=Workshop.lighting(scene,renderer)
    sun.position.set(-9,12,.8)
    sun.castShadow=true
    sun.shadow.mapSize.set(1024,1024)
    Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:60})
    sun.shadow.normalBias=.012
    sun.shadow.bias=-.0004
    camera=new T.OrthographicCamera(-12,12,6,-6,.1,130)
    camera.position.set(0,32,50)
    camera.lookAt(0,0,0)
    return true
  }
  // Cut garments stay on the rack between scenes; the oldest unused ones go first.
  const garments=new Map()
  function remove(el,m){
    rigs.delete(el)
    if(!m.root)return
    scene.remove(m.root)
    m.root.userData.release()
    m.garment.users--
    for(const [key,g] of garments){
      if(garments.size<=16)break
      if(g.users)continue
      g.geometry.dispose()
      garments.delete(key)
    }
  }
  function buildRig(id,rider){
    const key=(rider?'h':'')+id,rack=garments.get(key)
    const m=Workshop.model(id,rider,rack?.geometry)
    m.garment=rack||{geometry:m.mesh.geometry,users:0}
    m.garment.users++
    garments.delete(key)
    garments.set(key,m.garment)
    m.mesh.castShadow=m.mesh.receiveShadow=true
    return m
  }
  function stop(){
    cancelAnimationFrame(frame)
    for(const [el,m] of rigs)remove(el,m)
    if(renderer)renderer.domElement.remove()
    page.remove()
    host?.classList.remove('rendering')
    host?.classList.remove('illustrated')
    host=null
  }
  function start(parent){
    stop()
    if(!illustrated&&!renderer&&!init())illustrated=true
    host=parent
    parent.prepend(illustrated?page:renderer.domElement)
    parent.classList.toggle('illustrated',illustrated)
    parent.classList.toggle('rendering',illustrated||!renderer.getContext().isContextLost())
    frame=requestAnimationFrame(draw)
  }
  function style(useInk){
    illustrated=useInk
    if(host)start(host)
  }
  function drawInk(el,r,m,turn,ms,dt,t,moving,marching,speaking,bow){
    const ride=el.classList.contains('rider')
    const dx=r.x-m.lastX,dy=r.y-m.lastY
    m.lastX=r.x
    m.lastY=r.y
    const dist=Math.hypot(dx,dy*1.58)
    const walking=(moving||marching)&&dist>.05&&!reduce.matches
    if(walking)m.phase+=Math.min(.22,dist/(r.height*.68))
    m.walk+=((walking?1:0)-m.walk)*Math.min(1,dt*18)
    if(bow&&!m.bowing)m.began=ms
    m.bowing=bow
    const salute=bow&&!reduce.matches?Math.sin(Math.PI*Math.min(1,(ms-m.began)/1100)):0
    // A diagonal step on the stage isn't a turn away from the viewer.
    // Only the departing column wears its cloaks toward the camera.
    if(walking&&Math.abs(dx)>.1)m.left=dx<0
    else if(!walking)m.left=turn<0
    const size=r.height*104/(ride?76:60)
    if(!size||r.x<-size||r.x>host.clientWidth+size)return
    inkCast.render(sprite,m.id,ride,marching,m.phase,m.walk,salute,t+m.id*2.44,speaking,m.left)
    paper.globalAlpha=marching?+getComputedStyle(el).opacity:1
    paper.fillStyle='#28191263'
    paper.beginPath()
    paper.ellipse(r.x+r.height*.06,r.y-r.height*.024,r.height*(ride?.397:.245),r.height*.085,-.09,0,Math.PI*2)
    paper.fill()
    paper.drawImage(sprite,r.x-size/2,r.y-size*98/104,size,size)
    paper.globalAlpha=1
  }
  function draw(ms){
    if(!host)return
    frame=requestAnimationFrame(draw)
    if(ms-last<(illustrated?40:30))return
    const dt=Math.min(.09,(ms-last)*.001)
    last=ms
    const canvas=illustrated?page:renderer.domElement
    const {left,top,width:w,height:h}=canvas.getBoundingClientRect()
    if(!w||!h||document.hidden||!illustrated&&renderer.getContext().isContextLost())return
    const dpr=Math.min(2,Math.max(1.5,devicePixelRatio||1),2048/w,2048/h)
    if(illustrated){
      if(page.width!==Math.round(w*dpr))page.width=Math.round(w*dpr)
      if(page.height!==Math.round(h*dpr))page.height=Math.round(h*dpr)
      paper.setTransform(dpr,0,0,dpr,0,0)
      paper.clearRect(0,0,w,h)
      paper.imageSmoothingQuality='high'
    }else if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)
      camera.left=-6*w/h
      camera.right=-camera.left
      camera.updateProjectionMatrix()
    }
    for(const [el,m] of rigs)if(!host.contains(el))remove(el,m)
    const actors=[...host.querySelectorAll('[data-actor]')]
    const positions=new Map()
    for(const el of actors){
      const r=el.getBoundingClientRect()
      positions.set(el,{x:(r.left+r.right)/2-left,y:r.bottom-top,height:r.height})
    }
    slope=groundSlope(host)
    if(!illustrated&&camera.userData.slope!==slope){
      camera.userData.slope=slope
      camera.position.set(0,59.4*slope,59.4*Math.sqrt(1-slope*slope))
      camera.lookAt(0,0,0)
    }
    const t=reduce.matches?0:ms*.001
    if(illustrated)actors.sort((a,b)=>positions.get(a).y-positions.get(b).y)
    for(const el of actors){
      const r=positions.get(el),{x,y}=r
      const moving=el.classList.contains('moving'),marching=el.classList.contains('marcher')
      const speaking=el.classList.contains('speaking'),bow=el.classList.contains('bow')
      const facing=el.classList.contains('faceLeft')?-1:1
      const target=el.dataset.look===undefined?null:positions.get(host.querySelector(`[data-actor="${el.dataset.look}"]`))
      const aim=target?Math.atan2(target.x-x,(target.y-y)/slope):0
      const stance=el.classList.contains('rider')?1.105:.945
      const turn=marching?-2.46:facing*(+el.dataset.yaw||(moving?1.39:target?(stance*.57+Math.abs(aim)*.43)*(slope>.6?.8:1):stance))
      let m=rigs.get(el)
      if(!m){
        const model=castId(+el.dataset.actor)
        if(illustrated)m={id:model}
        else{
          m=buildRig(model,el.classList.contains('rider'))
          m.root.rotation.y=turn
          scene.add(m.root)
        }
        rigs.set(el,m)
        m.walk=0
        m.gaze=m.v=m.spin=0
        m.tilt=0
        m.phase=+el.dataset.phase||0
        m.lastX=x
        m.lastY=y
      }
      if(illustrated){
        drawInk(el,r,m,turn,ms,dt,t,moving,marching,speaking,bow)
        continue
      }
      const height=r.height*12/h
      const scale=height/(m.ride?2.54:1.854)
      m.root.scale.setScalar(scale)
      m.root.position.set((x-w/2)*12/h,0,(y-h/2)*12/h/slope)
      m.root.visible=x>-r.height&&x<w+r.height&&(!marching||+getComputedStyle(el).opacity>.22)
      const dx=x-m.lastX,dz=(y-m.lastY)/slope,travel=Math.hypot(dx,dz)
      m.lastX=x
      m.lastY=y
      const walking=(moving||marching)&&travel>.05&&r.height>0
      const metres=walking?Math.min(.8,travel*12/(h*scale)):0
      m.v+=((walking?metres/dt:0)-m.v)*Math.min(1,dt*9)
      // Bodies follow their path all the way round, no faster than feet can manage.
      const heading=walking&&el.dataset.sidle===undefined?Math.atan2(dx,dz):turn
      const delta=Math.atan2(Math.sin(heading-m.root.rotation.y),Math.cos(heading-m.root.rotation.y))
      const most=(m.ride?2.7+m.v*.6:6)*dt
      const turned=reduce.matches?delta:Math.max(-most,Math.min(most,delta*Math.min(1,dt*7)))
      m.root.rotation.y+=turned
      m.spin+=(Math.abs(turned)/dt-m.spin)*Math.min(1,dt*10)
      m.root.rotation.z+=(Math.max(-.1,Math.min(.1,m.ride?-turned/dt*m.v*.022:0))-m.root.rotation.z)*Math.min(1,dt*6)
      if(!reduce.matches){
        const back=walking&&Math.cos(Math.atan2(dx,dz)-m.root.rotation.y)<-.3?-1:1
        m.phase+=back*metres/Workshop.gait(!!m.ride,m.v).length+(walking?0:Math.abs(turned)*(m.ride?.36:.3))
      }
      m.walk+=((walking?1:Math.min(.85,m.spin/1.3))-m.walk)*Math.min(1,dt*10)
      if(bow&&!m.bowing)m.began=t
      m.bowing=bow
      const salute=bow?Math.sin(Math.min(1,(t-m.began)/1.12)*Math.PI):0
      Workshop.pose(m,t+m.id*3.71+(+el.dataset.phase||0),m.walk,salute,speaking,m.phase)
      const focus=target?Math.max(-.52,Math.min(.52,aim-turn)):0
      const tilt=target?(r.height-target.height)/r.height*.31:0
      const response=reduce.matches?1:Math.min(1,dt*6)
      m.gaze+=(focus-m.gaze)*response
      m.tilt+=(tilt-m.tilt)*response
      m.neck.rotation.y+=m.gaze
      m.neck.rotation.x+=m.tilt
      el.strike?.(el,m,ms)
    }
    if(!illustrated)renderer.render(scene,camera)
  }
  function refresh(){
    cancelAnimationFrame(frame)
    last=-100
    draw(performance.now())
  }
  return {start,stop,style,refresh,get illustrated(){return illustrated}}
})()
function makeActor(id,mounted=false){
  const el=document.createElement('div')
  el.dataset.actor=id
  el.classList.toggle('rider',mounted)
  el.innerHTML=`<i style="background-image:url(assets/unit-${mounted?'h':''}${modelId(id)}.webp)"></i><b>${castName(id)}</b>`
  return el
}
// How steeply each plate looks down on its ground: the slanted plates, then the eye-level sets.
const steepPlates=new Set(['iso-town','iso-shut','iso-street','iso-peach','iso-pass','iso-city','field'])
const groundSlope=host=>host?.dataset?.tilt==='true'?.7071:host?.id==='duel'||host?.id==='stage'&&!steepPlates.has(host.dataset.set)?.29:.539
// Keyframes for a walk along marks given in percent: rounded corners, a believable speed,
// and time to gather pace and to pull up.
function trail(el,route,{pace,longest=3.6,top=pace*1.6,finish=true}={}){
  const box=el.offsetParent||el.parentElement,w=box.clientWidth||1,h=box.clientHeight||1,rider=el.classList.contains('rider')
  const slope=groundSlope(el.closest('#stage,#duel')),metre=Math.max(6,el.offsetHeight/(rider?2.54:1.854))
  let points=route.map(([x,y])=>[x*w/100/metre,y*h/100/slope/metre])
  for(let k=0;k<3&&points.length>2;k++){
    const next=[points[0]]
    for(let i=0;i<points.length-1;i++){
      const [a,b]=[points[i],points[i+1]],q=(t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
      if(i)next.push(q(.25))
      if(i<points.length-2)next.push(q(.75))
    }
    points=[...next,points.at(-1)]
  }
  const far=[0]
  for(let i=1;i<points.length;i++)far.push(far[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const length=far.at(-1)||.001,speed=Math.max(.5,Math.min(top,Math.max(pace,length/longest)))
  // Trapezoid speed profile
  const start=Math.min(rider?.5:.3,length/speed),stop=finish?Math.min(rider?.9:.45,length/speed):0,total=length/speed+(start+stop)/2
  const gone=t=>t<start?speed*t*t/(2*start):t<total-stop?speed*(t-start/2):length-(stop?speed*(total-t)**2/(2*stop):0)
  const n=Math.max(2,Math.ceil(total*20)),frames=[]
  for(let i=0,k=1;i<=n;i++){
    const d=Math.min(length,gone(total*i/n))
    while(k<far.length-1&&far[k]<d)k++
    const f=far[k]>far[k-1]?(d-far[k-1])/(far[k]-far[k-1]):1,x=points[k-1][0]+(points[k][0]-points[k-1][0])*f,y=points[k-1][1]+(points[k][1]-points[k-1][1])*f
    frames.push({left:x*metre*100/w+'%',top:y*metre*slope*100/h+'%',offset:i/n})
  }
  return {frames,duration:total*1000,length}
}
// Edge of the visible part of the stage, in percent of the picture.
function wings(cast){
  const r=cast.getBoundingClientRect(),w=r.width||1
  return [Math.max(-8,(0-r.left)/w*100-8),Math.min(108,(innerWidth-r.left)/w*100+8)]
}
