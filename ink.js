// Painted miniatures. Coordinates are in brush units, origin between the boots.
const inkCast=(()=>{
  const ink='#211a1a',shade='#251c28',silk='#efd69f',brass='#b98944',flame='#aa2a22'
  const dyes=[
    ['#11356b','#286fc0','#81ccfa'],['#063e31','#078357','#89dbc0'],
    ['#611622','#c3321c','#ff9753'],['#124478','#2987b4','#b6ebff'],
    ['#6b3315','#d49832','#ffe38a'],['#284665','#6a9abe','#e5eff9'],
    ['#294e63','#94b4c0','#fff8db'],['#572133','#a13038','#f59474'],
    ['#6d1b35','#ab3a59','#fa9c95'],['#813021','#ed5731','#ffd490'],
    ['#371d59','#713b9c','#c38ae9'],['#243656','#5b74a0','#c2cce7'],
    ['#134d48','#449281','#addeac'],['#6e0d2b','#b41c32','#fa8776'],
    ['#833823','#c86524','#ffb069'],['#2a375c','#3a6096','#8cb4ed'],
    ['#552d1b','#90421a','#d49a6a'],['#82382c','#b9472e','#ff926c'],
    ['#814406','#daa122','#ffeb81'],['#624430','#9a785a','#dac3a3'],
    ['#4f2432','#a13728','#e5915f']
  ]
  const colors=['#402719','#996630','#edcf85','#946428']
  const darkHair=['#0c0b16','#211f2a','#494354','#13111b']
  const greyHair=['#493e3e','#ad9d86','#fff3d9','#807467']
  const steel=['#263043','#677993','#c1dbe3','#404b62']
  const plate=['#121a2c','#374361','#7389a5','#222f43']
  const scale=2,side=104
  const paths=new Map()
  function paint(g,id,ride,back,phase,walk,bow,t,speaking){
    const {sin,cos,PI}=Math
    const guan=id===1,fei=id===2,elder=id===19
    const scholar=[6,7,11,14,19].includes(id),lord=[0,8,10].includes(id)
    const archer=id===4||id===17,shield=id===15||id===16
    const helmet=[3,4,5,12,13,15,16,17,20].includes(id)
    const silver=id===3||id===5
    const armour=silver?steel:fei?['#221421','#44323b','#a57453','#30202b']:guan?['#0c2625','#17473e','#8cb299','#153435']:plate
    const facial=[0,1,2,4,6,8,10,11,15,16,18,19].includes(id)
    const hair=id===4||elder?greyHair:darkHair
    const [deep,body,light]=dyes[id],cloth=[body,deep,body,body,deep]
    const skin=guan?['#782521','#d95932','#ff9a61','#af3624']:
      fei?['#803c24','#d78148','#ffbf77','#bc5d2d']:['#91462f','#e79b59','#ffe3a4','#cf7741']
    const a=phase*2*PI,swing=sin(a)*walk,breath=sin(t*2.57+id*.7)
    const talk=speaking?.5+.5*sin(t*4):0
    g.lineJoin='round'
    g.lineCap='round'
    function wash(x,w,p,y=0,h=0){
      const m=g.createLinearGradient(x,y,x+w,y+h)
      p.forEach((c,i)=>m.addColorStop(i/(p.length-1),c))
      return m
    }
    function brush(shape,fill,edge,width){
      if(fill){g.fillStyle=fill;g.fill(shape)}
      if(edge){g.strokeStyle=edge;g.lineWidth=width*.77;g.stroke(shape)}
    }
    function path(d,fill,edge=ink,width=1.12){
      let p=paths.get(d)
      if(!p){p=new Path2D(d);paths.set(d,p)}
      brush(p,fill,edge,width)
    }
    function line(d,color=ink,width=.76){path(d,null,color,width)}
    function dot(x,y,w,h,c,edge=null,n=.85){
      const p=new Path2D()
      p.ellipse(x,y,w,h,0,0,2*PI)
      brush(p,c,edge,n)
    }
    function at(x,y,r,fn,sx=1,sy=1){
      g.save()
      g.translate(x,y)
      g.rotate(r)
      g.scale(sx,sy)
      fn()
      g.restore()
    }
    function jewel(x,y,c){
      dot(x,y,2.27,2.45,brass,ink)
      dot(x,y,1.43,1.63,c,'#613411',.62)
      dot(x-.48,y-.74,.6,.64,'#fffadc')
    }
    // Plant for half a stride, then lift and swing forward for the next step.
    function step(offset,reach,height){
      const f=(phase+offset)%1,returning=Math.max(0,2*f-1)
      return {
        dx:reach*walk*(returning?-cos(PI*returning):1-4*f),
        lift:height*walk*sin(PI*returning)**2
      }
    }
    function limb(x,y,u,v,width,color){
      at(x,y,Math.atan2(x-u,v-y),()=>{
        path('M-1 0Q0 -.24 1 0L.67 1Q0 1.18 -.67 1Z',color,null)
      },width,Math.hypot(u-x,v-y))
    }
    const horseRise=1.07*walk*(1-cos(2*a))
    function horse(){
      const hide=fei?['#100f13','#28262c','#514b4d','#242027']:
        [0,3,5].includes(id)?['#786954','#ccc2a9','#f2edda','#9e907c']:['#4e241d','#893f22','#bc7440','#662c1b']
      const coat=wash(-19,37,hide)
      function leg(x,y,fore,near){
        // Diagonal pairs trot together. Fore knees fold forward, hocks back.
        const {dx,lift}=step((near===fore?0:.5)+(fore?0:.06),12.2,8.5)
        const bend=fore?1:-1
        const hoofX=x+dx+bend*1.5
        const hoofY=(near?0:-2.2)-lift+horseRise/1.24
        const kneeX=x+dx*.52+bend*(1.5+lift*.72)
        const kneeY=y+7-lift*.41
        const color=near?hide[1]:hide[0]
        limb(x,y-4,kneeX,kneeY,4.1,ink)
        limb(kneeX,kneeY,hoofX,hoofY-2.4,2.35,ink)
        limb(x,y-4,kneeX,kneeY,3.45,color)
        limb(kneeX,kneeY,hoofX,hoofY-2.4,1.72,color)
        dot(kneeX,kneeY,2.24,2.35,color,ink,.65)
        if(near)dot(kneeX+.65,kneeY-.6,.84,1.25,hide[2])
        at(hoofX,hoofY,lift*.052,()=>{
          path('M-2 -3Q0 -2 1.8 -3L3.5 0Q1 .9 -2.6 0Z',ink)
          line('M-1.5 -3L1.5 -3',near?'#efc58a':'#886953',1.25)
        })
      }
      leg(-10,-21,false,false)
      leg(14,-20,true,false)
      at(-18,-32,.13*sin(t*2.1)+.34*walk,()=>{
        path('M3 0C-10 -6 -7 13 -16 17Q-12 17 -9 15L-11 19Q-3 16 -2 10Q-1 4 3 3Z',wash(-15,17,darkHair))
        line('M0 1Q-5 1 -6 9Q-7 13 -10 15','#71616a')
      })
      leg(-17,-19,false,true)
      leg(8,-18,true,true)
      path('M-22 -27C-22 -38 -14 -40 -4 -36Q3 -34 12 -35C23 -31 18 -15 10 -14Q3 -13 -6 -18Q-21 -16 -22 -27Z',coat)
      line('M-20 -28Q-20 -36 -12 -36M-19 -22Q-15 -18 -12 -22',hide[2],1.2)
      path('M-20 -25Q-16 -21 -10 -24Q2 -21 10 -21Q13 -21 17 -26Q17 -12 5 -15L-6 -18Q-18 -15 -20 -25','#25142155',null)
      path('M-19 -33Q-11 -27 -10 -18L-12 -18Q-14 -26 -21 -31Z','#9d251d',ink,.65)
      path('M-13 -34Q-2 -37 9 -31L6 -18Q-3 -12 -14 -20Z',wash(-14,22,['#781627','#bf3520','#7d191c']))
      line('M-12 -31L-12 -21Q-4 -16 4 -19L7 -29',brass,1.32)
      for(let i=0;i<4;i++)dot(-10+i*4,-22+sin(i)*1.2,1,1,silk)
      path('M-13 -36Q-6 -31 8 -35L8 -30Q-2 -28 -12 -32Z','#542a20')
      at(10,-29,.052*sin(t*1.76)+swing*.078,()=>{
        path('M-6 -6Q-2 -17 9 -19Q6 -17 11 -17Q4 -11 1 -3L-2 -4L-6 0Z',wash(-5,15,darkHair))
        path('M-3 -2Q0 -12 8 -16Q13 -17 18 -11L14 -5Q10 0 9 8Q7 16 0 14Q-5 13 -5 8',wash(-4,20,hide))
        line('M-4 5Q3 10 10 6',ink,3)
        line('M-4 5Q3 10 10 6',flame,1.85)
        jewel(4,8,brass)
        path('M7 -14Q3 -19 6 -22L10 -17L14 -21L14 -15Q19 -12 20 -6L25 0Q27 6 21 6L13 1Q7 1 5 -5Q4 -10 7 -14Z',wash(5,19,hide))
        path('M9 -16Q14 -18 19 -12L15 -13L16 -10Q11 -12 9 -16',shade,ink,.69)
        line('M8 -14L12 -3L21 4M18 3L23 -1',ink,2.7)
        line('M8 -14L12 -3L21 4M18 3L23 -1',flame,1.42)
        dot(14,-7.64,1.21,.94,ink,'#784c28',.45)
        dot(14.53,-8,.57,.55,silk)
        dot(23,1.4,.83,.7,ink)
        dot(12,-4,1.65,1.65,brass,ink)
        line('M20 3Q6 10 -11 -10M20 3Q3 6 -10 -11','#472418',.96)
        line('M10 -11Q11 -14 15 -12M4 -12Q1 -11 1 -7',hide[2],.78)
        for(let i=0;i<7;i++)at(8-i*1.37,-17+i*1.61,0,()=>{
          path('M0 0Q-1 4 -5 6Q-2 3 -3 1Z',i%2?hair[1]:hair[0],null)
        })
      })
    }
    function boot(x,y,kneeX=x,kneeY=y-12,lift=0){
      at(x,y-2,Math.atan2(kneeX-x,y-2-kneeY),()=>{
        path('M-3.6 -10L3.6 -10L3 1L-3 1Z',wash(-4,8,plate))
        line('M-3 -6L3 -6',brass,1.27)
      },1,Math.hypot(x-kneeX,y-2-kneeY)/10)
      at(x,y,lift*.055,()=>{
        path('M-3.3 -3.6Q6 -4 6 0Q3 2 -3 1L-4 -2Z',wash(-4,10,plate))
        line('M-2 -2Q0 -4 4 -2','#90a6b1')
        line('M-3 0Q1 1 6 0',ink,1.58)
      })
    }
    function foot(near){
      const {dx,lift}=step(near?0:.5,12.5,6.7)
      const hip=near?-5:6
      const x=hip*(1-.55*walk)+dx,y=(near?-1:-2)-lift
      const kneeX=(hip+x)*.5+lift*1.1,kneeY=-13-lift*.55
      limb(hip,-22,kneeX,kneeY,4.2,ink)
      limb(hip,-22,kneeX,kneeY,3.45,near?body:deep)
      boot(x,y,kneeX,kneeY,lift)
    }
    function robe(){
      at(0,-29,.061*swing,()=>{
        path('M-8 -1Q-10 7 -13 14C-16 21 9 24 13 17Q13 10 9 2Z',wash(-13,26,cloth))
        path('M-7 4Q-9 15 -12 16Q-10 19 -7 18L-4 6L-3 19L0 19L2 5L4 20L8 19L6 6L3 4Z',deep,null)
        line('M-12 15Q-3 21 12 16',silk,1.1)
        line('M-12 16Q-4 23 12 17',brass,1.42)
        if(!scholar&&!back&&!lord){
          path('M-2 3Q3 6 8 3L10 15Q5 18 0 16Z',wash(-2,14,armour),ink,.82)
          for(let i=0;i<4;i++)at(0,6+i*2.53,0,()=>{
            line('M0 0Q4 1.4 9 -.5','#a4a8ac',.8)
            dot(2,.1,.48,.43,silk);dot(7,.12,.48,.43,silk)
          })
        }
      },.95,1.13-.2*walk)
    }
    function shoulder(){
      path('M-6 1C-5 -6 5 -6 6 1L6 6Q2 9 -7 6Z',wash(-7,13,armour))
      path('M-6 1Q0 5 6 1L7 4Q0 7 -7 4Z',wash(-6,12,colors),ink,.66)
      line('M-4 -1Q-1 -4 3 -2',silver?silk:'#a6bad3',1.17)
      for(let i=-1;i<=1;i++)dot(3.7*i,5.83-.5*i*i,.61,.61,silk)
    }
    function arm(x,far){
      const reach=far?(ride?-.92:-.28-talk*.43):ride?-.39:0
      at(x,-33,reach+swing*(far?.42:-.42),()=>{
        path('M-4 0Q-8 8 -4 14Q0 16 5 11L4 0Z',wash(-6,10,cloth))
        if(!scholar)at(0,0,0,shoulder,fei?1:.9,1)
        else line('M-5 3Q-5 -1 0 0',light,1.47)
        at(-1,9,far?-.29:-.76-bow*.37,()=>{
          path('M-3 -1Q-5 3 -2 7L3 7Q5 4 3 -1Q0 1 -3 -1Z',wash(-4,8,scholar?cloth:armour))
          line('M-3 4Q0 6 3 4',brass,1.43)
          dot(0,7.8,2.84,2.55,wash(-3,6,skin),ink,1.06)
          line('M-1 8L1 9','#994825',.66)
        })
      },.85,1.02)
    }
    function head(){
      const locks=wash(-9,18,hair)
      if(guan)at(-7,-2,.08*sin(t*3.6)+.27*walk,()=>{
        path('M1 -2Q-6 -3 -6 4Q-7 9 -12 11Q-4 12 -2 4L-2 10Q2 5 1 -2Z',wash(-9,11,cloth),ink,.85)
        line('M-9 10Q-5 8 -4 3Q-4 0 -1 -1',light,.68)
      })
      if(!helmet){
        dot(-2,-8,4.08,4.03,locks,ink,1.14)
        line('M-5 -9Q-3 -11 0 -10',hair[2],1.15)
      }
      dot(-.3,-.45,8.58,9.2,locks,ink,1.08)
      // Keep a three-quarter face visible even when the cloak faces us.
      path('M-6 -3.8C-2 -2.1 2 -2 5.5 -4.7C7.6 -5 9 -2.7 8.98 .8C9 2.4 10.6 3.6 9.32 4.42Q8.8 4.76 8.65 5.46C8.2 8.31 6.15 10.19 3.46 10.12C-.48 10.05 -5.63 7.05 -6.17 2.5Q-6.6 -.5 -6 -3.8Z',wash(-6,16,skin,-2,4),ink,.79)
      path('M-5 1C-4 6 -1 8 4 8.8Q7.12 8.8 8.7 5C7.5 11 1.8 11.6 -3 7.91Q-5.6 5.7 -5 1Z','#73372736',null)
      path('M-7 -5Q-2.6 -3 -3.1 1Q-3.6 3 -2.67 6Q-5.1 5.6 -5.5 2Q-5.9 1 -7 1Z',hair[0],null)
      dot(-6,3.18,1.82,2.31,skin[1],ink,.7)
      line('M-6 2Q-4 2 -5 4',skin[2])
      if(sin(t*1.53+id*3)<.987){
        dot(1,2.33,2.21,fei?1.32:.95,'#fff4d4')
        dot(7.04,2.32,1.49,.91,'#fff4d4')
        dot(1.67,2.32,1.08,1.13,ink);dot(7.44,2.32,.89,1.04,ink)
      }else line('M-1 2.5L3 2.5M6 2.5L8.5 2.5',ink,1.13)
      line(fei?'M-2 -1Q.2 -.88 3 1M5.8 1Q7.6 -.55 9 -1':'M-2 0Q0 -1 3 .6M5.8 .6Q7 -.3 8.6 0',ink,fei?1.72:1.39)
      line('M4.5 2Q4.6 2.9 5.35 3.6Q5.9 4.37 4 4.5',skin[0],.79)
      if(facial){
        const beard=guan?'M-5 5Q-1 10 6 8Q8 7 9 6C10 14 13 17 14 19Q12 19 11 18Q12 23 8 26C-1 22 -4 15 -5 5Z':
          fei?'M-5 4Q-4 7 -1 6.5Q5 10 9 6Q12 7 10.6 9Q12 12 8 12Q8 15.6 3.4 14.6Q-.64 16 -3 12.7Q-7.8 12.6 -6.4 9Q-9 6 -5 4Z':
          id===0?'M-4 4.5Q-.8 8.65 4.7 8.14Q7.4 8.1 8.5 6C8.55 13.8 -2.6 13.39 -4 4.5Z':
          'M-4 4.5Q-.2 8.86 5.4 8Q7.4 8 8.5 6C9.1 9.77 7.4 13.62 4.9 13.73C.64 13.66 -3.15 9.91 -4 4.5Z'
        path(beard,locks,ink,.78)
        if(guan)line('M-2 10Q0 19 8 22M3 12L8 19M7 11L10 17',hair[2],.92)
        else if(fei)line('M-4 8L-2 10M0 11L2 13M6 12L8 11',hair[2],1.1)
        path(id===0?'M4 5Q1 4.7 -2 7.6Q0 7.4 4 6Q7 7.5 9 7Q7 5 5 5Z':'M4 5Q0 4 -3 8Q0 8 4 6Q8 8 11 7Q7 5 6 5Z',hair[0],hair[0],.48)
      }
      dot(5.2,7.38,1.56,.46+.56*talk,'#512322')
      if(helmet){
        path('M-9 -2Q-8 -10 0 -10Q8 -10 9 -3L11 -1Q2 -3 -4 1L-8 7L-10 5Z',wash(-10,20,armour))
        line('M-8 1Q0 -4 10 -2M-2 -9Q1 -7 2 -3',brass,1.35)
        path('M-1 -9Q-4 -16 -13 -10Q-10 -16 -4 -15Q1 -15 2 -9Z',id===5?silk:flame,ink,.82)
        if(id===13){
          line('M-3 -10Q-16 -27 -21 -7M1 -10Q-9 -24 -16 -11',ink,2.67)
          line('M-3 -10Q-16 -27 -21 -7M1 -10Q-9 -24 -16 -11',flame,1.58)
        }
        jewel(4,-3,flame)
      }else if(guan){
        line('M-6 -8L2 -9',brass,1.35)
        path('M-9 -3Q-2 -7 8 -6L9 -2Q0 -3 -9 1Z',wash(-9,18,cloth),ink,.93)
        line('M-8 -2Q-2 -5 7 -5',light,.72)
        line('M-8 0Q-1 -3 8 -3',deep,.87)
      }else if(id===6||id===11){
        path('M-9 0Q-11 -5 -8 -11Q-5 -13 2 -11Q6 -13 8 -9L9 -2Q0 -4 -9 0Z',wash(-10,20,cloth))
        path('M-9 -5Q-1 -10 7 -9Q0 -7 -9 -2Z',light,null)
        path('M-9 -2Q-1 -6 9 -4L9 -1Q0 -3 -9 1Z',deep,ink,.76)
        line('M-9 0Q0 -4 9 -2',silk,1.06)
        jewel(4,-3,flame)
      }else if(fei||id===18){
        for(let i=0;i<6;i++)dot(-7+i*2.85,-5.66-2.45*sin(.64*i),2.83,3.24,hair[1])
        line('M-8 -6Q-6 -10 -4 -8M-3 -9Q0 -12 2 -9M3 -8Q6 -10 7 -6',hair[2],1.22)
        path('M-9 -2Q0 -6 9 -4L9 -1Q2 -3 -9 1Z',body,ink,.86)
        line('M-8 -1Q0 -5 8 -3',light,.84)
      }else if(id===7||id===14){
        path('M-8 -5Q-3 -13 7 -9L9 -5Q0 -7 -8 -3Z',wash(-8,17,cloth))
        line('M-7 -4Q0 -8 8 -5',silk,1.14)
        path('M-6 -5Q-11 -4 -12 5Q-8 4 -6 -2',body)
      }else if(!elder){
        path('M-6 -10L-3 -8L-1 -13L2 -9L5 -11L4 -6Q-1 -4 -5 -6Z',wash(-6,11,colors),ink,.95)
        line('M-8 -7L6 -8',silk,.88)
        if(id===10){
          path('M-8 -3Q1 -7 8 -6L8 -2Q0 -4 -8 0Z',body)
          line('M-7 -1Q0 -5 8 -3',brass,1.42)
          jewel(3,-4,flame)
        }
      }
    }
    function weapon(){
      if(scholar){
        if(id===6)at(-5,-22,.48,()=>{
          for(let i=-2;i<=2;i++)at(0,0,i*.276,()=>dot(0,-6,1.85,7,silk,'#73644d',.72))
          line('M0 -4L0 4','#614b31',1.31)
        })
        return
      }
      if(lord){
        for(let i=0;i<(id===0?2:1);i++)at(-7,-23,1.03+i*.228,()=>{
          line('M0 -19L0 5',ink,3.2)
          line('M0 -18L0 4','#794538',1.6)
          line('M-2 0L2 0M0 4L0 5M0 -18L0 -17',silk,1.43)
        })
      }else if(archer){
        line('M-18 -43Q-4 -29 -17 -9',ink,3.52)
        line('M-18 -43Q-4 -29 -17 -9',brass,1.62)
        line('M-18 -43L-17 -9',silk)
      }else if(shield){
        dot(-11,-24,8,12,wash(-19,16,armour),ink,1.44)
        dot(-11,-24,6.4,10,null,brass,1.19)
        jewel(-11,-24,brass)
      }else at(-7,-23,-.328+.079*swing+.022*breath,()=>{
        line('M0 22L0 -24',ink,2.94)
        line('M0 22L0 -24','#ad7232',1.3)
        path('M0 -24Q-5 -23 -5 -15L-3 -17L-1 -15L1 -24Z',flame,'#662016',.62)
        path(guan?'M-1 -23Q-8 -27 -5 -37Q-3 -33 2 -30L4 -27L2 -27L2 -23Z':
          fei?'M-1 -24Q-5 -28 -1 -31L-2 -37Q3 -34 1 -30Q-1 -28 2 -27L1 -24Z':
          'M0 -24L-2 -28L0 -35L2 -28Z',wash(-4,6,steel),ink,1.06)
        line(guan?'M-4 -34Q-6 -29 -1 -25':'M0 -31L0 -25','#fffcea',1.17)
        line('M-1 -24L2 -24M0 -23L0 -21M0 19L0 21',brass,1.65)
      })
    }
    if(ride){
      at(0,-horseRise,0,horse,1.22,1.24)
      g.translate(-4,-23.8-horseRise*1.24)
      g.scale(.88,.96)
    }else{
      foot(false)
      foot(true)
      g.translate(.55*swing,-.94*walk*(1-cos(2*a)))
      g.scale(.87,1.09)
    }
    if(ride){
      path('M-8 -24Q-12 -16 -8 -8L-2 -8L0 -21Z',wash(-10,9,armour))
      boot(-6,-8)
      line('M-11 -12Q-11 -4 0 -8L-2 -12',brass,1.29)
    }else robe()
    at(0,-24,bow*.38+.02*swing,()=>{
      g.translate(0,24+breath*.34)
      if(!back&&!elder)at(-4,-36,.09*walk+.026*breath,()=>{
        path('M2 1C-12 1 -9 16 -25 25Q-20 24 -17 25L-20 28Q-5 27 3 21L7 6Z',wash(-22,28,cloth))
        line('M-19 24Q-7 23 0 18',brass,1.06)
        line('M-5 6Q-9 15 -17 21M-4 9Q-6 15 -9 18',deep,1.1)
      })
      arm(10,true)
      path('M-10 -33Q-7 -41 3 -40Q10 -40 11 -32L9 -23Q4 -20 -8 -24Z',wash(-10,21,scholar?cloth:armour))
      if(!scholar){
        for(let j=0;j<3;j++)at(0,-32+j*2.66,0,()=>{
          line('M-8 0Q1 3 10 1',ink,1.5)
          for(let k=-2;k<=2;k++)dot(1+3.2*k,1.1-.2*k*k,.69,.49,'#d9c6a2')
        })
      }
      path('M-8 -38L-5 -40L5 -33L9 -37L10 -33L5 -29Z',body,ink,.69)
      line('M-7 -38L5 -30L9 -34',silk,.97)
      path('M-9 -26Q1 -23 10 -26L10 -22Q0 -19 -9 -22Z','#653429',ink,.92)
      line('M-8 -25Q0 -22 9 -25',brass,.92)
      if(!back)jewel(4,-23,guan?'#307462':flame)
      else if(!elder){
        path('M-9 -36Q-2 -33 8 -36Q12 -19 6 -11Q-4 -7 -14 -13Q-10 -23 -9 -36Z',wash(-14,24,cloth))
        line('M-12 -14Q-6 -10 6 -13',brass,1.18)
        line('M-6 -31Q-5 -21 -9 -16M3 -32L5 -16',deep,1.56)
      }
      if(fei||id===18)at(-4,-45,.063*sin(t*3.6)+.18*walk,()=>{
        path('M0 -3Q-8 -7 -14 -1Q-9 -2 -5 1L-11 6Q-1 4 0 -3Z',body,ink,.81)
        line('M-11 -2Q-6 -4 -2 -2',light)
      })
      if(!shield)weapon()
      arm(-10,false)
      if(shield)weapon()
      at(1+bow*2,-45.5+bow*2+talk*.44,.068*bow+.023*breath,head,fei?1.08:1,.96)
    },fei?1.116:1,1)
  }
  // Brush drawings for the later cast reuse the closest existing costume.
  const alias={21:3,22:14,23:7,24:12,25:14,26:3}
  function render(canvas,id,ride,back,phase,walk,bow,t,speaking,left){
    id=alias[id]??id
    const g=canvas.getContext('2d')
    g.setTransform(scale,0,0,scale,side*scale/2,(side-6)*scale)
    g.clearRect(-side/2,6-side,side,side)
    g.save()
    const stature=id===19?.91:id===1?1.045:1
    g.scale((left?-stature:stature)*(ride?.97:.9),stature)
    paint(g,id,ride,back,phase,walk,bow,t,speaking)
    g.restore()
  }
  function surface(){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=side*scale
    return canvas
  }
  return {render,surface}
})()
