// Tool bar pictures, the seasonal banner, the field miniature and windows that open beside a troop.
const toolArt={
  castle:'<path d="M3 21v-9h18v9z" fill="#d9c98f"/><path d="M1 12 4 7h16l3 5z" fill="#3c6fc4"/><path d="M6 7 8 3h8l2 4z" fill="#2c55a6"/><path d="M10 21v-6h4v6z" fill="#5a3a1b"/><path d="M5 15h3m8 0h3" fill="none"/>',
  load:'<path d="M3 5q3-2 6 0v15q-3-2-6 0zM15 5q3-2 6 0v15q-3-2-6 0z" fill="#e4d08e"/><path d="M12 3v11m-4-4 4 5 4-5" fill="none" stroke="#1739b0" stroke-width="2.6"/>',
  save:'<path d="M3 5q3-2 6 0v15q-3-2-6 0zM15 5q3-2 6 0v15q-3-2-6 0z" fill="#e4d08e"/><path d="M12 16V5M8 9l4-5 4 5" fill="none" stroke="#b3200e" stroke-width="2.6"/>',
  menu:'<path d="M3 4h18v13H3z" fill="#dfe3ec"/><path d="M5 6h14v9H5z" fill="#2b62c9"/><path d="M8 20h8l-1-3H9z" fill="#aab0bd"/><path d="M7 9h7m-7 3h10" stroke="#fff" fill="none"/>',
  sound:'<path d="M3 9h4l6-5v16l-6-5H3z" fill="#e2b54c"/><path d="M16 8q4 4 0 8m2.500-11q6 7 0 14" fill="none" stroke="#1739b0" stroke-width="1.800"/>',
  mute:'<path d="M3 9h4l6-5v16l-6-5H3z" fill="#b9bcc4"/><path d="m16 9 6 6m0-6-6 6" fill="none" stroke="#b3200e" stroke-width="2"/>',
  helm:'<path d="M5 15q-1-9 7-10 8 1 7 10l-3 6-2-6h-4l-2 6z" fill="#b7bfcb"/><path d="M11 5V1h2v4z" fill="#d8a53c"/><path d="M12 2q5-2 6 3-4-2-6 1z" fill="#c42a18"/><path d="M6 12h12" fill="none"/>',
  bag:'<path d="M8 8Q0 20 6 22h12q6-2-2-14z" fill="#c8a04a"/><path d="M8 8 6 3l4 2 2-3 2 3 4-2-2 5z" fill="#e4c676"/><path d="M8 8h8" stroke="#a02213" stroke-width="2.400"/><path d="M12 12v6m-2-4h4" fill="none"/>',
  armour:'<path d="M7 3 2 6l2 5 3-1v11h10V10l3 1 2-5-5-3q-5 5-10 0z" fill="#d9b441"/><path d="M8 12h8m-8 3h8m-8 3h8" fill="none"/><path d="M9 6h6v4H9z" fill="#a8371c"/>',
  help:'<circle cx="12" cy="12" r="9.500" fill="#3c72cc"/><path d="M9 9q0-3 3-3t3 3-3 3v2m0 3v.5" fill="none" stroke="#fff" stroke-width="2.200"/>',
  scroll:'<path d="M5 3h12v15q0 3 3 3H8q-3 0-3-3z" fill="#f0e2ae"/><path d="M8 7h6m-6 4h6m-6 4h6" fill="none"/><path d="M8 21q3 0 3-3h9q0 3-3 3z" fill="#cfb56a"/>',
  play:'<path d="M5 3v18l15-9z" fill="#3a9a45"/>',
  pause:'<path d="M5 4h5v16H5zM14 4h5v16h-5z" fill="#d08b1c"/>',
  next:'<path d="M3 4v16l9-8zM12 4v16l9-8z" fill="#2b62c9"/>',
  skip:'<path d="M2 5v14l7-7zM9 5v14l7-7zM17 5h4v14h-4z" fill="#b3412a"/>',
  map:'<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3z" fill="#9fb45a"/><path d="M8 3v15m8-12v15" fill="none"/><path d="m4 15 5-5 4 3 6-6" fill="none" stroke="#2b62c9" stroke-width="2"/>',
  eye:'<path d="M2 12q10-13 20 0-10 13-20 0z" fill="#fff"/><circle cx="12" cy="12" r="4" fill="#1d3f8f"/>',
  minus:'<circle cx="10" cy="10" r="7" fill="#dff0ff"/><path d="m15 15 7 7" stroke-width="3.400"/><path d="M7 10h6" stroke="#b3200e" stroke-width="2.200"/>',
  plus:'<circle cx="10" cy="10" r="7" fill="#dff0ff"/><path d="m15 15 7 7" stroke-width="3.400"/><path d="M7 10h6m-3-3v6" stroke="#1739b0" stroke-width="2.200"/>',
  list:'<path d="M3 3h18v18H3z" fill="#fff"/><path d="M3 3h18v4H3z" fill="#1c3a94"/><path d="M6 11h3m3 0h6M6 15h3m3 0h6m-12 4h3m3 0h6" fill="none"/>',
  fire:'<path d="M12 22q-9-2-7-10 2 2 3 1-1-7 5-11 0 5 4 7 4 11-5 13z" fill="#e2401b"/><path d="M12 21q-4-2-2-6l2-3q4 5 0 9z" fill="#ffd04f" stroke="none"/>',
  tent:'<path d="M12 3 2 20h20z" fill="#cf9b4d"/><path d="M12 3 9 20h6z" fill="#7a4a1e"/><path d="M12 3V1" fill="none"/>',
  flag:'<path d="M5 2v20" stroke-width="2.400"/><path d="M6 3q5 3 8 0 4-2 7 1l-3 4 3 5q-4-3-7 0-4 2-8 0z" fill="#fff"/>',
  sword:'<path d="M4 20 18 3l3-1-1 3L7 21z" fill="#d6dce6"/><path d="m3 14 7 7M3 22l3-3" fill="none" stroke="#7b4a1c" stroke-width="2.600"/>',
  leaf:'<path d="M3 21Q1 7 21 3q0 17-14 15z" fill="#56a344"/><path d="M4 21Q9 12 17 7" fill="none"/>',
  boot:'<path d="M8 3h7v10l6 4q2 4-1 4H7q-2-8 1-18z" fill="#8b5426"/><path d="M7 21h14" stroke-width="2.600"/><path d="M8 6h7" fill="none"/>',
  heart:'<path d="M12 21 4 13C-2 5 7 0 12 7 17 0 26 5 20 13z" fill="#d6321f"/><path d="M7 7q-2 1-1 4" stroke="#ffb7a6" fill="none"/>',
  star:'<path d="m12 1 3 8 8 .5-6 5 2 8-7-4.500-7 4.500 2-8-6-5L9 9z" fill="#f0b92e"/>',
  back:'<path d="M9 4 2 11l7 7v-4q9-1 12 6 0-12-12-12z" fill="#8d95a3"/>',
  duel:'<path d="M3 21 19 3l2 0 0 2L6 22z" fill="#d6dce6"/><path d="M21 21 5 3 3 3l0 2 15 17z" fill="#f0d48a"/>'
}
const toolIcon=key=>`<svg class="pic" viewBox="0 0 24 24" aria-hidden="true" stroke="#1b1712" stroke-width="1.200" stroke-linejoin="round" stroke-linecap="round" fill="#fff">${toolArt[key]}</svg>`
for(const b of document.querySelectorAll('[data-pic]')){
  const label=b.textContent.trim()
  b.innerHTML=toolIcon(b.dataset.pic)+`<span>${label}</span>`
  b.title=label
}
function gauge(el,part){el.style.setProperty('--part',`${Math.round(100*Math.min(1,Math.max(0,part)))}%`)}
function headPlates(){
  const story=mode==='history'&&!state.realm
  $('#headTitle').textContent=story?currentArc()?`제${state.chapter+1}화  ${currentArc().title}`:state.tale?`${tales[state.tale.id].name} 완결`:`${heroes[lead].name}전 완결`:unified()?'천하통일 · 태평성대':`천하통일  ${victories()} / ${provinces.length}주`
  $('#headPlace').textContent=`${state.year}년 ${state.month}월  ${places[state.seat].name}${$('#home').hidden?$('#inside').hidden?' · 천하도':' · 성안':' · 본영'}`
  gauge($('#headGauge'),story?state.chapter/storyNow().arcs.length:state.owned.length/places.length)
}
// A strip of country that follows the calendar.
function scenery(month){
  const season=month<3||month>11?3:month<6?0:month<9?1:2
  const [sky,far,near,leaf,bloom]=[['#7cc3f0,#e2f4fb','#7fae86','#5b9a45','#3f8a34','#f5b6cf'],['#2f8fe8,#c6ecfb','#4f9a72','#2f8a3f','#1f7a2e','#58b24a'],
    ['#7fa7d8,#f7dcae','#a98a55','#b9892e','#c25a1e','#e08a2a'],['#9fb2c6,#e9eef3','#b9c6d2','#e6edf2','#8d9aa4','#ffffff']][season]
  const [top,low]=sky.split(',')
  let bush=''
  for(let i=0;i<46;i++){const x=236+58*Math.sin(i*2.700)*(.4+i%5*.15),y=43-(i*7%31)+Math.abs(x-240)*.18;bush+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6" ry="3.400" transform="rotate(${i*47%70-35} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i%4?leaf:bloom}"/>`}
  const drift=season===3||season===0?Array.from({length:20},(_,i)=>`<circle cx="${i*53%300}" cy="${i*17%48}" r="1.200" fill="${bloom}"/>`).join(''):''
  return `<svg viewBox="0 0 300 50" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="air" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
    <path fill="url(#air)" d="M0 0h300v50H0z"/><path d="M42 12q8-8 18-2 14-6 17 4H36q0-3 6-2m96 5q8-5 14 0 11-2 12 4h-32q0-4 6-4" fill="#fff" opacity=".85"/>
    <path fill="${far}" d="M0 38q24-28 46-8 20-24 44 0 22-16 44 4 30-14 60 4l106 2v10H0z"/><path fill="${near}" d="M0 44q36-16 74-5 58-13 112 1 60-9 114 0v10H0z"/><path d="M0 48q80-8 150-2t150-2v6H0z" fill="#0b3b1c" opacity=".25"/>${bush}${drift}</svg>`
}
// The whole battlefield at a glance. Press it to move the view.
let miniGround
function miniature(fresh=true){
  const box=$('#mini'),canvas=box.querySelector('canvas'),map=$('#battleMap'),board=$('#board')
  if(!units?.length||!map.clientWidth)return
  const w=canvas.width=cols*4,h=canvas.height=rows*4,g=canvas.getContext('2d')
  if(fresh){
    miniGround=document.createElement('canvas')
    miniGround.width=w;miniGround.height=h
    const q=miniGround.getContext('2d')
    q.imageSmoothingQuality='high'
    q.drawImage(map.querySelector('canvas'),0,0,w,h)
  }
  if(miniGround)g.drawImage(miniGround,0,0)
  for(const u of units)if(u.hp){
    const x=u.pos%cols*4,y=Math.floor(u.pos/cols)*4,r=u.boss||u===units[0]?7:5
    g.fillStyle='#fff'
    g.fillRect(x-1,y-1,r+1,r+1)
    g.fillStyle=u.enemy?'#d3200e':u.done?'#4a5b86':'#1746d8'
    g.fillRect(x-.5,y-.5,r,r)
  }
  g.strokeStyle='#fff'
  g.lineWidth=2.4
  g.strokeRect(board.scrollLeft/map.clientWidth*w,board.scrollTop/map.clientHeight*h,Math.min(1,board.clientWidth/map.clientWidth)*w,Math.min(1,board.clientHeight/map.clientHeight)*h)
  canvas.onpointerdown=canvas.onpointermove=e=>{
    if(e.type==='pointermove'&&!e.buttons)return
    const b=canvas.getBoundingClientRect()
    board.scrollTo((e.clientX-b.left)/b.width*map.clientWidth-board.clientWidth/2,(e.clientY-b.top)/b.height*map.clientHeight-board.clientHeight/2)
  }
}
// Open a window beside a square, always inside the visible part of the field.
function placeBeside(el,pos){
  if(el.hidden||!el.firstChild)return
  const map=$('#battleMap'),board=$('#board'),size=map.clientWidth/cols
  const x=pos%cols*size,y=Math.floor(pos/cols)*size,w=el.offsetWidth,h=el.offsetHeight
  const l=board.scrollLeft,t=board.scrollTop,right=l+board.clientWidth-4,bottom=t+board.clientHeight-4
  let left=x+size+7
  if(left+w>right)left=x-w-7
  el.style.left=Math.max(l+4,Math.min(right-w,left))+'px'
  el.style.top=Math.max(t+4,Math.min(bottom-h,y+size/2-h*.42))+'px'
}
