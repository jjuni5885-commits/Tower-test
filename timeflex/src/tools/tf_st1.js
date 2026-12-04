// 1장 원시의 들판 판 정의 → node tools/tf_stage.js 1
// 상성 흐름: 1 기본(돌팔매), 2 매머드(투창), 3 익룡(돌팔매 대공) → 토템 받음, 4 숨은 사냥꾼과 주술사(토템, 저격), 5 강과 뗏목, 털코뿔소(투창, 불), 6 화산 운석, 7 관문(전부 + 매머드 왕)
module.exports = {
  chapter: '원시의 들판',
  speakers: { chrono: '시간지기 크로노', ara: '정찰병 아라', nar: '' },
  stages: [
    { name: '얼음 녹는 들판', region: '빙하기 끝자락', theme: 'prim_steppe', seed: 11,
      paths: [[[2, -2], [2, 4], [7, 4], [7, 9], [2, 9], [2, 13], [6, 13], [6, 16]]],
      feat: ['ponds', 'grove', 'mound'],
      waves: 8, gold: 320, hpMul: 0.65, bud: 0.95, pool: ['caveman', 'sabertooth'], intro: { sabertooth: 4 }, boss: null,
      need: ['sling'], reward: { tower: 'bonfire' }, desc: '시간의 틈이 처음 열린 들판. 몽둥이를 든 부족 전사와 검치호가 시간의 문으로 달려온다.',
      story: [['chrono', '시간의 문에 금이 갔습니다. 침략자들이 역사를 거꾸로 거슬러 올라가 가장 처음부터 뒤집으려 해요.'], ['ara', '저기 들판 끝, 털가죽을 두른 전사들이 몰려와요! 우리가 가진 건 돌팔매뿐인데요?'], ['chrono', '이 시대에 맞는 무기로 싸우세요. 길이 꺾이는 자리에 돌팔매 터를 세우면 됩니다.']] },
    { name: '매머드 길목', region: '빙하기 끝자락', theme: 'prim_steppe', seed: 23,
      paths: [[[1, -2], [1, 15], [8, 15], [8, 1], [5, 1], [5, 4]]], ter: [['W', 4, 6, 5, 6], ['W', 3, 7, 6, 11], ['W', 4, 12, 5, 12], ['W', 7, 9, 7, 10]], feat: ['grove', 'mound'],
      waves: 8, gold: 340, hpMul: 1.05, bud: 1.0, pool: ['caveman', 'sabertooth', 'mammoth'], intro: { mammoth: 5 }, boss: null,
      need: ['spear'], reward: { tickets: 2 }, desc: '땅이 울린다. 전사들을 태운 매머드가 길목을 막고 밀고 들어온다.',
      story: [['ara', '땅이 흔들려요. 털이 산처럼 덮인 저건 뭐죠?'], ['chrono', '매머드입니다. 돌로는 간지럽기만 할 거예요. 투창 터의 큰 창으로 꿰뚫으세요. 쓰러뜨리면 등에 탄 전사들이 뛰어내리니 조심하고요.']] },
    { name: '익룡 절벽', region: '붉은 절벽', theme: 'prim_canyon', seed: 37,
      paths: [[[1, -2], [1, 6], [4, 6], [4, 10], [6, 10], [6, 16]], [[8, -2], [8, 7], [6, 7], [6, 16]]],
      feat: ['cliff', 'mound'],
      waves: 10, gold: 360, hpMul: 1.15, bud: 1.05, pool: ['caveman', 'sabertooth', 'ptero'], intro: { ptero: 3 }, boss: null,
      need: ['sling'], reward: { tower: 'totem' }, desc: '두 갈래 협곡이 하나로 모인다. 절벽 위에서 익룡 떼가 날아든다.',
      story: [['ara', '하늘이에요! 날개 달린 도마뱀이 절벽에서 뛰어내려요!'], ['chrono', '익룡은 길을 따르지 않고 곧장 날아옵니다. 모닥불은 닿지 않으니 돌팔매로 떨어뜨리세요.']] },
    { name: '그림자 숲', region: '안개 낀 원시림', theme: 'prim_forest', seed: 41,
      paths: [[[5, -2], [5, 2], [8, 2], [8, 14], [1, 14], [1, 5], [3, 5], [3, 10], [6, 10]]],   // v1.9.8 가장자리 고리, 가운데 성문
      feat: ['grove', 'ponds', 'mound'],
      waves: 16, gold: 380, hpMul: 1.25, bud: 1.05, pool: ['caveman', 'hunter', 'cshaman', 'sabertooth'], intro: { hunter: 2, cshaman: 5 }, boss: null,
      rule: { id: 'fog', k: 0.85 }, ruleName: '짙은 숲 안개', ruleDesc: '탑 사거리가 15% 줄어든다.',
      need: ['totem'], reward: { gems: 40 }, desc: '안개 속에 털가죽으로 몸을 숨긴 사냥꾼이 섞여 있다. 주술사는 다친 적을 낫게 한다.',
      story: [['ara', '분명 뭔가 지나갔는데 아무것도 안 보여요.'], ['chrono', '그림자 사냥꾼입니다. 토템 기둥 곁을 지나면 정체가 드러나요. 길목에 토템을 세우고, 주술사부터 먼저 잡으세요.']] },
    { name: '얼음 강', region: '얼어붙은 강', theme: 'prim_ice', seed: 53,
      paths: [[[2, -2], [2, 5], [5, 5], [5, 10], [2, 10], [2, 14], [5, 14], [5, 16]]],
      water: [[7, 0, 9, 16]], sea: [[[8, -2], [8, 13], [7, 13], [7, 16]]],
      waves: 16, gold: 400, hpMul: 1.2, bud: 1.05, pool: ['caveman', 'rhino', 'raft', 'sabertooth', 'ptero'], intro: { raft: 2, rhino: 4 }, boss: null,
      need: ['spear', 'bonfire'], reward: { tickets: 2 }, desc: '녹기 시작한 강을 타고 뗏목이 내려오고, 강둑으로는 털코뿔소가 돌진한다.',
      story: [['ara', '강 위로 통나무 뗏목이 떠내려와요! 땅으로는 뿔 달린 털 덩어리가!'], ['chrono', '털코뿔소의 가죽은 돌을 튕겨 냅니다. 투창으로 꿰뚫거나 모닥불로 태우세요. 뗏목은 강가에 세운 탑이 맞힐 수 있어요.']] },
    { name: '불의 산', region: '깨어난 화산', theme: 'prim_lava', seed: 67,
      paths: [[[1, -2], [1, 14], [4, 14], [4, 2], [7, 2], [7, 16]]],   // v1.9.8 위로 되돌아 오르는 W자
      feat: ['lava', 'cliff', 'mound'], hot: 1,
      waves: 17, gold: 420, hpMul: 1.35, bud: 1.1, pool: ['caveman', 'rhino', 'cshaman', 'mammoth', 'ptero', 'hunter'], intro: { rhino: 1, hunter: 3, mammoth: 6 }, boss: null,
      rule: { id: 'meteor' }, ruleName: '화산 분화', ruleDesc: '때때로 불덩이가 떨어져 주변 탑이 잠깐 멈춘다. 떨어질 자리는 미리 빛난다.',
      need: ['bonfire', 'totem'], reward: { gems: 60 }, desc: '산이 불을 뿜는다. 불덩이가 떨어지는 자리를 피해 탑을 나눠 세워라.',
      story: [['ara', '산이 불을 뿜어요! 탑 위로 돌덩이가 떨어지고 있어요!'], ['chrono', '불덩이가 떨어질 자리는 미리 빛납니다. 한곳에 몰지 말고 나눠 세우세요.']] },
    { name: '매머드 왕의 계곡', region: '빙하의 끝', theme: 'prim_steppe', seed: 79, gateStage: 1,
      paths: [[[1, -2], [1, 8], [7, 8], [7, 16]], [[8, -2], [8, 4], [4, 4], [4, 12], [7, 12], [7, 16]]],   // v1.9.8 두 길이 엇갈림
      feat: ['lake', 'mound'],
      waves: 18, gold: 480, hpMul: 1.5, bud: 1.1, pool: ['caveman', 'sabertooth', 'ptero', 'rhino', 'hunter', 'cshaman', 'mammoth'], intro: { hunter: 2, rhino: 3, cshaman: 5, mammoth: 7 }, boss: 'mammothKing', focus: 'rhino', focusK: 0.25,
      rule: { id: 'elite', hp: 1.4 }, ruleName: '정예 부족 (관문 판)', ruleDesc: '적은 적게 오지만 하나하나가 강하다. 상성을 맞춰야 깰 수 있다.',
      need: ['spear', 'totem'], reward: { gems: 100 }, desc: '원시 시대의 관문. 모든 맹수와 부족이 두 길로 오고, 마지막에 거대 매머드 왕이 나타난다.',
      tips: ['털코뿔소는 투창이나 모닥불로', '그림자 사냥꾼은 토템 곁에서만 맞는다', '매머드 왕이 울면 주변 적이 빨라진다. 그때 천둥 벼락이나 시간 정지로 끊어라'],
      story: [['chrono', '이 시대의 관문입니다. 침략자들이 시간을 비틀어 만든 거대 매머드 왕이 기다려요.'], ['ara', '그냥 세게 쏘면 안 될까요?'], ['chrono', '안 됩니다. 가죽이 두꺼운 놈, 숨는 놈, 낫게 하는 놈마다 맞는 무기가 있어요. 상성을 맞춰야만 지나갈 수 있습니다.']] }
  ],
  ending: [['chrono', '원시의 시간이 제자리를 찾았습니다. 하지만 시간의 틈은 다음 시대로 번졌어요.'], ['ara', '저 멀리 거대한 강과 황금 피라미드가 보여요. 다음은 사막입니다!']]
};
