// The year turns in the streets: spring is the picture as painted, summer and autumn recolour its leaves, blossom and
// crops through a small mask, winter is a second picture under snow. The far south never sees snow.
const seasonOf=m=>m>2&&m<6?'봄':m>5&&m<9?'여름':m>8&&m<12?'가을':'겨울'
const southern=new Set([28,29,37,38,46,47])
const citySeason=t=>{const s=seasonOf(state.month);return s==='겨울'&&southern.has(cityNo(t))?'여름':s}
const seasonPictures=(()=>{
  const made=new Map(),fetchPic=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src})
  const soft=(x,y)=>{const h=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)},i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
  // Only pixels under the mask are touched, and only what is green or in flower: trunks keep their colour.
  function turn(img,mask,season){
    const W=img.naturalWidth,H=img.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);const m=document.createElement('canvas');m.width=mask.naturalWidth;m.height=mask.naturalHeight;const q=m.getContext('2d',{willReadFrequently:true});q.drawImage(mask,0,0);const D=q.getImageData(0,0,m.width,m.height).data,w=m.width,h=m.height/3,P=g.getImageData(0,0,W,H),d=P.data,autumn=season==='가을'
    for(let y=0;y<H;y++){const v=Math.min(h-1,y*h/H|0);for(let x=0;x<W;x++){const u=x*w/W|0,o=v*w+u,A=D[o*4],B=D[(o+h*w)*4],C=D[(o+2*h*w)*4];if(A<60&&B<60&&C<60)continue
      const i=(y*W+x)*4,r=d[i],e=d[i+1],b=d[i+2],l=r*.3+e*.59+b*.11;let R=r,E=e,G=b,k=0
      if(A>=60&&e>r*.93&&e>b*1.05){k=Math.min(1,A/170);if(autumn){const n=soft(x/74,y/60);R=l*(1.62+n*.25);E=l*(1.28-n*.55);G=l*.34}else{R=r*.86;E=e*1.0;G=b*.72}}
      else if(B>=60&&(r>e*1.08||l>120)){k=Math.min(1,B/170);if(autumn){R=l*1.35;E=l*.66;G=l*.40}else{R=l*.52;E=l*.72;G=l*.30}}
      else if(C>=60&&e>r*.9){k=Math.min(1,C/170);if(autumn){R=l*2.1;E=l*1.62;G=l*.50}else{R=r*.95;E=e*1.12;G=b*.8}}
      if(k){d[i]=Math.min(255,r+(R-r)*k);d[i+1]=Math.min(255,e+(E-e)*k);d[i+2]=Math.min(255,b+(G-b)*k)}}}
    g.putImageData(P,0,0);return c
  }
  return {
    async tint(n,season,img){
      const key=n+season;if(made.has(key))return made.get(key)
      const mask=await fetchPic(`./assets/city/m${n}.webp?${cityEdition}`);if(!img.complete)await new Promise(ok=>img.addEventListener('load',ok,{once:true}));await new Promise(r=>setTimeout(r))
      const c=turn(img,mask,season);made.set(key,c);if(made.size>2)made.delete(made.keys().next().value);return c
    },
    // What drifts through the air, as a list of [x, y, size, turn] for this instant.
    drift(season,now,n,W=1920,H=1152){const out=[];if(season==='여름')return out;const snow=season==='겨울',v=snow?58:season==='봄'?34:46;for(let i=0;i<n;i++){const a=(i*.618034)%1,b=(i*.754877)%1,s=.7+((i*37)%10)/14,t=now/1000*v*s;out.push([((a*W*1.2+t*(snow?.35:.8)+Math.sin(now/1300+i*2.1)*(snow?16:34))%(W+80))-40,((b*H+t)%(H+60))-30,s,now/700*s+i])}return out}
  }
})()
