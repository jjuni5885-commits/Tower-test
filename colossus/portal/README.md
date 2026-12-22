# 고철 거인 포털판

`python3 colossus/portal/build.py <출력 폴더>` (저장소 맨 위에서). 결과는 한 파일 index.html, 커밋하지 않는다.

- 원본 colossus/index.html에서 카카오/앱 안 브라우저 넘기기와 시험용 손잡이(window.__jc)만 뺀다
- 그림(Gemini 아틀라스)과 음악은 원본에 data URL로 들어 있어 외부 파일이 없다
- 빌드가 "원본에서 찾을 줄이 바뀜"으로 멈추면 원본의 그 줄과 build.py를 같이 고친다
