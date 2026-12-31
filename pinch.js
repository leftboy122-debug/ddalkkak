// Two fingers mean the map, wherever they land. Safari would otherwise magnify the whole page when a finger rests on a
// button or a name plate, and the map beneath, which keeps gestures to itself, would never let the page shrink again.
{
  const far=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),shown=e=>e&&!e.hidden&&e.getClientRects().length>0
  // The map in front: the canvas that already understands two fingers by itself, and how to scale it otherwise.
  function surface(){
    if(landing.open&&!$('#seaFight')&&!portOpen&&$('#meet').hidden&&$('#stage').hidden&&!document.querySelector('dialog[open]'))return {own:'#landingInk',zoom:k=>landing.zoom(k)}
    if(document.querySelector('dialog[open]')||!$('#stage').hidden||typeof roam!=='undefined'&&roam.open)return null
    if($('#seaFight'))return {zoom:k=>seaFight.zoom(k)}
    if(shown($('#voyage')))return portOpen||!$('#meet').hidden?null:{own:'#seaView',zoom:k=>sea3D.zoom(sea3D.view.goal/k)}
    if(shown($('#landView')))return {own:'#landCanvas',zoom:(k,x,y)=>{const b=$('#landView').getBoundingClientRect();landZoom(k,x-b.left,y-b.top)}}
    if(shown($('#warField')))return {zoom:k=>warZoom(k)}
    if(shown($('#atlas')))return {zoom:k=>setZoom(zoom*k)}
    return null
  }
  let gap=0,at=null,pinched=false
  addEventListener('touchstart',e=>{if(e.touches.length===1)pinched=false;if(e.touches.length===2){gap=far(e.touches);at=surface();if(at?.own&&[...e.touches].every(t=>t.target.closest?.(at.own)))at=null}else{gap=0;at=null}},{capture:true,passive:true})
  addEventListener('touchmove',e=>{
    if(e.touches.length<2)return;if(e.cancelable)e.preventDefault();pinched=true
    if(e.touches.length===2&&at&&gap){const d=far(e.touches),[a,b]=e.touches;if(d>8){at.zoom(d/gap,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);gap=d}}
  },{capture:true,passive:false})
  // Lifting the fingers after a pinch must not press what lies under them.
  addEventListener('touchend',e=>{if(pinched&&e.cancelable)e.preventDefault();gap=0;at=null},{capture:true,passive:false})
  for(const n of ['gesturestart','gesturechange','gestureend'])document.addEventListener(n,e=>e.preventDefault(),{passive:false})
  // Should the page be magnified all the same, put it back.
  const view=window.visualViewport,meta=document.querySelector('meta[name=viewport]'),plain=meta.content
  let wait;const restore=()=>{clearTimeout(wait);wait=setTimeout(()=>{if(view.scale>1.02&&!document.activeElement?.matches('input,textarea,select')){meta.content=plain+',minimum-scale=1,user-scalable=no';setTimeout(()=>meta.content=plain,350)}},250)}
  view?.addEventListener('resize',restore);addEventListener('pageshow',restore);addEventListener('focusout',restore)
}
