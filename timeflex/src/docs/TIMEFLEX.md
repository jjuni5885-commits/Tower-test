# 타임플렉스(TIME FLEX) 개발 메모

타워플렉스 v2.3 엔진을 복사해 만든 두 번째 게임. 저장 키 timeflex.v1(타워플렉스와 따로).

## 새 파일
- src/tf_data.js: 장 15개(CHAPTERS, mood), 시대 이름, 시대 탑(원시 4종: sling, spear, bonfire, totem), 시대 표(TF_ERA), 시대 고증과 시간 초월(TF_MODES, TF_TIME_HP), 원시 적 9종, 원시 지형(TF_THEMES)
- src/stages_t1.js: 1장 7판(tools/tf_stage.js 1 이 tools/tf_st1.js 정의에서 만듦, 직접 고치지 말 것)
- src/tf_bonus.js: 보너스 칸(장마다 3판, 5판 뒤)
- src/tf_art_enemy.js: 원시 적 그림(4장 먹선 도구 e4* 사용, 시간 균열 무늬 tfRune)
- src/tf_art_tower.js: 원시 탑 그림(art_tower3 틀 t3Reg), 탄 모양 TF_PJ(render.js가 tw.k로 부름)
- src/tf_art_map.js: 지형 테마 등록, 시간의 문(성문) 그림
- src/tf_audio.js: battle_prim, boss_prim (audio2.js sn2Song이 장 mood로 고름)
- src/tf_ui.js: 시대 고증/시간 초월 줄, 편성 시대 필터(tfLoFilter), 시대 탑 지급, 장 카드 그림, 타이틀 그림, 시험 고리 window.__tf
- src/style_tf.css

## 엔진에 넣은 고리
- logic.js: 적 체력 x g.tfHp, 별 상한(시간 초월 2), 종탑류 판정 tfBellK(토템도 종탑처럼)
- ui.js: 저장 키, towersFor, startBattle의 tfApplyMode, showResult의 tfOnResult
- chapters.js: 판 창 모드 줄과 힌트, 장 지도 들어갈 때 tfGrantEra, 제목
- loadout.js: loUsable(mi)가 tfLoFilter를 거침
- gacha.js: 시작 탑 sling, spear
- audio2.js sn2Song, ui_art2.js uiChMap(원시 장식), uiChCard와 uiTitleArt2는 tf_ui.js로 교체(옛것은 Old 이름)
- render.js: 탄 그리기 TF_PJ 고리, 쟁반 아래 고정(v2.3)

## 시험
- node tools/build.js, node tools/checkmaps.js, node tools/sim.js c1 normal 1 0 all towers=sling,spear,bonfire,totem fuse=0
- python3 tools/touchflow.py 360x640 (40/40), python3 tools/tfshot.py 360x740, python3 tools/tf_sheet.py enemies|towers 키들 크기

## v1.0 배포판 (2026-11-14)
- 처음 언어는 한국어(i18n.js i18nDetect, 새 시대 문구가 한국어뿐). 상점 사탕 스킨 숨김(style_tf.css, meta.js metaFixSave가 기본 모양으로)
- 귀염판 분홍, 라일락 → 양피지, 청동, 붉은 쇠(style_tf.css 끝 v1.0 묶음, 아이콘 소환권, 광고 TV, 깃발, 상점 주머니, 도감)
- '성문' 문구를 '시간의 문'으로(결과 창, 규칙, 적 설명, 기술 이름). 시대 고증 첫 승리 보석은 결과 창 줄로(tf_ui.js tfOnResult)
- 물길 판 힌트(tf_ui.js tfModeHtml, 판 격자에 '~'가 있으면). 봇은 물가를 비워 물길 판에서 지지만 tools/humanplay.js로 물가 배치를 흉내 내면 c2s05 보통 별 3
- 시험: node tools/tfsweep.js 1-15 normal era all(8이면 편성 8종), python3 tools/rendersweep.py(105판 실제 화면, 오류 0), tools/pinkscan.py(남은 분홍 찾기), tools/relshot.py 360x740 [장](주요 화면 캡처)

## v1.2 (2026-11-14)
- 적 원화 14종(제미나이, 앞/뒤/옆 세 모습): caveman, mammothKing, tr_landship, eg_pharaoh, eg_spear, ro_tyrant, ro_legion, tk_general, tk_spear, nr_giant, nr_raider, ca_giant, ca_foot, sa_kraken
  - 넣기: python3 tools/sprite_in.py 그림 키 [mo=walk|heavy|drive|crawl|fly] [h=몸높이] → src/sprites/, src/tf_sprites.js. 검수 tools/sprcheck.py 키, tools/sprshot.py 키 판번호
  - 걸음: 우두머리 heavy(ca_giant h1.0, nr_giant h1.05, tk_general h1.1), 전차, 전함 drive(tr_landship h0.85), 크라켄 crawl(h1.0), 나머지 walk(h1.2)
  - sprite_in: 무기, 촉수가 옆 모습까지 뻗어도 조각별로 나눔(split_masks), 몸에 닿은 반짝이도 색으로 지움(kill_sparkle)
- 난이도(중반 이후, tf_data.js TF_LATE, tfLateQ): 3장부터 10장까지 세지고, 판 안에서는 앞 30% 웨이브는 그대로, 85% 이후 전부
  - 같은 체력 총량을 최대 33% 적은 마릿수에 몰음(한 마리 체력 최대 약 1.6배, 총량 +8%). 떼, 하늘 잔챙이(체력 160 이하)는 더 크게(마릿수 -46%, 총량 +23%)
  - 무리 간격 최대 1.55배, 떼 무리는 4마리, 섞어 웨이브에 땅 중장갑, 특수 적 끼움, 떼 웨이브 일부를 중장갑 웨이브로. 금화 총량은 그대로(한 마리 몫을 올림)
  - 점검: node tools/balprof.js 1-15 normal strong (한방=90% 이상에서 한 번에 죽음, 몰살=0.25초에 4마리 이상). 값 바꿔 보기: sim.js tfl=cut:0.3,tot:0.1 (from:99는 끔)
  - 결과(앞서가는 선수 봇): 승 94→92/105, 몰살 8~13장 15~27% → 5~14%, 한방 8~15장 8~32% → 2~24%
- 남은 분홍 정리(보스 막대, 전투 시작 버튼 깜빡임, 적 줄 우두머리 칸 등 style_tf.css v1.2 묶음)

## v1.9.6 타격감과 소리 (2026-12-04)
- src/tf_feel.js: SFX_DEF 덮어쓰기(bow, bowS, thunk, hit, pok, hitBig, crit, kill, dieBig, pop + 새 tfFall, tfFallB), FX_EV.hit/crit/shoot(돌팔매, 투창 맞음: 흰 충격, 날아온 방향 파편 tfChips, 불티 tfSparks)
- render.js killFx: 위에서 본 적이 아니면 poof 대신 ko 입자(맞은 반대쪽으로 날아가 돌고 떨어져 한 번 튐, 누워 사라짐). 방향은 logic.js kill 사건의 kx, ky(쓰러뜨린 탑 자리)
- tf_art_tower.js tfManParts: 연사 중 다음 발 0.22초 전 뒤로 젖힘(t.cd), 던질 때 앞으로 뻗었다 돌아옴, 쉴 때 숨쉬기

## v1.26.0 탈것 바퀴가 굴러감 (2026-12-04)
- 팀장 요청: 바퀴가 굴러가는 것처럼. tf_wheel.js: 옆모습 그림 한 장(drive) 탈것 24종의 바퀴 축 둘레를 원으로 오려 프레임마다 돌려 그림(tfSprBake 감쌈). 프레임은 간 거리로 넘어가 미끄러지지 않음
- 바퀴 자리 TF_WHEELS는 원 찾기(scikit-image 허프 변환)로 후보를 뽑고 눈으로 골랐음. 호버, 배, 마름모 궤도 탈것은 그대로
- 걷는 적은 v1.9 걷기 프레임(tf_walk.js) 그대로. 시험: window.__tfWh

## v1.25.0 병영 병사를 시대에 맞게 (2026-12-04)
- 제미나이 그림 art_raw/soldiers.jpg(4x2, 파란 목도리 = 아군 표시) → tools/tf_ultart.py GRID → so_rome, east, norse, knight, marine, joseon, ww, future(높이 150px, 합 약 56KB)
- tf_soldier.js: UNIT_DRAW.soldier를 감쌈. 장으로 시대 고름(TF_SO_ERA: 1~3 로마, 4 동아시아, 5 북방, 6 기사, 7 해병, 8 조선, 9~12 근대 보병, 13~15 미래). 걸을 때 통통 기우뚱, 서서 숨쉬기, 칠 때 내지르기와 칼 궤적(총 든 시대는 총구 불), 갈래 단계는 발밑 기운
- 시험: window.__tfSo

## v1.24.1 매머드 떼 그림, 탑 테두리 (2026-12-04)
- 팀장: 코드로 그린 매머드가 엉성함 → 제미나이 그림 art_raw/ult_push.jpg(매머드 달리기 두 자세, 눈덩이, 얼음 바위) → tools/tf_ultart.py → tf_ultart_data.js(약 52KB). tf_ult2.js runner가 두 자세를 번갈아 그리고 바위는 굴림
- 팀장: 검은 테두리가 굵어 탑이 뭉개 보임 → art_tower3.js TF_TWOL 얇게(최소 0.9px)와 탑 색을 어둡게 섞은 테두리. 비교 시험 window.__twol(min, k, tint)

## v1.24.0 필살기 연출 (2026-12-04)
- 팀장 요청: 필살기를 눌러도 화면색만 살짝 바뀜. 제미나이와 합의한 방향(멈춤과 컷인, 시대별 네 갈래, 큰 숫자, 소리 겹침)
- tf_ult2.js: FX_EV.ult를 감쌈. 0.3초 멈춤(RD.hitStop) + 0.95초 컷인(실제 시간: 어두워짐, 사선 띠와 속도선, 시대 대표 탑 6단계 그림 TF_ULT_REP, 이름 쾅, 빠질 때 번쩍). 원래 이름 띠는 뺌
- 갈래: rain 길 위 꾸밈 탄 46발(약한 기기 20) + 붉은 경고 원 + 그을음 / push 매머드 떼(눈사태는 바위) 화면 가로지름 + 땅울림 / smite 조준경, 번개 사슬, 충격파, 번쩍 / burn 하늘의 태양과 길 따라 불길 / freeze 화면 가장자리 얼음 결정, 깨지는 소리 / sand 모래 소용돌이와 모래알
- 큰 피해 숫자: 표적마다 실제 몫(TF_ULT_FR, 우두머리 1/4). 겹치는 표적은 건너뛰고 최대 10개
- 새 효과음 ultCut, ultShatter(합성). tf_sfx2.js HEAVY에 ultCut(음악 잠깐 낮춤)
- 시간 기술(sk2)은 0.1초 멈춤과 짧은 번쩍만
- 시험: window.__tfUlt2

## v1.23.0 탑이 작은 칸에서도 달라 보이게 (2026-12-04)
- 팀장 요청: 탑이 작아서 비슷해 보임. 제미나이와 합의한 방향(크기, 선명도, 선 굵기)을 그림 파일 없이 코드로
- tf_twread.js: towerSpr를 감싸 크기 등급(TF_TW_TIER 1.05 가벼운 탑, 1.15 보통, 1.28 공성 탑)으로 더 크게 굽고 info.k를 같이 키움(무기, 탄 자리 그대로 맞음). 아이콘(towerIcon)은 등급 없이
- 굽은 그림마다 한 번 색 보정(강조색 채도 +22%, 대비 +8%, 무채색은 거의 그대로)과 날 세우기(작은 칸 0.55, 큰 칸 0.35). 시대 탑은 발밑 짙은 접지 그림자 한 겹
- art_tower3.js t3Make 실루엣 테두리 최소 1.7px(전에는 1.2px)
- 쏠 때 반동: 시대 탑도 KICK에 무게별 세기(TF_TW_KICK). 큰 탑(TF_TW_FLASH)은 포구 자리에서 0.12초 번쩍
- tf_side.js tfsInfo: PC 옆판에 탑 큰 초상(150px, 낮은 화면 110px). 상점에 손을 올린 탑, 아니면 맵에서 고른 탑을 그 단계 모습으로
- 시험 손잡이 window.__tfTwr.set(false)로 전후 비교

## v1.22.0 제미나이 전투곡 (2026-12-04)
- 원본: art_raw/bgm/<키>.mp3(제미나이 앱 음악 생성, 팀장이 받아 올림). 키: anc(1~3장) east(4, 8장) euro(5~7장) war(9~12장) future(13~15장) boss(모든 우두머리)
- tools/tf_bgm.py: 앞 0.3초 버림, 56초로 자르고 끝 2초를 처음과 겹쳐 이음매 없는 반복, 소리 크기 맞춤, Opus 24kbps webm → tf_bgm_data.js(약 1.47MB). BGM_MAXS, BGM_BR로 바꿀 수 있음
- tf_bgm.js: MUSIC.prepare, MUSIC.play 앞에서 battle_<mood>, boss_<mood> 주소를 실제 곡 Blob 주소로 채움. Opus를 못 트는 브라우저는 원래 합성곡. 지도 곡은 합성음 그대로
- 용량: 곡을 넣으려고 tools/tf_art.py 적, 탑, 우두머리 그림 품질을 6 낮춤(TFART_QD, 84→78). 지인판 19.67MB, 포털판 19.63MB
- 새 곡 만들 때: 제미나이 앱에 "가사 없는 연주곡, 1분, ~ 분위기의 타워 디펜스 전투 음악, 끝이 처음으로 이어지게" 식으로 부탁

## v1.21.0 효과음 마감 (2026-12-04)
- tf_sfx2.js(소리 파일 없음). SFX.play를 같은 규칙으로 다시 쓰고 세 가지를 더함: 좌우(render.js rdEvents가 사건 가로 위치를 SFX.px에), 큰 소리(HEAVY 표) 밑 낮은 쿵, 큰 소리 때 음악 0.45초 낮춤
- SFX_BUS 뒤에 낮은 소리 +2.5dB, 높은 소리 +1.5dB, 짧은 방 울림 14%
- 시험 손잡이 window.__tfSfx.n(): [낸 소리 수, 좌우로 나눈 수]

## v1.20.0 오늘의 도전 (2026-12-04)
- tf_daily.js. 난이도 키 'daily'(DIFFS.daily: 생명 15, 웨이브 +2). 이긴 판(시대 마지막 판 빼고, 가장 앞선 세 시대 우선) 가운데 날짜로 하나, 성질은 tf_chal.js TF_CHAL_AFX에서 하나(1~2장은 갑옷, 재생, 빠름, 분열만, 3장부터 마법 막음, 4장부터 은신)
- 그날 고른 판과 성질은 SAVE.tfDaily에 적어 둠. 보상: 그날 첫 승리 보석 +20, 연속 3일마다 +20. 하루 건너뛰면 연속 1부터
- tf_chal.js 성질 적용을 tfChalOn(g), tfChalKeyG(g)로 바꿔 두 난이도가 같이 씀
- 입구: 챕터 고르기 맨 위 카드, 그 판 창의 '오늘의 도전' 줄. 시험 손잡이 window.__tfDaily

## v1.19.0 자석 레일포 (2026-12-04)
- 14장 새 탑 railgun(tf_eras.js, 노포 방식 복제). 1~3단계 피해 90/140/200, 꿰뚫기 6~10, 갑옷 무시 50%, 공중도 맞힘
- 갈래 A 가우스 포: 큰 한 발(최대 1150), 꿰뚫기 30, 우두머리 피해 x1.6. 갈래 B 쌍열 레일: 빠른 연사(초당 1.8발)
- 그림: art_raw/towers_10.jpg(윗줄 3칸만, 폭 200px) → TF_ART tw_railgun0~2. 코드 틀은 tf_art_tower2.js tfReg2('railgun'), 빛 자리는 tf_v18.js TF_TWX
- 탄: tf_wpn.js TF_PJ.railgun(하늘빛 빛줄, 흰 심지, 고리). 타격 신호 tf_punch.js SIG.railgun. 14장을 이미 지난 사람에게 시작 때 지급(tf_newtw.js)
- 시험: 105판 오류 0, 봇 14~15장 14/14 승(레일포를 자주 고름)

## v1.18.0 갈림길 맵 (2026-12-04)
- tools/tf_chap.js FORK: FR 고리(입구 하나에서 좌우로 갈렸다 성문 앞에서 다시 만남), FS 지름길(곧은 길 + 굽이치는 긴 길). FORK_CH로 4, 9, 14장(FR)과 6, 12장(FS)의 3판을 바꿈(di++로 7판 두 갈래 모양 차례는 그대로). tf_stage.js keys에 'fork'
- 다시 만들기: 저장소 밖 임시 폴더에 src/*.js를 이어 두고 tools를 복사한 뒤 src/src를 만들어 node tools/tf_stage.js N, 3판 줄만 바뀌었는지 확인하고 복사
- tf_sky.js: 갈림길 판 시작 6.5초 뒤 안내 한 번. 봇(보통) 5판 결과는 전과 같음(6장 3판은 원래 패)

## v1.17.1 용량 (2026-12-04)
- tools/build.js: i18n_data, i18n_v13_ui, i18n_v13_maps, i18n_v20의 사전 줄에서 한국어, 영어 칸만 남김(원본 파일은 13개 언어 그대로). 지인판 19.99M → 18.83M 바이트

## v1.17.0 탑 짝 효과 (2026-12-04)
- src/tf_syn.js: tfSynTags(1단계 능력치 기준 계열 chill, fire, bolt, heavy, pierce, rapid + 지금 불, 번개 속성). 다른 종류 두 탑이 TF_SYN_R(2.3칸) 안이면 TF_SYN 짝이 받는 쪽 t.st.syn에 켜짐
- 산산조각(느림 + 범위: 느린 적 +30%), 과부하(불 + 번개: 타는 적 +35%), 전도(느림 + 번개: 15% 0.4초 기절), 집중 사격(연사 + 꿰뚫기: 표식 12%), 불화살(불 + 연사: 맞힌 피해 15% 화상)
- refreshStats와 hurt 감싸기, rtGround에 짝 색 점선 빛줄, 'syn' 사건 알림(판마다 짝 하나에 한 번), uibFuseHtml 감싸 탑 창에 켜진 짝과 어울리는 짝 안내
- 봇 보통 시대 고증 94/105(전 92~94). 지인판 19.99M 바이트: 다음 그림은 크기를 먼저 줄여야 함

## v1.16.0 시간대와 날씨 (2026-12-04)
- src/tf_sky.js(그림만, 전투 규칙 그대로): tfSkyOf(M) 판 번호로 시간대(2 새벽, 5와 7 노을, 나머지 낮), 테마로 날씨 종류(TF_SKY_WX: 눈, 모래, 화산재, 비, 안개), 3, 6, 7번 판에서 세기 1, 2, 3(비 3은 폭풍과 번개). 밤, 안개, 정전 규칙 판과 1장 1~3판은 건드리지 않음
- rdPrepare 감싸 새로 구운 RD.bg에 한 번 곱하기 색 보정(어두운 테마는 시간대 빼고), rtGround 감싸 노을에 탑 발밑 불빛, ruRuleOver 감싸 날씨 입자(적 위, 체력 막대 아래). lowFx면 입자 45%
- 시험: window.__tfSky.cur()

## v1.15.0 새 탑 둘: 불씨 화로, 모래시계 (2026-12-04)
- tf_eras.js C(): brazier(2장, 종탑 본보기, bellLike. ember 맞힌 피해 비율 초당 화상, 갈래 A 불씨 강화, B auraDps), hourglass(6장, 서리탑 본보기. rw초마다 rwD칸 되감기, B rwStop 멈춤). TF_ERA_TOWERS 2, 6장에 더함
- src/tf_newtw.js(tf_chal.js 뒤): refreshStats 감싸 화로 범위 탑에 st.emberB, hurt 감싸 불씨 화상, stepGame 감싸 되감기(땅 적만, 한 적 3번, 우두머리 2번 30%), 지난 시대 사람에게도 startBattle 때 지급, FX 'rewind'(거꾸로 도는 시계 고리, 금빛 잔상 줄)와 'ember'
- 그림: art_raw/towers_9.jpg(제미나이) → tools/tf_art.py TW_SMALL 폭 200, 품질 70(지인판 20MB 턱밑). 절차 그림 tfReg2('brazier'|'hourglass'), TF_TWX 빛 자리. tf_punch SIG와 모래시계 고리 색, TFP.draw 공개
- 봇(보통, 시대 고증): 2장 7/7, 6장 4/7(전과 같음)

## v1.14.0 우두머리 패턴 (2026-12-04)
- src/tf_boss.js(tf_eras.js 바로 뒤): 1~7, 9~13, 15장 우두머리의 acts, phase, desc를 다시 씀. 부하는 그 시대 적(TF_ROSTER)으로, 9, 10, 13장 전차와 11, 15장 요새를 서로 다른 패턴으로 나눔. E.tfBoss 표시
- tf_alias.js: tfBoss인데 본보기에 능력 고리가 없던 우두머리(매머드 왕, 폭군 황제, 강철 거인 기사 등)에 EN_AB.pumpking 고리를 이어 줌(전에는 acts가 있어도 안 돌았음)
- 구간이 바뀌면(phase 사건) 이름 띠와 '분노! 패턴이 바뀝니다', 마지막 구간은 '마지막 발악'. FX_EV 감싸기는 setTimeout 0으로 모든 파일이 읽힌 뒤에
- 봇 결과(SWEEP_ID='s07$' 보통)는 전과 같음 12/15(6, 8, 11장 패는 원래부터)

## v1.13.0 시대 도전, 타격 효과 정리 (2026-12-04)
- src/tf_chal.js: DIFFS.chal(시대 도전, 생명 15, 웨이브 +3). 시대 마지막 판 창의 별 안내 줄(.recs) 자리에 도전 줄과 '도전' 단추(그 판 보통 승리 후 열림). rec.chal에 별, 장 별 합계와 관문에는 안 셈. 첫 승리 보석 +15(SAVE.tfChal)
- TF_CHAL 장 → 성질(armor 갑옷 55%, regen 1초 3.5% 회복(불, 독 중 멈춤), mres 마법 60% 막음, stealth 셋 중 하나 은신, swift 35% 빠름, split 쓰러지면 25% 체력 둘). TF_CHAL_HP 장별 체력 배율은 봇으로 맞춤
- 봇 기준(SWEEP_ID='s07$' node tools/tfsweep.js 1-15 chal era 8): 일반 편성 약 9/15. 1장은 일반 편성 생명 4로 승, 불과 마법만 편성하면 별 3. 13장은 일반 편성 패, 상성 편성 별 2
- fdload.js에 tf_chal.js, tfsweep.js에 SWEEP_ID(판 id 정규식) 추가
- tf_punch.js smack: 납작한 노란 만화 별(jag) 대신 탑 색 빛 번짐, 얇은 고리, 짧은 불티 줄(팀장 12/4 "노란색이 촌스럽다")

## v1.12.0 적 특성 표시 (2026-12-04)
- src/tf_trait.js: TF_TRAIT 10가지(stealth, armor, mres, front, heal, split, aa, fire, jam, rush)를 적 자료(armor, mres, frontGuard, heal, split, carry, aaOnly, fireImm, acts 등)에서 읽어 tfTraits(k)로 모음
- ruBars를 감싸 체력 막대 왼쪽에 특성 표(최대 2개). 숨은 적은 드러났을 때만. tf_side.js 다음 웨이브 목록에 tfTraitHtml, enemyCard를 감싸 '새로운 적' 카드에 특성과 공략 한 줄, FX_EV.leak을 감싸 특성 있는 적이 성에 닿으면 그 공략을 한 판에 한 번 토스트로
- 계획 문서의 '상성 적' 중 은신, 갑옷, 분열, 방해, 돌진은 이미 적 능력으로 있었음. 모자란 것은 눈에 보이는 표시였음

## v1.11.0 시대 필살기 (2026-12-04)
- src/tf_ult.js: TF_ULT(장 1~15 → 이름, 종류 k: push, burn, smite, rain, freeze, sand). 적을 쓰러뜨리면 g.ultC +1(보스 +8), TF_ULT_NEED 30에 차면 R키나 넷째 단추 #sk_ult로 tfCastUlt. 피해는 최대 체력 비율(보스 4분의 1), g.ultQ로 시간차 적용. 화면은 UL 목록(dim, banner, fall, beam, bolt, sweep, tint)
- 단추가 한 줄에 안 들어가면 fit()이 body에 skT1(작게), ultUp(필살기 단추를 판 오른쪽 아래로 띄움), skT2(더 작게)를 차례로 붙임. 가로 모바일에서 시작 단추가 잘리던 것도 같이 고침
- 봇은 필살기를 쓰지 않으므로 스윕 결과는 그대로

## v1.10.4 화면 톤 (2026-12-04)
- tf_punch.js 끝: 기본 탄 꾸밈일 때 FX_CANDY, FX_RAIN을 따뜻한 색으로 바꾸고 fxCandies는 돌 파편, fxHearts는 반짝이로. rdPrepare 때 다시 맞춤. FX_EV.tracer에 탑 색 빛줄(line)
- 정리 문서(블룬스 수준 격차, 제미나이 의견, 고칠 순서): https://claude.ai/artifact/F8UtA84N8fbvVP9z8Y3dWU

## v1.10.3 공격 임팩트 (2026-12-04)
- src/tf_punch.js: SIG(탑 → 색 c, 맞음 모양 h: smack, pierce, slam, boom, sun, zap, ice). 자체 그림 목록 PU를 drawParts 뒤에 그림(window.__pu로 확인). FX_EV hit, crit, shoot, muzzle, boom(사탕 폭죽 대신, true 반환), orbHit, zap, chain, pulse, impact, blast를 이어 부름
- logic.js boom, orbHit 사건에 tw를 넣음. tf_wpn.js 탄 크기 PJK 1.5배(날아가는 높이는 그대로)

## v1.10.2 시대 지형물 (2026-12-04)
- art_raw/landmarks_1~4.jpg: 제미나이가 자홍 배경 4x2로 그린 지형물(장마다 둘). tools/tf_lm.py가 잘라 src/tf_lm_data.js(TF_LM, WebP, 약 430KB)를 만듦. LMDBG=1이면 /tmp에 PNG 미리보기
- src/tf_lm.js: rdPrepare를 감싸 2x2 장애물 'C'(보물 아님)의 그림을 lm<장><a|b>로 바꿈(홀수 판 a, 짝수 판 b). 그림이 아직 안 읽혔으면 RD.bgKey를 지워 다음 틀에 다시 그림
- tools/tf_chap.js는 모든 판 feat 앞에 mound를 넣음. tools/tf_stage.js는 'C' 하나마다 흩어진 바위 1, 장애물 3을 줄여 건설 칸 수를 맞춤

## v1.10.0 지형 (2026-12-04)
- tools/tf_stage.js: S.ter([글자, c0, r0, c1, r1], 'W' 물(S.hot이면 용암), 'T' 숲)와 S.feat(lake, ponds, river, lava, pits, cliff, grove, mound, 길에서 2칸 이상 떨어진 빈 땅에 자동)
- tools/tf_chap.js SIG 8가지(lake, canyon, river, crater, isle, forest, twin, falls)를 물길 없는 2, 4, 6판에, FEATS 조합을 나머지 판에. 물 위를 지나는 길은 둑길, 강은 그림에서 다리로 그려짐
- ui.js 첫 탑 안내 칸은 땅(kind 'g')에서만 고름

## v1.9.9 무기 표정 (2026-12-04)
- src/tf_wpn.js: TF_PJ.sling, TF_PJ.spear를 덮어씀, FX_EV.hit, FX_EV.shoot, TW_OVER는 앞 것을 이어 부름
- 모닥불(cone)은 쏠 때 사건이 없고 render.js 불길 입자가 t.k === 'flame'에만 붙어 있었음. TW_OVER에서 t.fireT > 0일 때 불길, 부채꼴 열기, 소리를 냄(시간 누적이라 주사율과 무관)
- 다른 시대 탑도 같은 방식으로 TF_PJ와 FX_EV에 붙이면 됨

## v1.9.8 맵 모양 (2026-12-04)
- tools/tf_chap.js SINGLE A~K, DOUBLE P1~P6, WATER W1~W4. 장마다 si, di 카운터로 같은 모양을 피함. 1장은 tools/tf_st1.js에서 직접(1-4 J, 1-6 H, 1-7 P4)
- 1-1~1-3의 웨이브 수, hpMul(v1.9.4 조정)은 stages_t1.js에만 있던 것을 tf_st1.js로 옮김. 스테이지를 다시 만들어도 유지

## v1.9.7 공방 단계 (2026-12-04)
- tf_skills.js TF_RES_UP(단계 수, 단계별 별, up), TF_RES_KIND(공격 종류 묶음, kd 피해, kr 사거리), TF_RES_EFF(화면 글). logic.js resRank, resFxAt, resCost. 저장 SAVE.res[id]: 옛 1 = 1단계, 그 뒤 단계 숫자
