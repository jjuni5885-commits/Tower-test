---
name: gamekit
description: 게임을 고친 뒤 움직임, 속도(144Hz), 소리, 콘솔 오류, 영어 화면 한글 잔존을 눈으로 확인하거나, Gemini 동작 시트를 스프라이트 아틀라스로 자를 때 사용. Tower-test, mongle-farm 모든 게임 공용.
---

# gamekit (게임 확인, 스프라이트 도구)

도구는 Tower-test 저장소 `gamekit/`에 있다. 세션마다 처음 한 번 `sh gamekit/setup.sh` (1분 안쪽, AI 배경 지우기까지면 `sh gamekit/setup.sh rembg`).
게임 동작은 바꾸지 않는 개발 도구다. 결과물(PNG, mp4, wav)은 /tmp 또는 /mnt/project-files/<게임>/ 에 두고 저장소에 커밋하지 않는다.

## 1. 움직임, 속도 확인: `gamekit/capture.py`
- 가짜 시계로 정확한 간격마다 찍어 `contact.png`(한 장 모음), `clip.mp4`, `console.txt`를 만든다. 헤드리스가 느려도 프레임 간격이 정확하다.
- 애니메이션을 고쳤으면 `--every 33 --frames 24`로 찍고 contact.png를 직접 본다(미끄러지는 종이 인형 같은 움직임, 프레임 튐, 발 미끄러짐 확인).
- 주사율 확인: 같은 steps로 `--hz 60`과 `--hz 144`를 찍어 같은 시각의 위치가 같은지 비교한다(포털 기준: 144Hz에서 빨라지면 안 됨).
- 입력: `--steps "click X Y; wait MS; key ArrowRight 500; drag X1 Y1 X2 Y2; tap X Y; eval JS; shot 이름"`. 휴대폰은 `--size 390x844 --mobile`.
- 영어 화면 검사: `--lang en --hangul` (DOM 글자 속 한글을 찾는다. 캔버스 글자는 contact.png를 눈으로).
- 시험용 손잡이(brickshot `window.__bs` 등)가 있으면 `--eval`로 원하는 장면을 바로 만든다.
- 몽글목장처럼 CDN을 쓰는 원본: `--root ../mongle-farm --map "three.min.js=../mongle-farm/app/vendor/three.min.js"`. 무거운 3D는 클라우드 소프트웨어 렌더라 `--realtime`(장당 2~3초).

## 2. 소리 확인: `--audio MS` + `gamekit/audio_check.py`
- `capture.py ... --audio 6000 --steps "..."` 가 게임의 WebAudio 출력을 그대로 녹음해 `audio.wav`를 만든다(실제 시간).
- `audio_check.py 파일들...` → 음량(LUFS), 최고점, 클리핑, 앞뒤 무음, 소리 시작 시각 목록, `_view.png`(파형+스펙트럼). 그림을 직접 보고 판단한다.
- 쓰는 법: 타격 순간(steps 시각)과 "소리 시작" 시각이 맞는지, 효과음끼리 음량 차이(6dB 안), 클리핑 0, 배경음 -20~-16 LUFS. 효과음이 너무 얇으면 스펙트럼에서 100Hz 아래가 비어 있다(타격감 부족 신호).
- Gemini가 준 음악, 효과음 파일도 넣기 전에 같은 검사를 한다.

## 3. Gemini 동작 시트 → 스프라이트: `gamekit/sprite_kit.py`
- `cut 시트.png --out 폴더 [--grid 4x2] [--names a,b,-,c] [--key auto|magenta|green|white|rembg]`
  - grid 없으면 덩어리를 자동으로 찾는다(칸 선, 글자 줄은 걸러냄). 머리 위 글자가 붙어 나오면 `--grid`를 쓰거나 `--merge 2`.
  - 배경이 단색이 아니면 `--key rembg`(AI 배경 지우기, 무료, 로컬).
- `pack 폴더 --order a,b,c --height 160 --out 폴더` → atlas.png, atlas.json(칸, 발밑 기준점), preview.gif, strip.png.
  - strip.png의 빨간 발밑 선, onion(겹쳐 보기)으로 프레임마다 흔들림과 키 튐을 본다. 튀면 Gemini에 다시 요청하거나 프레임을 뺀다.
