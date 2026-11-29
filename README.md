# 게임 테스트 (Tower-test)

지인 테스트용 저장소이자 타임플렉스 원본 저장소입니다. GitHub Pages로 바로 플레이할 수 있습니다.

- 첫 화면(지인에게 이 링크 하나만 보내면 됨): https://jjuni5885-commits.github.io/Tower-test/
- 어디서 무엇을 고치는지: 게임 운영 지도 https://claude.ai/artifact/NmaBEALPoR8VcQ5hTCxPkZ
- 몽글 목장 대탈출: https://jjuni5885-commits.github.io/mongle-farm/ (원본은 저장소 mongle-farm)
- 타임플렉스: https://jjuni5885-commits.github.io/Tower-test/timeflex/
- 타워플렉스: https://jjuni5885-commits.github.io/Tower-test/towerflex/
- KNOCK ALLEY(벨트스크롤 격투): https://jjuni5885-commits.github.io/Tower-test/knockalley/

## 폴더

| 경로 | 내용 |
|---|---|
| `index.html` | 첫 화면(게임 고르기) |
| `timeflex/index.html` | 타임플렉스: 시간 전쟁 빌드본(한 파일). Pages가 이 파일을 보여 줌 |
| `timeflex/src/` | 타임플렉스 원본 소스(지인 판, 포털판 공통). 개발 메모는 `src/docs/TIMEFLEX.md`, 엔진은 `src/docs/ENGINE.md` |
| `timeflex/portal/` | 포털(CrazyGames) 제출용: 빌드 방법, 요건 점검, 표지, 번역 도구. `portal/README.md` |
| `towerflex/index.html` | 타워플렉스: 차원전쟁 빌드본(한 파일) |
| `towerflex/src/` | 타워플렉스 원본 소스. 난이도 기록은 `src/docs/BALANCE.md` |
| `knockalley/index.html` | KNOCK ALLEY 원본(빌드 없음, 소리는 코드). 그림은 `knockalley/art/`(제미나이 원화를 잘라 만든 스프라이트, 칸 142x105). 저장 키 `knockalley.v1` |
| `knockalley/portal/` | KNOCK ALLEY 포털(CrazyGames) 제출용: 빌드, 요건 점검, 표지, 영상, 제출 문구. `portal/README.md` |

## 앱처럼 열기

- 각 게임 폴더의 `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`가 크롬 '홈 화면에 추가'(전체 화면 앱)를 담당합니다. `src/template.html` 머리에 연결 줄이 들어 있어 다시 빌드해도 유지됩니다.
- 모든 페이지 맨 앞의 짧은 스크립트가 카카오톡 등 앱 안 브라우저에서 열리면 크롬(외부 브라우저)으로 다시 엽니다.

## 고치는 방법 (Claude가 직접 고쳐 올림)

1. 고칠 내용은 `timeflex/src/` 안의 파일을 고칩니다. 빌드본(`timeflex/index.html`)을 직접 고치지 않습니다.
2. 빌드: `cd timeflex/src && node tools/build.js` → `timeflex/out/index.html`(커밋하지 않음). 글꼴은 `src/font.css`(잘라 둔 것). 새 한글 글자를 넣었으면 글꼴을 다시 잘라 `src/font.css`를 바꿈(`tools/font_subset.py.txt`, npm @fontsource 필요)
3. 시험: `src/tools/README.txt`의 시험 명령(checkmaps, balprof, touchflow 등)
4. `timeflex/out/index.html`을 `timeflex/index.html`로 덮어쓰고 main에 커밋, 푸시. 1~2분 뒤 같은 링크에 반영되고, 첫 화면 카드의 업데이트 시각이 자동으로 바뀜
5. 커밋 메시지에 버전과 바뀐 점을 적음(예: `타임플렉스 v1.5: 처치 효과 정리`)
6. 안드로이드 APK가 필요할 때만 Claude 작업 공간에서 서명해 따로 보냄(키는 이 저장소에 없음)

## 지켜야 할 것

- 서명 키(.jks)와 비밀번호는 절대 올리지 않습니다. 이 저장소는 공개입니다.
- 제미나이로 만든 원화 원본은 `타임플렉스_적_<적키>.png` 이름 규칙을 따릅니다.
- 진행 기록은 브라우저 localStorage(타임플렉스 `timeflex.v1`, 타워플렉스 `ironhold.v1`, KNOCK ALLEY `knockalley.v1`)에 있으므로 저장 키를 바꾸면 지인들 진행이 사라집니다.

## 역할 (2026-11-28 정리)

- 게임 만들기, 고치기: 이 저장소의 원본(`timeflex/src/`)만 고친다. 지인 판과 포털판이 같이 바뀐다
- 포털 제출, 수익화: `node tools/build.js portal`로 포털판을 만들어 제출한다. 원본을 따로 복사해 고치지 않는다
- PC에만 있는 사본을 원본으로 쓰지 않는다

## 버전

- KNOCK ALLEY v0.2 (2026-11-29): 그림을 제미나이 원화로 만든 도트 스프라이트(주인공, 불량배 각 8동작, 적 5종은 색 바꿈)와 뒷골목 배경으로 바꿈(`knockalley/art/`), 볼링 문구 뺌, 병 던지는 적이 계속 도망가던 문제 고침
- KNOCK ALLEY v0.3 (2026-11-29): 적 4종과 보스를 각자 그린 도트로 바꿈(이름, 체력바 표시), 주인공 동작 32컷(달리기, 연타, 어퍼컷, 잡기, 던지기, 일어서기, 승리), 판마다 다른 배경 5장(뒷골목, 네온 거리, 부두, 지하철, 폐공장), 아케이드식 체력바와 타이틀, 타격 이펙트와 소리 손봄
- KNOCK ALLEY v0.4 (2026-11-29): 주인공 컷마다 다르던 옷 색과 몸 크기 맞춤, 지하철 배경 새로(정면 옆모습), 세로 폰에서 싸움판 1.7배 확대와 화면 밖 적 화살표, 겹치던 타격 글자 줄임
- KNOCK ALLEY v0.5 (2026-11-29): 세로 폰 화면 정리(체력바와 점수를 위 칸에 크게, 타이틀과 강화 고르기, K.O. 화면 크게, 조작 설명을 아래 큰 글씨로)
- KNOCK ALLEY v0.6 (2026-11-29): 적이 맞으면 맞은 쪽으로 몸이 젖혀지고 밀리며 먼지, 쓰러질 때 바닥에서 튕김. 배경음에 멜로디(4마디마다 번갈아), 화음, 판마다 다른 조, 보스 판은 빠른 박자. 타격음 높낮이가 매번 조금씩 달라짐, 10연타마다 효과음, 전체 소리 압축으로 더 단단하게

- KNOCK ALLEY v0.1 (2026-11-29): 첫 시험판. 콤보, 점프킥, 대시, 잡기/던지기, 필살, 볼링과 벽 튕김, 적 5종(대장 포함), 5개 무대, 판 사이 강해지기 고르기, 한국어/영어

- 타임플렉스 v1.6 (2026-11-28): 하늘 적, 배 적 그림, 시대 나무, 근현대 탑 군용 색, 13/15장 새 시대 탑, 2~15장 상성(약점 탑 +20%), 불똥 타격 효과, 시대 투석기와 박격포 발사음, 비행기 등장음, 10장 난이도 완화

- 타임플렉스 v1.5 (2026-11-28): 영어 추가(사용자 언어가 한국어면 한국어, 아니면 영어), PC 가로 화면은 가운데 기둥, 처음 온 사람은 1-1 바로 시작, 광고 없음(이어하기 무료), 패배 도움말, PC 키보드(Space, P, 1 2 3, Q W E). 포털판과 원본 합침

- 타임플렉스 v1.4 (2026-11-14): 15장 전체 적(약 140종, 탈것, 배, 하늘, 괴물 포함)을 같은 화풍으로, 처치 효과와 콤보 글자를 시대풍으로, 편성은 그 시대 이하 무기만(다른 시대 무기 고르기 모드), 관리자 모드 전체 탑
- 타임플렉스 v1.3 (2026-11-14): 적 60종을 탑, 맵과 같은 화풍의 코드 그림으로 새로 그림(앞/뒤/옆, 무릎 굽혀 걷기). 제미나이 원화는 꺼 둠
- 타임플렉스 v1.2 (2026-11-14): 적 원화 14종, 중반 이후 난이도 상향
- 타워플렉스 v2.3.2 (2026-11-28): 3장 폭격기 성문 피해 3 → 2, 3장 8, 9판 시작 금화 +15%(자동 시험에서 생명 1~2만 남고 겨우 이기던 판)
- 타워플렉스 v2.3.1 (2026-11-14): 좁은 폰에서 웨이브 미리보기 칩 잘림, 모든 능력 카드에 붙던 조합! 배지 수정
