# KNOCK ALLEY 포털판 (CrazyGames 제출용)

원본은 하나다: `knockalley/index.html`과 `knockalley/art/`. 포털판은 원본에서 빌드만 한다(원본을 복사해 고치지 않는다). 게임 내용 수정은 "게임 만들기" 프로젝트, 제출과 재제출은 "Lenovo_AI 자동화 수익사업" 프로젝트.

## 만들기 (저장소 맨 위에서)
```
python3 knockalley/portal/build.py <출력 폴더>        # 포털판 index.html 한 파일(그림 포함, 약 2.3MB). 커밋하지 않음
python3 knockalley/portal/cover.py                     # 표지 3장 → knockalley/portal/covers/ (크롬 필요)
python3 knockalley/portal/video.py <작업 폴더>          # 미리보기 영상 2개(가로, 세로) → <작업 폴더>/*.mp4 (크롬, ffmpeg 필요)
```
그림(art/)이나 주인공 색이 바뀌면 표지와 영상도 다시 만든다. 영상은 `videos/`에 복사해 커밋한다.

## 두 판의 차이 (build.py가 알아서 나눔)
| | 지인 링크 판 | 포털판 |
|---|---|---|
| 카카오톡, 앱 안 브라우저에서 크롬으로 넘기기 | 있음 | 뺌 |
| 홈 화면 설치(manifest, 아이콘), 서비스 워커 | 있음 | 뺌 |
| 시험용 내부 손잡이 `window.__ka` | 있음 | 뺌 |
| 시작 안내 "TAP TO START"를 ontouchstart로 판단 | 있음 | 실제 터치나 손가락 포인터일 때만(CrazyGames 기술 요건) |
| 그림 | art/ 파일 11개 | 파일 안에(한 파일 업로드) |
| 나머지(게임, 한국어/영어 자동, 저장 키 knockalley.v1) | 같음 | 같음 |

## 요건 자체 점검 (v0.6, 2026-11-29, docs.crazygames.com 기준)
| 요건 | 결과 | 확인 |
|---|---|---|
| 크기, 파일 수 | 통과: 한 파일 2.3MB, 외부 호출 0 | build.py 출력, 브라우저 요청 기록(favicon.ico 404뿐, 포털 안에서는 무관) |
| 로딩 | 통과: 0.2초 대 | 헤드리스 크롬 |
| 오류 | 통과: 페이지 오류 0 | PC 1280x720 영어, PC 한국어, 폰 세로 390x844, 폰 가로 844x390 |
| PC 가로, 마우스/키보드/터치 | 통과: 키보드 조작, 클릭으로 시작, 터치 조이스틱과 단추 4개 | 시험 플레이 |
| 터치 감지로 모바일 조작 판단 금지 | 통과: 포털판에서 ontouchstart 판단 제거, 조작 단추는 실제 터치 때 | build.py |
| user-select none, iOS 소리 재개 | 통과 | 원본 CSS, initAudio |
| 주사율 무관 물리 | 통과: 초당 60칸 고정 누적 | loop() |
| 게임 안 전체화면 단추, 외부 링크, 교차 홍보 | 통과: 없음 | 코드 검색 |
| 영어, 사용자 언어 | 통과: 한국어 브라우저는 한국어, 나머지 영어 | 화면 캡처 |
| 진행 저장 | 통과: localStorage(최고 점수, 최고 판). CrazyGames APS 백업 | 게임 오버 뒤 저장 확인 |
| PEGI 12 | 통과로 봄: 만화풍 맨손 격투, 피 없음. 덩치 적 그림 1칸에 칼 | 화면 확인(심사에서 최종 판단) |
| 표지 3장, 글자는 제목만 | 완료: `covers/`. 글자 없는 뒷골목 배경(bg0) | 캡처 확인 |
| 영상 2개, 15~20초, 무음, 첫 장면 표지 | 완료: `videos/` 18초, 30fps, 약 3.4MB씩 | ffprobe |

## 제출 화면에 넣을 것
- 이름: Knock Alley / 엔진: HTML5 / 진행 저장: LocalStorage(APS) / 모바일 지원: 예, 방향 가로와 세로
- 분류: Action. 태그(최대 5, 화면 목록에서 있는 것만): Fighting, Beat 'em Up, Pixel, Arcade, Retro
- 설명(영어):
  Knock Alley is a fast pixel-art beat 'em up. Clear the streets wave after wave: chain punches into combos, grab thugs and throw them into the crowd, knock them into each other and unleash a screen-shaking super move. After every round you pick one of three power-ups, so each run plays differently. Five stages from a back street to an old factory, with a boss every fifth round. Short rounds, instant retry. How far can you go?
- 조작(영어):
  Keyboard: Arrow keys or WASD to move (double tap to dash), Z or J punch, X or K jump, C or L grab (press again to throw), Space super, P pause, M mute.
  Touch: left stick to move (flick twice to dash), PUNCH, JUMP, GRAB and SUPER buttons.
- 사용 도구: HTML5 Canvas, JavaScript(엔진 없음), 그림은 Google Gemini로 만든 원화를 도트 스프라이트로 다듬음, 소리는 코드로 생성
- 표지: `covers/knockalley_cover_1920x1080.png`, `_800x1200.png`, `_800x800.png`
- 영상: `videos/knockalley_landscape_1920x1080.mp4`, `videos/knockalley_portrait_1080x1620.mp4`

## 제출 전 팀장 확인이 필요한 것
- 확인 체크 5번(다른 사람이 처음부터 끝까지 해 봄), 6번(코드, 그림, 소리 권리): 팀장 말로만 체크한다
- 심사는 한 번에 1개. 다른 게임이 심사 중이면 초안만 저장한다

## 위험
- 경쟁: CrazyGames에 3D 벨트스크롤 Spider Brawler: City Fighter(2026-11 출시, 50판, 주인공 5명)가 있음. 우리는 판 수와 주인공 수가 적고 진행이 최고 점수뿐이라 재방문(D1)이 약점
- 그림이 AI 원화: CrazyGames 공개 문서에 AI 생성물 금지 조항은 없음(2026-11-29 확인, 2차 출처). 심사 판단은 별도
