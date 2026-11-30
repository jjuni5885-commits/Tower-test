# 타임플렉스 제미나이 그림 원본 (v1.8)

여기 있는 jpg가 그림 원본이다. 게임에 들어가는 자료는 `src/tools/tf_art.py`가 이 폴더를 읽어 `src/tf_art18_data.js`(WebP data URL)로 만든다. 그림을 바꾸면 tf_art.py → build.js 순서로 다시 돌린다.

```
cd timeflex/src
python3 tools/tf_art.py      # art_raw → tf_art18_data.js (확인용 PNG는 /tmp/tex_*.png, /tmp/boss_*.png)
node tools/build.js          # 지인 판
```

## 파일

| 파일 | 크기 | 쓰는 곳 |
|---|---|---|
| ground_1~5.jpg | 1024x1024, 2x2 칸 | 바닥 질감 20종(meadow, forest, canyon, snow / ash, sand, nile, arena / bamboo, tundra, farm, beach / yard, mud, jungle, hardpan / concrete, moon, dock, marble). 테마와 짝은 `tf_v18.js` TF_GT |
| side_1~15.jpg | 1075x600 | 장 풍경: PC 가로 화면 양옆 배경, 장 고르기 카드 |
| bosses_1~3.jpg | 1376x768, 마젠타 배경 | 우두머리 그림. 칸 순서와 적 키는 tf_art.py BOSS_SHEETS |
| pedestals.jpg | 1376x768, 마젠타 배경 3x2 | 탑 받침 6종(돌, 사암, 대리석 / 통나무, 강철, 미래 금속) → ped_*. 시대, 단계와 짝은 tf_v18.js tfPedOf |
| title.jpg | 768x1376 | 타이틀 화면 그림(위쪽은 제목 자리). 시계 숫자 "12"와 표식은 tf_art.py가 덮음. 세로 표지(800x1200)에도 씀 |
| cover_wide.jpg | 1376x768 | 가로 표지(1920x1080, 800x800)와 PC 타이틀 양옆(side_0). 표지는 `portal/tools/cover18.py <제목 PNG>` |

제미나이 화면에서 큰 그림을 바로 받을 수 없어서, 브라우저에서 원본 크기 그대로 800x600 조각으로 나눠 찍고 `src/tools/gm_grab.py`로 이어 붙였다.

## 그림 규칙 (아트 바이블)

- 화풍: 손으로 그린 고급 카툰 게임 그림, 굵은 어두운 먹선, 2~3단 셀 음영, 왼쪽 위 빛, 채도 높고 깔끔한 모양
- 바닥 질감: 위에서 똑바로 내려다본 평면, 낮은 대비, 고르게 퍼진 잔무늬(타일로 이어 붙임), 큰 물체, 길, 물, 그림자 없음
- 장 풍경: 16:9 가로 풍경, 가운데는 게임 기둥에 가려지므로 양쪽에 볼거리
- 우두머리: 마젠타(#FF00FF) 단색 배경, 옆모습, 오른쪽을 봄, 땅과 그림자 없음, 캐릭터에 마젠타와 분홍 금지, 피 금지
- 공통 금지: 글자, 숫자, 로고, 국기와 실제 국가 표장, 워터마크. 유명 게임이나 캐릭터를 닮게 하지 않음
- 게임 안 외곽선 색은 `tf_v18.js` TF_OL(#22182a) 하나. 탑 외곽선 굵기는 art_tower3.js olr

## 처리 (tf_art.py)

- 제미나이 반짝이 표시를 지움(정사각 0.883W, 0.883H / 16:9 0.918W, 0.847H)
- 바닥: 칸을 잘라 512px, 반쯤 밀어 겹친 복사본과 섞어 이음매 없앰, 질감별 색 보정(ADJ)
- 장 풍경: 원본 크기 WebP. 국기, 잔글씨 같은 곳은 SIDE_PATCH로 덮음
- 우두머리: 마젠타를 빼고(가장자리 번짐 정리, 몸 사이 구멍 포함) 높이 320px WebP. 왼쪽을 보고 나온 그림은 BOSS_FLIP

## 프롬프트 틀

바닥 질감(정사각, 2x2):
> Generate an image: a texture sheet for a cute top-down 2D tower defense game. A 2x2 grid of four square ground textures seen straight from above (orthographic top-down, no perspective, no horizon, no sky). Each texture fills its quarter edge to edge and is separated from the others by thin pure white gutters. Top-left: ... Style: high-end hand-painted cartoon game art, soft painterly brushwork, gentle cel shading, rich but slightly muted colors, LOW contrast and even lighting so towers and enemies placed on top stay readable, evenly distributed detail that can tile, no large objects, no trees, no rocks bigger than a pebble, no paths, no water, no shadows of objects. Absolutely no text, letters, logos, UI, characters or watermarks. Square 1:1 image.

우두머리(16:9, 3x2 또는 2x2):
> Generate a wide 16:9 image: a sprite sheet on a perfectly flat, pure magenta background (#FF00FF) with 6 original boss characters for a cute time-travel tower defense game, arranged in a 3 x 2 grid with plenty of empty magenta space around each one; no character touches another or the image edge. Every boss is drawn in side view facing RIGHT, full body, with no ground, no shadow and no base. Cute but menacing chunky proportions, big expressive angry cartoon eyes (vehicles have the eyes on their front armor like a cartoon face). Top row, left to right: (1) ... Style: high-end hand-drawn cartoon game art, thick dark ink outlines, cel shading with 2-3 tones, soft top-left rim light, rich saturated colors, crisp clean shapes, toy-like. No blood. Do not use magenta, purple or hot pink on the characters. Absolutely no text, letters, numbers, national insignia, stars, logos or watermarks.

장 풍경(16:9): 그 시대의 넓은 풍경, 같은 화풍, 시간 균열의 푸른 빛 한두 곳, 글자와 국기 없음.

## v1.8.1 일반 적과 1장 탑 (2026-11-30)

- enemies_<장>.jpg: 장마다 일반 적 8~10종(5x2 또는 4x2). tf_art.py EN_SHEETS 순서대로 이름(줄마다 가로 빈틈으로 나눔, 붙어 있으면 빈틈 기준을 줄여 다시 나눔). 높이 220px WebP → en_<적 키>. 왼쪽을 보고 나온 시트는 EN_FLIP
- towers_1a.jpg, towers_1b.jpg: 1장 탑 본체(사람 없음) 1단계, 갈래 A, 갈래 B. tower_<키>.jpg는 한 장 덮어쓰기. crew_1.jpg: 사수 준비, 던짐 자세
- 게임에서는 정지 그림 한 장 + 코드 걸음(walk, heavy, crawl, fly, drive). 무기 조준과 사수 자세만 코드로 바꿈

일반 적(16:9): 우두머리 틀과 같고 "N original enemy characters ... facing RIGHT (heads, noses, gun barrels, fronts and eyes all point toward the right edge of the image)"를 넣음. "kamikaze" 같은 말은 제미나이가 그리다 멈추니 피함

## v1.8.2 (2026-11-30) 2~7장 시대 탑
- towers_2 ~ towers_7.jpg: 시대 탑 14종(전차, 오벨리스크, 스코르피오, 오나거, 병영, 연노, 화차, 룬돌, 겨울 뿔피리, 쇠뇌탑, 투석기, 요새, 갤리온, 박격포) 1단계, 갈래 A, 갈래 B. tower_chariot2.jpg는 쌍두 전차 덮어쓰기
- 제미나이가 무기(쇠뇌, 대포)를 그려 넣으면 코드 무기와 겹치므로 원본 그림에서 그 자리를 자홍(또는 바닥색)으로 지움(towers_3a 스코르피오, towers_3b 연노 3종, towers_6 쌍포 요새). "(1) 이름:" 꼴 프롬프트는 그림 밑에 이름 글자를 써 넣으므로 "no captions or name labels under the items"를 꼭 넣음
- crew_2.jpg(이집트 궁수, 로마 군단병, 삿갓 병사), crew_3.jpg(횃불 병사, 쇠뇌병, 2 x 2). 삿갓 병사 두 번째 자세는 삿갓이 빠져 첫 자세만 씀(crew1)
- 게임: tf_v18.js TF_TWX(탑별 그림 크기 k, 사수 자리 men, 무기 자리 gun/gun2, 빛 glow, 사수 crew). 원래 그리기 함수로 조각과 정보를 얻고 몸체만 그림으로 바꿈. 깃발, 불, 문 빛은 그림에 있으므로 끔
- t2bases.jpg: 9~15장 현대 포탑(개틀링, 대공포, 로켓, 저격, 지대공, 레이저, 테슬라 등) 받침 6종(1, 2, 3단계, 갈래 A, 갈래 B, 6단계). 포탑은 코드 그대로(360도 회전). art_tower2.js t2Spr가 tfT2Base를 부름. "윗면이 37도 위에서 본 납작한 타원(높이 0.6배)"으로 받아야 코드 포탑과 맞음
- towers_8a.jpg(신기전 수레, 장승), towers_8b.jpg(거북선 배, 당산나무): 신기전 발사틀, 거북선 용머리, 장승 눈빛은 코드 조각 그대로. 거북선은 왼쪽을 보게 와서 뒤집음(TW_FLIP). 제미나이가 넣은 일본식 문(도리이)은 원본에서 지움
- 빠른 다시 자르기: TFART_ONLY=towers_8a.jpg,t2bases.jpg python3 tools/tf_art.py (나머지 자료는 그대로, 약 20초)
