# 젤리 땅따먹기 포털판 (CrazyGames 제출용)

원본은 하나다: `jellyturf/index.html`, `jellyturf/art/`, `jellyturf/snd/`. 포털판은 원본에서 빌드만 한다.

## 만들기 (저장소 맨 위에서)
```
python3 jellyturf/portal/build.py <출력 폴더>   # 포털판 index.html 한 파일(약 1.0MB, 그림/배경음 포함). 커밋하지 않음
python3 jellyturf/portal/cover.py               # 표지 3장 → jellyturf/portal/covers/
```
미리보기 영상(videos/, 10초, 가로 1280x720, 세로 540x960)은 첫 화면 데모(봇끼리 땅따먹기)를 찍은 것:
```
python3 gamekit/capture.py jellyturf/index.html --out /tmp/v --size 1280x720 --frames 300 --every 33 --warmup 6000 --lang en --steps "wait 100; eval (document.getElementById('title').style.display='none')"
```
그림이나 화면이 크게 바뀌면 표지와 영상도 다시 만든다.

## 두 판의 차이 (build.py가 나눔, 찾을 줄이 바뀌면 빌드가 멈춤)
| | 지인 링크 판 | 포털판 |
|---|---|---|
| 카카오톡, 앱 안 브라우저에서 크롬으로 넘기기 | 있음 | 뺌 |
| 홈 화면 설치(manifest, 아이콘), 서비스 워커 | 있음 | 뺌 |
| 시험용 손잡이 `window.__jt` | 있음 | 뺌 |
| 그림 art/jellies*.webp(기본, 놀람, 기쁨), 배경음 snd/bgm.mp3 | 파일 | 파일 안에(data URL) |
| 나머지(게임, 한국어/영어 자동, 저장 키 jellyturf.v1) | 같음 | 같음 |

## 요건 자체 점검 (v1.6.2, 2026-12-06, 헤드리스 크롬으로 포털판 실행)
| 요건 | 결과 |
|---|---|
| 크기, 외부 호출 | 한 파일 0.84MB, 외부 요청 0 |
| 로딩 | 0.16~0.25초 |
| 오류 | 페이지 오류 0 (PC 1280x720 영어, PC 1366x768 한국어, 폰 세로 390x844, 폰 가로 844x390) |
| 영어 화면에 한글 | 없음 (제목 탭 이름도 JELLY TURF) |
| PC 가로, 키보드/마우스/터치 | Enter로 시작, 방향키/WASD/마우스 조향, 터치 끌기. 키보드 안내를 첫 화면과 게임 안내에 표시 |
| 터치 감지로 조작 판단 금지 | ontouchstart/maxTouchPoints 없음. 안내 글은 실제 터치(pointerType)로만 바꿈 |
| 주사율 | 고정 1/60초 누적, 60Hz와 144Hz 같은 속도 |
| 낮은 창 | 첫 화면, 결과 카드가 창 높이에 맞게 줄어듦(폰 가로 844x390에서 PLAY 보임) |
| 전체화면 단추, 외부 링크, 광고, 결제 | 없음 |
| 저장 | localStorage jellyturf.v1 자동 저장 |
| 표지 | 제목 말고 글자 없음, 3크기 |
