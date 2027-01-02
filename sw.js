const version = '21.1'
const cacheName = 'dowon-v'+version+'-classic'
const art = ['army','earth','ferry','fort','keep','valley','camp']
const assets = ['./','./index.html','./chronicle.css','./stage.css','./assets/standard.svg','./brush.woff2','./sessions.js','./actors.js','./atlas.js','./campaign.js','./chronicle.js','./domain.js','./figures.js','./theatre.js','./game.js','./battle.js','./myeongjo.woff2','./app.webmanifest','./icon.png',...art.map(id=>`./assets/${id}.webp`)]
for(const name of ['ui-stone','ui-silk','ui-fret','ui-tin','ui-hide'])assets.push(`./assets/${name}.webp`)
assets.push('./three.min.js','./forms.js','./faces.js','./classic.css','./classic.js','./suitpaint.js','./models.js','./ink.js','./realm.js','./endings.js','./music.js','./saga.js','./camp.js')
// 9.0: the world, its wars, the duel and the family.
assets.push('./chart.js','./world.js','./cities.js','./sea3d.js','./voyage.js','./voyage.css','./war.js','./scenes.js','./effects.js','./pieces.js','./duel.js','./kin.js')
// 10.0: the open country; 11.0: sieges, the whole earth and both poles; 12.2: whole-body combat; 13.0: cities and woods modelled in Blender; 14.0: towns of five ranks.
assets.push('./roamkit.js','./assets/build-colour.webp','./assets/build-normal.webp','./assets/town-kit.js','./roamland.js','./roam3d.js','./roamtown.js','./roamaction.js','./roamcrowd.js','./roamsiege.js','./roamabroad.js','./roamfolk.js','./roamdeeds.js','./roam.js','./roamgate.js','./roam.css','./assets/roam-trees.webp')
for(const name of ['iso-town','iso-shut','iso-street','iso-peach','iso-city','iso-hall','iso-inn','iso-hut','iso-pass','changban'])assets.push(`./assets/${name}.webp`)
for(const name of ['andes','bamboo','blaze','britain','cliff','coast','deck','desert','egypt','forest','goguryeo','hamlet','harbor','india','jungle','korea','market','maya','moon','night','outback','paddy','palace','persia','plain','pond','prairie','rome','ruin','snow','steppe','storm','study','taiga','tent','tibet','wa','wall'])assets.push(`./assets/set-${name}.webp`)
for(const name of ['worldmap','relief','field-grass','field-earth','field-rock','field-leaf','bf-day','bf-autumn','bf-snow','bf-desert','bf-camp','ground-day','ground-autumn','ground-snow','ground-snow2','ground-desert','ground-desert2','ground-earth','ground-leaf','ground-water'])assets.push(`./assets/${name}.webp`)
for(let i=0;i<38;i++)for(const kind of ['unit-','unit-h','walk-','walk-h'])assets.push(`./assets/${kind}${i}.webp`)
// 14.2: every officer's own figure, on foot or in the saddle as he serves.
const riders=new Set([1027,1031,1034,1039,1040,1041,1049,1055,1059,1073,1074,1076,1094,1098,1102,1109,1110,1112,1113,1120,1124,1127,1139,1148])
for(let i=1021;i<1155;i++)for(const kind of ['unit-','walk-'])assets.push(`./assets/${kind}${riders.has(i)?'h':''}${i}.webp`)
// 155 officers, three scene roles, ten townspeople, the lords and guides of the world, and the family.
for(let i=0;i<256;i++)if(i<155||i>199&&i<238||i>239)assets.push(`./assets/portrait-${i}.webp`)
// 15.5: the stages of every conversation, seen from 45 degrees above.
for(const name of ['andes','bamboo','blaze','britain','camp','cliff','coast','deck','desert','egypt','ferry','forest','goguryeo','hall','hamlet','harbor','hut','india','inn','jungle','korea','market','maya','moon','night','outback','paddy','palace','persia','plain','pond','prairie','rome','ruin','snow','steppe','storm','study','taiga','tent','tibet','wa','wall'])assets.push(`./assets/top-${name}.webp`)
// 15.0: scenarios and their films. The rendered pictures live in a cache of their own that outlasts updates.
assets.push('./film.js','./film.css','./talebook.js','./epic.js','./epicsima.js','./talemore.js','./tales.js','./plates.js')
// 16.0: 장수제, the life of a single officer.
assets.push('./lifebook.js','./life.js','./lifeeras.js','./lifetown.js','./citypics.js','./cityseason.js','./lifebuild.js','./assets/iso-folk.webp','./lifebout.js','./lifeui.js','./lifeedit.js','./lifeland.js','./lifewar.js','./lifefield.js','./lifewarui.js','./lifemap.js','./fieldkit.js','./fieldfolk.js','./finefolk.js','./shipwright.js','./seafight.js','./seafolk.js','./pinch.js','./lifewalk.js','./landing.js','./worldtowns.js','./worldstreets.js','./worldpalaces.js','./eastpalaces.js','./field3d.js','./fieldview.js','./life.css')
const filmCache='chronicle-films-1'
let fetching=false
async function keepFilms(list){
  if(fetching)return
  fetching=true
  try{
    const cache=await caches.open(filmCache)
    // Street pictures of an earlier edition make room for the new.
    if(list.some(p=>p.includes('/assets/city/'))){const keep=new Set(list.map(p=>new URL(p,self.registration.scope).href));for(const r of await cache.keys())if(/\/assets\/(city|film|suit)\//.test(r.url)&&!keep.has(r.url))await cache.delete(r)}
    for(const path of list)try{if(!await cache.match(path))await cache.add(path)}catch{}
  }catch{}finally{fetching=false}
}
self.addEventListener('message',e=>{if(e.data?.films)e.waitUntil(keepFilms(e.data.films))})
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
  if(e.request.method!=='GET')return
  if(/\/assets\/(film|city|suit)\//.test(e.request.url))return e.respondWith(caches.open(filmCache).then(async cache=>{
    const kept=await cache.match(e.request)
    if(kept)return kept
    const answer=await fetch(e.request)
    if(answer.ok)cache.put(e.request,answer.clone()).catch(()=>{})
    return answer
  }))
  e.respondWith(caches.open(cacheName).then(async cache=>
    (await cache.match(e.request,{ignoreSearch:e.request.mode==='navigate'})) || fetch(e.request)))
})
