# BOOMARC 원본 (턴제 포격 대전)

- 플레이: https://jjuni5885-commits.github.io/Tower-test/boomarc/
- 스택: TypeScript + Vite + Canvas2D. 빌드 결과는 한 파일 `boomarc/index.html`, 그림은 `boomarc/art/`
- 저장 키: localStorage `boomarc.v1`(바꾸지 않는다. 버전 필드 v와 migrate()로 옮김, `.bak` 사본)

## 명령
```
npm install
npm run typecheck        # tsc 0 오류
npm run build            # tsc + vite → ../index.html, public/ → ../ (art, sw.js, manifest, 아이콘)
npm run soak -- 1        # AI 대 AI 116판(맵 x 탱크, 보스, 4인전, 2대2, 캠페인 30판). 숫자를 키우면 배수
npm run assets:process   # assets/raw(제미나이 원본) → public/art + manifest.json
npm run portal           # build 뒤 실행. out_portal/index.html 한 파일(그림 포함, sw와 manifest 뺌. 커밋하지 않음)
```

## 폴더
| 경로 | 내용 |
|---|---|
| `src/data` | 탱크 8, 아이템 10, 맵 8, 카드 48, 보스 6, 캠페인 30판, 패스 30단, 퀘스트, 업적 35 |
| `src/sim` | 고정 60Hz 시뮬레이션(지형 픽셀 마스크, 2px 이하 하위 단계 이동, 지연 기반 턴, 감시 타이머), AI |
| `src/render` | 지형 셀 셰이딩, 탱크(제미나이 그림 + 벡터 포신, 없으면 벡터), 효과, 카메라 |
| `src/ui` | 전투 화면, 메뉴, 결과 |
| `src/game` | 앱 뼈대, 모드 구성, 보상과 진행 |
| `docs/GEMINI_ART_BIBLE_AND_PROMPTS.md` | 그림 규칙, 프롬프트, 처리 순서 |
| `tests/soak-test.ts` | 소크 테스트 |

## 포털 빌드가 빼는 줄
`scripts/build-portal.mjs`가 `index.html`의 카카오 전환 스크립트, manifest, icon, 서비스 워커 등록 줄을 찾아 뺀다. 이 줄을 바꾸면 스크립트도 같이 고친다(못 찾으면 오류로 멈춤).
