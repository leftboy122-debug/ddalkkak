// ---- ways in: the title page, the campaign map and the gate of every city we hold
{
  const inner=enterCity
  enterCity=function(id){inner(id);if(owned(id)&&!$('#roamOut')){const b=document.createElement('button');b.id='roamOut';b.textContent='성 밖으로';b.onclick=()=>{leaveCity();roam.start(id)};$('.cityhead').append(b)}}
  const map=document.createElement('button');map.id='roamGo';map.textContent='오픈월드';map.onclick=()=>roam.start();$('#maptools').prepend(map)
  const b=document.createElement('button');b.id='roamTitle';b.textContent='오픈월드';$('#newGame').after(b)
  b.onclick=()=>{
    $('#panelTitle').textContent='누구로 천하를 누빌까요?'
    const body=$('#panelBody');body.innerHTML=leadSearch+'<div class="roamPick">'+officerIds.map(i=>`<button data-id="${i}"><img loading="lazy" src="${art[i]}" alt="">${defaults[i].name}</button>`).join('')+'</div>'
    body.querySelectorAll('[data-id]').forEach(e=>e.onclick=()=>{
      const id=+e.dataset.id,has=m=>{try{return !!localStorage.getItem('chronicle.'+id+'.'+m)}catch{return false}}
      // Carry on this hero's own record if there is one; otherwise begin a fresh one.
      lead=id;mode=['fiction','history','voyage'].find(has)||'fiction';load();$('#panel').close();$('#title').hidden=true;$('#game').hidden=false;showMap();roam.start()
    })
    wireSearch(body.querySelectorAll('[data-id]'),e=>+e.dataset.id)
    $('#panel').showModal()
  }
}
roamAbroad.link()
seaFolk.init()
landing.init()
