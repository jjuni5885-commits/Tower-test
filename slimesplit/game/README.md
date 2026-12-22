# 슬라임 분열 전쟁 (가제, SLIME SPLIT) 원본

- 맞으면 갈라지고 닿으면 합쳐지는 슬라임 퍼즐. 기본은 적 차례 없는 퍼즐 50판 + 오늘의 퍼즐, 덤으로 섬 8개를 건너는 도전 모드(턴제)
- 플레이: https://jjuni5885-commits.github.io/Tower-test/slimesplit/
- 스택: TypeScript + Vite + Canvas2D. 빌드 결과는 한 파일 `slimesplit/index.html` + 배경음 `slimesplit/snd/bgm.mp3`
- 저장 키: localStorage `slimesplit.v1`(바꾸지 않는다). 퍼즐 별은 판 번호에 붙어 있으니 판 순서를 바꾸지 않는다(새 판은 뒤에만 붙인다)
- 기획: 3단계 사업계획서 https://claude.ai/artifact/VxDwJn5BzdKfGM4YiaR5RD

## 명령
```
npm install
npm run typecheck
npm run build       # tsc + vite → ../index.html, public/ → ../ (sw.js, manifest, 아이콘, snd/bgm.mp3)
npm run portal      # 포털(CrazyGames)판 한 파일 → out_portal/index.html (커밋하지 않음)
npm test            # 규칙 단위 시험 + 퍼즐 50판 정답 검증
npm run sim -- 40   # 섬 단계 1~8 x 40판, 봇 4종 비교(도전 모드)
npm run run -- 100  # 섬 8개 런 100번
RULES_JSON='{"actionsPerTurn":3}' npm run sim   # 규칙 수치 바꿔 실험
```

## 폴더
| 경로 | 내용 |
|---|---|
| `src/sim/rules.ts` | 규칙 엔진(결정적, 화면 무관). 맞으면 분열, 닿으면 합체, 연쇄, 적 행동, 퍼즐 한 수(puzzleApply) |
| `src/sim/config.ts` | 규칙 수치 |
| `src/sim/gen.ts`, `src/sim/bot.ts` | 도전 모드 섬 생성(시드 고정), 시뮬 봇 |
| `src/game/levels.ts` | 퍼즐 50판(tools/puzzles.ts가 만듦, 판마다 최소 수와 정답 한 가지) |
| `src/game/daily.ts` | 오늘의 퍼즐 60판(날짜 번호로 돌려 씀) |
| `src/game/run.ts`, `src/game/mutations.ts` | 도전 모드 런 흐름, 변이 |
| `src/ui/battle.ts` | 판 화면: 입력(마우스, 터치, 키보드), 미리보기, 단계별 재생, 힌트 손가락, 옆 정보 칸 |
| `src/render/art.ts` | 그림: 슬라임 몸은 Gemini 그림(sprites_data.ts), 판과 마디와 효과는 코드. 판 색 5가지(THEMES) |
| `src/render/font_data.ts` | 제목, 단추 글꼴(Black Han Sans, OFL)을 게임 글자만 잘라 넣은 것 |
| `src/core/sfx.ts`, `src/core/bgm.ts` | 효과음(WebAudio 합성), 배경음(snd/bgm.mp3 이음매 없이 반복) |
| `src/main.ts` | 제목, 판 고르기, 클리어, 섬 사이, 결과 화면. `window.__ss`는 시험용 손잡이(포털판에는 안 들어감) |
| `tools/puzzles.ts` | 퍼즐 만들기(무작위 판 + 풀이기). 새 판은 PLAN에 적고 `ADD=1 npx tsx tools/puzzles.ts`, 오늘의 퍼즐은 `DAILY=60 ...` |
| `tools/bgm_make.py` | 배경음 합성(numpy, D 도리안 96bpm 16마디 40초) → public/snd/bgm.mp3 |
| `tools/font.py` | 글꼴 자르기. 한글 문구를 새로 넣으면 다시 돌린다(안 돌려도 깨지지는 않고 그 글자만 기기 글꼴) |
| `tools/sprites.py`, `tools/dering.py` | Gemini 슬라임 시트 → sprites_data.ts |
| `scripts/build-portal.mjs` | 포털판 빌드(카카오 전환, manifest, 아이콘, 서비스 워커 빼고 배경음을 data URL로) |
| `docs/BALANCE.md` | 시뮬레이션 결과와 규칙을 바꾼 이유 |

## 고칠 때 볼 것
- index.html의 카카오 전환 스크립트, manifest/아이콘 링크, 서비스 워커 등록 줄을 바꾸면 scripts/build-portal.mjs도 같이 고치고 `npm run portal`을 한 번 돌린다
- 화면 확인은 gamekit(저장소 맨 위 .claude/skills/gamekit) 또는 `window.__ss`(startPuzzle(i), startDaily(), battle, scene)
- 별: 힌트 없이 최소 수로 깨면 3, 아니면 2. 저장은 slimesplit.v1의 pz 칸(오늘의 퍼즐은 daily 칸: 날짜 번호, 별, 연속 일수)
- 안내 글 띠(따라 하기, 힌트)는 판을 가리지 않게 판 바로 아래에 놓는다(battle.ts drawGuide). 두 줄이 되는 긴 글만 판 가장자리에 겹친다
- 매 화면 다시 그리면 느려지는 것(판 바탕, 옆 정보 칸, 배경, 제목 로고)은 따로 그려 두고 붙여 넣는다. 빛 번짐(shadowBlur)을 매 화면에 새로 넣지 않는다
