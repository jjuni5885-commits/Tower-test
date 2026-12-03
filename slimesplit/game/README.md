# 슬라임 분열 전쟁 (가제) 원본

- 4단계 MVP 진행 중. 도형으로 그린 시제품(0.2): 런 8섬, 첫 섬 튜토리얼, 미리보기, 되돌리기, 영어/한국어, 저장
- 플레이: https://jjuni5885-commits.github.io/Tower-test/slimesplit/
- 스택: TypeScript + Vite + Canvas2D. 빌드 결과는 한 파일 `slimesplit/index.html`(BOOMARC와 같은 방식)
- 저장 키: localStorage `slimesplit.v1`(바꾸지 않는다)
- 기획: 3단계 사업계획서 https://claude.ai/artifact/VxDwJn5BzdKfGM4YiaR5RD

## 명령
```
npm install
npm run typecheck
npm run build       # tsc + vite → ../index.html, public/ → ../ (sw.js, manifest, 아이콘)
npm test            # 규칙 단위 시험
npm run sim -- 40   # 섬 단계 1~8 x 40판, 봇 4종 비교
npm run run -- 100  # 섬 8개 런 100번
RULES_JSON='{"actionsPerTurn":3}' npm run sim   # 규칙 수치 바꿔 실험
```

## 폴더
| 경로 | 내용 |
|---|---|
| `src/sim/rules.ts` | 규칙 엔진(결정적, 화면 무관). 맞으면 분열, 닿으면 합체, 연쇄, 적 행동 |
| `src/sim/config.ts` | 규칙 수치 |
| `src/sim/gen.ts` | 섬 생성(시드 고정), 런 사이 아군 회복 |
| `src/sim/bot.ts` | 시뮬 봇(균형, 뭉치기, 퍼지기, 무작위) |
| `src/game/run.ts` | 런 흐름, 첫 섬(튜토리얼) 지도 |
| `src/ui/battle.ts` | 전투 화면: 입력(마우스, 터치, 키보드), 미리보기, 단계별 재생 |
| `src/render/art.ts` | 임시 도형 그림(아트 가이드 색과 모양) |
| `src/main.ts` | 제목, 섬 사이, 결과 화면. `window.__ss`는 시험용 손잡이(포털판에서 뺄 것) |
| `docs/BALANCE.md` | 시뮬레이션 결과와 규칙을 바꾼 이유 |
