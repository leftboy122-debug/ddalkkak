// Two contests decided by reading the other side: 일대일 승부 with blades and 설전 with words.
const boutKinds={
  duel:{title:'일대일 승부',bar:'기력',stat:'force',art:'일기',set:'top-plain',
    moves:[['강공','크게 휘두른다','견제를 뚫습니다'],['견제','찌르며 거리를 잰다','반격을 막습니다'],['반격','끌어들여 되친다','강공을 흘립니다']],
    signs:['어깨에 힘이 들어갔다.','창끝이 짧게 떨린다.','반걸음 물러서며 눈을 가늘게 뜬다.'],
    win:['무기가 맞부딪친 자리에서 불꽃이 튀었다.','옷깃 한 자락이 바람에 날아갔다.','구경꾼의 숨이 멎었다.'],lose:['손목이 저릿하다. 한 걸음 밀렸다.','투구 끈이 끊어져 나갔다.','흙먼지 속에서 가까스로 균형을 잡았다.'],even:['두 무기가 엉켜 떨어지지 않는다.','서로 같은 수를 읽고 웃었다.']},
  debate:{title:'설전',bar:'논거',stat:'wit',art:'변설',set:'top-study',
    moves:[['기세','목소리로 누른다','비유를 압도합니다'],['비유','이야기로 돌려 말한다','논리를 감쌉니다'],['논리','조목조목 따진다','기세의 빈틈을 찌릅니다']],
    signs:['숨을 크게 들이쉰다.','먼 산을 보며 미소를 짓는다.','손가락을 하나씩 꼽기 시작한다.'],
    win:['상대의 말끝이 흐려졌다.','둘러앉은 이들이 무릎을 쳤다.','상대가 찻잔을 들었다가 그냥 내려놓았다.'],lose:['고개를 끄덕이는 소리가 상대 쪽에서 난다.','할 말을 찾는 사이 한 박자 늦었다.','옛글의 한 구절에 말문이 막혔다.'],even:['같은 말을 다르게 하고 있다는 걸 둘 다 알아차렸다.','찻물이 식도록 한 치도 물러서지 않는다.']}
}
// Move 0 beats 1, 1 beats 2, 2 beats 0. foe: {name,face,power}. Resolves true when the player prevails.
function playBout(kind,foe){
  return new Promise(done=>{
    const K=boutKinds[kind],mine=st(lead,K.stat)+heroes[lead].level*(kind==='duel'?1:.4)+(hasArt(lead,K.art)?12:0)+(kind==='duel'?(gear(heroes[lead]).duel||0)*.5:0)
    const edge=clamp((mine-foe.power)/3,-11,14),read=clamp(.44+st(lead,'wit')/260+(mine-foe.power)/260,.38,.85)
    let me=100,you=100,spirit=0,round=1,busy=false,last=-1,next,sign
    const box=document.createElement('section');box.id='lifeBout';box.setAttribute('aria-label',K.title)
    const think=()=>{next=last>=0&&maybe(.34)?(last+2)%3:Math.floor(Math.random()*3);sign=maybe(read)?next:(next+1+Math.floor(Math.random()*2))%3}
    think()
    box.innerHTML=`<img class="boutSet" src="assets/${K.set}.webp" alt=""><div class="boutTop"><strong>${K.title}</strong><small id="boutRound"></small></div>
      <div class="boutSide west"><img src="${face(lead)}" alt=""><b>${heroes[lead].name}</b><span class="boutBar"><i></i></span></div>
      <div class="boutSide east"><img src="${foe.face}" alt=""><b>${foe.name}</b><span class="boutBar"><i></i></span></div>
      <p class="boutSay" role="status"></p><div class="boutKeys">${K.moves.map(([n,how,beat],i)=>`<button data-move="${i}"><b>${n}</b><small>${how}<br>${beat}</small></button>`).join('')}<button data-move="3" class="boutBurst"><b>필살</b><small>기세 3에서<br>확실히 꽂습니다</small></button></div><button class="boutQuit">물러난다</button>`
    ;($('#panel').open?$('#panel'):document.body).append(box)
    const say=box.querySelector('.boutSay'),bars=box.querySelectorAll('.boutBar i')
    const draw=text=>{bars[0].style.width=me+'%';bars[1].style.width=you+'%';box.querySelector('#boutRound').textContent=`${round}합 · 기세 ${'●'.repeat(spirit)}${'○'.repeat(3-spirit)}`
      say.innerHTML=(text?`<b>${text}</b><br>`:'')+`${foe.name}: ${K.signs[sign]}`;box.querySelector('.boutBurst').disabled=spirit<3}
    const finish=win=>{busy=true;say.innerHTML=`<b>${win?'이겼다!':'졌다.'}</b>`;box.classList.add(win?'won':'lost');box.querySelector('.boutKeys').hidden=true;const q=box.querySelector('.boutQuit');q.textContent='계속';q.onclick=()=>{box.remove();done(win)}}
    box.querySelector('.boutKeys').onclick=e=>{
      const b=e.target.closest('[data-move]');if(!b||b.disabled||busy)return
      const m=+b.dataset.move;let text
      if(m===3){spirit=0;you-=34+edge;text=anyOf(K.win)}
      else if(m===next){you-=6;me-=6;text=anyOf(K.even)}
      else if((m+1)%3===next){you-=22+edge;spirit=Math.min(3,spirit+1);text=anyOf(K.win)}
      else{me-=22-edge;spirit=Math.min(3,spirit+(me<40?1:0));text=anyOf(K.lose)}
      tone(m===3?120:900);last=m;me=Math.max(0,me);you=Math.max(0,you);round++
      think();draw(text)
      if(you<=0||me<=0||round>12)finish(you<me)
    }
    box.querySelector('.boutQuit').onclick=()=>finish(false)
    draw('')
  })
}
const manPower=(id,kind)=>st(id,kind==='duel'?'force':'wit')+heroes[id].level*(kind==='duel'?1:.4)+(hasArt(id,boutKinds[kind].art)?12:0)
