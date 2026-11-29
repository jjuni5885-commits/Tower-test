# BOOMARC 그림 규칙과 제미나이 프롬프트

## 그림 규칙(아트 바이블)
- 손그림 카툰. 잉크 외곽선 #1A1423(두껍게), 셀 셰이딩 2~3단, 빛은 왼쪽 위(림 라이트), 채도 높게
- 글자 금지: 배경, 키아트, 스프라이트 어디에도 글자, 숫자, 간판, 로고를 넣지 않는다(포털 영어 화면 규칙). 제목 로고는 게임이 그린다
- 배경: 16:9, 아래 1/4은 단순하고 어둡게(지형이 위에 올라감). 글자 없는 그림만 좌우 뒤집어 이어 붙인다
- 스프라이트: 단색 크로마 배경. 기본 #00FF00, 초록 그림이 섞이면 #FF00FF(탱크 시트는 초록 탱크가 있어 자홍). 그림자, 바닥 없음
- 탱크는 포신 없이 그린다(게임이 포신을 따로 돌림). 포탑 옆에 둥근 구멍
- PEGI 12: 피, 잔혹 표현 없음. 만화풍 폭발만
- 유명 게임, 캐릭터를 닮게 하지 않는다

## 처리 순서
1. 제미나이 원본을 `assets/raw/`에 둔다. 이름 규칙: `bg_<맵키>.jpg|png`, `title.jpg`, `sheet_tanks.png`(4열 2줄), `spr_<이름>.png`(초록 키) 또는 `spr_<이름>_m.png`(자홍 키)
2. `npm run assets:process` → `public/art/`에 게임용 파일과 `manifest.json`(배경, 타이틀, 스프라이트 크기와 피벗)
   - 배경과 타이틀: 1600폭 JPG
   - 시트와 스프라이트: 테두리부터 번지는 크로마키 제거(안쪽 비슷한 색은 남김), 가장자리 색 번짐 억제, 떨어진 잡티 제거, 여백 자르기, 탱크는 오른쪽을 보게 좌우 뒤집기
3. 게임은 `src/core/assets.ts`(AssetManager)가 manifest를 읽어 쓰고, 그림이 없으면 벡터 그림(`src/render/tankArt.ts`, 산맥 실루엣)으로 그린다
4. 포신 구멍 위치는 `src/render/tankArt.ts`의 `SPR` 표(그림 속 픽셀)에 적는다. 탱크 그림을 바꾸면 이 값을 다시 맞춘다

## 브라우저에서 받는 법(이 저장소에서 쓴 방법)
제미나이 그림은 1376x768. 페이지 안에 688x384 캔버스를 띄워 4칸으로 나눠 찍고 `tools/grab.sh <이름>`으로 붙인다.
같은 밀리초에 저장된 칸은 순서가 섞일 수 있어 `tools/fixorder.py`가 이음매로 순서를 다시 맞추고, `tools/cleanmarks.py`가 제미나이 반짝이 표식과 마우스 화살표를 지운다.

## 쓴 프롬프트
공통 꼬리: `Style: high-end hand-drawn cartoon game art, thick dark ink outlines (#1A1423), cel shading with 2-3 tones, soft top-left rim light, rich saturated colors, crisp clean shapes. Keep the bottom quarter simpler and darker so foreground terrain reads on top. Absolutely no text, letters, logos, UI, characters or watermarks.`

| 파일 | 프롬프트 앞부분 |
|---|---|
| bg_sky | far background art for a 2D side-view cartoon tank game, map "Sky Islands". Floating grassy islands with waterfalls above a sea of clouds at golden hour |
| bg_magma | ... map "Magma Canyon". Volcanic canyon, glowing lava rivers, a distant smoking volcano |
| bg_glacier | ... map "Glacier Base". Huge ice cliffs, snowy peaks, a faint aurora |
| bg_neon | ... map "Neon Nights". Cyberpunk skyline at night with a big pink moon ... IMPORTANT: absolutely no signs, no billboards, no text, no letters, no glyphs |
| bg_desert | ... map "Sunset Ruins". Desert at sunset with broken stone pillars and arches |
| bg_jungle | ... map "Toxic Jungle". Giant twisted trees, glowing green swamp, god rays |
| bg_orbit | ... map "Orbital Station". Deep space, ringed gas planet, nebula, chunky sci-fi station modules |
| bg_citadel | ... map "Sky Citadel". Sunset sky over a giant ruined floating stone fortress, banners without any letters or symbols |
| title | key art: two chunky cute cartoon tanks with big expressive eyes face each other across a destructible floating island battlefield ... leave the upper-center third fairly clear for a title logo. No blood |
| sheet_tanks | sprite sheet on a perfectly flat pure magenta background (#FF00FF). 8 original cute chunky cartoon tanks, 4 columns x 2 rows, exact side view, WITHOUT any cannon barrel, rounded turret with a small round socket, big expressive eyes. Row 1: red-orange riveted heavy / blue with missile pod / purple flame tanks / teal electric coils. Row 2: yellow mining drill nose / icy white-blue frost crystals / lime-green springs / dark navy stealth visor |

| sheet_bosses | same magenta sheet, 6 cute-but-menacing giant boss war machines, 3x2, no cannon barrels: red mechanical crab / dragon tank with furnace mouth / walrus tank with tusks and mustache / electric tower robot with tesla coils / golden scarab beetle / dark fortress tank with battlements and red core |
| sheet_tex | texture sheet of 8 square ground material swatches, 4x2, flat front-facing cross-sections that tile (soil, basalt with lava cracks, glacier ice, concrete and metal plates, sandstone strata, swamp mud with roots, asteroid rock, castle bricks) |

## 다음에 그릴 것(미완)
- 포탄, 아이템, 카드 아이콘 그림(지금은 벡터)
- 보급 상자, 포탑(지금은 벡터)
