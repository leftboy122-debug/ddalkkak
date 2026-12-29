// Family found among the townspeople. They never take the field; they are the reason to come home.
// state.kin {bond:{id:n}, vows:{id:'mother'|'father'|'sworn'|'wed'}, met:[id], care:{id:month}, spoken:{id:month}}
const kinWords={mother:['양어머니','어머니'],father:['양아버지','아버지'],sworn:['의형제','형제'],wed:['배필','부부']}
// vow: 맺는 인연 · years: 사실 모드에서 만날 수 있는 해 · model: 3D 원형 · perk: 전투에서 주인공에게 주는 힘 · care: 달마다 챙겨 주는 것
const kinPeople={
  240:{name:'서모',title:'서서의 어머니',vow:'mother',years:[184,208],model:203,perk:{defense:5},care:'item:만두+2',likes:'비단',
    about:'아들 서서를 홀로 길러 낸 어머니. 거짓 편지 앞에서도 뜻을 굽히지 않은 사람이다.',
    meet:'젊은이, 갑옷 끈이 풀렸네. 가만있어 보게. ……이런 매듭은 어미가 봐줘야 안 풀리지.',
    talk:['내 아들도 칼부터 배우고 글은 나중에 배웠지. 순서가 바뀌어도 사람만 안 바뀌면 되네.','윗사람이 되면 바른말하는 이가 줄어드네. 그러니 나 하나는 남겨 두게.'],
    vowTalk:'자식은 하나로 족하다 여겼는데, 오늘 보니 어미 마음에는 빈방이 더 있었구먼. 들어오게. 신은 벗고.',letter:'밥은 먹었는가. 이겼다는 소식보다 먹었다는 소식이 먼저 와야 하네.'},
  241:{name:'오국태',title:'손견의 부인',vow:'mother',years:[190,220],model:201,perk:{hp:35},care:'gold+120',likes:'옥비녀',
    about:'언니가 남긴 손씨 형제를 친자식처럼 기른 강동의 큰어른. 감로사에서 사윗감을 직접 보겠다고 나섰다는 이야기가 전한다.',
    meet:'그대가 소문의 그 사람이로군요. 소문은 키가 구 척이라더니, 눈이 구 척만큼 깊네요.',
    talk:['언니가 떠나며 제 손에 아이들을 쥐여 주었지요. 피가 아니라 약속이 저를 어미로 만들었답니다.','아이들이 싸우면 누가 옳은지 묻지 않아요. 누가 배고픈지 묻지요.'],
    vowTalk:'강동의 아이가 하나 늘었다고 해도 하늘에 계신 언니는 웃기만 하실 거예요. 이리 와요, 내 아들.',letter:'새 옷을 지었어요. 전장에서 해질 것을 알지만, 해지면 또 지으면 되지요.'},
  242:{name:'황승언',title:'면남의 명사',vow:'father',years:[195,234],model:19,perk:{mp:1},care:'item:서책+1',likes:'명주',
    about:'재주 많은 딸을 제갈량에게 소개한 면남의 명사. 눈 오는 날 나귀를 타고 시를 읊는다.',
    meet:'허허, 눈길에 나귀보다 빨리 걷는 사람이 있구먼! 급한 일인가, 마음이 급한 건가?',
    talk:['내 딸은 얼굴보다 재주가 곱다고 먼저 말해 두었지. 사위가 그 말만 듣고 왔으니, 사람을 잘 본 건 나일세.','길을 잃거든 죽은 문으로 들어가지 말고 산 문을 찾게. 진법도 인생도 그렇다네.'],
    vowTalk:'사위는 있어도 술친구 해 줄 아들은 없었는데, 하늘이 눈길에 하나 떨어뜨려 주셨구먼. 잔을 받게!',letter:'매화가 피었네. 자네 몫의 가지는 꺾지 않고 두었으니 와서 보게.'},
  243:{name:'정현',title:'천하의 스승',vow:'father',years:[184,200],model:205,perk:{mp:1},care:'fame+2',likes:'서책',
    about:'온 경전에 주석을 단 당대 제일의 학자. 황건의 무리도 그의 마을은 절하고 지나갔다고 한다.',
    meet:'책을 빌리러 온 사람은 많았으나 마당부터 쓸어 준 사람은 그대가 처음이군.',
    talk:['글자 하나의 뜻을 찾느라 십 년을 보낸 적이 있네. 사람의 뜻을 찾는 데는 더 걸려도 되지 않겠나.','도적 떼가 내게 절을 하더군. 책 읽는 노인을 해치면 자식이 글을 못 배운다나.'],
    vowTalk:'제자는 천 명이 넘었으나 아비라 불러 준 이는 드물었네. 그 이름, 어느 주석보다 어렵고 귀하구먼.',letter:'이번 달에 읽은 책의 여백에 자네 이름을 적어 두었네. 빌려 갈 핑계로 삼게.'},
  244:{name:'장중경',title:'의성',vow:'sworn',years:[184,219],model:202,perk:{regen:10},care:'item:상처약+2',likes:'서책',
    about:'돌림병에 가족의 태반을 잃고 병 고치는 책을 쓴 의원. 동짓날 귀가 언 사람들에게 만두를 빚어 먹였다는 이야기가 전한다.',
    meet:'잠깐, 손목 좀 봅시다. ……사흘은 못 잤군요. 칼보다 잠이 먼저입니다.',
    talk:['집안사람 이백 가운데 백서른이 열병으로 떠났습니다. 그래서 책을 씁니다. 다음 이백은 살리려고요.','귀가 얼어 떨어지려는 사람들에게 양고기를 귀 모양으로 빚어 먹였더니, 약인 줄도 모르고 웃더군요.'],
    vowTalk:'의원은 환자와 정들지 말라 배웠습니다. 그러니 오늘부터 환자가 아니라 형제로 하지요.',letter:'약은 쓰지만 끓이는 사람 마음은 답니다. 다 드십시오.'},
  245:{name:'좌자',title:'오각선생',vow:'sworn',years:[190,220],model:206,perk:{move:1},care:'item:연막탄+1',likes:'명주',
    about:'조조의 잔치에서 빈 대야로 농어를 낚았다는 도사. 진지한 얼굴로 하는 말의 절반은 농담이다.',
    meet:'어, 내가 보이나? 이상하군. 오늘은 분명히 안 보이는 날인데.',
    talk:['조조가 나를 잡으려 하기에 양 떼 속에 숨었지. 양들이 나보다 더 사람 같더구먼.','도를 닦는다는 건 별게 아니야. 배고프면 먹고, 졸리면 자고, 부르면 안 가는 거지.'],
    vowTalk:'신선은 가족을 두지 않는 법이라…… 라고 말하려 했는데 벌써 잔을 비웠네! 에잇, 형제 하지 뭐!',letter:'(편지를 펴자 종이학이 날아올랐다. 뒷면에는 “답장은 필요 없음. 이미 읽었음.”이라 적혀 있었다.)'},
  246:{name:'번씨',title:'계양의 부인',vow:'wed',years:[200,230],model:201,perk:{hp:30},care:'item:상처약+1',likes:'옥비녀',
    about:'계양 태수 조범의 형수로, 일찍 남편을 여의었다. 조운과의 혼담이 있었으나 이루어지지 않았다고 전한다.',
    meet:'사람들은 제게 늘 다음 혼처를 묻더군요. 오늘 무슨 꽃을 심었느냐고 물은 분은 처음이에요.',
    talk:['흰 옷을 벗을 날은 제가 정하기로 했어요. 그날은 아마, 꽃을 보며 웃은 날이겠지요.','남이 정해 준 술상에 앉은 적이 있어요. 거절해 준 그 장군께 저는 고마웠답니다.'],
    vowTalk:'이번에는 아무도 시키지 않았어요. 제가 골랐어요. 그러니 당신도 저를 골라 주셔야 해요.',letter:'뜰에 작약이 피었어요. 당신 자리의 의자는 오늘도 해 드는 쪽에 두었답니다.'},
  247:{name:'연화',title:'약초 캐는 처녀',vow:'wed',model:208,perk:{regen:8},care:'item:상처약+1',likes:'비단',
    about:'산을 제집처럼 오르내리는 약초꾼. 어디에 무엇이 피는지 이름을 붙여 외운다.',
    meet:'거기 밟지 마세요! 그 풀, 사흘을 기다린 거란 말이에요. ……어머, 장군님이셨어요?',
    talk:['이 산에 이름 없는 풀이 하나 있어서 제가 이름을 붙였어요. 뭐라고 붙였는지는 비밀이에요.','다친 새를 고쳐 보냈더니 봄에 짝을 데리고 왔더라고요. 자랑하러 온 거겠죠?'],
    vowTalk:'그 풀 이름이요. 사실은 당신 이름으로 지었어요. 아무리 밟혀도 다시 일어나거든요.',letter:'당신 베개에 국화를 넣어 두었어요. 나쁜 꿈은 산이 대신 꿔 준대요.'},
  248:{name:'소란',title:'비단 짜는 여인',vow:'wed',model:208,perk:{defense:4},care:'item:비단+1',likes:'비단',
    about:'소리만 듣고도 베틀 어느 실이 끊어졌는지 아는 직녀. 말수가 적고 웃음이 따뜻하다.',
    meet:'소매가 뜯어졌네요. 잠깐이면 돼요. ……보세요, 이제 어디였는지 저만 알아요.',
    talk:['비단은 날실이 버텨 주어야 씨실이 춤을 춰요. 저는 날실 같은 사람이 좋더라고요.','전쟁이 나면 흰 천이 먼저 팔려요. 그래서 저는 붉은 천이 팔리는 날이 제일 좋아요.'],
    vowTalk:'이 붉은 비단이요, 주문한 사람이 없는데 짜고 있었어요. 이제 누구 것인지 알겠네요.',letter:'옷깃 안쪽에 작은 꽃을 하나 놓았어요. 추운 밤에 손끝으로 찾아보세요.'},
  249:{name:'아령',title:'북방의 말 조련사',vow:'wed',fiction:true,model:21,perk:{move:1},care:'reserve+40',likes:'명주',
    about:'사나운 말일수록 먼저 이름을 불러 주는 조련사. 사람보다 말을 먼저 믿는다.',
    meet:'그 말, 당신을 좋아하네요. 말은 거짓말을 못 해요. 사람은 좀 더 지켜봐야겠지만.',
    talk:['고삐는 당기는 게 아니라 건네는 거예요. 가자고 물어보는 거죠.','초원에서는 길을 잃으면 말에게 맡겨요. 당신도 가끔은 맡겨 봐요, 나한테.'],
    vowTalk:'난 울타리 안에서는 못 살아요. 그래도 당신 곁이라면, 울타리가 아니라 지평선 같아요.',letter:'당신 말이 밤마다 북쪽을 봐요. 주인이 오는 쪽을 아는 거예요.'},
  250:{name:'포삼랑',title:'포가장의 셋째 딸',vow:'wed',years:[222,240],model:26,perk:{attack:5},care:'item:화염병+1',likes:'명주',
    about:'민간 전설 속 관색의 짝. 저를 이기는 사람이 아니면 혼인하지 않겠다며 산채 문을 걸어 잠갔다.',
    meet:'이 문을 지나려면 저를 이기세요! ……어, 진짜로 받아 줬네? 다들 도망가던데.',
    talk:['언니 둘은 수를 놓고 저는 봉을 놓았어요. 아버지는 수틀보다 문짝이 더 자주 부서진다고 우셨죠.','이긴 사람한테 시집간다고 했더니 다들 연습을 안 하고 선물을 들고 오더라고요. 순서가 틀렸잖아요.'],
    vowTalk:'오늘 대련은 제가 졌어요. 일부러 진 거 아니에요! ……조금은요. 이제 문 열어 둘게요.',letter:'문짝을 새로 달았어요. 당신이 돌아오면 같이 부수려고요.'},
  251:{name:'막쇠',title:'나루터 짐꾼',vow:'sworn',fiction:true,model:202,perk:{hp:40},care:'rice+140',likes:'명주',
    about:'쌀가마 셋을 한 번에 지는 나루터의 장사. 이름난 사람이 되고 싶은 마음은 한 톨도 없다.',
    meet:'어이쿠, 비키시오! 가마 셋이오! ……어, 하나 들어 주시겠다고? 장군이? 진짜로?',
    talk:['장군들은 천하를 짊어진다는데, 그건 몇 가마나 됩니까? 어깨는 괜찮으시오?','저는 글은 몰라도 사람 무게는 압니다. 좋은 사람은 들어 보면 가볍소.'],
    vowTalk:'제 이름이 책에 안 남아도 됩니다. 형님 이야기할 때 “그 옆에 짐 들던 놈” 하면 그걸로 됩니다!',letter:'쌀 보냅니다. 한 가마는 제가 짊어지고 가다가 배고파서 조금 먹었습니다.'},
  252:{name:'관로',title:'별 읽는 사람',vow:'sworn',years:[225,256],model:206,perk:{mp:1},care:'fame+2',likes:'명주',
    about:'새소리로 앞날을 읽었다는 위의 점술가. 못생긴 얼굴 덕에 사람들이 말을 들어 준다고 웃는다.',
    meet:'까치가 방금 그러더군요. 동쪽에서 술 살 사람이 온다고. 동쪽에서 오셨지요?',
    talk:['남두육성이 삶을 적고 북두칠성이 죽음을 적습니다. 바둑 두느라 바쁘니 술을 드리면 한 획은 고쳐 주지요.','제 명도 압니다. 길지 않아요. 그래서 오늘 술을 내일로 안 미룹니다.'],
    vowTalk:'제 점괘에 형제는 없다고 나왔는데요. 하하, 처음으로 틀렸습니다! 이렇게 기쁜 오답은 처음이에요!',letter:'어젯밤 형님 별이 깜빡였습니다. 걱정 마세요, 그냥 졸린 겁니다. 주무세요.'},
  253:{name:'늙은 사공',title:'장강의 뱃사공',vow:'father',fiction:true,model:209,perk:{move:1},care:'rice+100',likes:'명주',
    about:'마흔 해 동안 장강을 건넌 뱃사공. 피난민에게는 한 번도 삯을 받지 않았다.',
    meet:'타시오, 타. 삯은 됐소. 강은 돈을 받은 적이 없는데 내가 왜 받겠소.',
    talk:['아들이 둘 있었지. 하나는 북쪽 군대로, 하나는 남쪽 군대로 갔어. 나는 지금도 가운데서 노를 젓네.','물살이 셀 때는 거슬러 가지 말고 비스듬히 가게. 늦어 보여도 그게 건너는 길이야.'],
    vowTalk:'……아버지라. 그 말을 마지막으로 들은 게 열두 해 전이구먼. 바람이 매워서 그래, 눈이.',letter:'나루에 등불을 하나 더 달았네. 어느 쪽에서 오든 보이라고.'},
  254:{name:'순덕 할멈',title:'국밥집 주인',vow:'mother',fiction:true,model:203,perk:{hp:30},care:'item:만두+3',likes:'비단',
    about:'성문 옆 국밥집을 지키는 할머니. 병사의 얼굴은 몰라도 누가 무를 싫어하는지는 다 안다.',
    meet:'거기 서서 뭐 하나? 배고픈 얼굴은 멀리서도 보여. 앉아. 묻지 말고 먹어.',
    talk:['누가 이기는지는 몰라. 국 끓이는 양은 알지. 줄어드는 날이 제일 싫어.','젓가락 놓는 걸 보면 사람을 알아. 자네는 남의 것부터 놓더구먼.'],
    vowTalk:'어머니라고 부르면 국값을 못 받잖아. ……에이, 됐다. 애초에 받을 생각도 없었어. 더 먹어!',letter:'네 그릇은 엎어 두지 않았다. 언제 와도 바로 담게.'},
  255:{name:'마균',title:'천하의 명장인',vow:'sworn',years:[220,245],model:202,perk:{attack:4},care:'item:화염병+1',likes:'서책',
    about:'말은 더듬어도 손은 막힘이 없던 위의 발명가. 지남거를 되살리고 물을 끌어 올리는 수차를 만들었다.',
    meet:'이, 이 톱니를 잡아 주시겠습니까? 아, 장군이셨…… 아니, 그대로요! 놓지 마세요! 돌아갑니다!',
    talk:['마, 말로는 늘 집니다. 그래서 만들어서 보여 줍니다. 물건은 더듬지 않거든요.','아이들이 돌려도 물이 올라오는 수차를 만들었습니다. 저, 전쟁 기계보다 그게 더 자랑스럽습니다.'],
    vowTalk:'제, 제 말을 끝까지 기다려 준 사람은 당신이 처음입니다. 그, 그러니까…… 형님!',letter:'나무 새를 만들었습니다. 세 바퀴를 날고 형님 쪽을 봅니다. 고, 고장인지 아닌지는 비밀입니다.'}
}
for(const [id,p] of Object.entries(kinPeople)){
  npcNames[id]=p.name;titles[id]=p.title;folkModels[id]=p.model>=200?folkModels[p.model]:p.model
  if(['mother','wed'].includes(p.vow))womenIds.add(+id)
}
const kin=()=>state.kin??={bond:{},vows:{},met:[],care:{},spoken:{}}
const kinAround=id=>{const p=kinPeople[id];return mode!=='history'||kin().vows[id]||!p.fiction&&(!p.years||state.year>=p.years[0]&&state.year<=p.years[1])}
const married=()=>state.spouses.length>0||Object.values(state.kin?.vows||{}).includes('wed')
const kinPerks=()=>{const sum={};for(const id of Object.keys(state.kin?.vows||{}))for(const [k,n] of Object.entries(kinPeople[id].perk))sum[k]=(sum[k]||0)+n;return sum}
const perkText=p=>Object.entries(p).map(([k,n])=>`${effectNames[k]} +${n}`).join(' · ')
const kinRank=id=>kin().vows[id]?kinWords[kin().vows[id]][0]:(kin().bond[id]||0)>=60?'한식구 같은 사이':(kin().bond[id]||0)>=30?'반가운 사이':kin().met.includes(+id)?'아는 얼굴':'낯선 사람'
function warmKin(id,n){kin().bond[id]=Math.max(0,Math.min(100,(kin().bond[id]||0)+n))}
const kinMarks=id=>[[lead,38,64],[id,61,67]]
const kinHome=id=>({242:'snow',243:'study',244:'inn',247:'forest',249:'steppe',251:'harbor',253:'moon',254:'inn',252:'night',255:'hut',246:'pond',241:'pond',250:'bamboo',245:'forest'})[id]||'hamlet'
function household(filter='all'){
  const ids=Object.keys(kinPeople).map(Number).filter(kinAround),vows=kin().vows
  const kinds={all:'모두',mother:'양어머니',father:'양아버지',sworn:'의형제',wed:'혼인'}
  const shown=ids.filter(i=>filter==='all'||kinPeople[i].vow===filter).sort((a,b)=>Number(!!vows[b])-Number(!!vows[a])||(kin().bond[b]||0)-(kin().bond[a]||0))
  const perks=perkText(kinPerks())
  panel('가족과 이웃',`<p>장수가 아니어도 가족이 될 수 있습니다. 이야기와 선물로 정을 쌓으세요. 가족은 싸움에 나가지 않지만 <b>${heroes[lead].name}</b>에게 힘을 주고, 달마다 살뜰히 챙겨 줍니다.</p>
    ${perks?`<p class="kinLine">가족의 힘 · ${perks}</p>`:''}
    <div class="modes">${Object.entries(kinds).map(([k,n])=>`<button data-kind="${k}" class="${k===filter?'on':''}">${n}</button>`).join('')}</div>
    <div class="officerList">${shown.map(i=>`<button data-kin="${i}"><img loading="lazy" src="${art[i]}" alt=""><span>${npcNames[i]}<small>${titles[i]} · ${kinRank(i)}</small><i class="affinity" style="--p:${kin().bond[i]||0}%"></i></span><b>${vows[i]&&kin().care[i]!==dateKey()?'선물 도착':'찾아가기 ›'}</b></button>`).join('')||'<p>지금 이 시대에 만날 수 있는 사람이 없습니다.</p>'}</div>
    <button class="full" id="toOfficers">장수들과의 인연</button>`)
  for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>household(b.dataset.kind)
  for(const b of document.querySelectorAll('[data-kin]'))b.onclick=()=>{const id=+b.dataset.kin;if(kin().met.includes(id))kinDoor(id);else{$('#panel').close();kinTalk(id,()=>kinDoor(id))}}
  $('#toOfficers').onclick=()=>companions()
}
function kinDoor(id){
  const p=kinPeople[id],bond=kin().bond[id]||0,vow=kin().vows[id],need=p.vow==='wed'?70:60
  const gifts=Object.entries(goods).filter(([n,g])=>g.type==='선물'&&state.items[n]>0)
  const wed=p.vow==='wed',ready=bond>=need&&(!wed||state.items.옥비녀>0&&state.gold>=500&&!married())
  panel(p.name,`<div class="brief"><img src="${art[id]}" alt=""><div><b>${p.name}　${p.title}</b><p>${p.about}</p><i class="affinity" style="--p:${bond}%"></i><small>${kinRank(id)} · 정 ${bond}/100</small></div></div>
    <button class="plan" id="kinMeet">이야기를 나눈다<small>${kin().spoken[id]===dateKey()?'이번 달에는 이미 깊은 이야기를 나눴습니다':'매달 한 번 정이 깊어집니다'}</small></button>
    <button class="plan" id="kinGift" ${gifts.length?'':'disabled'}>선물을 건넨다<small>${gifts.map(([n])=>`${n} ${state.items[n]}`).join(' · ')||'상점에서 선물을 구입하세요'} · 좋아하는 것: ${bond>=30?p.likes:'아직 모릅니다'}</small></button>
    ${vow?`<button class="plan" id="kinCare" ${kin().care[id]===dateKey()?'disabled':''}>안부를 묻는다<small>${kin().care[id]===dateKey()?'이번 달 선물을 받았습니다':'집에서 보낸 편지와 선물을 받습니다'}</small></button><p>${kinWords[vow][0]} · 전투에서 ${heroes[lead].name} ${perkText(p.perk)}</p>`:
      `<button class="plan" id="kinVow" ${ready?'':'disabled'}>${wed?'청혼한다':p.vow==='sworn'?'의형제를 맺는다':`${kinWords[p.vow][1]}로 모신다`}<small>${wed?married()?'이미 배필이 있습니다':'정 70 · 옥비녀 1개 · 금 500 필요':'정 60 필요'} · ${perkText(p.perk)}</small></button>`}
    <button class="full" id="kinBack">가족과 이웃</button>`)
  $('#kinBack').onclick=()=>household()
  $('#kinMeet').onclick=()=>{$('#panel').close();kinTalk(id,()=>kinDoor(id))}
  $('#kinGift').onclick=()=>{
    panel(`${p.name}에게 선물`,gifts.map(([n,g])=>`<button class="plan" data-gift="${n}">${n} × ${state.items[n]}<small>${g.about}</small></button>`).join('')+'<button class="full" id="giftBack">돌아가기</button>')
    $('#giftBack').onclick=()=>kinDoor(id)
    for(const b of document.querySelectorAll('[data-gift]'))b.onclick=()=>{
      const n=b.dataset.gift,loved=n===p.likes,gain=loved?20:10
      state.items[n]--;warmKin(id,gain);store();$('#panel').close();tone(660)
      playScene(`${p.name}에게`,[[kinHome(id),lead,`지나는 길에 ${n}${josa(n,'이','가')} 보이기에.`,kinMarks(id)],[kinHome(id),id,loved?'이걸 어떻게 아셨어요? 좋아한다고 말한 적도 없는데. ……아껴 쓸게요. 아니, 아끼지 않고 매일 볼게요.':'빈손으로 와도 반가운 사람이 뭘 또 들고 왔답니까. 고맙게 받겠습니다.',null,'bow']],()=>{toast(`${p.name}${josa(p.name,'과','와')}의 정 +${gain}`);kinDoor(id)})
    }
  }
  if($('#kinCare'))$('#kinCare').onclick=()=>{
    kin().care[id]=dateKey();warmKin(id,3);const got=applyEffect(p.care);store();updateHUD()
    notice(`${p.name}의 편지`,`<div class="kinLetter"><img src="${art[id]}" alt=""><p>${p.letter}</p><small>${got}</small></div>`,'소중히 간직한다',()=>kinDoor(id))
  }
  if($('#kinVow'))$('#kinVow').onclick=()=>{$('#panel').close();kinVow(id)}
}
function kinTalk(id,done){
  const p=kinPeople[id],fresh=kin().spoken[id]!==dateKey(),first=!kin().met.includes(id),place=kinHome(id),marks=kinMarks(id),vow=kin().vows[id]
  const lines=[]
  if(first)lines.push([place,null,`${p.about}`,marks],[place,id,p.meet,marks])
  else{
    if(vow)lines.push([place,id,{mother:'왔구나. 얼굴부터 보자. ……그래, 다친 데는 없구나.',father:'왔느냐. 아무 말 말고 앉아라. 차가 식는다.',sworn:'형제 왔는가! 마침 오늘이 그날 같더라니까!',wed:'왔어요? 발소리만 듣고 알았어요.'}[vow],marks])
    lines.push([place,id,p.talk[Math.floor(dateKey()/2)%2],marks])
  }
  const ask=[place,lead,'(무슨 이야기를 할까?)',marks],pick=id%3,options=[['하루를 어떻게 보내는지 묻는다','물 긷고, 불 때고, 문 쪽을 한 번 봅니다. 누가 오나 하고요. 오늘은 그 누가 왔네요.'],['힘든 일을 말없이 거든다','말보다 손이 먼저 나가는 사람이군요. 그런 사람은 오래 봐도 질리지 않습니다.'],['전장에서 있었던 웃긴 일을 들려준다','하하하! 그게 정말입니까? 장수들도 별수 없군요. 하나만 더 해 주십시오!']]
  ask.choice=options.map(([label,reply],i)=>({label,reply:`${p.name}: ${reply}`,effect:''}))
  lines.push(ask)
  const before=kin().bond[id]||0
  if(fresh&&before<60&&before+16>=60&&!vow)lines.push([place,id,'이상하지요. 그대가 오는 날이면 아침부터 자꾸 문을 열어 두게 됩니다.',marks])
  playScene(`${p.name}${josa(p.name,'과','와')}의 이야기`,lines,()=>{
    if(first)kin().met.push(id)
    if(fresh){kin().spoken[id]=dateKey();const gain=16+(vow?4:0)+(pick===dateKey()%3?6:0);warmKin(id,gain);toast(`${p.name}${josa(p.name,'과','와')}의 정 +${gain}`)}
    store();done()
  })
}
function kinVow(id){
  const p=kinPeople[id],me=heroes[lead].name,wed=p.vow==='wed',word=kinWords[p.vow],marks=kinMarks(id)
  const guests=guestsFor().slice(0,2),party=[[lead,41,64],[id,59,66],...guests.map((g,i)=>[g,i?72:29,60])]
  const lines=wed?[
    ['pond',lead,`${p.name}. 싸움터에서 눈을 감으면 이름 하나가 먼저 떠오르더군. 그 이름을 매일 부르며 살고 싶소.`,marks],
    ['pond',id,p.vowTalk,marks],['pond',lead,'이 옥비녀를 받아 주겠소?',marks,'bow'],['pond',id,'머리에 직접 꽂아 주세요. 그래야 제 것이 되지요.',marks,'bow'],
    ['peach',null,'이름난 가문도, 긴 혼서도 없었다. 온 마을이 접시를 하나씩 들고 와 뜰이 저절로 잔칫상이 되었다.',party],
    ...guests.slice(0,1).map(g=>['peach',g,'신부 쪽 하객이 온 동네고 신랑 쪽 하객이 온 군대라니! 술이 모자라겠습니다!',party]),
    ['peach',null,`붉은 등이 하나씩 켜졌다. ${me}${josa(me,'과','와')} ${p.name}${josa(p.name,'은','는')} 맞절을 올리고 부부가 되었다.`,party,'bow']
  ]:p.vow==='sworn'?[
    ['peach',lead,`${p.name}, 우리는 난 곳도 하는 일도 다르오. 그래서 더더욱 형제가 되고 싶소.`,party],
    ['peach',id,p.vowTalk,party],['peach',lead,'같은 날 태어나지는 못했으나, 서로의 문을 두드리지 않고 드나드는 사이가 되기를.',party,'bow'],
    ['peach',null,`잔 둘이 부딪쳤다. ${me}${josa(me,'과','와')} ${p.name}${josa(p.name,'은','는')} 이날부터 형제가 되었다.`,party,'bow']
  ]:[
    [kinHome(id),lead,`싸움터로 떠날 때마다 돌아보게 되는 집이 하나 있었습니다. 이 집이었습니다. ${word[1]}라 불러도 되겠습니까?`,marks],
    [kinHome(id),id,p.vowTalk,marks],[kinHome(id),lead,`${word[1]}, 절 받으십시오.`,marks,'bow'],
    [kinHome(id),null,`${me}${josa(me,'은','는')} 갑옷을 벗고 세 번 절했다. 그날 저녁상에는 밥그릇이 하나 더 놓였다.`,marks]
  ]
  playScene(wed?'백년가약':p.vow==='sworn'?'의형제의 맹세':`${word[0]}의 품`,lines,()=>{
    if(wed){state.gold-=500;state.items.옥비녀--}
    kin().vows[id]=p.vow;kin().bond[id]=100;state.fame+=3
    state.records.push({title:wed?'백년가약':`${word[0]}의 연`,note:`${state.year}년 ${state.month}월, ${me}${josa(me,'과','와')} ${p.name}${josa(p.name,'이','가')} ${word[1]}의 연을 맺었다.`})
    store();updateHUD()
    notice(`새 가족 · ${p.name}`,`<div class="findCard"><img src="${art[id]}" alt="" class="tall"><h2>${word[0]}</h2><p>전투에서 ${me} <b>${perkText(p.perk)}</b></p><small>매달 안부를 물으면 편지와 선물이 옵니다 · 명성 +3</small></div>`,'집으로',()=>kinDoor(id))
  })
}
// One neighbour of the season walks the town each month.
function kinInTown(){
  const ids=Object.keys(kinPeople).map(Number).filter(kinAround)
  const own=ids.filter(i=>kin().vows[i])
  const pool=own.length&&chance(61,3)===0?own:ids
  return pool.length?pool[chance(67,pool.length)]:null
}
