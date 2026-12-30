const recruits = [
  ['조운','기병','공손찬',95,86],['황충','궁병','유표',94,80],['마초','기병','서량',97,78],
  ['제갈량','책사','촉',56,98],['주유','책사','오',73,95],['손권','군주','오',75,89],
  ['손책','기병','오',94,82],['조조','군주','위',81,96],['순욱','책사','위',45,98],
  ['강유','창병','촉',91,92],['여포','기병','동탁',100,77],['육손','책사','오',66,97],
  ['장료','방패병','위',91,92],['허저','방패병','위',96,79],['태사자','궁병','오',93,82]
]
// IDs 18–20 belong to the Yellow Turban officer, elder and courier in saved scenes.
// Append new rows at the end so saves, portraits and appointments keep the same IDs.
const firstNewOfficer=21
// 이름, 병종, 원소속, 무력, 통솔, 무대·전투 모형, 자 또는 별칭
const reinforcements=[
  ['사마의','책사','위',63,99,6,'중달'],['곽가','책사','위',42,96,14,'봉효'],
  ['하후돈','방패병','위',92,90,15,'원양'],['하후연','궁병','위',91,91,17,'묘재'],
  ['전위','방패병','위',98,77,2,'악래'],['조인','방패병','위',88,94,4,'자효'],
  ['조휴','기병','위',79,83,5,'문열'],['악진','창병','위',89,85,16,'문겸'],
  ['우금','방패병','위',78,88,13,'문칙'],['서황','창병','위',92,91,15,'공명'],
  ['조창','기병','위',91,82,9,'자문'],['조비','군주','위',71,84,0,'자환'],
  ['조식','책사','위',31,72,12,'자건'],['조진','기병','위',78,90,10,'자단'],
  ['정욱','책사','위',53,87,11,'중덕'],['순유','책사','위',41,94,11,'공달'],
  ['가후','책사','위',47,97,6,'문화'],['유엽','책사','위',56,86,14,'자양'],
  ['조홍','기병','위',83,80,8,'자렴'],['문앙','기병','위',96,85,3,'차건'],
  ['방덕','기병','위',94,84,16,'영명'],['장합','창병','위',90,93,17,'준예'],
  ['등애','방패병','위',87,96,4,'사재'],['종회','책사','위',57,89,7,'사계'],
  ['사마사','책사','위',67,90,10,'자원'],['사마소','군주','위',66,89,0,'자상'],
  ['조예','군주','위',57,81,12,'원중'],['학소','방패병','위',79,90,5,'백도'],
  ['장패','기병','위',85,84,13,'선고'],['만총','방패병','위',64,91,15,'백녕'],

  ['방통','책사','촉',39,96,11,'사원'],['위연','창병','촉',93,89,18,'문장'],
  ['법정','책사','촉',44,93,0,'효직'],['장완','책사','촉',37,86,6,'공염'],
  ['관흥','기병','촉',88,80,3,'안국'],['관평','창병','촉',86,79,9,'탄지'],
  ['장포','창병','촉',89,76,2,'흥국'],['주창','방패병','촉',87,70,1,''],
  ['마대','기병','촉',85,82,5,''],['왕평','방패병','촉',79,91,15,'자균'],
  ['유선','군주','촉',33,48,20,'공사'],['마속','책사','촉',61,74,7,'유상'],
  ['동윤','책사','촉',34,78,6,'휴소'],['비의','책사','촉',38,85,14,'문위'],
  ['서서','책사','촉',65,92,11,'원직'],['이엄','창병','촉',83,86,8,'정방'],
  ['엄안','궁병','촉',87,85,17,''],['요화','창병','촉',78,81,16,'원검'],
  ['장익','방패병','촉',74,82,13,'백공'],['황권','책사','촉',62,86,4,'공형'],
  ['미축','책사','촉',36,76,10,'자중'],['마량','책사','촉',35,85,12,'계상'],
  ['조통','기병','촉',76,72,3,''],['관색','기병','촉',90,75,9,''],

  ['손견','군주','오',93,95,8,'문대'],['감녕','기병','오',95,90,16,'흥패'],
  ['여몽','방패병','오',84,94,0,'자명'],['노숙','책사','오',57,93,11,'자경'],
  ['능통','창병','오',90,85,3,'공적'],['주태','방패병','오',92,83,15,'유평'],
  ['정보','창병','오',81,89,4,'덕모'],['황개','방패병','오',85,86,18,'공복'],
  ['한당','궁병','오',84,82,13,'의공'],['서성','방패병','오',84,89,5,'문향'],
  ['장흠','궁병','오',83,81,2,'공혁'],['정봉','궁병','오',86,86,9,'승연'],
  ['반장','창병','오',80,78,17,'문규'],['장소','책사','오',32,87,6,'자포'],
  ['제갈근','책사','오',45,83,14,'자유'],['제갈각','책사','오',51,84,10,'원손'],
  ['육항','책사','오',71,95,7,'유절'],['고옹','책사','오',29,84,12,'원탄'],
  ['주환','창병','오',83,87,15,'휴목'],['손환','기병','오',78,81,20,'숙무'],
  ['손정','방패병','오',74,78,8,'유대'],['태사향','궁병','오',80,75,1,'원복'],
  ['우번','책사','오',51,80,11,'중상'],['여범','기병','오',73,83,5,'자형'],

  ['원소','군주','원소',72,88,10,'본초'],['원술','군주','원술',65,71,0,'공로'],
  ['동탁','군주','동탁',86,81,16,'중영'],['공손찬','기병','공손찬',87,89,4,'백규'],
  ['장각','책사','황건',44,90,6,''],['장보','책사','황건',68,81,18,''],
  ['장량','창병','황건',79,74,2,''],['유표','군주','유표',52,81,11,'경승'],
  ['유장','군주','유장',42,64,8,'계옥'],['장로','군주','한중',53,77,6,'공기'],
  ['마등','기병','서량',86,85,15,'수성'],['한수','기병','서량',77,84,1,'문약'],
  ['고순','방패병','여포',88,91,13,''],['장수','기병','장수',84,82,17,''],
  ['안량','기병','원소',94,82,2,''],['문추','창병','원소',95,80,16,''],
  ['국의','궁병','원소',85,89,5,''],['진궁','책사','여포',55,92,14,'공대'],
  ['전풍','책사','원소',37,90,6,'원호'],['저수','책사','원소',48,91,11,'공여'],
  ['허유','책사','원소',31,79,10,'자원'],['서영','기병','동탁',83,88,15,''],
  ['장임','궁병','유장',87,88,3,''],['맹획','군주','남만',89,82,18,''],
  ['올돌골','방패병','남만',94,74,4,''],['화웅','기병','동탁',93,79,13,''],
  ['기령','창병','원술',86,79,9,''],['황조','궁병','유표',79,80,17,''],
  ['공손범','기병','공손찬',72,73,12,''],['노식','군주','한',69,93,4,'자간'],

  ['간옹','책사','촉',34,74,11,'헌화'],['손건','책사','촉',37,79,14,'공우'],
  ['미방','창병','촉',70,66,16,'자방'],['유봉','창병','촉',82,75,9,''],
  ['손상향','궁병','오',86,82,21,'궁요희'],['초선','책사','한',38,82,22,''],
  ['황월영','책사','촉',42,93,23,''],['대교','책사','오',30,80,24,''],
  ['소교','책사','오',32,81,22,''],['견씨','책사','위',33,85,25,''],
  ['축융부인','기병','남만',90,78,26,''],['왕이','궁병','위',84,87,21,''],
  ['감부인','책사','촉',30,81,23,''],['미부인','책사','촉',33,80,24,''],
  ['채염','책사','위',27,86,25,'문희'],['보연사','책사','오',31,79,22,''],
  ['하후씨','궁병','촉',74,72,21,''],['변씨','책사','위',35,84,25,''],
  ['관은병','창병','촉',87,79,26,''],['여령기','기병','여포',92,76,26,''],
  ['공융','군주','한',40,77,10,'문거'],['도겸','군주','한',47,76,19,'공조'],
  ['유기','군주','유표',45,70,7,''],['진등','책사','한',62,88,14,'원룡'],
  ['화타','책사','재야',30,88,19,'원화'],['사마휘','책사','재야',25,95,19,'덕조']
]
const factions = ['촉','촉','촉',...recruits.map(a=>a[2])]
reinforcements.forEach((row,i)=>factions[firstNewOfficer+i]=row[2])
const officerIds=Object.keys(factions).map(Number)
const classes = {
  군주:{skill:'고무',desc:'전군 체력 36 회복',range:1},
  창병:{skill:'횡소',desc:'두 칸 안의 모든 적에게 공격력의 85% 피해',range:2},
  기병:{skill:'돌격',desc:'세 칸 안의 적 하나에 2배 피해',range:1},
  궁병:{skill:'화전',desc:'사거리 4 · 목표와 주변에 화염 피해',range:3},
  방패병:{skill:'철벽',desc:'다음 적 턴까지 아군 피해 70% 감소',range:1},
  책사:{skill:'낙뢰',desc:'사거리 4 · 방어 무시 및 기절',range:2}
}
const unique = [
  ['인덕','쓰러진 아군을 포함해 전원 체력 55 회복'],['청룡참','가장 가까운 적 둘에게 공격력만큼 피해'],
  ['장판의 포효','거리 3 이내 적에게 피해 25 및 기절'],['단기구주','가장 약한 적을 공격하고 전원 체력 25 회복'],
  ['백발백중','체력이 가장 많은 적에게 100 피해'],['서량철기','모든 적에게 30 피해, 전군 이동력 +1'],
  ['팔진도','다음 적 턴 동안 모든 적 기절'],['적벽화공','적 전군에 피해 32, 숲에서는 65'],
  ['강동결속','전군 방어 +8, 체력 30 회복'],['소패왕','자신의 공격 +20, 가장 가까운 적을 즉시 공격'],
  ['위무지략','적 전군의 방어 −8, 아군 공격 +8'],['왕좌지재','동료들의 병법 횟수와 행동을 회복'],
  ['북벌','전군 공격 +12, 이동력 +1']
]
// Save files refer to these by index. Keep the original six first, then append.
const treasureBook=[
  ['없음','',{}],['쌍고검','검', {attack:9}],['백은갑','방어구',{defense:8}],
  ['적로','명마',{move:2}],['태평요술서','병서',{mp:2}],['옥대','명물',{hp:60}],['청강검','검',{counter:45}],
  ['청룡언월도','무기',{attack:18,duel:12}],['장팔사모','무기',{attack:12,reach:1}],
  ['방천화극','무기',{attack:21,duel:15}],['적토마','명마',{move:3,attack:6}],
  ['전국옥새','명물',{hp:100,defense:9}],['맹덕신서','병서',{mp:2,attack:8}],
  ['백우선','명물',{mp:2,reach:1}],['의천검','검',{attack:15,defense:6}],
  ['칠성보도','무기',{attack:13,duel:18}],['절영','명마',{move:2,defense:7}],
  ['조황비전','명마',{move:2,hp:45}],['제갈연노','활·쇠뇌',{reach:2,attack:5}],
  ['청낭서','의서',{regen:32}],['고정도','무기',{attack:14,counter:20}],
  ['용담창','무기',{attack:16,move:1}],['손자병법','병서',{mp:3,defense:4}],
  ['사륜거','명마',{move:2,mp:1}],['철척사모','무기',{attack:11,defense:6}],
  ['쌍철극','무기',{attack:12,counter:30}],['대부','무기',{attack:15,duel:8}],
  ['삼첨도','무기',{attack:13,defense:3}],['유성추','무기',{attack:8,reach:1}],
  ['쌍편','무기',{counter:35,defense:4}],['철편','무기',{attack:10,duel:9}],
  ['철질려골타','무기',{attack:16,hp:20}],['대월도','무기',{attack:10,counter:15}],
  ['장창','무기',{reach:1}],['관도','무기',{attack:11,hp:30}],
  ['철골타','무기',{attack:14}],['비도','무기',{reach:1,duel:7}],
  ['구도','무기',{attack:8,move:1}],['철극','무기',{attack:10,defense:4}],
  ['쌍월','무기',{counter:25,attack:8}],['오추마','명마',{move:2,duel:10}],
  ['조야옥사자','명마',{move:3,hp:20}],['백룡마','명마',{move:2,regen:10}],
  ['대완마','명마',{move:2,attack:3}],['한혈마','명마',{move:3}],
  ['오환마','명마',{move:1,hp:55}],['서량마','명마',{move:1,attack:9}],
  ['흑종마','명마',{move:1,defense:6}],['과하마','명마',{move:1,regen:12}],
  ['오손마','명마',{move:2,defense:3}],['양유기궁','활·쇠뇌',{reach:2}],
  ['황충궁','활·쇠뇌',{reach:1,attack:13}],['철태궁','활·쇠뇌',{reach:1,attack:9}],
  ['보조궁','활·쇠뇌',{reach:1,move:1}],['경궁','활·쇠뇌',{reach:1,defense:4}],
  ['강노','활·쇠뇌',{reach:1,attack:7}],['대황노','활·쇠뇌',{reach:1,mp:1}],
  ['백련강검','검',{attack:12,duel:8}],['삼척검','검',{attack:10,hp:35}],
  ['자전검','검',{attack:14,move:1}],['청명검','검',{attack:11,mp:1}],
  ['백홍검','검',{attack:12,defense:5}],['벽사검','검',{defense:7,regen:12}],
  ['유성검','검',{move:1,duel:16}],['백리검','검',{attack:9,reach:1}],
  ['용천검','검',{attack:15,hp:25}],['태아검','검',{duel:20,defense:6}],
  ['간장','검',{attack:14,counter:12}],['막야','검',{defense:8,counter:20}],
  ['어장검','검',{attack:8,duel:22}],['적소검','검',{attack:16,mp:1}],
  ['명광개','방어구',{defense:14,hp:35}],['황금개','방어구',{defense:12,duel:8}],
  ['연환개','방어구',{defense:10,counter:15}],['등갑','방어구',{defense:13}],
  ['오환개','방어구',{defense:8,move:1}],['현철갑','방어구',{defense:15}],
  ['백은사자투구','방어구',{defense:6,hp:55}],['자금관','방어구',{hp:75,duel:10}],
  ['봉시자금관','방어구',{attack:8,defense:8}],['수면탄두연환개','방어구',{defense:11,hp:60}],
  ['팔괘의','방어구',{defense:7,mp:2}],['학창의','방어구',{regen:16,mp:1}],
  ['서천홍금백화포','방어구',{hp:70,attack:6}],['백색전포','방어구',{defense:5,move:1}],
  ['육도','병서',{mp:2,defense:6}],['삼략','병서',{mp:2,hp:40}],
  ['오자병법','병서',{attack:10,mp:1}],['손빈병법','병서',{mp:1,move:1}],
  ['사마법','병서',{defense:10,mp:1}],['위료자','병서',{mp:1,attack:7}],
  ['팔진도','병서',{defense:12,mp:2}],['병법이십사편','병서',{mp:3}],
  ['묵자','병서',{defense:12,counter:12}],['둔갑천서','병서',{mp:2,move:1}],
  ['태평청령도','병서',{regen:18,mp:2}],['산해경','서책',{move:1,hp:40}],
  ['춘추좌씨전','서책',{attack:9,duel:15}],['사기','서책',{hp:60,mp:1}],
  ['한서','서책',{defense:6,mp:1}],['논어','서책',{regen:15,defense:4}],
  ['맹자','서책',{hp:50,defense:5}],['주역','서책',{mp:2,counter:15}],
  ['도덕경','서책',{regen:22}],['장자','서책',{move:1,mp:1}],
  ['시경','서책',{hp:35,regen:12}],['상서','서책',{defense:5,hp:45}],
  ['예기','서책',{mp:1,hp:45}],['전국책','서책',{attack:7,mp:2}],
  ['상한잡병론','의서',{regen:25,hp:25}],['황제내경','의서',{regen:20,hp:50}],
  ['신농본초경','의서',{regen:17,defense:6}],['마비산','의서',{hp:90}],
  ['화타의 오금희','의서',{regen:15,move:1}],['구석','명물',{attack:10,defense:9}],
  ['화씨벽','명물',{hp:85,regen:10}],['수후주','명물',{defense:8,mp:1}],
  ['동작','명물',{hp:65,attack:7}],['초미금','명물',{mp:2,regen:14}],
  ['호가십팔박','서책',{mp:1,regen:17}],['동작대 기와벼루','명물',{counter:20,hp:50}],
  ['금상감옥대','명물',{hp:80,duel:5}],['자수향낭','명물',{regen:18}],
  ['청동호부','명물',{attack:10,defense:6}],['백모황월','명물',{duel:15,attack:10}],
  ['칠성등','명물',{mp:2,attack:5}],['지남거','명물',{move:2,reach:1}],
  // From here on: heirlooms of the wider world. They are gifts and finds, never merchandise.
  ['개마무사의 찰갑','방어구',{defense:14,move:1}],['칠지도','검',{attack:13,mp:2}],
  ['신라 금관','명물',{hp:90,defense:6}],['가야 철판갑','방어구',{defense:16,counter:10}],
  ['친위왜왕의 거울','명물',{mp:3,defense:5}],['선우의 뿔활','활·쇠뇌',{reach:2,attack:8}],
  ['은성의 터키석','명물',{regen:24,defense:5}],['찌에우의 황금 징','명물',{attack:12,move:1}],
  ['쿠샨의 청금석 불상','명물',{regen:20,hp:50}],['우츠 강철검','검',{attack:18,duel:10}],
  ['사산의 사자 은반','명물',{attack:12,mp:2}],['로마 글라디우스','검',{attack:14,defense:10}],
  ['팔미라 여왕의 진주관','명물',{hp:70,reach:1}],['켈트 청동 방패','방어구',{defense:17}],
  ['순록 뿔 부적','명물',{move:2,regen:15}],['깃털 뱀의 관','명물',{mp:3,hp:30}],
  ['흑요석 칼','무기',{attack:20}],['모체의 황금 가면','명물',{hp:100,duel:10}],
  ['알렉산드리아 지리서','서책',{mp:3,reach:1}],['고트의 호박 목걸이','명물',{regen:22,attack:6}],
  ['병마용의 청동검','검',{attack:17,duel:8}],['누란의 무늬 담요','명물',{hp:75,regen:12}],
  ['천지의 푸른 옥','명물',{regen:26}],['아잔타의 연꽃 그림','서책',{mp:2,regen:16}],
  ['다리우스의 황금 사자','명물',{attack:12,defense:8}],['페트라의 향로','명물',{regen:18,hp:50}],
  ['파라오의 목걸이','명물',{hp:120}],['파로스의 청동 거울','명물',{reach:2,mp:1}],
  ['베수비오의 청동 투구','방어구',{defense:12,hp:50}],['선돌의 푸른 돌','명물',{defense:12,regen:12}],
  ['태양의 흑요석 거울','명물',{mp:2,attack:9}],['비의 신의 옥구슬','명물',{regen:20,mp:1}],
  ['나스카의 벌새 장식','명물',{move:3}],['불의 섬 화산 유리','명물',{attack:14,move:1}]
]
const commonRelics=127
const effectNames={attack:'공격',defense:'방어',hp:'체력',move:'이동',mp:'병법',reach:'사거리',duel:'일기토',counter:'반격',regen:'매턴 회복'}
const relicDescription=i=>Object.entries(treasureBook[i][2]).map(([k,n])=>`${effectNames[k]} +${n}${k==='counter'?'%p':''}`).join(' · ')
const relics=treasureBook.map(([name],i)=>i?`${name} · ${relicDescription(i)}`:name)
const gear=h=>treasureBook[h.relic||0][2]
const spellCount=h=>2+(gear(h).mp||0)
const bonds=[
  ['오호대장군','관우 장비 조운 마초 황충',{attack:8}],
  ['와룡과 봉추','제갈량 방통',{mp:1}],
  ['하후 형제','하후돈 하후연',{defense:6}],
  ['강동의 쌍벽','손책 주유',{move:1}],
  ['오자양장','장료 악진 우금 장합 서황',{defense:8}],
  ['강동의 네 도독','주유 노숙 여몽 육손',{hp:50}],
  ['하북의 두 맹장','안량 문추',{attack:6}]
]
function activeBonds(){
  const names=new Set(state.deployed.map(i=>heroes[i].name))
  return bonds.filter(([,team])=>team.split(' ').every(n=>names.has(n)))
}
const owned = i=>state.owned.includes(i)
const available = i=>owned(i)||canInvade(i)
const baseCity = ()=>cityId(storyNow().base)
const cityLevel = id=>state.upgrades[id].reduce((s,v)=>s+v,0)-5
const bonus = k=>Object.values(state.upgrades).reduce((sum,a)=>sum+a[k]-1,0)
const currentArc = ()=>storyNow().arcs[state.chapter]
const storyDestination = ()=>mode==='history'&&!state.realm&&currentArc()?cityId(currentArc().place):null
const storyObjective = a=>a.task==='방어'?`${a.foe} 방어전 · 주인공 5턴 생존`:
  a.task==='돌파'?`${a.foe} 포위망 돌파 · 북쪽 깃발 도달`:`적장 ${a.foe} 격파`
const isStory = ()=>sortie==='story' && !!currentArc()
const defenseMission = ()=>sortie==='relief'||lifeDefending()||siege()?.kind==='guard'||isStory()&&currentArc().task==='방어'
const mission = ()=>isStory()?currentArc().title:sortie==='life'?lifeFightTitle():sortie==='world'?worldTitle():places[selected].name+(sortie==='practice'?' 훈련전':sortie==='relief'?' 수성전':isCapital(selected)?' 결전':' 공략전')
const goal = ()=>defenseMission()?'주인공 생존 5턴 또는 적 전멸':isStory()&&currentArc().task==='돌파'?'주인공이 북쪽 깃발에 도달하거나 적 전멸':'적장 격파 · 주인공 생존'
const earning = ()=> (sortie==='practice'?160:460)+bonus(2)*18
const modeNames={history:'사실',fiction:'가상',voyage:'세계'}
// Free officers of the realm, and rulers from abroad once they have joined.
const rosterIds=()=>officerIds.concat(state.allies.filter(i=>lateOfficers[i]))
let selected,sortie='practice',strategy='guard'
function panel(title,html){
  delete $('#panel').dataset.locked
  $('#panelTitle').textContent=title
  $('#panelBody').innerHTML=html
  if(!$('#panel').open)$('#panel').showModal()
  $('#panel').scrollTop=0
}
function viewScreen(id){
  leaveCity()
  if(id!=='voyage')closeSea()
  if(id!=='war')closeWar()
  state.view=id
  for(const el of document.querySelectorAll('main'))el.hidden=el.id!==id
  $('#tabs').hidden=$('header').hidden=id==='battle'||id==='voyage'||id==='life'||id==='war'
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.view===id))
  updateHUD()
}
const stocks=[['gold','금'],['rice','군량'],['reserve','예비병']]
function showFunds(el){
  el.classList.toggle('large',stocks.some(([key])=>state[key]>=1000))
  el.innerHTML=stocks.map(([key,label])=>`<span>${label} <b>${state[key].toLocaleString('ko')}</b></span>`).join('')
}
function updateHUD(){
  if(state.life)return showFunds($('#gold'))
  $('#tabs button:last-child').textContent=state.realm?unified()?'원정':state.realm.raid?'급보':'군략':'열전'
  showFunds($('#gold'))
  $('#scenario').innerHTML=`<img alt=""><div>${state.tale?tales[state.tale.id].name:heroes[lead].name+'전'} ▾<small>${state.tale?taleSide().label:modeNames[mode]} · ${state.month}월</small></div>`
  $('#scenario img').src=face(lead)
  headPlates()
}
function scenarios(type=mode,fresh=false){
  panel(fresh?'새 게임 · 주인공 선택':'군웅열전',`<div class="modes"><button data-type="history" class="${type==='history'?'on':''}">사실 모드</button>
    <button data-type="fiction" class="${type==='fiction'?'on':''}">가상 모드</button>
    <button data-type="voyage" class="${type==='voyage'?'on':''}">세계 원정</button></div>
    ${type==='fiction'?lifeDoor:''}<p>${type==='history'?'장수별 열전과 결말 · 완결 후 통일전 가능':type==='voyage'?'천하통일을 마친 뒤 배와 말로 스물다섯 나라를 찾아가는 항해':'천하쟁패 · 외교와 수성, 본영 공략으로 13주를 통일 · 주인공 '+officerIds.length+'명'} · 인물과 모드별 자동 저장</p>
    ${type==='fiction'?leadSearch:''}<div class="choices">${(type==='fiction'?officerIds:stories.map((_,i)=>i)).map(i=>[storyFor(i),i]).map(([s,i])=>`<button data-lead="${i}" class="${i===lead&&type===mode?'on':''}">
    <img loading="lazy" src="${art[i]}" alt="">${defaults[i].name}전<small>${s.base} · ${type==='history'?s.arcs.length+'화':type==='voyage'?'세계 원정':unique[i]?.[0]||defaults[i].role}</small></button>`).join('')}</div>`)
  document.querySelectorAll('[data-type]').forEach(b=>b.onclick=()=>scenarios(b.dataset.type,fresh))
  if(type==='fiction')wireFiction()
  document.querySelectorAll('[data-lead]').forEach(b=>b.onclick=()=>{
    const id=+b.dataset.lead
    const begin=()=>{
      $('#panel').close()
      lead=id
      mode=type
      load(fresh)
      resumeGame()
    }
    if(fresh&&readSave(`chronicle.${id}.${type}`))notice('처음부터 시작할까요?',`${defaults[id].name}전의 이 모드 자동 저장 기록을 새 게임으로 바꿉니다. 직접 저장한 기록은 유지됩니다.`,'새 게임',begin)
    else begin()
  })
}
function showMap(id=state.seat){
  delete state.battle
  delete state.preparation
  selected=id
  sortie='conquest'
  viewScreen('world')
  $('#places').textContent=`성 일람　${state.owned.length} / ${places.length}`
  $('#places').onclick=()=>directory()
  $('#locate').onclick=()=>showMap(baseCity())
  $('#larger').onclick=()=>setZoom(zoom+.2)
  $('#smaller').onclick=()=>setZoom(zoom-.2)
  $('#next').innerHTML=unified()?`<small>천하통일　·　${state.voyage?state.voyage.raid?`급보 · ${state.voyage.raid.from}군이 ${state.voyage.raid.key}로 진군 중`:`영토 ${lands_count()} · 우방 ${voyageDone().size-lands_count()} / ${Object.keys(nations).length}`:'바다가 열렸습니다'}</small>세계 원정　›`:state.realm?
    `<small>천하통일　·　${victories()} / ${provinces.length}주</small>${unified()?'태평성대':state.realm.raid?places[raidTarget()].name+' 수성 요청':'군략 · 외교'}　›`:
    currentArc()?`<small>제${state.chapter+1}화 · ${currentArc().place} 출진</small>${currentArc().title}　›`:
    state.tale?'<small>시나리오 완결</small>결말 보기　›':`<small>${heroes[lead].name}전 완결</small>결말과 통일전　›`
  $('#next').onclick=unified()?openVoyage:continueStory
  drawMap()
  if(!state.scene&&state.intro)store()
}
function prepare(kind,id){
  sortie=kind
  selected=id
  if(!isStory())strategy='guard'
  else if(!plans[strategy])strategy='guard'
  state.preparation={kind,id,strategy,...(kind==='world'?{foe:worldFoe}:{})}
  showRoster()
  store()
}
function refresh(){
  if(!$('#home').hidden)showRoster()
  else if(!$('#inside').hidden)enterCity(state.seat)
  else showMap(selected)
}
function matchesOfficer(id,words){
  const h=heroes[id]
  const text=`${h.name} ${titles[id]} ${factions[id]} ${h.role}`
  return words.every(word=>text.includes(word))
}
function recruitPanel(slot){
  const swapping=slot!==undefined
  const joined=new Set(state.allies)
  const ids=rosterIds().filter(i=>!swapping||!state.deployed.includes(i))
  ids.sort((a,b)=>swapping?joined.has(b)-joined.has(a):joined.has(a)-joined.has(b))
  const options=values=>values.map(v=>`<option>${v}</option>`).join('')
  panel(swapping?'출진 장수 선택':'인재 등용',`
    <div class="hireSummary">
      <div><b id="ownedCount"></b><small>${swapping?'선택 즉시 출진 부대에 배치':'무료 등용 · 전원 출전 가능'}</small></div>
      ${swapping?'':'<button class="primary" id="hireAll"></button>'}
    </div>
    <div class="hireFilters">
      <input id="hireSearch" type="search" placeholder="이름 · 자 · 세력 · 병종 검색" aria-label="장수 검색">
      <select id="hireFaction" aria-label="세력"><option value="">전 세력</option>${options([...new Set(ids.map(i=>factions[i]))])}</select>
      <select id="hireRole" aria-label="병종"><option value="">전 병종</option>${options(Object.keys(classes))}</select>
      <select id="hireStatus" aria-label="등용 여부"><option value="">전체</option><option value="free">미등용</option><option value="joined">보유</option></select>
    </div>
    <small id="hireResult" role="status"></small>
    <div id="hireList">${ids.map(i=>{
      const h=heroes[i]
      return `<div class="entry"><img loading="lazy" alt=""><div><b>${h.name}</b> · ${factions[i]}
        <small>${h.role} · ${classes[h.role].skill} · Lv.${h.level}</small>
        <small>무력 ${h.force}　통솔 ${h.guard}</small></div>
        <button data-hire="${i}"></button></div>`
    }).join('')}</div>`)
  const list=$('#hireList'),all=$('#hireAll'),status=$('#hireResult')
  const rows=ids.map((id,k)=>{
    const row=list.children[k]
    row.querySelector('img').src=face(id)
    return {id,row,button:row.querySelector('button')}
  })
  let candidates
  function filter(message=''){
    const words=$('#hireSearch').value.trim().split(/\s+/)
    const faction=$('#hireFaction').value,role=$('#hireRole').value,group=$('#hireStatus').value
    let count=0
    candidates=[]
    for(const {id,row,button} of rows){
      const h=heroes[id],owned=joined.has(id)
      row.hidden=(faction&&factions[id]!==faction)||(role&&h.role!==role)||
        (group&&owned!==(group==='joined'))||!matchesOfficer(id,words)
      if(row.hidden)continue
      count++
      if(!owned)candidates.push(id)
      button.disabled=owned&&!swapping
      button.textContent=swapping?(owned?'선택':'등용·배치'):state.deployed.includes(id)?'출진 중':owned?'등용됨':'등용'
    }
    $('#ownedCount').textContent=`보유 ${joined.size} / ${ids.length}명`
    status.textContent=message||(count?`${count}명 표시 · 미등용 ${candidates.length}명`:'조건에 맞는 장수가 없습니다.')
    if(all){
      all.disabled=!candidates.length
      all.textContent=joined.size===ids.length?'등용 완료':`${count===ids.length?'전원':'일괄'} 등용 · ${candidates.length}명`
    }
  }
  function hire(picks){
    const id=picks[0]
    const allies=state.allies,deployed=state.deployed
    state.allies=allies.concat(picks.filter(i=>!joined.has(i)))
    if(swapping){
      state.deployed=deployed.slice()
      state.deployed[slot]=id
    }
    if(!store()){
      state.allies=allies
      state.deployed=deployed
      status.textContent='등용 저장 실패 · 기기의 저장 공간을 확인하세요.'
      return
    }
    if(swapping){
      $('#panel').close()
      $('#teamSearch').value=''
      showRoster()
      return toast(heroes[id].name+' 배치 완료')
    }
    if(!$('#inside').hidden&&picks.length===1){
      $('#panel').close()
      return playScene('인재 등용',[
        ['court',lead,`${heroes[id].name} 장군, 어제까지 어느 깃발 아래 있었는지는 묻지 않겠소.`,[[lead,36,83],[id,71,90]]],
        ['court',id,'그렇다면 제 칼을 어디에 써야 할지만 일러 주십시오.',[[lead,39,83],[id,57,87]],'bow']
      ],()=>{})
    }
    picks.forEach(i=>joined.add(i))
    if(!$('#home').hidden)showRoster()
    if(!$('#world').hidden)drawMap()
    filter(`${picks.length===1?heroes[id].name:picks.length+'명'} 등용 완료 · 편성에서 전원 출전 가능`)
  }
  list.onclick=e=>{
    const button=e.target.closest('[data-hire]')
    if(button&&!button.disabled)hire([+button.dataset.hire])
  }
  if(all)all.onclick=()=>hire(candidates)
  $('.hireFilters').oninput=()=>{
    filter()
    list.scrollTop=0
  }
  filter()
}
