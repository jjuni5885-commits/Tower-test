// ===== tf_story.js : v1.28 이야기 다시 쓰기 =====
// 판 파일(stages_t*.js, tools/tf_stage.js가 만듦)의 STORY는 "X, 처음 보는 적이에요!" 틀이었고, 6번 판은 1번 판에 이미 나온 적을 또 처음 본다고 했음.
// 여기서 2~15장 판 이야기를 덮어씀: 새 적마다 성격 있는 한마디와 그 적을 잡는 탑 이름, 6번 판은 그 판의 날씨, 규칙, 관문 판에는 악당(침략군 사령관 네메크)
// 줄 모양: [화자, 한국어, 영어]. 영어가 null이면 예전 번역 그대로. 영어는 i18n_tf_en.js 끝에서 사전에 붙음(TF_STORY_EN)
SPEAKERS.nemek = '침략군 사령관 네메크';
var TF_STORY_EN = [['침략군 사령관 네메크', 'Invader Commander Nemek']];
var TF_STORY = {
  c1s07: [
    ['nemek', '원시인의 돌팔매 따위로 내 매머드 왕을 막겠다고?', 'You think cavemen with slings can stop my Mammoth King?'],
    ['chrono', '이 시대의 관문입니다. 침략자들이 시간을 비틀어 만든 거대 매머드 왕이 기다려요.', null],
    ['ara', '그냥 세게 쏘면 안 될까요?', null],
    ['chrono', '안 됩니다. 가죽이 두꺼운 놈, 숨는 놈, 낫게 하는 놈마다 맞는 무기가 있어요. 상성을 맞춰야만 지나갈 수 있습니다.', null]],
  // ---- 2장 황금 사막의 강 ----
  c2s01: [
    ['nemek', '원시의 문을 지켰다고? 제법이군. 하지만 시간은 길다. 모래 밑에서 다시 시작하지.', 'So you held the primal gate? Not bad. But time is long. We start again beneath the sand.'],
    ['chrono', '침략군 사령관 네메크입니다. 이번엔 사막이에요. 거대 전갈이 먼저 옵니다.', 'That was Nemek, the Invader Commander. This time it is the desert. Giant scorpions come first.'],
    ['ara', '전차 궁수대와 태양 오벨리스크를 받았어요! 전갈은 투창이나 불로 잡을게요.', 'We got Chariot Archers and the Sun Obelisk! I will take the scorpions with javelins or fire.']],
  c2s02: [
    ['ara', '붕대 감은 미라가 걸어와요! 그런데 배가 왜 불룩하죠?', 'Mummies in bandages are walking in! Why are their bellies bulging?'],
    ['chrono', '쓰러지면 황금 풍뎅이 넷이 쏟아집니다. 마른 붕대는 잘 타요. 모닥불 터를 길목에 두세요.', 'When one falls, four golden scarabs pour out. Dry bandages burn well. Put a Bonfire Pit on the road.']],
  c2s03: [
    ['ara', '하늘이 까매졌어요. 독수리 떼예요!', 'The sky went dark. Vultures!'],
    ['chrono', '떼로 내려옵니다. 전차 궁수대의 빠른 화살로 흩어 버리세요. 모닥불은 하늘에 닿지 않아요.', 'They dive in flocks. Scatter them with the Chariot Archers\' fast arrows. Bonfires cannot reach the sky.']],
  c2s04: [
    ['ara', '사원이 깜깜해요. 방금 모래바람 속에 누가 있었어요.', 'The temple is pitch dark. Someone was just in that sandstorm.'],
    ['chrono', '사막 망령은 토템 기둥 곁에서만 드러납니다. 저주 사제는 다친 적을 낫게 하니 먼저 잡으세요.', 'Desert wraiths only show themselves near a Totem Pole. Curse priests heal the wounded, so take them down first.']],
  c2s05: [
    ['ara', '돌 사자가 움직여요! 화살이 앞에서 다 튕겨 나가요!', 'The stone lion is moving! Arrows bounce off its front!'],
    ['chrono', '스핑크스 석상은 앞을 막습니다. 길이 꺾인 뒤쪽에서 치거나 태양 오벨리스크의 빛으로 녹이세요.', 'The sphinx blocks attacks from the front. Hit it from behind after a bend, or melt it with the Sun Obelisk\'s light.']],
  c2s06: [
    ['ara', '모래 폭풍이에요. 앞이 하나도 안 보여요!', 'A sandstorm! I cannot see a thing!'],
    ['chrono', '폭풍 속에선 탑 사거리가 15% 줄어듭니다. 탑을 길에 더 바짝 붙이세요.', 'In the storm, tower range drops by 15%. Build closer to the road.']],
  c2s07: [
    ['nemek', '잠든 왕을 깨웠다. 이제 죽음마저 내 편이지.', 'I woke the sleeping king. Now even death fights for me.'],
    ['chrono', '왕들의 골짜기, 잠든 파라오가 침략자의 힘으로 깨어났습니다.', null],
    ['ara', '석상은 앞을 막고, 미라는 쓰러지면 벌레가 쏟아진대요. 순서를 잘 짜야겠어요.', null]],
  // ---- 3장 대리석 제국 ----
  c3s01: [
    ['chrono', '대리석 길 위로 방패 군단이 행진합니다.', null],
    ['ara', '노포와 오나거, 병영까지! 방패는 앞만 막는대요.', null],
    ['chrono', '앞장선 기병은 빠릅니다. 수호 병영 병사로 길을 막고 노포로 꿰뚫으세요.', 'The cavalry up front is fast. Block the road with Guard Barracks soldiers and skewer them with the Scorpio Ballista.']],
  c3s02: [
    ['ara', '땅이 울려요. 등에 망루를 얹은 코끼리예요!', 'The ground is shaking. An elephant with a tower on its back!'],
    ['chrono', '쓰러지면 군단병 둘이 뛰어내립니다. 큰 몸은 노포로 꿰뚫고, 내린 병사는 오나거로 한꺼번에 치세요.', 'Two legionaries jump off when it falls. Pierce the big body with the Scorpio Ballista and crush the soldiers together with the Onager.']],
  c3s03: [
    ['ara', '군기를 단 독수리가 날아와요! 오나거 돌은 안 닿겠죠?', 'Eagles carrying standards! The Onager\'s rocks will not reach them, right?'],
    ['chrono', '맞아요. 하늘은 전차 궁수대와 노포 몫입니다. 날아오는 길 아래에 세우세요.', 'Right. The sky belongs to the Chariot Archers and the Scorpio Ballista. Build under their flight path.']],
  c3s04: [
    ['ara', '밤이에요. 망토 두른 그림자가 성벽을 넘어요.', 'It is night. Cloaked shadows are slipping over the walls.'],
    ['chrono', '그림자 첩자는 토템 기둥 곁에서만 보입니다. 흰 옷의 군의관은 병사를 고치니 먼저 쓰러뜨리세요.', 'Shadow spies can only be seen near a Totem Pole. The medics in white heal soldiers, so drop them first.']],
  c3s05: [
    ['ara', '검투사예요! 다칠수록 더 사나워져요!', 'Gladiators! They get fiercer the more they are hurt!'],
    ['chrono', '절반 아래로 떨어지면 미쳐 날뛰며 빨라집니다. 노포의 큰 한 방으로 단숨에 끝내세요.', 'Below half health they go berserk and speed up. Finish them in one go with the Scorpio Ballista\'s heavy shot.']],
  c3s06: [
    ['ara', '함성이 광장을 흔들어요. 군단이 뛰어와요!', 'War cries shake the plaza. The legion is charging!'],
    ['chrono', '이번엔 적이 더 빨리 몰려옵니다. 웨이브를 서둘러 부르지 말고 탑부터 단단히 키우세요.', 'Enemies rush in faster this time. Do not call waves early. Upgrade your towers first.']],
  c3s07: [
    ['nemek', '제국은 늘 폭군을 낳지. 나는 조금 거들었을 뿐이다.', 'Empires always breed tyrants. I merely helped a little.'],
    ['chrono', '개선문 앞, 침략자가 세운 폭군 황제가 전차를 몰고 옵니다.', null],
    ['ara', '코끼리, 검투사, 방패 군단까지 다 나와요.', null],
    ['chrono', '황제는 방패 군단을 계속 부릅니다. 군단은 오나거에게, 황제는 노포에게 맡기세요.', 'The emperor keeps calling shield legions. Leave the legions to the Onager and the emperor to the Scorpio Ballista.']],
  // ---- 4장 붉은 강의 결전 ----
  c4s01: [
    ['chrono', '천하를 다투는 대군이 강가에 모였습니다.', null],
    ['ara', '연노와 화공 수레를 받았어요. 강 위의 배도 태울 수 있대요!', null],
    ['chrono', '기마병이 강가로 먼저 달려옵니다. 연노 진지의 연사로 말발굽을 멈추세요.', 'Horsemen charge along the riverbank first. Stop them with the Repeater Nest\'s rapid fire.']],
  c4s02: [
    ['ara', '대숲 너머로 높은 누각이 굴러와요. 창병이 잔뜩 탔어요!', 'A tall siege tower is rolling past the bamboo. It is full of spearmen!'],
    ['chrono', '나무 수레는 불에 약합니다. 화공 수레로 태우고, 뛰어내리는 창병은 연노로 쓸어 버리세요.', 'Wooden carts burn. Torch it with the Fire Attack Cart and sweep up the spearmen with the Repeater Nest.']],
  c4s03: [
    ['ara', '밤하늘에 불 붙은 연이 떼로 떠요!', 'Flaming kites are swarming the night sky!'],
    ['chrono', '연은 하늘로 곧장 옵니다. 연노 진지와 전차 궁수대를 날아오는 쪽에 모으세요.', 'Kites fly straight in. Gather Repeater Nests and Chariot Archers on their approach.']],
  c4s04: [
    ['ara', '북소리가 들려요. 그런데 적은 안 보여요!', 'I hear drums, but I cannot see anyone!'],
    ['chrono', '야습대는 토템 기둥 곁에서만 보입니다. 북 치는 고수가 적을 빠르게 하니 그놈부터 잡으세요.', 'Night raiders only show near a Totem Pole. The drummer speeds up the others, so get him first.']],
  c4s05: [
    ['ara', '등나무 방패를 든 병사들이에요. 화살이 앞에서 다 막혀요.', 'Soldiers with rattan shields. Arrows get blocked from the front.'],
    ['chrono', '방패는 앞만 막습니다. 태양 오벨리스크의 빛이나 노포처럼 센 한 방으로 뚫으세요.', 'Shields only cover the front. Break through with the Sun Obelisk\'s light or a heavy hitter like the Scorpio Ballista.']],
  c4s06: [
    ['ara', '진영이 불타요! 어둠 속에 뭔가 잔뜩 숨어 있어요.', 'The camp is burning! Something is hiding all over in the dark.'],
    ['chrono', '밤이라 사거리가 줄고 숨은 적이 많습니다. 길목 가운데에 토템 기둥을 세워 어둠을 밝히세요.', 'At night range shrinks and hidden enemies swarm. Light the dark with a Totem Pole in the middle of the road.']],
  c4s07: [
    ['nemek', '백만 대군도 장수 하나에 무너진다. 그리고 내 장수는 지지 않는다.', 'A million soldiers can fall with one general. And mine does not lose.'],
    ['chrono', '붉은 강의 결전입니다. 침략자가 만든 천하무적 맹장이 나섭니다.', null],
    ['ara', '불로 배를, 연노로 기병을! 순서가 중요해요.', null]],
  // ---- 5장 얼음 바다의 약탈자 ----
  c5s01: [
    ['chrono', '얼어붙은 북쪽 바다, 침략자가 긴 배를 타고 몰려옵니다.', null],
    ['ara', '룬 비석과 겨울 뿔나팔을 받았어요. 번개와 냉기로 막아요!', null],
    ['chrono', '서리 늑대가 먼저 옵니다. 울음으로 탑을 멈추니 겨울 뿔나팔로 맞서세요.', 'Frost wolves come first. Their howl stops towers, so answer with the Winter Horn.']],
  c5s02: [
    ['ara', '얼음 덩어리가 탑을 훌쩍 뛰어넘었어요!', 'A lump of ice just leapt right over a tower!'],
    ['chrono', '서리 트롤입니다. 시간의 문 앞에도 탑을 두고, 화공 수레의 불로 얼음 몸을 녹이세요.', 'Frost trolls. Keep towers in front of the Time Gate too, and melt their icy bodies with the Fire Attack Cart.']],
  c5s03: [
    ['ara', '까마귀가 탑 위를 빙빙 돌아요. 쏘는 손이 느려졌어요!', 'Ravens are circling our towers. Our shots are slowing down!'],
    ['chrono', '까마귀 떼는 하늘에서 탑을 괴롭힙니다. 연노 진지와 룬 비석의 번개로 한꺼번에 떨어뜨리세요.', 'Raven flocks harass towers from above. Bring them down together with Repeater Nests and Rune Stone lightning.']],
  c5s04: [
    ['ara', '숲이 너무 어두워요. 눈 속에서 뭔가 움직여요.', 'The forest is so dark. Something is moving in the snow.'],
    ['chrono', '늑대 가죽 전사는 탑 가까이에서만 보입니다. 토템 기둥을 길가에 두고, 뿔나팔 전사부터 잡으세요.', 'Wolf-pelt warriors only show up close to towers. Put a Totem Pole by the road and take the horn-blowers first.']],
  c5s05: [
    ['ara', '둥근 방패가 벽처럼 붙어서 와요!', 'Round shields locked together like a wall!'],
    ['chrono', '방패벽은 앞을 막지만 범위 공격과 마법은 못 막습니다. 룬 비석과 태양 오벨리스크로 벽째 무너뜨리세요.', 'A shield wall blocks the front, but not area attacks or magic. Topple it with Rune Stones and the Sun Obelisk.']],
  c5s06: [
    ['ara', '눈보라가 몰아쳐요. 탑들이 앞을 못 봐요!', 'A blizzard is howling. The towers cannot see ahead!'],
    ['chrono', '눈보라에 사거리가 줄어듭니다. 길이 겹치는 구석에 세우면 짧아진 사거리로도 두 길을 칩니다.', 'The blizzard cuts range. Build in corners where roads overlap so even shorter range covers two lanes.']],
  c5s07: [
    ['nemek', '얼음 속에서 천 년을 잔 거인이다. 너희 탑쯤은 장난감이지.', 'This giant slept in the ice for a thousand years. Your towers are toys to him.'],
    ['chrono', '서리 거인의 만입니다. 침략자가 깨운 거인 왕이 약탈자를 부릅니다.', null],
    ['ara', '트롤은 탑을 뛰어넘어요. 길목 끝에도 탑을!', null]],
  // ---- 6장 높은 성벽 ----
  c6s01: [
    ['chrono', '돌 성벽과 공성탑의 시대입니다.', null],
    ['ara', '석궁 망루와 트레뷰셋! 성벽 위에서 싸워요.', null],
    ['chrono', '기사 기병은 다칠수록 빨라집니다. 석궁 망루로 멀리서부터 꾸준히 깎으세요.', 'Knight riders get faster as they are wounded. Wear them down from afar with Crossbow Turrets.']],
  c6s02: [
    ['ara', '커다란 통나무가 성문으로 돌진해요!', 'A huge log is charging the gate!'],
    ['chrono', '파성추는 아주 단단합니다. 트레뷰셋의 큰 돌로 길 위에서 부숴 버리세요.', 'The battering ram is tough. Smash it on the road with the Trebuchet\'s boulders.']],
  c6s03: [
    ['ara', '탑 꼭대기 석상이 날개를 폈어요!', 'The statues on the towers just spread their wings!'],
    ['chrono', '돌 가고일은 단단한 하늘 적입니다. 석궁 망루와 연노 진지로 하늘길을 막으세요.', 'Stone gargoyles are tough flyers. Block their sky route with Crossbow Turrets and Repeater Nests.']],
  c6s04: [
    ['ara', '성벽 그림자가 움직였어요. 수도사가 탑에 대고 뭘 중얼거려요!', 'The wall\'s shadow moved. A monk is muttering at our towers!'],
    ['chrono', '침입자는 토템 기둥 곁에서만 보입니다. 수도사는 적을 고치고 탑에 저주를 거니 석궁으로 먼저 쏘세요.', 'Intruders only show near a Totem Pole. Monks heal enemies and curse towers, so shoot them first with crossbows.']],
  c6s05: [
    ['ara', '거울 같은 까만 갑옷이에요. 마법이 튕겨 나가요!', 'Mirror-black armor! Magic just bounces off!'],
    ['chrono', '흑기사에겐 물리 공격입니다. 석궁 망루와 트레뷰셋으로 갑옷째 두들기세요.', 'Use physical attacks on the Black Knight. Pound it, armor and all, with Crossbow Turrets and Trebuchets.']],
  c6s06: [
    ['ara', '성벽 위가 너무 좁아요. 탑을 몇 개 못 세우겠어요.', 'The top of the wall is so narrow. We cannot build many towers.'],
    ['chrono', '이번엔 탑이 11개까지입니다. 새로 세우기보다 좋은 자리의 탑을 끝까지 키우세요.', 'Only 11 towers this time. Instead of building more, fully upgrade the ones in good spots.']],
  c6s07: [
    ['nemek', '강철로 거인을 빚었다. 성벽째 밟아 주마.', 'I forged a giant from steel. It will trample your walls.'],
    ['chrono', '성 안뜰입니다. 침략자가 만든 강철 거인 기사가 버티고 있어요.', null],
    ['ara', '거울 갑옷엔 마법이 안 통해요. 물리 공격으로!', null]],
  // ---- 7장 대항해 ----
  c7s01: [
    ['chrono', '돛과 대포의 바다입니다. 바다로 오는 적이 많아요.', null],
    ['ara', '항구 포대와 갤리온! 갤리온은 물 위에만 세울 수 있어요.', null],
    ['chrono', '밧줄 타고 뛰어드는 돌격대가 빠릅니다. 연노 진지로 갑판째 쓸어 버리세요.', 'Boarders swinging in on ropes are quick. Sweep the deck with Repeater Nests.']],
  c7s02: [
    ['ara', '바퀴 달린 대포가 굴러와요!', 'A cannon on wheels is rolling in!'],
    ['chrono', '부서지면 해적 셋이 뛰어내립니다. 항구 포대나 트레뷰셋으로 멀리서 부수고 해적은 연노로 정리하세요.', 'Three pirates jump out when it breaks. Wreck it from range with the Harbor Battery or Trebuchet, then mop up with Repeater Nests.']],
  c7s03: [
    ['ara', '앵무새가 떼로 몰려와요. 시끄러워 죽겠어요!', 'A flock of parrots! They are so loud!'],
    ['chrono', '작고 많은 하늘 적은 한꺼번에 칩니다. 연노 진지의 연사와 룬 비석 번개가 제격이에요.', 'Hit small, numerous flyers all at once. Repeater Nests and Rune Stone lightning are perfect.']],
  c7s04: [
    ['ara', '유령 배에서 선원이 사라졌다 나타나요!', 'Sailors from the ghost ship keep vanishing and reappearing!'],
    ['chrono', '유령 선원은 토템 기둥 곁에서 정체가 드러납니다. 요리사는 해적을 먹여 회복시키니 석궁으로 먼저.', 'Ghost sailors are revealed near a Totem Pole. The cook feeds pirates back to health, so crossbow him first.']],
  c7s05: [
    ['ara', '가죽 갑옷을 두른 거한이에요. 화살이 안 박혀요.', 'A giant in thick leather armor. Arrows will not stick!'],
    ['chrono', '갑판장은 단단합니다. 석궁 망루로 꿰뚫거나 태양 오벨리스크로 갑옷 너머를 태우세요.', 'The boatswain is tough. Pierce him with Crossbow Turrets or burn past the armor with the Sun Obelisk.']],
  c7s06: [
    ['ara', '수평선이 돛으로 가득해요!', 'The horizon is full of sails!'],
    ['chrono', '배가 많이 옵니다. 물가에 항구 포대를 늘리고, 물 위에 갤리온을 띄우세요.', 'Many ships are coming. Add Harbor Batteries on the shore and float Galleons on the water.']],
  c7s07: [
    ['nemek', '바다 밑 괴물을 깨웠다. 너희 배부터 가라앉히지.', 'I woke the beast beneath the sea. Your ships sink first.'],
    ['chrono', '깊은 바다에서 크라켄이 깨어났습니다.', null],
    ['ara', '물 위의 탑이 핵심이에요!', null]],
  // ---- 8장 조선의 바다와 성 ----
  c8s01: [
    ['chrono', '바다를 건너온 약탈자들과 깨어난 요괴들이 함께 밀려옵니다.', null],
    ['ara', '신기전, 거북선, 장승, 서낭당! 우리 탑이에요.', null],
    ['chrono', '구미호는 공격을 피하고 탑을 홀립니다. 장승 곁에서는 꼬리가 드러나요.', 'The nine-tailed fox dodges attacks and bewitches towers. Near a Jangseung, its tails give it away.']],
  c8s02: [
    ['ara', '호랑이가 탑을 뛰어넘어요! 눈빛이 이상해요.', 'A tiger is leaping over our towers! Its eyes look strange.'],
    ['chrono', '창귀에 씐 호랑이입니다. 서낭당으로 묶고, 시간의 문 앞에 석궁 망루를 하나 더 두세요.', 'A tiger possessed by a changgwi. Bind it with the Seonang Shrine and add a Crossbow Turret before the Time Gate.']],
  c8s03: [
    ['ara', '대숲 위로 까마귀가 새까맣게 날아와요!', 'Crows are blackening the sky over the bamboo!'],
    ['chrono', '신기전 화차의 불화살이 한 번에 하늘을 덮습니다. 까마귀가 지나는 길목에 세우세요.', 'The Singijeon Hwacha\'s fire arrows blanket the sky in one volley. Build it where the crows fly.']],
  c8s04: [
    ['ara', '얼굴 없는 귀신이에요. 멀어지면 안 보여요!', 'A faceless ghost! It vanishes when it is far away!'],
    ['chrono', '달걀귀신은 탑 가까이에서만 보입니다. 장승으로 밝히고, 적을 부추기는 탈광대는 신기전으로 먼저.', 'Egg ghosts only appear close to towers. Light them up with a Jangseung, and hit the mask dancers who hype the others first with the Singijeon.']],
  c8s05: [
    ['ara', '쇠를 먹는 괴물이래요. 탑의 쇠붙이를 노려요!', 'It is a monster that eats iron. It is after our towers\' metal!'],
    ['chrono', '불가사리는 불에 아주 약합니다. 불 속성 능력을 고르고 서낭당과 태양 오벨리스크로 막으세요.', 'The Bulgasari is very weak to fire. Pick fire abilities and hold it with the Seonang Shrine and the Sun Obelisk.']],
  c8s06: [
    ['ara', '궁궐 앞바다에 안개가 자욱해요.', 'Thick fog has rolled over the sea by the palace.'],
    ['chrono', '안개 속에선 사거리가 15% 줄어듭니다. 탑을 길 가까이에 붙이세요.', 'In the fog, range drops by 15%. Keep your towers close to the road.']],
  c8s07: [
    ['nemek', '이무기가 용이 되면 이 바다도, 너희 시간도 끝이다.', 'When the imugi becomes a dragon, this sea and your time are finished.'],
    ['chrono', '한산 앞바다. 이무기가 깨어나 용이 되려 합니다.', null],
    ['ara', '바다도 하늘도 막아야 해요!', null]],
  // ---- 9장 참호와 철조망 ----
  c9s01: [
    ['chrono', '1910년대, 진흙과 철조망의 시대입니다.', null],
    ['ara', '개틀링과 대공포를 받았어요. 하늘엔 복엽기가!', null],
    ['chrono', '전령 기병이 참호 사이를 달립니다. 기관포탑으로 길목을 막으세요.', 'Courier cavalry race between the trenches. Lock down the road with Autocannon Towers.']],
  c9s02: [
    ['ara', '대포를 끄는 차가 기어 와요. 엄청 튼튼해 보여요.', 'A tractor hauling a cannon is crawling in. It looks really tough.'],
    ['chrono', '체력이 아주 많습니다. 항구 포대나 트레뷰셋 같은 큰 한 방을 길을 따라 이어 세우세요.', 'It has huge health. Line the road with heavy hitters like the Harbor Battery and Trebuchet.']],
  c9s03: [
    ['ara', '하늘에 날개가 두 겹인 비행기가 떴어요!', 'Biplanes in the sky!'],
    ['chrono', '복엽기는 하늘 항로로 곧장 옵니다. 대공포를 항로 아래에 세우세요.', 'Biplanes fly straight down their air route. Put Flak Guns under the route.']],
  c9s04: [
    ['ara', '녹색 가스 구름이 깔려요. 그 속에서 병사가 사라져요!', 'Green gas is rolling in. Soldiers vanish inside it!'],
    ['chrono', '독가스 부대는 토템이나 장승 곁에서 드러납니다. 구급차는 적을 고치니 기관포탑으로 먼저 잡으세요.', 'Gas troops are revealed near a Totem Pole or Jangseung. Ambulances heal enemies, so take them out first with Autocannon Towers.']],
  c9s05: [
    ['ara', '마름모꼴 쇳덩이가 진흙을 헤치고 와요!', 'A diamond-shaped hunk of steel is plowing through the mud!'],
    ['chrono', '초기 전차입니다. 쓰러지면 보병이 나와요. 석궁 망루와 항구 포대로 장갑을 뚫으세요.', 'An early tank. Infantry come out when it falls. Punch through the armor with Crossbow Turrets and the Harbor Battery.']],
  c9s06: [
    ['ara', '사이렌이에요! 하늘이 비행기로 덮였어요!', 'Sirens! The sky is full of planes!'],
    ['chrono', '공습입니다. 하늘의 적이 많이 와요. 대공포를 평소보다 두 배로 세우세요.', 'An air raid. Lots of flyers are coming. Build twice the usual number of Flak Guns.']],
  c9s07: [
    ['nemek', '궤도 달린 요새다. 너희 참호째 갈아엎어 주지.', 'A fortress on tracks. It will plow right through your trenches.'],
    ['chrono', '최전선에 침략자가 만든 육상 전함이 나타났습니다.', null],
    ['ara', '비행선까지 와요. 대공을 꼭!', null]],
  // ---- 10장 철의 해안 ----
  c10s01: [
    ['chrono', '1940년대, 해안으로 상륙정이 밀려옵니다.', null],
    ['ara', '로켓, 비행장, 군함! 바다와 하늘을 같이 봐야 해요.', null],
    ['chrono', '정찰 지프가 먼저 내달립니다. 기관포탑을 해안 길목에 두세요.', 'Recon jeeps dash in first. Put Autocannon Towers on the beach road.']],
  c10s02: [
    ['ara', '바퀴 반, 궤도 반인 장갑차예요!', 'Half wheels, half tracks. An armored halftrack!'],
    ['chrono', '쓰러지면 보병 셋이 내립니다. 다연장 로켓으로 차와 보병을 한꺼번에 덮으세요.', 'Three infantry hop out when it falls. Blanket the vehicle and the troops at once with the Rocket Launcher.']],
  c10s03: [
    ['ara', '전투기가 너무 빨라서 눈으로 쫓기도 힘들어요!', 'The fighters are so fast I can barely follow them!'],
    ['chrono', '빠르게 지나갑니다. 대공포를 항로를 따라 줄지어 세우고, 비행장의 전투기로 쫓으세요.', 'They pass quickly. Line Flak Guns along the air route and chase them with fighters from the Airfield.']],
  c10s04: [
    ['ara', '수풀에서 총구가 번쩍였어요. 그런데 아무도 안 보여요.', 'A muzzle flashed in the bushes, but nobody is there.'],
    ['chrono', '위장 저격병은 토템 기둥 곁에서 드러납니다. 보급 트럭은 적을 고치니 먼저 터뜨리세요.', 'Camouflaged snipers are revealed near a Totem Pole. Supply trucks repair enemies, so blow them up first.']],
  c10s05: [
    ['ara', '전차예요! 포탄을 맞은 탑이 멈췄어요!', 'Tanks! A tower got hit by a shell and stopped!'],
    ['chrono', '전차 포탄은 탑을 잠깐 멈춥니다. 탑을 흩어 세우고 다연장 로켓으로 두꺼운 장갑을 두들기세요.', 'Tank shells stun towers for a moment. Spread your towers out and hammer the thick armor with Rocket Launchers.']],
  c10s06: [
    ['ara', '적이 끝도 없이 밀려와요. 숨 돌릴 틈이 없어요!', 'They just keep coming. There is no time to breathe!'],
    ['chrono', '전격전입니다. 적이 더 빠르게 몰려와요. 몰린 적은 시간 기술 역행으로 길 뒤로 되돌리세요.', 'Blitzkrieg. Enemies rush in faster. Push crowded enemies back down the road with the Rewind time skill.']],
  c10s07: [
    ['nemek', '이 전차는 시대를 앞서 만들었다. 너희 포탄으론 흠집도 안 난다.', 'I built this tank ahead of its time. Your shells will not even scratch it.'],
    ['chrono', '마지막 해안에 초중전차가 상륙했습니다.', null],
    ['ara', '잠수함, 폭격기, 전차까지 다 와요.', null]],
  // ---- 11장 눈 덮인 고지 ----
  c11s01: [
    ['chrono', '1950년대, 눈 덮인 산과 강입니다.', null],
    ['ara', '저격 탑을 받았어요. 멀리서 숨은 적도 봐요.', null],
    ['chrono', '설상 정찰병은 빠르지만 얼음에 약합니다. 기관포탑과 겨울 뿔나팔로 묶으세요.', 'Snowmobile scouts are fast but weak to ice. Pin them with Autocannon Towers and the Winter Horn.']],
  c11s02: [
    ['ara', '흰 칠을 한 전차가 고개를 넘어와요.', 'A white-painted tank is coming over the pass.'],
    ['chrono', '포탄으로 탑을 멈춥니다. 박격포 진지로 멀리서 먼저 때리고 다연장 로켓으로 마무리하세요.', 'Its shells stun towers. Strike first from range with the Mortar Nest, then finish with Rocket Launchers.']],
  c11s03: [
    ['ara', '산 너머로 헬기 소리가 들려요!', 'I hear helicopters beyond the mountain!'],
    ['chrono', '공격 헬기는 하늘로 옵니다. 대공포를 산길 위쪽에, 비행장을 뒤쪽에 두세요.', 'Attack helicopters come by air. Put Flak Guns up the mountain road and the Airfield behind them.']],
  c11s04: [
    ['ara', '눈밭이 움직이는 것 같아요. 흰 위장이에요!', 'The snowfield looks like it is moving. White camouflage!'],
    ['chrono', '설원 매복병은 저격탑이 찾아냅니다. 수리 트럭도 저격탑으로 먼저 끊으세요.', 'The Sniper Tower spots snow ambushers. Cut off the repair trucks with it first, too.']],
  c11s05: [
    ['ara', '언 강 위로 장갑차가 미끄러져 와요.', 'Armored carriers are sliding across the frozen river.'],
    ['chrono', '쓰러지면 보병 넷이 나옵니다. 다연장 로켓으로 차와 보병을 함께 덮으세요.', 'Four infantry come out when it falls. Cover both the vehicle and the troops with Rocket Launchers.']],
  c11s06: [
    ['ara', '또 눈보라예요. 이번엔 더 세요!', 'Another blizzard. Even stronger this time!'],
    ['chrono', '사거리가 20% 줄어듭니다. 저격탑처럼 사거리가 긴 탑의 몫이 커져요.', 'Range drops by 20%. Long-range towers like the Sniper Tower matter more now.']],
  c11s07: [
    ['nemek', '하늘의 요새다. 너희가 고개를 들 땐 이미 늦었지.', 'A fortress in the sky. By the time you look up, it is too late.'],
    ['chrono', '고지 위로 공중 요새가 다가옵니다.', null],
    ['ara', '대공 탑을 길목 앞에 몰아야 해요.', null]],
  // ---- 12장 정글 강 ----
  c12s01: [
    ['chrono', '1960년대, 빽빽한 정글과 굽이치는 강입니다.', null],
    ['ara', '앞 시대 탑을 모두 써야 할 것 같아요.', null],
    ['chrono', '오토바이 부대가 정글 길을 달립니다. 기관포탑을 굽은 길 안쪽에 두세요.', 'Motorcycle squads tear down the jungle road. Put Autocannon Towers on the inside of the bends.']],
  c12s02: [
    ['ara', '강가 길로 장갑차가 줄지어 와요.', 'Armored carriers are lining up along the river road.'],
    ['chrono', '쓰러지면 보병이 나옵니다. 박격포 진지와 다연장 로켓으로 한데 몰아 치세요.', 'Infantry spill out when they fall. Hit them all together with the Mortar Nest and Rocket Launchers.']],
  c12s03: [
    ['ara', '나무 바로 위로 헬기가 스치듯 날아요!', 'Helicopters are skimming right over the trees!'],
    ['chrono', '헬기는 하늘로 옵니다. 대공포를 날아오는 쪽에 모으세요.', 'Helicopters come by air. Gather Flak Guns on their approach.']],
  c12s04: [
    ['ara', '땅이 들썩여요. 땅굴로 다니나 봐요!', 'The ground is heaving. They are moving through tunnels!'],
    ['chrono', '땅굴병은 탑 가까이에서만 보입니다. 저격탑과 토템 기둥을 길가에 두고, 보급 트럭부터 끊으세요.', 'Tunnel troops only show up near towers. Put a Sniper Tower and a Totem Pole by the road, and cut off the supply trucks first.']],
  c12s05: [
    ['ara', '늪에서 악어가 기어 나와요. 가죽이 엄청 두꺼워요!', 'Crocodiles are crawling out of the swamp. Their hide is so thick!'],
    ['chrono', '늪 악어는 불에 약합니다. 불 속성 능력을 얹고 다연장 로켓으로 태우세요.', 'Swamp crocodiles are weak to fire. Add fire abilities and burn them with Rocket Launchers.']],
  c12s06: [
    ['ara', '비가 쏟아지고 정글이 캄캄해요.', 'The rain is pouring and the jungle is pitch black.'],
    ['chrono', '밤이라 사거리가 줄고 숨은 적이 많습니다. 저격탑과 토템 기둥으로 길목을 밝히세요.', 'At night range shrinks and hidden enemies swarm. Light up the road with Sniper Towers and Totem Poles.']],
  c12s07: [
    ['nemek', '강을 거슬러 오르는 포함이다. 하늘, 물, 땅. 어디를 막을 테냐?', 'A gunboat sailing upriver. Sky, water, land. Which will you block?'],
    ['chrono', '강 하구에 거대한 포함이 나타났습니다.', null],
    ['ara', '물 위, 하늘, 땅굴까지! 정신없겠어요.', null]],
  // ---- 13장 모래 폭풍 ----
  c13s01: [
    ['chrono', '1990년대, 사막의 미사일과 첫 드론입니다.', null],
    ['ara', '유도탄 탑이 생겼어요. 미사일을 막아요!', null],
    ['chrono', '무장 지프가 모래를 가르며 옵니다. 기관포탑으로 맞으세요.', 'Armed jeeps come slicing through the sand. Meet them with Autocannon Towers.']],
  c13s02: [
    ['ara', '두 발로 걷는 로봇이에요. 몸에 빛나는 막이 있어요!', 'A robot on two legs, with a glowing barrier around it!'],
    ['chrono', '방어막은 전기에 약합니다. 번개 속성 능력을 고르고 다연장 로켓 포대로 막째 부수세요.', 'Its barrier is weak to electricity. Pick lightning abilities and smash it with Rocket Artillery.']],
  c13s03: [
    ['ara', '작은 드론이 벌떼처럼 날아와요!', 'Little drones are flying in like bees!'],
    ['chrono', '드론은 전기에 약합니다. 유도탄 포대와 대공포로 떼째 떨어뜨리세요.', 'Drones are weak to electricity. Drop the swarm with Missile Batteries and Flak Guns.']],
  c13s04: [
    ['ara', '경보가 울려요! 하늘에 붉은 선이 그어졌어요!', 'Alarms! A red line just streaked across the sky!'],
    ['chrono', '순항 미사일은 경고 뒤 곧장 날아옵니다. 유도탄 포대를 시간의 문 앞에 두고, 정비 트럭은 저격탑으로.', 'Cruise missiles fly straight in after the warning. Put Missile Batteries in front of the Time Gate and snipe the repair trucks.']],
  c13s05: [
    ['ara', '모래 언덕 너머로 전차 포신이 보여요.', 'I can see tank barrels beyond the dunes.'],
    ['chrono', '포탄으로 탑을 멈춥니다. 탑을 흩어 세우고 다연장 로켓 포대로 장갑을 녹이세요.', 'Its shells stun towers. Spread your towers out and melt the armor with Rocket Artillery.']],
  c13s06: [
    ['ara', '드론이 구름처럼 몰려와요!', 'The drones are coming in like a cloud!'],
    ['chrono', '작은 적이 떼로 옵니다. 한 발씩 쏘는 탑보다 넓게 치는 탑을 길목에 모으세요.', 'Small enemies in swarms. Gather area-damage towers at the chokepoints instead of single-shot ones.']],
  c13s07: [
    ['nemek', '사막의 강철 왕이다. 미사일 하나면 너희 탑은 잠든다.', 'The Steel King of the desert. One missile and your towers fall asleep.'],
    ['chrono', '사막 끝에 강철 왕이 나타났습니다.', null],
    ['ara', '하늘과 땅을 같이 막아야 해요.', null]],
  // ---- 14장 최첨단 전선 ----
  c14s01: [
    ['chrono', '드론 떼와 레이저의 최첨단 전선입니다.', null],
    ['ara', '레이저와 테슬라! 이제 빛으로 싸워요.', null],
    ['chrono', '광속 바이크는 정말 빠릅니다. 레이저 탑으로 쉬지 않고 지지세요.', 'Lightspeed bikes are really fast. Keep searing them nonstop with Laser Towers.']],
  c14s02: [
    ['ara', '전차 포신에서 번개가 튀어요!', 'Sparks are crackling from the tank\'s barrel!'],
    ['chrono', '레일건 전차는 탑을 멈춥니다. 레이저 탑과 다연장 로켓 포대로 멀리서 끝내세요.', 'Railgun tanks stun towers. Finish them from range with Laser Towers and Rocket Artillery.']],
  c14s03: [
    ['ara', '하늘이 드론으로 덮여 버렸어요!', 'The sky is completely covered in drones!'],
    ['chrono', '드론 떼는 전기에 약합니다. 테슬라 코일의 번개가 사슬처럼 옮겨 붙어요.', 'Drone swarms are weak to electricity. Tesla Coil lightning chains right through them.']],
  c14s04: [
    ['ara', '도로 위 빛이 일그러져요. 뭔가 지나가요!', 'The light on the road is warping. Something is passing through!'],
    ['chrono', '광학 위장병은 저격탑이 찾아냅니다. 수리 로봇은 레이저 탑으로 먼저 녹이세요.', 'The Sniper Tower finds optical-camo troops. Melt the repair bots first with Laser Towers.']],
  c14s05: [
    ['ara', '방어막을 켠 전투 로봇이에요.', 'A combat robot with its shield up.'],
    ['chrono', '막은 전기에 약합니다. 테슬라 코일로 막을 벗기고 레이저 탑으로 본체를 태우세요.', 'Shields are weak to electricity. Strip it with Tesla Coils and burn the body with Laser Towers.']],
  c14s06: [
    ['ara', '탑 화면이 지지직거려요. 몇 개가 꺼졌어요!', 'Our towers\' screens are glitching. Some just shut off!'],
    ['chrono', '전자전입니다. 때때로 탑 몇 개가 멈춰요. 한 곳에만 기대지 말고 탑을 고르게 나눠 세우세요.', 'Electronic warfare. Sometimes a few towers freeze. Do not rely on one spot. Spread your towers evenly.']],
  c14s07: [
    ['nemek', '이 도시 한가운데 내 거신을 세웠다. 마지막 시대가 코앞이군.', 'My colossus stands in the heart of this city. The final era is near.'],
    ['chrono', '도시 중심에 강철 거신이 섰습니다.', null],
    ['ara', '전기에 약하대요. 테슬라를 모아요!', null]],
  // ---- 15장 별의 전쟁 ----
  c15s01: [
    ['nemek', '여기까지 왔나. 좋다, 시간의 끝에서 내가 직접 상대해 주지.', 'So you made it this far. Fine. I will face you myself at the end of time.'],
    ['chrono', '침략자의 본거지, 별의 전쟁입니다.', null],
    ['ara', '궤도 포대를 받았어요. 하늘에서 빛이 내리꽂혀요!', null],
    ['chrono', '외계 사냥개가 탑을 뛰어넘습니다. 레이저 탑을 시간의 문 앞에도 두세요.', 'Alien hounds leap over towers. Put Laser Towers in front of the Time Gate as well.']],
  c15s02: [
    ['ara', '거대한 보행기가 빛의 포탄을 쏴요!', 'A giant walker is firing shells of light!'],
    ['chrono', '외계 분쇄기는 탑을 멈춥니다. 궤도 포대로 하늘에서 내리꽂으세요.', 'Alien crushers stun towers. Strike down from orbit with the Orbital Battery.']],
  c15s03: [
    ['ara', '비행접시예요! 진짜 있었네요!', 'Flying saucers! They are real!'],
    ['chrono', '하늘을 미끄러지듯 납니다. 플라스마 코일과 유도탄 포대로 떨어뜨리세요.', 'They glide across the sky. Bring them down with Plasma Coils and Missile Batteries.']],
  c15s04: [
    ['ara', '그림자가 혼자 움직여요! 점액은 쏘면 둘로 갈라져요!', 'Shadows moving on their own! And the slime splits in two when we shoot it!'],
    ['chrono', '그림자 외계인은 저격탑이 찾아냅니다. 분열 점액은 궤도 포대처럼 넓게 치는 탑으로.', 'The Sniper Tower finds shadow aliens. Hit splitting slime with wide attacks like the Orbital Battery.']],
  c15s05: [
    ['ara', '방어막을 두른 외계 보행기예요.', 'An alien walker wrapped in a barrier.'],
    ['chrono', '방어막은 전기에 약합니다. 플라스마 코일과 테슬라 코일을 길목에 모으세요.', 'Barriers are weak to electricity. Gather Plasma Coils and Tesla Coils at the chokepoint.']],
  c15s06: [
    ['ara', '적이 적게 오는데, 하나하나가 무서워요.', 'Fewer enemies, but every single one of them is scary.'],
    ['chrono', '정예 함대입니다. 상성이 맞는 탑을 끝까지 키워 한 놈씩 확실히 잡으세요.', 'An elite fleet. Fully upgrade the right counters and take them down one at a time.']],
  c15s07: [
    ['nemek', '모든 시대가 내 손 안에 있다. 마지막 문을 닫는 건 나다.', 'Every era is in my hands. I am the one who closes the final gate.'],
    ['chrono', '마지막 시간의 문입니다. 외계 모선이 모든 시간을 삼키려 합니다.', null],
    ['ara', '모든 시대의 힘을 모아요!', null],
    ['chrono', '모선은 접시를 부르고 폭격합니다. 궤도 포대와 유도탄 포대로 끝내세요!', 'The mothership calls saucers and bombards us. End it with Orbital Batteries and Missile Batteries!']],
  c15end: [
    ['nemek', '말도 안 돼. 고작 탑 몇 개에 내가…', 'Impossible. Beaten by a handful of towers...'],
    ['chrono', '시간의 문이 닫혔습니다. 원시부터 별까지, 모든 시간이 제자리를 찾았어요.', null],
    ['ara', '수호대장님, 정말 해냈어요!', null],
    ['chrono', '더 센 침략자가 남았습니다. 어려움과 시간 초월 규칙으로 다시 도전해 보세요.', null]]
};
(function () {
  for (var id in TF_STORY) {
    STORY[id] = TF_STORY[id].map(function (L) { if (L[2]) TF_STORY_EN.push([L[1], L[2]]); return [L[0], L[1]]; });
  }
})();

// ---- 이야기 장면 연출 (v1.28) ----
// 예전: 대사가 한꺼번에 뜨고, 화자 이름표 색이 모두 같고, 배경이 희뿌옇게 밝았음.
// 이제: 글자가 한 자씩 나옴(누르면 바로 다 나옴), 화자마다 이름표 색, 악당 대사는 어두운 보라 상자, 위아래 검은 띠와 어두운 배경(style_v128.css)
// 영어: 한 자씩 찍으면 번역 사전(통째 문장)과 안 맞으므로 미리 옮긴 문장을 찍고 translate="no"로 두 번 옮기지 않게 함
var TF_STY = { cps: 34, cpsEn: 64 };   // 초당 글자 수
playStory = function (lines, done, mi) {
  var i = 0, el = $('story'), tx = $('stTxt'), full = '', shown = 0, t0 = 0, raf = 0, sA = null, sB = null;
  el.classList.remove('hide'); el.classList.remove('vil'); document.body.classList.add('tfStory');
  // 뒤 배경: 그 지역 전장(ui.js 원래 그리기와 같음)
  var bc = $('stBg'), dpr = Math.min(2, window.devicePixelRatio || 1);
  bc.width = Math.round(window.innerWidth * dpr); bc.height = Math.round(window.innerHeight * dpr);
  var bx = cx2(bc); bx.fillStyle = '#0b0910'; bx.fillRect(0, 0, bc.width, bc.height);
  try {
    var gm = newGame(mi == null ? Math.min(11, MAPS.length - 1) : mi, 'normal', {}), S = Math.max(bc.width / gm.cols, bc.height / gm.rows) * 1.05, v = { W: bc.width, H: bc.height, S: S, ox: (bc.width - S * gm.cols) / 2, oy: (bc.height - S * gm.rows) / 2 };
    bx.drawImage(renderBackground(gm, v), 0, 0);
    gm.obs.forEach(function (o) { var T = THEME[gm.M.theme]; var k = o.chest ? 'chest' : o.ch === 'C' ? T.C : o.ch === 'a' ? T.a : o.ch === 'b' ? T.b : T.c; drawSpr(bx, propSpr(k, gm.M.theme, S, o.id % 6), v.ox + o.x * S, v.oy + (o.y + 0.3) * S); });
    drawSpr(bx, gateSpr(S, gm.M.theme), v.ox + gm.gate.x * S, v.oy + (gm.gate.y + 0.42) * S);
  } catch (e) { }
  function typing() { return shown < full.length; }
  function put(n) { shown = n; sA.textContent = full.slice(0, n); sB.textContent = full.slice(n); }
  function tick() {
    raf = 0; if (!typing()) return;
    var cps = I18N.on ? TF_STY.cpsEn : TF_STY.cps, n = Math.min(full.length, 1 + Math.floor((performance.now() - t0) / 1000 * cps));
    if (n !== shown) put(n);
    if (typing()) raf = requestAnimationFrame(tick); else el.classList.remove('typing');
  }
  function finish() {
    if (raf) cancelAnimationFrame(raf); raf = 0;
    el.classList.add('hide'); el.classList.remove('vil', 'typing'); document.body.classList.remove('tfStory');
    done && done();
  }
  function step() {
    if (i >= lines.length) { finish(); return; }
    var L = lines[i++], who = SPEAKERS[L[0]];
    $('stWho').textContent = who || ''; $('stWho').className = 'who ' + (who ? 'sp_' + L[0] : 'nar');
    el.classList.toggle('vil', L[0] === 'nemek');
    full = L[1];
    if (I18N.on) { try { var t = i18nTr(full, 0); if (t != null) full = t; } catch (e) { } }
    tx.setAttribute('translate', 'no');
    tx.className = 'txt' + (who ? '' : ' nar'); tx.style.animation = 'none'; void tx.offsetWidth; tx.style.animation = '';
    tx.textContent = ''; sA = document.createElement('span'); sB = document.createElement('span'); sB.className = 'stGhost';
    tx.appendChild(sA); tx.appendChild(sB);
    put(0); t0 = performance.now(); el.classList.add('typing');
    if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  el.onclick = function (ev) {
    if (ev.target.id === 'stSkip') { sfx('click', 0.3); i = lines.length; finish(); return; }
    if (typing()) { if (raf) cancelAnimationFrame(raf); raf = 0; put(full.length); el.classList.remove('typing'); return; }   // 찍는 중에 누르면 문장을 다 보여 줌
    sfx('click', 0.3); step();
  };
  step();
};
// 키보드: Space, Enter = 다음 대사, Esc = 건너뛰기 (포털 PC 조작)
document.addEventListener('keydown', function (e) {
  var el = $('story'); if (!el || el.classList.contains('hide') || e.ctrlKey || e.metaKey || e.altKey) return;
  var k = e.key;
  if (k === ' ' || k === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) el.click(); }
  else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); $('stSkip').click(); }
}, true);
