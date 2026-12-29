const version = '9.0'
const cacheName = 'dowon-v'+version+'-classic'
const art = ['army','earth','ferry','fort','keep','valley','camp']
const assets = ['./','./index.html','./chronicle.css','./stage.css','./assets/standard.svg','./brush.woff2','./sessions.js','./actors.js','./atlas.js','./campaign.js','./chronicle.js','./domain.js','./figures.js','./theatre.js','./game.js','./battle.js','./myeongjo.woff2','./app.webmanifest','./icon.png',...art.map(id=>`./assets/${id}.webp`)]
for(const name of ['ui-stone','ui-silk','ui-fret','ui-tin','ui-hide'])assets.push(`./assets/${name}.webp`)
assets.push('./three.min.js','./forms.js','./classic.css','./classic.js','./models.js','./ink.js','./realm.js','./endings.js','./music.js','./saga.js','./camp.js')
// 9.0: the world, its wars, the duel and the family.
assets.push('./chart.js','./world.js','./sea3d.js','./voyage.js','./voyage.css','./war.js','./scenes.js','./effects.js','./pieces.js','./duel.js','./kin.js')
for(const name of ['iso-town','iso-shut','iso-street','iso-peach','iso-city','iso-hall','iso-inn','iso-hut','iso-pass','changban'])assets.push(`./assets/${name}.webp`)
for(const name of ['andes','bamboo','blaze','britain','cliff','coast','deck','desert','egypt','forest','goguryeo','hamlet','harbor','india','jungle','korea','market','maya','moon','night','outback','paddy','palace','persia','plain','pond','prairie','rome','ruin','snow','steppe','storm','study','taiga','tent','tibet','wa','wall'])assets.push(`./assets/set-${name}.webp`)
for(const name of ['worldmap','relief','field-grass','field-earth','field-rock','field-leaf','bf-day','bf-autumn','bf-snow','bf-desert','bf-camp','ground-day','ground-autumn','ground-snow','ground-snow2','ground-desert','ground-desert2','ground-earth','ground-leaf','ground-water'])assets.push(`./assets/${name}.webp`)
for(let i=0;i<38;i++)for(const kind of ['unit-','unit-h','walk-','walk-h'])assets.push(`./assets/${kind}${i}.webp`)
// 155 officers, three scene roles, ten townspeople, the lords and guides of the world, and the family.
for(let i=0;i<256;i++)if(i<155||i>199&&i<238||i>239)assets.push(`./assets/portrait-${i}.webp`)
async function installGame(){
  const cache=await caches.open(cacheName)
  const queue=assets.slice()
  let count=0
  async function download(){
    while(queue.length){
      const path=queue.shift()
      if(!await cache.match(path)){
        try{await cache.add(new Request(new URL(path,self.location),{cache:'no-cache'}))}
        catch{await cache.add(new Request(new URL(path,self.location),{cache:'reload'}))}
      }
      count++
      if(count%8===0){
        const pages=await self.clients.matchAll({includeUncontrolled:true,type:'window'})
        for(const page of pages)page.postMessage({offlineProgress:Math.floor(count*100/assets.length)})
      }
    }
  }
  await Promise.all(Array.from({length:6},download))
  await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(installGame()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>k.startsWith('dowon-')&&k!==cacheName)
  await Promise.all(old.map(k=>caches.delete(k)))
  await self.clients.claim()
  if(old.length){
    const pages=await self.clients.matchAll({type:'window'})
    for(const page of pages){
      const url=new URL(page.url)
      // The navigation's fetch waits for activation to finish.
      if(url.searchParams.get('v')===version)page.navigate(self.registration.scope+url.hash).catch(()=>{})
    }
  }
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method==='GET') e.respondWith(caches.open(cacheName).then(async cache=>
    (await cache.match(e.request,{ignoreSearch:e.request.mode==='navigate'})) || fetch(e.request)))
})
