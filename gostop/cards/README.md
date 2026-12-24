# 화투 그림 출처

- 원본: Wikimedia Commons "Category:SVG Hwatu" (https://commons.wikimedia.org/wiki/Category:SVG_Hwatu)
- 그린 사람: Spenĉjo
- 이용 조건: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
- 바꾼 점: SVG를 258x420 WebP로 옮김. 파일 이름은 engine.js 카드 번호(0~47, (월-1)*4 + 순서)
- 이 폴더의 그림도 같은 CC BY-SA 4.0으로 쓴다

## 소리 (snd/, voice/)
- snd/slap*, place*, flip*, deal: freesound.org의 CC0(저작권 없음) 실제 카드 녹음을 잘라 겹침. 원본 번호 774754, 336353, 151177, 569068, 512412, 787405, 774754(Card Slap1) 등
- snd/place*, deal*: freesound CC0 870681(모포 덮은 상 두드림), 333516(천 위 손바닥), 539274, 747561(카드 돌리기)을 겹친 모포 위 "툭"
- snd/ 나머지(꽹과리, 징, 장구, 쓸어 담기): 직접 합성
- voice/g/*.mp3: Google Gemini 음성 합성(AI Studio, 목소리 Mako)으로 만든 외침
- voice/r/*.mp3: Google Gemini 음성 합성(목소리 Cleo)으로 만든 컴퓨터 상대의 얄미운 말, 실망한 말
- voice/h/h0~h11, a0~a4.mp3: Google Gemini 음성 합성으로 만든 재촉하기와 대꾸
- voice/h/h12부터, a5부터: 공개 음성 AI Qwen3-TTS-12Hz-1.7B-VoiceDesign(Alibaba Qwen, Apache-2.0)으로 만든 재촉하기와 대꾸(실제 사람 목소리를 흉내 낸 것이 아니라 글로 설명해 만든 목소리)
- 다른 게임(한게임, 세이 등)의 소리 파일은 쓰지 않음


## art/ (고도리 새)
oriole, swallow, goose0~2.webp는 위 화투 그림(2월, 4월, 8월 열끗)에서 새만 오려 낸 것. 원본과 같은 CC BY-SA 4.0(Spenĉjo, Wikimedia Commons).


## fonts/ (글꼴)
Pretendard(orioncactus, OFL 1.1), Black Han Sans(Zess Type, OFL 1.1). 게임에 쓰는 글자만 잘라 넣음(fonts/make.py). 허가서는 fonts/LICENSE-*.txt


## 41~43 (11월 오동 피 3장, 12/9 다시 그림)
원본의 검은 잎 테두리가 울퉁불퉁해 전통 화투 구성(넓적하고 매끄러운 검은 잎, 통통한 검은 별꽃, 가는 가지 끝 망울)대로 직접 새로 그림. 상표 글씨는 넣지 않음(43은 붉은 바닥의 쌍피). 그리는 코드 cards/odong.js(node, playwright). 테두리 모양은 원본 그대로 씀. 같은 CC BY-SA 4.0.
snd/boom.mp3(3고부터 내려칠 때 깔리는 낮은 쿵)는 직접 합성.


## 실제 화투와 맞춘 곳 (12/9)
실제 한국 화투 사진(Wikimedia Commons File:Hvatu kép.jpg)과 달별로 대조해 다른 곳을 고침. 원본 SVG를 6배로 그린 뒤 그림에서 고침(fix_leaf.py, fix_aug.py, 원본 SVG와 opencv 필요).
- 4월(12~15): 뾰족하던 검은 잎을 둥근 잎으로
- 7월(24~27): 통통하던 붉은 잎, 검은 잎을 길고 뾰족한 잎으로
- 8월(29~31): 검은 산을 위로 올려 검정 비율을 키움, 29는 기러기를 조금 줄여 위로

## 실제 화투와 맞춘 곳 2 (12/13)
같은 사진과 48장을 달별로 나란히 놓고 다시 대조함. 다시 만드는 순서는 cards/fix_real.py.
- 동물(4월 새, 7월 멧돼지, 8월 기러기, 10월 사슴, 12월 개구리): 주황을 실제처럼 노랑으로
- 5월 창포꽃: 파랑을 실제처럼 보라로(물은 파랑 그대로)
- 2월 피(6, 7): 굵은 매화 줄기를 실제처럼 가는 가지로(fix_feb.py)
- 4월 띠/피(13~15), 6월 열끗(20): 실제 패와 좌우 방향이 반대라 뒤집음
- 11월 광(40): 꽃을 피와 같이 검정으로
