# 슬라임 분열 전쟁 (가제) 원본

- 4단계 MVP 진행 중. 지금은 규칙 엔진과 시뮬레이션만 있다(화면 없음)
- 스택: TypeScript. 화면은 Canvas2D + Vite로 붙일 예정(BOOMARC와 같은 방식)
- 기획: 3단계 사업계획서 https://claude.ai/artifact/VxDwJn5BzdKfGM4YiaR5RD

## 명령
```
npm install
npm run typecheck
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
| `docs/BALANCE.md` | 시뮬레이션 결과와 규칙을 바꾼 이유 |
