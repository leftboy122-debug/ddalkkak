// Photographs the 3D figures in their painted costumes for the flat screens: assets/unit-*.webp (one standing piece)
// and assets/walk-*.webp (a strip of steps). usage: OUT=<dir> node bake-figures.js <part> <of> [key ...]   server on :8799
const {chromium}=require('playwright'),fs=require('fs');(async()=>{
  const [,,part,of,...only]=process.argv,OUT=process.env.OUT||'assets'
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  const p=await (await b.newContext({viewport:{width:300,height:200},serviceWorkers:'block'})).newPage();p.setDefaultTimeout(0);p.on('pageerror',e=>console.log('PE',String(e).slice(0,300)))
  await p.goto('http://127.0.0.1:8799/');await p.waitForTimeout(500)
  await p.evaluate(async()=>{
    const Q=2,c=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:false});R.setClearColor(0,0);await Workshop.materials().ready
    const sc=new T.Scene(),sun=Workshop.lighting(sc,R);sun.position.set(-1,7,6)
    window.shoot=async key=>{
      const ride=key[0]==='h',id=+key.replace('h',''),m=Workshop.model(id,ride),out=[];sc.add(m.root);await suitPaint.ready();m.phase=0
      const cam=new T.OrthographicCamera(),draw=(W,H,cx,foot,s,yaw,set)=>{R.setSize(W*Q,H*Q,false);cam.left=-cx/s;cam.right=(W-cx)/s;cam.bottom=-(H-foot)/s;cam.top=foot/s;cam.near=.1;cam.far=60;cam.position.set(0,20*Math.sin(.42),20*Math.cos(.42));cam.lookAt(0,0,0);cam.updateProjectionMatrix();set();m.root.rotation.y=yaw;m.root.updateMatrixWorld(true);R.render(sc,cam)
        const o=document.createElement('canvas');o.width=W;o.height=H;const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,W,H);return o}
      m.walk=0;m.v=0;const unit=ride?draw(270,270,140,245,86,1.05,()=>Workshop.pose(m,.6,0,0,false,0)):draw(216,216,108,190,84,.95,()=>Workshop.pose(m,.6,0,0,false,0))
      const n=ride?8:10,w=1280/n,strip=document.createElement('canvas');strip.width=1280;strip.height=128;const g=strip.getContext('2d');m.walk=1;m.v=ride?5.6:3.4
      for(let i=0;i<n;i++)g.drawImage(ride?draw(w,128,84,113,43,1.2,()=>Workshop.pose(m,i/n,1,0,false,i/n)):draw(w,128,68,114,48,1.15,()=>Workshop.pose(m,i/n,1,0,false,i/n)),i*w,0)
      sc.remove(m.root);m.root.userData.release();m.mesh.geometry.dispose();return [unit.toDataURL('image/webp',.88),strip.toDataURL('image/webp',.84)]}
  })
  const keys=only.length?only:fs.readdirSync('assets').map(f=>f.match(/^walk-(.+)\.webp$/)?.[1]).filter(Boolean).filter((_,i)=>i%of==part)
  for(const k of keys){const f=[`${OUT}/unit-${k}.webp`,`${OUT}/walk-${k}.webp`];if(!only.length&&OUT!=='assets'&&fs.existsSync(f[1]))continue
    const r=await p.evaluate(k=>shoot(k),k);r.forEach((u,i)=>fs.writeFileSync(f[i],Buffer.from(u.split(',')[1],'base64')))}
  await b.close()
})().catch(e=>{console.log('ERR',e.message.slice(0,400));process.exit(1)})
